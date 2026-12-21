"""Real-time multiplayer: rooms of actual connected users over WebSockets.
No simulated opponents — if nobody else joins, the room just waits."""
import asyncio, random, secrets, time
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from sqlalchemy.orm import Session
from .database import get_db, SessionLocal
from . import models, progression as prog
from .security import current_user, user_from_token

router = APIRouter(tags=["multiplayer"])
MAX_PLAYERS, MIN_PLAYERS, MATCH_LIMIT_SEC, DUEL_LIMIT_SEC, DUEL_MAX_HP, MAX_CPM = 4, 2, 180, 300, 1000, 1500
CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

PASSAGES = [
    "The river bends around the old stone bridge, and the evening lanterns flicker on one by one as the village settles into a quiet and peaceful night.",
    "Every champion was once a beginner who refused to give up, so keep practicing a little each day and trust that your fingers will remember the way.",
    "Snowflakes drifted down over the rooftops while warm light spilled from the windows, and the whole valley felt calm, bright, and wonderfully still.",
    "Under a canopy of pink blossoms, two friends compared their favorite stories and promised to meet again when the next spring arrived.",
    "Accuracy builds confidence, confidence builds speed, and speed built on accuracy is the kind that lasts through every long and difficult passage.",
]


class Player:
    def __init__(self, user, ws):
        self.user_id, self.name, self.avatar = user.id, user.username, user.profile.avatar
        self.ws, self.connected = ws, True
        self.reset()

    def reset(self):
        self.correct = self.errors = 0
        self.finished_at: float | None = None
        self.place: int | None = None
        self.xp = 0
        self.outcome: str | None = None
        self.score: int = 0
        self.hp: int = DUEL_MAX_HP
        self.words_done: int = 0


class LiveRoom:
    def __init__(self, code, host_id, public, mode="typing", game_id=None, difficulty="intermediate"):
        self.code, self.host_id, self.public = code, host_id, public
        self.mode, self.game_id, self.difficulty = mode, game_id, difficulty
        self.status = "waiting"            # waiting | countdown | playing | done
        self.players: dict[int, Player] = {}
        self.text = random.choice(PASSAGES)
        self.start_ts = 0.0
        self.db_id: int | None = None
        self.timer: asyncio.Task | None = None
        self.created_ts = time.time()

    def joinable(self):
        """Open public room with a live player, or one whose creator is still connecting (<30s)."""
        if self.status != "waiting" or len(self.players) >= MAX_PLAYERS:
            return False
        return any(p.connected for p in self.players.values()) or time.time() - self.created_ts < 30

    def elapsed(self):
        return max(0.001, time.time() - self.start_ts) if self.start_ts else 0.001

    def live(self, p: Player):
        el = self.elapsed() if self.status in ("playing", "done") else 0
        end = p.finished_at if p.finished_at else el
        wpm = (p.correct / 5) / (max(end, 0.001) / 60) if p.correct and end else 0
        tot = p.correct + p.errors
        prog_val = (round(max(0, p.hp) / DUEL_MAX_HP, 4) if self.mode == "duel"
                    else round(p.correct / len(self.text), 4))
        return {"id": p.user_id, "name": p.name, "avatar": p.avatar, "host": p.user_id == self.host_id,
                "connected": p.connected, "progress": prog_val,
                "wpm": round(wpm, 1), "accuracy": round(100 * p.correct / tot, 1) if tot else 100.0,
                "finished": p.finished_at is not None, "place": p.place, "xp": p.xp,
                "outcome": p.outcome, "score": p.score, "hp": p.hp, "wordsDone": p.words_done}

    def snapshot(self):
        return {"type": "state", "code": self.code, "status": self.status, "public": self.public,
                "mode": self.mode, "game_id": self.game_id, "difficulty": self.difficulty,
                "host_id": self.host_id, "max_players": MAX_PLAYERS, "min_players": MIN_PLAYERS,
                "players": [self.live(p) for p in self.players.values()],
                "text_length": len(self.text)}

    async def broadcast(self, msg: dict):
        dead = []
        for p in self.players.values():
            if not p.connected:
                continue
            try:
                await p.ws.send_json(msg)
            except Exception:
                dead.append(p)
        for p in dead:
            p.connected = False


ROOMS: dict[str, LiveRoom] = {}


def _new_code():
    while True:
        c = "".join(secrets.choice(CODE_CHARS) for _ in range(5))
        if c not in ROOMS:
            return c


def _make_room(db: Session, user: models.User, public: bool, mode: str = "typing",
               game_id: str | None = None, difficulty: str = "intermediate") -> LiveRoom:
    code = _new_code()
    room = LiveRoom(code, user.id, public, mode=mode, game_id=game_id, difficulty=difficulty)
    row = models.Room(code=code, host_id=user.id, is_public=public, text=room.text)
    db.add(row); db.commit()
    room.db_id = row.id
    ROOMS[code] = room
    return room


class CreateRoomIn(BaseModel):
    public: bool = False
    mode: str = "typing"
    game_id: str | None = None
    difficulty: str = "intermediate"


@router.post("/api/rooms", status_code=201)
def create_room(data: CreateRoomIn, user: models.User = Depends(current_user),
                db: Session = Depends(get_db)):
    mode = data.mode if data.mode in ("game", "duel") else "typing"
    return {"code": _make_room(db, user, data.public, mode=mode, game_id=data.game_id,
                               difficulty=data.difficulty).code}


@router.post("/api/rooms/quick")
def quick_match(data: CreateRoomIn | None = None, user: models.User = Depends(current_user),
                db: Session = Depends(get_db)):
    """Random opponent: join a public room that is still waiting, or open one and wait."""
    mode = data.mode if (data and data.mode in ("game", "duel")) else "typing"
    gid = data.game_id if (data and mode == "game") else None
    diff = data.difficulty if data else "intermediate"
    for r in ROOMS.values():
        if r.public and r.joinable() and r.mode == mode and (mode != "game" or r.game_id == gid):
            return {"code": r.code, "created": False}
    return {"code": _make_room(db, user, True, mode=mode, game_id=gid, difficulty=diff).code, "created": True}


@router.get("/api/rooms/{code}")
def room_info(code: str, user: models.User = Depends(current_user)):
    r = ROOMS.get(code.upper())
    if not r:
        raise HTTPException(404, "Room not found or already closed")
    return {"code": r.code, "status": r.status, "players": len(r.players),
            "max_players": MAX_PLAYERS, "public": r.public,
            "mode": r.mode, "game_id": r.game_id, "difficulty": r.difficulty}


@router.get("/api/rooms/public/open")
def open_rooms(user: models.User = Depends(current_user)):
    return [{"code": r.code, "players": len(r.players), "max_players": MAX_PLAYERS,
             "mode": r.mode, "game_id": r.game_id, "difficulty": r.difficulty}
            for r in ROOMS.values() if r.public and r.joinable()]


@router.get("/api/matches")
def my_matches(user: models.User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.query(models.MatchResult).filter_by(user_id=user.id) \
        .order_by(models.MatchResult.id.desc()).limit(10).all()
    return [{"placement": m.placement, "wpm": m.wpm, "accuracy": m.accuracy,
             "xp": m.xp_earned, "at": m.created_at.isoformat()} for m in rows]


# ───────────── match lifecycle ─────────────
async def _countdown(room: LiveRoom):
    room.status = "countdown"
    await room.broadcast(room.snapshot())
    for n in (3, 2, 1):
        await room.broadcast({"type": "countdown", "n": n})
        await asyncio.sleep(1)
    for p in room.players.values():
        p.reset()
    room.status, room.start_ts = "playing", time.time()
    await room.broadcast({"type": "start", "text": room.text, "mode": room.mode,
                          "game_id": room.game_id, "difficulty": room.difficulty})
    await room.broadcast(room.snapshot())
    room.timer = asyncio.create_task(_limit(room))


async def _limit(room: LiveRoom):
    await asyncio.sleep(DUEL_LIMIT_SEC if room.mode == "duel" else MATCH_LIMIT_SEC)
    if room.status == "playing":
        await _finalize(room)


async def _finalize(room: LiveRoom):
    if room.status == "done":
        return
    room.status = "done"
    if room.timer and room.timer is not asyncio.current_task():
        room.timer.cancel()
    ps = list(room.players.values())
    if room.mode == "duel":
        ordered = sorted(ps, key=lambda p: (-p.hp, -p.words_done, -p.correct))
    else:
        finished = sorted([p for p in ps if p.finished_at],
                          key=lambda p: (0 if (room.mode != "game" or p.outcome == "win") else 1,
                                         -(p.score or 0) if room.mode == "game" else 0,
                                         p.finished_at))
        rest = sorted([p for p in ps if not p.finished_at], key=lambda p: -p.correct)
        ordered = finished + rest
    db = SessionLocal()
    try:
        for i, p in enumerate(ordered, 1):
            p.place = i
            end = p.finished_at or room.elapsed()
            wpm = round((p.correct / 5) / (end / 60), 1) if p.correct else 0
            tot = p.correct + p.errors
            acc = round(100 * p.correct / tot, 1) if tot else 0
            user = db.get(models.User, p.user_id)
            xp = 0
            if p.correct >= 20 and len(ps) >= MIN_PLAYERS:
                xp = prog.session_xp(wpm, acc, p.correct, {1: 40, 2: 25, 3: 15}.get(i, 8) if (p.finished_at or room.mode == "duel") else 5)
            p.xp = xp
            db.add(models.MatchResult(room_id=room.db_id, user_id=p.user_id, placement=i,
                                      wpm=wpm, accuracy=acc, xp_earned=xp))
            if user:
                db.add(models.TypingResult(user_id=p.user_id, mode="practice", ref="multiplayer",
                       wpm=wpm, cpm=wpm * 5, accuracy=acc, correct_chars=p.correct,
                       incorrect_chars=p.errors, duration_sec=max(end, 1), xp_earned=xp))
                p.award = prog.award(db, user, xp)
        row = db.get(models.Room, room.db_id)
        if row:
            row.status = "done"
        db.commit()
    finally:
        db.close()
    results = [{**room.live(p), "award": getattr(p, "award", None) and {
        "leveled_up": p.award["leveled_up"], "new_level": p.award["new_level"],
        "new_achievements": p.award["new_achievements"]}} for p in ordered]
    await room.broadcast({"type": "results", "players": results})
    await room.broadcast(room.snapshot())


async def _drop(room: LiveRoom, p: Player):
    p.connected = False
    if room.status in ("waiting", "countdown") :
        room.players.pop(p.user_id, None)
        if room.status == "countdown" and len(room.players) < MIN_PLAYERS:
            room.status = "waiting"
        if p.user_id == room.host_id and room.players:
            room.host_id = next(iter(room.players))
    live = [x for x in room.players.values() if x.connected]
    if not live:
        if room.timer:
            room.timer.cancel()
        ROOMS.pop(room.code, None)
        return
    if room.status == "playing" and all(x.finished_at or not x.connected for x in room.players.values()):
        await _finalize(room)
        return
    await room.broadcast(room.snapshot())


@router.websocket("/ws/rooms/{code}")
async def ws_room(ws: WebSocket, code: str, token: str = ""):
    db = SessionLocal()
    try:
        user = user_from_token(token, db)
        if user:
            _ = user.profile.avatar, user.username, user.id   # load before closing the session
    finally:
        db.close()
    room = ROOMS.get(code.upper())
    await ws.accept()
    if not user:
        await ws.send_json({"type": "error", "message": "Please log in again"}); await ws.close(4401); return
    if not room:
        await ws.send_json({"type": "error", "message": "Room not found or already closed"}); await ws.close(4404); return
    existing = room.players.get(user.id)
    if not existing and (room.status != "waiting" or len(room.players) >= MAX_PLAYERS):
        await ws.send_json({"type": "error", "message": "Room is full or the match already started"})
        await ws.close(4403); return
    if existing:
        existing.ws, existing.connected = ws, True
        me = existing
    else:
        me = room.players[user.id] = Player(user, ws)
    await room.broadcast(room.snapshot())
    if room.status == "playing":
        await ws.send_json({"type": "start", "text": room.text, "mode": room.mode,
                            "game_id": room.game_id, "difficulty": room.difficulty})
    try:
        while True:
            msg = await ws.receive_json()
            t = msg.get("type")
            if t == "start" and user.id == room.host_id and room.status == "waiting":
                if sum(1 for p in room.players.values() if p.connected) < MIN_PLAYERS:
                    await ws.send_json({"type": "error", "message": "Need at least 2 players to start"})
                else:
                    asyncio.create_task(_countdown(room))
            elif t == "progress" and room.status == "playing" and not me.finished_at:
                c, e = int(msg.get("correct", 0)), int(msg.get("errors", 0))
                cap = room.elapsed() * MAX_CPM / 60 + 5          # reject impossible jumps
                limit = len(room.text) if room.mode == "typing" else 20000
                me.correct = max(me.correct, min(c, limit, int(cap)))
                me.errors = max(me.errors, max(0, min(e, 5000)))
                await room.broadcast(room.snapshot())
            elif t == "duel_hit" and room.status == "playing" and room.mode == "duel":
                c, e = int(msg.get("correct", 0)), int(msg.get("errors", 0))
                cap = room.elapsed() * MAX_CPM / 60 + 5
                me.correct = max(me.correct, min(c, 20000, int(cap)))
                me.errors = max(me.errors, max(0, min(e, 5000)))
                me.words_done = max(me.words_done, int(msg.get("wordsDone", 0)))
                dmg = max(1, min(60, int(msg.get("damage", 15))))
                me.score += dmg * 10
                ko = False
                for p in room.players.values():
                    if p.user_id != user.id:
                        p.hp = max(0, p.hp - dmg)
                        if p.hp <= 0:
                            ko = True
                await room.broadcast({"type": "duel_hit", "attacker_id": user.id, "damage": dmg,
                                      "word": str(msg.get("word", ""))[:24]})
                await room.broadcast(room.snapshot())
                if ko:
                    await _finalize(room)
            elif t == "finish" and room.status == "playing" and not me.finished_at:
                if room.mode == "game" or me.correct >= len(room.text):
                    if room.mode == "game":
                        me.outcome = "win" if msg.get("outcome") == "win" else "lose"
                        me.score = max(0, int(msg.get("score", 0)))
                    me.finished_at = room.elapsed()
                    await room.broadcast(room.snapshot())
                    if all(x.finished_at or not x.connected for x in room.players.values()):
                        await _finalize(room)
            elif t == "rematch" and user.id == room.host_id and room.status == "done":
                room.status, room.text = "waiting", random.choice(PASSAGES)
                room.start_ts = 0
                room.players = {k: v for k, v in room.players.items() if v.connected}
                for p in room.players.values():
                    p.reset()
                db = SessionLocal()
                try:
                    r = models.Room(code=room.code + secrets.token_hex(1).upper()[:2],
                                    host_id=room.host_id, is_public=room.public, text=room.text)
                    db.add(r); db.commit(); room.db_id = r.id
                finally:
                    db.close()
                await room.broadcast(room.snapshot())
            elif t == "ping":
                await ws.send_json({"type": "pong"})
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        if room.players.get(user.id) is me and me.ws is ws:
            await _drop(room, me)
