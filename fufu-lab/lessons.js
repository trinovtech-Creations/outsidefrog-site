// fufu 3D lab, short demo: three sample activities made for this website.

window.F = window.F || {};
{
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  const holes = (s) => '#'.repeat(String(s).length);
  const extraFrom = (pool, not, k) => shuffle(pool.filter((x) => !not.includes(x))).slice(0, k);
  const spell = (list, ask) => list.map(([w, e]) => ({ kind: 'build', ask, say: `Build the word ${w}. ${w}.`, pic: e, line: holes(w), answer: w.split(''), extra: extraFrom('aeioustnprmdlbch'.split(''), w.split(''), 2), tip: `Say it slowly, one sound at a time: ${w.split('').join(', ')}.`, word: w, echo: true }))
  const sentence = (list) => list.map(([words, e, extra]) => ({ kind: 'build', ask: 'Build the sentence', say: `Build the sentence. ${words.join(' ')}.`, pic: e, line: words.map(() => '#').join(' ') + '.', answer: words, extra, tip: `Listen again. The sentence starts with ${words[0]}.`, word: words.join(' '), echo: true }))
  const train = () => [[4, 0], [6, 0], [10, 1], [10, 11], [20, 1]].map(([n, from]) => { const s = from || R(1, 21 - n), seq = Array.from({ length: n }, (_, k) => String(s + k)); return { kind: 'build', ask: n === 20 ? 'The big number train' : 'Put them in order', say: n === 20 ? 'Put all the numbers from 1 to 20 in order, smallest first.' : 'Put the numbers in order, smallest first.', line: seq.map(() => '#').join(' '), answer: seq, extra: [], tip: `Start with ${s}, the smallest.`, word: seq.join(', ') } })
  const A = (id, name, goal, learn, rounds) => ({ id, name, goal, learn, rounds })
  F.LEVELS = [
    { n: 1, grade: '', name: '', en: [A('cvc', 'Word train', 'Build each word one sound at a time, then say it aloud.', ['blending', 'spelling', 'speaking'], () => spell([['cat', '🐱'], ['sun', '☀️'], ['pig', '🐷'], ['dog', '🐶'], ['hat', '🎩'], ['bus', '🚌']], 'Build the word'))], ma: [A('train', 'Number train', 'Put the number cubes in the slots from smallest to biggest.', ['ordering', 'numbers to 20'], train)] },
    { n: 2, grade: '', name: '', en: [A('sentence', 'Sentence builder', 'Listen to the sentence and build it with word cubes.', ['sentences', 'listening', 'speaking'], () => sentence([[['The', 'cat', 'sat'], '🐱', ['dog', 'ran']], [['I', 'see', 'a', 'bus'], '🚌', ['cat', 'run']], [['The', 'dog', 'can', 'run'], '🐶', ['sat', 'fish']], [['We', 'like', 'to', 'play'], '⚽', ['see', 'bus']], [['My', 'mother', 'gave', 'me', 'a', 'red', 'ball'], '🎈', ['blue', 'cat']], [['The', 'little', 'bird', 'sat', 'on', 'the', 'tall', 'tree'], '🐦', ['big', 'ran']]]))], ma: [] },
  ]
}
