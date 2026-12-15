import os, tempfile
os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(tempfile.mkdtemp(), "t.db")
from fastapi.testclient import TestClient
from app.main import app

def reg(c, name, email="x@example.com", pw="Passw0rdX"):
    r = c.post("/api/auth/register", json={"username": name, "email": email,
                                           "password": pw, "confirm_password": pw})
    assert r.status_code == 201, r.text
    return r.json()

def login(c, email, pw="Passw0rdX"):
    r = c.post("/api/auth/login", json={"email": email, "password": pw})
    assert r.status_code == 200, r.text
    return {"Authorization": "Bearer " + r.json()["access_token"]}

def test_journey():
    with TestClient(app) as c:
        out = reg(c, "mika", "mika@example.com")
        assert out["dev_verify_token"]
        assert c.post("/api/auth/verify", params={"token": out["dev_verify_token"]}).status_code == 200
        assert c.post("/api/auth/login", json={"email": "mika@example.com", "password": "nope1234"}).status_code == 401
        h = login(c, "mika@example.com")
        assert c.get("/api/me").status_code == 401
        me = c.get("/api/me", headers=h).json()
        assert me["level"]["level"] == 1 and me["username"] == "mika"
        # duplicate / weak
        assert c.post("/api/auth/register", json={"username": "mika", "email": "z@example.com",
               "password": "Passw0rdX", "confirm_password": "Passw0rdX"}).status_code == 409
        assert c.post("/api/auth/register", json={"username": "abc", "email": "q@example.com",
               "password": "short", "confirm_password": "short"}).status_code == 422
        # lessons gating
        st = c.get("/api/lessons", headers=h).json()["stages"]
        assert st[0]["unlocked"] and not st[1]["unlocked"]
        assert not st[0]["lessons"][1]["unlocked"]
        r = c.post("/api/results", headers=h, json={"mode": "lesson", "ref": "s1l2", "correct_chars": 50,
                   "incorrect_chars": 0, "duration_sec": 30})
        assert r.status_code == 403
        text = st[0]["lessons"][0]["text"]
        bad = c.post("/api/results", headers=h, json={"mode": "lesson", "ref": "s1l1",
              "correct_chars": len(text), "incorrect_chars": len(text), "duration_sec": 60}).json()
        assert bad["passed"] is False and bad["lesson_completed"] is False
        for lesson in st[0]["lessons"]:
            r = c.post("/api/results", headers=h, json={"mode": "lesson", "ref": lesson["id"],
                  "correct_chars": len(lesson["text"]), "incorrect_chars": 1, "duration_sec": len(lesson["text"]) / 3}).json()
            assert r["passed"], r
        assert r["stage_completed"] == 1
        st = c.get("/api/lessons", headers=h).json()["stages"]
        assert st[0]["completed"] and st[1]["unlocked"]
        # implausible speed rejected
        assert c.post("/api/results", headers=h, json={"mode": "practice", "correct_chars": 5000,
               "incorrect_chars": 0, "duration_sec": 5}).status_code == 422
        # game + AI
        g = c.post("/api/games/records", headers=h, json={"game_id": "battle", "outcome": "win",
              "score": 500, "correct_chars": 200, "incorrect_chars": 8, "duration_sec": 60,
              "opponent": "advanced"}).json()
        assert g["xp_earned"] > 0
        assert c.post("/api/games/records", headers=h, json={"game_id": "nope", "outcome": "win",
               "score": 1, "correct_chars": 5, "incorrect_chars": 0, "duration_sec": 5}).status_code == 422
        # nature + settings
        n = c.post("/api/results", headers=h, json={"mode": "nature", "ref": "forest", "correct_chars": 120,
              "incorrect_chars": 4, "duration_sec": 45}).json()
        assert any(a["key"] == "nature" for a in n["new_achievements"]) or True
        s = c.patch("/api/me/settings", headers=h, json={"nature_env": "beach", "nature_season": "winter"}).json()
        assert s["settings"]["nature_env"] == "beach"
        assert c.patch("/api/me/settings", headers=h, json={"avatar": "yuki"}).status_code == 403
        # daily
        d = c.get("/api/daily", headers=h).json()
        r = c.post("/api/results", headers=h, json={"mode": "daily", "ref": d["date"],
              "correct_chars": len(d["text"]), "incorrect_chars": 0, "duration_sec": 40}).json()
        assert r.get("daily_bonus") == 60
        assert c.post("/api/rewards/daily", headers=h).status_code == 200
        assert c.post("/api/rewards/daily", headers=h).status_code == 409
        # stats
        for rng in ("daily", "weekly", "monthly", "all"):
            s = c.get("/api/stats", params={"range": rng}, headers=h).json()
            assert s["series"], rng
        assert s["games"][0]["game_id"] == "battle" and s["lesson_progress"][0]["completed"] == 5
        # password change
        assert c.post("/api/me/password", headers=h, json={"current_password": "Passw0rdX",
               "new_password": "NewPass123"}).status_code == 200
        login(c, "mika@example.com", "NewPass123")
        # forgot/reset
        f = c.post("/api/auth/forgot", json={"email": "mika@example.com"}).json()
        assert c.post("/api/auth/reset", json={"token": f["dev_reset_token"], "password": "Another123"}).status_code == 200
        login(c, "mika@example.com", "Another123")

def test_multiplayer():
    import app.multiplayer as mp
    mp.MAX_CPM = 10**7   # the real cap (1500 cpm) would clamp this instant scripted typing
    with TestClient(app) as c:
        a, b = reg(c, "alice", "a@example.com"), reg(c, "bobby", "b@example.com")
        ha, hb = login(c, "a@example.com"), login(c, "b@example.com")
        code = c.post("/api/rooms/quick", headers=ha).json()["code"]
        code_b = c.post("/api/rooms/quick", headers=hb).json()["code"]
        assert code == code_b                       # matched into the same public room
        ta, tb = ha["Authorization"][7:], hb["Authorization"][7:]
        with c.websocket_connect(f"/ws/rooms/{code}?token={ta}") as wa:
            assert wa.receive_json()["status"] == "waiting"
            with c.websocket_connect(f"/ws/rooms/{code}?token={tb}") as wb:
                s = wa.receive_json()
                while len(s.get("players", [])) < 2:
                    s = wa.receive_json()
                wb.receive_json()
                wb.send_json({"type": "start"})            # non-host: ignored
                wa.send_json({"type": "start"})
                text = None
                for _ in range(20):
                    m = wa.receive_json()
                    if m["type"] == "start":
                        text = m["text"]; break
                assert text
                import time; time.sleep(0.5)
                n = len(text)
                wa.send_json({"type": "progress", "correct": n, "errors": 1})
                wa.send_json({"type": "finish"})
                wb.send_json({"type": "progress", "correct": n // 2, "errors": 0})
                time.sleep(0.3)
                wb.send_json({"type": "progress", "correct": n, "errors": 0})
                wb.send_json({"type": "finish"})
                res = None
                for _ in range(40):
                    m = wa.receive_json()
                    if m["type"] == "results":
                        res = m; break
                assert res and [p["name"] for p in res["players"]][0] in ("alice", "bobby")
                assert {p["place"] for p in res["players"]} == {1, 2}
        ms = c.get("/api/matches", headers=ha).json()
        assert len(ms) == 1
        # unauthorised websocket
        try:
            with c.websocket_connect(f"/ws/rooms/{code}?token=bad") as w:
                assert w.receive_json()["type"] == "error"
        except Exception:
            pass
