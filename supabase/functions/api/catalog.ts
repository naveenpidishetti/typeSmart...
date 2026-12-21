export const GAME_IDS = [
  "battle", "dragon", "racing", "ninja", "zombie", "space", "sword", "parkour",
  "monster", "tower", "basketball", "hacker", "samurai", "runner", "boss",
];

export const AI_LEVELS: Record<string, number> = {
  beginner: 0.8,
  intermediate: 1.0,
  advanced: 1.25,
};

export const NATURE_ENVS = ["forest", "waterfall", "beach", "rain", "winter", "cherry", "autumn"];
export const SEASONS = ["auto", "spring", "summer", "rainy", "autumn", "winter"];
export const MAX_CPM = 1500;

export const LEVEL_TITLES = [
  "Beginner", "Rookie", "Apprentice", "Skilled Typist", "Advanced Typist",
  "Expert", "Master", "Elite", "Champion", "Legendary Typist",
];

export const AVATARS: Record<string, number> = {
  sora: 1, mika: 1, kaito: 3, hana: 5, ryu: 7, yuki: 10,
};

export const THEMES: Record<string, number> = {
  twilight: 1, sakura: 2, forest: 4, sunset: 6, aurora: 9,
};

export const ACHIEVEMENTS: Record<string, [string, string]> = {
  first_steps: ["First Steps", "Complete your first typing session"],
  speed_30: ["Quick Fingers", "Reach 30 WPM"],
  speed_60: ["Lightning Hands", "Reach 60 WPM"],
  speed_90: ["Storm Typist", "Reach 90 WPM"],
  perfect: ["Flawless", "Finish a session with 100% accuracy (20+ chars)"],
  stage_1: ["Home Base", "Complete Stage 1: Home Row"],
  stage_4: ["Rising Student", "Complete Stage 4"],
  stage_8: ["Academy Graduate", "Complete all 8 stages"],
  gamer: ["Arena Rookie", "Play your first game"],
  winner_5: ["Arena Champion", "Win 5 games"],
  all_games: ["Game Master", "Play 10 different games"],
  streak_3: ["On a Roll", "3-day streak"],
  streak_7: ["Week Warrior", "7-day streak"],
  nature: ["Peaceful Mind", "Finish a Nature Escape session"],
  level_5: ["Rising Star", "Reach level 5"],
  level_10: ["Legend", "Reach level 10"],
  mp_win: ["Rival Slayer", "Win an online multiplayer match"],
};

export const DAILY_POOL = [
  "Small steps every day lead to big results, so keep your fingers moving and your mind calm.",
  "The best typists are not the fastest at first; they are the ones who show up every single day.",
  "A gentle breeze carried cherry blossom petals across the quiet river while the town woke up.",
  "Focus on accuracy first, because speed always follows when your fingers know where to go.",
  "Under the golden maple leaves, a young adventurer opened a map and began a long journey.",
  "Precision, rhythm, and patience: three simple ideas that turn practice into real skill.",
  "Snow fell softly on the village rooftops as lanterns glowed warm against the evening sky.",
];

export const MULTIPLAYER_PASSAGES = [
  "The river bends around the old stone bridge, and the evening lanterns flicker on one by one as the village settles into a quiet and peaceful night.",
  "Every champion was once a beginner who refused to give up, so keep practicing a little each day and trust that your fingers will remember the way.",
  "Snowflakes drifted down over the rooftops while warm light spilled from the windows, and the whole valley felt calm, bright, and wonderfully still.",
  "Under a canopy of pink blossoms, two friends compared their favorite stories and promised to meet again when the next spring arrived.",
  "Accuracy builds confidence, confidence builds speed, and speed built on accuracy is the kind that lasts through every long and difficult passage.",
];

export interface LessonDef {
  id: string;
  stage: number;
  title: string;
  text: string;
  keys: string;
  kind: string;
  tip: string;
}

export interface StageDef {
  id: number;
  name: string;
  required_accuracy: number;
  xp_reward: number;
  explain: string;
  lessons: LessonDef[];
}

export const STAGES: StageDef[] = [
  {
    id: 1,
    name: "Home Row",
    required_accuracy: 90,
    xp_reward: 150,
    explain: "Rest your fingers on A S D F (left) and J K L ; (right). Thumbs hover over the space bar. Feel the small bumps on F and J \u2014 they tell your index fingers where home is.",
    lessons: [
      { id: "s1l1", stage: 1, title: "Index fingers: F and J", text: "ff jj fj jf fff jjj fjf jfj ff jj fj jf fjfj jfjf", keys: "fj", kind: "drill", tip: "Keep your index fingers on the bumps." },
      { id: "s1l2", stage: 1, title: "Middle fingers: D and K", text: "dd kk dk kd ddd kkk dfd kjk fd jk dkdk kdkd dj kf", keys: "dk", kind: "drill", tip: "" },
      { id: "s1l3", stage: 1, title: "Ring and little: S L A ;", text: "ss ll aa ;; sl as ;a sas l;l asl; sa;l asdf jkl;", keys: "sla;", kind: "drill", tip: "" },
      { id: "s1l4", stage: 1, title: "Home row mix", text: ";;fd; s;j sal dasaa fa; ;ffj as;jl jk jas ls lsaa fa; llsfj sjka sdfsa ;; f;f lls", keys: "asdfjkl;", kind: "drill", tip: "" },
      { id: "s1l5", stage: 1, title: "Home row test", text: "a sad lad; ask a dad; all fall; a flask falls; sad lads add salad; ask Jak; flash a jade; all lads ask dad", keys: "asdfjkl;", kind: "test", tip: "" },
    ],
  },
  {
    id: 2,
    name: "Top Row",
    required_accuracy: 90,
    xp_reward: 200,
    explain: "Reach up from home row without moving your wrist. Left hand: Q W E R T. Right hand: Y U I O P. Return your fingers to home row after every key.",
    lessons: [
      { id: "s2l1", stage: 2, title: "E R and U I", text: "ded frf juj kik ere uiu rei uer rue eri ure ired fur dir", keys: "erui", kind: "drill", tip: "" },
      { id: "s2l2", stage: 2, title: "W O and Q P", text: "sws lol aqa ;p; wow owl pow wop qwe poi pop wop qap", keys: "woqp", kind: "drill", tip: "" },
      { id: "s2l3", stage: 2, title: "T and Y", text: "ftf jyj tt yy tty yet toy try yay tray tyre type yeti", keys: "ty", kind: "drill", tip: "" },
      { id: "s2l4", stage: 2, title: "Top row mix", text: "rqp ewywr qype qpqpt urew yp teut tte qyoqu otou etpyu tp ouwwi wuuq oru wi eqo yeyyr", keys: "qwertyuiop", kind: "drill", tip: "" },
      { id: "s2l5", stage: 2, title: "Top row test", text: "water tree quiet your type pretty power write true pour potter outer tiptoe equity prowler", keys: "qwertyuiop", kind: "test", tip: "" },
    ],
  },
  {
    id: 3,
    name: "Bottom Row",
    required_accuracy: 90,
    xp_reward: 250,
    explain: "Curl your fingers down. Left hand: Z X C V B. Right hand: N M. Your index fingers cover two columns each, so travel carefully.",
    lessons: [
      { id: "s3l1", stage: 3, title: "V B and N M", text: "fvf fbf jnj jmj vb nm van ban man bum mob nub bunny", keys: "vbnm", kind: "drill", tip: "" },
      { id: "s3l2", stage: 3, title: "C and comma", text: "dcd k,k cc ,, ace cab cave dice nice vice mice", keys: "c,", kind: "drill", tip: "" },
      { id: "s3l3", stage: 3, title: "Z X and period", text: "aza sxs l.l zz xx .. zax fox box zone next mix", keys: "zx.", kind: "drill", tip: "" },
      { id: "s3l4", stage: 3, title: "Bottom row mix", text: "nxm vnbb nbb nbvv nnzc cbvzn mmccb zmz cxzn zncm bcc cb bvvx zc zx zm zzvc xmxn", keys: "zxcvbnm", kind: "drill", tip: "" },
      { id: "s3l5", stage: 3, title: "Bottom row test", text: "zinc box vex bank crumb mixed zombie convex cabin number blazing climb vacuum", keys: "zxcvbnm", kind: "test", tip: "" },
    ],
  },
  {
    id: 4,
    name: "Combined Letters",
    required_accuracy: 92,
    xp_reward: 300,
    explain: "Now every row works together. Focus on rhythm: even, steady keystrokes beat fast, messy ones.",
    lessons: [
      { id: "s4l1", stage: 4, title: "Letter pairs", text: "th he in er an re on at en nd ti es or te of ed is it al ar st", keys: "pairs", kind: "drill", tip: "" },
      { id: "s4l2", stage: 4, title: "Letter trios", text: "the and ing ion tio ent ere her ate ver ter tha ati for hat", keys: "trios", kind: "drill", tip: "" },
      { id: "s4l3", stage: 4, title: "Full alphabet drill", text: "qrwdfm jahd dfy wumsm lckjt dqcs ikd blmdp ggeixh bvv wbxwwx lpuos hpoz txbif has lsgmd kdhtw nyb defuxa ucica", keys: "abcdefghijklmnopqrstuvwxyz", kind: "drill", tip: "" },
      { id: "s4l4", stage: 4, title: "Pangrams", text: "the quick brown fox jumps over the lazy dog pack my box with five dozen liquor jugs", keys: "abcdefghijklmnopqrstuvwxyz", kind: "drill", tip: "" },
      { id: "s4l5", stage: 4, title: "Combined test", text: "npicj acpad zdjxu tce zxegy ctnewb fki yxkdn ayk zmwxq svbpl leuz hpw jgnmme rcrmbq trv kjffa bmdat tioog ihuuq paea pdftg ccw mztf", keys: "abcdefghijklmnopqrstuvwxyz", kind: "test", tip: "" },
    ],
  },
  {
    id: 5,
    name: "Words",
    required_accuracy: 92,
    xp_reward: 350,
    explain: "Words are chunks. Try to see the whole word and let your fingers flow through it.",
    lessons: [
      { id: "s5l1", stage: 5, title: "Simple words", text: "the sun and moon rise over the green hill while a small bird sings near the old red barn", keys: "words", kind: "drill", tip: "" },
      { id: "s5l2", stage: 5, title: "Medium words", text: "garden window mountain kitchen journey silver letter planet bridge pocket wonder forest river castle", keys: "words", kind: "drill", tip: "" },
      { id: "s5l3", stage: 5, title: "Difficult words", text: "rhythm necessary beautiful accommodate extraordinary conscience embarrass pronunciation questionnaire", keys: "words", kind: "drill", tip: "" },
      { id: "s5l4", stage: 5, title: "Word flow", text: "people think about little world still every again great after before change should around thing", keys: "words", kind: "drill", tip: "" },
      { id: "s5l5", stage: 5, title: "Words test", text: "adventure harmony library moment shadow whisper bright dream ocean spirit gentle journey puzzle", keys: "words", kind: "test", tip: "" },
    ],
  },
  {
    id: 6,
    name: "Sentences",
    required_accuracy: 93,
    xp_reward: 400,
    explain: "Sentences add spaces and punctuation. Keep your eyes on the text, not the keyboard.",
    lessons: [
      { id: "s6l1", stage: 6, title: "Short sentences", text: "The cat sat on the warm mat. Birds sing in the morning. We walk to school together.", keys: "sent", kind: "drill", tip: "" },
      { id: "s6l2", stage: 6, title: "Longer sentences", text: "When the evening sky turned orange, we sat by the river and listened to the quiet sounds of the forest.", keys: "sent", kind: "drill", tip: "" },
      { id: "s6l3", stage: 6, title: "Questions", text: "What time does the train leave? Can you help me find my keys? Why is the sky blue?", keys: "sent", kind: "drill", tip: "" },
      { id: "s6l4", stage: 6, title: "Proverbs", text: "A journey of a thousand miles begins with a single step. Practice makes progress.", keys: "sent", kind: "drill", tip: "" },
      { id: "s6l5", stage: 6, title: "Sentences test", text: "Every great typist started as a beginner, and every expert keeps learning something new each day.", keys: "sent", kind: "test", tip: "" },
    ],
  },
  {
    id: 7,
    name: "Paragraphs",
    required_accuracy: 94,
    xp_reward: 500,
    explain: "Long passages build stamina. Breathe, stay relaxed, and keep a steady pace.",
    lessons: [
      { id: "s7l1", stage: 7, title: "Morning walk", text: "The morning air was cool and fresh as Mika walked along the quiet path. Dew sparkled on the grass, and somewhere nearby a small stream trickled over smooth stones. It felt like the whole world was waking up slowly.", keys: "para", kind: "drill", tip: "" },
      { id: "s7l2", stage: 7, title: "The old library", text: "At the end of the street stood an old library with creaky wooden floors. Sunlight fell through tall windows onto rows of dusty books. Kaito loved to sit there, turning pages and imagining faraway places.", keys: "para", kind: "drill", tip: "" },
      { id: "s7l3", stage: 7, title: "Winter evening", text: "Snow drifted softly past the window while warm light glowed inside the house. Hana sipped her tea and watched the flakes pile up on the fence, one quiet moment after another.", keys: "para", kind: "drill", tip: "" },
      { id: "s7l4", stage: 7, title: "Practice and patience", text: "Learning to type well is not about rushing. It is about accuracy, rhythm, and patience. Each small session adds up, and before long your fingers will know the way without thinking.", keys: "para", kind: "drill", tip: "" },
      { id: "s7l5", stage: 7, title: "Paragraph test", text: "Beneath a sky full of drifting petals, the two friends shared stories until the lanterns came on. They promised to meet again when the next spring arrived, and the river carried their laughter downstream.", keys: "para", kind: "test", tip: "" },
    ],
  },
  {
    id: 8,
    name: "Advanced Typing",
    required_accuracy: 94,
    xp_reward: 700,
    explain: "Hold Shift with the opposite hand to your letter. Numbers sit on the top row; reach with the finger that owns that column.",
    lessons: [
      { id: "s8l1", stage: 8, title: "Capital letters", text: "Tokyo Kyoto Osaka Sapporo Nara Mika Kaito Hana Ryu Yuki Sora Alice Bob Carol Dan", keys: "caps", kind: "drill", tip: "" },
      { id: "s8l2", stage: 8, title: "Numbers", text: "12 34 56 78 90 2026 1999 3.14 42 100 365 24 7 808 1234567890", keys: "nums", kind: "drill", tip: "" },
      { id: "s8l3", stage: 8, title: "Punctuation", text: "Hello, world! Isn't it great? Yes: it's \"awesome\"; really - truly (and quite) wonderful.", keys: "punct", kind: "drill", tip: "" },
      { id: "s8l4", stage: 8, title: "Code snippets", text: "const sum = (a, b) => a + b; if (x > 0) { return x * 2; } for i in range(10): print(i)", keys: "code", kind: "drill", tip: "" },
      { id: "s8l5", stage: 8, title: "Advanced test", text: "def greet(name): return f\"Hi, {name}! You have 3 new messages at 10:45.\" # done", keys: "code", kind: "test", tip: "" },
    ],
  },
];

export const STAGE_INDEX: Record<number, StageDef> = Object.fromEntries(STAGES.map((s) => [s.id, s]));
export const LESSON_INDEX: Record<string, LessonDef> = Object.fromEntries(
  STAGES.flatMap((s) => s.lessons).map((l) => [l.id, l]),
);

export function lessonXp(lessonId: string): number {
  const stage = STAGE_INDEX[LESSON_INDEX[lessonId].stage];
  return Math.max(20, Math.floor(stage.xp_reward / 5));
}

export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelForXp(xp: number): number {
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + (4 * xp) / 50)) / 2));
}

export function titleForLevel(level: number): string {
  if (level <= LEVEL_TITLES.length) return LEVEL_TITLES[level - 1];
  const extra = level - 10;
  return `Legendary Typist ${extra <= 3 ? "I".repeat(extra) : extra}`;
}

export function levelInfo(xp: number) {
  const lv = levelForXp(xp);
  const lo = xpForLevel(lv);
  const hi = xpForLevel(lv + 1);
  return {
    level: lv,
    title: titleForLevel(lv),
    xp,
    level_start: lo,
    next_level_xp: hi,
    progress: Number(((xp - lo) / (hi - lo)).toFixed(4)),
  };
}

export function sessionXp(wpm: number, accuracy: number, correct: number, base = 0): number {
  if (correct < 5) return 0;
  let xp = base + correct * 0.3;
  const clamped = Math.max(0, Math.min(accuracy, 100)) / 100;
  xp *= 0.4 + 0.6 * clamped * clamped;
  xp += Math.min(wpm, 120) * 0.25;
  return Math.max(1, Math.round(xp));
}
