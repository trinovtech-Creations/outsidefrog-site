// fufu 3D lab: the lessons. Five levels (Grades 1 to 5), each with English and Maths.
// Based on the suggested draft syllabus; these are sample lessons made for this page,
// not lessons taken from the fufu device.
//
// Round kinds:
//   build : children put cubes into the slot chain. answer = the cube labels in order.
//   choose: children press one of the four dot buttons on the keypad. ok = index of the right option.
//   talk  : a speaking task with a one-minute timer.
// Fields: ask (screen title), say (spoken prompt), pic (screen picture), line (the slot line, '#' = a slot),
//         extra (extra cubes in the tray), tip (hint), word (spoken after a right answer), echo (ask the child to say it).

window.F = window.F || {};
{
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  const digits = (n) => String(n).split('');
  const holes = (s) => '#'.repeat(String(s).length);
  const extraFrom = (pool, not, k) => shuffle(pool.filter((x) => !not.includes(x))).slice(0, k);
  const extraDigits = (ans, k = 3) => extraFrom('0123456789'.split(''), ans, k);
  const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  // a choose round: the first option given is the right one; the options are shuffled
  const ch = (o) => { const opts = shuffle(o.opts); return { ...o, kind: 'choose', ok: opts.indexOf(o.opts[0]), opts } };
  // a choose round from numbers: unique options around the right one
  const numOpts = (right, wrong) => { const s = [right]; for (const w of wrong) if (!s.includes(w) && s.length < 4) s.push(w); let d = 1; while (s.length < 4) { const v = typeof right === 'number' ? right + d : right + ' ' + d; if (!s.includes(v)) s.push(v); d = d > 0 ? -d : -d + 1 } return s };
  const FRUIT = ['🍎', '⭐', '🐟', '🎈', '🍌', '🌸']

  // ---------- English ----------
  const firstSound = () => [['sun', '☀️'], ['ant', '🐜'], ['tiger', '🐯'], ['pig', '🐷'], ['nest', '🪺'], ['moon', '🌙'], ['dog', '🐶'], ['cat', '🐱']]
    .map(([w, e]) => ({ kind: 'build', ask: 'Find the first sound', say: `Find the first sound of ${w}. ${w}.`, pic: e, line: '#' + w.slice(1), answer: [w[0]], extra: extraFrom('satpinmdgcob'.split(''), [w[0]], 3), tip: `${w} starts with the letter ${w[0]}.`, word: w }))

  const spell = (list, ask) => list.map(([w, e]) => ({ kind: 'build', ask, say: `Build the word ${w}. ${w}.`, pic: e, line: holes(w), answer: w.split(''), extra: extraFrom('aeioustnprmdlbch'.split(''), w.split(''), 2), tip: `Say it slowly, one sound at a time: ${w.split('').join(', ')}.`, word: w, echo: true }))

  const sentence = (list) => list.map(([words, e, extra]) => ({ kind: 'build', ask: 'Build the sentence', say: `Build the sentence. ${words.join(' ')}.`, pic: e, line: words.map(() => '#').join(' ') + '.', answer: words, extra, tip: `Listen again. The sentence starts with ${words[0]}.`, word: words.join(' '), echo: true }))

  const compound = () => [['sunflower', '🌻', ['sun', 'flower'], ['moon', 'bell']], ['rainbow', '🌈', ['rain', 'bow'], ['snow', 'ball']], ['football', '⚽', ['foot', 'ball'], ['hand', 'bag']], ['toothbrush', '🪥', ['tooth', 'brush'], ['hair', 'paste']], ['cupcake', '🧁', ['cup', 'cake'], ['tea', 'board']]]
    .map(([w, e, parts, extra]) => ({ kind: 'build', ask: 'Join two words', say: 'Join two small words to make the name of this picture.', pic: e, line: '##', answer: parts, extra, tip: `It is a ${parts[0]} and a ${parts[1]}.`, word: w, echo: true }))

  const passages = (list, ask) => list.map(([text, q, opts]) => ch({ ask, say: `${text} ${q}`, pic: { text, q }, opts, tip: 'Read the story again. The answer is in the words.' }))

  const storyOrder = () => [['Sita planted a seed.', 'She watered it every day.', 'A sunflower grew tall.'], ['Raj put on his shoes.', 'He walked to the bus stop.', 'He got on the school bus.'], ['Mum mixed flour and milk.', 'She baked a cake.', 'We ate the cake together.'], ['The sky became dark.', 'It started to rain.', 'We opened our umbrellas.']]
    .map((s) => {
      const shown = shuffle([0, 1, 2]); const L = ['A', 'B', 'C']
      const right = [0, 1, 2].map((i) => L[shown.indexOf(i)]).join(', ')
      const perms = ['A, B, C', 'A, C, B', 'B, A, C', 'B, C, A', 'C, A, B', 'C, B, A'].filter((p) => p !== right)
      return ch({ ask: 'Put the story in order', say: 'Read the three sentences. Which order tells the story?', pic: { story: shown.map((i, k) => `${L[k]}. ${s[i]}`) }, opts: [right, ...shuffle(perms).slice(0, 3)], tip: 'What happens first? Start there.' })
    })

  const talk = () => [['My favourite animal', ['What it looks like', 'Where it lives', 'Why you like it']], ['My best day', ['Where you were', 'Who was there', 'What you did']], ['My school', ['Its name and place', 'Your class', 'What you like most']], ['A food I love', ['What it is', 'How it tastes', 'When you eat it']]]
    .map(([topic, help]) => ({ kind: 'talk', ask: 'One-minute talk', say: `Talk for one minute about: ${topic}. Use first, then and finally.`, topic, help, secs: 60 }))

  // ---------- Maths ----------
  const count = () => times(5, () => { const n = R(1, 10), e = pick(FRUIT); return { kind: 'build', ask: 'How many?', say: 'Count them. How many are there?', pic: { count: n, e }, line: holes(n), answer: digits(n), extra: extraDigits(digits(n)), tip: 'Point at each one as you count: one, two, three…', word: String(n) } })
  // 4 and 6 cubes first, then 1 to 10, 11 to 20 and the whole train from 1 to 20
  const train = () => [[4, 0], [6, 0], [10, 1], [10, 11], [20, 1]].map(([n, from]) => { const s = from || R(1, 21 - n), seq = Array.from({ length: n }, (_, k) => String(s + k)); return { kind: 'build', ask: n === 20 ? 'The big number train' : 'Put them in order', say: n === 20 ? 'Put all the numbers from 1 to 20 in order, smallest first.' : 'Put the numbers in order, smallest first.', line: seq.map(() => '#').join(' '), answer: seq, extra: [], tip: `Start with ${s}, the smallest.`, word: seq.join(', ') } })
  const add20 = () => times(5, (i) => { const a = R(1, i < 3 ? 5 : 9), b = R(1, i < 3 ? 5 : 9), c = a + b, e = pick(FRUIT); return { kind: 'build', ask: 'Add them', say: `${a} plus ${b}. How many in all?`, pic: c <= 10 ? { sum: [a, b], e } : null, line: `${a} + ${b} = ${holes(c)}`, answer: digits(c), extra: extraDigits(digits(c)), tip: `Start at ${a} and count on ${b} more.`, word: `${a} plus ${b} is ${c}` } })
  const take10 = () => times(5, () => { const a = R(3, 10), b = R(1, a - 1), c = a - b, e = pick(FRUIT); return { kind: 'build', ask: 'Take away', say: `${a} take away ${b}. How many are left?`, pic: { take: [a, b], e }, line: `${a} − ${b} = #`, answer: digits(c), extra: extraDigits(digits(c)), tip: `Cross out ${b} and count what is left.`, word: `${a} take away ${b} is ${c}` } })
  const SHAPE_TIP = { circle: 'A circle is round, with no corners.', square: 'A square has 4 equal sides.', triangle: 'A triangle has 3 sides.', rectangle: 'A rectangle has 2 long sides and 2 short sides.', star: 'A star has 5 points.' }
  const shapes = () => shuffle(Object.keys(SHAPE_TIP)).map((s) => ch({ ask: 'Find the shape', say: `Find the ${s}.`, opts: [{ shape: s }, ...shuffle(Object.keys(SHAPE_TIP).filter((x) => x !== s)).slice(0, 3).map((x) => ({ shape: x }))], tip: SHAPE_TIP[s] }))

  const tensOnes = () => times(5, () => { const t = R(1, 9), o = R(0, 9), n = t * 10 + o; return { kind: 'build', ask: 'Tens and ones', say: `${t} tens and ${o} ones. Build the number.`, pic: { tens: t, ones: o }, line: '##', answer: digits(n), extra: extraDigits(digits(n)), tip: `${t} tens make ${t * 10}. Add ${o} more.`, word: String(n) } })
  const addCarry = () => times(5, () => { let a, b; do { a = R(15, 59); b = R(15, 39) } while ((a % 10) + (b % 10) < 10); const c = a + b; return { kind: 'build', ask: 'Add with carry', say: `${a} plus ${b}.`, line: `${a} + ${b} = ${holes(c)}`, answer: digits(c), extra: extraDigits(digits(c)), tip: `Add the ones first: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}. Carry 1 ten.`, word: `${a} plus ${b} is ${c}` } })
  const sub2 = () => times(5, () => { const a = R(30, 99), b = R(11, a - 10), c = a - b; return { kind: 'build', ask: 'Take away', say: `${a} take away ${b}.`, line: `${a} − ${b} = ${holes(c)}`, answer: digits(c), extra: extraDigits(digits(c)), tip: (a % 10) < (b % 10) ? `${a % 10} is less than ${b % 10}, so borrow 1 ten first.` : 'Take away the ones first, then the tens.', word: `${a} take away ${b} is ${c}` } })
  const skip = () => times(5, () => { const st = pick([2, 5, 10]), s = st * R(1, 5), c = s + 3 * st; return { kind: 'build', ask: `Count in ${st}s`, say: `Count in ${st}s. ${s}, ${s + st}, ${s + 2 * st}. What comes next?`, line: `${s}, ${s + st}, ${s + 2 * st}, ${holes(c)}`, answer: digits(c), extra: extraDigits(digits(c)), tip: `Add ${st} to ${s + 2 * st}.`, word: String(c) } })
  const clockName = (h, half) => half ? `half past ${h}` : `${h} o'clock`
  const clock = () => times(5, () => { const h = R(1, 12), half = Math.random() < .5, nx = (h % 12) + 1, pv = ((h + 10) % 12) + 1; return ch({ ask: 'What time is it?', say: 'Look at the clock. What time is it?', pic: { clock: [h, half ? 30 : 0] }, opts: [clockName(h, half), clockName(h, !half), clockName(nx, half), clockName(pv, !half)], tip: 'The short hand shows the hour. The long hand on 12 means o\'clock; on 6 means half past.' }) })

  const tables = () => times(5, () => { const a = R(2, 10), b = R(2, 10), c = a * b; return { kind: 'build', ask: 'Tables race', say: `${a} times ${b}.`, line: `${a} × ${b} = ${holes(c)}`, answer: digits(c), extra: extraDigits(digits(c)), tip: `${a} groups of ${b}. Count in ${b}s, ${a} times.`, word: `${a} times ${b} is ${c}` } })
  const share = () => times(5, () => { const k = pick([2, 3, 4]), each = R(2, 6), n = k * each; return { kind: 'build', ask: 'Share fairly', say: `Share ${n} sweets among ${k} children. How many does each child get?`, pic: { share: [n, k] }, line: `${n} ÷ ${k} = ${holes(each)}`, answer: digits(each), extra: extraDigits(digits(each)), tip: 'Give one to each child, again and again, until none are left.', word: `Each child gets ${each}` } })
  const FR = ['1/2', '1/3', '2/3', '1/4', '3/4']
  const fractions = () => times(5, () => { const f = pick(FR), [k, d] = f.split('/').map(Number); return ch({ ask: 'What part is coloured?', say: 'What part of the circle is coloured?', pic: { pie: [k, d] }, opts: [f, ...shuffle(FR.filter((x) => x !== f)).slice(0, 3)], tip: `The circle has ${d} equal parts. ${k} ${k > 1 ? 'are' : 'is'} coloured.` }) })
  const place = () => times(5, () => { const n = R(1000, 9999), d = digits(n); return { kind: 'build', ask: 'Build the number', say: `Build the number ${n}.`, pic: { place: d.map(Number) }, line: '####', answer: d, extra: extraDigits(d, 2), tip: 'Thousands first, then hundreds, tens and ones.', word: String(n) } })
  const add3 = () => times(5, () => { const a = R(100, 499), b = R(100, 499), c = a + b; return { kind: 'build', ask: 'Add big numbers', say: `${a} plus ${b}.`, line: `${a} + ${b} = ${holes(c)}`, answer: digits(c), extra: extraDigits(digits(c), 2), tip: 'Add the ones, then the tens, then the hundreds. Carry when you pass 9.', word: `${a} plus ${b} is ${c}` } })

  const mult = () => times(5, () => { const a = R(12, 49), b = R(2, 9), c = a * b; return { kind: 'build', ask: 'Multiply', say: `${a} times ${b}.`, line: `${a} × ${b} = ${holes(c)}`, answer: digits(c), extra: extraDigits(digits(c), 2), tip: `Split it: ${a - (a % 10)} × ${b} = ${(a - (a % 10)) * b}, and ${a % 10} × ${b} = ${(a % 10) * b}. Add them.`, word: `${a} times ${b} is ${c}` } })
  const remainder = () => times(5, () => { const d = R(3, 9), q = R(2, 9), r = R(1, d - 1), n = d * q + r; return ch({ ask: 'Divide', say: `${n} divided by ${d}.`, pic: { big: `${n} ÷ ${d}` }, opts: numOpts(`${q} r ${r}`, [`${q + 1} r ${(r + 1) % d}`, `${q - 1} r ${r}`, `${q} r 0`, `${q} r ${(r + 1) % d}`]), tip: `${d} × ${q} = ${d * q}. ${n} − ${d * q} = ${r} left over.` }) })
  const compareFr = () => times(5, (i) => {
    if (i % 2) { const d = pick([5, 6, 8, 10]), nums = shuffle(times(d - 1, (k) => k + 1)).slice(0, 4), top = Math.max(...nums); return ch({ ask: 'Which is the biggest?', say: 'Which fraction is the biggest?', opts: [`${top}/${d}`, ...nums.filter((x) => x !== top).map((x) => `${x}/${d}`)], tip: 'The bottom numbers are the same, so the biggest top number wins.' }) }
    const ds = shuffle([2, 3, 4, 5, 6, 8]).slice(0, 4), lo = Math.min(...ds)
    return ch({ ask: 'Which is the biggest?', say: 'Which fraction is the biggest?', opts: [`1/${lo}`, ...ds.filter((x) => x !== lo).map((x) => `1/${x}`)], tip: 'The top numbers are the same. Fewer parts means bigger parts.' })
  })
  const money = () => times(5, () => { const a = R(5, 40) + pick([.25, .5, .75]), b = R(2, 20) + pick([.25, .5]), c = (a + b).toFixed(2), ans = c.split(''); return { kind: 'build', ask: 'Add the money', say: `${a.toFixed(2)} rupees plus ${b.toFixed(2)} rupees.`, line: `₹${a.toFixed(2)} + ₹${b.toFixed(2)} = ₹${holes(c)}`, answer: ans, extra: extraDigits(ans, 2), tip: 'Line up the points. Add the paise first, then the rupees.', word: `${c} rupees` } })
  const perimeter = () => times(5, () => { const w = R(3, 12), h = R(2, 9), p = 2 * (w + h); return { kind: 'build', ask: 'Find the perimeter', say: `The rectangle is ${w} centimetres long and ${h} centimetres wide. What is its perimeter?`, pic: { rect: [w, h] }, line: `Perimeter = ${holes(p)} cm`, answer: digits(p), extra: extraDigits(digits(p)), tip: `Add all four sides: ${w} + ${h} + ${w} + ${h}.`, word: `${p} centimetres` } })

  const factors = () => times(5, () => { const n = pick([12, 18, 20, 24, 30, 36]), fs = times(n - 2, (k) => k + 2).filter((x) => n % x === 0 && x < n), non = times(n - 2, (k) => k + 2).filter((x) => n % x !== 0), f = pick(fs); return ch({ ask: 'Find a factor', say: `Which number is a factor of ${n}?`, pic: { big: String(n) }, opts: [String(f), ...shuffle(non).slice(0, 3).map(String)], tip: `A factor divides ${n} with nothing left over.` }) })
  const addFr = () => times(5, () => { const d = pick([4, 5, 6, 8]), a = R(1, d - 2), b = R(1, d - 1 - a); return ch({ ask: 'Add the fractions', say: `${a} over ${d} plus ${b} over ${d}.`, pic: { big: `${a}/${d} + ${b}/${d}` }, opts: numOpts(`${a + b}/${d}`, [`${a + b}/${2 * d}`, `${a + b + 1}/${d}`, `${Math.max(1, a + b - 1)}/${d}`, `${a * b}/${d}`]), tip: 'Same bottom number: add the top numbers and keep the bottom.' }) })
  const decimals = () => times(5, () => { const a = R(11, 59) / 10, b = R(11, 39) / 10, c = (a + b).toFixed(1), ans = c.split(''); return { kind: 'build', ask: 'Add decimals', say: `${a} plus ${b}.`, line: `${a.toFixed(1)} + ${b.toFixed(1)} = ${holes(c)}`, answer: ans, extra: extraDigits(ans, 2), tip: 'Line up the points. Add the tenths, then the ones.', word: `${a} plus ${b} is ${c}` } })
  const percent = () => times(5, () => { const p = pick([10, 25, 50]), n = pick(p === 25 ? [20, 40, 80, 100, 200] : [20, 40, 60, 80, 100, 200]), v = (p * n) / 100; return ch({ ask: 'Percentages', say: `What is ${p} percent of ${n}?`, pic: { big: `${p}% of ${n}` }, opts: numOpts(String(v), [String(v * 2), String(v / 2), String(n - v), String(v + 10)]), tip: `${p}% means ${p} out of every 100. ${p === 50 ? 'Find half' : p === 25 ? 'Find a quarter' : 'Find one tenth'} of ${n}.` }) })
  const volume = () => times(5, () => { const l = R(2, 4), w = R(2, 3), h = R(2, 4), v = l * w * h; return { kind: 'build', ask: 'How many cubes?', say: 'How many cubes make this box?', pic: { boxv: [l, w, h] }, line: `Volume = ${holes(v)} cubes`, answer: digits(v), extra: extraDigits(digits(v)), tip: `One layer has ${l} × ${w} = ${l * w} cubes. There are ${h} layers.`, word: `${v} cubes` } })

  // ---------- long slot chains (up to 20 cubes) ----------
  // a sentence of word and mark cubes: no space before a mark
  const MARK = /^[,.?!]$/
  const lineOf = (toks) => toks.map((t, i) => (i && !MARK.test(t) ? ' ' : '') + '#').join('')
  const said = (toks) => toks.join(' ').replace(/ ([,.?!])/g, '$1')
  const longSentence = (list, ask) => list.map(([toks, e, extra]) => ({ kind: 'build', ask, say: `Listen, then build the sentence. ${said(toks)}`, pic: e, line: lineOf(toks), answer: toks, extra, tip: `It has ${toks.length} cubes and starts with "${toks[0]}". Listen again, one part at a time.`, word: said(toks) }))
  // a train: put the cubes in order, smallest (or first) first
  const trainOf = (seq, ask, say, tip, extra = [], sep = ', ') => ({ kind: 'build', ask, say, line: seq.map(() => '#').join(sep), answer: seq.map(String), extra: extra.map(String), tip, word: seq.join(', ') })
  const range = (a, b, st = 1) => { const o = []; for (let v = a; v <= b; v += st) o.push(v); return o }
  const ABC = 'abcdefghijklmnopqrstuvwxyz'.split('')
  const abc = () => [[0, 5], [5, 10], [0, 10], [10, 20], [0, 20]].map(([a, b]) => { const seq = ABC.slice(a, b); return trainOf(seq, 'Alphabet train', `Put the letters in a b c order, from ${seq[0]} to ${seq[seq.length - 1]}.`, `Sing the alphabet song. After ${seq[0]} comes ${seq[1]}.`, [], ' ') })
  const skipTrain = () => [[10, 10], [5, 10], [2, 10], [5, 20], [2, 20]].map(([st, n]) => trainOf(range(st, st * n, st), `Count in ${st}s`, `Count in ${st}s, from ${st} to ${st * n}. Put the cubes in order.`, `Start with ${st}. Add ${st} each time: ${st}, ${2 * st}, ${3 * st}…`))
  const notIn = (seq, lo, hi, k) => extraFrom(range(lo, hi), seq, k)
  const tableTrain = () => [...shuffle([3, 4, 6, 7, 8, 9]).slice(0, 4).map((k) => [k, 10]), [3, 20]].map(([k, n]) => { const seq = range(k, k * n, k); return trainOf(seq, `The ${k} times table`, `Build the ${k} times table, from ${k} times 1 to ${k} times ${n}. Leave out the cubes that are not in the table.`, `${k} times 1 is ${k}. Add ${k} each time.`, notIn(seq, k + 1, k * n - 1, 2)) })
  const bigOrder = () => [5, 8, 10, 12, 20].map((n) => { const seq = []; while (seq.length < n) { const v = R(1000, 9999); if (!seq.includes(v)) seq.push(v) } seq.sort((a, b) => a - b); return trainOf(seq, 'Smallest to biggest', `Put the ${n} numbers in order, smallest first.`, 'Look at the thousands first. When they are the same, look at the hundreds.', [], ' < ') })
  const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71]
  const primeTrain = () => [[8, 20, [9, 15]], [10, 30, [21, 27]], [15, 50, [39, 49]], [20, 72, [51, 57]]].map(([n, below, extra]) => trainOf(PRIMES.slice(0, n), 'Prime train', `Build all the prime numbers below ${below}, smallest first. Leave out the numbers that are not prime.`, 'A prime number divides only by 1 and by itself. 9 is 3 × 3, so it is not prime.', extra))

  const A = (id, name, goal, learn, rounds) => ({ id, name, goal, learn, rounds })

  F.LEVELS = [
    {
      n: 1, grade: 'Grade 1', name: 'First sounds and numbers',
      en: [
        A('first-sound', 'Sound hunt', 'Listen to the word and drop the cube with its first sound into the slot.', ['letter sounds', 'listening'], firstSound),
        A('cvc', 'Word train', 'Build each word one sound at a time, then say it aloud.', ['blending', 'spelling', 'speaking'], () => spell([['cat', '🐱'], ['sun', '☀️'], ['pig', '🐷'], ['dog', '🐶'], ['hat', '🎩'], ['bus', '🚌']], 'Build the word')),
        A('rhyme', 'Rhyme time', 'Find the word that rhymes. Press its dot button on the keypad.', ['rhymes', 'listening'], () => [['cat', 'hat', ['dog', 'sun', 'pen']], ['sun', 'bun', ['cat', 'pig', 'map']], ['dog', 'log', ['hen', 'cup', 'sit']], ['pen', 'ten', ['bus', 'top', 'cat']], ['pig', 'wig', ['sun', 'hat', 'dog']]].map(([w, r, o]) => ch({ ask: `What rhymes with ${w}?`, say: `Which word rhymes with ${w}?`, pic: { big: w }, opts: [r, ...o], tip: `Rhyming words end with the same sound, like ${w} and …${w.slice(1)}.` }))),
        A('sight', 'Sight words', 'Listen and find the word. These small words are in every story.', ['sight words', 'reading'], () => shuffle(['the', 'is', 'to', 'my', 'we', 'go', 'see', 'and']).slice(0, 5).map((w) => ch({ ask: 'Find the word', say: `Find the word: ${w}. ${w}.`, pic: { listen: true }, opts: [w, ...extraFrom(['the', 'is', 'to', 'my', 'we', 'go', 'see', 'and', 'it', 'in'], [w], 3)], tip: `Listen again: ${w}.` }))),
        A('abc', 'Alphabet train', 'Join the letter cubes in a b c order: 5, then 10, then 20 cubes.', ['letter order', 'alphabet'], abc),
      ],
      ma: [
        A('count', 'Count it', 'Count the things on the screen and build the number with cubes.', ['counting', 'numbers to 10'], count),
        A('train', 'Number train', 'Put the number cubes in the slots from smallest to biggest.', ['ordering', 'numbers to 20'], train),
        A('add', 'Add them', 'Add the two groups and build the answer.', ['adding within 20'], add20),
        A('take', 'Take away', 'Some go away. Build how many are left.', ['taking away within 10'], take10),
        A('shapes', 'Shape spotter', 'Find the shape the console asks for. Press its dot button.', ['2D shapes'], shapes),
      ],
    },
    {
      n: 2, grade: 'Grade 2', name: 'Blends, tens and ones',
      en: [
        A('blends', 'Blend builder', 'Two letters can make one sound: sh, ch, fr, st. Build each word.', ['blends', 'sh ch th', 'spelling'], () => spell([['ship', '🚢'], ['fish', '🐟'], ['frog', '🐸'], ['star', '⭐'], ['drum', '🥁'], ['chick', '🐤']], 'Build the word')),
        A('magic-e', 'Magic e', 'Add a magic e and the vowel says its name. Find the new word.', ['long vowels', 'magic e'], () => [['kit', 'kite', ['kit', 'kote', 'kitt'], 'i'], ['cub', 'cube', ['cub', 'cab', 'cobe'], 'u'], ['pin', 'pine', ['pin', 'pane', 'pen'], 'i'], ['hop', 'hope', ['hop', 'hip', 'hoop'], 'o'], ['can', 'cane', ['can', 'cone', 'cine'], 'a']].map(([w, r, o, v]) => ch({ ask: 'Add magic e', say: `Add magic e to ${w}. What word do you get?`, pic: { big: `${w} + e` }, opts: [r, ...o], tip: `Magic e makes the ${v} say its name.` }))),
        A('long', 'Long vowels', 'ai, ee, oa and igh. Build each word, then say it.', ['vowel teams', 'spelling', 'speaking'], () => spell([['rain', '🌧️'], ['boat', '⛵'], ['bee', '🐝'], ['snail', '🐌'], ['goat', '🐐'], ['light', '💡']], 'Build the word')),
        A('plurals', 'One and many', 'One fox, two foxes. Find the word for many.', ['plurals'], () => [['fox', 'foxes', ['foxs', 'foxies', 'fox']], ['cat', 'cats', ['cates', 'caties', 'cat']], ['bus', 'buses', ['buss', 'busies', 'bus']], ['box', 'boxes', ['boxs', 'boxies', 'box']], ['pen', 'pens', ['penes', 'pennies', 'pen']]].map(([w, r, o]) => ch({ ask: `One ${w}, two …`, say: `One ${w}, two what?`, pic: { big: `one ${w}, two ___` }, opts: [r, ...o], tip: 'Words that end in s, x, sh or ch add es. Most words just add s.' }))),
        A('sentence', 'Sentence builder', 'Listen to the sentence and build it with word cubes.', ['sentences', 'listening', 'speaking'], () => sentence([[['The', 'cat', 'sat'], '🐱', ['dog', 'ran']], [['I', 'see', 'a', 'bus'], '🚌', ['cat', 'run']], [['The', 'dog', 'can', 'run'], '🐶', ['sat', 'fish']], [['We', 'like', 'to', 'play'], '⚽', ['see', 'bus']], [['My', 'mother', 'gave', 'me', 'a', 'red', 'ball'], '🎈', ['blue', 'cat']], [['The', 'little', 'bird', 'sat', 'on', 'the', 'tall', 'tree'], '🐦', ['big', 'ran']]])),
      ],
      ma: [
        A('tens', 'Tens and ones', 'Each long bar is 10, each small square is 1. Build the number.', ['place value', 'numbers to 99'], tensOnes),
        A('carry', 'Add with carry', 'Add two numbers. When the ones pass 9, carry a ten.', ['2-digit adding'], addCarry),
        A('sub', 'Take away', 'Take away 2-digit numbers.', ['2-digit taking away'], sub2),
        A('skip', 'Skip counting', 'Count in 2s, 5s and 10s. Build the next number.', ['skip counting', 'patterns'], skip),
        A('skip-train', 'Counting train', 'Join up to 20 number cubes, counting in 2s, 5s and 10s.', ['skip counting', 'numbers to 100'], skipTrain),
        A('clock', 'Tell the time', 'Read the clock and press the dot button with the right time.', ['o\'clock', 'half past'], clock),
      ],
    },
    {
      n: 3, grade: 'Grade 3', name: 'Reading and tables',
      en: [
        A('r-sounds', 'Bossy r', 'ar, or, ir, ur: the r changes the vowel. Build each word.', ['r-controlled vowels', 'spelling'], () => spell([['car', '🚗'], ['bird', '🐦'], ['fork', '🍴'], ['girl', '👧'], ['corn', '🌽'], ['shark', '🦈']], 'Build the word')),
        A('endings', 'Word parts', 'Add a part to the start or end of a word. What do you get?', ['prefixes', 'suffixes'], () => [['jump + ing', 'jumping', ['jumped', 'jumps', 'jumpping']], ['un + happy', 'unhappy', ['happyun', 'rehappy', 'happily']], ['help + ful', 'helpful', ['helpless', 'helping', 'unhelp']], ['re + play', 'replay', ['played', 'playre', 'unplay']], ['play + ed', 'played', ['playing', 'plays', 'replay']]].map(([q, r, o]) => ch({ ask: 'Join the parts', say: `${q.replace('+', 'and')}. What word do they make?`, pic: { big: q }, opts: [r, ...o], tip: 'Keep the main word and stick the part on.' }))),
        A('types', 'Word jobs', 'Naming words, action words and describing words.', ['nouns', 'verbs', 'adjectives'], () => [['an action word', 'run', ['table', 'blue', 'happy']], ['a naming word', 'mango', ['jump', 'soft', 'quickly']], ['a describing word', 'tall', ['sing', 'chair', 'eat']], ['an action word', 'swim', ['book', 'green', 'tree']], ['a naming word', 'river', ['fast', 'write', 'bright']]].map(([t, r, o]) => ch({ ask: `Find ${t}`, say: `Which word is ${t}?`, pic: { big: t }, opts: [r, ...o], tip: 'Naming words name things. Action words are things you do. Describing words tell how something looks or feels.' }))),
        A('read', 'Read and answer', 'Read the short story, then answer the question.', ['reading', 'understanding'], () => passages([['Asha has a red kite. She flies it in the park on Sunday.', 'Where does Asha fly her kite?', ['in the park', 'at school', 'in the kitchen', 'on a bus']], ['The cat is under the table. It is sleeping on a soft mat.', 'What is the cat doing?', ['sleeping', 'eating', 'running', 'singing']], ['Ravi plants a seed. He waters it every day. Soon a small plant grows.', 'What does Ravi do every day?', ['waters the seed', 'eats the seed', 'paints the pot', 'sells plants']], ['It is very hot today. Meena drinks cold water and sits under a fan.', 'What is the weather like?', ['very hot', 'very cold', 'rainy', 'snowy']]], 'Read and answer')),
        A('long-sentence', 'Long sentences', 'Listen to a long sentence and build it with 10 to 12 word cubes.', ['sentences', 'listening'], () => longSentence([[['After', 'school', 'Ravi', 'and', 'his', 'sister', 'played', 'in', 'the', 'park'], '🌳', ['went', 'is']], [['The', 'old', 'farmer', 'gave', 'fresh', 'milk', 'to', 'all', 'the', 'hungry', 'children'], '🥛', ['new', 'cows']], [['Every', 'morning', 'Meena', 'waters', 'the', 'small', 'plants', 'in', 'her', 'garden'], '🌱', ['big', 'eats']], [['We', 'saw', 'a', 'big', 'grey', 'elephant', 'drinking', 'water', 'at', 'the', 'river', 'today'], '🐘', ['small', 'tree']]], 'Build the sentence')),
        A('opposites', 'Opposites', 'Find the word that means the opposite.', ['opposites', 'vocabulary'], () => [['big', 'small', ['large', 'round', 'tall']], ['hot', 'cold', ['warm', 'wet', 'dry']], ['up', 'down', ['top', 'over', 'high']], ['happy', 'sad', ['glad', 'funny', 'kind']], ['fast', 'slow', ['quick', 'far', 'loud']]].map(([w, r, o]) => ch({ ask: `Opposite of ${w}`, say: `What is the opposite of ${w}?`, pic: { big: w }, opts: [r, ...o], tip: 'The opposite means the very other thing.' }))),
      ],
      ma: [
        A('tables', 'Tables race', 'Times tables from 2 to 10. Take turns and build the answer.', ['times tables'], tables),
        A('share', 'Fair share', 'Share the sweets so every child gets the same.', ['division as sharing'], share),
        A('fractions', 'Pizza parts', 'Look at the coloured part of the circle. Which fraction is it?', ['halves', 'thirds', 'quarters'], fractions),
        A('table-train', 'Table train', 'Join the cubes of a times table in order, up to 20 cubes. Leave out the cubes that do not belong.', ['times tables', 'multiples'], tableTrain),
        A('place', 'Big numbers', 'Thousands, hundreds, tens and ones. Build the 4-digit number.', ['place value to 9999'], place),
        A('add3', 'Add big numbers', 'Add 3-digit numbers and build the answer.', ['3-digit adding'], add3),
      ],
    },
    {
      n: 4, grade: 'Grade 4', name: 'Fluent reading, bigger numbers',
      en: [
        A('compound', 'Word joiner', 'Two small words make one big word. Build it with word cubes.', ['compound words', 'speaking'], compound),
        A('tense', 'Then, now, next', 'Choose the word that fits the time of the sentence.', ['past, present, future'], () => [['Yesterday I ___ to school.', 'went', ['go', 'goes', 'going']], ['Tomorrow we ___ play cricket.', 'will', ['did', 'were', 'are']], ['Look! The baby ___ now.', 'is sleeping', ['slept', 'sleep', 'will sleeping']], ['Last week they ___ a cake.', 'baked', ['bake', 'baking', 'bakes']], ['Every day she ___ milk.', 'drinks', ['drank', 'drinking', 'drink']]].map(([s, r, o]) => ch({ ask: 'Fill the gap', say: s.replace('___', 'blank'), pic: { big: s }, opts: [r, ...o], tip: 'Yesterday and last week are the past. Tomorrow is the future. Now and every day are the present.' }))),
        A('punct', 'Full stop or not?', 'Choose the mark that ends or fits the sentence.', ['punctuation'], () => [['Where is my bag_', '?'], ['What a big dog_', '!'], ['I like apples_ bananas and grapes.', ','], ['The sun is hot_', '.'], ['Can you help me_', '?']].map(([s, r]) => ch({ ask: 'Which mark?', say: 'Which mark goes in the gap?', pic: { big: s.replace('_', ' ▢') }, opts: [r, ...['.', '?', '!', ','].filter((x) => x !== r)], tip: 'A question ends with ?. A strong feeling ends with !. A list uses commas.' }))),
        A('lists', 'Commas in a list', 'Build the sentence with word cubes and comma cubes: up to 18 cubes.', ['commas', 'punctuation', 'listening'], () => longSentence([[['At', 'the', 'market', ',', 'Amma', 'bought', 'onions', ',', 'tomatoes', ',', 'chillies', 'and', 'ginger', '.'], '🧅', ['?', 'sold']], [['Asha', ',', 'Ravi', ',', 'Meena', 'and', 'Arun', 'went', 'to', 'the', 'zoo', 'on', 'Sunday', '.'], '🦁', ['!', 'goes']], [['We', 'need', 'rice', ',', 'dal', ',', 'salt', ',', 'oil', 'and', 'sugar', 'from', 'the', 'shop', '.'], '🛒', ['?', 'needs']], [['My', 'bag', 'has', 'a', 'pencil', ',', 'an', 'eraser', ',', 'a', 'ruler', ',', 'two', 'books', 'and', 'a', 'box', '.'], '🎒', ['!', 'three']]], 'Build the sentence')),
        A('silent', 'Silent letters', 'Some letters make no sound. Find the silent one.', ['silent letters', 'spelling'], () => [['knife', 'k', ['n', 'f', 'e']], ['lamb', 'b', ['l', 'a', 'm']], ['write', 'w', ['r', 't', 'i']], ['hour', 'h', ['o', 'u', 'r']], ['island', 's', ['i', 'l', 'd']]].map(([w, r, o]) => ch({ ask: 'Find the silent letter', say: `${w}. Which letter is silent in ${w}?`, pic: { big: w }, opts: [r, ...o], tip: 'Say the word slowly. Which letter do you not hear?' }))),
        A('order', 'Story order', 'Read three sentences and choose the order that tells the story.', ['sequencing', 'reading'], storyOrder),
      ],
      ma: [
        A('mult', 'Multiply', 'A 2-digit number times a 1-digit number. Split it to make it easy.', ['multiplication'], mult),
        A('remainder', 'Left over', 'Divide and find what is left over.', ['division with remainders'], remainder),
        A('compare', 'Bigger fraction', 'Which fraction is the biggest?', ['comparing fractions'], compareFr),
        A('big-order', 'Number line', 'Put 4-digit numbers in order, smallest first: 5, then up to 20 cubes.', ['comparing numbers', 'ordering to 9999'], bigOrder),
        A('money', 'Rupees and paise', 'Add the money. Use the point cube.', ['decimals with money'], money),
        A('perimeter', 'Around the edge', 'Add the four sides of the rectangle.', ['perimeter'], perimeter),
      ],
    },
    {
      n: 5, grade: 'Grade 5', name: 'Confident reader, thinking with numbers',
      en: [
        A('homophones', 'Sound-alikes', 'Words that sound the same but mean different things. Pick the one that fits.', ['homophones'], () => [['I can ___ the sea.', 'see', ['sea', 'she', 'say']], ['___ dog is very big.', 'Their', ['There', "They're", 'Three']], ['I ate ___ apples.', 'two', ['to', 'too', 'tow']], ['The wind ___ hard last night.', 'blew', ['blue', 'blow', 'below']], ['I ___ the answer!', 'know', ['no', 'now', 'not']]].map(([s, r, o]) => ch({ ask: 'Fill the gap', say: s.replace('___', 'blank'), pic: { big: s }, opts: [r, ...o], tip: 'Read the whole sentence. Which meaning fits?' }))),
        A('join', 'Joining words', 'and, but, so, because, or: choose the one that joins the ideas.', ['conjunctions'], () => [['I was tired, ___ I went to bed early.', 'so', ['but', 'because', 'or']], ['I like tea, ___ I do not like coffee.', 'but', ['so', 'because', 'or']], ['She was happy ___ she won the race.', 'because', ['but', 'or', 'so']], ['Do you want rice ___ chapati?', 'or', ['but', 'because', 'so']], ['I had dal ___ rice for lunch.', 'and', ['but', 'because', 'so']]].map(([s, r, o]) => ch({ ask: 'Join the ideas', say: s.replace('___', 'blank'), pic: { big: s }, opts: [r, ...o], tip: 'So tells a result. But shows a change. Because gives a reason. Or gives a choice.' }))),
        A('meaning', 'Word detective', 'Use the sentence to find what the new word means.', ['meaning from context', 'vocabulary'], () => [['The tiny ant carried a crumb.', 'tiny', 'very small', ['very loud', 'very fast', 'very old']], ['She was furious when her toy broke.', 'furious', 'very angry', ['very sleepy', 'very hungry', 'very kind']], ['The path was so narrow that only one person could pass.', 'narrow', 'not wide', ['very long', 'very wet', 'very bright']], ['He was exhausted after the long race.', 'exhausted', 'very tired', ['very cold', 'very rich', 'very new']], ['The ancient temple is over a thousand years old.', 'ancient', 'very old', ['very small', 'very new', 'very noisy']]].map(([s, w, r, o]) => ch({ ask: `What does "${w}" mean?`, say: `${s} What does ${w} mean?`, pic: { text: s, q: `What does "${w}" mean?` }, opts: [r, ...o], tip: 'Look at the other words in the sentence. They give clues.' }))),
        A('infer', 'Read between the lines', 'The answer is not written. Use the clues.', ['inference', 'reading'], () => passages([['Ravi took his umbrella and wore his boots before going out.', 'What is the weather like?', ['rainy', 'hot and dry', 'snowing', 'very calm']], ['Meena yawned, rubbed her eyes and switched off the light.', 'What will Meena do next?', ['go to sleep', 'eat lunch', 'play cricket', 'go to school']], ['The ground was wet and there were puddles everywhere, but now the sky was clear.', 'What happened earlier?', ['it rained', 'it snowed', 'there was a fire', 'it was very dry']], ['Arun smiled widely as he held up the gold medal.', 'How does Arun feel?', ['proud and happy', 'sad', 'angry', 'scared']]], 'Read and think')),
        A('long-join', 'Long sentence builder', 'Build long sentences with joining words and commas: 17 to 20 cubes.', ['complex sentences', 'conjunctions', 'listening'], () => longSentence([[['I', 'wanted', 'to', 'play', 'cricket', ',', 'but', 'it', 'started', 'to', 'rain', ',', 'so', 'we', 'played', 'carrom', 'inside', '.'], '🌧️', ['because', 'or']], [['Meena', 'was', 'very', 'tired', 'because', 'she', 'had', 'walked', 'five', 'kilometres', 'to', 'the', 'village', 'market', 'and', 'back', '.'], '🚶', ['so', 'but']], [['When', 'the', 'bell', 'rang', ',', 'all', 'the', 'children', 'ran', 'out', 'of', 'the', 'classroom', 'and', 'into', 'the', 'big', 'playground', '.'], '🔔', ['because', 'small']], [['Ravi', 'wanted', 'to', 'buy', 'a', 'new', 'bicycle', ',', 'so', 'he', 'saved', 'all', 'his', 'pocket', 'money', 'for', 'one', 'whole', 'year', '.'], '🚲', ['but', 'old']]], 'Build the sentence')),
        A('talk', 'One-minute talk', 'Talk for one minute. Use first, then and finally. Press OK when you start and again when you finish.', ['speaking', 'planning a talk'], talk),
      ],
      ma: [
        A('factors', 'Factor finder', 'Which number divides exactly, with nothing left over?', ['factors', 'multiples'], factors),
        A('addfr', 'Add fractions', 'Add fractions with the same bottom number.', ['adding fractions'], addFr),
        A('decimals', 'Decimal add', 'Add decimals. Use the point cube.', ['decimals'], decimals),
        A('primes', 'Prime train', 'Join the prime numbers in order, up to 20 cubes. Leave out the numbers that are not prime.', ['prime numbers', 'factors'], primeTrain),
        A('percent', 'Percentages', 'Find 10%, 25% and 50% of a number.', ['percentages'], percent),
        A('volume', 'Cube boxes', 'Count the cubes in the box: length × width × height.', ['volume'], volume),
      ],
    },
  ]
}
