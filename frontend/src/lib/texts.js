// Practice/Nature text generators. Deterministic pools + random picks.
const WORDS = 'the of and to in is you that it he was for on are as with his they at be this from have or by one had not but what all were when we there can an your which their said if do will each about how up out them then she many some so these would other into has more her two like him see time could no make than first been its who now people my made over did down only way find use may water long little very after words called just where most know get through back much before go good new write our me man too any day same right look think also around another came come work three word must because does part even place well such here take why things help put years different away again off went old number great tell men say small every found still between name should home big give air line set own under read last never us left end along while might next sound below saw something thought both few those always looked show large often together asked house don world going want school important until form food keep children feet land side without boy once animals life enough took sometimes four head above kind began almost live page got earth need far hand high year mother light country father let night picture being study second soon story since white ever paper hard near sentence better best across during today however sure knew try told young sun thing whole hear example heard several change answer room sea against top turned learn point city play toward five using himself usually'.split(' ')
const SENTENCES = [
  'A gentle breeze carried the scent of blossoms across the quiet valley.',
  'Practice a little every day and your fingers will learn the way.',
  'The old lighthouse watched over the sea through every storm.',
  'She opened the window and let the morning light fill the room.',
  'Small habits, repeated daily, build the skills that last a lifetime.',
  'The river sparkled under the sun as the children skipped stones.',
  'Quick brown foxes jump over lazy dogs in the golden afternoon.',
  'He kept a notebook of every place he hoped to visit someday.',
  'Rain tapped softly on the roof while the kettle began to sing.',
  'Courage is taking the next step even when the path is unclear.',
]
const PARAGRAPHS = [
  'The morning mist lifted slowly from the hills as the village came to life. Bakers lit their ovens, fishermen checked their nets, and children ran along the stone path to school. Somewhere a bell rang twice, and the day began, calm and full of quiet promise.',
  'Learning to type is a lot like learning a musical instrument. At first every key feels like a separate note, awkward and slow. With patience your hands begin to remember the shapes, and the words start to flow like a melody you no longer have to think about.',
  'On the far side of the mountain there was a lake so clear that the sky seemed to live beneath it. Travelers who found it often stayed longer than they planned, skipping stones, listening to the wind, and promising themselves they would return one day.',
]
const CODE = [
  'const total = items.reduce((sum, item) => sum + item.price, 0);',
  'for (let i = 0; i < arr.length; i++) { if (arr[i] % 2 === 0) count++; }',
  'def fib(n): return n if n < 2 else fib(n - 1) + fib(n - 2)',
  'SELECT name, score FROM players WHERE score > 100 ORDER BY score DESC;',
  'function greet(name) { return `Hello, ${name}! Welcome back.`; }',
  'if (user && user.isActive) { navigate("/dashboard"); } else { logout(); }',
]
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const rnd = (n) => Math.floor(Math.random() * n)

export function makeWords(n = 25) { return Array.from({ length: n }, () => pick(WORDS)).join(' ') }
export function makeSentences(n = 3) { const s = [...SENTENCES].sort(() => Math.random() - 0.5); return s.slice(0, n).join(' ') }
export function makeParagraph() { return pick(PARAGRAPHS) }
export function makeNumbers(n = 14) { return Array.from({ length: n }, () => String(rnd(10 ** (1 + rnd(4))))).join(' ') }
export function makeSpecial(n = 10) {
  const sym = '!@#$%^&*()-_=+[]{};:\'",.<>/?'
  return Array.from({ length: n }, () => { const w = pick(WORDS); return rnd(2) ? w + sym[rnd(sym.length)] + rnd(100) : sym[rnd(sym.length)] + w }).join(' ')
}
export function makeCode() { return pick(CODE) }
export function makeCapitals(n = 14) { return Array.from({ length: n }, () => { const w = pick(WORDS); return rnd(2) ? w[0].toUpperCase() + w.slice(1) : w }).join(' ') }

export const PRACTICE_MODES = {
  words: { label: 'Words', make: () => makeWords(25) },
  sentences: { label: 'Sentences', make: () => makeSentences(3) },
  paragraph: { label: 'Paragraph', make: makeParagraph },
  capitals: { label: 'Capitals', make: () => makeCapitals(16) },
  numbers: { label: 'Numbers', make: () => makeNumbers(14) },
  special: { label: 'Special characters', make: () => makeSpecial(10) },
  code: { label: 'Code', make: makeCode },
}
export const GAME_WORDS = WORDS.filter(w => w.length >= 3 && w.length <= 7)
export const gameSentence = (level = 1) => makeSentences(Math.min(3, 1 + Math.floor(level / 3)))
export const gameWord = (level = 1) => { const max = Math.min(9, 4 + Math.floor(level / 2)); const pool = WORDS.filter(w => w.length <= max && w.length >= 3); return pick(pool) }
export { pick }
