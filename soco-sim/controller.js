/* SoCo Controller: its screen, buttons and lights, after the client's Controller simulation of 28-Dec-2026.
   Knows nothing about the 3D kit; sim.js joins the two. */
(function () {
  'use strict';
  // words on the screen: English, Hindi, Kannada, Sanskrit
  const WORDS = {
    E01: ['Add a START block first', 'पहले START लगाएँ', 'ಮೊದಲು START ಜೋಡಿಸಿ', 'आदौ START योजयतु'],
    E03: ['Add an END block', 'END ब्लॉक लगाएँ', 'END ಬ್ಲಾಕ್ ಜೋಡಿಸಿ', 'END खण्डं योजयतु'],
    E04: ['needs a } to close it', 'बंद करने के लिए } चाहिए', 'ಮುಚ್ಚಲು } ಬೇಕು', 'समापनाय } आवश्यकम्'],
    E05: ['this } has nothing to close', 'इस } का आरंभ नहीं', 'ಈ } ಗೆ ಆರಂಭವಿಲ್ಲ', 'अस्य } आरम्भः नास्ति'],
    E06: ['a slot is empty', 'एक जगह खाली है', 'ಒಂದು ಜಾಗ ಖಾಲಿ', 'एकं स्थानं रिक्तम्'],
    E11: ['A line moved — run stopped', 'पंक्ति हिली — रन बंद', 'ಸಾಲು ಸರಿದಿದೆ — ರನ್ ನಿಂತಿದೆ', 'पङ्क्तिः चलिता — चालनं स्थितम्'],
    runtime: ['RuntimeError', 'चालन त्रुटि', 'ಚಾಲನಾ ದೋಷ', 'चालनदोषः'],
    syntax: ['SyntaxError', 'रचना त्रुटि', 'ರಚನಾ ದೋಷ', 'रचनादोषः'],
    hello: ['Hello', 'नमस्ते', 'ನಮಸ್ಕಾರ', 'नमस्ते'],
    weather: ['Weather', 'मौसम', 'ಹವಾಮಾನ', 'वातावरणम्'],
    votes: ['Votes', 'मत', 'ಮತಗಳು', 'मतानि'],
    off: ['Off', 'बंद', 'ಆಫ್', 'निष्क्रियः'],
    low: ['Low', 'कम', 'ಕಡಿಮೆ', 'न्यूनम्'],
    mid: ['Mid', 'मध्यम', 'ಮಧ್ಯಮ', 'मध्यमम्'],
    high: ['High', 'ज़्यादा', 'ಹೆಚ್ಚು', 'अधिकम्'],
    run: ['Run', 'चलाएँ', 'ಚಲಾಯಿಸಿ', 'चालयतु'],
    functions: ['My functions', 'मेरे फ़ंक्शन', 'ನನ್ನ ಫಂಕ್ಷನ್‌ಗಳು', 'मम फलनानि'],
    data: ['Data', 'डेटा', 'ದತ್ತಾಂಶ', 'दत्तांशः'],
    settings: ['Settings', 'सेटिंग्स', 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', 'विन्यासः'],
    language: ['Language', 'भाषा', 'ಭಾಷೆ', 'भाषा'],
    sound: ['Sound', 'ध्वनि', 'ಧ್ವನಿ', 'ध्वनिः'],
    brightness: ['Brightness', 'चमक', 'ಹೊಳಪು', 'दीप्तिः'],
    computer: ['Computer link', 'कंप्यूटर लिंक', 'ಕಂಪ್ಯೂಟರ್ ಸಂಪರ್ಕ', 'सङ्गणकसम्बन्धः'],
    kitTest: ['Kit test', 'किट जाँच', 'ಕಿಟ್ ಪರೀಕ್ಷೆ', 'उपकरणपरीक्षा'],
    about: ['About', 'जानकारी', 'ಮಾಹಿತಿ', 'परिचयः'],
    blink: ['LED blink', 'LED चमक', 'LED ಮಿನುಗು', 'LED स्फुरति'],
    beep: ['Beep', 'बीप', 'ಬೀಪ್', 'ध्वनिः'],
    motor: ['Motor', 'मोटर', 'ಮೋಟರ್', 'भ्रमकः'],
    noDefine: ['No DEFINE chain', 'DEFINE चेन नहीं', 'DEFINE ಚೈನ್ ಇಲ್ಲ', 'DEFINE शृङ्खला नास्ति'],
    connectFirst: ['Connect computer', 'कंप्यूटर जोड़ें', 'ಕಂಪ್ಯೂಟರ್ ಜೋಡಿಸಿ', 'सङ्गणकं योजयतु'],
    eraseAsk: ['Erase {name}?', '{name} मिटाएँ?', '{name} ಅಳಿಸಬೇಕೇ?', '{name} मार्जयतु?'],
    clearAsk: ['Clear {name}?', '{name} खाली करें?', '{name} ತೆರವುಗೊಳಿಸಬೇಕೇ?', '{name} रिक्तं करोतु?'],
    noValue: ['Enter a number', 'संख्या डालें', 'ಸಂಖ್ಯೆ ನಮೂದಿಸಿ', 'सङ्ख्यां लिखतु'],
    pause: ['Pause', 'विराम', 'ವಿರಾಮ', 'विरामः'],
    resume: ['Resume', 'फिर चलाएँ', 'ಮುಂದುವರಿಸಿ', 'अनुवर्तयतु'],
    running: ['● Running', '● चल रहा है', '● ಚಾಲನೆಯಲ್ಲಿದೆ', '● चलति'],
    line: ['Line {n}', 'पंक्ति {n}', 'ಸಾಲು {n}', 'पङ्क्तिः {n}'],
    paused: ['Paused', 'रुका है', 'ವಿರಾಮ', 'विरामः'],
    atLine: ['At line {n}', 'पंक्ति {n} पर', 'ಸಾಲು {n} ರಲ್ಲಿ', 'पङ्क्तौ {n}'],
    stopped: ['Stopped at line {n}', 'पंक्ति {n} पर बंद', 'ಸಾಲು {n} ರಲ್ಲಿ ನಿಂತಿದೆ', 'पङ्क्तौ {n} स्थितम्'],
    success: ['✓ Successfully ran', '✓ सफलतापूर्वक चला', '✓ ಯಶಸ್ವಿಯಾಗಿ ನಡೆಯಿತು', '✓ सफलतया चलितम्'],
    starting: ['Starting…', 'शुरू हो रहा है…', 'ಆರಂಭವಾಗುತ್ತಿದೆ…', 'आरभते…'],
    check: ['Check code', 'कोड जाँचें', 'ಕೋಡ್ ಪರಿಶೀಲಿಸಿ', 'कूटं परीक्षतु'],
    blocks: ['Blocks found: {n}', 'ब्लॉक मिले: {n}', 'ಬ್ಲಾಕ್‌ಗಳು: {n}', 'खण्डाः: {n}'],
    noErrors: ['✓ No errors', '✓ कोई त्रुटि नहीं', '✓ ದೋಷಗಳಿಲ್ಲ', '✓ दोषाः न सन्ति'],
    okBack: ['OK Back', 'OK वापस', 'OK ಹಿಂದೆ', 'OK पश्चात्'],
    fnCount: ['{name} ({n})', '{name} ({n})', '{name} ({n})', '{name} ({n})'],
    newFn: ['New function', 'नया फ़ंक्शन', 'ಹೊಸ ಫಂಕ್ಷನ್', 'नूतनं फलनम्'],
    view: ['See', 'देखें', 'ನೋಡಿ', 'पश्यतु'],
    saveChain: ['Save from chain', 'चेन से सहेजें', 'ಚೈನ್‌ನಿಂದ ಉಳಿಸಿ', 'शृङ्खलातः रक्षतु'],
    erase: ['Erase', 'मिटाएँ', 'ಅಳಿಸಿ', 'मार्जयतु'],
    value: ['Value: {v}', 'मान: {v}', 'ಮೌಲ್ಯ: {v}', 'मूल्यम्: {v}'],
    save: ['Save', 'सहेजें', 'ಉಳಿಸಿ', 'रक्षतु'],
    plugDefine: ['Plug DEFINE', 'DEFINE जोड़ें', 'DEFINE ಜೋಡಿಸಿ', 'DEFINE योजयतु'],
    rows: ['{n} rows', '{n} पंक्तियाँ', '{n} ಸಾಲುಗಳು', '{n} पङ्क्तयः'],
    clear: ['Clear', 'खाली करें', 'ತೆರವುಗೊಳಿಸಿ', 'रिक्तं करोतु'],
    send: ['Send to computer', 'कंप्यूटर को भेजें', 'ಕಂಪ್ಯೂಟರ್‌ಗೆ ಕಳುಹಿಸಿ', 'सङ्गणकं प्रति प्रेषयतु'],
    usb: ['USB', 'USB', 'USB', 'USB'],
    notConnected: ['Not connected', 'जुड़ा नहीं', 'ಸಂಪರ್ಕವಿಲ್ಲ', 'असम्बद्धम्'],
    testDone: ['✓ Test done', '✓ जाँच पूरी', '✓ ಪರೀಕ್ಷೆ ಮುಗಿದಿದೆ', '✓ परीक्षा समाप्ता'],
    version: ['Version {v}', 'संस्करण {v}', 'ಆವೃತ್ತಿ {v}', 'संस्करणम् {v}'],
    battery: ['Battery {n}%', 'बैटरी {n}%', 'ಬ್ಯಾಟರಿ {n}%', 'विद्युत् {n}%'],
    confirm: ['OK Yes  B1 No', 'OK हाँ B1 नहीं', 'OK ಹೌದು B1 ಇಲ್ಲ', 'OK आम् B1 न'],
    rowLabel: ['Row', 'पंक्ति', 'ಸಾಲು', 'पङ्क्तिः'],
    columnLabel: ['Columns', 'स्तंभ', 'ಕಾಲಂಗಳು', 'स्तम्भाः'],
    noRows: ['No rows', 'पंक्तियाँ नहीं', 'ಸಾಲುಗಳಿಲ್ಲ', 'पङ्क्तयः न सन्ति'],
    rowHint: ['Rows', 'पंक्तियाँ', 'ಸಾಲುಗಳು', 'पङ्क्तयः'],
    back: ['Back', 'वापस', 'ಹಿಂದೆ', 'पश्चात्'],
    scrollHint: ['Scroll', 'स्क्रॉल', 'ಸ್ಕ್ರಾಲ್', 'सर्पयतु'],
    selectHint: ['Select', 'चुनें', 'ಆಯ್ಕೆ', 'चिनोतु'],
    stop: ['Stop', 'बंद करें', 'ನಿಲ್ಲಿಸಿ', 'स्थगयतु'],
    homeTitle: ['Home', 'मुख्य पृष्ठ', 'ಮುಖಪುಟ', 'मुखपृष्ठम्'],
    confirmTitle: ['Confirm', 'पुष्टि', 'ದೃಢೀಕರಿಸಿ', 'निश्चिनोतु'],
    noticeTitle: ['Notice', 'सूचना', 'ಸೂಚನೆ', 'सूचना'],
    stoppedTitle: ['Stopped', 'बंद', 'ನಿಂತಿದೆ', 'स्थगितम्'],
    successTitle: ['Complete', 'पूरा', 'ಪೂರ್ಣ', 'समाप्तम्'],
    errorTitle: ['Error', 'त्रुटि', 'ದೋಷ', 'दोषः'],
  };
  const LANGS = ['en', 'hi', 'kn', 'sa'], NAMES = ['English', 'हिन्दी', 'ಕನ್ನಡ', 'संस्कृतम्'];
  const mod = (n, m) => ((n % m) + m) % m;
  const isNumeric = (v) => /^-?(?:\d+\.?\d*|\.\d+)$/.test(v) && Number.isFinite(Number(v));
  const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '0', '.', '⌫', '✓'], COLS = 5;
  const RES = 3; // the screen is 320 x 240; it is drawn three times finer so that it stays sharp when shown large

  /* host = what the Controller is joined to:
       canvas                     where the screen is drawn
       count()                    blocks joined
       check()                    null, or the first mistake { code, line, word }
       run() pause() resume() halt()   the program
       test(n)                    kit test: 0 light, 1 buzzer, 2 motor, -1 nothing
       sound(level)               'off' | 'low' | 'high'
       update(state)              called after every change: { id, lights, busy, fault, text } */
  window.SocoController = function (host) {
    const canvas = host.canvas, ctx = canvas.getContext('2d'); canvas.width = 320 * RES; canvas.height = 240 * RES;
    // Nothing is stored in the browser: language, functions, data and settings last until the page is closed.
    let lang = 'en', first = true, powered = false, sound = 'low', brightness = 'high';
    let s = { id: 'off', sel: 0, scroll: 0 }, stack = [], line = 0, output = [], fault = null, testing = false, timer = 0, maxScroll = 0, holdTimer = 0, held = false;
    let functions = [{ name: 'f1', blocks: [['DEFINE', 'f1'], ['{', ''], ['VAR', 'n'], ['FOR', 'i 0 3'], ['{', ''], ['PRINT', 'i'], ['}', ''], ['}', '']] }, { name: 'f2', blocks: [['DEFINE', 'f2'], ['{', ''], ['PRINT', '8'], ['}', '']] }];
    const data = [
      { id: 13, label: 'weather', columns: 3, rows: Array.from({ length: 15 }, (_, i) => [24 + (i % 4), i * 5, i === 14 ? null : 100 + i * 7.5]) },
      { id: 20, label: 'votes', columns: 2, rows: [[0, 3], [1, 5], [2, 2], [3, 4]] },
      { id: 30, label: null, columns: 20, rows: Array.from({ length: 10 }, (_, r) => Array.from({ length: 20 }, (_, c) => (r === 9 && c === 19 ? null : r === 4 && c === 10 ? 410.5 : r * 100 + c))) },
    ];
    const t = (k, v) => { const w = WORDS[k]; if (!w) throw new Error('No words for ' + k); return w[LANGS.indexOf(lang)].replace(/\{(\w+)\}/g, (_, a) => String((v || {})[a] ?? '')); };
    const tableName = (d) => `T${d.id}${d.label ? ' ' + t(d.label) : ''}`;
    const busy = () => s.id === 'running' || s.id === 'paused';

    /* ---------- moving between screens ---------- */
    function route(id, params, push) { if (push !== false) stack.push(s); s = Object.assign({ id, sel: 0, scroll: 0 }, params); render(); }
    const replace = (id, params) => route(id, params, false);
    function home() { stack = []; replace('home'); }
    function back() {
      if (busy() || ['boot', 'off', 'firstLanguage'].includes(s.id)) return;
      if (s.id === 'home') { route('language', { sel: LANGS.indexOf(lang) }); return; }
      s = stack.pop() || { id: 'home', sel: 0, scroll: 0 }; if (s.id !== 'error') fault = null; render();
    }
    function powerOn() { if (powered) return; powered = true; stack = []; fault = null; replace('boot'); clearTimeout(timer); timer = setTimeout(() => { if (!powered) return; if (first) replace('firstLanguage'); else home(); }, 1200); }
    function powerOff() { if (!powered) return; if (busy()) host.halt(); clearTimeout(timer); powered = false; stack = []; fault = null; replace('off'); }
    // tap: on; hold one second: off
    function powerDown() { if (holdTimer) return; held = false; holdTimer = setTimeout(() => { held = true; holdTimer = 0; powerOff(); }, 1000); }
    function powerUp(cancel) { const was = holdTimer; clearTimeout(holdTimer); holdTimer = 0; if (was && !held && !cancel && !powered) powerOn(); held = false; }

    /* ---------- running ---------- */
    function startRun(execute) {
      output = []; line = 0; fault = null; const e = host.check();
      if (e) { route('error'); fail(e); return; }
      if (!execute) { route('checked'); return; }
      route('running'); host.run();
    }
    function fail(e) { fault = e; line = e.line; host.halt(); replace('error'); s.scroll = 999; render(); }
    function stopRun() { if (busy()) { host.halt(); replace('stopped'); } }
    function pauseRun() { if (s.id === 'running') { host.pause(); replace('paused'); } else if (s.id === 'paused') { replace('running'); host.resume(); } }
    function kitTick() { timer = setTimeout(() => { if (s.id !== 'kitRunning') return; if (s.stage >= 2) { replace('kitDone'); return; } s.stage++; host.test(s.stage); render(); kitTick(); }, 1000); }
    function kitTest() { testing = true; route('kitRunning', { stage: 0 }); host.test(0); kitTick(); }

    /* ---------- the screens ---------- */
    const I = (text, action, opts) => Object.assign({ text, action }, opts), M = (items, head) => ({ type: 'menu', items, head: head || [] }), W = (lines, ok) => ({ type: 'view', lines, ok });
    const shown = () => output.map((p) => (typeof p === 'function' ? p(t) : String(p)));
    const choose = (key, list, now, put) => M(list.map((v) => I((now === v ? '● ' : '') + t(v), () => { put(v); back(); })), [t(key)]);
    function report() { const n = { n: line }; return { type: 'console', lines: shown(), head: s.id === 'running' ? [t('running') + ' ' + t('line', n)] : s.id === 'paused' ? [t('paused'), t('atLine', n)] : s.id === 'stopped' ? [t('stopped', n)] : [t('success')] }; }
    function editArg(f, i, j, picker) { const args = f.blocks[i][1].split(' '); route('keypad', { val: args[j], pos: 0, done: (v) => { args[j] = v; f.blocks[i][1] = args.join(' '); back(); if (picker) back(); } }); }
    function screen() {
      const f = s.name ? functions.find((q) => q.name === s.name) : null, d = data[s.index];
      switch (s.id) {
        case 'boot': return W(['SoCo', t('starting')]);
        case 'firstLanguage': case 'language': return M(LANGS.map((l, i) => I((!first && lang === l ? '● ' : '') + NAMES[i], () => { const f1 = s.id === 'firstLanguage'; lang = l; first = false; if (f1) home(); else back(); })));
        case 'home': return M(['run', 'functions', 'data', 'settings'].map((k) => I(t(k), () => route(k))));
        case 'run': return M([I(t('check'), () => startRun(false)), I(t('run'), () => startRun(true))], [t('blocks', { n: host.count() })]);
        case 'checked': return W([t('noErrors'), t('okBack')], back);
        case 'running': case 'paused': case 'stopped': case 'success': return report();
        case 'error': return W(fault ? [...shown(), '✗ ' + t(fault.code === 'E11' ? 'runtime' : 'syntax'), t('line', { n: fault.line }) + ': ' + fault.word, t(fault.code)] : [], back);
        case 'functions': return M([...functions.map((q) => I(t('fnCount', { name: q.name, n: q.blocks.length }), () => route('function', { name: q.name }))), I(t('newFn'), () => route('saveChain', { name: null }))]);
        case 'function': return M([I(t('view'), () => route('fnSee', { name: s.name })), I(t('saveChain'), () => route('saveChain', { name: s.name })), I(t('erase'), () => route('confirm', { question: 'eraseAsk', name: s.name, yes: () => { functions = functions.filter((q) => q.name !== s.name); back(); back(); } }))], [s.name]);
        case 'fnSee': return M(f.blocks.map(([b, v], i) => I(`${i + 1} ${b}${v ? ' ' + v : ''}`, () => { const at = v.split(' ').map((a, j) => (isNumeric(a) ? j : -1)).filter((j) => j >= 0); if (at.length === 1) editArg(f, i, at[0]); else if (at.length > 1) route('fnValues', { name: f.name, block: i, at }); })));
        case 'fnValues': { const b = f.blocks[s.block], args = b[1].split(' '); return M(s.at.map((j) => I(t('value', { v: args[j] }), () => editArg(f, s.block, j, true))), [b.join(' ')]); }
        case 'saveChain': return M([I(t('save'), () => route('message', { keys: ['noDefine'] }))], [t('plugDefine')]);
        case 'data': return M(data.map((q, i) => I(tableName(q) + '  ' + t('rows', { n: q.rows.length }), () => route('table', { index: i }), { single: true })));
        case 'table': return M([I(t('view'), () => route('rows', { index: s.index, col: 0 })), I(t('clear'), () => route('confirm', { question: 'clearAsk', name: tableName(d), yes: () => { d.rows = []; back(); } })), I(t('send'), () => route('message', { keys: ['connectFirst'] }))], [tableName(d)]);
        case 'rows': return { type: 'dataGrid', table: d };
        case 'settings': return M(['language', 'sound', 'brightness', 'computer', 'kitTest', 'about'].map((k) => I(t(k), () => route(k, k === 'language' ? { sel: LANGS.indexOf(lang) } : {}))));
        case 'sound': return choose('sound', ['off', 'low', 'high'], sound, (v) => { sound = v; host.sound(v); });
        case 'brightness': return choose('brightness', ['low', 'mid', 'high'], brightness, (v) => { brightness = v; });
        case 'computer': return W([t('usb') + ': ' + t('notConnected')]);
        case 'kitTest': return M([I(t('run'), kitTest)], [t('kitTest')]);
        case 'kitRunning': return W([t('kitTest'), ...['blink', 'beep', 'motor'].slice(0, s.stage + 1).map((k) => t(k))]);
        case 'kitDone': return W([t('testDone'), t('okBack')], back);
        case 'about': return W(['SoCo', t('version', { v: '0.1' }), t('battery', { n: 85 })]);
        case 'confirm': return W([t(s.question, { name: s.name }), t('confirm')], s.yes);
        case 'message': return W(s.keys.map((k) => t(k)), back);
        case 'keypad': return { type: 'keypad', head: [t('value', { v: '' }).trim(), s.val || '·'] };
        default: return W([]);
      }
    }

    /* ---------- the buttons ---------- */
    function key(k) {
      if (!powered || k === 'B2' || k === 'B3') return;
      if (k === 'STOP') { stopRun(); return; }
      if (k === 'BACK') { back(); return; }
      if (s.id === 'boot') return;
      const dv = k === 'UP' ? -1 : k === 'DOWN' ? 1 : 0, dh = k === 'LEFT' ? -1 : k === 'RIGHT' ? 1 : 0;
      if (busy()) { if (k === 'OK') pauseRun(); else if (dv) scrollBy(dv, true); return; }
      if (s.id === 'keypad') { keypadKey(k, dv, dh); return; }
      if (s.id === 'rows') { const d = data[s.index]; s.col = Math.max(0, Math.min(Math.max(0, d.columns - 4), (s.col || 0) + dh)); s.scroll = Math.max(0, Math.min(Math.max(0, d.rows.length - 6), (s.scroll || 0) + dv)); render(); return; }
      const d = screen();
      if (d.type === 'menu') { if (dv && d.items.length) { s.sel = mod(s.sel + dv, d.items.length); render(); } else if (k === 'OK' && d.items[s.sel]) d.items[s.sel].action(); }
      else if (dv) scrollBy(dv, d.type === 'console');
      else if (k === 'OK') { if (s.id === 'success' || s.id === 'stopped') back(); else if (d.ok) d.ok(); }
    }
    function keypadKey(k, dv, dh) {
      s.keyError = null; const n = KEYPAD.length;
      if (dh) s.pos = mod(s.pos + dh, n);
      if (dv) s.pos = Math.min(mod(Math.floor(s.pos / COLS) + dv, Math.ceil(n / COLS)) * COLS + (s.pos % COLS), n - 1);
      if (k === 'OK') { const x = KEYPAD[s.pos]; if (x === '⌫') s.val = s.val.slice(0, -1); else if (x === '✓') { if (isNumeric(s.val)) { s.done(s.val); return; } s.keyError = 'noValue'; } else if (s.val.length < 64) s.val += x; }
      render();
    }
    function scrollBy(n, con) { let cur = s.scroll === undefined ? maxScroll : s.scroll; if (con && s.follow !== false) cur = maxScroll; s.scroll = Math.max(0, Math.min(maxScroll, cur + n)); if (con) s.follow = s.scroll === maxScroll; render(); }

    /* ---------- drawing, 320 x 240 ---------- */
    const TITLES = { home: 'homeTitle', run: 'run', functions: 'functions', function: 'functions', fnSee: 'view', fnValues: 'value', saveChain: 'saveChain', data: 'data', table: 'data', settings: 'settings', firstLanguage: 'language', language: 'language', sound: 'sound', brightness: 'brightness', computer: 'computer', kitTest: 'kitTest', kitRunning: 'kitTest', kitDone: 'kitTest', about: 'about', confirm: 'confirmTitle', message: 'noticeTitle', keypad: 'value', checked: 'check', running: 'running', paused: 'paused', stopped: 'stoppedTitle', success: 'successTitle', error: 'errorTitle' };
    const GLYPHS = ['▶\uFE0E', 'ƒ', '▤', '⚙\uFE0E'];
    function render() {
      if (testing && s.id !== 'kitRunning') { testing = false; clearTimeout(timer); host.test(-1); }
      const indic = lang !== 'en' || s.id === 'firstLanguage' || s.id === 'language', fg = '#edf6f2', muted = '#a6bdb4', accent = '#8ae4bb', bg = '#101916', surface = '#192923', bar = '#223b30', bad = '#ff9487';
      const family = 'Inter, system-ui, "Noto Sans Kannada", "Noto Sans Devanagari", "Nirmala UI", sans-serif', font = indic ? 18 : 17, maxW = 282;
      ctx.setTransform(RES, 0, 0, RES, 0, 0); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = powered ? bg : '#000'; ctx.fillRect(0, 0, 320, 240);
      const d = screen(); let lines = [], show = [], start = 0; maxScroll = 0;
      const rect = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, a, b); };
      const put = (v, x, y, width, c, size, weight, align, min) => { size = size || font; weight = weight || 400; min = min || 10; const str = String(v); ctx.font = `${weight} ${size}px ${family}`; while (ctx.measureText(str).width > width && size > min) { size -= 0.5; ctx.font = `${weight} ${size}px ${family}`; } ctx.fillStyle = c || fg; ctx.textAlign = align || 'left'; ctx.fillText(str, x, y, width); ctx.textAlign = 'left'; };
      const wrap = (v, width) => { ctx.font = `400 ${font}px ${family}`; const res = []; let cur = ''; for (const w of String(v).split(/\s+/)) { if (!w) continue; const next = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(next).width > width) { res.push(cur); cur = w; } else cur = next; } if (cur || !res.length) res.push(cur); return res; };
      const addLines = (v, o) => { o = o || {}; (o.single ? [String(v)] : wrap(v, o.selected ? maxW - 16 : maxW)).forEach((text, i) => lines.push(Object.assign({ text }, o, { first: i === 0 }))); };
      const status = s.id === 'error' ? '#f88d80' : s.id === 'paused' ? '#ffcf6b' : accent;
      const header = (title, meta) => { rect(0, 0, 320, 34, bar); rect(0, 0, 4, 34, status); put(title, 11, 17, meta ? 180 : 248, fg, 18, 700); if (meta) put(meta, 310, 17, 121, muted, 12, 600, 'right'); else { rect(278, 12, 28, 11, muted); rect(280, 14, 24, 7, bar); rect(280, 14, 20, 7, accent); rect(307, 15, 2, 5, muted); } };
      const footer = (l, r) => { rect(0, 213, 320, 27, bar); put(l, 10, 226, r ? 202 : 300, muted, 13, 500); if (r) put(r, 310, 226, 102, fg, 13, 600, 'right'); };
      const scrollbar = (total, vis, off, x, y, h) => { if (total <= vis) return; x = x || 313; y = y || 38; h = h || 170; rect(x, y, 4, h, '#29463a'); const size = Math.max(9, (h * vis) / total); rect(x, y + ((h - size) * off) / (total - vis), 4, size, accent); };
      const row = (a, y, h) => { if (a.selected) { rect(5, y + 1, 305, h - 2, '#32664f'); rect(5, y + 1, 3, h - 2, accent); if (a.first) put('›', 13, y + h / 2, 13, accent, 21, 700); } const x = a.selected ? 29 : 12; put(a.text, x, y + h / 2, 308 - x, a.err ? bad : a.muted ? muted : fg, font, a.selected ? 650 : 400); };
      if (!powered) { /* dark */ }
      else if (d.type === 'dataGrid') {
        const q = d.table, cols = Math.min(4, q.columns), rows = Math.min(6, q.rows.length); s.col = Math.max(0, Math.min(q.columns - cols, s.col || 0)); s.scroll = Math.max(0, Math.min(q.rows.length - rows, s.scroll || 0)); maxScroll = Math.max(0, q.rows.length - 6);
        header('T' + q.id, `${q.rows.length} × ${q.columns}`); const x = 7, y = 40, rw = 45, cw = (306 - rw) / cols, hh = 24;
        rect(x, y, rw, hh, '#345446'); put(t('rowLabel'), x + rw / 2, y + hh / 2, rw - 6, fg, 13, 650, 'center');
        for (let j = 0; j < cols; j++) { const xx = x + rw + j * cw; rect(xx, y, cw - 1, hh, '#345446'); put(s.col + j, xx + cw / 2, y + hh / 2, cw - 6, fg, 15, 650, 'center'); }
        show.push({ text: `T${q.id}, ${t('columnLabel')} ${s.col}–${s.col + cols - 1}` });
        for (let i = 0; i < rows; i++) { const yy = y + hh + i * hh, ri = s.scroll + i, vals = q.rows[ri].slice(s.col, s.col + cols).map((v) => v ?? '—'); rect(x, yy, rw - 1, hh - 1, '#263e32'); put(ri, x + rw / 2, yy + hh / 2, rw - 6, fg, 15, 600, 'center'); vals.forEach((v, j) => { const xx = x + rw + j * cw; rect(xx, yy, cw - 1, hh - 1, i % 2 ? '#1d3027' : '#15251e'); put(v, xx + cw / 2, yy + hh / 2, cw - 8, v === '—' ? muted : fg, 16, 500, 'center'); }); show.push({ text: `${ri}: ${vals.join(', ')}` }); }
        if (!rows) { put(t('noRows'), 160, 129, 285, muted, 18, 500, 'center'); show.push({ text: t('noRows') }); }
        scrollbar(q.rows.length, 6, s.scroll, 315, 64, 144); if (q.columns > cols) { rect(x + rw, 209, 261, 3, '#345446'); rect(x + rw + ((261 - (261 * cols) / q.columns) * s.col) / (q.columns - cols), 209, (261 * cols) / q.columns, 3, accent); }
        footer('↑↓ ' + t('rowHint') + '  ←→ ' + t('columnLabel'), 'B1 ' + t('back'));
      } else if (s.id === 'boot') {
        put('SoCo', 160, 98, 290, accent, 42, 800, 'center'); put(t('starting'), 160, 147, 280, muted, 18, 500, 'center'); rect(70, 172, 180, 4, surface); rect(70, 172, 130, 4, accent); show = d.lines.map((text) => ({ text }));
      } else {
        header(t(TITLES[s.id], { v: '' }).trim()); const y0 = 36; let rowH = indic ? 29 : 26, cap = Math.floor(175 / rowH), left = '↑↓ ' + t('scrollHint'), right = 'B1 ' + t('back');
        if (s.id === 'home') {
          rowH = 34; d.items.forEach((it, i) => { const y = y0 + i * rowH, on = i === s.sel; rect(7, y + 2, 306, rowH - 4, on ? '#32664f' : surface); rect(12, y + 7, 24, rowH - 14, on ? accent : '#344d40'); put(GLYPHS[i], 24, y + rowH / 2, 20, on ? bg : accent, 16, 700, 'center'); put(it.text, 45, y + rowH / 2, 245, fg, 18, on ? 700 : 500); put('›', 301, y + rowH / 2, 12, on ? accent : muted, 19, 600, 'right'); show.push({ text: it.text }); });
          left = '↑↓  OK ' + t('selectHint'); right = 'B1 ' + t('language');
        } else if (d.type === 'menu') {
          let a = -1, b = -1; d.head.forEach((h) => addLines(h, { muted: true })); d.items.forEach((it, i) => { if (i === s.sel) a = lines.length; addLines(it.text, { selected: i === s.sel, single: it.single }); if (i === s.sel) b = lines.length - 1; });
          maxScroll = Math.max(0, lines.length - cap); start = Math.min(maxScroll, s.scroll || 0); if (a >= 0) { if (a < start) start = a; if (b >= start + cap) start = Math.min(a, b - cap + 1); } if (s.sel === 0) start = 0; s.scroll = start; show = lines.slice(start, start + cap); show.forEach((q, i) => row(q, y0 + i * rowH, rowH)); scrollbar(lines.length, cap, start);
          left = '↑↓  OK ' + t('selectHint'); if (s.id === 'firstLanguage') right = '';
        } else if (d.type === 'keypad') {
          const label = s.keyError ? t(s.keyError) : d.head[0]; put(label, 10, 46, 300, s.keyError ? bad : muted, 14, 600); rect(8, 59, 304, 32, surface); put(d.head[1], 15, 75, 290, fg, 19, 600);
          KEYPAD.forEach((k, i) => { const x = 10 + (i % COLS) * 60, y = 97 + Math.floor(i / COLS) * 36, on = i === s.pos; rect(x, y, 56, 32, on ? accent : '#294238'); put(k, x + 28, y + 16, 52, on ? bg : fg, 20, 650, 'center'); }); show = [{ text: label }, { text: d.head[1] }, { text: KEYPAD[s.pos] }]; left = '↑↓ ←→  OK';
        } else if (d.type === 'console') {
          const n = host.count(), y1 = 80; rect(8, 39, 304, 29, surface); put(t('line', { n: line }) + ` / ${n}`, 15, 53, 205, status, 15, 650); put(s.id === 'running' ? '▶\uFE0E' : s.id === 'paused' ? 'Ⅱ' : s.id === 'success' ? '✓' : '■', 300, 53, 25, status, 18, 700, 'right'); rect(8, 70, 304, 4, '#29463a'); rect(8, 70, 304 * Math.min(1, line / Math.max(1, n)), 4, status);
          if (s.id === 'success') addLines(t('success'), { }); cap = Math.floor((213 - y1) / rowH); d.lines.forEach((q) => addLines(q)); maxScroll = Math.max(0, lines.length - cap); start = s.follow !== false ? maxScroll : Math.min(maxScroll, s.scroll || 0); s.scroll = start;
          const vis = lines.slice(start, start + cap); vis.forEach((q, i) => row(q, y1 + i * rowH, rowH)); scrollbar(lines.length, cap, start, 313, 80, 128); show = [...d.head.map((text) => ({ text })), ...vis];
          if (busy()) { left = 'OK ' + t(s.id === 'running' ? 'pause' : 'resume'); right = 'B4 ' + t('stop'); } else right = 'OK / B1';
        } else {
          let m = false; d.lines.forEach((q) => { if (s.id === 'error' && q.startsWith('✗')) m = true; addLines(q, { err: m && q.startsWith('✗') }); }); maxScroll = Math.max(0, lines.length - cap); start = Math.min(maxScroll, Math.max(0, s.scroll || 0)); s.scroll = start; show = lines.slice(start, start + cap); show.forEach((q, i) => row(q, y0 + i * rowH, rowH)); scrollbar(lines.length, cap, start);
          if (s.id === 'confirm') left = 'OK / B1'; else if (d.ok) left = 'OK';
        }
        footer(left, right);
      }
      if (powered && brightness !== 'high') rect(0, 0, 320, 240, brightness === 'low' ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.25)');
      const sel = d.type === 'menu' && d.items[s.sel] ? d.items[s.sel].text : '';
      host.update({ id: s.id, powered, busy: busy(), first, fault: s.id === 'error' ? fault : null, all: show.map((q) => q.text).join(' | '), say: sel || (s.id === 'running' ? shown().slice(-1)[0] || t('running') : show.map((q) => q.text).join('. ')),
        lights: { power: powered ? 'on' : '', charge: '', run: s.id === 'running' ? 'slow' : s.id === 'paused' ? 'on' : '', error: s.id === 'error' ? 'on' : '' } });
    }

    return {
      key, powerOn, powerDown, powerUp, render, pause: pauseRun, stop: stopRun, start: render,
      // the page's own Run button: the same as Home, Run, Run on the Controller
      runNow() { if (!powered || s.id === 'boot' || busy()) return; first = false; stack = [{ id: 'home', sel: 0, scroll: 0 }]; s = { id: 'run', sel: 1, scroll: 0 }; startRun(true); },
      // from the running program
      line(n) { line = n; render(); }, print(p) { output.push(p); if (output.length > 200) output.shift(); render(); }, done() { replace('success'); }, fail,
      // the blocks were changed by hand while nothing was running
      changed() { if (['error', 'checked', 'success', 'stopped'].includes(s.id)) back(); else render(); },
      busy, state: () => ({ id: s.id, sel: s.sel, line, lang, output: shown(), fault }),
    };
  };
})();
