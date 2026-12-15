"""Structured lesson catalog (served by /api/lessons). Content is generated deterministically
so every user sees the same lessons, and unlock rules are enforced server-side."""
import random

HOME = "asdfjkl;"
TOP = "qwertyuiop"
BOTTOM = "zxcvbnm"

def _drill(chars: str, n_words: int, seed: int, wmin=2, wmax=5) -> str:
    rng = random.Random(seed)
    words = []
    for _ in range(n_words):
        k = rng.randint(wmin, wmax)
        words.append("".join(rng.choice(chars) for _ in range(k)))
    return " ".join(words)

def _lesson(sid, n, title, text, keys="", kind="drill", tip=""):
    return {"id": f"s{sid}l{n}", "stage": sid, "title": title, "text": text,
            "keys": keys, "kind": kind, "tip": tip}

def _build():
    S = []
    # ---- Stage 1: Home row
    S.append({"id": 1, "name": "Home Row", "required_accuracy": 90, "xp_reward": 150,
        "explain": "Rest your fingers on A S D F (left) and J K L ; (right). Thumbs hover over the space bar. "
                   "Feel the small bumps on F and J — they tell your index fingers where home is.",
        "lessons": [
            _lesson(1, 1, "Index fingers: F and J", "ff jj fj jf fff jjj fjf jfj ff jj fj jf fjfj jfjf", "fj",
                    tip="Keep your index fingers on the bumps."),
            _lesson(1, 2, "Middle fingers: D and K", "dd kk dk kd ddd kkk dfd kjk fd jk dkdk kdkd dj kf", "dk"),
            _lesson(1, 3, "Ring and little: S L A ;", "ss ll aa ;; sl as ;a sas l;l asl; sa;l asdf jkl;", "sla;"),
            _lesson(1, 4, "Home row mix", _drill(HOME, 18, 11), HOME),
            _lesson(1, 5, "Home row test", "a sad lad; ask a dad; all fall; a flask falls; "
                    "sad lads add salad; ask Jak; flash a jade; all lads ask dad", HOME, "test"),
    ]})
    # ---- Stage 2: Top row
    S.append({"id": 2, "name": "Top Row", "required_accuracy": 90, "xp_reward": 200,
        "explain": "Reach up from home row without moving your wrist. Left hand: Q W E R T. Right hand: Y U I O P. "
                   "Return your fingers to home row after every key.",
        "lessons": [
            _lesson(2, 1, "E R and U I", "ded frf juj kik ere uiu rei uer rue eri ure ired fur dir", "eruI".lower()),
            _lesson(2, 2, "W O and Q P", "sws lol aqa ;p; wow owl pow wop qwe poi pop wop qap", "woqp"),
            _lesson(2, 3, "T and Y", "ftf jyj tt yy tty yet toy try yay tray tyre type yeti", "ty"),
            _lesson(2, 4, "Top row mix", _drill(TOP, 18, 22), TOP),
            _lesson(2, 5, "Top row test", "water tree quiet your type pretty power write true "
                    "pour potter outer tiptoe equity prowler", TOP, "test"),
    ]})
    # ---- Stage 3: Bottom row
    S.append({"id": 3, "name": "Bottom Row", "required_accuracy": 90, "xp_reward": 250,
        "explain": "Curl your fingers down. Left hand: Z X C V B. Right hand: N M. "
                   "Your index fingers cover two columns each, so travel carefully.",
        "lessons": [
            _lesson(3, 1, "V B and N M", "fvf fbf jnj jmj vb nm van ban man bum mob nub bunny", "vbnm"),
            _lesson(3, 2, "C and comma", "dcd k,k cc ,, ace cab cave dice nice vice mice", "c,"),
            _lesson(3, 3, "Z X and period", "aza sxs l.l zz xx .. zax fox box zone next mix", "zx."),
            _lesson(3, 4, "Bottom row mix", _drill(BOTTOM, 18, 33), BOTTOM),
            _lesson(3, 5, "Bottom row test", "zinc box vex bank crumb mixed zombie convex cabin "
                    "number blazing climb vacuum", BOTTOM, "test"),
    ]})
    # ---- Stage 4: Combined letters
    alpha = "abcdefghijklmnopqrstuvwxyz"
    S.append({"id": 4, "name": "Combined Letters", "required_accuracy": 92, "xp_reward": 300,
        "explain": "Now every row works together. Focus on rhythm: even, steady keystrokes beat fast, messy ones.",
        "lessons": [
            _lesson(4, 1, "Letter pairs", "th he in er an re on at en nd ti es or te of ed is it al ar st", "pairs"),
            _lesson(4, 2, "Letter trios", "the and ing ion tio ent ere her ate ver ter tha ati for hat", "trios"),
            _lesson(4, 3, "Full alphabet drill", _drill(alpha, 20, 44, 3, 6), alpha),
            _lesson(4, 4, "Pangrams", "the quick brown fox jumps over the lazy dog pack my box with five dozen "
                    "liquor jugs", alpha),
            _lesson(4, 5, "Combined test", _drill(alpha, 24, 45, 3, 6), alpha, "test"),
    ]})
    # ---- Stage 5: Words
    S.append({"id": 5, "name": "Words", "required_accuracy": 92, "xp_reward": 350,
        "explain": "Words are chunks. Try to see the whole word and let your fingers flow through it.",
        "lessons": [
            _lesson(5, 1, "Simple words", "the sun and moon rise over the green hill while a small bird sings "
                    "near the old red barn", "words"),
            _lesson(5, 2, "Medium words", "garden window mountain kitchen journey silver letter planet "
                    "bridge pocket wonder forest river castle", "words"),
            _lesson(5, 3, "Difficult words", "rhythm necessary beautiful accommodate extraordinary "
                    "conscience embarrass pronunciation questionnaire", "words"),
            _lesson(5, 4, "Word flow", "people think about little world still every again great after "
                    "before change should around thing", "words"),
            _lesson(5, 5, "Words test", "adventure harmony library moment shadow whisper bright dream "
                    "ocean spirit gentle journey puzzle", "words", "test"),
    ]})
    # ---- Stage 6: Sentences
    S.append({"id": 6, "name": "Sentences", "required_accuracy": 93, "xp_reward": 400,
        "explain": "Sentences add spaces and punctuation. Keep your eyes on the text, not the keyboard.",
        "lessons": [
            _lesson(6, 1, "Short sentences", "The cat sat on the warm mat. Birds sing in the morning. "
                    "We walk to school together.", "sent"),
            _lesson(6, 2, "Longer sentences", "When the evening sky turned orange, we sat by the river and "
                    "listened to the quiet sounds of the forest.", "sent"),
            _lesson(6, 3, "Questions", "What time does the train leave? Can you help me find my keys? "
                    "Why is the sky blue?", "sent"),
            _lesson(6, 4, "Proverbs", "A journey of a thousand miles begins with a single step. "
                    "Practice makes progress.", "sent"),
            _lesson(6, 5, "Sentences test", "Every great typist started as a beginner, and every expert "
                    "keeps learning something new each day.", "sent", "test"),
    ]})
    # ---- Stage 7: Paragraphs
    S.append({"id": 7, "name": "Paragraphs", "required_accuracy": 94, "xp_reward": 500,
        "explain": "Long passages build stamina. Breathe, stay relaxed, and keep a steady pace.",
        "lessons": [
            _lesson(7, 1, "Morning walk", "The morning air was cool and fresh as Mika walked along the quiet "
                    "path. Dew sparkled on the grass, and somewhere nearby a small stream trickled over smooth "
                    "stones. It felt like the whole world was waking up slowly.", "para"),
            _lesson(7, 2, "The old library", "At the end of the street stood an old library with creaky "
                    "wooden floors. Sunlight fell through tall windows onto rows of dusty books. Kaito loved "
                    "to sit there, turning pages and imagining faraway places.", "para"),
            _lesson(7, 3, "Winter evening", "Snow drifted softly past the window while warm light glowed "
                    "inside the house. Hana sipped her tea and watched the flakes pile up on the fence, "
                    "one quiet moment after another.", "para"),
            _lesson(7, 4, "Practice and patience", "Learning to type well is not about rushing. It is about "
                    "accuracy, rhythm, and patience. Each small session adds up, and before long your "
                    "fingers will know the way without thinking.", "para"),
            _lesson(7, 5, "Paragraph test", "Beneath a sky full of drifting petals, the two friends shared "
                    "stories until the lanterns came on. They promised to meet again when the next spring "
                    "arrived, and the river carried their laughter downstream.", "para", "test"),
    ]})
    # ---- Stage 8: Advanced
    S.append({"id": 8, "name": "Advanced Typing", "required_accuracy": 94, "xp_reward": 700,
        "explain": "Hold Shift with the opposite hand to your letter. Numbers sit on the top row; "
                   "reach with the finger that owns that column.",
        "lessons": [
            _lesson(8, 1, "Capital letters", "Tokyo Kyoto Osaka Sapporo Nara Mika Kaito Hana Ryu Yuki "
                    "Sora Alice Bob Carol Dan", "caps"),
            _lesson(8, 2, "Numbers", "12 34 56 78 90 2026 1999 3.14 42 100 365 24 7 808 1234567890", "nums"),
            _lesson(8, 3, "Punctuation", "Hello, world! Isn't it great? Yes: it's \"awesome\"; really - "
                    "truly (and quite) wonderful.", "punct"),
            _lesson(8, 4, "Code snippets", "const sum = (a, b) => a + b; if (x > 0) { return x * 2; } "
                    "for i in range(10): print(i)", "code"),
            _lesson(8, 5, "Advanced test", "def greet(name): return f\"Hi, {name}! You have 3 new "
                    "messages at 10:45.\" # done", "code", "test"),
    ]})
    return S

STAGES = _build()
LESSON_INDEX = {l["id"]: l for s in STAGES for l in s["lessons"]}
STAGE_INDEX = {s["id"]: s for s in STAGES}


def lesson_xp(lesson_id: str) -> int:
    stage = STAGE_INDEX[LESSON_INDEX[lesson_id]["stage"]]
    return max(20, stage["xp_reward"] // 5)
