"""XP, levels, streaks and achievements. All rewards are computed server-side."""
from datetime import date, timedelta
import math
from sqlalchemy import func
from sqlalchemy.orm import Session
from . import models

LEVEL_TITLES = ["Beginner", "Rookie", "Apprentice", "Skilled Typist", "Advanced Typist",
                "Expert", "Master", "Elite", "Champion", "Legendary Typist"]

def xp_for_level(level: int) -> int:
    """Total XP needed to *reach* a level. L1=0, L2=100, L3=300, L4=600 ..."""
    return 50 * level * (level - 1)

def level_for_xp(xp: int) -> int:
    # invert 50*L*(L-1) <= xp
    return max(1, int((1 + math.sqrt(1 + 4 * xp / 50)) / 2))

def title_for_level(level: int) -> str:
    if level <= len(LEVEL_TITLES):
        return LEVEL_TITLES[level - 1]
    return f"Legendary Typist {'I' * min(level - 10, 3) if level - 10 <= 3 else level - 10}"

def level_info(xp: int) -> dict:
    lv = level_for_xp(xp)
    lo, hi = xp_for_level(lv), xp_for_level(lv + 1)
    return {"level": lv, "title": title_for_level(lv), "xp": xp, "level_start": lo,
            "next_level_xp": hi, "progress": round((xp - lo) / (hi - lo), 4)}

AVATARS = {  # key: level required
    "sora": 1, "mika": 1, "kaito": 3, "hana": 5, "ryu": 7, "yuki": 10,
}
THEMES = {"twilight": 1, "sakura": 2, "forest": 4, "sunset": 6, "aurora": 9}

ACHIEVEMENTS = {
    "first_steps":   ("First Steps", "Complete your first typing session"),
    "speed_30":      ("Quick Fingers", "Reach 30 WPM"),
    "speed_60":      ("Lightning Hands", "Reach 60 WPM"),
    "speed_90":      ("Storm Typist", "Reach 90 WPM"),
    "perfect":       ("Flawless", "Finish a session with 100% accuracy (20+ chars)"),
    "stage_1":       ("Home Base", "Complete Stage 1: Home Row"),
    "stage_4":       ("Rising Student", "Complete Stage 4"),
    "stage_8":       ("Academy Graduate", "Complete all 8 stages"),
    "gamer":         ("Arena Rookie", "Play your first game"),
    "winner_5":      ("Arena Champion", "Win 5 games"),
    "all_games":     ("Game Master", "Play 10 different games"),
    "streak_3":      ("On a Roll", "3-day streak"),
    "streak_7":      ("Week Warrior", "7-day streak"),
    "nature":        ("Peaceful Mind", "Finish a Nature Escape session"),
    "level_5":       ("Rising Star", "Reach level 5"),
    "level_10":      ("Legend", "Reach level 10"),
    "mp_win":        ("Rival Slayer", "Win an online multiplayer match"),
}


def session_xp(wpm: float, accuracy: float, correct: int, base: int = 0) -> int:
    """Rewards accuracy first, then speed; tiny sessions earn almost nothing (anti-farming)."""
    if correct < 5:
        return 0
    xp = base + correct * 0.3
    xp *= 0.4 + 0.6 * max(0.0, min(accuracy, 100) / 100) ** 2
    xp += min(wpm, 120) * 0.25
    return max(1, int(round(xp)))


def touch_streak(profile: models.Profile, today: date | None = None):
    today = today or date.today()
    if profile.last_active == today:
        return
    if profile.last_active == today - timedelta(days=1):
        profile.streak += 1
    else:
        profile.streak = 1
    profile.best_streak = max(profile.best_streak, profile.streak)
    profile.last_active = today


def award(db: Session, user: models.User, xp: int) -> dict:
    """Add XP, update streak, unlock achievements. Returns level-up info for the UI."""
    p = user.profile
    before = level_for_xp(p.xp)
    p.xp += max(0, xp)
    touch_streak(p)
    after = level_for_xp(p.xp)
    unlocked = check_achievements(db, user)
    return {"xp_earned": xp, "leveled_up": after > before, "new_level": after,
            "level": level_info(p.xp), "streak": p.streak, "new_achievements": unlocked}


def _grant(db, user_id, key, unlocked):
    exists = db.query(models.Achievement).filter_by(user_id=user_id, key=key).first()
    if not exists:
        db.add(models.Achievement(user_id=user_id, key=key))
        unlocked.append({"key": key, "name": ACHIEVEMENTS[key][0], "desc": ACHIEVEMENTS[key][1]})


def check_achievements(db: Session, user: models.User) -> list:
    from .lessons import STAGES
    db.flush()
    uid, p, out = user.id, user.profile, []
    R, G = models.TypingResult, models.GameRecord
    n_results = db.query(func.count(R.id)).filter(R.user_id == uid).scalar()
    best = db.query(func.max(R.wpm)).filter(R.user_id == uid).scalar() or 0
    best_g = db.query(func.max(G.wpm)).filter(G.user_id == uid).scalar() or 0
    best = max(best, best_g)
    if n_results: _grant(db, uid, "first_steps", out)
    for t in (30, 60, 90):
        if best >= t: _grant(db, uid, f"speed_{t}", out)
    if db.query(R.id).filter(R.user_id == uid, R.accuracy >= 100, R.correct_chars >= 20).first():
        _grant(db, uid, "perfect", out)
    if db.query(R.id).filter(R.user_id == uid, R.mode == "nature").first():
        _grant(db, uid, "nature", out)
    done = {r.lesson_id for r in db.query(models.LessonProgress)
            .filter_by(user_id=uid, completed=True)}
    for s in STAGES:
        if all(l["id"] in done for l in s["lessons"]):
            if s["id"] in (1, 4, 8):
                _grant(db, uid, f"stage_{s['id']}", out)
    if db.query(G.id).filter(G.user_id == uid).first(): _grant(db, uid, "gamer", out)
    if db.query(func.count(G.id)).filter(G.user_id == uid, G.outcome == "win").scalar() >= 5:
        _grant(db, uid, "winner_5", out)
    if db.query(func.count(func.distinct(G.game_id))).filter(G.user_id == uid).scalar() >= 10:
        _grant(db, uid, "all_games", out)
    if p.streak >= 3: _grant(db, uid, "streak_3", out)
    if p.streak >= 7: _grant(db, uid, "streak_7", out)
    lv = level_for_xp(p.xp)
    if lv >= 5: _grant(db, uid, "level_5", out)
    if lv >= 10: _grant(db, uid, "level_10", out)
    if db.query(models.MatchResult.id).filter_by(user_id=uid, placement=1).first():
        _grant(db, uid, "mp_win", out)
    return out
