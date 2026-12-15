// 15 playable games. `kind` picks the engine; `cfg` tunes it.
export const AI_LEVELS = {
  beginner:     { label: 'Beginner AI',     wpm: 22, acc: 0.88, speed: 0.8 },
  intermediate: { label: 'Intermediate AI', wpm: 38, acc: 0.93, speed: 1.0 },
  advanced:     { label: 'Advanced AI',     wpm: 58, acc: 0.97, speed: 1.25 },
}

export const GAMES = [
  { id: 'battle', name: 'Anime Battle Arena', kind: 'duel', color: '#ff7a59', sky: ['#ffb199', '#ff6a88'], blurb: 'Two warriors clash. Finish attack sentences to strike — accuracy sets the power.', how: 'Type the sentence. Finishing it launches an attack. Faster and cleaner typing hits harder.' },
  { id: 'dragon', name: 'Dragon Power Awakening', kind: 'duel', color: '#ffd93b', sky: ['#4b2a7b', '#1b0f3d'], blurb: 'Charge your aura with every key and transform. Unleash a beam at each sentence.', how: 'Every correct key charges energy. Complete sentences to fire. Destroy 4 crystals before time runs out.' },
  { id: 'racing', name: 'Cyber Racing', kind: 'race', color: '#35e0ff', sky: ['#1a0b3b', '#5a1a8f'], blurb: 'Neon track, rival racers. Typing is your throttle — finish a line for nitro.', how: 'Correct keys accelerate, mistakes slow you. Complete a line for a nitro boost. Beat the AI to the finish.' },
  { id: 'ninja', name: 'Ninja Survival', kind: 'survive', color: '#9b8cff', sky: ['#2b2d6e', '#0d0f2e'], blurb: 'Shadows rush in from both sides. Slice each one by typing its word.', how: 'Type the first letter of a word to lock on, then finish it. Don\'t let them reach you.' },
  { id: 'zombie', name: 'Zombie Apocalypse', kind: 'survive', color: '#8fd07a', sky: ['#3a4a2e', '#171f12'], blurb: 'The horde shuffles closer. Type words to drop them — and don\'t slip.', how: 'Type the words to eliminate zombies. Every mistake lets the whole horde step closer.' },
  { id: 'space', name: 'Space Defender', kind: 'survive', color: '#6cc5f0', sky: ['#0b1d4d', '#02040f'], blurb: 'Alien ships dive at your fighter. Fire lasers with your keys, bomb them with phrases.', how: 'Type ship words to fire lasers. Bomb ships carry phrases: finish one to clear the screen.' },
  { id: 'sword', name: 'Sword Master', kind: 'duel', color: '#cfd8ff', sky: ['#8aa4d6', '#33406b'], blurb: 'Cut down three foes. Perfect lines are critical hits; mistakes dull your blade.', how: 'Finish a sentence without a mistake for a critical hit. Each error reduces your power.' },
  { id: 'parkour', name: 'Anime Parkour', kind: 'runner', color: '#ffbf6b', sky: ['#ffd9a0', '#ff9f4a'], blurb: 'Vault, slide and jump across the rooftops. Your typing keeps the momentum.', how: 'Type the action word on each obstacle in time. Keep your momentum meter high.' },
  { id: 'monster', name: 'Monster Hunter', kind: 'duel', color: '#c56cf0', sky: ['#2f6d4f', '#10261c'], blurb: 'Hunt five monsters, each stronger than the last. Chain combos to drop them.', how: 'Type attack combos. Defeating a monster unlocks the next stage.' },
  { id: 'tower', name: 'Tower Climber', kind: 'tower', color: '#ff9fc0', sky: ['#7fc8ea', '#cdeedd'], blurb: 'Climb ten floors. Each sentence takes you up, and the higher you go the harder it gets.', how: 'Finish each floor\'s text before its timer runs out. Reach floor 10.' },
  { id: 'basketball', name: 'Typing Basketball', kind: 'hoops', color: '#ff9f4a', sky: ['#3b2a63', '#18102e'], blurb: 'Every word is a shot. Clean, fast typing sinks threes.', how: 'Each word you finish is a shot. Fewer mistakes and faster typing make better shots.' },
  { id: 'hacker', name: 'Cyber Hacker', kind: 'hacker', color: '#39ff88', sky: ['#031a0f', '#000'], blurb: 'Crack firewalls by typing commands before the countdown hits zero.', how: 'Type each command before its timer expires. Break through all firewall levels.' },
  { id: 'samurai', name: 'Samurai Duel', kind: 'duel', color: '#ffe1ec', sky: ['#ffc4d9', '#8a5a9a'], blurb: 'Blades drawn, nerves steady. Wait for the signal, then out-type your rival.', how: 'Wait for DRAW! then finish the phrase before your rival. First to 3 wins.' },
  { id: 'runner', name: 'Endless Runner', kind: 'runner', color: '#5cb85c', sky: ['#9fdcf8', '#cdeedd'], blurb: 'The path never ends. Jump hurdles and snatch coins with your words.', how: 'Type the word above each hurdle to jump it. Collect coins. Three hits and it\'s over.' },
  { id: 'boss', name: 'Boss Battle', kind: 'duel', color: '#ff5c5c', sky: ['#4a1530', '#14040f'], blurb: 'A towering boss, three phases, three different typing trials.', how: 'Phase 1: words. Phase 2: sentences. Phase 3: numbers & symbols. Survive all three.' },
]
export const GAME_BY_ID = Object.fromEntries(GAMES.map(g => [g.id, g]))
