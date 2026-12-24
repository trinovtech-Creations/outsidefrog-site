// fufu 3D lab: a software fufu on a desk, used like the real console.
// Turn it on, pick the language, say how many learners, check the earphones, connect to the
// teacher's laptop, then subject > course > chapter > lesson > day, Show and tell, questions.
// The parts: console with screen and pencil stand, navigation block (keypad), slot chain, cubes,
// four earphones and the teacher's laptop.
// Lessons: lessons.js (F.LEVELS), or a teacher's course sent by the parent page (?embed=course).
// Group play: session.js (FS). The host runs the console; guests draw the host's snapshots and send keys.
{
  'use strict'
  const $ = (id) => document.getElementById(id)
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const range = (n) => Array.from({ length: n }, (_, i) => i)
  const norm = (s) => String(s ?? '').toLowerCase().trim()
  const TONES = ['#ff6f59', '#3f8cff', '#ffc531', '#21c79a', '#9b7bff']
  const MAX_SLOTS = 20 // the longest slot chain a build round can use
  const LCOL = ['#ff6f59', '#3f8cff', '#ffc531', '#21c79a']
  const PRAISE = ['Well done!', 'Super!', 'Great job!', 'Yes, that is right!', 'Brilliant!']
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const SHAPES = { circle: 'M35 20a15 15 0 1 1-30 0a15 15 0 1 1 30 0Z', square: 'M6 6h28v28H6Z', triangle: 'M20 4 37 35H3Z', rectangle: 'M2 11h36v18H2Z', star: 'm20 3 5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1Z' }
  const EMBED = new URLSearchParams(location.search).get('embed') || ''
  // Demo mode (client 24-Dec-2026): the public site shows one short lesson at a time, with no
  // parts tags, specs, group sessions, teacher view or speech check. ?full=1 opens the whole lab.
  const DEMO = !EMBED && !new URLSearchParams(location.search).has('full')
  const DEMO_LESSON = [null, '1', 'en', 'cvc'] // when no lesson is named in the address
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null
  const TALES = ['read', 'order', 'infer', 'meaning', 'talk', 'sentence']
  const EMOJI_RE = /\p{Extended_Pictographic}/u
  const noop = () => () => {}
  const G = window.FS || { available: false, reason: 'The group module did not load.', role: 'solo', me: 0, players: [], connected: false, status: '', state: null, onState: noop, onKey: noop, onPlayers: noop, onStatus: noop, onInvite: noop, renderLobby() {}, sendState() {}, sendKey() {} }

  // ---------- this device's settings ----------
  const LSK = 'fufu3d-v2'
  const Ls = { sound: true, speech: false, learners: 1, done: [] }
  try { const d = JSON.parse(localStorage.getItem(LSK) || '{}'); if (d && typeof d === 'object') { if (typeof d.sound === 'boolean') Ls.sound = d.sound; if (typeof d.speech === 'boolean') Ls.speech = d.speech; if (d.learners >= 1 && d.learners <= 4) Ls.learners = d.learners | 0; if (Array.isArray(d.done)) Ls.done = d.done.filter((x) => typeof x === 'string').slice(-400) } } catch (e) { }
  let savedLs = ''
  function persist() { try { const s = JSON.stringify(Ls); if (s !== savedLs) { localStorage.setItem(LSK, s); savedLs = s } } catch (e) { } }

  // ---------- the console's state: plain JSON, sent to guests as it is ----------
  const blankStats = () => range(4).map(() => ({ right: 0, almost: 0, later: 0, skip: 0, streak: 0 }))
  const fresh = () => ({
    rev: 0, mode: 'off', boot: 0, menu: '', msel: 0, moff: 0, mtitle: '', mitems: [],
    learners: Ls.learners, seats: range(Ls.learners), online: [true, true, true, true], names: ['', '', '', ''], group: false,
    ears: [false, false, false, false], earCur: 0, laptop: false,
    src: 'lab', subj: 'en', path: 'course', ci: 0, li: 0, d: 0, pref: 0, pd: -1, dayBack: 'lesson',
    title: '', goal: '', learn: [], dayName: '', test: false, leave: 0, rot: 0,
    rounds: [], ri: 0, phase: '', turn: 0, tries: 0, hinted: false, struck: [], chosen: -1, sel: -1,
    tray: [], trayKey: 0, slots: [], results: [], stars: [0, 0, 0, 0], stats: blankStats(),
    msg: { text: '', tone: '' }, talkLeft: 0, talking: false, sayTry: 0, sayRes: '',
    done: Ls.done.slice(), cdone: [], logs: [], logN: 0, fx: [], fxN: 0, course: '',
  })
  const S = fresh()
  const round = () => (S.mode === 'lesson' ? S.rounds[S.ri] : null)
  const myIdx = () => (G.role === 'guest' ? G.me : 0)
  const nameOf = (k) => (k < 0 ? 'Everyone' : S.names[k] || `Learner ${k + 1}`)
  const who = () => (S.turn < 0 ? 'Everyone' : S.seats.length > 1 ? nameOf(S.turn) : 'You')
  const lead = () => (S.seats.length > 1 ? `${nameOf(S.turn)}, ` : '')
  const optText = (o) => (o && typeof o === 'object' ? o.shape || '' : String(o ?? ''))
  const short = (t, n = 46) => (String(t).length <= n ? String(t) : 'Try again!')
  function setLearners(n) { S.learners = clamp(n | 0, 1, 4); S.seats = range(S.learners); S.ears = [false, false, false, false] }

  // ---------- sound ----------
  let voice = null
  const pickVoice = () => { try { const vs = speechSynthesis.getVoices(); voice = vs.find((v) => /en[-_]IN/i.test(v.lang)) || vs.find((v) => /en[-_]GB/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null } catch (e) { } }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice }
  function say(t) {
    if (!Ls.sound || !t || !('speechSynthesis' in window)) return
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t)); if (voice) u.voice = voice; u.lang = voice ? voice.lang : 'en-IN'; u.rate = 0.9; u.pitch = 1.08; speechSynthesis.speak(u) } catch (e) { }
  }
  let ac = null
  const NOTES = {
    tick: [[620, 0, 0.07]], pop: [[880, 0, 0.12]], good: [[660, 0, 0.2], [880, 0.09, 0.2], [1320, 0.18, 0.26]], bad: [[330, 0, 0.22], [247, 0.1, 0.26]],
    boot: [[523, 0, 0.18], [659, 0.12, 0.18], [784, 0.24, 0.32]], off: [[784, 0, 0.18], [523, 0.12, 0.3]],
    ear: [[1046, 0, 0.85, -0.9], [1568, 0, 0.85, -0.9], [1046, 0.7, 0.85, 0.9], [1568, 0.7, 0.85, 0.9]],
  }
  function beep(type) {
    if (!Ls.sound) return
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)()
      if (ac.state === 'suspended') ac.resume()
      for (const [f, d, len, pan = 0] of NOTES[type] || NOTES.tick) {
        const o = ac.createOscillator(), gn = ac.createGain(), t = ac.currentTime + d
        o.type = type === 'ear' ? 'sine' : 'triangle'; o.frequency.value = f
        gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(type === 'ear' ? 0.11 : 0.15, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t + len)
        o.connect(gn)
        if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; gn.connect(p).connect(ac.destination) } else gn.connect(ac.destination)
        o.start(t); o.stop(t + len + 0.05)
      }
    } catch (e) { }
  }
  let toastT = 0
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200) }

  // ---------- lessons: the lab's levels or a teacher's course ----------
  let COURSE = null // only on the device that runs the console
  const labActs = (ci) => (F.LEVELS[ci] ? F.LEVELS[ci][S.subj] || [] : [])
  const perDay = (a) => (a && a.id === 'talk' ? 1 : 3)
  const genRounds = (a) => { try { const r = typeof a.rounds === 'function' ? a.rounds() : a.rounds; return Array.isArray(r) ? r.map((x) => ({ ...x })) : [] } catch (e) { console.error(e); return [] } }
  const dayCount = new Map()
  function labDays(ci, li) {
    const a = labActs(ci)[li]; if (!a) return 0
    const k = `${ci}-${S.subj}-${a.id}`
    if (!dayCount.has(k)) dayCount.set(k, clamp(Math.ceil(genRounds(a).length / perDay(a)), 1, 4))
    return dayCount.get(k)
  }
  const cChapters = () => (COURSE && Array.isArray(COURSE.chapters) ? COURSE.chapters : [])
  const cLessons = (ci) => (cChapters()[ci] && Array.isArray(cChapters()[ci].lessons) ? cChapters()[ci].lessons : [])
  const cDays = (ci, li) => (cLessons(ci)[li] && Array.isArray(cLessons(ci)[li].days) ? cLessons(ci)[li].days : [])
  const SRC = {
    chapters: () => (S.src === 'course' ? cChapters().map((c, i) => ({ title: c.title || `Chapter ${i + 1}`, note: c.goal || '' })) : F.LEVELS.map((L) => ({ title: `Level ${L.n} · ${L.grade}`, note: L.name }))),
    lessons: (ci) => (S.src === 'course'
      ? cLessons(ci).map((l, i) => ({ title: l.title || `Lesson ${i + 1}`, goal: l.goal || cChapters()[ci].goal || '', learn: cChapters()[ci].skills || [] }))
      : labActs(ci).map((a) => ({ title: a.name, goal: a.goal, learn: a.learn, id: a.id }))),
    days: (ci, li) => (S.src === 'course' ? cDays(ci, li).length : labDays(ci, li)),
    dayKey: (ci, li, d) => (S.src === 'course' ? 'c:' + ((cDays(ci, li)[d] || {}).id || `${ci}-${li}-${d}`) : `${ci + 1}-${S.subj}-${(labActs(ci)[li] || {}).id}-d${d + 1}`),
    dayName: (ci, li, d) => (S.src === 'course' ? (cDays(ci, li)[d] || {}).title || `Day ${d + 1}` : `Day ${d + 1}`),
    rounds(ci, li, d) {
      if (S.src === 'course') return ((cDays(ci, li)[d] || {}).activities || []).flatMap(fromActivity)
      const a = labActs(ci)[li]; if (!a) return []
      const all = genRounds(a), p = perDay(a)
      let r = all.slice(d * p, (d + 1) * p); if (!r.length) r = all.slice(0, p)
      return r
    },
    testRounds(ci) {
      let pool
      if (S.src === 'course') pool = cLessons(ci).flatMap((l) => (l.days || []).flatMap((d) => (d.activities || []).flatMap(fromActivity))).filter((r) => r.kind === 'choose' || r.kind === 'build')
      else pool = labActs(ci).filter((a) => a.id !== 'talk').flatMap((a) => shuffle(genRounds(a).filter((r) => r.kind !== 'talk')).slice(0, 2))
      return shuffle(pool).slice(0, 8).map((r) => ({ ...r, who: undefined }))
    },
  }
  const isDone = (key) => S.done.includes(key) || S.cdone.includes(key)
  function lessonDone(ci, li) { const n = SRC.days(ci, li); if (!n) return false; for (let d = 0; d < n; d++) if (!isDone(SRC.dayKey(ci, li, d))) return false; return true }
  const chapterDone = (ci) => { const L = SRC.lessons(ci); return L.length > 0 && L.every((_, li) => lessonDone(ci, li)) }
  function firstOpen(ci, li) { const n = SRC.days(ci, li); for (let d = 0; d < n; d++) if (!isDone(SRC.dayKey(ci, li, d))) return d; return 0 }
  function dayNote(ci, li) { const n = SRC.days(ci, li); let k = 0; for (let d = 0; d < n; d++) if (isDone(SRC.dayKey(ci, li, d))) k++; return `${n} day${n === 1 ? '' : 's'}${k && k < n ? ` · ${k} done` : ''}` }
  const chapterShort = (ci) => (S.src === 'course' ? (cChapters()[ci] || {}).title || `Chapter ${ci + 1}` : `Level ${ci + 1}`)
  const subjName = () => (S.subj === 'ma' ? 'Maths' : 'English')
  function libList() { const out = []; SRC.chapters().forEach((_, ci) => SRC.lessons(ci).forEach((l, li) => out.push({ ci, li, l }))); return out }
  function talesList() {
    if (S.src === 'course') return libList().filter(({ ci, li }) => cDays(ci, li).some((d) => (d.activities || []).some((a) => a.type === 'read' || a.type === 'talk')))
    if (S.subj !== 'en') return []
    return libList().filter(({ l }) => TALES.includes(l.id))
  }

  // a teacher's course activity becomes one or more console rounds
  function normPic(p) {
    if (!p) return null
    if (typeof p === 'string') { const s = p.trim(); if (!s) return null; return EMOJI_RE.test(s) && [...s].length <= 6 ? s : { big: s } }
    return typeof p === 'object' ? p : null
  }
  const optOf = (o) => { const s = String(o ?? ''); const m = /^shape:(\w+)$/.exec(s.trim()); return m && SHAPES[m[1]] ? { shape: m[1] } : s }
  function fromActivity(a) {
    if (!a || typeof a !== 'object') return []
    const base = { aid: String(a.id || ''), who: a.turn === 'together' ? 'all' : a.turn === 'each' ? 'each' : 'turns', ask: String(a.ask || ''), say: String(a.say || a.ask || ''), pic: normPic(a.pic), tip: String(a.tip || 'Listen again, then try once more.') }
    switch (a.type) {
      case 'teach': return [{ ...base, kind: 'teach', ask: base.ask || 'Show and tell' }]
      case 'choose': case 'fill': case 'read': {
        const keep = (a.options || []).slice(0, 4).map((o, i) => ({ o, i })).filter((x) => String(x.o ?? '').trim())
        const ok = keep.findIndex((x) => x.i === a.ok)
        if (keep.length < 2 || ok < 0) return []
        return [{ ...base, kind: 'choose', ask: base.ask || 'Press a dot button', opts: keep.map((x) => optOf(x.o)), ok }]
      }
      case 'build': {
        const answer = (a.answer || []).map((x) => String(x)).filter((x) => x.trim())
        if (!answer.length || answer.length > MAX_SLOTS) return []
        const slots = String(a.line || '').split('').filter((c) => c === '#').length
        return [{ ...base, kind: 'build', ask: base.ask || 'Build it', line: slots === answer.length ? String(a.line) : '#'.repeat(answer.length), answer, extra: (a.extra || []).map(String).filter((x) => x.trim()).slice(0, 6), word: String(a.word || '') }]
      }
      case 'match': {
        const pairs = (a.pairs || []).filter((p) => Array.isArray(p) && String(p[0] ?? '').trim() && String(p[1] ?? '').trim()).map(([l, r]) => [String(l), String(r)])
        if (pairs.length < 2) return []
        return pairs.map(([l, r], i) => {
          const opts = shuffle([r, ...shuffle(pairs.filter((_, j) => j !== i).map((p) => p[1]).filter((x) => x !== r)).slice(0, 3)])
          return { ...base, kind: 'choose', ask: base.ask || 'Match the pairs', say: `Which one goes with ${l}?`, pic: normPic(l) || { big: l }, opts: opts.map(optOf), ok: opts.indexOf(r), tip: `Find the one that goes with ${l}.` }
        })
      }
      case 'speak': { const w = String(a.word || '').trim(); if (!w) return []; return [{ ...base, kind: 'speak', ask: base.ask || 'Say the word', word: w, say: String(a.say || `Say the word ${w}.`), pic: base.pic || { big: w } }] }
      case 'talk': return [{ ...base, kind: 'talk', ask: base.ask || 'One-minute talk', topic: String(a.topic || 'Talk'), help: (a.help || []).map(String).slice(0, 3), secs: clamp(+a.secs || 60, 15, 180) }]
      default: return []
    }
  }
  // "Everyone" activities: every learner answers the same round in turn
  const expand = (rounds) => rounds.flatMap((r) => (r.who === 'each' && S.seats.length > 1 ? S.seats.map((k) => ({ ...r, who: k })) : [r]))

  // ---------- one-off effects travel with the state ----------
  let pending = []
  function fx(type, a = {}) { const e = { id: ++S.fxN, type, ...a }; S.fx.push(e); while (S.fx.length > 16) S.fx.shift(); pending.push(e) }
  function runFx(e) {
    if (!e || (e.to != null && e.to !== myIdx())) return
    if (e.type === 'say') say(e.text)
    else if (e.type === 'beep') beep(e.kind)
    else if (e.type === 'hop') cubes.forEach((c, i) => { if (c && c.userData.at >= 0) hop(c, i * 70) })
    else if (e.type === 'wiggle') { const c = cubes[e.idx]; if (c) wiggle(c) }
    else if (e.type === 'toast') toast(e.text)
    else if (e.type === 'buy') buyNudge()
  }
  function log(t, c = '') { S.logs.unshift({ t, c, id: ++S.logN }); if (S.logs.length > 7) S.logs.length = 7 }
  function commit() {
    if (G.role === 'guest') { pending = []; return }
    S.rev++
    syncMenu()
    render()
    const run = pending; pending = []; run.forEach(runFx)
    if (G.role === 'host') G.sendState(S)
    Ls.done = S.done.slice(-400); if (!S.group) Ls.learners = S.learners
    persist()
  }
  let timers = [], talkTimer = null
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)) }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; stopTalk() }
  function stopTalk() { if (talkTimer) { clearInterval(talkTimer); talkTimer = null } }
  function clearTray() { if (S.tray.length || S.slots.length) { S.tray = []; S.slots = []; S.trayKey++ } S.sel = -1 }

  // ---------- the console's menus, as on fufu ----------
  const MENUS = {
    lang: () => ({ title: 'Pick your language', back: null, items: [
      { label: 'English', act: () => go('learners') },
      { label: 'ಕನ್ನಡ · Kannada', short: 'Kannada', note: 'not in this lab yet', soon: true },
      { label: 'हिन्दी · Hindi', short: 'Hindi', note: 'not in this lab yet', soon: true }] }),
    learners: () => (S.group
      ? { title: 'How many today?', back: 'lang', items: [{ label: `${S.seats.length} ${S.seats.length === 1 ? 'learner' : 'learners'} in this group`, note: 'joined with the code', act: startEars }] }
      : { title: 'How many today?', back: 'lang', init: S.learners - 1, items: [1, 2, 3, 4].map((n) => ({ label: n === 1 ? '1 learner' : `${n} learners`, note: n === 1 ? 'one pair of earphones' : `${n} pairs of earphones`, act: () => { setLearners(n); startEars() } })) }),
    laptop: () => ({ title: 'Connect to the laptop?', back: 'learners', items: [
      { label: 'Yes, connect', note: S.laptop ? 'connected' : "the teacher's laptop", done: S.laptop, act: connect },
      { label: 'Use it without the laptop', note: 'fufu still runs', act: () => { if (S.laptop) log('Left the laptop.'); S.laptop = false; go('subject') } }] }),
    subject: () => {
      const items = []
      if (COURSE) items.push({ label: COURSE.title || "Teacher's course", note: `your teacher's course · ${COURSE.subject === 'ma' ? 'Maths' : 'English'}`, act: () => { S.src = 'course'; S.subj = COURSE.subject === 'ma' ? 'ma' : 'en'; go('path') } })
      items.push({ label: 'Learn English', note: 'phonics, words, reading', act: () => { S.src = 'lab'; S.subj = 'en'; go('path') } })
      items.push({ label: 'Learn Maths', note: 'numbers, sums, shapes', act: () => { S.src = 'lab'; S.subj = 'ma'; go('path') } })
      return { title: 'What will you learn today?', back: 'laptop', init: COURSE && S.src === 'course' ? 0 : (COURSE ? 1 : 0) + (S.subj === 'ma' ? 1 : 0), items }
    },
    path: () => {
      const tales = talesList().length
      return { title: 'What will you learn today?', back: 'subject', init: Math.max(0, ['course', 'test', 'library', 'tales'].indexOf(S.path)), items: [
        { label: 'Course', note: 'chapter by chapter, day by day', act: () => { S.path = 'course'; go('level') } },
        { label: 'Test', note: 'check a chapter', act: () => { S.path = 'test'; go('level') } },
        { label: 'Library', note: 'any lesson', act: () => { S.path = 'library'; go('library') } },
        { label: 'Talks and Tales', note: tales ? 'stories and talks' : S.src === 'lab' ? 'English only' : 'not in this course', soon: !tales, act: () => { S.path = 'tales'; go('tales') } }] }
    },
    level: () => ({ title: S.path === 'test' ? 'Test: which chapter?' : 'Which chapter?', back: 'path', init: S.src === 'lab' && S.pref ? S.pref - 1 : S.ci,
      items: SRC.chapters().map((c, ci) => ({ label: c.title, note: c.note, done: chapterDone(ci), act: () => { S.ci = ci; S.pref = 0; if (S.path === 'test') startTest(ci, 'level'); else { S.li = 0; go('lesson') } } })) }),
    lesson: () => {
      const items = SRC.lessons(S.ci).map((l, li) => ({ label: l.title, note: dayNote(S.ci, li), done: lessonDone(S.ci, li), act: () => { S.li = li; S.dayBack = 'lesson'; go('day') } }))
      items.push({ label: 'Chapter test', note: 'questions from every lesson', act: () => startTest(S.ci, 'lesson') })
      return { title: 'Which lesson?', back: 'level', init: S.li, items }
    },
    library: () => {
      const list = libList()
      return { title: `Library: ${S.src === 'course' ? (COURSE && COURSE.title) || 'Course' : subjName()}`, back: 'path', init: Math.max(0, list.findIndex((x) => x.ci === S.ci && x.li === S.li)),
        items: list.map(({ ci, li, l }) => ({ label: l.title, note: chapterShort(ci), done: lessonDone(ci, li), act: () => { S.ci = ci; S.li = li; S.dayBack = 'library'; go('day') } })) }
    },
    tales: () => {
      const list = talesList()
      return { title: 'Talks and Tales', back: 'path', init: Math.max(0, list.findIndex((x) => x.ci === S.ci && x.li === S.li)),
        items: list.map(({ ci, li, l }) => ({ label: l.title, note: chapterShort(ci), done: lessonDone(ci, li), act: () => { S.ci = ci; S.li = li; S.dayBack = 'tales'; go('day') } })) }
    },
    day: () => {
      const n = SRC.days(S.ci, S.li), open = firstOpen(S.ci, S.li)
      return { title: 'Which day?', back: S.dayBack, init: S.pd >= 0 && S.pd < n ? S.pd : open,
        items: range(n).map((d) => { const dn = isDone(SRC.dayKey(S.ci, S.li, d)); return { label: SRC.dayName(S.ci, S.li, d), note: dn ? 'done' : d === open ? 'carry on' : '', done: dn, act: () => startDay(d) } }) }
    },
  }
  const menuDef = (id = S.menu) => (MENUS[id] ? MENUS[id]() : { title: '', items: [], back: null })
  function fixWindow() { const n = S.mitems.length; if (S.msel < S.moff) S.moff = S.msel; if (S.msel > S.moff + 3) S.moff = S.msel - 3; S.moff = clamp(S.moff, 0, Math.max(0, n - 4)) }
  function syncMenu() {
    if (S.mode !== 'menu') { S.mitems = []; S.mtitle = ''; return }
    const m = menuDef()
    S.mtitle = m.title
    S.mitems = m.items.map(({ label, short = '', note = '', done = false, soon = false }) => ({ label: String(label), short: String(short || label), note: String(note || ''), done: !!done, soon: !!soon }))
    S.msel = clamp(S.msel, 0, Math.max(0, S.mitems.length - 1)); fixWindow()
  }
  function go(id, sel) {
    if (DEMO && id !== 'day') id = 'day' // a demo stays inside its one lesson
    clearTimers()
    S.mode = 'menu'; S.menu = id; S.phase = ''; S.leave = 0; S.talking = false
    clearTray()
    const m = menuDef(id)
    S.msel = clamp(sel ?? m.init ?? 0, 0, Math.max(0, m.items.length - 1)); S.moff = 0
    S.mitems = m.items.map((x) => ({ label: x.label })); fixWindow()
    S.msg = { text: '', tone: '' }
    if (id === 'day') S.pd = -1
    fx('say', { text: m.title })
    commit()
  }
  function pick(i) {
    const it = menuDef().items[i]; if (!it) return
    if (it.soon) { S.msg = { text: `${it.short || it.label}: ${it.note}`, tone: 'bad' }; fx('beep', { kind: 'bad' }); fx('say', { text: 'This one is not in the 3D lab yet.' }); return commit() }
    fx('beep', { kind: 'pop' })
    it.act()
  }
  function menuKey(key) {
    const m = menuDef(), n = m.items.length
    if (key === 'up' || key === 'down') { if (!n) return; S.msel = (S.msel + (key === 'up' ? -1 : 1) + n) % n; S.msg = { text: '', tone: '' }; fixWindow(); fx('beep', { kind: 'tick' }); return commit() }
    if (key === 'ok' || key === 'right') return pick(S.msel)
    if (/^opt[0-3]$/.test(key)) { const i = S.moff + +key[3]; if (i < n) { S.msel = i; fixWindow(); return pick(i) } return }
    if (key === 'back' || key === 'left') { if (typeof m.back === 'function') return m.back(); if (m.back) return go(m.back); S.msg = { text: 'This is the first menu', tone: '' }; fx('beep', { kind: 'bad' }); return commit() }
    if (key === 'hint') { S.msg = { text: 'Press Listen to hear the rows', tone: '' }; return commit() }
  }

  // ---------- power, earphones, laptop ----------
  function power() {
    clearTimers()
    if (S.mode === 'off') {
      S.mode = 'boot'; S.boot = 0; S.menu = ''; S.msg = { text: '', tone: '' }
      fx('beep', { kind: 'boot' }); log('fufu is on.')
      commit()
      for (const k of [1, 2, 3]) later(() => { S.boot = k; commit() }, 360 * k)
      later(() => go('lang'), 1550)
      if (!userMoved) camTo(playView())
      return
    }
    if (S.mode === 'lesson' && !(S.leave && Date.now() - S.leave < 4000)) { S.leave = Date.now(); S.msg = { text: 'Press power again to turn fufu off', tone: '' }; return commit() }
    S.mode = 'off'; S.menu = ''; S.phase = ''; S.boot = 0; S.laptop = false; S.leave = 0; S.talking = false
    clearTray(); S.msg = { text: '', tone: '' }
    fx('beep', { kind: 'off' }); log('fufu is off.')
    commit()
    post({ type: 'fufu-exit' })
  }
  function skipSetup() {
    clearTimers()
    S.ears = [true, true, true, true]
    if (!S.laptop) { S.laptop = true; log("Connected to the teacher's laptop (acted out).", 'good') }
    log('Skipped the set-up.')
    if (S.mode === 'off' && !userMoved) camTo(playView())
    go('subject')
  }
  function startEars() {
    clearTimers()
    S.mode = 'ears'; S.menu = ''; S.ears = [false, false, false, false]; S.earCur = S.seats[0] || 0; S.msg = { text: '', tone: '' }
    fx('beep', { kind: 'ear' })
    fx('say', { text: S.group ? 'Earphones check. Everyone, press any button when you hear the bell.' : S.seats.length > 1 ? `Earphones check. ${nameOf(S.earCur)}, press button ${S.earCur + 1} when you hear the bell.` : 'Earphones check. Press button 1 when you hear the bell.' })
    commit()
  }
  function earKey(key, from) {
    let k = -1
    if (S.group && from > 0) { if (S.seats.includes(from)) k = from }
    else if (key === 'back' || key === 'left') return go('learners')
    else if (S.group && from === 0) k = 0
    else if (/^opt[0-3]$/.test(key)) {
      k = +key[3]
      if (!S.seats.includes(k)) { S.msg = { text: `There are ${S.seats.length} learners: press button ${S.earCur + 1}`, tone: 'bad' }; fx('beep', { kind: 'bad' }); return commit() }
    } else if (key === 'ok' || key === 'right') k = S.earCur
    if (k < 0 || S.ears[k]) return
    S.ears[k] = true
    fx('beep', { kind: 'good', to: S.group ? k : undefined })
    log(`${nameOf(k)} can hear.`, 'good')
    const next = S.seats.find((j) => !S.ears[j])
    if (next == null) { S.msg = { text: 'Everyone can hear', tone: 'good' }; fx('say', { text: 'Everyone can hear.' }); commit(); later(() => go('laptop'), 1000); return }
    S.earCur = next
    S.msg = { text: `${nameOf(k)} can hear`, tone: 'good' }
    if (!S.group) { fx('beep', { kind: 'ear' }); fx('say', { text: `${nameOf(next)}, press button ${next + 1} when you hear the bell.` }) }
    commit()
  }
  function connect() {
    clearTimers()
    if (S.laptop) return go('subject')
    S.mode = 'connect'; S.menu = ''; S.msg = { text: '', tone: '' }
    fx('say', { text: "Looking for the teacher's laptop." })
    commit()
    later(() => {
      S.laptop = true; log("Connected to the teacher's laptop (acted out).", 'good'); fx('beep', { kind: 'good' }); fx('say', { text: 'Connected.' }); commit()
      later(() => go('subject'), 1100)
    }, 1700)
  }

  // ---------- a day: Show and tell, then the questions ----------
  function startDay(d) {
    const rounds = expand(SRC.rounds(S.ci, S.li, d))
    if (!rounds.length) { S.msg = { text: 'This day has no questions yet', tone: 'bad' }; fx('beep', { kind: 'bad' }); return commit() }
    const L = SRC.lessons(S.ci)[S.li] || { title: 'Lesson', goal: '', learn: [] }
    Object.assign(S, { d, test: false, title: L.title, goal: L.goal || '', learn: (L.learn || []).slice(0, 6), dayName: SRC.dayName(S.ci, S.li, d), rounds, results: [], rot: 0 })
    log(`${S.title}, ${S.dayName}.`)
    intro()
  }
  function startTest(ci, back) {
    const rounds = SRC.testRounds(ci)
    if (!rounds.length) { S.msg = { text: 'This chapter has no test questions', tone: 'bad' }; fx('beep', { kind: 'bad' }); return commit() }
    Object.assign(S, { ci, test: true, dayBack: back, title: `Chapter test: ${SRC.chapters()[ci].title}`, goal: 'Questions from every lesson of the chapter. No hints before a miss.', learn: [], dayName: 'Test', rounds, results: [], rot: 0 })
    log(`${S.title}.`)
    intro()
  }
  function introCards() {
    const seen = new Set(), out = []
    for (const r of S.rounds) { if (typeof r.pic === 'string' && !seen.has(r.pic)) { seen.add(r.pic); out.push({ pic: r.pic, word: r.word && r.word.length <= 12 ? r.word : '' }) } if (out.length === 3) break }
    return out
  }
  function intro() {
    clearTimers()
    S.mode = 'intro'; S.menu = ''; S.phase = ''; S.leave = 0
    clearTray()
    const words = introCards().map((c) => c.word).filter(Boolean)
    S.msg = { text: '', tone: '' }
    fx('say', { text: `Show and tell. ${S.title}. ${S.goal} ${words.length ? words.join('. ') + '.' : ''} Press OK to start.` })
    commit()
  }
  function pickTurn(r) {
    if (r.who === 'all' && S.seats.length > 1) return -1
    if (typeof r.who === 'number' && S.seats.includes(r.who)) return r.who
    const live = S.seats.filter((k) => S.online[k] !== false), list = live.length ? live : S.seats
    const t = list[S.rot % list.length]; S.rot++
    return t
  }
  function setRound(i) {
    clearTimers()
    const r = S.rounds[i]
    Object.assign(S, { mode: 'lesson', ri: i, tries: 0, hinted: false, struck: [], chosen: -1, sel: -1, sayTry: 0, sayRes: '', leave: 0, talking: false })
    S.turn = pickTurn(r)
    S.phase = r.kind === 'speak' ? 'say' : r.kind === 'teach' ? 'teach' : 'ask'
    if (r.kind === 'build') {
      const labels = shuffle([...r.answer, ...(r.extra || [])].map(String))
      S.tray = labels.map((label, idx) => ({ idx, label, tone: TONES[idx % TONES.length] })); S.slots = r.answer.map(() => -1); S.sel = 0
    } else { S.tray = []; S.slots = [] }
    S.trayKey++
    if (r.kind === 'talk') S.talkLeft = r.secs
    S.msg = { text: r.kind === 'teach' ? 'Press OK to go on' : `Question ${i + 1} of ${S.rounds.length}`, tone: '' }
    fx('say', { text: lead() + (r.say || r.ask) })
    commit()
  }
  function nextRound() { if (S.ri + 1 < S.rounds.length) setRound(S.ri + 1); else finishDay() }
  function begin() { setRound(0) }
  function mark(o) {
    if (S.results[S.ri]) return
    S.results[S.ri] = o
    for (const k of S.turn < 0 ? S.seats : [S.turn]) {
      const st = S.stats[k]; if (!st) continue
      if (o === 'right' || o === 'said') { st.right++; st.streak = 0 } else if (o === 'almost') { st.almost++; st.streak = 0 } else if (o === 'later') { st.later++; st.streak++ } else if (o === 'skip') { st.skip++; st.streak++ }
    }
  }
  function addStar() { for (const k of S.turn < 0 ? S.seats : [S.turn]) S.stars[k]++ }
  const answerText = (r) => (r.kind === 'build' ? r.word || r.answer.join(r.answer.some((a) => a.length > 1) ? ' ' : '') : optText(r.opts[r.ok]))

  function lessonKey(key, from) {
    const r = round(); if (!r) return
    const to = from < 0 ? undefined : from
    if (key === 'back') {
      if (S.leave && Date.now() - S.leave < 4000) { log('Left the lesson.'); return go(S.test ? S.dayBack : 'day') }
      S.leave = Date.now(); S.msg = { text: 'Press BACK again to leave the lesson', tone: '' }; return commit()
    }
    if (key === 'skip') return skip()
    if (key === 'hint') return hint()
    if (S.phase === 'teach') { if (key === 'ok' || key === 'right') { fx('beep', { kind: 'pop' }); nextRound() } return }
    if (S.phase === 'say') return sayKey(key, to)
    if (r.kind === 'talk') { if ((key === 'ok' || key === 'talk') && S.phase === 'ask') toggleTalk(); return }
    if (S.phase !== 'ask') return
    if (r.kind === 'choose') {
      if (/^opt[0-3]$/.test(key)) return choose(+key[3])
      if (key === 'up' || key === 'left' || key === 'down' || key === 'right') {
        const n = r.opts.length, d = key === 'up' || key === 'left' ? -1 : 1; let k = S.sel < 0 ? (d > 0 ? -1 : n) : S.sel
        for (let i = 0; i < n; i++) { k = (k + d + n) % n; if (!S.struck.includes(k)) break }
        S.sel = k; fx('beep', { kind: 'tick' }); return commit()
      }
      if (key === 'ok') { if (S.sel >= 0) return choose(S.sel); fx('toast', { to, text: 'Press a dot button, or move with the arrows and press OK.' }); return commit() }
    }
    if (r.kind === 'build') {
      const m = /^cube-(\d+)$/.exec(key); if (m) return tapCube(+m[1])
      if (key === 'takeback') { for (let k = S.slots.length - 1; k >= 0; k--) if (S.slots[k] >= 0) { S.slots[k] = -1; fx('beep', { kind: 'pop' }); return commit() } return }
      if (key === 'up' || key === 'left' || key === 'down' || key === 'right') {
        const free = S.tray.filter((t) => !S.slots.includes(t.idx)); if (!free.length) return
        const at = free.findIndex((t) => t.idx === S.sel), d = key === 'up' || key === 'left' ? -1 : 1
        S.sel = free[((at < 0 ? (d > 0 ? -1 : 0) : at) + d + free.length) % free.length].idx; fx('beep', { kind: 'tick' }); return commit()
      }
      if (key === 'ok') { if (S.sel >= 0 && !S.slots.includes(S.sel)) return tapCube(S.sel); return }
      if (/^opt[0-3]$/.test(key)) { fx('toast', { to, text: 'This one uses the cubes: tap a cube, or move with ◀ ▶ and press OK.' }); return commit() }
    }
  }
  function tapCube(idx) {
    const r = round(); if (!r || r.kind !== 'build' || S.phase !== 'ask' || !S.tray[idx]) return
    const at = S.slots.indexOf(idx)
    if (at >= 0) { S.slots[at] = -1; S.sel = idx; fx('beep', { kind: 'pop' }); return commit() }
    const k = S.slots.indexOf(-1); if (k < 0) return
    S.slots[k] = idx
    const free = S.tray.filter((t) => !S.slots.includes(t.idx)); S.sel = free.length ? free[0].idx : -1
    fx('beep', { kind: 'pop' })
    commit()
    if (!S.slots.includes(-1)) later(check, 650)
  }
  function check() {
    const r = round(); if (!r || r.kind !== 'build' || S.phase !== 'ask' || S.slots.includes(-1)) return
    const got = S.slots.map((i) => S.tray[i].label)
    if (got.every((x, k) => norm(x) === norm(r.answer[k]))) return right()
    miss(got.join(r.answer.some((a) => a.length > 1) ? ' ' : ''))
  }
  function choose(k) {
    const r = round(); if (!r || r.kind !== 'choose' || S.phase !== 'ask' || k >= r.opts.length || S.struck.includes(k)) return
    S.sel = k
    if (k === r.ok) { S.chosen = k; return right() }
    S.struck.push(k)
    miss(optText(r.opts[k]))
  }
  function miss(what) {
    const r = round(); S.tries++; S.hinted = true
    if (S.tries >= 2) return comeBackLater()
    S.phase = 'wrong'
    fx('beep', { kind: 'bad' })
    S.msg = { text: 'Not yet. Listen to the hint.', tone: 'bad' }
    fx('say', { text: `Not quite. ${r.tip}` })
    log(`${who()}: not “${what}”. fufu gave a hint.`, 'bad')
    commit()
    later(() => {
      if (r.kind === 'build') { S.slots = S.slots.map((i, k) => (i >= 0 && norm(S.tray[i].label) === norm(r.answer[k]) ? i : -1)); const free = S.tray.filter((t) => !S.slots.includes(t.idx)); S.sel = free.length ? free[0].idx : -1 }
      if (r.kind === 'choose') S.sel = -1
      S.phase = 'ask'; S.msg = { text: short(r.tip), tone: '' }
      commit()
    }, 1700)
  }
  function comeBackLater() {
    const r = round()
    S.phase = 'shown'; mark('later')
    if (r.kind === 'build') {
      const used = new Set(), slots = r.answer.map((a, k) => { const cur = S.slots[k]; if (cur >= 0 && norm(S.tray[cur].label) === norm(a)) { used.add(cur); return cur } return -1 })
      S.slots = slots.map((cur, k) => { if (cur >= 0) return cur; const t = S.tray.find((t) => !used.has(t.idx) && norm(t.label) === norm(r.answer[k])); if (t) { used.add(t.idx); return t.idx } return -1 })
    }
    if (r.kind === 'choose') S.chosen = r.ok
    fx('beep', { kind: 'bad' })
    S.msg = { text: 'Come back later. Here is the answer.', tone: '' }
    fx('say', { text: `Here is the answer: ${answerText(r)}. We will come back to it later.` })
    log(`${who()}: come back later. The answer is ${answerText(r)}.`, 'bad')
    commit()
    later(nextRound, 3400)
  }
  function right() {
    const r = round(), first = S.tries === 0 && !S.hinted
    S.phase = 'right'; mark(first ? 'right' : 'almost')
    if (first) addStar()
    const p = PRAISE[Math.floor(Math.random() * PRAISE.length)]
    S.msg = { text: first ? `${p} A star for ${who()}` : S.tries ? 'Right on the second try!' : 'Right, with a hint!', tone: 'good' }
    fx('beep', { kind: 'good' }); fx('hop')
    fx('say', { text: `${p} ${r.word || ''}` })
    log(`${who()}: right${first ? ' on the first try. A star!' : S.tries ? ' on the second try.' : ', with a hint.'}`, 'good')
    commit()
    if (r.echo && r.word) later(() => { S.phase = 'say'; S.sayTry = 0; S.sayRes = ''; S.msg = { text: `Now say it: ${r.word}`, tone: '' }; fx('say', { text: `Now you say it. ${r.word}.` }); commit() }, 1700)
    else later(nextRound, 2200)
  }
  function sayKey(key, to) {
    const r = round()
    if (key === 'ok' || key === 'said') {
      if (r.kind === 'speak') { mark('said'); addStar() }
      S.sayRes = 'said'; S.phase = 'right'; S.msg = { text: 'Lovely speaking!', tone: 'good' }
      fx('beep', { kind: 'good' }); log(`${who()} said “${r.word}”.`, 'good'); commit(); later(nextRound, 1200); return
    }
    if (key === 'sp-right') {
      if (r.kind === 'speak') { mark(S.sayTry ? 'almost' : 'right'); if (!S.sayTry) addStar() }
      S.sayRes = 'right'; S.phase = 'right'; S.msg = { text: 'Right! fufu heard it.', tone: 'good' }
      fx('beep', { kind: 'good' }); fx('say', { text: 'Right!' }); log(`${who()} said “${r.word}”. The speaking check heard it.`, 'good'); commit(); later(nextRound, 1500); return
    }
    if (key === 'sp-miss') {
      S.sayTry++
      if (S.sayTry < 2) { S.sayRes = 'retry'; S.msg = { text: 'Retry: say it once more', tone: 'bad' }; fx('beep', { kind: 'bad' }); fx('say', { text: `Try once more. ${r.word}.` }); log(`${who()}: retry “${r.word}”.`, 'bad'); return commit() }
      if (r.kind === 'speak') mark('later')
      S.sayRes = 'wrong'; S.phase = 'shown'; S.msg = { text: 'Keep practising this word', tone: 'bad' }
      fx('say', { text: `Listen: ${r.word}. Keep practising it.` }); log(`${who()}: keep practising “${r.word}”.`, 'bad'); commit(); later(nextRound, 2600); return
    }
    if (/^opt[0-3]$/.test(key) || key === 'cube') { fx('toast', { to, text: 'Say the word aloud, then press OK.' }); commit() }
  }
  function toggleTalk() {
    const r = round()
    if (!S.talking) {
      S.talking = true; S.talkLeft = r.secs; S.msg = { text: 'Talking… press OK when you finish', tone: '' }
      fx('say', { text: 'Go!' }); log(`${who()} started the talk.`); commit()
      talkTimer = setInterval(() => { S.talkLeft--; if (S.talkLeft <= 0) { stopTalk(); endTalk() } else commit() }, 1000)
      return
    }
    stopTalk(); endTalk()
  }
  function endTalk() {
    S.talking = false; mark('said'); addStar(); S.phase = 'right'
    fx('beep', { kind: 'good' }); S.msg = { text: `Great talk! A star for ${who()}`, tone: 'good' }; fx('say', { text: 'Great talk!' })
    log(`${who()} finished the talk.`, 'good'); commit(); later(nextRound, 2000)
  }
  function hint() {
    const r = round(); if (!r || S.phase !== 'ask' || (r.kind !== 'build' && r.kind !== 'choose')) return
    S.hinted = true; fx('say', { text: r.tip }); S.msg = { text: 'Hint: ' + short(r.tip, 40), tone: '' }; log(`Hint: ${r.tip}`)
    if (r.kind === 'build') { const k = S.slots.indexOf(-1), want = norm(r.answer[k]); const t = S.tray.find((t) => !S.slots.includes(t.idx) && norm(t.label) === want); if (t) { fx('wiggle', { idx: t.idx }); S.sel = t.idx } }
    if (r.kind === 'choose') { const left = r.opts.map((_, i) => i).filter((i) => i !== r.ok && !S.struck.includes(i)); if (left.length >= 2) S.struck.push(left[Math.floor(Math.random() * left.length)]) }
    commit()
  }
  function skip() { const r = round(); if (!r) return; clearTimers(); if (r.kind !== 'teach') mark('skip'); log('Skipped a question.'); nextRound() }
  function finishDay() {
    clearTimers()
    S.mode = 'done'; S.phase = 'done'; S.talking = false; clearTray()
    const n = S.rounds.filter((r) => r.kind !== 'teach').length, ok = S.results.filter((x) => x === 'right' || x === 'said').length
    if (!S.test) {
      const key = SRC.dayKey(S.ci, S.li, S.d)
      if (S.src === 'course') { if (!S.cdone.includes(key)) S.cdone.push(key) } else if (!S.done.includes(key)) S.done.push(key)
    }
    S.msg = { text: '', tone: '' }
    fx('beep', { kind: 'good' }); fx('buy')
    fx('say', { text: `${S.test ? 'Test' : 'Lesson'} complete. All questions completed. ${ok} of ${n} right on the first try. Press OK or BACK for lessons.` })
    log(`${S.test ? 'Test' : 'Lesson'} complete: ${ok} of ${n} right on the first try.${savedNote() ? ` ${savedNote()}.` : ''}`, 'good')
    if (S.src === 'course' && !S.test) postDayDone()
    commit()
  }
  // Course days are saved by the page around the lab (the class, or this browser); the stand-alone
  // lab acts out the teacher's laptop. Lab lessons inside the website claim nothing.
  function savedNote() { return S.src === 'course' ? 'Your stars are saved' : S.laptop && !EMBED ? "Saved on the teacher's laptop" : '' }
  function doneKey(key) {
    if (key === 'ok' || key === 'right') return go(S.test ? S.dayBack : 'day')
    if (key === 'back' || key === 'left') return go(S.dayBack)
  }
  function introKey(key) {
    if (key === 'ok' || key === 'right') { fx('beep', { kind: 'pop' }); return begin() }
    if (key === 'back' || key === 'left') return go(S.test ? S.dayBack : 'day')
  }

  // ---------- who may press what (the host decides in a group) ----------
  function gate(key, from) {
    if (from < 0 || G.role !== 'host') return true
    const leader = from === 0
    const deny = (text) => { fx('toast', { to: from, text }); commit(); return false }
    if (key === 'power' || key === 'skipsetup') return leader || deny(`${nameOf(0)} turns fufu on and off.`)
    if (S.mode === 'ears') return true
    if (S.mode === 'lesson') {
      if (S.turn < 0 || from === S.turn) return true
      if (leader && (key === 'back' || key === 'skip' || S.online[S.turn] === false)) return true
      return deny(`It is ${nameOf(S.turn)}'s turn. Watch and help!`)
    }
    if (S.mode === 'intro' && (key === 'ok' || key === 'right')) return true
    return leader || deny(`${nameOf(0)} chooses the lesson. You answer in the questions.`)
  }
  function input(key, from) {
    if (key === 'power') return power()
    if (key === 'skipsetup') return skipSetup()
    switch (S.mode) {
      case 'off': fx('toast', { to: from < 0 ? undefined : from, text: 'fufu is off. Press the red power button.' }); return commit()
      case 'menu': return menuKey(key)
      case 'ears': return earKey(key, from)
      case 'intro': return introKey(key)
      case 'lesson': return lessonKey(key, from)
      case 'done': return doneKey(key)
    }
  }
  // a press on this device: keypad in 3D, the panel, the keyboard
  function press(key) {
    animKey(key)
    if (key === 'listen') return listenAgain()
    if (key === 'speak') return speak()
    send(key)
  }
  function send(key) {
    if (G.role === 'guest') { if (!G.connected) { toast(G.status || 'Reconnecting to the group…'); return } G.sendKey(key); return }
    const from = G.role === 'host' ? 0 : -1
    if (gate(key, from)) input(key, from)
  }
  function listenAgain() {
    const r = round()
    if (S.mode === 'menu') { say(`${S.mtitle} ` + S.mitems.slice(S.moff, S.moff + 4).map((it, k) => `Button ${k + 1}: ${it.short || it.label}${it.soon ? ', not in this lab yet' : ''}.`).join(' ')); return }
    if (S.mode === 'ears') { beep('ear'); return }
    if (S.mode === 'intro') { say(`${S.title}. ${S.goal} Press OK to start.`); return }
    if (S.mode === 'lesson' && r) { say(S.phase === 'say' || r.kind === 'speak' ? `Say: ${r.word}` : r.say || r.ask); return }
    if (S.mode === 'done') { say('Lesson complete. Press OK or BACK for lessons.'); return }
    if (S.mode === 'off') toast('fufu is off. Press the red power button.')
  }

  // ---------- speaking check: the browser listens, only when the learner switches it on ----------
  let rec = null, micOn = false
  const words = (t) => norm(t).replace(/[^\p{L}\p{N}\s']/gu, ' ').split(/\s+/).filter(Boolean)
  const saidIt = (t, w) => { const a = words(t), b = words(w); return b.length > 0 && b.every((x) => a.includes(x)) }
  function speak() {
    const r = round()
    if (!r || S.phase !== 'say') return toast('Speaking comes when fufu asks you to say a word.')
    if (G.role !== 'solo' && S.turn >= 0 && myIdx() !== S.turn) return toast(`It is ${nameOf(S.turn)}'s turn to speak.`)
    if (!SR) return toast('This browser cannot listen. Say the word, then press OK.')
    if (DEMO || !Ls.speech) { if (DEMO) return toast('Say it aloud, then press OK.'); pinTag('ai', true); return toast('Switch on the speaking check in the AI card first.') }
    if (micOn) { try { rec.stop() } catch (e) { } return }
    rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = false; rec.maxAlternatives = 5; rec.continuous = false
    rec.onresult = (e) => { const alts = Array.from((e.results && e.results[0]) || []).map((a) => a.transcript); send(alts.some((t) => saidIt(t, r.word)) ? 'sp-right' : 'sp-miss'); toast(`fufu heard: “${alts[0] || '…'}”`) }
    rec.onerror = (e) => toast(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked. Allow it next to the address bar, or press OK after saying the word.' : e.error === 'no-speech' ? 'fufu did not hear anything. Try again, a little louder.' : `The speaking check stopped (${e.error}).`)
    rec.onend = () => { micOn = false; renderCtx() }
    try { rec.start(); micOn = true; renderCtx(); toast('Listening… say the word') } catch (e) { toast('Could not start listening.') }
  }

  // ---------- 3D: renderer, camera, light ----------
  const stage = $('stage'), cv = $('cv')
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120)
  const controls = new THREE.OrbitControls(camera, cv)
  Object.assign(controls, { enableDamping: true, enablePan: false, minDistance: 3, maxDistance: 32, maxPolarAngle: 1.38, minAzimuthAngle: -1.3, maxAzimuthAngle: 1.3 })
  let userMoved = false, camTween = null, curView = 'home'
  controls.addEventListener('start', () => { userMoved = true; camTween = null })
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9c7a6, 0.8); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xffffff, 0.7)
  sun.position.set(-5, 12, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 34 }); sun.shadow.bias = -0.0006
  scene.add(sun)
  OFM.studio(renderer, scene, { hemi, sun, front: 0.85, mood: 'soft' })
  const syncBg = () => { scene.background = new THREE.Color(getComputedStyle(stage).backgroundColor) }
  syncBg()
  new MutationObserver(syncBg).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncBg)

  function rrect(w, d, r) { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s }
  // a box with rounded corners (seen from above) and soft edges, centred on the origin
  function rbox(w, h, d, r, b) {
    b = b == null ? Math.min(r, h / 3) * 0.6 : b
    const geo = new THREE.ExtrudeGeometry(rrect(w - 2 * b, d - 2 * b, Math.max(r - b, 0.01)), { depth: Math.max(h - 2 * b, 0.001), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 6 })
    geo.rotateX(-Math.PI / 2); geo.computeBoundingBox(); const c = new THREE.Vector3(); geo.boundingBox.getCenter(c); geo.translate(-c.x, -c.y, -c.z); return geo
  }
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0, ...o })
  const mesh = (geo, m, shadow = true) => { const x = new THREE.Mesh(geo, m); x.castShadow = shadow; x.receiveShadow = true; return x }
  const CREAM = 0xf7f2e6
  function decal(draw, size, px = 128, h) {
    const c = document.createElement('canvas'); c.width = px; c.height = h ? Math.round(px * h / size) : px; draw(c.getContext('2d'), px, c.height)
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, h || size), new THREE.MeshBasicMaterial({ map: t, transparent: true }))
    m.rotation.x = -Math.PI / 2; return m
  }
  const pickables = []

  // the desk and the room behind it
  const desk = OFM.desk(19, 11, { color: '#f2cb98' }); desk.position.set(0.2, 0, 0.4); scene.add(desk)
  const room = OFM.room({ style: 'class', width: 19, glow: 0.2 }); room.position.set(0.2, 0, -5.1); scene.add(room)
  const syncRoom = () => { const c = scene.background; room.userData.setDark(c.r * 0.3 + c.g * 0.6 + c.b * 0.1 < 0.4) }
  syncRoom(); new MutationObserver(syncRoom).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncRoom)

  // ---------- 3D: the console ----------
  const con = new THREE.Group(); scene.add(con)
  const CT = 0.36, CD = 3.4, TILT = 1.2
  const SC = document.createElement('canvas'); SC.width = 1024; SC.height = 640
  const g = SC.getContext('2d')
  const stex = new THREE.CanvasTexture(SC); stex.anisotropy = 8
  const conM = OFM.fufuConsole({ screenTexture: stex }); con.add(conM.group)
  const screen = conM.screen, lights = conM.lights
  screen.userData = { click: 'screen' }; pickables.push(screen)
  con.rotation.x = TILT
  con.position.set(0, (CD / 2) * Math.sin(TILT) + 0.1, -1.9)
  con.updateMatrixWorld(true)
  const SCREEN_AT = screen.getWorldPosition(new THREE.Vector3())
  // the stand is a regular pencil
  const penTop = new THREE.Vector3(0.55, 0, -0.95).applyMatrix4(con.matrixWorld).add(new THREE.Vector3(0, -Math.cos(TILT), -Math.sin(TILT)).multiplyScalar(CT / 2 + 0.078))
  const pencil = OFM.pencil(penTop, new THREE.Vector3(1.45, 0.05, -4.15))
  pencil.userData = { click: 'tag', tag: 'screen' }
  scene.add(pencil); pickables.push(pencil)

  // ---------- 3D: the navigation block ----------
  const kp = new THREE.Group(); kp.position.set(-3.5, 0, 1.4); scene.add(kp)
  const kpM = OFM.keypad(); kp.add(kpM.group)
  const KEYS = kpM.keys, kleds = kpM.leds, jackAt = kpM.jackAt
  pickables.push(...Object.values(KEYS))
  kp.updateMatrixWorld(true)
  // the cable between keypad and console
  { const a = new THREE.Vector3(-0.6, 0.17, -1.09).applyMatrix4(kp.matrixWorld), b = new THREE.Vector3(-2.47, 0, -0.45).applyMatrix4(con.matrixWorld)
    scene.add(OFM.cable([[a.x, a.y, a.z], [a.x, 0.13, a.z - 0.35], [a.x - 0.5, 0.045, a.z - 1.0], [a.x - 0.35, 0.045, a.z - 1.9], [a.x + 0.35, 0.06, a.z - 1.75], [a.x + 0.3, 0.1, a.z - 1.1], [a.x - 0.1, 0.12, a.z - 1.35], [b.x - 1.0, 0.35, b.z + 0.1], [b.x - 0.42, b.y - 0.12, b.z], [b.x, b.y, b.z]], { r: 0.034 })) }

  // ---------- 3D: four earphones ----------
  const buds = new THREE.Group(); scene.add(buds)
  for (let k = 0; k < 4; k++) {
    const pair = OFM.earphones({ x: -6.0, z: 0.45 + k * 0.78, jack: jackAt(k).applyMatrix4(kp.matrixWorld), color: LCOL[k], n: k + 1 })
    pair.userData = { click: 'tag', tag: 'earphones' }
    buds.add(pair); pickables.push(pair)
  }

  // ---------- 3D: the slot chain, linked to the navigation block ----------
  const chain = new THREE.Group(); scene.add(chain)
  // Up to 10 slots in one row. 11 to 20 slots continue on a second row in front, read like two lines of text.
  const CH_X0 = -1.86, CH_Z = 1.4, ROW_MAX = 10, ROW_DZ = 1.15
  let mods = [], pitch = 1, chainN = -1, rowsN = 1, perRow = 3
  const shapeOf = (n, live) => (live && n > 3 ? n : 3)
  const OFF = 0xd8d0bd, LEDC = { ok: 0x21c79a, bad: 0xff6f59, next: 0xffc531 }
  function buildChain(n) {
    const want = n || 3
    if (want === chainN && !!n === chain.userData.live) return
    const grow = want > chainN, wide0 = shapeOf(chainN, chain.userData.live)
    chainN = want; chain.userData.live = !!n
    rowsN = Math.ceil(want / ROW_MAX); perRow = Math.ceil(want / rowsN)
    mods.forEach((m) => chain.remove(m)); mods = []
    pitch = perRow > 6 ? 0.82 : perRow > 5 ? 0.9 : 1
    for (let k = 0; k < want; k++) {
      const cup = OFM.slotCup(pitch), m = cup.group
      m.userData = { led: cup.led, click: 'tag', tag: 'slots' }
      m.position.set(CH_X0 + (k % perRow) * pitch, 0, CH_Z + Math.floor(k / perRow) * ROW_DZ)
      chain.add(m); mods.push(m); pickables.push(m)
      if (!calm && grow && k >= 0) { m.position.y = 1.2; tween(0.28 + k * 0.04, (t) => { m.position.y = 1.2 * (1 - t) * (1 - t) }) }
    }
    for (let i = pickables.length - 1; i >= 0; i--) if (pickables[i].userData && pickables[i].userData.tag === 'slots' && !mods.includes(pickables[i])) pickables.splice(i, 1)
    if (shapeOf(want, !!n) !== wide0 && curView === 'play' && !userMoved) camTo('play')
  }
  function setLed(k, state) { const led = mods[k] && mods[k].userData.led; if (!led) return; const c = LEDC[state]; led.material.color.setHex(c || OFF); led.material.emissive.setHex(c || 0); led.material.emissiveIntensity = c ? 0.6 : 0 }
  const slotPos = (k) => new THREE.Vector3(CH_X0 + (k % perRow) * pitch, OFM.fufu.seat(0.66), CH_Z + Math.floor(k / perRow) * ROW_DZ)

  // ---------- 3D: cubes ----------
  const C = 0.66, TRAY_X = -0.45, TRAY_Z = 3.35
  const texCache = new Map()
  function cubeTex(label, tone) {
    const k = label + tone
    if (texCache.has(k)) return texCache.get(k)
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')
    x.fillStyle = tone; x.beginPath(); x.roundRect ? x.roundRect(8, 8, 240, 240, 40) : x.rect(8, 8, 240, 240); x.fill()
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'
    let s = [...label].length <= 1 ? 170 : [...label].length === 2 ? 130 : 100
    x.font = `700 ${s}px Fredoka, Inter, sans-serif`
    while (x.measureText(label).width > 220 && s > 30) { s -= 6; x.font = `700 ${s}px Fredoka, Inter, sans-serif` }
    x.fillText(label, 128, 140)
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; texCache.set(k, t); return t
  }
  let cubes = [], builtTray = -1
  // the cube tray in front of the slot chain: 7 a row, 10 a row (closer) for big trays, further forward when the chain has a second row
  function trayShape() {
    const n = S.tray.length, per = n > 14 ? 10 : 7, rows = Math.max(1, Math.ceil(n / per)), sp = n > 14 ? 0.86 : 0.95
    const z0 = TRAY_Z + (Math.ceil(S.slots.length / ROW_MAX) > 1 ? ROW_DZ : 0) + (rows > 2 ? 0.1 : 0)
    return { n, per, rows, sp, z0, front: z0 + ((rows - 1) / 2) * sp + C / 2 }
  }
  function makeCube(t) {
    const grp = OFM.cube(cubeTex(t.label, t.tone), C, t.tone)
    grp.userData = { click: 'cube', idx: t.idx, label: t.label, at: -1, busy: false, fly: 0, home: new THREE.Vector3() }
    scene.add(grp); return grp
  }
  function syncCubes() {
    if (builtTray !== S.trayKey) {
      cubes.forEach((c) => c && scene.remove(c)); cubes = []
      builtTray = S.trayKey
      const { n, per, rows, sp, z0 } = trayShape()
      S.tray.forEach((t, i) => {
        const row = Math.floor(i / per), inRow = Math.min(per, n - row * per), col = i - row * per
        const c = makeCube(t)
        c.userData.home.set(TRAY_X + (col - (inRow - 1) / 2) * sp, C / 2, z0 + (row - (rows - 1) / 2) * sp)
        c.position.copy(c.userData.home)
        if (!calm) { c.position.y = 3; c.userData.busy = true; const y = c.userData.home.y, my = ++c.userData.fly; tween(0.45 + i * 0.05, (k) => { if (c.userData.fly === my) c.position.y = y + 3 * (1 - k) * (1 - k) }, () => { if (c.userData.fly === my) c.userData.busy = false }) }
        cubes[t.idx] = c
      })
    }
    const want = new Map(); S.slots.forEach((idx, k) => { if (idx >= 0) want.set(idx, k) })
    cubes.forEach((c) => {
      if (!c) return
      const k = want.has(c.userData.idx) ? want.get(c.userData.idx) : -1
      if (k !== c.userData.at) { c.userData.at = k; flyTo(c, k >= 0 ? slotPos(k) : c.userData.home) }
      else if (k < 0 && !c.userData.busy) c.position.y = c.userData.home.y + (S.sel === c.userData.idx && S.phase === 'ask' ? 0.22 : 0) + (hover === c && S.phase === 'ask' ? 0.14 : 0)
    })
  }
  function flyTo(c, to) {
    const from = c.position.clone(), my = ++c.userData.fly; c.userData.busy = true
    tween(0.5, (t) => { if (c.userData.fly !== my) return; OFM.dropPath(from, to, t, c.position); c.rotation.y = Math.sin(Math.min(1, t / 0.7) * Math.PI) * 0.5 }, () => { if (c.userData.fly !== my) return; c.userData.busy = false; c.rotation.y = 0 })
  }
  function hop(c, d = 0) { setTimeout(() => { if (c.userData.busy) return; const y = c.position.y, my = ++c.userData.fly; c.userData.busy = true; tween(0.4, (t) => { if (c.userData.fly === my) c.position.y = y + Math.sin(Math.PI * t) * 0.45 }, () => { if (c.userData.fly === my) { c.userData.busy = false; c.position.y = y } }) }, d) }
  function wiggle(c) { tween(0.8, (t) => { c.rotation.z = Math.sin(t * Math.PI * 5) * 0.25 * (1 - t) }) }

  // ---------- 3D: the teacher's laptop ----------
  const lap = new THREE.Group(); lap.position.set(5.3, 0, -1.6); lap.rotation.y = -0.6; scene.add(lap)
  const LC = document.createElement('canvas'); LC.width = 640; LC.height = 400
  const lg = LC.getContext('2d')
  const ltex = new THREE.CanvasTexture(LC); ltex.anisotropy = 8
  {
    const lapM = OFM.laptop({ screenTexture: ltex }), scr = lapM.screen; lap.add(lapM.group)
    lap.userData = { click: 'tag', tag: 'teacher' }
    pickables.push(lap)
    lap.updateMatrixWorld(true)
    VIEWS_TEACHER = { pin: scr.localToWorld(new THREE.Vector3(0, 1.0, 0.02)), corner: lap.localToWorld(new THREE.Vector3(-1.35, 0.2, 1.05)), tgt: scr.getWorldPosition(new THREE.Vector3()), n: new THREE.Vector3(0, 0, 1).applyQuaternion(scr.getWorldQuaternion(new THREE.Quaternion())) }
  }
  var VIEWS_TEACHER

  // ---------- tweens ----------
  const tweens = []
  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2)
  function tween(dur, fn, done) { if (calm || dur <= 0) { fn(1); done && done(); return } tweens.push({ t0: performance.now(), dur: dur * 1000, fn, done }) }
  function animKey(name) { const k = KEYS[name]; if (!k) return; const y0 = k.userData.y0; tween(0.22, (t) => { k.position.y = y0 - Math.sin(Math.PI * t) * (k.userData.travel || 0.05) }) }

  // ---------- camera views for the tags ----------
  const V = (tgt, dir, w, h) => ({ tgt: new THREE.Vector3(...tgt), dir: new THREE.Vector3(...dir).normalize(), w, h })
  const VIEWS = {
    home: V([0.1, 0.9, 0.3], [0.02, 0.56, 0.83], 7.3, 4.6),
    play: V([-0.85, 1.15, 0.45], [0.03, 0.6, 0.8], 4.4, 3.05),
    screen: V([0, 0, 0], [0, Math.cos(TILT), Math.sin(TILT)], 2.45, 1.6),
    navigation: V([-3.45, 0.3, 1.45], [0.05, 0.8, 0.6], 1.75, 1.35),
    earphones: V([-5.05, 0.15, 1.6], [0.25, 0.75, 0.62], 2.1, 1.7),
    slots: V([-0.6, 0.45, 2.3], [0, 0.7, 0.72], 3.2, 2.0),
    lesson: V([-0.9, 1.0, 0.4], [0.03, 0.55, 0.84], 4.3, 2.8),
    classroom: V([2.3, 0.95, -0.9], [-0.22, 0.5, 0.84], 4.6, 2.7),
    ai: V([0, 0, 0], [0.18, Math.cos(TILT) + 0.05, Math.sin(TILT)], 3.0, 1.9),
    focus: V([0, 0, 0], [0, Math.cos(TILT), Math.sin(TILT)], 2.0, 1.3),
  }
  VIEWS.screen.tgt.copy(SCREEN_AT); VIEWS.ai.tgt.copy(SCREEN_AT); VIEWS.focus.tgt.copy(SCREEN_AT)
  VIEWS.fufu = VIEWS.home
  VIEWS.teacher = { tgt: VIEWS_TEACHER.tgt, dir: VIEWS_TEACHER.n.clone().normalize(), w: 2.3, h: 1.5 }
  function fitDist(v) { const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), ht = vt * camera.aspect; return Math.max(v.w / ht, v.h / vt) * 1.06 }
  // The play view widens to the right when the slot chain is long (up to 10 slots a row),
  // and reaches further forward when the chain has a second row or the tray is deep (up to 20 slots)
  const TRAY_FRONT0 = 3.35 + 0.95 / 2 + 0.33
  function viewOf(name) {
    const v = VIEWS[name] || VIEWS.home
    if (name !== 'play' || !chain.userData.live || chainN <= 3) return v
    const left = v.tgt.x - v.w / 2, right = Math.max(v.tgt.x + v.w / 2, CH_X0 + (perRow - 0.5) * pitch + 0.45)
    const dz = Math.max(0, trayShape().front - TRAY_FRONT0), up = Math.hypot(v.dir.y, v.dir.z) ? Math.abs(v.dir.y) / Math.hypot(v.dir.y, v.dir.z) : 0.6
    return { tgt: v.tgt.clone().setX((left + right) / 2).add(new THREE.Vector3(0, 0, dz / 2)), dir: v.dir, w: right - left, h: v.h + dz * up }
  }
  function viewPos(name) { const v = viewOf(name); return { pos: v.tgt.clone().addScaledVector(v.dir, clamp(fitDist(v), controls.minDistance, controls.maxDistance)), tgt: v.tgt.clone() } }
  function camTo(name, instant) {
    curView = name
    const { pos, tgt } = viewPos(name)
    if (instant || calm) { camTween = null; camera.position.copy(pos); controls.target.copy(tgt); controls.update(); return }
    camTween = { t0: performance.now(), dur: 950, p0: camera.position.clone(), q0: controls.target.clone(), p1: pos, q1: tgt }
  }
  // Narrow 3D views (phones) show the screen close up once fufu is on; the panel has the keypad and the cubes.
  const narrow = () => stage.clientWidth < 640
  const homeView = () => (narrow() ? 'play' : 'home')
  const playView = () => (narrow() ? 'focus' : 'play')
  const defaultView = () => (S.mode === 'off' ? homeView() : playView())
  function resetView() { userMoved = false; camTo(defaultView()) }

  // ---------- the console screen (e-ink style) ----------
  const W = 1024, H = 640
  const PAPER = '#f3f2ee', INK = '#17191e', GREY = '#7b808a', LINE = '#c9ccd3', SELF = '#e2e5ea', BLUE = '#2f6bf5', GREEN = '#12a06e', RED = '#d2412c', ORANGE = '#d8662a'
  const UI = (w, s) => `${w} ${s}px Inter, system-ui, sans-serif`
  const KID = (w, s) => `${w} ${s}px Fredoka, Inter, sans-serif`
  const EMO = (s) => `${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
  function rr(x, y, w, h, r, c = g) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }
  function fit(t, w, max, fam = UI, weight = '600', min = 18, c = g) { let s = max; c.font = fam(weight, s); while (s > min && c.measureText(t).width > w) { s -= 2; c.font = fam(weight, s) } return s }
  function clip(t, w, c = g) { t = String(t); if (c.measureText(t).width <= w) return t; while (t.length > 1 && c.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…' }
  function wrap(t, x, y, w, lh, max = 9, c = g) {
    let line = '', yy = y, n = 0
    for (const wd of String(t).split(/\s+/)) { const test = line ? line + ' ' + wd : wd; if (c.measureText(test).width > w && line) { if (++n >= max) { c.fillText(clip(line + ' ' + wd, w, c), x, yy); return yy } c.fillText(line, x, yy); line = wd; yy += lh } else line = test }
    if (line) c.fillText(line, x, yy); return yy
  }
  function shapeAt(name, cx, cy, s, fill) { if (!SHAPES[name]) return; g.save(); g.translate(cx - s / 2, cy - s / 2); g.scale(s / 40, s / 40); g.fillStyle = fill; g.fill(new Path2D(SHAPES[name])); g.restore() }
  function dotBadge(x, cy, k, c = INK) { const bw = 34 + k * 16; g.fillStyle = c; rr(x, cy - 21, bw, 42, 13); g.fill(); g.fillStyle = '#fff'; for (let d = 0; d <= k; d++) { g.beginPath(); g.arc(x + bw / 2 + (d - k / 2) * 16, cy, 5.5, 0, 7); g.fill() } return bw }
  function star(cx, cy, s, fill) { g.save(); g.translate(cx, cy); g.scale(s / 40, s / 40); g.translate(-20, -20); g.fillStyle = fill; g.fill(new Path2D(SHAPES.star)); g.restore() }

  function drawScreen() {
    g.save(); g.textBaseline = 'middle'; g.textAlign = 'left'
    if (S.mode === 'off') drawOff()
    else {
      g.fillStyle = PAPER; g.fillRect(0, 0, W, H)
      if (S.mode === 'boot') drawBoot()
      else {
        drawStatus()
        if (S.mode === 'menu') drawMenu()
        else if (S.mode === 'ears') drawEars()
        else if (S.mode === 'connect') drawConnect()
        else if (S.mode === 'intro') drawIntro()
        else if (S.mode === 'lesson') drawLesson()
        else if (S.mode === 'done') drawDone()
      }
    }
    g.restore(); stex.needsUpdate = true
  }
  function drawOff() {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1d2027'); gr.addColorStop(1, '#0c0e11'); g.fillStyle = gr; g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(255,255,255,.035)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(420, 0); g.lineTo(150, H); g.lineTo(0, H); g.closePath(); g.fill()
  }
  function logo(x, y, s, align = 'left') {
    g.font = UI('800', s); const w = g.measureText('fu').width * 0.97
    const x0 = align === 'center' ? x - w : x
    g.textAlign = 'left'; g.fillStyle = INK; g.fillText('fu', x0, y); g.fillStyle = BLUE; g.fillText('fu', x0 + w, y)
    return w * 2
  }
  function drawBoot() {
    logo(W / 2, 232, 150, 'center')
    g.textAlign = 'center'; g.fillStyle = GREY; g.font = UI('500', 30); g.fillText('Foundational literacy and numeracy', W / 2, 340)
    ;['Cube slots', 'Earphones', 'Lessons'].forEach((c, i) => {
      if (S.boot <= i) return
      g.textAlign = 'left'; g.font = UI('700', 30); g.fillStyle = GREEN; g.fillText('✓', W / 2 - 110, 420 + i * 50); g.fillStyle = INK; g.font = UI('600', 30); g.fillText(c, W / 2 - 70, 420 + i * 50)
    })
  }
  function drawStatus() {
    const w = logo(28, 27, 26)
    g.textAlign = 'left'; g.fillStyle = GREY; g.font = UI('600', 22)
    const sub = S.mode === 'menu' && ['lang', 'learners', 'laptop'].includes(S.menu) ? 'Set-up' : S.src === 'course' && S.course ? S.course : S.mode === 'ears' || S.mode === 'connect' ? 'Set-up' : subjName()
    g.fillText(clip(sub, 420), 28 + w + 16, 28)
    let x = W - 28
    if (!DEMO) { // the battery reading: a spec, so not in the public demo
      g.textAlign = 'right'; g.fillText('12 h', x, 28); x -= g.measureText('12 h').width + 12
      g.strokeStyle = GREY; g.lineWidth = 2.5; g.strokeRect(x - 42, 17, 38, 21); g.fillStyle = GREY; g.fillRect(x - 4, 23, 4, 9); g.fillStyle = GREEN; g.fillRect(x - 39, 20, 29, 15)
      x -= 62
    }
    if (S.laptop) { g.strokeStyle = BLUE; g.lineWidth = 3; g.strokeRect(x - 30, 15, 26, 17); g.fillStyle = BLUE; g.fillRect(x - 36, 34, 38, 4); x -= 52 }
    for (const k of S.seats.slice().reverse()) { g.fillStyle = LCOL[k]; g.beginPath(); g.arc(x - 9, 27, 8, 0, 7); g.fill(); x -= 24 }
    g.fillStyle = LINE; g.fillRect(0, 52, W, 2)
  }
  function footer(text, tone, right) {
    g.fillStyle = LINE; g.fillRect(36, 548, W - 72, 2)
    g.textAlign = 'left'; g.font = UI('500', 25); g.fillStyle = tone === 'bad' ? RED : tone === 'good' ? GREEN : tone === 'ink' ? INK : GREY
    g.fillText(clip(text, right ? 700 : 940), 40, 594)
    if (right) { g.textAlign = 'right'; g.fillStyle = GREY; g.fillText(right, W - 40, 594) }
  }
  function title(t, y = 98) { g.textAlign = 'left'; g.fillStyle = INK; fit(t, 880, 44, UI, '700', 26); g.fillText(clip(t, 880), 44, y) }
  function row(i, y, h, label, note, opts = {}) {
    const x = 36, w = W - 72
    g.fillStyle = opts.sel ? SELF : '#ffffff'; rr(x, y, w, h, 16); g.fill(); g.lineWidth = opts.sel ? 4 : 2; g.strokeStyle = opts.sel ? INK : LINE; g.stroke()
    const bw = dotBadge(x + 18, y + h / 2, i, opts.badge || INK)
    const tx = x + 18 + bw + 22
    let rx = x + w - 22
    g.textAlign = 'right'
    if (opts.done) { g.fillStyle = GREEN; g.font = UI('800', 34); g.fillText('✓', rx, y + h / 2 + 1); rx -= 46 }
    let used = 0
    if (note) { g.font = UI('500', 25); g.fillStyle = opts.noteColor || GREY; const t = clip(note, Math.min(400, (rx - tx) * 0.52)); g.fillText(t, rx, y + h / 2 + 1); used = g.measureText(t).width + 26 }
    g.textAlign = 'left'; g.fillStyle = opts.soon ? GREY : INK
    const lw = rx - used - tx; fit(label, lw, 36, UI, '600', 22); g.fillText(clip(label, lw), tx, y + h / 2 + 1)
  }
  function drawMenu() {
    title(S.mtitle)
    const n = S.mitems.length
    for (let i = 0; i < 4; i++) { const it = S.mitems[S.moff + i]; if (!it) break; row(i, 132 + i * 100, 86, it.label, it.note, { sel: S.moff + i === S.msel, done: it.done, soon: it.soon }) }
    if (S.moff > 0) { g.textAlign = 'right'; g.fillStyle = GREY; g.font = UI('700', 24); g.fillText('▲ more', W - 40, 98) }
    footer(S.msg.text || '▲ ▼ move     OK choose     BACK go back', S.msg.text ? S.msg.tone || 'ink' : '', n > 4 ? `${S.msel + 1} of ${n}${S.moff + 4 < n ? '  ▼' : ''}` : '')
  }
  function drawEars() {
    title('Earphones check')
    g.font = UI('500', 27); g.fillStyle = GREY; g.fillText(S.group ? 'Everyone: press any button when you hear the bell.' : 'Put on the earphones. Press your number when you hear the bell.', 44, 146)
    S.seats.forEach((k, i) => {
      const cur = !S.group && k === S.earCur && !S.ears[k]
      row(k, 178 + i * 90, 76, nameOf(k), S.ears[k] ? '✓ can hear' : cur ? 'listening…' : 'waiting', { sel: cur, badge: LCOL[k], noteColor: S.ears[k] ? GREEN : GREY })
    })
    footer(S.msg.text || '▶ Listen rings the bell again     BACK go back', S.msg.text ? S.msg.tone || 'ink' : '')
  }
  function drawConnect() {
    title('Connect to the laptop?')
    const cx = W / 2, cy = 290
    g.strokeStyle = INK; g.lineWidth = 6; rr(cx - 120, cy - 84, 240, 150, 12); g.stroke(); g.fillStyle = INK; rr(cx - 160, cy + 76, 320, 14, 7); g.fill()
    g.textAlign = 'center'
    if (S.laptop) { g.fillStyle = GREEN; g.font = UI('800', 80); g.fillText('✓', cx, cy - 6) }
    else { g.strokeStyle = BLUE; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(cx, cy + 34, 24 * i, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke() } g.fillStyle = BLUE; g.beginPath(); g.arc(cx, cy + 34, 7, 0, 7); g.fill() }
    g.font = UI('600', 32); g.fillStyle = INK; g.fillText(S.laptop ? "Connected to the teacher's laptop" : "Looking for the teacher's laptop…", cx, 446)
    g.font = UI('500', 26); g.fillStyle = GREY; g.fillText('Local network · no internet needed', cx, 494)
    footer('Without a laptop, fufu still runs', '')
  }
  function drawIntro() {
    g.textAlign = 'left'; g.fillStyle = BLUE; g.font = UI('800', 22); g.fillText('SHOW AND TELL', 44, 84)
    g.fillStyle = INK; fit(S.title, 936, 44, UI, '700', 24); g.fillText(clip(S.title, 936), 44, 124)
    g.font = UI('500', 27); g.fillStyle = INK; wrap(S.goal, 44, 174, 936, 35, 2)
    const cards = introCards()
    if (cards.length) {
      const cw = 260, gap = 32, total = cards.length * cw + (cards.length - 1) * gap; let x = W / 2 - total / 2
      for (const c of cards) {
        g.fillStyle = '#fff'; rr(x, 254, cw, 236, 20); g.fill(); g.strokeStyle = LINE; g.lineWidth = 2; g.stroke()
        g.textAlign = 'center'; g.font = EMO(c.word ? 104 : 130); g.fillText(c.pic, x + cw / 2, c.word ? 340 : 372)
        if (c.word) { g.fillStyle = INK; fit(c.word, cw - 24, 44, KID, '700'); g.fillText(c.word, x + cw / 2, 446) }
        x += cw + gap
      }
    } else if (S.rounds[0] && S.rounds[0].pic) drawPic(S.rounds[0].pic, 244, 500)
    else if (S.learn.length) { g.textAlign = 'center'; g.font = UI('600', 32); g.fillStyle = GREY; g.fillText(S.learn.join('  ·  '), W / 2, 372) }
    g.fillStyle = LINE; g.fillRect(36, 548, W - 72, 2)
    g.textAlign = 'center'; g.font = UI('700', 30); g.fillStyle = INK; g.fillText(`${S.dayName} · Press OK to start`, W / 2, 594)
  }
  function drawLesson() {
    const r = round(); if (!r) return
    const chip = r.kind === 'teach' ? 'SHOW AND TELL' : `${S.ri + 1} / ${S.rounds.length}`
    g.font = UI('700', 23); const cw = g.measureText(chip).width + 34
    g.fillStyle = r.kind === 'teach' ? BLUE : INK; rr(W - 40 - cw, 74, cw, 44, 22); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(chip, W - 40 - cw / 2, 97)
    g.textAlign = 'left'; g.fillStyle = INK; const aw = W - 110 - cw; fit(r.ask || '', aw, 42, UI, '700', 22); g.fillText(clip(r.ask || '', aw), 44, 97)
    const saying = S.phase === 'say' || r.kind === 'speak' || !!S.sayRes
    if (saying) drawSay(r)
    else if (r.kind === 'teach') drawTeach(r)
    else if (r.kind === 'talk') drawTalk(r)
    else if (r.kind === 'build') { if (r.pic) { drawPic(r.pic, 134, 352); drawLine(r, 462, 100, 210) } else drawLine(r, 340, 132, 420) }
    else if (r.kind === 'choose') { const tall = r.pic && (r.pic.text || r.pic.story); if (r.pic) { drawPic(r.pic, 134, tall ? 372 : 342); drawOptions(r, tall ? 384 : 354, tall ? 72 : 82) } else drawOptions(r, 150, 180) }
    g.fillStyle = LINE; g.fillRect(36, 548, W - 72, 2)
    g.textAlign = 'left'
    if (S.seats.length > 1) { g.fillStyle = S.turn < 0 ? GREY : LCOL[S.turn]; g.beginPath(); g.arc(58, 594, 13, 0, 7); g.fill(); g.fillStyle = INK; g.font = UI('700', 27); g.fillText(clip(S.turn < 0 ? 'Everyone' : nameOf(S.turn), 250), 82, 595) }
    else { g.fillStyle = GREY; g.font = UI('600', 25); g.fillText(S.dayName, 44, 595) }
    g.textAlign = 'right'; g.fillStyle = S.msg.tone === 'good' ? GREEN : S.msg.tone === 'bad' ? RED : INK
    fit(S.msg.text || '', 620, 29, UI, '600'); g.fillText(clip(S.msg.text || '', 620), W - 40, 595)
  }
  function drawSay(r) {
    const w = r.word || '', emo = typeof r.pic === 'string'
    g.textAlign = 'center'
    if (emo) { g.font = EMO(92); g.fillText(r.pic, W / 2, 196) }
    g.fillStyle = INK; fit(w, 900, emo ? 104 : 120, KID, '700', 30); g.fillText(w, W / 2, emo ? 316 : 270)
    const pw = 176, gap = 24, x0 = W / 2 - (3 * pw + 2 * gap) / 2
    ;[['right', GREEN], ['retry', ORANGE], ['wrong', RED]].forEach(([s, c], i) => {
      const on = S.sayRes === s || (s === 'right' && S.sayRes === 'said'), x = x0 + i * (pw + gap)
      g.fillStyle = on ? c : '#fff'; rr(x, 404, pw, 58, 29); g.fill(); g.lineWidth = 3; g.strokeStyle = on ? c : LINE; g.stroke()
      g.fillStyle = on ? '#fff' : GREY; g.font = UI('700', 26); g.fillText(s, x + pw / 2, 434)
    })
    g.font = UI('500', 25); g.fillStyle = GREY; g.fillText(S.sayRes === 'retry' ? 'Say it once more' : S.sayRes ? '' : 'Say it aloud. Press OK when you have said it.', W / 2, 506)
  }
  function drawTeach(r) {
    if (r.pic) drawPic(r.pic, 134, 372)
    g.textAlign = 'center'; g.fillStyle = INK; g.font = UI('500', 32)
    const lines = []; let line = ''
    for (const wd of String(r.say || '').split(/\s+/)) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > 900 && line) { lines.push(line); line = wd } else line = t }
    if (line) lines.push(line)
    lines.slice(0, 3).forEach((l, i) => g.fillText(l, W / 2, (r.pic ? 420 : 280) + i * 42))
  }
  // the slot line on the screen. Long lines (up to 20 slots) wrap at spaces into up to 3 lines that fit the height hgt
  function drawLine(r, cy, maxS, hgt) {
    const segs = []; let j = 0, buf = ''
    const text = () => { if (!buf) return; for (const p of buf.split(/( +)/)) if (p) segs.push(/^ +$/.test(p) ? { t: p, sp: true } : { t: p }); buf = '' }
    for (const ch of String(r.line)) { if (ch === '#') { text(); const i = S.slots[j]; const t = i >= 0 ? S.tray[i] : null; segs.push(t ? { t: t.label, c: t.tone } : { gap: true, next: j === S.slots.indexOf(-1) && S.phase === 'ask' }); j++ } else buf += ch }
    text()
    const segW = (x, s) => (x.gap ? s * 0.74 : g.measureText(x.t).width + (x.c ? s * 0.08 : 0))
    const lineW = (l, s) => l.reduce((a, x) => a + segW(x, s), 0)
    const wrapAt = (s, lim = 940) => {
      g.font = KID('700', s)
      const out = [[]]; let w = 0
      for (const x of segs) {
        const sw = segW(x, s), cur = out[out.length - 1]
        if (x.sp) { if (cur.length) { cur.push(x); w += sw } continue }
        if (w + sw > lim && cur.length && cur[cur.length - 1].sp) { while (cur.length && cur[cur.length - 1].sp) cur.pop(); out.push([x]); w = sw } else { cur.push(x); w += sw }
      }
      const last = out[out.length - 1]; while (last.length && last[last.length - 1].sp) last.pop()
      return out
    }
    let s = maxS, lines = wrapAt(s)
    const fits = () => lines.every((l) => lineW(l, s) <= 940) && (lines.length === 1 || (lines.length <= 3 && lines.length * s * 1.3 <= (hgt || 420)))
    while (s > 24 && !fits()) { s -= 4; lines = wrapAt(s) }
    // even lines (10 + 10, not 10 + 7 + 3): the narrowest width that still gives the same number of lines
    if (lines.length > 1) { const n = lines.length; let lo = 0, hi = 940; for (let k = 0; k < 12; k++) { const mid = (lo + hi) / 2; if (wrapAt(s, mid).length <= n) hi = mid; else lo = mid } const even = wrapAt(s, hi); if (even.length === n && even.every((l) => lineW(l, s) <= 940)) lines = even }
    const lh = s * 1.3
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'
    lines.forEach((l, li) => {
      let x = W / 2 - lineW(l, s) / 2
      const y = cy + (li - (lines.length - 1) / 2) * lh
      for (const p of l) {
        if (p.gap) { g.fillStyle = p.next ? BLUE : '#b9b2a2'; g.fillRect(x + s * 0.06, y + s * 0.06, s * 0.56, Math.max(6, s * 0.08)); x += s * 0.74; continue }
        g.font = KID('700', s); g.fillStyle = p.c || INK; g.fillText(p.t, x, y); x += segW(p, s)
      }
    })
    g.textBaseline = 'middle'
  }
  function drawOptions(r, y0, h) {
    r.opts.forEach((o, k) => {
      const x = 40 + (k % 2) * 482, y = y0 + Math.floor(k / 2) * (h + 14)
      const struck = S.struck.includes(k), good = (S.phase === 'right' || S.phase === 'shown') && k === r.ok && S.chosen === k
      g.fillStyle = struck ? '#e6e5e1' : good ? '#d3f1e4' : '#fff'; rr(x, y, 462, h, 18); g.fill()
      g.lineWidth = S.sel === k && S.phase === 'ask' ? 7 : 3; g.strokeStyle = S.sel === k && S.phase === 'ask' ? BLUE : good ? GREEN : INK; g.stroke()
      const bw = dotBadge(x + 14, y + h / 2, k, struck ? '#9a9da4' : INK)
      const tx = x + 14 + bw + 20, tw = 462 - (tx - x) - 18
      if (o && o.shape) shapeAt(o.shape, tx + tw / 2, y + h / 2, Math.min(h - 24, 150), struck ? '#c7c0b0' : TONES[k])
      else { g.fillStyle = struck ? '#a8a092' : INK; g.textAlign = 'left'; fit(String(o), tw, h > 100 ? 64 : 40, KID, '600'); g.fillText(clip(String(o), tw), tx, y + h / 2 + 2) }
      if (struck) { g.strokeStyle = RED; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 20, y + h - 14); g.lineTo(x + 442, y + 14); g.stroke() }
    })
  }
  function emojiRow(items, cy, size) {
    g.textAlign = 'center'; const gap = size * 1.08
    const w = items.length * gap; let x = W / 2 - w / 2 + gap / 2
    for (const it of items) {
      if (it.t) { g.font = KID('700', size * 0.8); g.fillStyle = INK; g.fillText(it.t, x, cy) }
      else { g.font = EMO(size * 0.86); g.fillText(it.e, x, cy + size * 0.06); if (it.x) { g.strokeStyle = RED; g.lineWidth = 7; g.beginPath(); g.moveTo(x - size * 0.4, cy - size * 0.4); g.lineTo(x + size * 0.4, cy + size * 0.4); g.moveTo(x + size * 0.4, cy - size * 0.4); g.lineTo(x - size * 0.4, cy + size * 0.4); g.stroke() } }
      x += gap
    }
  }
  function drawPic(p, y0, y1) {
    const cy = (y0 + y1) / 2, Hh = y1 - y0
    g.textAlign = 'center'; g.fillStyle = INK
    if (typeof p === 'string') { g.font = EMO(Math.min(170, Hh * 0.86)); g.fillText(p, W / 2, cy + 10); return }
    if (!p || typeof p !== 'object') return
    if (p.count) { const n = p.count, per = n > 5 ? Math.ceil(n / 2) : n, rows = n > 5 ? 2 : 1, s = Math.min(86, Hh / rows - 8); for (let r = 0; r < rows; r++) emojiRow(Array.from({ length: r ? n - per : per }, () => ({ e: p.e })), cy + (r - (rows - 1) / 2) * (s + 6), s); return }
    if (p.sum) { const [a, b] = p.sum, items = [...Array(a).fill({ e: p.e }), { t: '+' }, ...Array(b).fill({ e: p.e })], s = Math.min(90, 900 / items.length / 1.08); emojiRow(items, cy, s); return }
    if (p.take) { const [a, b] = p.take, items = Array.from({ length: a }, (_, i) => ({ e: p.e, x: i >= a - b })), s = Math.min(90, 900 / a / 1.08); emojiRow(items, cy, s); return }
    if (p.tens != null) {
      const rodH = Math.min(200, Hh - 20), cell = rodH / 10, rodW = cell * 1.1, gap = 16, onesCols = Math.ceil(p.ones / 5)
      const w = p.tens * (rodW + gap) + (p.ones ? 30 + onesCols * (cell + 8) : 0)
      let x = W / 2 - w / 2; const top = cy - rodH / 2
      for (let t = 0; t < p.tens; t++) { for (let c = 0; c < 10; c++) { g.fillStyle = '#3f8cff'; g.fillRect(x, top + c * cell, rodW, cell - 3) } x += rodW + gap }
      x += 30
      for (let o = 0; o < p.ones; o++) { g.fillStyle = '#ffc531'; g.fillRect(x + Math.floor(o / 5) * (cell + 8), top + rodH - (o % 5 + 1) * (cell + 4), cell, cell) }
      return
    }
    if (p.clock) {
      const [h, m] = p.clock, R = Hh / 2 - 6
      g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, cy, R, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke()
      g.fillStyle = INK; g.font = UI('600', R * 0.22)
      for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillText(String(i), W / 2 + Math.sin(a) * R * 0.78, cy - Math.cos(a) * R * 0.78) }
      const hand = (a, len, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2, cy); g.lineTo(W / 2 + Math.sin(a) * len, cy - Math.cos(a) * len); g.stroke() }
      hand((((h % 12) + m / 60) / 12) * Math.PI * 2, R * 0.48, 12, INK)
      hand((m / 60) * Math.PI * 2, R * 0.72, 7, '#ff6f59')
      g.fillStyle = INK; g.beginPath(); g.arc(W / 2, cy, 9, 0, 7); g.fill(); return
    }
    if (p.pie) {
      const [k, d] = p.pie, R = Hh / 2 - 8
      for (let i = 0; i < d; i++) { g.fillStyle = i < k ? '#ff6f59' : '#fff'; g.beginPath(); g.moveTo(W / 2, cy); g.arc(W / 2, cy, R, -Math.PI / 2 + (i / d) * Math.PI * 2, -Math.PI / 2 + ((i + 1) / d) * Math.PI * 2); g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke() }
      return
    }
    if (p.share) {
      const [n, k] = p.share, per = Math.min(n, 12), s = 26
      for (let i = 0; i < n; i++) { const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), c = i - r * per; g.fillStyle = TONES[i % 5]; g.beginPath(); g.arc(W / 2 + (c - (inRow - 1) / 2) * (s * 2 + 10), y0 + 30 + r * (s * 2 + 8), s, 0, 7); g.fill() }
      const bw = 150, gap = 30, w = k * bw + (k - 1) * gap
      for (let i = 0; i < k; i++) { const x = W / 2 - w / 2 + i * (bw + gap); g.fillStyle = '#ffe1a8'; g.beginPath(); g.ellipse(x + bw / 2, y1 - 40, bw / 2, 30, 0, 0, Math.PI); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = INK; g.font = UI('600', 22); g.fillText(`child ${i + 1}`, x + bw / 2, y1 - 56) }
      return
    }
    if (p.rect) {
      const [w, h] = p.rect, u = Math.min(560 / w, (Hh - 70) / h), rw = w * u, rh = h * u, x = W / 2 - rw / 2, y = cy - rh / 2 + 14
      g.fillStyle = '#dbe8ff'; g.fillRect(x, y, rw, rh); g.lineWidth = 7; g.strokeStyle = '#3f8cff'; g.strokeRect(x, y, rw, rh)
      g.fillStyle = INK; g.font = UI('600', 30); g.fillText(`${w} cm`, W / 2, y - 22); g.textAlign = 'left'; g.fillText(`${h} cm`, x + rw + 16, cy + 14); return
    }
    if (p.boxv) {
      const [l, w, h] = p.boxv, u = Math.min(46, (Hh - 10) / (h + (l + w) * 0.5)), cx = W / 2, base = cy + ((l + w) * 0.5 * u - h * u) / 2
      const cube = (X, Y, Z) => {
        const px = cx + (X - Y) * u * 0.87, py = base + (X + Y) * u * 0.5 - Z * u - ((l + w) * 0.5 * u) / 2
        const top = [[px, py - u], [px + u * 0.87, py - u * 0.5], [px, py], [px - u * 0.87, py - u * 0.5]]
        const left = [[px - u * 0.87, py - u * 0.5], [px, py], [px, py + u], [px - u * 0.87, py + u * 0.5]]
        const right = [[px, py], [px + u * 0.87, py - u * 0.5], [px + u * 0.87, py + u * 0.5], [px, py + u]]
        for (const [pts, c] of [[top, '#ffd666'], [left, '#ffb020'], [right, '#e8960c']]) { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#7a4a00'; g.lineWidth = 1.5; g.stroke() }
      }
      for (let Z = 0; Z < h; Z++) for (let X = 0; X < l; X++) for (let Y = 0; Y < w; Y++) cube(X, Y, Z)
      return
    }
    if (p.place) {
      const names = ['thousands', 'hundreds', 'tens', 'ones'], cw = 230
      p.place.forEach((n, i) => {
        const x0 = W / 2 - 2 * cw + i * cw + 10
        g.fillStyle = INK; g.font = UI('600', 24); g.textAlign = 'center'; g.fillText(names[i], x0 + cw / 2 - 10, y1 - 14)
        for (let k = 0; k < n; k++) {
          const c = k % 3, r = Math.floor(k / 3), x = x0 + 30 + c * 58, y = y0 + 16 + r * 58
          g.fillStyle = ['#9b7bff', '#3f8cff', '#21c79a', '#ffc531'][i]
          if (i === 0) { g.fillRect(x, y, 46, 46); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, 46, 12) } else if (i === 1) { g.fillRect(x + 2, y + 2, 42, 42); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(x + 2 + q * 10.5, y + 2); g.lineTo(x + 2 + q * 10.5, y + 44); g.moveTo(x + 2, y + 2 + q * 10.5); g.lineTo(x + 44, y + 2 + q * 10.5); g.stroke() } } else if (i === 2) g.fillRect(x + 16, y, 14, 46); else { g.beginPath(); g.arc(x + 23, y + 23, 12, 0, 7); g.fill() }
        }
      })
      return
    }
    if (p.big) { g.fillStyle = INK; fit(String(p.big), 920, 92, KID, '700'); g.fillText(clip(String(p.big), 920), W / 2, cy + 4); return }
    if (p.listen) {
      g.fillStyle = BLUE; g.fillRect(420, cy - 30, 40, 60); g.beginPath(); g.moveTo(460, cy - 30); g.lineTo(520, cy - 70); g.lineTo(520, cy + 70); g.lineTo(460, cy + 30); g.closePath(); g.fill()
      g.strokeStyle = BLUE; g.lineWidth = 10; g.lineCap = 'round'; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(520, cy, 26 * i, -0.7, 0.7); g.stroke() }
      g.fillStyle = INK; g.font = UI('600', 32); g.textAlign = 'left'; g.fillText('Listen…', 650, cy); return
    }
    if (p.text) { g.textAlign = 'left'; g.fillStyle = INK; g.font = UI('500', 32); const y = wrap(p.text, 60, y0 + 30, 900, 42, 3); g.font = UI('700', 32); wrap(p.q || '', 60, y + 52, 900, 42, 2); return }
    if (p.story) { g.textAlign = 'left'; g.fillStyle = INK; g.font = UI('500', 31); let y = y0 + 32; for (const s of p.story) { y = wrap(s, 60, y, 900, 40, 2) + 58 } return }
  }
  function drawTalk(r) {
    g.textAlign = 'left'; g.fillStyle = INK
    fit(r.topic, 620, 54, UI, '700'); g.fillText(clip(r.topic, 620), 60, 176)
    g.font = UI('500', 30)
    r.help.forEach((h, i) => { g.fillStyle = TONES[i]; g.beginPath(); g.arc(74, 258 + i * 64, 11, 0, 7); g.fill(); g.fillStyle = INK; g.fillText(clip(['First: ', 'Then: ', 'Finally: '][i] + h, 600), 98, 260 + i * 64) })
    const R = 96, cx = 850, cy = 320, left = S.talkLeft
    g.lineWidth = 18; g.strokeStyle = '#dedcd5'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke()
    g.strokeStyle = GREEN; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + (left / r.secs) * Math.PI * 2); g.stroke()
    g.fillStyle = INK; g.textAlign = 'center'; g.font = UI('800', 60); g.fillText(String(left), cx, cy)
    g.font = UI('500', 22); g.fillText(S.talking ? 'seconds' : 'press OK', cx, cy + 50)
  }
  function drawDone() {
    const n = S.rounds.filter((r) => r.kind !== 'teach').length, ok = S.results.filter((x) => x === 'right' || x === 'said').length
    const ratio = n ? ok / n : 1, stars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1
    g.textAlign = 'center'; g.fillStyle = INK; g.font = UI('800', 62); g.fillText(S.test ? 'Test complete' : 'Lesson complete', W / 2, 140)
    g.font = UI('500', 30); g.fillStyle = GREY; g.fillText('All questions completed.', W / 2, 198)
    for (let i = 0; i < 3; i++) star(W / 2 + (i - 1) * 124, 296, 104, i < stars ? '#ffc531' : '#dedcd5')
    g.font = UI('600', 30); g.fillStyle = INK; g.fillText(`${ok} of ${n} right on the first try`, W / 2, 400)
    if (S.seats.length > 1) {
      const sw = 170, x0 = W / 2 - (S.seats.length * sw) / 2
      S.seats.forEach((k, i) => { const x = x0 + i * sw + sw / 2; g.fillStyle = LCOL[k]; g.beginPath(); g.arc(x - 40, 466, 12, 0, 7); g.fill(); g.fillStyle = INK; g.font = UI('700', 28); g.textAlign = 'left'; g.fillText(`${S.stars[k]} ★`, x - 20, 467); g.textAlign = 'center' })
    } else if (savedNote()) { g.font = UI('500', 25); g.fillStyle = GREY; g.fillText(savedNote(), W / 2, 466) }
    g.fillStyle = LINE; g.fillRect(36, 548, W - 72, 2)
    g.font = UI('700', 30); g.fillStyle = INK; g.fillText('Press OK or BACK for lessons', W / 2, 594)
  }

  // ---------- the teacher's laptop screen ----------
  function drawLaptop() {
    const x = lg, w = 640, h = 400
    x.save(); x.textBaseline = 'middle'
    if (S.mode === 'off' || !S.laptop) {
      x.fillStyle = '#1f232b'; x.fillRect(0, 0, w, h)
      x.textAlign = 'center'; x.font = UI('800', 46); x.fillStyle = '#e9ebef'; x.fillText('fufu Teacher', w / 2, 170)
      x.font = UI('500', 22); x.fillStyle = '#9aa0ab'; x.fillText(S.mode === 'off' ? 'Waiting for fufu' : 'fufu is not connected', w / 2, 222)
    } else {
      x.fillStyle = '#f6f7f9'; x.fillRect(0, 0, w, h)
      x.fillStyle = '#1f232b'; x.fillRect(0, 0, w, 50); x.textAlign = 'left'; x.font = UI('800', 24); x.fillStyle = '#fff'; x.fillText('Teacher view', 20, 26)
      x.textAlign = 'right'; x.font = UI('600', 17); x.fillStyle = '#9fb7f5'; x.fillText('Group 1 · local network', w - 20, 26)
      x.textAlign = 'left'; x.font = UI('700', 16); x.fillStyle = '#6b7280'
      const cols = [20, 230, 320, 400, 480]; ['Learner', 'Stars', 'Right', '2nd try', 'Later'].forEach((t, i) => x.fillText(t, cols[i], 76))
      S.seats.forEach((k, i) => {
        const y = 116 + i * 58, st = S.stats[k], help = st.streak >= 2 || st.later >= 3
        x.fillStyle = i % 2 ? '#eef0f3' : '#fff'; x.fillRect(10, y - 26, w - 20, 52)
        x.fillStyle = LCOL[k]; x.beginPath(); x.arc(cols[0] + 10, y, 9, 0, 7); x.fill()
        x.fillStyle = '#1f232b'; x.font = UI('700', 20); x.fillText(clip(nameOf(k), 160, x), cols[0] + 28, y)
        x.font = UI('600', 20); x.fillText(`${S.stars[k]} ★`, cols[1], y); x.fillText(String(st.right), cols[2], y); x.fillText(String(st.almost), cols[3], y); x.fillText(String(st.later), cols[4], y)
        x.textAlign = 'right'; x.font = UI('800', 17); x.fillStyle = help ? ORANGE : GREEN; x.fillText(help ? 'Needs help' : 'On track', w - 22, y); x.textAlign = 'left'
      })
      x.font = UI('500', 16); x.fillStyle = '#6b7280'; x.fillText(S.mode === 'lesson' || S.mode === 'intro' || S.mode === 'done' ? clip(`Now: ${S.title} · ${S.dayName}`, 600, x) : 'Now: choosing a lesson', 20, h - 22)
    }
    x.restore(); ltex.needsUpdate = true
  }

  // ---------- the scene follows the state ----------
  function syncScene() {
    const r = round()
    buildChain(r && r.kind === 'build' ? S.slots.length : 0)
    syncCubes()
    mods.forEach((_, k) => {
      let st = ''
      if (r && r.kind === 'build') {
        if (S.phase === 'ask') st = k === S.slots.indexOf(-1) ? 'next' : ''
        else if (S.phase === 'wrong') { const i = S.slots[k]; st = i >= 0 && norm(S.tray[i].label) === norm(r.answer[k]) ? 'ok' : 'bad' }
        else if (S.phase === 'right' || S.phase === 'say' || (S.phase === 'shown' && S.sayRes)) st = 'ok'
        else if (S.phase === 'shown') st = 'next'
      }
      setLed(k, st)
    })
    const glowOpt = (k) => {
      if (S.mode === 'menu') return S.moff + k < S.mitems.length ? 0x8fb0ff : 0
      if (S.mode === 'ears') return S.seats.includes(k) && !S.ears[k] ? 0x8fb0ff : 0
      if (r && r.kind === 'choose' && S.phase === 'ask' && k < r.opts.length && !S.struck.includes(k)) return 0xffc531
      return 0
    }
    for (let k = 0; k < 4; k++) { const m = KEYS['opt' + k].children[0].material, c = glowOpt(k); m.emissive.setHex(c); m.emissiveIntensity = c ? 0.32 : 0 }
    const okGlow = S.mode === 'intro' || S.mode === 'done' || (r && (S.phase === 'say' || S.phase === 'teach' || (r.kind === 'talk' && S.phase === 'ask')))
    const om = KEYS.ok.children[0].material; om.emissive.setHex(okGlow ? 0x8fb0ff : 0); om.emissiveIntensity = okGlow ? 0.35 : 0
    drawLaptop()
  }
  function render() { drawScreen(); syncScene(); renderPanel() }

  // ---------- the panel ----------
  const TAGS = [
    { id: 'fufu', label: 'This is fufu', title: 'This is <span>fufu</span>', lead: 'A learning console from Outside Frog Pvt Ltd for foundational literacy and numeracy, and language learning.', facts: ['The device, the classroom and the lesson: try all three on this desk.', 'Children use a keypad and cubes, not a touch screen.', 'This lab has English and maths for Grades 1 to 5.'] },
    { id: 'screen', label: 'Screen', title: 'The <span>screen</span>', big: ['12 h+', 'battery, and it can be expanded'], facts: ['A 7-inch screen, built for e-ink. LED for now.', 'E-ink means no blue light.', 'A regular pencil is the screen stand.', 'Non-touch by design. So how do learners navigate?'] },
    { id: 'navigation', label: 'Navigation', title: 'The <span>navigation</span> block', big: ['4', 'answer buttons, with dots'], facts: ['Left, right, up and down to move. OK to choose, BACK to go back.', 'The answer buttons below have dots, not letters: 1, 2, 3 or 4 dots.', 'The screen shows the same dots next to each answer.'] },
    { id: 'earphones', label: 'Earphones', title: 'Learn <span>together</span>', big: ['4', 'learners on one fufu'], facts: ['Four learners per device, each on earphones.', 'Many groups, one room.', 'No one disturbs the others.', 'In this lab, four friends can also join from their own devices with a code.'], go: 'together' },
    { id: 'slots', label: 'Slots + cubes', title: 'Slots and <span>cubes</span>', big: ['18', 'letters on one cube, or 12 words'], facts: ['Slots link to each other and to the navigation block.', 'Spell words and build sentences.', 'Jugaad: one face carries 3 languages, or 2 languages for words.'] },
    { id: 'lesson', label: 'Lesson', title: 'A <span>lesson</span>', facts: ["Navigating to a day's teaching: subject, course, chapter, lesson, day.", 'First pictures and sound: Show and tell.', 'Then questions with the four dot buttons.', 'Wrong gives a hint. Right goes next.'], go: 'skipsetup' },
    { id: 'classroom', label: 'Classroom', title: 'One laptop. <span>Whole class.</span>', big: ['0', 'internet needed'], facts: ['The laptop is the hub for every fufu.', 'Local network, no internet needed.', 'It saves learner and group progress, and sends reports when online.', 'No laptop? fufu still runs.'] },
    { id: 'ai', label: 'AI', badge: 'In development', title: 'AI checks <span>speaking</span>', facts: ['Runs on the laptop, offline.', 'Speaking practice inside the lesson.', 'fufu shows right, retry or wrong.', 'Wrong only after one retry.', 'Coming in a future update.'], go: 'speech' },
    { id: 'teacher', label: 'Teacher', badge: 'In development', title: 'Teacher <span>view</span>', facts: ['On the laptop.', 'Each group, each child.', 'Shows who needs help.', 'Any teacher or facilitator can run it. No subject expert needed.'], go: 'teacher' },
  ]
  let pin = '', shownTag = '', lastFlow = ''
  // the tags as pins on the desk, like a map
  const PIN_AT = {
    fufu: con.localToWorld(new THREE.Vector3(-2.25, CT / 2, OFM.fufu.consoleTop)),
    lesson: con.localToWorld(new THREE.Vector3(0, CT / 2, OFM.fufu.consoleTop)),
    screen: con.localToWorld(new THREE.Vector3(2.25, CT / 2, OFM.fufu.consoleTop)),
    ai: con.localToWorld(new THREE.Vector3(-2.45, 0, 0.75)),
    navigation: new THREE.Vector3(-3.5, 0.5, 0.25),
    earphones: new THREE.Vector3(-6.0, 0.38, 0.15),
    slots: new THREE.Vector3(0, 0.75, 1.2),
    classroom: VIEWS_TEACHER.corner,
    teacher: VIEWS_TEACHER.pin,
  }
  const pinEls = TAGS.map((t) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = 'pin' + (t.badge ? ' dev' : ''); b.dataset.tag = t.id; b.textContent = t.label; $('pins').appendChild(b); return b })
  $('pins').addEventListener('click', (e) => { const b = e.target.closest('.pin'); if (b) pinTag(b.dataset.tag) })
  const pv = new THREE.Vector3()
  function placePins() {
    const w = stage.clientWidth, h = stage.clientHeight
    PIN_AT.slots.set(CH_X0 + (Math.min(chainN, perRow) - 1) * pitch + 0.25, 0.75, CH_Z - 0.25)
    for (const el of pinEls) {
      pv.copy(PIN_AT[el.dataset.tag]).project(camera)
      const x = ((pv.x + 1) / 2) * w, y = ((1 - pv.y) / 2) * h, vis = pv.z < 1 && x > 24 && x < w - 24 && y > 46 && y < h - 8
      if (el.hidden === vis) el.hidden = !vis
      if (vis) el.style.transform = `translate(${x.toFixed(1)}px,${(y - 12).toFixed(1)}px) translate(-50%,-100%)`
      const on = el.dataset.tag === shownTag; if (el.classList.contains('on') !== on) el.classList.toggle('on', on)
    }
  }
  function flowTag() {
    const r = round()
    if (S.mode === 'off') return 'fufu'
    if (S.mode === 'boot') return 'screen'
    if (S.mode === 'ears') return 'earphones'
    if (S.mode === 'connect') return 'classroom'
    if (S.mode === 'menu') return S.menu === 'lang' || S.menu === 'learners' ? 'navigation' : S.menu === 'laptop' ? 'classroom' : 'lesson'
    if (S.mode === 'intro') return 'lesson'
    if (S.mode === 'done') return S.laptop ? 'teacher' : 'lesson'
    if (r) { if (S.phase === 'say' || r.kind === 'speak') return 'ai'; if (r.kind === 'build') return 'slots'; if (r.kind === 'choose') return 'navigation' }
    return 'lesson'
  }
  function pinTag(id, noCam) {
    if (pin === id && !noCam) { pin = ''; renderTags(); return }
    pin = id
    if (!noCam) { userMoved = false; camTo(id === 'fufu' ? defaultView() : id) }
    renderTags()
  }
  function renderTags() {
    const flow = flowTag()
    if (flow !== lastFlow) { if (lastFlow) pin = ''; lastFlow = flow }
    const active = pin || flow
    for (const b of $('tags').children) { b.setAttribute('aria-pressed', String(b.dataset.tag === pin)); b.classList.toggle('flow', b.dataset.tag === flow) }
    if (active !== shownTag) { shownTag = active; renderTagCard(active) }
  }
  function renderTagCard(id) {
    const t = TAGS.find((x) => x.id === id) || TAGS[0]
    let h = ''
    if (t.badge) h += `<span class="badge">${esc(t.badge)}</span>`
    h += `<h2>${t.title}</h2>`
    if (t.lead) h += `<p style="margin:0 0 6px">${esc(t.lead)}</p>`
    if (t.big) h += `<div class="big"><b>${esc(t.big[0])}</b><span>${esc(t.big[1])}</span></div>`
    h += `<ul>${t.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`
    if (t.id === 'fufu') h += `<div class="row go">${S.mode === 'off' ? '<button class="b pri" data-k="power">Turn on fufu</button>' : ''}<button class="b" data-act="buy">Get the real fufu</button></div>`
    if (t.go === 'together') h += '<div class="row go"><button class="b pri" data-act="together">Study together</button></div>'
    if (t.go === 'skipsetup' && (S.mode === 'off' || S.mode === 'boot' || S.mode === 'ears' || S.mode === 'connect' || (S.mode === 'menu' && ['lang', 'learners', 'laptop'].includes(S.menu)))) h += '<div class="row go"><button class="b" data-k="skipsetup">Skip the set-up</button></div>'
    if (t.go === 'speech') h += SR ? `<label class="sw"><input type="checkbox" id="c-speech" ${Ls.speech ? 'checked' : ''}> Try it: let this browser listen when fufu asks a learner to speak</label><p class="small" style="margin:6px 0 0">Off until you switch it on. The browser's own speech service turns the voice into words; in Chrome that audio goes to Google. On fufu the check will run offline on the teacher's laptop.</p>` : '<p class="small" style="margin:8px 0 0">This browser cannot listen. In the lab, say the word and press OK. Chrome, Edge and Safari can try the speaking check.</p>'
    if (t.go === 'teacher') h += '<div class="row go"><button class="b" data-act="teacher">See the teacher view</button></div>'
    $('tagcard').innerHTML = h
  }
  const STEPS = ['Turn on', 'Language', 'How many', 'Earphones', 'Laptop', 'Subject', 'Course', 'Chapter', 'Lesson', 'Day', 'Learn']
  function stepIndex() {
    if (S.mode === 'off' || S.mode === 'boot') return 0
    if (S.mode === 'ears') return 3
    if (S.mode === 'connect') return 4
    if (S.mode === 'menu') return { lang: 1, learners: 2, laptop: 4, subject: 5, path: 6, level: 7, library: 8, tales: 8, lesson: 8, day: 9 }[S.menu] ?? 1
    return 10
  }
  function guide() {
    const r = round()
    switch (S.mode) {
      case 'off': return ['Turn on fufu', 'Press the red power button on the keypad, or P on your keyboard. Then use fufu as children do: the arrows, OK, BACK and the four dot buttons.']
      case 'boot': return ['fufu is starting', 'It checks the cube slots, the earphones and the lessons.']
      case 'ears': return ['Earphones check', S.group ? 'Each of you presses any button when you hear the bell on your own device.' : 'Each learner presses the dot button with their number when they hear the bell. OK checks the next learner.']
      case 'connect': return ['Connecting to the laptop', "In class the teacher's laptop is the hub for every fufu, on a local network. No internet needed."]
      case 'intro': return ['Show and tell', 'fufu shows the pictures and says the words first. Press OK to start the questions.']
      case 'done': return [S.test ? 'Test complete' : 'Lesson complete', 'Press OK to choose the next day, or BACK for the lessons.']
      case 'menu': return ({
        lang: ['Pick your language', 'Move with ▲ ▼ and press OK, or press the dot button next to a row: 1, 2, 3 or 4 dots.'],
        learners: ['How many today?', S.group ? 'Everyone who joined with the code is a learner in this group.' : 'Up to four learners share one fufu, each on their own earphones.'],
        laptop: ['Connect to the laptop?', "Yes connects to the teacher's laptop (acted out here). Without a laptop fufu still runs."],
        subject: ['What will you learn today?', COURSE ? "Your teacher's course is first. The lab's English and Maths follow." : 'English: letters, sounds, words and reading. Maths: numbers, sums, shapes and more.'],
        path: ['Course, test, library or tales', 'Course goes chapter by chapter, day by day. Test checks a chapter. Library opens any lesson. Talks and Tales are stories and speaking.'],
        level: ['Which chapter?', S.src === 'lab' ? 'One chapter for each level, Grade 1 to Grade 5. ✓ marks a finished chapter.' : "The chapters of your teacher's course."],
        lesson: ['Which lesson?', 'Each lesson has days of a few questions. The last row is a test for the whole chapter.'],
        library: ['Library', 'Every lesson from every chapter. ▲ ▼ to scroll.'],
        tales: ['Talks and Tales', 'Stories to read and talks to give.'],
        day: ['Which day?', '“carry on” marks the first day not finished yet.'],
      })[S.menu] || ['fufu', '']
      case 'lesson':
        if (!r) return ['Lesson', '']
        if (S.phase === 'say' || r.kind === 'speak') return ['Say it aloud', DEMO ? 'Say the word aloud, then press OK.' : Ls.speech && SR ? 'Press Speak now and say the word. fufu shows right, retry or wrong.' : 'Say the word aloud, then press OK. To let this browser check it, switch on the speaking check in the AI card.']
        if (r.kind === 'teach') return ['Show and tell', 'Listen and look. Press OK to go on.']
        if (r.kind === 'talk') return ['One-minute talk', 'Press OK to start the minute and again when you finish. Use first, then and finally.']
        if (r.kind === 'build') return ['Build it with cubes', 'Tap a cube to drop it into the next slot, or move with ◀ ▶ and press OK. Tap a placed cube to take it back.']
        return ['Press a dot button', 'Press the button with the same dots as the answer. ▲ ▼ and OK work too.']
    }
    return ['fufu', '']
  }
  function renderNow() {
    const si = stepIndex(), [h, p] = guide()
    let x = DEMO ? `<small>Short demo</small><h3>${esc(h)}</h3><p>${esc(p)}</p>` : `<small>Step ${si + 1} of ${STEPS.length} · ${esc(STEPS[si])}</small><h3>${esc(h)}</h3><p>${esc(p)}</p>`
    if (G.role === 'guest') x += `<p class="small" style="margin-top:6px">${G.connected ? `You are ${esc(nameOf(G.me))}. ${esc(nameOf(0))} leads the set-up; you answer on your turn.` : esc(G.status || 'Reconnecting…')}</p>`
    else if (G.role === 'host') x += `<p class="small" style="margin-top:6px">You lead this group as ${esc(nameOf(0))}. Code: <b>${esc(G.code || '')}</b></p>`
    if (!DEMO) x += `<ol class="steps">${STEPS.map((s, i) => `<li class="${i < si ? 'ok' : i === si ? 'on' : ''}">${esc(s)}</li>`).join('')}</ol>`
    $('now').innerHTML = x
  }
  function renderDots() {
    const labels = ['', '', '', ''], glow = [false, false, false, false], r = round()
    if (S.mode === 'menu') for (let k = 0; k < 4; k++) { const it = S.mitems[S.moff + k]; if (it) { labels[k] = it.short || it.label; glow[k] = !it.soon } }
    if (S.mode === 'ears') S.seats.forEach((k) => { labels[k] = nameOf(k); glow[k] = !S.ears[k] })
    if (r && r.kind === 'choose') r.opts.forEach((o, k) => { labels[k] = optText(o); glow[k] = S.phase === 'ask' && !S.struck.includes(k) })
    ;[...$('dots').children].forEach((b, k) => { b.lastElementChild.textContent = labels[k]; b.classList.toggle('glow', glow[k]); b.setAttribute('aria-label', `Button ${k + 1}${labels[k] ? ': ' + labels[k] : ''}`) })
  }
  let lastCtx = ''
  function renderCtx() {
    const r = round(), box = $('ctx'), mine = G.role === 'solo' || S.turn < 0 || S.turn === myIdx()
    let h = ''
    if (G.role !== 'solo' && S.mode === 'lesson' && S.seats.length > 1) h += `<p class="small" style="margin:10px 0 0;font-weight:700">${mine ? (S.turn < 0 ? 'Everyone answers this one.' : 'Your turn!') : `${esc(nameOf(S.turn))}'s turn. Watch and help.`}</p>`
    if (S.mode === 'off') h += '<div class="row"><button class="b pri" data-k="power">Turn on fufu</button><button class="b" data-k="skipsetup">Skip the set-up</button></div>'
    else if (S.mode === 'menu' && ['lang', 'learners', 'laptop'].includes(S.menu)) h += '<div class="row"><button class="b" data-k="skipsetup">Skip the set-up</button></div>'
    else if (S.mode === 'ears') h += '<div class="row"><button class="b" data-k="listen">Ring the bell again</button></div>'
    else if (S.mode === 'intro') h += '<div class="row"><button class="b pri" data-k="ok">Start the questions</button></div>'
    else if (S.mode === 'done') h += `<div class="row"><button class="b pri" data-k="ok">${S.test ? 'Done' : 'Next day'}</button><button class="b" data-k="back">Lessons</button></div><p class="small" style="margin:10px 0 0">Liked it? With the real fufu, learners hold the cubes in their hands, up to 4 learners per session. <a href="#buy" data-act="buy">Request a demo</a></p>`
    else if (r) {
      if (S.phase === 'say' || (r.kind === 'speak' && S.phase !== 'right' && S.phase !== 'shown')) {
        if (S.phase === 'say') h += DEMO ? `<div class="row"><button class="b pri" data-k="ok">I said it</button></div><p class="small" style="margin:8px 0 0">Say “${esc(r.word)}” aloud, then press OK.</p>` : Ls.speech && SR ? `<div class="row"><button class="b pri" data-k="speak">${micOn ? 'Listening… tap to stop' : 'Speak now'}</button><button class="b" data-k="ok">I said it</button></div>` : `<div class="row"><button class="b pri" data-k="ok">I said it</button><button class="b" data-act="ai">Let the browser check</button></div><p class="small" style="margin:8px 0 0">Say “${esc(r.word)}” aloud${S.seats.length > 1 ? ' to your group' : ''}, then press OK.</p>`
      } else if (r.kind === 'teach') h += '<div class="row"><button class="b pri" data-k="ok">Go on</button></div>'
      else if (r.kind === 'talk') h += S.phase === 'ask' ? `<div class="row"><button class="b pri" data-k="ok">${S.talking ? 'I finished' : 'Start the minute'}</button></div>` : ''
      else if (r.kind === 'build') {
        const free = S.tray.filter((t) => !S.slots.includes(t.idx)), ask = S.phase === 'ask'
        h += `<p class="small" style="margin:10px 0 0">${narrow() ? 'Tap a cube:' : 'Tap a cube on the desk, or here:'}</p><div class="cubes">${free.map((t) => `<button data-k="cube-${t.idx}" style="background:${t.tone}" aria-label="Cube ${esc(t.label)}" class="${S.sel === t.idx ? 'sel' : ''}" ${ask ? '' : 'disabled'}>${esc(t.label)}</button>`).join('')}</div>`
        h += `<div class="row">${ask && S.slots.some((x) => x >= 0) ? '<button class="b" data-k="takeback">Take back</button>' : ''}<button class="b" data-k="hint" ${ask ? '' : 'disabled'}>Hint</button><button class="b" data-k="skip">Skip question</button></div>`
      } else if (r.kind === 'choose') h += `<div class="row"><button class="b" data-k="hint" ${S.phase === 'ask' ? '' : 'disabled'}>Hint</button><button class="b" data-k="skip">Skip question</button></div>`
    }
    if (h === lastCtx) return
    const a = document.activeElement, had = a && box.contains(a) ? a.dataset.k || a.dataset.act || '' : null
    box.innerHTML = h; lastCtx = h
    if (had != null) { const el = (had && box.querySelector(`[data-k="${had}"],[data-act="${had}"]`)) || box.querySelector('button:not([disabled])'); if (el) el.focus({ preventScroll: true }) }
  }
  function renderTeacher() {
    const rows = S.seats.map((k) => { const st = S.stats[k], help = st.streak >= 2 || st.later >= 3; return `<tr><td><i style="background:${LCOL[k]}"></i>${esc(nameOf(k))}</td><td>${S.stars[k]} ★</td><td>${st.right}</td><td>${st.almost}</td><td>${st.later}</td><td class="${help ? 'help' : 'fine'}">${help ? 'Needs help' : 'On track'}</td></tr>` }).join('')
    $('teacher').innerHTML = `<h3 style="margin:0 0 2px;font:800 17px Inter">Teacher view <span class="badge" style="margin:0 0 0 6px">In development</span></h3><p class="small" style="margin:0 0 8px">${S.laptop ? "On the teacher's laptop: each group, each child. Acted out in this lab." : "Not connected. In class this fills in when fufu connects to the teacher's laptop."}</p><div class="tvw"><table class="tv"><thead><tr><th>Learner</th><th>Stars</th><th>Right</th><th>2nd try</th><th>Later</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div>`
  }
  let shownLog = -1
  function renderLog() { if (shownLog === S.logN) return; shownLog = S.logN; $('log').innerHTML = S.logs.map((l) => `<li class="${l.c === 'good' || l.c === 'bad' ? l.c : ''}">${esc(l.t)}</li>`).join('') }
  function renderTurn() {
    const tn = $('turn')
    if ((S.mode === 'lesson' || S.mode === 'intro') && S.seats.length > 1) {
      const mine = G.role !== 'solo' && (S.turn < 0 || S.turn === myIdx()), t = S.mode === 'intro' ? 'Show and tell' : S.turn < 0 ? 'Everyone answers' : mine ? 'Your turn!' : `${nameOf(S.turn)}'s turn`
      tn.hidden = false; tn.className = 'ov' + (mine && S.mode === 'lesson' ? ' me' : ''); tn.innerHTML = `<i style="background:${S.turn < 0 || S.mode === 'intro' ? '#8a8f99' : LCOL[S.turn]}"></i>${esc(t)}`
    } else if (G.role !== 'solo') { tn.hidden = false; tn.className = 'ov'; tn.innerHTML = `<i style="background:${LCOL[myIdx()]}"></i>You are ${esc(nameOf(myIdx()))}` }
    else tn.hidden = true
  }
  function renderPanel() {
    renderTags(); renderNow(); renderDots(); renderCtx(); renderTeacher(); renderLog(); renderTurn()
    const s = $('snd'), sl = Ls.sound ? 'Sound on' : 'Sound off'; s.setAttribute('aria-pressed', String(Ls.sound)); s.setAttribute('aria-label', sl); s.innerHTML = `<span class="ic" aria-hidden="true">${Ls.sound ? '🔊' : '🔇'}</span><span class="lbl">${sl}</span>`
  }
  let nudged = false
  function buyNudge() { if (nudged) return; nudged = true; const b = $('buy'); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash') }
  function showBuy() { const b = $('buy'); b.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash') }
  function openTogether() { const d = $('together'); d.open = true; d.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }) }

  // ---------- events ----------
  $('tags').innerHTML = TAGS.map((t) => `<button data-tag="${t.id}" aria-pressed="false">${esc(t.label)}</button>`).join('')
  $('tags').addEventListener('click', (e) => { const b = e.target.closest('button[data-tag]'); if (b) pinTag(b.dataset.tag) })
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k],[data-act]'); if (!b || b.disabled || !$('panel').contains(b)) return
    if (b.dataset.k) { e.preventDefault(); press(b.dataset.k); return }
    const a = b.dataset.act; e.preventDefault()
    if (a === 'buy') showBuy(); else if (a === 'together') openTogether(); else if (a === 'teacher') { $('teacher').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); pinTag('teacher', false) } else if (a === 'ai') pinTag('ai')
  })
  document.addEventListener('change', (e) => { if (e.target.id === 'c-speech') { Ls.speech = e.target.checked; persist(); lastCtx = ''; renderPanel(); toast(Ls.speech ? 'Speaking check on: press Speak now when fufu asks you to say a word.' : 'Speaking check off.') } })
  $('snd').addEventListener('click', () => { Ls.sound = !Ls.sound; if (!Ls.sound) try { speechSynthesis.cancel() } catch (e) { } persist(); renderPanel() })
  $('b-buy').addEventListener('click', showBuy)
  $('b-together').addEventListener('click', openTogether)
  $('view').addEventListener('click', resetView)
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat && /^[1-4pP]$/.test(e.key)) return
    const t = e.target
    if (t.closest && t.closest('input,select,textarea,[contenteditable=""],[contenteditable="true"]')) return
    const onBtn = t.closest && t.closest('button,a,summary')
    let k = null
    if (/^[1-4]$/.test(e.key)) k = 'opt' + (+e.key - 1)
    else if (e.key === 'ArrowUp') k = 'up'; else if (e.key === 'ArrowDown') k = 'down'; else if (e.key === 'ArrowLeft') k = 'left'; else if (e.key === 'ArrowRight') k = 'right'
    else if (e.key === 'Enter' && !onBtn) k = 'ok'
    else if (e.key === 'Escape' || (e.key === 'Backspace' && !onBtn)) k = 'back'
    else if (e.key === 'p' || e.key === 'P') k = 'power'
    else if (e.key === 'r' || e.key === 'R') k = 'listen'
    else if (e.key === 'h' || e.key === 'H') k = 'hint'
    else if (e.key === 'm' || e.key === 'M') k = 'speak'
    if (!k) return
    e.preventDefault(); press(k)
  })

  // picking in 3D
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2()
  let down = null, hover = null
  function hit(e) {
    const r = cv.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ptr, camera)
    const h = ray.intersectObjects([...cubes.filter(Boolean), ...pickables], true)[0]
    let o = h && h.object; while (o && !(o.userData && o.userData.click)) o = o.parent; return o || null
  }
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY } })
  cv.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) { down = null; return }
    down = null; const o = hit(e); if (!o) return
    const u = o.userData
    if (u.click === 'cube') press('cube-' + u.idx)
    else if (u.click === 'key') press(u.key)
    else if (u.click === 'tag') pinTag(u.tag)
    else if (u.click === 'screen') toast('fufu has no touch screen, by design. Use the keypad.')
  })
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    const o = hit(e); cv.style.cursor = o ? 'pointer' : ''
    const c = o && o.userData.click === 'cube' ? o : null
    if (hover !== c) { hover = c; syncCubes() }
  })
  cv.addEventListener('pointerleave', () => { if (hover) { hover = null; syncCubes() } })

  // ---------- group sessions ----------
  let prevRole = G.role, lastFx = -1
  function applyPlayers(players) {
    const list = (players || []).filter((p) => p && p.idx >= 0 && p.idx < 4)
    S.group = true
    S.seats = list.length ? list.map((p) => p.idx).sort((a, b) => a - b) : [0]
    S.names = range(4).map((k) => { const p = list.find((q) => q.idx === k); return p && p.name ? String(p.name) : '' })
    S.online = range(4).map((k) => { const p = list.find((q) => q.idx === k); return p ? p.online !== false : false })
    S.learners = S.seats.length
  }
  function roleCheck() {
    const role = G.role
    if (role === prevRole) return
    const was = prevRole; prevRole = role
    if (role === 'guest') { clearTimers(); lastFx = -1; if (G.state) applySnap(G.state) }
    else if (role === 'host') { applyPlayers(G.players); log('Group session started. Send the code to your friends.'); commit() }
    else if (was === 'guest') { const f = fresh(); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, f); lastFx = -1; lastCtx = ''; render(); toast('The group session has ended. fufu is yours again.') }
    else if (was === 'host') { S.group = false; setLearners(Ls.learners); S.names = ['', '', '', '']; S.online = [true, true, true, true]; log('The group session ended.'); commit() }
  }
  function applySnap(snap) {
    if (!snap || typeof snap !== 'object' || G.role !== 'guest') return
    const first = lastFx < 0 || snap.fxN < lastFx, was = S.mode
    Object.assign(S, snap)
    if (was === 'off' && S.mode !== 'off' && !userMoved) camTo(playView())
    render()
    if (first) lastFx = snap.fxN || 0
    else { for (const e of snap.fx || []) if (e.id > lastFx) runFx(e); lastFx = snap.fxN || 0 }
  }
  G.onState((snap) => { roleCheck(); applySnap(snap) })
  G.onKey(({ key, from }) => { if (G.role !== 'host' || typeof key !== 'string') return; if (gate(key, from)) input(key, from) })
  G.onPlayers((players) => { roleCheck(); if (G.role === 'host') { applyPlayers(players); commit() } else renderPanel() })
  G.onStatus(() => { roleCheck(); renderPanel() })
  G.onInvite(() => openTogether())

  // ---------- the parent page (learn.html) can send a teacher's course ----------
  function post(msg) { if (!EMBED || parent === window) return; try { parent.postMessage({ v: 1, ...msg }, location.origin) } catch (e) { } }
  function postDayDone() {
    const day = cDays(S.ci, S.li)[S.d]; if (!day) return
    const rank = { right: 0, said: 0, almost: 1, later: 2, skip: 2 }, by = new Map()
    S.rounds.forEach((r, i) => { if (r.kind === 'teach' || !r.aid) return; const o = S.results[i] || 'later'; const prev = by.get(r.aid); if (!prev || rank[o] > rank[prev]) by.set(r.aid, o) })
    const list = [...by].map(([id, o]) => ({ id, outcome: o === 'skip' ? 'later' : o }))
    const right = list.filter((x) => x.outcome === 'right' || x.outcome === 'said').length, later = list.filter((x) => x.outcome === 'later').length
    const ratio = list.length ? right / list.length : 1
    post({ type: 'fufu-day-done', courseId: COURSE.id, dayId: day.id, result: { rounds: list.length, right, later, stars: ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1, log: list } })
  }
  function loadCourse(m) {
    if (G.role === 'guest' || !m.course || !Array.isArray(m.course.chapters)) return
    COURSE = m.course
    S.course = String(COURSE.title || "Teacher's course").slice(0, 80)
    S.src = 'course'; S.subj = COURSE.subject === 'ma' ? 'ma' : 'en'; S.path = 'course'
    S.cdone = Object.keys(m.done && typeof m.done === 'object' ? m.done : {}).map((id) => 'c:' + id)
    if (m.kids && !S.group) setLearners(clamp(m.kids | 0, 1, 4))
    S.ci = 0; S.li = 0; S.pd = -1
    if (m.start && typeof m.start === 'object') {
      cChapters().forEach((c, ci) => { if (c.id === m.start.chapterId) S.ci = ci; (c.lessons || []).forEach((l, li) => { if (l.id === m.start.lessonId) { S.ci = ci; S.li = li } (l.days || []).forEach((d, di) => { if (d.id === m.start.dayId) { S.ci = ci; S.li = li; S.pd = di } }) }) })
    }
    dayCount.clear()
    log(`Course ready: ${S.course}.`)
    commit()
  }
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== parent || parent === window) return
    const m = e.data; if (!m || typeof m !== 'object' || m.v !== 1) return
    if (m.type === 'fufu-course') loadCourse(m)
  })
  addEventListener('pagehide', () => post({ type: 'fufu-exit' }))

  // ---------- size and loop ----------
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(6e6 / (w * h))), prCap))
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = camera.aspect < 1 ? 42 : 32; camera.updateProjectionMatrix()
    if (!userMoved && !camTween) camTo(['home', 'play', 'focus'].includes(curView) ? defaultView() : curView, true)
  }
  new ResizeObserver(resize).observe(stage)
  // Slow device guard: when frames average over 40 ms, draw fewer pixels, step by step, never below 3/4 of a CSS pixel.
  let prCap = 2, slowT = 0, slowN = 0, lastT = 0, warmT = 0
  function govern(t) {
    // no usable graphics chip (the model kit then shows its light look): start at one pixel per CSS pixel instead of measuring first
    if (prCap > 1 && window.OFM && OFM.light && OFM.light.lite) { prCap = 1; resize() }
    const dt = lastT ? t - lastT : 0; lastT = t
    if (!warmT) warmT = t + 1500 // the first 1.5 s are slow everywhere (shaders, textures): they say nothing about the device
    if (t < warmT || !(dt > 0 && dt < 1000)) return // warming up, first frame, or back from a hidden tab
    slowT += dt; if (++slowN < 45) return
    const avg = slowT / slowN; slowT = 0; slowN = 0
    if (avg > 40 && prCap > 0.75) { prCap = Math.max(0.75, Math.min(prCap, renderer.getPixelRatio()) - 0.5); resize() }
  }
  const black = new THREE.Color(0)
  // "Reset view" shows only when the view is not the default one; the drag hint goes once fufu is on (CSS hides it on phones)
  let ovState = ''
  function syncOverlays() {
    const reset = userMoved || !['home', 'play', 'focus'].includes(curView), on = S.mode !== 'off', k = `${reset}|${on}`
    if (k === ovState) return
    ovState = k; $('view').hidden = !reset; stage.classList.toggle('on', on)
  }
  function loop(t) {
    requestAnimationFrame(loop)
    govern(t)
    syncOverlays()
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i], k = Math.min(1, (t - w.t0) / w.dur); w.fn(ease(Math.max(0, k))); if (k >= 1) { tweens.splice(i, 1); w.done && w.done() } }
    if (camTween) { const k = Math.min(1, (t - camTween.t0) / camTween.dur), e = ease(Math.max(0, k)); camera.position.lerpVectors(camTween.p0, camTween.p1, e); controls.target.lerpVectors(camTween.q0, camTween.q1, e); if (k >= 1) camTween = null }
    const on = S.mode !== 'off'
    lights.forEach((m, k) => {
      const lit = on && S.seats.includes(k), cur = lit && S.mode === 'lesson' && (S.turn === k || S.turn < 0)
      const c = lit ? new THREE.Color(LCOL[k]) : new THREE.Color(0xd8d0bd)
      m.material.color.copy(c); m.material.emissive.copy(lit ? c : black); m.material.emissiveIntensity = cur ? 0.6 + 0.4 * Math.sin(t / 180) : lit ? 0.18 : 0
      const s = cur && !calm ? 1 + 0.12 * Math.sin(t / 180) : 1; m.scale.set(s, 1, s)
    })
    kleds[0].material.emissive.setHex(on ? 0xff3b2b : 0); kleds[0].material.emissiveIntensity = on ? 0.9 : 0; kleds[0].material.color.setHex(on ? 0xff5a4a : 0x5a2420)
    const link = S.laptop || (S.mode === 'connect' && Math.floor(t / 300) % 2 === 0)
    kleds[1].material.emissive.setHex(link ? 0xff3b2b : 0); kleds[1].material.emissiveIntensity = link ? 0.9 : 0; kleds[1].material.color.setHex(link ? 0xff5a4a : 0x5a2420)
    const pm = KEYS.power.children[0].material, pulse = !on && !calm ? 0.25 + 0.25 * Math.sin(t / 260) : 0; pm.emissive.setHex(on ? 0 : 0xff2a1a); pm.emissiveIntensity = pulse
    controls.update(); renderer.render(scene, camera)
    placePins()
  }

  // ---------- start ----------
  function boot() {
    if (EMBED) { document.documentElement.classList.add('embed'); const a = $('b-back'); if (a) a.hidden = true; const enq = $('b-enq'); if (enq) enq.target = '_top' }
    const lv = /^#level-([1-5])$/.exec(location.hash)
    if (lv) S.pref = +lv[1]
    let m = /^#l([1-5])-(en|ma)-([\w-]+)$/.exec(location.hash)
    if (DEMO) { document.documentElement.classList.add('demo'); S.pref = 0; if (!m || !F.LEVELS[+m[1] - 1][m[2]].some((a) => a.id === m[3])) m = DEMO_LESSON }
    resize(); camTo(homeView(), true)
    try { G.renderLobby($('lobby')) } catch (e) { console.error(e) }
    if (!G.available) { const n = $('netnote'); n.hidden = false; n.textContent = `Group sessions cannot start here: ${G.reason || 'no connection to the session service.'}` }
    $('load').hidden = true
    if (m && openLesson(m)) { camTo(playView(), true); requestAnimationFrame(loop); post({ type: 'fufu-lab-ready' }); return }
    if (S.pref) log(`Level ${S.pref} is ready in the chapter menu. Turn fufu on to get there.`)
    commit()
    requestAnimationFrame(loop)
    post({ type: 'fufu-lab-ready' })
  }
  // a link to one lesson (#l2-ma-clock) opens its day menu, set-up done
  function openLesson(m) {
    const ci = +m[1] - 1, li = F.LEVELS[ci][m[2]].findIndex((a) => a.id === m[3])
    if (li < 0) return false
    clearTimers(); S.src = 'lab'; S.subj = m[2]; S.ci = ci; S.li = li; S.path = 'course'; S.dayBack = 'lesson'; S.ears = [true, true, true, true]
    go('day'); return true
  }
  addEventListener('hashchange', () => {
    const one = /^#l([1-5])-(en|ma)-([\w-]+)$/.exec(location.hash)
    if (one && G.role !== 'guest') { if (S.mode === 'off' && !userMoved) camTo(playView()); openLesson(one); return }
    const lv = /^#level-([1-5])$/.exec(location.hash)
    if (lv && G.role !== 'guest' && !DEMO) { S.pref = +lv[1]; if (S.mode === 'menu' && S.menu === 'level' && S.src === 'lab') S.msel = S.pref - 1; log(`Level ${S.pref} is ready in the chapter menu.`); commit() }
  })
  // read-only view for tests and the parent page's debugging
  // test hook: state, key presses, camera views, and where the console screen lands on the page (CSS px)
  function screenBox() {
    const w = stage.clientWidth, h = stage.clientHeight, xs = [], ys = []
    for (const x of [-2.1, 2.1]) for (const y of [-1.3125, 1.3125]) { const v = new THREE.Vector3(x, y, 0).applyMatrix4(screen.matrixWorld).project(camera); xs.push((v.x + 1) / 2 * w); ys.push((1 - v.y) / 2 * h) }
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), stageW: w, stageH: h }
  }
  window.fufuLab = { state: () => JSON.parse(JSON.stringify(S)), press, view: (n) => camTo(n), screenBox }
  Promise.race([document.fonts ? Promise.all([document.fonts.load('700 40px Fredoka'), document.fonts.load('700 40px Inter'), document.fonts.load('800 40px Inter'), document.fonts.load('500 40px Inter')]) : Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]).then(boot, boot)
}
