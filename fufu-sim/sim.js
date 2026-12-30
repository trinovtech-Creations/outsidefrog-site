// fufu in 3D: one sample day in English, Kannada and Hindi.
// Nothing is stored, nothing is sent, the microphone is never opened.
{
  const D = window.FUFU_DAY, $ = (id) => document.getElementById(id)
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), range = (n) => Array.from({ length: n }, (_, i) => i)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const LCOL = OFM.learnerColors
  const TRIES = 3
  // one concept as four days (client, 30-Dec-2026). from, to: places in day_seq.txt. These words stay English in all languages until the client sends the Kannada and Hindi ones.
  const DAYS = [
    { c: 'Concept 1 · Day 1', k: 'Learn', story: true, from: 0, to: 4 }, { c: 'Concept 1 · Day 2', k: 'Learn', note: 'Day 2 is one more learn day. It has no lesson in this sample. Please open Day 3.' },
    { c: 'Concept 1 · Day 3', k: 'Practice', from: 4, to: 15 }, { c: 'Concept 1 · Day 4', k: 'Recap', from: 15, to: 23 }, { c: 'Concept 2 · Day 1', k: 'Coming soon', note: 'Coming soon' },
  ]

  // ---------- words on the fufu screen ----------
  const T = {
    en: { name: 'English', kids: 'How many learners?', kid: ['1 learner', '2 learners', '3 learners', '4 learners'], mode: 'What shall we do?', course: 'Course', test: 'Test', subj: 'Choose a subject', phonics: 'Phonics', ch: 'Choose a chapter', day: 'Choose a day', dayN: 'Day', sample: 'This is a sample. Please open the day with the ★.', all: 'Everyone', learner: 'Learner', listen: 'fufu is listening…', check: 'fufu is checking…', demo: 'Demo', send: 'Check', yes: 'Answered', no: 'Not answered', dayEnd: 'The day is finished. Well done!', testEnd: 'The test is finished', score: (r, n) => `${r} out of ${n}`, given: 'Your answer', right: 'Right answer', leave: 'Leave the test?', leaveY: 'Yes, leave', leaveN: 'Carry on', see: 'See the answers' },
    ka: { name: 'ಕನ್ನಡ', kids: 'ಎಷ್ಟು ಜನ ಕಲಿಯುತ್ತಿದ್ದೀರಿ?', kid: ['ಒಬ್ಬರು', 'ಇಬ್ಬರು', 'ಮೂವರು', 'ನಾಲ್ವರು'], mode: 'ಏನು ಮಾಡೋಣ?', course: 'ಕೋರ್ಸ್', test: 'ಪರೀಕ್ಷೆ', subj: 'ವಿಷಯವನ್ನು ಆರಿಸಿ', phonics: 'ಫೋನಿಕ್ಸ್', ch: 'ಅಧ್ಯಾಯವನ್ನು ಆರಿಸಿ', day: 'ದಿನವನ್ನು ಆರಿಸಿ', dayN: 'ದಿನ', sample: 'ಇದು ಒಂದು ಮಾದರಿ. ದಯವಿಟ್ಟು ★ ಇರುವ ದಿನವನ್ನು ತೆರೆಯಿರಿ.', all: 'ಎಲ್ಲರೂ', learner: 'ವಿದ್ಯಾರ್ಥಿ', listen: 'fufu ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ…', check: 'fufu ಪರಿಶೀಲಿಸುತ್ತಿದೆ…', demo: 'ಡೆಮೊ', send: 'ಪರಿಶೀಲಿಸಿ', yes: 'ಉತ್ತರ ಕೊಟ್ಟಾಗಿದೆ', no: 'ಉತ್ತರ ಕೊಟ್ಟಿಲ್ಲ', dayEnd: 'ಈ ದಿನದ ಪಾಠ ಮುಗಿಯಿತು. ಶಾಬಾಶ್!', testEnd: 'ಪರೀಕ್ಷೆ ಮುಗಿಯಿತು', score: (r, n) => `${n} ರಲ್ಲಿ ${r} ಸರಿ`, given: 'ನಿಮ್ಮ ಉತ್ತರ', right: 'ಸರಿಯಾದ ಉತ್ತರ', leave: 'ಪರೀಕ್ಷೆಯನ್ನು ಬಿಡಬೇಕೆ?', leaveY: 'ಹೌದು, ಬಿಡಿ', leaveN: 'ಮುಂದುವರಿಸಿ', see: 'ಉತ್ತರಗಳನ್ನು ನೋಡಿ' },
    hi: { name: 'हिन्दी', kids: 'कितने लोग सीख रहे हैं?', kid: ['1 विद्यार्थी', '2 विद्यार्थी', '3 विद्यार्थी', '4 विद्यार्थी'], mode: 'क्या करना है?', course: 'कोर्स', test: 'परीक्षा', subj: 'विषय चुनिए', phonics: 'फ़ोनिक्स', ch: 'अध्याय चुनिए', day: 'दिन चुनिए', dayN: 'दिन', sample: 'यह एक नमूना है। कृपया ★ वाला दिन खोलिए।', all: 'सब लोग', learner: 'विद्यार्थी', listen: 'fufu सुन रहा है…', check: 'fufu जाँच रहा है…', demo: 'डेमो', send: 'जाँचिए', yes: 'उत्तर दे दिया', no: 'उत्तर नहीं दिया', dayEnd: 'इस दिन का पाठ पूरा हुआ। शाबाश!', testEnd: 'परीक्षा पूरी हुई', score: (r, n) => `${n} में से ${r} सही`, given: 'आपका उत्तर', right: 'सही उत्तर', leave: 'परीक्षा छोड़ें?', leaveY: 'हाँ, छोड़ें', leaveN: 'जारी रखें', see: 'उत्तर देखिए' },
  }
  const LANGS = ['en', 'ka', 'hi'], t = () => T[S.lang]

  // ---------- state ----------
  const S = { mode: 'off', menu: 'lang', at: 0, lang: 'en', kids: 1, test: false, ch: 0, day: 0, items: [], i: 0, far: 0, ph: '', tries: 0, clue: false, pick: -1, links: [-1, -1, -1, -1], cur: 0, verdict: '', think: false, given: [], done: [], pic: -1, paused: false, unheard: false, review: 0, start: true, held: false, note: '', sound: true, vol: 5, slots: [], sel: -1, want: -1, boot: 0 }
  const item = () => S.items[S.i], isBuild = (it) => !!it && it.type.startsWith('build'), isEach = (it) => it.type.endsWith('each')
  const asking = () => S.mode === 'day' && S.ph === 'ask', building = () => asking() && isBuild(item())
  const fileOf = (f) => `content/${S.lang}/${f}`, voice = (it, k) => fileOf(`${it.id}_${k}.mp3`), says = (k) => fileOf(`${S.lang}_feedback_${k}.mp3`)
  const nice = (s) => String(s).replace(/-/g, '−')

  // ---------- sound: one player, so phones keep it unlocked ----------
  const au = new Audio(); au.preload = 'auto'
  let queue = [], after = null, tick = 0, guard = 0, live = false // live: a voice is under way (playing or paused)
  const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='
  let unlocked = false, speed = 1
  function unlock() { if (unlocked || live) return; unlocked = true; au.src = SILENCE; const p = au.play(); if (p) p.catch(() => { unlocked = false }) }
  function hush() { tick++; queue = []; after = null; live = false; clearTimeout(guard); au.pause(); if (S.paused) { S.paused = false; queueMicrotask(show) } }
  function play(list, then) { hush(); queue = list.filter(Boolean); after = then || null; live = true; step(tick) }
  // the Play/Pause key: the story and every voice stop and go on at the same place
  function playPause() {
    if (!live) return toast('No voice is playing now. Press Repeat to hear it again.')
    S.paused = !S.paused; const my = tick
    if (S.paused) { clearTimeout(guard); au.pause() } else { const p = au.play(); if (p) p.catch((e) => { if (my === tick && !S.paused && e.name !== 'AbortError') step(my) }) }
    show()
  }
  function step(my) {
    if (my !== tick) return
    clearTimeout(guard)
    const f = queue.shift()
    if (!f) { const fn = after; after = null; live = false; if (fn) fn(); return }
    const lost = (why) => { if (my !== tick || S.paused) return; if (f.startsWith('guide/') && why !== 'NotAllowedError') return why === 'AbortError' ? null : step(my); if (why === 'NotAllowedError') toast('Press any key so that the sound can start.'); else if (why !== 'AbortError') toast('This sound could not be loaded. Check the connection.'); guard = setTimeout(() => step(my), 1500) }
    au.onended = () => step(my); au.onerror = () => lost('load')
    au.muted = !S.sound; au.src = f; au.playbackRate = speed
    const p = au.play(); if (p) p.then(() => { unlocked = true }, (e) => { if (e.name !== 'NotSupportedError') lost(e.name) })
  }
  let timers = []
  const later = (ms, fn) => { const my = setTimeout(() => { timers = timers.filter((x) => x !== my); fn() }, ms / speed); timers.push(my) }
  const calmDown = () => { hush(); timers.forEach(clearTimeout); timers = [] }

  // ---------- pictures ----------
  const pics = new Map()
  function pic(f) {
    let im = pics.get(f); if (im) return im
    im = new Image(); im.onload = () => paint(); im.src = f; pics.set(f, im); return im
  }

  // ---------- menus ----------
  const names = () => D.langs[S.lang].names
  function menuItems() {
    const w = t()
    switch (S.menu) {
      case 'lang': return LANGS.map((l) => T[l].name)
      case 'kids': return w.kid
      case 'mode': return [w.course, w.test]
      case 'subj': return [w.phonics + ' Spiral 1']
      case 'ch': return range(8).map((c) => names()['c0' + (c + 1)])
      case 'day': return S.ch ? range(5).map((d) => names()[`c0${S.ch + 1}_d0${d + 1}`] || `${w.dayN} ${d + 1}`) : DAYS.map((d) => `${d.note ? '' : '★ '}${d.c}\t${d.k}${d.story ? ': ' + names().c01_d01 : ''}`) // tab: two columns
    }
  }
  const hasDay = (c, d) => c === 0 && !DAYS[d].note
  const shortItems = () => (S.menu === 'day' && !S.ch ? DAYS.map((d, k) => `${k < 4 ? 'Day ' + (k + 1) : 'Concept 2'} ${d.k}`) : menuItems()) // for the dot buttons
  const ORDER = ['lang', 'kids', 'mode', 'subj', 'ch', 'day']
  const menuTitle = () => (S.menu === 'lang' ? 'Language · ಭಾಷೆ · भाषा' : t()[S.menu])
  function openMenu(m, at = 0) { if (!(G.on && G.n === 5)) calmDown(); S.mode = 'menu'; S.menu = m; S.at = at; view(); show(); if (G.on) guideMenu(m) }
  function choose(k) {
    if (k >= menuItems().length) return
    S.at = k
    if (S.menu === 'lang') { S.lang = LANGS[k]; document.documentElement.dataset.fufu = S.lang; set = S.lang; openMenu('kids', S.kids - 1) }
    else if (S.menu === 'kids') { S.kids = k + 1; openMenu('mode') }
    else if (S.menu === 'mode') { S.test = k === 1; openMenu('subj') }
    else if (S.menu === 'subj') openMenu('ch')
    else if (S.menu === 'ch') { S.ch = k; openMenu('day') }
    else { S.day = k; if (hasDay(S.ch, k)) startDay(); else { S.mode = 'sample'; S.note = S.ch ? '' : DAYS[k].note; show() } }
  }
  const menuBack = () => { const p = ORDER.indexOf(S.menu) - 1; if (p < 0) return toast('This is the first page.'); const m = ORDER[p]; openMenu(m, { lang: LANGS.indexOf(S.lang), kids: S.kids - 1, mode: +S.test, subj: 0, ch: S.ch }[m]) }
  function menuKey(k) {
    const n = menuItems().length
    if (k === 'up' || k === 'down') { S.at = clamp(S.at + (k === 'up' ? -1 : 1), 0, n - 1); return show() }
    if (k === 'left') return menuBack()
    if (k === 'ok' || k === 'right') return choose(S.at)
    if (/^opt/.test(k)) { const j = Math.floor(S.at / 4) * 4 + +k[3]; if (j < n) return choose(j) }
    if (k === 'listen') return toast('The pack has no voice for the menus yet.')
  }

  // ---------- the day ----------
  function startDay() {
    const { from, to } = DAYS[S.day], all = D.langs[S.lang].items.slice(from, to)
    S.items = G.on ? all.filter((it) => /^(ssv|mcq|buildeach|speakeach)$/.test(it.type) && it.n === 1) : all.filter((it) => !(isEach(it) && it.n > S.kids) && !(S.test && it.type === 'ssv')) // the guide: story and mcq1, buildeach1, speakeach1
    S.given = S.items.map(() => null); S.done = S.items.map(() => ''); S.far = 0; S.mode = 'day'
    S.items.forEach((it) => { if (it.IMAGE) pic(fileOf(it.IMAGE)) })
    present(0)
  }
  function present(i) {
    calmDown(); clearBlocks()
    S.i = i; S.far = Math.max(S.far, i); S.mode = 'day'
    Object.assign(S, { ph: 'ask', tries: 0, clue: false, pick: -1, links: [-1, -1, -1, -1], cur: 0, verdict: '', think: false, pic: -1, paused: false, held: false, unheard: false })
    const it = item(), was = S.given[i]
    if (it.type === 'ssv') return startStory()
    if (S.test && was) { if (it.type === 'mcq') S.pick = was.v; if (it.type === 'match') { S.links = was.v.slice(); S.cur = 4 } }
    if (isBuild(it)) setBlocks(it)
    if (it.type === 'speakeach') S.ph = S.test && was ? 'said' : 'prompt'
    view(); if (G.on) return guideItem(); ask(); show()
  }
  // the turn clip first, then the question; when the voice is over the microphone opens (speaking only)
  function ask() {
    const it = item()
    play([S.kids > 1 && isEach(it) && says('turn' + it.n), voice(it, 'q')], S.ph === 'prompt' ? openMic : null)
  }
  function goNext() {
    if (S.ph === 'answer' || S.ph === 'told' || S.i < S.far || S.test) {
      if (S.i < S.items.length - 1) return present(S.i + 1)
      return S.test ? endTest() : endDay()
    }
    const ty = item().type
    toast(ty === 'ssv' ? 'The next page opens when the story is over. (Or use “Skip the story”.)' : ty === 'speakeach' ? 'Say it first.' : 'Answer this one first.')
  }
  function goBack() {
    if (S.i > 0) return present(S.i - 1)
    if (S.test) { calmDown(); S.mode = 'leave'; return show() }
    openMenu('day', S.day)
  }

  // the story: one voice, the pictures follow its clock, no words on the page
  function startStory() {
    const it = item(); it.pics.forEach(([, f]) => pic(fileOf(f)))
    S.ph = 'story'; S.pic = 0; S.paused = false; S.held = G.on && !G.go; view(); show()
    if (S.held) return guideTo(7) // the guide: the story waits for the Play/Pause key
    play([fileOf(it.audio)], () => { S.ph = 'told'; show() })
  }
  function storyClock() {
    if (S.ph !== 'story' || S.held) return
    const it = item(), now = au.currentTime; let k = 0
    if (G.on && !G.may && now >= 15) { G.may = true; show() }
    it.pics.forEach(([s], j) => { if (now >= s) k = j })
    if (k !== S.pic) S.pic = k
    paint()
  }

  // ---------- answers ----------
  const slotsText = () => S.slots.map((s) => (s.c < 0 ? '_' : faceOf(s.c))).join('')
  const plain = (s) => s.replace(/−/g, '-').toLowerCase()
  function submit() {
    const it = item()
    if (it.type === 'mcq') { if (S.pick < 0) return toast('Pick an answer with the dot buttons, then press OK.'); return judge(S.pick === it.ok, S.pick) }
    if (it.type === 'match') return judge(S.links.every((r, l) => r === it.ok[l]), S.links.slice())
    if (S.slots.some((s) => s.c < 0)) return toast('There is still an empty slot. Fill every slot, then press OK.') // a reminder, not a try
    const got = plain(slotsText()); judge([it.ANSWER, it.ANSWER2].some((a) => a && plain(a) === got), slotsText())
  }
  function judge(ok, given) {
    hush(); const it = item(), my = S.i; S.ph = 'judge'; S.think = true; show()
    later(550, () => {
      if (my !== S.i || S.ph !== 'judge') return
      S.think = false
      if (S.test) { S.given[S.i] = { ok, v: given }; S.done[S.i] = 'given'; S.ph = it.type === 'speakeach' ? 'said' : 'ask'; return show() } // test: written down, no word about it
      if (ok) { S.verdict = 'right'; S.done[S.i] = 'right'; if (isBuild(it)) ledAll('ok'); show(); return play([says('right')], () => reveal()) }
      S.tries++
      if (S.tries >= TRIES) { S.verdict = 'later'; S.done[S.i] = 'shown'; show(); return play([says('listen_answer')], () => reveal()) }
      S.verdict = 'again'; const hint = it.type === 'mcq' || it.type === 'match'
      if (isBuild(it)) ledAll('bad')
      if (it.type === 'speakeach') { show(); return play([says('try_again')], () => { S.ph = 'prompt'; S.verdict = ''; ask(); show() }) }
      show()
      play([says('try_again')], () => { S.ph = 'ask'; if (hint) { S.clue = true; if (G.on) return guideTo(10, [voice(it, 'hint')]); play([voice(it, 'hint')]) } show() })
    })
  }
  // the answer is a page of its own: shown and spoken, then fufu waits for >
  function reveal() { const it = item(); S.ph = 'answer'; S.verdict = S.done[S.i] === 'right' ? 'right' : ''; show(); play([it.type !== 'match' && voice(it, 'ans')], G.on ? () => later(900, guideNext) : null) }

  // ---------- speaking, a demonstration: the real microphone stays closed ----------
  function openMic() {
    S.ph = 'listen'; S.verdict = ''; S.unheard = false; show() // no clock: fufu waits until the person chooses one of the three buttons
    if (G.on) play([clip(G.n)])
  }
  function say(what) {
    if (S.ph !== 'listen') return
    if (G.on && what !== 'right') return toast(BLINKS)
    if (what === 'none') {
      if (S.test) { S.ph = 'said'; return show() }
      S.ph = 'judge'; S.unheard = true; show()
      return play([says('not_heard')], () => { S.unheard = false; S.ph = 'prompt'; ask(); show() }) // then the question again
    }
    const it = item(), ok = what === 'right'; S.ph = 'check'; S.think = true; show()
    later(1300, () => { if (S.ph === 'check') judge(ok, ok ? it.ANSWER : wrongWord(it)) })
  }
  const wrongWord = (it) => /^\d+$/.test(it.ANSWER) ? String(+it.ANSWER + 1) : S.items.filter((x) => x.type === 'speakeach' && x !== it && !/^\d/.test(x.ANSWER)).map((x) => x.ANSWER)[0] || D.langs[S.lang].items.find((x) => x.type === 'speakeach' && x.n === (it.n === 1 ? 2 : 1)).ANSWER

  // ---------- keys in the day ----------
  function dayKey(k) {
    const it = item()
    if (k === 'left') return goBack()
    if (k === 'right') return S.ph === 'judge' || S.ph === 'check' ? null : goNext()
    if (k === 'listen') {
      if (it.type === 'ssv') return present(S.i)
      if (S.ph === 'answer') return it.type === 'match' ? toast('This page has no voice.') : play([voice(it, 'ans')])
      if (S.ph === 'listen' || S.ph === 'prompt') { timers.forEach(clearTimeout); timers = []; S.ph = 'prompt'; ask(); return show() }
      if (S.ph === 'ask' || S.ph === 'said') return play([voice(it, 'q')])
      return
    }
    if (it.type === 'ssv') { if (k === 'ok' && S.ph === 'story') return playPause(); return S.ph === 'told' && k === 'ok' ? goNext() : null }
    if (S.ph === 'answer') { if (k === 'ok') goNext(); return }
    if (S.ph === 'said') { if (k === 'ok') { S.ph = 'prompt'; ask(); show() } return }
    if (S.ph === 'listen') return toast('Choose what the learner says: right answer, wrong answer or nothing.')
    if (S.ph !== 'ask') return
    if (it.type === 'mcq') {
      if (/^opt/.test(k)) { S.pick = +k[3]; return show() }
      if (k === 'up' || k === 'down') { S.pick = S.pick < 0 ? 0 : clamp(S.pick + (k === 'up' ? -1 : 1), 0, 3); return show() }
      if (k === 'ok') return submit()
    }
    if (it.type === 'match') {
      const full = S.links.every((r) => r >= 0)
      if (k === 'up') { S.cur = Math.max(0, S.cur - 1); return show() }
      if (k === 'down') { S.cur = Math.min(full ? 4 : 3, S.cur + 1); return show() }
      if (k === 'ok') {
        if (S.cur === 4) return submit()
        const has = S.links.indexOf(S.cur)
        if (has >= 0) S.links[has] = -1 // OK on a linked one takes the link away
        else { S.links[S.links.indexOf(-1)] = S.cur; if (S.links.every((r) => r >= 0)) S.cur = 4; else for (let n = 0; n < 4 && S.links.includes(S.cur); n++) S.cur = (S.cur + 1) % 4 }
        return show()
      }
      return toast('Here the arrows ▲ ▼ and OK make the pairs.')
    }
    if (isBuild(it)) { if (k === 'ok') return submit(); toast('Put the blocks in the slots, then press OK.') }
  }

  // ---------- the ends ----------
  function endDay() { calmDown(); clearBlocks(); S.mode = 'end'; view(); show() }
  function endTest() { calmDown(); clearBlocks(); S.mode = 'score'; view(); show() }
  const marks = () => ({ right: S.given.filter((g) => g && g.ok).length, blank: S.given.filter((g) => !g).length, n: S.items.length })
  function review(k) { calmDown(); S.mode = 'review'; S.review = k; show(); const it = S.items[k]; play([it.type !== 'match' && voice(it, 'ans')]) }

  // ---------- "Guide me": 16 steps, one button blinks (client, 30-Dec-2026). The words and voices are in guide-data.js and guide/ ----------
  const STEPS = window.FUFU_GUIDE || [], G = { on: false, n: 0, days: 0, go: false, may: false, plan: [] }, BLINKS = 'Press the button that blinks.'
  const clip = (n) => `guide/${STEPS[n - 1].name}.mp3`, words = (n) => STEPS[n - 1].text.split(' ').length
  const ROW = { 4: 1, 6: 0, 11: 2, 13: 3 } // the line of the menu that is wanted
  // step n: its words stand in the box, its voice comes between the voices of fufu, so that never two speak at once
  function guideTo(n, before = [], after = [], then = null) { G.n = n; show(); play([...before, clip(n), ...after], then) }
  function guideStart() { calmDown(); clearBlocks(); Object.assign(S, { mode: 'off', start: false, test: false, kids: 1, ch: 0, day: 0 }); Object.assign(G, { on: true, days: 0, go: false, may: false }); userMoved = false; $('view').hidden = true; view(); guideTo(1); const b = document.querySelector('#guide [data-g=next]'); if (b) b.focus({ preventScroll: true }) }
  function guideMenu(m) { if (m === 'lang') guideTo(3); else if (m === 'kids') guideTo(4); else if (m === 'mode') guideTo(5); else if (m === 'day') guideTo([6, 11, 13][G.days]) }
  function guideItem() {
    const it = item(), q = [S.kids > 1 && isEach(it) && says('turn' + it.n), voice(it, 'q')]
    if (it.type === 'mcq') return guideTo(8, [], q)
    if (it.type === 'buildeach') return guideTo(12, [], q)
    G.n = 14; show(); play(q, openMic) // speaking: fufu asks, then the guide says which button
  }
  function guideNext() { // a question is done: back to the list of days, or the end
    if (!G.on) return
    if (G.n !== 14) { G.days++; return openMenu('day', S.day) }
    clearBlocks(); S.mode = 'end'; view(); const t0 = performance.now(), read = words(15) * 330
    guideTo(15, [], [], () => later(Math.max(1500, read - (performance.now() - t0)), () => guideTo(16)))
  }
  const wanted = () => { const k = S.slots.findIndex((s) => s.c < 0); return k < 0 ? null : G.plan[k] } // the cube and its side for the next empty slot
  function blinks() { // the names of what may be pressed now
    if (!G.on) return []
    const menu = S.mode === 'menu', to = ROW[G.n]
    switch (G.n) {
      case 2: return S.mode === 'off' ? ['power'] : []
      case 3: return menu ? ['up', 'down', 'ok'] : []
      case 5: return menu ? ['ok'] : []
      case 4: case 6: case 11: case 13: return !menu ? [] : S.at === to ? ['ok'] : [S.at < to ? 'down' : 'up']
      case 7: return S.held || S.paused ? ['play'] : G.may || S.ph === 'told' ? ['right'] : []
      case 8: return ['listen']
      case 9: case 10: return S.ph !== 'ask' ? [] : S.pick === G.n - 9 ? ['ok'] : ['opt' + (G.n - 9)]
      case 12: return !building() ? [] : wanted() ? ['cube'] : ['ok']
      case 14: return S.ph === 'listen' ? ['say'] : []
    }
    return []
  }
  function guidePress(k) { // true: this key is done here
    if (k === 'volup' || k === 'voldown') return false
    if (G.n === 7 && k === 'play') { if (!S.held) return false; G.go = true; startStory(); return true }
    const b = blinks(); if (!b.includes(k)) { toast(b.includes('cube') ? 'Press the cube that blinks.' : b.length || G.n === 1 || G.n === 16 ? BLINKS : 'One moment, please.'); return true }
    if (G.n === 7) { present(1); return true }
    if (G.n === 8) { guideTo(9, [voice(item(), 'q')]); return true }
    return false
  }
  addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-g]'); if (!b) return; unlock()
    const a = b.dataset.g
    if (a === 'guide' || a === 'again') guideStart()
    else if (a === 'next') guideTo(2)
    else if (a === 'stop') { G.on = false; powerOff() }
    else if (G.on) { G.on = false; openMenu('day', 0) } // step 16: fufu is on already, all days are open now
    else { S.start = false; show() }
  })

  // ---------- every key ends here ----------
  let offAt = -1e4
  function press(k) {
    unlock(); animKey(k)
    if (G.on && guidePress(k)) return
    if (S.mode === 'off') { if (k === 'power') return powerOn(); return toast('Press the red power button above the screen first.') }
    if (k === 'power') { if (performance.now() - offAt < 3000) return powerOff(); offAt = performance.now(); return toast('Press power once more to switch fufu off.') }
    if (S.mode === 'boot') return
    if (k === 'volup' || k === 'voldown') { S.vol = clamp(S.vol + (k === 'volup' ? 1 : -1), 1, 5); au.volume = S.vol / 5; return toast(`Volume ${S.vol} of 5`) }
    if (k === 'play') return playPause()
    if (k === 'back') k = 'left'
    if (S.mode === 'menu') return menuKey(k)
    if (S.mode === 'sample') return openMenu('day', S.day)
    if (S.mode === 'day') return dayKey(k)
    if (S.mode === 'leave') { if (k === 'opt0') return endTest(); if (k === 'opt1' || k === 'left') return present(S.i); return }
    if (S.mode === 'end') { if (k === 'left') return present(S.items.length - 1); if (k === 'ok' || k === 'right') return openMenu('day', Math.min(S.day + 1, 3)); return }
    if (S.mode === 'score') { if (k === 'ok' || k === 'right') return review(0); return }
    if (S.mode === 'review') {
      if (k === 'left') { if (S.review > 0) return review(S.review - 1); calmDown(); S.mode = 'score'; return show() }
      if (k === 'listen') return review(S.review)
      if (k === 'ok' || k === 'right') return S.review < S.items.length - 1 ? review(S.review + 1) : openMenu('mode', 1)
    }
  }
  function powerOn() { S.start = false; S.mode = 'boot'; S.boot = 0; userMoved = false; view(); show(); later(700, () => { S.boot = 1; show() }); later(1500, () => openMenu('lang', LANGS.indexOf(S.lang))) }
  function powerOff() { calmDown(); clearBlocks(); S.mode = 'off'; S.start = true; S.test = false; offAt = -1e4; userMoved = false; view(); show() }

  // ---------- 3D: renderer, camera, light ----------
  const stage = $('stage'), cv = $('cv')
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true })
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120), controls = new THREE.OrbitControls(camera, cv)
  scene.background = new THREE.Color('#efece4')
  Object.assign(controls, { enableDamping: true, enablePan: false, minDistance: 3, maxDistance: 34, maxPolarAngle: 1.38, minAzimuthAngle: -1.3, maxAzimuthAngle: 1.3 })
  let userMoved = false, camTween = null, curView = 'home'
  const turned = () => { userMoved = true; camTween = null; $('view').hidden = false } // a drag or a zoom, not a click on a key
  cv.addEventListener('wheel', turned, { passive: true })
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9c7a6, 0.8), sun = new THREE.DirectionalLight(0xffffff, 0.7); scene.add(hemi)
  sun.position.set(-5, 12, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 34 }); sun.shadow.bias = -0.0006; scene.add(sun)
  OFM.studio(renderer, scene, { hemi, sun, front: 0.85, mood: 'soft' })
  const pickables = []
  const desk = OFM.desk(19, 11, { color: '#f2cb98' }); desk.position.set(0.2, 0, 0.4); scene.add(desk)
  const room = OFM.room({ style: 'class', width: 19, glow: 0.2 }); room.position.set(0.2, 0, -5.1); scene.add(room)

  // the console, on its pencil
  const con = new THREE.Group(); scene.add(con)
  const CT = 0.36, CD = 3.4, TILT = 1.2, W = 1024, H = 640
  const SC = document.createElement('canvas'); SC.width = W; SC.height = H
  const g = SC.getContext('2d'), stex = new THREE.CanvasTexture(SC); stex.anisotropy = 8
  const conM = OFM.fufuConsole({ screenTexture: stex, keys: true }), screen = conM.screen, lights = conM.lights; con.add(conM.group)
  screen.userData = { click: 'screen' }; pickables.push(screen)
  con.rotation.x = TILT; con.position.set(0, (CD / 2) * Math.sin(TILT) + 0.1, -1.9); con.updateMatrixWorld(true)
  const SCREEN_AT = screen.getWorldPosition(V3(0, 0, 0))
  scene.add(OFM.pencil(V3(0.55, 0, -0.95).applyMatrix4(con.matrixWorld).add(V3(0, -Math.cos(TILT), -Math.sin(TILT)).multiplyScalar(CT / 2 + 0.078)), V3(1.45, 0.05, -4.15)))

  // the keypad, its cable, the earphones
  const kp = new THREE.Group(); kp.position.set(-3.5, 0, 1.4); scene.add(kp)
  const kpM = OFM.keypad({ real: true }), KEYS = { ...kpM.keys, ...conM.keys }; // volume and power are on the screen panel
  kp.add(kpM.group); pickables.push(...Object.values(KEYS)); kp.updateMatrixWorld(true)
  { const a = V3(-0.6, 0.17, -1.09).applyMatrix4(kp.matrixWorld), b = V3(-2.47, 0, -0.45).applyMatrix4(con.matrixWorld)
    scene.add(OFM.cable([[a.x, a.y, a.z], [a.x, 0.13, a.z - 0.35], [a.x - 0.5, 0.045, a.z - 1.0], [a.x - 0.35, 0.045, a.z - 1.9], [a.x + 0.35, 0.06, a.z - 1.75], [a.x + 0.3, 0.1, a.z - 1.1], [a.x - 0.1, 0.12, a.z - 1.35], [b.x - 1.0, 0.35, b.z + 0.1], [b.x - 0.42, b.y - 0.12, b.z], [b.x, b.y, b.z]], { r: 0.034 })) }
  for (let k = 0; k < 4; k++) scene.add(OFM.earphones({ x: -6.0, z: 0.45 + k * 0.78, jack: kpM.jackAt(k).applyMatrix4(kp.matrixWorld), color: LCOL[k], n: k + 1 }))

  // ---------- the slots ----------
  const chain = new THREE.Group(); scene.add(chain)
  const CH_X0 = -1.8, CH_Z = 1.35, LEDC = { ok: 0x21c79a, bad: 0xff9f2e, next: 0xffc531 }
  let mods = []
  function buildChain(n) {
    if (mods.length === n) return
    mods.forEach((m) => { chain.remove(m); pickables.splice(pickables.indexOf(m), 1) }); mods = []
    for (let k = 0; k < n; k++) { const cup = OFM.slotCup(1), m = cup.group; m.userData = { click: 'slot', slot: k, led: cup.led }; m.position.set(CH_X0 + k, 0, CH_Z); chain.add(m); mods.push(m); pickables.push(m) }
  }
  const slotPos = (k) => V3(CH_X0 + k, OFM.fufu.seat(0.66), CH_Z)
  function setLed(k, state) { const l = mods[k] && mods[k].userData.led; if (!l) return; const c = LEDC[state]; l.material.color.setHex(c || 0xd8d0bd); l.material.emissive.setHex(c || 0); l.material.emissiveIntensity = c ? 0.6 : 0 }
  const ledAll = (s) => mods.forEach((_, k) => setLed(k, s))

  // ---------- the 12 cubes ----------
  const C = 0.66, TONES = ['#2f6bf5', '#c9561c', '#0f9468', '#0f7f96', '#8a4fd3', '#c93a5b'], PAIR = ['#2f6bf5', '#d8662a', '#12a06e', '#8a4fd3']
  const SIGN = { ka: '"fufu ka"', hi: '"fufu hi"', en: 'Fredoka', ma: 'Fredoka' }
  const isMark = (s) => /\p{M}/u.test(s), alone = (s) => (isMark(s) ? '\u00a0' + s : s) // a vowel sign without the dotted circle
  // Every side shows all four signs: Kannada, Hindi above, English, Maths below. During a question the one in use is bright, the others are light.
  const KINDS4 = ['ka', 'hi', 'en', 'ma'], CELL = 256
  let set = 'en', use = ''
  const texs = new Map()
  function signAt(x, st, s, cx, cy, size, color) {
    x.font = `700 ${size}px ${SIGN[st]}, sans-serif`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = color
    const q = alone(s), m = x.measureText(q), ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(1, 80 / ink, 80 / tall)
    x.save(); x.translate(cx, cy); x.scale(k, k); x.fillText(q, m.actualBoundingBoxLeft - ink / 2, m.actualBoundingBoxAscent - tall / 2); x.restore()
  }
  function cubeTex(c) { // the six sides of one cube in one picture, 3 x 2
    const id = c + use; if (texs.has(id)) return texs.get(id)
    const v = document.createElement('canvas'); v.width = CELL * 3; v.height = CELL * 2; const x = v.getContext('2d'), tone = TONES[c % 6]
    const box4 = (a, b, w, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, w, r); else x.rect(a, b, w, w); x.fill() }
    x.fillStyle = tone; x.fillRect(0, 0, v.width, v.height)
    for (let f = 0; f < 6; f++) {
      const X = (f % 3) * CELL, Y = Math.floor(f / 3) * CELL; x.fillStyle = '#fff'; box4(X + 22, Y + 22, CELL - 44, 26)
      KINDS4.forEach((st, k) => { const cx = X + 77 + (k % 2) * 102, cy = Y + 77 + Math.floor(k / 2) * 102, on = st === use; if (on) { x.fillStyle = tone; box4(cx - 50, cy - 50, 100, 18) } signAt(x, st, D.cubes[st][c][f], cx, cy, st === 'en' || st === 'ma' ? 94 : 76, on ? '#fff' : use ? '#b3b9c6' : '#17191e') })
    }
    const q = new THREE.CanvasTexture(v); q.anisotropy = 8; texs.set(id, q); return q
  }
  // stickers on all six sides, all signs upright for the person at the desk. up = the side on top; 0 and 3, 1 and 4, 2 and 5 lie opposite
  const skins = []
  function skin(flat4, up) {
    if (skins[up]) return skins[up]
    const [r, l2, bk] = [(up + 2) % 6, (up + 5) % 6, (up + 4) % 6], q = Math.PI / 2, d = C / 2 + 0.003, M = (rx, ry, x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeRotationX(rx))
    const at = [[up, M(0, 0, 0, d, 0)], [(up + 1) % 6, M(q, 0, 0, 0, d)], [r, M(q, q, d, 0, 0)], [l2, M(q, -q, -d, 0, 0)], [bk, M(q, Math.PI, 0, 0, -d)], [(up + 3) % 6, M(2 * q, 0, 0, -d, 0)]]
    const P = [], N = [], U = [], base = flat4.index ? flat4.toNonIndexed() : flat4
    for (const [f, m] of at) { const g1 = base.clone().applyMatrix4(m), u = g1.attributes.uv; P.push(...g1.attributes.position.array); N.push(...g1.attributes.normal.array); for (let i = 0; i < u.count; i++) U.push(((f % 3) + u.getX(i)) / 3, 1 - (Math.floor(f / 3) + 1 - u.getY(i)) / 2) }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return (skins[up] = o)
  }
  const cubes = []
  function makeCubes() {
    range(12).forEach((c) => {
      const tone = TONES[c % 6], m = OFM.cube(null, C, tone), one = m.children[1].geometry; m.remove(m.children[2]); m.userData.one = one; m.children[1].position.set(0, 0, 0); m.children[1].geometry = skin(one, 0); m.children[1].material.map = cubeTex(c)
      const home = V3(-1.75 + (c % 6) * 0.98, C / 2, 2.78 + Math.floor(c / 6) * 0.98)
      m.userData = { click: 'cube', c, tone, one, face: 0, slot: -1, fixed: false, home, fly: 0, busy: false }
      m.position.copy(home); scene.add(m); cubes.push(m); pickables.push(m)
    })
  }
  const faceOf = (c) => D.cubes[set][c][cubes[c].userData.face]
  function topOf(m) { const u = m.userData, q = m.children[1]; q.geometry = skin(u.one, u.face); q.material.map = cubeTex(u.c); q.material.needsUpdate = true }
  function turnTo(c, f) {
    const m = cubes[c], u = m.userData; if (u.face === f) return
    u.face = f; tween(0.3, (k) => { m.rotation.x = k < 0.5 ? -k * Math.PI : (1 - k) * Math.PI; if (k >= 0.5) topOf(m) }, () => { m.rotation.x = 0; topOf(m) })
  }
  function flyTo(m, to) {
    const u = m.userData, from = m.position.clone(), my = ++u.fly; u.busy = true
    tween(0.5, (k) => { if (u.fly === my) OFM.dropPath(from, to, k, m.position) }, () => { if (u.fly === my) { u.busy = false; m.position.copy(to) } })
  }
  function rest() { // a picked cube stands a little higher than the others
    cubes.forEach((m) => { const u = m.userData; if (u.slot < 0 && !u.busy) m.position.y = u.home.y + (S.sel === u.c ? 0.26 : hover === m && building() ? 0.1 : 0) })
    if (building()) { const nx = nextSlot(); S.slots.forEach((s, k) => setLed(k, k === nx ? 'next' : '')) }
  }
  function clearBlocks() {
    S.sel = -1; S.want = -1; S.slots = []; ledAll(''); use = '' // before a question all four signs are clear
    cubes.forEach((m) => { const u = m.userData; u.fixed = false; if (u.slot >= 0) { u.slot = -1; flyTo(m, u.home) } topOf(m) })
  }
  function setBlocks(it) {
    const p = Array.from(it.PATTERN); buildChain(p.length); set = use = it.set
    cubes.forEach((m) => { m.userData.face = Math.floor(Math.random() * 6) })
    S.slots = p.map(() => ({ c: -1 }))
    if (it.plan) p.forEach((q, k) => { if (q === '_') return; const [c, f] = it.plan[k]; cubes[c].userData.face = f; cubes[c].userData.fixed = true; put(c, k) }) // letters that are given
    if (G.on) { G.plan = solve(p.map((_, k) => Array.from(it.ANSWER)[k].toLowerCase())); G.plan.forEach(([c, f]) => { cubes[c].userData.face = f }) } // the guide: the right sides are on top already
    cubes.forEach(topOf)
  }
  // one different cube for every sign
  function solve(want, used = []) { if (used.length === want.length) return used; for (let c = 0; c < 12; c++) { const f = D.cubes[set][c].indexOf(want[used.length]); if (f < 0 || used.some((u) => u[0] === c)) continue; const r = solve(want, [...used, [c, f]]); if (r) return r } return null }
  const nextSlot = () => (S.want >= 0 && S.slots[S.want] && S.slots[S.want].c < 0 ? S.want : S.slots.findIndex((s) => s.c < 0))
  function put(c, k) { const m = cubes[c]; S.slots[k] = { c }; m.userData.slot = k; S.sel = -1; S.want = -1; flyTo(m, slotPos(k)) }
  function takeOut(k) {
    const s = S.slots[k]; if (!s || s.c < 0) return
    const m = cubes[s.c]; if (m.userData.fixed) return toast('This one is given. It stays in its slot.')
    S.slots[k] = { c: -1 }; S.want = -1; m.userData.slot = -1; flyTo(m, m.userData.home); show()
  }
  const cannot = () => toast('The blocks are for the questions where you build.')
  function tapCube(c) {
    if (!building()) return cannot()
    if (G.on) { const w = wanted(); return w && w[0] === c ? tapFace(...w) : guidePress('') }
    const u = cubes[c].userData; if (u.slot >= 0) return takeOut(u.slot)
    if (S.sel === c) turnTo(c, (u.face + 1) % 6); else S.sel = c
    show()
  }
  function tapSlot(k) {
    if (!building()) return cannot()
    if (G.on) return guidePress('')
    if (S.slots[k].c >= 0) return takeOut(k)
    if (S.sel >= 0) put(S.sel, k); else S.want = k
    show()
  }
  function tapFace(c, f) { // from the list of all faces: turn the cube and put it in
    if (!building()) return cannot()
    if (G.on) { const w = wanted(); if (!w || w[0] !== c || w[1] !== f) return guidePress('') }
    const u = cubes[c].userData; if (u.slot >= 0) return toast('This cube is in a slot already. One cube works only once.')
    const k = nextSlot(); if (k < 0) return toast('All slots are full. Press OK, or take a block out.')
    turnTo(c, f); put(c, k); show()
  }

  // ---------- the guide in 3D: a ring blinks round the key or the cube ----------
  const ringTex = (() => { const v = document.createElement('canvas'); v.width = v.height = 128; const x = v.getContext('2d'); x.lineWidth = 17; x.strokeStyle = '#fff'; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke(); x.lineWidth = 10; x.strokeStyle = '#e2541b'; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke(); return new THREE.CanvasTexture(v) })()
  const rings = range(3).map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, depthTest: false, transparent: true })); s.visible = false; s.renderOrder = 99; scene.add(s); return s })
  function halo(names, w) { rings.forEach((s, k) => { const o = w && !k ? cubes[w[0]] : !w && KEYS[names[k]]; s.userData.o = o || null; s.userData.size = w ? 1.25 : 0.74; s.visible = !!o }) }
  function haloTick(n) { const k = calm ? 0.5 : 0.5 + 0.5 * Math.sin(n / 190); rings.forEach((s) => { if (!s.visible) return; s.userData.o.getWorldPosition(s.position); s.scale.setScalar(s.userData.size * (0.94 + 0.16 * k)); s.material.opacity = calm ? 1 : 0.35 + 0.65 * k }) }

  // ---------- tweens and camera ----------
  const tweens = [], ease = (k) => (k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2)
  function tween(dur, fn, done) { if (calm) { fn(1); done && done(); return } tweens.push({ t0: performance.now(), dur: dur * 1000, fn, done }) }
  function animKey(n) { const k = KEYS[n]; if (k) tween(0.22, (q) => { k.position.y = k.userData.y0 - k.userData.travel * Math.sin(Math.PI * q) }) }
  const VW = (tgt, dir, w, h) => ({ tgt: V3(...tgt), dir: V3(...dir).normalize(), w, h })
  const VIEWS = {
    home: VW([-1.0, 0.95, 0.4], [0.02, 0.56, 0.83], 5.6, 3.6),
    read: VW([-1.12, 1.22, -0.45], [0.0, 0.44, 0.9], 4.2, 2.75),
    build: VW([-0.42, 1.08, 0.6], [0.02, 0.62, 0.78], 4.75, 3.5),
    focus: VW([0, 0, 0], [0, Math.cos(TILT), Math.sin(TILT)], 2.2, 1.42),
  }
  VIEWS.focus.tgt.copy(SCREEN_AT)
  const narrow = () => stage.clientWidth < 640
  const viewName = () => (S.mode === 'off' ? 'home' : narrow() ? 'focus' : S.mode === 'day' && isBuild(item()) ? 'build' : 'read')
  function camTo(name, now) {
    curView = name; const v = VIEWS[name], vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), far = clamp(Math.max(v.w / (vt * camera.aspect), v.h / vt) * 1.04, controls.minDistance, controls.maxDistance), pos = v.tgt.clone().addScaledVector(v.dir, far)
    if (now || calm) { camTween = null; camera.position.copy(pos); controls.target.copy(v.tgt); controls.update(); return }
    camTween = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: pos, q1: v.tgt.clone() }
  }
  function view() { if (!userMoved && viewName() !== curView) camTo(viewName()) }

  // ---------- drawing the screen ----------
  const PAPER = '#f3f2ee', INK = '#17191e', GREY = '#6d727c', LINE = '#c9ccd3', SOFT = '#e2e5ea', BLUE = '#2f6bf5', GREEN = '#12a06e', ORANGE = '#d8662a'
  const SW = 60, X0 = 88, X1 = 996, FW = X1 - X0
  const F = (w, s) => `${w} ${s}px Inter, "fufu ka", "fufu hi", sans-serif`, K = (w, s) => `${w} ${s}px Fredoka, "fufu ka", "fufu hi", sans-serif`
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
  function linesOf(s, w) { const out = []; let ln = ''; for (const q of String(s).split(/\s+/)) { const n = ln ? ln + ' ' + q : q; if (ln && g.measureText(n).width > w) { out.push(ln); ln = q } else ln = n } if (ln) out.push(ln); return out }
  // the biggest size at which the text fits the box; draws it and returns its height
  function text(s, x, y, w, h, o = {}) {
    const fam = o.fam || F, lead = 1.32; let z = o.size || 40, L
    for (; ; z -= 2) { g.font = fam(o.weight || 600, z); L = linesOf(s, w); if ((L.length * z * lead <= h && L.every((q) => g.measureText(q).width <= w)) || z <= 16) break }
    const lh = z * lead, all = L.length * lh, y0 = o.mid ? y + (h - all) / 2 : y
    g.textAlign = o.align || 'left'; g.textBaseline = 'middle'; g.fillStyle = o.color || INK
    const ax = o.align === 'center' ? x + w / 2 : o.align === 'right' ? x + w : x
    L.forEach((q, i) => g.fillText(q, ax, y0 + lh * (i + 0.5) + z * 0.03)); return all
  }
  function dots(x, cy, n, c = INK) { const w = 30 + n * 14; g.fillStyle = c; rr(x, cy - 19, w, 38, 12); g.fill(); g.fillStyle = '#fff'; for (let d = 0; d < n; d++) { g.beginPath(); g.arc(x + w / 2 + (d - (n - 1) / 2) * 14, cy, 4.8, 0, 7); g.fill() } return w }
  function box(x, y, w, h, on, r = 14) { g.fillStyle = on ? SOFT : '#fff'; rr(x, y, w, h, r); g.fill(); g.lineWidth = on ? 4 : 2; g.strokeStyle = on ? INK : LINE; g.stroke() }
  function picture(f, x, y, w, h) { const im = pic(f); if (!im.complete || !im.naturalWidth) return; const k = Math.min(w / im.naturalWidth, h / im.naturalHeight), a = im.naturalWidth * k, b = im.naturalHeight * k; g.globalCompositeOperation = h < 600 ? 'multiply' : 'source-over'; g.drawImage(im, x + (w - a) / 2, y + (h - b) / 2, a, b); g.globalCompositeOperation = 'source-over' } // white paper of a drawing takes the colour of the page
  function corners(back, next) {
    g.textBaseline = 'middle'; g.fillStyle = GREY; g.strokeStyle = GREY; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'
    const chev = (x, s, c) => { g.strokeStyle = c; g.beginPath(); g.moveTo(x, 602); g.lineTo(x + 9 * s, 613); g.lineTo(x, 624); g.stroke() }
    if (back) chev(X0 + 10, -1, GREY)
    if (next) chev(X1 - 10, 1, next === 'on' ? BLUE : LINE)
  }
  function strip() { // the narrow column on the left: battery, wifi, thinking, turn, verdict
    g.fillStyle = '#e8e6df'; g.fillRect(0, 0, SW, H); g.fillStyle = LINE; g.fillRect(SW - 2, 0, 2, H)
    g.strokeStyle = GREY; g.lineWidth = 3; g.lineCap = 'butt'; g.strokeRect(14, 24, 28, 16); g.fillStyle = GREY; g.fillRect(42, 28, 4, 8); g.fillRect(18, 28, 17, 8)
    g.lineCap = 'round'; for (const r of [7, 14, 21]) { g.beginPath(); g.arc(29, 88, r, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke() }
    g.beginPath(); g.arc(29, 88, 2.5, 0, 7); g.fill()
    if (S.think) for (let k = 0; k < 3; k++) { g.fillStyle = Math.floor(performance.now() / 180) % 3 === k ? INK : GREY; g.beginPath(); g.arc(17 + k * 12, 140, 4.5, 0, 7); g.fill() }
    if (S.paused) { g.fillStyle = BLUE; rr(9, 158, 40, 34, 10); g.fill(); g.fillStyle = '#fff'; g.fillRect(21, 166, 5, 18); g.fillRect(32, 166, 5, 18) }
    if (S.mode !== 'day') return
    const it = item()
    if (S.kids > 1 && it.type !== 'ssv') {
      const who = isEach(it) ? it.n - 1 : -1
      for (let k = 0; k < S.kids; k++) { g.beginPath(); g.arc(29, 210 + k * 30, 10, 0, 7); const on = who < 0 || who === k; g.fillStyle = on ? LCOL[k] : '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = on ? INK : LINE; g.stroke() }
      if (who >= 0) { g.fillStyle = INK; g.font = F(800, 34); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(who + 1, 29, 210 + S.kids * 30 + 16) }
    }
    if (S.verdict) {
      const y = 560; g.fillStyle = S.verdict === 'right' ? GREEN : S.verdict === 'again' ? ORANGE : GREY; rr(6, y - 25, 46, 50, 12); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.beginPath()
      if (S.verdict === 'right') { g.moveTo(18, y + 1); g.lineTo(26, y + 9); g.lineTo(40, y - 9) }
      else if (S.verdict === 'again') { g.arc(29, y, 12, -0.4, Math.PI * 1.5); g.moveTo(29, y - 12); g.lineTo(37, y - 17); g.moveTo(29, y - 12); g.lineTo(36, y - 5) }
      else { g.arc(29, y, 13, 0, 7); g.moveTo(29, y - 7); g.lineTo(29, y); g.lineTo(35, y + 4) }
      g.stroke()
    }
  }
  function paint() {
    g.save(); g.lineCap = g.lineJoin = 'round'
    if (S.mode === 'off') { const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#1d2027'); q.addColorStop(1, '#0c0e11'); g.fillStyle = q; g.fillRect(0, 0, W, H) }
    else {
      g.fillStyle = PAPER; g.fillRect(0, 0, W, H)
      if (S.mode === 'boot') { g.font = F(800, 170); g.textBaseline = 'middle'; const w = g.measureText('fu').width * 0.97; g.textAlign = 'left'; g.fillStyle = INK; g.fillText('fu', W / 2 - w, 300); g.fillStyle = BLUE; g.fillText('fu', W / 2, 300); if (S.boot) { g.fillStyle = INK; rr(W / 2 - 90, 430, 180, 10, 5); g.fill() } }
      else if (S.mode === 'day' && item().type === 'ssv') pageStory()
      else { strip(); ({ menu: pageMenu, sample: pageSample, day: pageDay, leave: pageLeave, end: pageEnd, score: pageScore, review: pageReview })[S.mode]() }
    }
    g.restore(); stex.needsUpdate = true
  }
  function pageMenu() {
    text(menuTitle(), X0, 26, FW, 72, { size: 46, weight: 700, mid: true })
    const L = menuItems(), p0 = Math.floor(S.at / 4) * 4
    for (let k = 0; k < 4 && p0 + k < L.length; k++) {
      const y = 118 + k * 112, on = p0 + k === S.at; box(X0, y, FW - (L.length > 4 ? 34 : 0), 96, on)
      if (G.on && ROW[G.n] === p0 + k && (calm || Math.floor(performance.now() / 450) % 2)) { g.lineWidth = 7; g.strokeStyle = ORANGE; g.stroke() } // the wanted line blinks
      const w = dots(X0 + 20, y + 48, k + 1), star = L[p0 + k].startsWith('★ '); let x = X0 + 44 + w
      if (star) { g.fillStyle = ORANGE; g.font = F(700, 40); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('★', x, y + 49); x += 54 }
      const [a, b] = L[p0 + k].replace('★ ', '').split('\t')
      if (b) { x = X0 + 192; text(a, x, y, 292, 96, { size: 33, weight: 700, mid: true }); text(b, x + 308, y, X1 - 50 - x - 308, 96, { size: 33, weight: 500, mid: true }) } else text(a, x, y, X1 - 60 - x, 96, { size: 42, mid: true })
    }
    if (L.length > 4) { const pages = Math.ceil(L.length / 4), h = 432 / pages; g.fillStyle = SOFT; rr(X1 - 14, 118, 12, 432, 6); g.fill(); g.fillStyle = INK; rr(X1 - 14, 118 + (p0 / 4) * h, 12, h, 6); g.fill() }
    corners(S.menu !== 'lang')
  }
  function pageSample() { if (S.note) { text(S.note, X0 + 40, 60, FW - 80, 460, { size: 54, weight: 700, align: 'center', mid: true }); return corners(true) } g.fillStyle = ORANGE; g.font = F(700, 120); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', (X0 + X1) / 2, 180); text(t().sample, X0 + 40, 270, FW - 80, 220, { size: 50, weight: 700, align: 'center' }); corners(true) }
  function pageStory() {
    const it = item(), f = it.pics[Math.max(0, S.pic)][1]; g.fillStyle = '#17191e'; g.fillRect(0, 0, W, H); picture(fileOf(f), 0, 0, W, 600)
    const end = au.duration > 1 && S.ph === 'story' && !S.held ? au.duration : 0, k = S.ph === 'told' ? 1 : end ? au.currentTime / end : 0
    g.fillStyle = '#4b505b'; rr(70, 615, 880, 10, 5); g.fill(); g.fillStyle = '#fff'; rr(70, 615, Math.max(10, 880 * k), 10, 5); g.fill()
    g.fillStyle = '#fff'; if (S.ph === 'told') { g.beginPath(); g.arc(35, 620, 9, 0, 7); g.fill() } else if (S.paused || S.held) { g.beginPath(); g.moveTo(27, 608); g.lineTo(47, 620); g.lineTo(27, 632); g.fill() } else { g.fillRect(27, 609, 7, 22); g.fillRect(40, 609, 7, 22) }
    if (S.ph === 'told' || S.i < S.far) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(980, 609); g.lineTo(992, 620); g.lineTo(980, 631); g.stroke() }
    if (S.paused || S.held) { g.fillStyle = 'rgba(16,18,23,.55)'; g.beginPath(); g.arc(512, 300, 74, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(490, 262); g.lineTo(552, 300); g.lineTo(490, 338); g.fill() }
  }
  function chip(s, right, y, c) { g.font = F(700, 24); const w = g.measureText(s).width + 32; g.fillStyle = c; rr(right - w, y, w, 42, 21); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, right - w / 2, y + 22); return w }
  function pageDay() {
    const it = item()
    if (S.ph === 'answer') { pageAnswer(it); return corners(true, 'on') }
    const say = it.type === 'speakeach', live = S.ph === 'listen'
    const q = say ? 0 : text(it.QUESTION, X0, 24, FW, 156, { size: 44, weight: 700 }), top = 24 + q + 16, bottom = S.test || isBuild(it) ? 580 : 508
    if (it.type === 'mcq') {
      const pw = it.IMAGE ? 400 : 0, h = Math.min(104, (bottom - top - 30) / 4)
      if (pw) picture(fileOf(it.IMAGE), X1 - pw + 16, top, pw - 16, bottom - top)
      it.opts.forEach((o, k) => { const y = top + k * (h + 10); box(X0, y, FW - pw, h, S.pick === k); const w = dots(X0 + 16, y + h / 2, k + 1); text(nice(o), X0 + 36 + w, y, FW - pw - w - 54, h, { size: 40, mid: true }) })
    }
    if (it.type === 'match') pairs(it, S.links, top, bottom, S.ph === 'ask')
    if (isBuild(it)) {
      let y = top; if (it.IMAGE) { picture(fileOf(it.IMAGE), X0, top, FW, 230); y = top + 230 }
      const p = Array.from(it.PATTERN), s = Math.min(120, (FW - (p.length - 1) * 16) / p.length), x = X0 + (FW - p.length * s - (p.length - 1) * 16) / 2, yy = y + (570 - y - s) / 2
      p.forEach((c, k) => { const xx = x + k * (s + 16); if (c === '_') { g.lineWidth = 4; g.strokeStyle = GREY; g.setLineDash([12, 10]); rr(xx, yy, s, s, 18); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.setLineDash([]) } else { box(xx, yy, s, s, false, 18); sign(c, xx, yy, s) } })
    }
    if (say) {
      text(nice(it.PROMPT), X0, 40, FW, 250, { size: 170, weight: 600, align: 'center', mid: true })
      const cx = (X0 + X1) / 2, cy = live ? 390 : 400; g.fillStyle = live ? BLUE : SOFT; g.beginPath(); g.arc(cx, cy, 62, 0, 7); g.fill()
      g.strokeStyle = g.fillStyle = live ? '#fff' : GREY; g.lineWidth = 7; rr(cx - 13, cy - 36, 26, 46, 13); g.fill(); g.beginPath(); g.arc(cx, cy - 6, 25, 0.25, Math.PI - 0.25); g.stroke(); g.beginPath(); g.moveTo(cx, cy + 20); g.lineTo(cx, cy + 36); g.stroke()
      if (live) { g.fillStyle = '#fdeedd'; rr(X0 + 10, 482, FW - 20, 92, 18); g.fill(); g.strokeStyle = ORANGE; g.lineWidth = 4; g.stroke(); text('Demo: the mic is off. Choose what the learner says.', X0 + 20, 482, FW - 40, 92, { size: 32, weight: 700, align: 'center', mid: true }) }
      text(live ? '' : S.ph === 'check' ? t().check : S.ph === 'said' ? (S.given[S.i] ? t().yes : t().no) : '', X0, 484, FW, 56, { size: 34, align: 'center', mid: true })
      if (!live) chip(t().demo, cx + 362, cy - 21, ORANGE)
    }
    if (S.clue) { g.fillStyle = '#fdeedd'; rr(X0, 520, FW, 66, 14); g.fill(); g.strokeStyle = ORANGE; g.lineWidth = 2.5; g.stroke(); g.fillStyle = ORANGE; g.beginPath(); g.arc(X0 + 36, 553, 18, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = F(800, 26); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', X0 + 36, 554); text(it.HINT, X0 + 70, 520, FW - 90, 66, { size: 30, mid: true }) }
    if (S.test) { g.font = F(600, 24); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = S.given[S.i] ? INK : GREY; g.fillText(`${S.i + 1} / ${S.items.length}   ·   ${S.given[S.i] ? '● ' + t().yes : '○ ' + t().no}`, (X0 + X1) / 2, 613) }
    corners(true, S.test || S.i < S.far ? 'on' : 'off')
  }
  function sign(c, x, y, s) { g.fillStyle = INK; const ind = isMark(c) || /[\u0900-\u0cff]/.test(c); g.font = ind ? `700 ${s * 0.55}px "fufu ka", "fufu hi", sans-serif` : K(700, s * 0.66); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nice(alone(c)), x + s / 2, y + s / 2 + s * 0.04) }
  function pairs(it, links, top, bottom, live, truth) {
    const gap = 10, h = (bottom - top - gap * 3 - (truth ? 0 : 58)) / 4, lw = 356, rw = 402, rx = X1 - rw, act = live ? links.indexOf(-1) : -1
    it.left.forEach((s, k) => { const y = top + k * (h + gap); box(X0, y, lw, h, k === act); text(nice(s), X0 + 18, y, lw - 36, h, { size: 34, mid: true }) })
    it.right.forEach((s, k) => { const y = top + k * (h + gap); box(rx, y, rw, h, live && S.cur === k); text(nice(s), rx + 24, y, rw - 40, h, { size: 34, mid: true }) })
    links.forEach((r, l) => { if (r < 0) return; const a = [X0 + lw, top + l * (h + gap) + h / 2], b = [rx, top + r * (h + gap) + h / 2]; g.strokeStyle = truth ? GREEN : PAIR[l]; g.lineWidth = 6; if (truth) g.setLineDash([14, 10]); g.beginPath(); g.moveTo(...a); g.bezierCurveTo(a[0] + 50, a[1], b[0] - 50, b[1], ...b); g.stroke(); g.setLineDash([]); g.fillStyle = truth ? GREEN : PAIR[l]; for (const p of [a, b]) { g.beginPath(); g.arc(...p, 9, 0, 7); g.fill() } })
    if (!truth) { const full = !links.includes(-1), on = live && S.cur === 4, y = bottom - 48, x = (X0 + X1) / 2 - 150; g.fillStyle = on ? INK : '#fff'; rr(x, y, 300, 48, 24); g.fill(); g.lineWidth = 2; g.strokeStyle = full ? INK : LINE; g.stroke(); text(t().send, x, y, 300, 48, { size: 28, weight: 700, align: 'center', mid: true, color: on ? '#fff' : full ? INK : LINE }) }
  }
  function pageAnswer(it) {
    if (it.type === 'match') { const q = text(it.QUESTION, X0, 24, FW, 110, { size: 44, weight: 700 }); return pairs(it, it.ok, 24 + q + 18, 580, false, true) }
    const big = it.type === 'mcq' ? it.opts[it.ok] : it.ANSWER, short = big.length < 12
    if (it.type === 'mcq') {
      const im = it.IMAGE ? 210 : 0; if (im) picture(fileOf(it.IMAGE), X0, 30, FW, 200)
      text(nice(big), X0, 40 + im, FW, 280 - im * 0.6, { size: short ? 130 : 66, weight: 600, align: 'center', mid: true, color: GREEN })
      text(nice(it.EXPLANATION), X0 + 30, 380, FW - 60, 180, { size: 38, align: 'center', color: INK, weight: 500 })
    } else {
      const im = it.IMAGE ? 270 : 0; if (im) picture(fileOf(it.IMAGE), X0, 30, FW, 260)
      text(nice(big), X0, 60 + im, FW, 460 - im, { size: im ? 130 : 190, weight: 600, align: 'center', mid: true, color: GREEN })
    }
  }
  function pageLeave() { text(t().leave, X0, 90, FW, 120, { size: 60, weight: 700, align: 'center', mid: true });[t().leaveY, t().leaveN].forEach((s, k) => { const y = 260 + k * 120; box(X0 + 130, y, FW - 260, 100, false); const w = dots(X0 + 152, y + 50, k + 1); text(s, X0 + 180 + w, y, FW - 340 - w, 100, { size: 42, mid: true }) }) }
  function pageEnd() { g.fillStyle = GREEN; const cx = (X0 + X1) / 2; g.beginPath(); g.arc(cx, 200, 80, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.moveTo(cx - 36, 202); g.lineTo(cx - 8, 230); g.lineTo(cx + 40, 172); g.stroke(); text(t().dayEnd, X0 + 30, 320, FW - 60, 200, { size: 54, weight: 700, align: 'center' }); corners(true, 'on') }
  function pageScore() {
    const m = marks(); text(t().testEnd, X0, 50, FW, 80, { size: 50, weight: 700, align: 'center', mid: true })
    text(t().score(m.right, m.n), X0, 170, FW, 190, { size: 130, weight: 600, align: 'center', mid: true, color: BLUE })
    if (m.blank) text(`${t().no}: ${m.blank}`, X0, 390, FW, 60, { size: 36, align: 'center', mid: true, color: GREY })
    text(t().see + '  ›', X0, 480, FW, 60, { size: 32, align: 'center', mid: true, color: INK }); corners(false, 'on')
  }
  function pageReview() {
    const it = S.items[S.review], gv = S.given[S.review], q = text(it.QUESTION, X0, 24, FW, 150, { size: 38, weight: 700 }), top = 24 + q + 20
    const mark = (ok, x, y) => { g.fillStyle = ok ? GREEN : ORANGE; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); if (ok) { g.moveTo(x - 8, y + 1); g.lineTo(x - 2, y + 7); g.lineTo(x + 9, y - 6) } else { g.moveTo(x - 7, y - 7); g.lineTo(x + 7, y + 7); g.moveTo(x + 7, y - 7); g.lineTo(x - 7, y + 7) } g.stroke() }
    if (it.type === 'match') {
      const c = [X0, X0 + 300, X0 + 620], w = 280, h = (570 - top - 40) / 4; text(t().given, c[1], top, w, 34, { size: 24, color: GREY }); text(t().right, c[2], top, w, 34, { size: 24, color: GREY })
      it.left.forEach((s, k) => { const y = top + 40 + k * h, mine = gv ? it.right[gv.v[k]] : '–', ok = gv && gv.v[k] === it.ok[k]; g.fillStyle = LINE; g.fillRect(X0, y, FW, 2); text(nice(s), c[0], y, w - 10, h, { size: 28, mid: true }); text(nice(mine), c[1] + (gv ? 48 : 0), y, w - 56, h, { size: 28, mid: true, weight: 500 }); if (gv) mark(ok, c[1] + 20, y + h / 2); text(nice(it.right[it.ok[k]]), c[2], y, w, h, { size: 28, mid: true, color: GREEN }) })
    } else {
      const mine = gv ? (it.type === 'mcq' ? it.opts[gv.v] : /^[a-z]+$/.test(gv.v) ? gv.v.toUpperCase() : gv.v) : t().no, right = it.type === 'mcq' ? it.opts[it.ok] : it.ANSWER, h = (570 - top - 24) / 2
      ;[[t().given, mine, gv && !gv.ok ? ORANGE : INK], [t().right, right, GREEN]].forEach(([a, b, c], k) => { const y = top + k * (h + 20); box(X0, y, FW, h, false); text(a, X0 + 24, y + 12, FW - 100, 36, { size: 26, color: GREY }); text(nice(b), X0 + 24, y + 48, FW - 110, h - 60, { size: 60, weight: 600, mid: true, color: gv || k ? c : GREY }); if (!k && gv) mark(gv.ok, X1 - 44, y + h / 2) })
    }
    g.font = F(600, 24); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = GREY; g.fillText(`${S.review + 1} / ${S.items.length}`, (X0 + X1) / 2, 613); corners(true, 'on')
  }

  // ---------- the panel ----------
  const KIND = { ssv: 'The story', mcq: 'Pick one answer', match: 'Match the pairs', buildeach: 'Build a word', buildgroup: 'Build together', speakeach: 'Say it aloud' }
  function now() {
    const it = S.mode === 'day' ? item() : null
    switch (S.mode) {
      case 'off': return S.start ? ['Try fufu', 'Guide me shows one lesson step by step. Play freely opens all the days.'] : ['Switch fufu on', 'Press the red power button above the screen, on the desk or here.']
      case 'boot': return ['fufu is starting', 'One moment.']
      case 'menu': return [{ lang: 'Choose a language', kids: 'How many learners?', mode: 'Course or test?', subj: 'Choose the subject', ch: 'Choose a chapter', day: 'Choose a day' }[S.menu], { lang: 'Press a dot button: one dot for the first line, two dots for the second line.', kids: 'One to four learners share one fufu. Each one gets a turn.', mode: 'In the course fufu helps after a wrong answer. In a test fufu says nothing until the end.', subj: 'This sample has Phonics Spiral 1.', ch: 'The sample is in Chapter 1. ▲ ▼ show more chapters.', day: S.ch ? 'This chapter has no lessons in the sample. Chapter 1 has them.' : 'A concept takes a few days: learn, practice, recap. Open a day with the star ★. ▲ ▼ show more days.' }[S.menu]]
      case 'sample': return S.note ? [DAYS[S.day].c, S.day === 1 ? 'Press Back to see the days, then open Day 3.' : 'Press Back to see the days.'] : ['A sample', 'Only Chapter 1 has content. Press Back, choose Chapter 1 and open a day with the ★.']
      case 'leave': return ['Leave the test?', 'One dot: leave and see the score. Two dots: carry on.']
      case 'end': return ['The day is finished', S.day < 3 ? 'Press ▶ to go back to the days, then open the next one.' : 'Press ▶ to go back to the days. Try another language or the test next.']
      case 'score': return ['The score', 'Press ▶ to look at every answer.']
      case 'review': return [`Answer ${S.review + 1} of ${S.items.length}`, 'What was given, and the right answer. ▶ for the next one.']
    }
    const who = S.kids > 1 ? (isEach(it) ? `Learner ${it.n}: ` : it.type === 'ssv' ? '' : 'Everyone: ') : ''
    if (it.type === 'ssv') return [KIND.ssv, S.ph === 'told' ? 'The story is over. Press ▶ for the first question.' : S.paused ? 'Paused. Press Play/Pause to go on.' : 'Listen and look. Play/Pause stops the story and starts it again.']
    if (S.ph === 'answer') return ['The answer', 'fufu shows it and says it. Press ▶ when everyone is ready.']
    if (S.verdict === 'again' && S.ph === 'judge') return ['Try again', 'A second and a third try are fine.']
    if (S.unheard) return ['Not heard', 'fufu heard nothing. It asks the question again.']
    if (S.ph === 'judge') return [S.verdict === 'right' ? 'Right!' : 'fufu is checking', S.verdict === 'later' ? 'fufu will show the answer now.' : '']
    const again = !S.test && S.tries ? ` Try ${S.tries + 1} of ${TRIES}.` : '', done = S.test && S.given[S.i] ? ' Answered. You can change it, or press ▶.' : ''
    return [who + KIND[it.type], ({
      mcq: 'Press a dot button, then OK.', match: 'The marked one on the left is waiting. ▲ ▼ move on the right side, OK makes the pair. Then press OK on Check.',
      buildeach: 'Put blocks in the slots, then press OK.', buildgroup: 'Put blocks in the slots, then press OK.',
      speakeach: S.ph === 'listen' ? 'The mic is off in this demo. Choose below what the learner says. fufu waits for you.' : S.ph === 'check' ? 'fufu checks what it heard.' : S.ph === 'said' ? 'Press OK to say it again, or ▶ for the next one.' : 'First listen to the question. Then choose what the learner says.',
    })[it.type] + again + done]
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const four = (c, f) => `<span class="q" aria-hidden="true">${KINDS4.map((st) => `<b class="${st}${st === set ? ' on' : ''}${isMark(D.cubes[st][c][f]) ? ' mk' : ''}">${esc(alone(D.cubes[st][c][f]))}</b>`).join('')}</span>` // the four signs of one side
  let lastCtx = ''
  function ctx() {
    if (S.mode === 'off' && !S.start && !G.on) return '<div class="row"><button class="b" data-g="guide">Guide me</button></div>'
    if (S.mode !== 'day') return ''
    const it = item()
    if (it.type === 'ssv' && S.ph === 'story' && !G.on) return `<div class="row"><button class="b pri" data-a="pause">${S.paused ? '▶ Go on' : '❚❚ Pause'}</button><button class="b" data-a="skip">Skip the story</button></div>`
    if (S.ph === 'listen') return `<p class="small"><span class="tagd">Demo</span> The mic is off. Choose what the learner says.</p><div class="row says"><button class="b" data-a="say-right">Right answer: <span lang="${S.lang}">“${esc(nice(it.ANSWER))}”</span></button><button class="b" data-a="say-wrong">Wrong answer: <span lang="${S.lang}">“${esc(wrongWord(it))}”</span></button><button class="b" data-a="say-none">Say nothing</button></div>`
    if (!building()) return ''
    const st = set, slots = S.slots.map((s, k) => `<button class="slot${s.c < 0 ? ' empty' : ''}${k === nextSlot() ? ' next' : ''}" data-slot="${k}" aria-label="Slot ${k + 1}${s.c < 0 ? ', empty' : ', ' + esc(faceOf(s.c))}" ${s.c < 0 ? '' : `style="--tone:${cubes[s.c].userData.tone}"`}>${s.c < 0 ? '' : four(s.c, cubes[s.c].userData.face)}${s.c >= 0 && cubes[s.c].userData.fixed ? '<i>given</i>' : ''}</button>`).join('')
    const list = cubes.map((m, c) => { const u = m.userData; return `<div class="cube${u.slot >= 0 ? ' used' : ''}" style="--tone:${u.tone}${G.on && G.plan.some((q) => q[0] === c) ? ';order:-1' : ''}">${D.cubes[st][c].map((s, f) => `<button data-c="${c}" data-f="${f}" aria-label="Cube ${c + 1}, ${esc(s)}"${u.slot >= 0 ? ' disabled' : ''}${f === u.face ? ' class="top"' : ''}>${four(c, f)}</button>`).join('')}</div>` }).join('')
    return `<div class="slots set-${st}">${slots}<button class="b pri" data-a="ok">OK</button></div><p class="small">12 cubes, 6 sides each. Every side has a Kannada, a Hindi, an English and a Maths sign; the bright one counts now. Press a side: the cube turns and goes into the slot. Press a slot to take it out.</p><div class="faces set-${st}">${list}</div>`
  }
  function show() {
    rest(); paint()
    const [h, p] = now(), it = S.mode === 'day' ? item() : null
    $('now').innerHTML = `<small>${it ? `${S.test ? 'Test' : 'Course'} · Day ${S.day + 1} · ${S.i + 1} of ${S.items.length}` : 'fufu sample day'}</small><h2>${esc(h)}</h2><p>${esc(p)}</p>`
    const c = ctx(); if (c !== lastCtx) { lastCtx = c; const keep = document.activeElement && $('ctx').contains(document.activeElement) ? Object.entries(document.activeElement.dataset).map(([k, v]) => `[data-${k}="${v}"]`).join('') : ''; $('ctx').innerHTML = c; $('ctx').hidden = !c; if (keep) { const e = $('ctx').querySelector(keep) || $('ctx').querySelector('[data-a=ok]'); if (e) e.focus({ preventScroll: true }) } }
    // the dot buttons carry the words of the page
    const labels = S.mode === 'menu' ? shortItems().slice(Math.floor(S.at / 4) * 4, Math.floor(S.at / 4) * 4 + 4) : S.mode === 'leave' ? [t().leaveY, t().leaveN] : it && it.type === 'mcq' && S.ph === 'ask' ? it.opts : []
    document.querySelectorAll('#dots button').forEach((b, k) => { b.lastElementChild.textContent = nice(labels[k] || ''); b.classList.toggle('glow', !!it && it.type === 'mcq' && S.pick === k && S.ph === 'ask') })
    // the parts of the day (course only)
    const j = $('jump'); j.hidden = S.mode !== 'day' || S.test || G.on
    if (!j.hidden) $('parts').innerHTML = S.items.map((x, k) => `<button data-i="${k}"${k === S.i ? ' aria-current="true"' : ''}>${k + 1}<span>${{ ssv: 'Story', mcq: 'Pick', match: 'Match', buildeach: 'Build', buildgroup: 'Build', speakeach: 'Say' }[x.type]}</span></button>`).join('')
    document.body.dataset.mode = S.mode
    $('start').hidden = !(S.mode === 'off' && S.start && !G.on)
    showGuide()
  }
  let lastBox = '', lastAim = ''
  function showGuide() {
    const e = $('guide'), n = G.n; e.hidden = !G.on; $('now').hidden = G.on; document.body.classList.toggle('guided', G.on)
    const h = !G.on ? '' : `<div class="gh"><small>Step ${n} of ${STEPS.length}</small>${n < 16 ? '<button class="gs" data-g="stop">Stop the guide</button>' : ''}</div><p>${esc(STEPS[n - 1].text)}</p>${n === 1 ? '<button class="b pri blink" data-g="next">Start</button>' : n === 16 ? '<div class="row"><button class="b pri blink" data-g="free">Play freely</button><button class="b blink" data-g="again">Start again</button></div>' : ''}`
    if (h !== lastBox) { lastBox = h; e.innerHTML = h }
    document.querySelectorAll('aside .blink:not([data-g])').forEach((b) => b.classList.remove('blink'))
    const b = blinks(), w = b[0] === 'cube' ? wanted() : null, aim = !b.length ? [] : w ? [...$('ctx').querySelectorAll(`[data-c="${w[0]}"][data-f="${w[1]}"]`)] : b[0] === 'say' ? [...$('ctx').querySelectorAll('[data-a=say-right]')] : b.flatMap((k) => [...$('ctx').querySelectorAll(`[data-a="${k}"]`), ...$('keys').querySelectorAll(`[data-k="${k}"]`)])
    aim.forEach((q) => q.classList.add('blink'))
    halo(b, w)
    const id = n + b.join() + (w || ''); if (id === lastAim) return; lastAim = id; if (!aim.length) return
    // bring the blinking button under the box
    requestAnimationFrame(() => {
      const box = $('now').parentNode, see = (b.length > 1 ? aim : aim.slice(0, 1)).map((q) => q.getBoundingClientRect()), r = box.getBoundingClientRect(), end = Math.max(...see.map((q) => q.bottom)), roof = e.getBoundingClientRect().bottom + 12, row = w && $('ctx').querySelector('.slots').getBoundingClientRect().top
      const top = row && end - row < r.bottom - roof - 14 ? row : Math.min(...see.map((q) => q.top)) // with the slots above, when there is room
      const by = end > r.bottom - 12 ? Math.min(end - r.bottom + 16, top - roof) : top < roof ? top - roof : 0
      if (Math.abs(by) > 1) box.scrollBy({ top: by, behavior: calm ? 'auto' : 'smooth' })
    })
  }
  let toastT = 0
  function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600) }

  // ---------- clicks, touches, keyboard ----------
  $('keys').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k) })
  $('ctx').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return
    const d = b.dataset; unlock()
    if (d.slot) tapSlot(+d.slot); else if (d.f) tapFace(+d.c, +d.f)
    else if (d.a === 'ok') press('ok'); else if (d.a === 'pause') playPause(); else if (d.a === 'skip') { hush(); S.pic = item().pics.length - 1; S.ph = 'told'; show() }
    else if (d.a) say(d.a.slice(4))
  })
  $('parts').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b && S.mode === 'day') present(+b.dataset.i) })
  $('snd').addEventListener('click', () => { S.sound = !S.sound; au.muted = !S.sound; const b = $('snd'); b.setAttribute('aria-pressed', S.sound); b.setAttribute('aria-label', S.sound ? 'Sound on' : 'Sound off'); b.querySelector('.lbl').textContent = S.sound ? 'Sound on' : 'Sound off'; b.querySelector('.ic').textContent = S.sound ? '🔊' : '🔇' })
  $('view').addEventListener('click', () => { userMoved = false; $('view').hidden = true; camTo(viewName()) })
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G.on && S.paused) return playPause(); if (document.hidden && S.mode === 'day' && S.ph === 'story' && live && !S.paused) playPause() })
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const on = e.target.closest && e.target.closest('button,a,summary')
    const k = /^[1-4]$/.test(e.key) ? 'opt' + (e.key - 1) : { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back', p: 'power', P: 'power', r: 'listen', R: 'listen', '+': 'volup', '-': 'voldown' }[e.key] || (e.key === 'Enter' && !on ? 'ok' : e.key === ' ' && !on ? 'play' : '')
    if (!k || (e.repeat && !/^(up|down)$/.test(k))) return
    e.preventDefault(); press(k)
  })
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null, hover = null
  function hit(e) { const r = cv.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(pickables, true)[0]; let o = h && h.object; while (o && !(o.userData && o.userData.click)) o = o.parent; return o || null }
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY } })
  cv.addEventListener('pointerup', (e) => {
    const far = !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7; down = null; if (far) return
    const o = hit(e); if (!o) return; const u = o.userData
    if (u.click === 'key') press(u.key)
    else { unlock(); if (u.click === 'cube') tapCube(u.c); else if (u.click === 'slot') S.slots.length ? tapSlot(u.slot) : cannot(); else toast('fufu has no touch screen. Use the keypad.') }
  })
  addEventListener('pointermove', (e) => { if (down && !userMoved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) turned() })
  cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const o = hit(e); cv.style.cursor = o && o.userData.click !== 'screen' ? 'pointer' : ''; const c = o && o.userData.click === 'cube' ? o : null; if (hover !== c) { hover = c; rest() } })
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { down = null })
  cv.addEventListener('pointerleave', () => { hover = null; rest() })

  // ---------- size and loop ----------
  let cap = 2, slowT = 0, slowN = 0, lastT = 0, warm = 0, drawn = 0
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(6e6 / (w * h))), cap)); renderer.setSize(w, h, false)
    camera.aspect = w / h; camera.fov = camera.aspect < 1 ? 42 : 32; camera.updateProjectionMatrix(); if (!userMoved) camTo(viewName(), true)
  }
  new ResizeObserver(resize).observe(stage)
  function govern(n) { // a slow device draws fewer pixels
    const dt = lastT ? n - lastT : 0; lastT = n; if (!warm) warm = n + 1500; if (n < warm || !(dt > 0 && dt < 1000)) return
    slowT += dt; if (++slowN < 45) return; const avg = slowT / slowN; slowT = slowN = 0
    if (avg > 40 && cap > 0.75) { cap = Math.max(0.75, Math.min(cap, renderer.getPixelRatio()) - 0.5); resize() }
  }
  const NONE = new THREE.Color(0), GREYL = new THREE.Color(0xd8d0bd)
  function loop(n) {
    requestAnimationFrame(loop); govern(n)
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i], k = Math.min(1, (n - w.t0) / w.dur); w.fn(ease(Math.max(0, k))); if (k >= 1) { tweens.splice(i, 1); w.done && w.done() } }
    if (camTween) { const k = Math.min(1, (n - camTween.t0) / 900), e = ease(Math.max(0, k)); camera.position.lerpVectors(camTween.p0, camTween.p1, e); controls.target.lerpVectors(camTween.q0, camTween.q1, e); if (k >= 1) camTween = null }
    const on = S.mode !== 'off', it = S.mode === 'day' ? item() : null
    if (n - drawn > 110) { drawn = n; if (S.mode === 'day' && S.ph === 'story') storyClock(); else if (S.think || (G.on && S.mode === 'menu' && ROW[G.n] !== undefined && !calm)) paint() }
    haloTick(n)
    lights.forEach((m, k) => { const lit = on && k < S.kids, cur = lit && it && it.type !== 'ssv' && (!isEach(it) || it.n - 1 === k); const c = lit ? new THREE.Color(LCOL[k]) : GREYL; m.material.color.copy(c); m.material.emissive.copy(lit ? c : NONE); m.material.emissiveIntensity = cur ? 0.6 + (calm ? 0 : 0.4 * Math.sin(n / 180)) : lit ? 0.18 : 0 })
    const led = kpM.leds[0].material; led.emissive.setHex(on ? 0xff3b2b : 0); led.emissiveIntensity = on ? 0.9 : 0; led.color.setHex(on ? 0xff5a4a : 0x5a2420)
    { const m = conM.keys.power.children[0].material; m.emissive.set(on ? 0 : '#ff2a1a'); m.emissiveIntensity = on ? 0 : 0.45 * (calm ? 0.5 : 0.5 + 0.5 * Math.sin(n / 260)) }
    controls.update(); renderer.render(scene, camera)
  }

  // ---------- start ----------
  function boot() {
    makeCubes(); buildChain(4); resize(); camTo('home', true); $('load').hidden = true; show(); requestAnimationFrame(loop)
  }
  const spot = (o) => { const v = o.getWorldPosition(V3(0, 0, 0)).project(camera), r = cv.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height } }
  window.fufuSim = { S, G, blinks, wanted, menu: menuItems, go: openMenu, press, au, say, speed: (x) => { speed = x; au.playbackRate = x }, screen: () => SC.toDataURL('image/png'), at: (kind, k) => spot(kind === 'cube' ? cubes[k] : kind === 'slot' ? mods[k] : KEYS[k]) }
  const need = [['700 40px Fredoka', 'a'], ['700 40px Inter', 'a'], ['700 40px "fufu ka"', 'ಕ'], ['700 40px "fufu hi"', 'क']]
  Promise.race([document.fonts ? Promise.all(need.map(([f, s]) => document.fonts.load(f, s))) : Promise.resolve(), new Promise((r) => setTimeout(r, 3000))]).then(boot, boot)
}
