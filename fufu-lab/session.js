// fufu 3D lab: group sessions. Up to four learners, each on their own computer or tablet,
// share one fufu lesson and take turns. The first learner hosts (Learner 1) and runs the lesson;
// friends join with a 4-character code (Learners 2, 3, 4 in join order).
//
// Peer-to-peer over WebRTC with PeerJS 1.5.4 (window.Peer, loaded by the page). Signalling uses the
// free PeerJS cloud server; the lesson data goes straight between the devices. Only the session code
// and optional first names travel. Without PeerJS the page still works alone (FS.role is 'solo').
//
// Global FS:
//   FS.available, FS.reason, FS.role ('solo' | 'host' | 'guest'), FS.code, FS.me (0-3), FS.players,
//   FS.status, FS.connected, FS.state (last snapshot a guest received), FS.invite (code from #join-CODE)
//   FS.host(name) -> Promise<code>          FS.join(code, name) -> Promise<void>      FS.leave()
//   FS.sendState(obj)  host: send a plain-JSON snapshot to every guest (max 20 per second, the last one always arrives)
//   FS.sendKey(key)    guest: send a key press to the host
//   FS.onState(fn)  guest gets fn(snapshot)        FS.onKey(fn)     host gets fn({ key, from: learnerIndex })
//   FS.onPlayers(fn)  fn(players) on every change  FS.onStatus(fn)  fn(text)    FS.onInvite(fn)  fn(code)
//   FS.renderLobby(element)  draws the "Study together" box into element and keeps it up to date
// Every on*() returns a function that removes the listener.
(function () {
  'use strict'
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0, O, 1, I
  const CODE_RE = /^[A-HJ-NP-Z2-9]{4}$/
  const PREFIX = 'fufu-lab-'
  const HB_MS = 5000 // heartbeat
  const DEAD_MS = 12000 // silence before a player counts as offline
  const RETRY_MS = 3000 // guest: time between reconnect tries
  const RETRY_FOR_MS = 60000 // guest: how long to keep trying; host: how long an offline seat stays reserved
  const JOIN_TIMEOUT_MS = 15000
  const STATE_GAP_MS = 50 // at most 20 snapshots per second
  const CHUNK = 3000 // characters per part; PeerJS JSON messages must stay under 16300 bytes
  const SEAT_COLORS = ['#ff6f59', '#3f8cff', '#ffc531', '#21c79a']
  const NOTE = 'Sessions are peer-to-peer and end when the first learner leaves. Only the code and first names are shared.'

  // ---------- small helpers ----------
  const rand = (n, alpha = ALPHA) => {
    const out = []
    const buf = new Uint32Array(n)
    try { crypto.getRandomValues(buf) } catch (e) { for (let i = 0; i < n; i++) buf[i] = Math.floor(Math.random() * 4294967296) }
    for (let i = 0; i < n; i++) out.push(alpha[buf[i] % alpha.length])
    return out.join('')
  }
  const makeCode = () => rand(4)
  const normCode = (c) => String(c == null ? '' : c).toUpperCase().replace(/[^A-Z0-9]/g, '')
  const cleanName = (n) => Array.from(String(n == null ? '' : n).replace(/[\u0000-\u001F\u007F-\u009F<>]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 12).join('').trim()
  const errObj = (type, message) => Object.assign(new Error(message || type), { type })
  const token = (() => {
    const k = 'fs-token'
    try { let t = sessionStorage.getItem(k); if (!t) { t = rand(20); sessionStorage.setItem(k, t) } return t } catch (e) { return rand(20) }
  })()

  // ---------- listeners ----------
  const L = { state: new Set(), key: new Set(), players: new Set(), status: new Set(), invite: new Set() }
  const emit = (kind, v) => { for (const fn of [...L[kind]]) { try { fn(v) } catch (e) { console.error('[FS] listener error', e) } } }
  const listen = (kind) => (fn) => { if (typeof fn !== 'function') return () => {}; L[kind].add(fn); return () => L[kind].delete(fn) }

  // ---------- session state ----------
  let phase = 'idle' // idle | connecting | host | guest
  let peer = null, code = null, me = 0, status = '', epoch = 0, tick = null
  let myName = ''
  // host
  let seats = [null, null, null, null] // { idx, name, token, conn, online, lastSeen, offSince, keys }
  let snap = null, sendTimer = null, lastSend = 0
  // guest
  let conn = null, connected = false, hostSeen = 0, lostAt = 0, retryTimer = null, players = [], lastState = null

  const peerReady = () => typeof window.Peer === 'function'
  const rtcReady = () => typeof window.RTCPeerConnection === 'function'
  function reasonText() {
    if (!rtcReady()) return 'This browser cannot connect devices directly (WebRTC is missing).'
    if (!peerReady()) return 'The connection library (PeerJS) did not load. Group sessions need an internet connection.'
    return ''
  }
  function need() { const r = reasonText(); if (r) { setStatus(r); throw errObj('unavailable', r) } }

  function setStatus(t) { t = String(t || ''); if (t === status) { paint(); return } status = t; emit('status', t); paint() }
  const hostPlayers = () => seats.filter(Boolean).map((s) => ({ idx: s.idx, name: s.name, online: s.online }))
  function currentPlayers() { return phase === 'host' ? hostPlayers() : phase === 'guest' ? players.map((p) => ({ ...p })) : [] }
  function firePlayers() { emit('players', currentPlayers()); paint() }
  function sanitizePlayers(list) {
    const out = []
    if (!Array.isArray(list)) return out
    for (const p of list.slice(0, 4)) {
      const idx = p && Number.isInteger(p.idx) && p.idx >= 0 && p.idx < 4 ? p.idx : -1
      if (idx < 0 || out.some((x) => x.idx === idx)) continue
      out.push({ idx, name: cleanName(p.name), online: !!p.online })
    }
    return out.sort((a, b) => a.idx - b.idx)
  }

  function peerOpts() {
    const d = (window.peerjs && window.peerjs.util && window.peerjs.util.defaultConfig) || {}
    const ice = [{ urls: 'stun:stun.l.google.com:19302' }]
    for (const s of d.iceServers || []) { const u = [].concat(s.urls || s.url || []); if (!u.some((x) => String(x).includes('stun.l.google.com'))) ice.push(s) }
    return { debug: FS.debug, pingInterval: 5000, config: { ...d, iceServers: ice } }
  }
  function openPeer(id) {
    return new Promise((resolve, reject) => {
      let p, done = false
      try { p = id ? new window.Peer(id, peerOpts()) : new window.Peer(peerOpts()) } catch (e) { reject(e); return }
      const finish = (err) => {
        if (done) return; done = true; clearTimeout(to); p.off('open', onOpen); p.off('error', onErr)
        if (err) { try { p.destroy() } catch (e) { } reject(err) } else resolve(p)
      }
      const onOpen = () => finish(null)
      const onErr = (e) => finish(e || errObj('network'))
      const to = setTimeout(() => finish(errObj('timeout', 'The session server did not answer.')), JOIN_TIMEOUT_MS)
      p.on('open', onOpen); p.on('error', onErr)
    })
  }
  function wirePeer(p, my) {
    let backoff = 1500
    p.on('error', (e) => {
      if (my !== epoch) return
      const t = e && e.type
      if (t === 'peer-unavailable') return // handled by the join/reconnect code
      if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed' || t === 'disconnected') {
        if (phase === 'host') setStatus('Connection to the session server lost, trying again')
        return
      }
      if (t === 'browser-incompatible') setStatus('This browser cannot do group sessions.')
    })
    p.on('disconnected', () => {
      if (my !== epoch) return
      setTimeout(() => {
        if (my !== epoch || !p || p.destroyed || !p.disconnected) return
        try { p.reconnect() } catch (e) { }
        backoff = Math.min(backoff * 2, 10000)
      }, backoff)
    })
    p.on('open', () => { if (my === epoch) { backoff = 1500; if (phase === 'host') hostStatus() } })
  }
  function errText(e, c) {
    const t = e && e.type
    if (t === 'unavailable') return e.message
    if (t === 'full') return 'This session already has 4 learners.'
    if (t === 'peer-unavailable') return `No session found with code ${c || code || ''}. Check the code with your friend.`
    if (t === 'bad-code') return e.message
    if (t === 'timeout') return 'Could not reach the session. Check the internet connection and the code.'
    if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Cannot reach the session server. Check the internet connection.'
    if (t === 'browser-incompatible') return 'This browser cannot do group sessions.'
    if (t === 'webrtc' || t === 'negotiation-failed') return 'The devices could not connect. Try again, or try another network.'
    if (t === 'unavailable-id') return 'Could not make a session code. Try again.'
    return 'Something went wrong' + (t ? ` (${t})` : '') + '. Try again.'
  }
  const toError = (e, c) => (e instanceof Error && e.type ? Object.assign(e, { message: errText(e, c) }) : errObj((e && e.type) || 'error', errText(e, c)))

  // ---------- messages (with our own chunking for big snapshots) ----------
  function send(cn, m) {
    if (!cn || !cn.open) return false
    try {
      const str = JSON.stringify(m)
      if (str.length <= CHUNK) { cn.send(m); return true }
      const id = rand(6), n = Math.ceil(str.length / CHUNK)
      for (let i = 0; i < n; i++) cn.send({ t: 'part', id, i, n, d: str.slice(i * CHUNK, (i + 1) * CHUNK) })
      return true
    } catch (e) { return false }
  }
  function unchunk(cn, m) {
    if (!m || typeof m !== 'object') return null
    if (m.t !== 'part') return m
    if (typeof m.id !== 'string' || !Number.isInteger(m.n) || !Number.isInteger(m.i) || m.n > 400 || m.i < 0 || m.i >= m.n || typeof m.d !== 'string') return null
    const store = cn.__fsParts || (cn.__fsParts = new Map())
    let e = store.get(m.id)
    if (!e) { e = { n: m.n, got: 0, parts: new Array(m.n) }; store.set(m.id, e); if (store.size > 8) store.delete(store.keys().next().value) }
    if (e.parts[m.i] == null) { e.parts[m.i] = m.d; e.got++ }
    if (e.got < e.n) return null
    store.delete(m.id)
    try { return JSON.parse(e.parts.join('')) } catch (err) { return null }
  }
  function broadcast(m) { for (const s of seats) if (s && s.conn && s.conn.open) send(s.conn, m) }

  // ---------- host ----------
  async function host(name) {
    need()
    leave(true)
    const my = ++epoch
    myName = cleanName(name)
    phase = 'connecting'
    setStatus('Connecting…')
    let lastErr = null
    for (let i = 0; i < 6; i++) {
      const c = makeCode()
      try {
        const p = await openPeer(PREFIX + c)
        if (my !== epoch) { try { p.destroy() } catch (e) { } throw errObj('cancelled', 'Cancelled.') }
        peer = p; code = c; me = 0; phase = 'host'
        seats = [{ idx: 0, name: myName, token, conn: null, online: true, lastSeen: Date.now(), offSince: 0 }, null, null, null]
        snap = null; lastSend = 0
        wirePeer(p, my)
        p.on('connection', (cn) => { if (my === epoch) incoming(cn, my) })
        startTick(my)
        hostStatus()
        firePlayers()
        return c
      } catch (e) {
        lastErr = e
        if (e && e.type === 'unavailable-id' && my === epoch) continue
        break
      }
    }
    if (my === epoch) { reset(); setStatus(errText(lastErr)) }
    throw toError(lastErr)
  }
  function hostStatus() {
    const n = seats.filter((s) => s && s.online).length
    setStatus(n <= 1 ? 'Waiting for friends' : n === 4 ? 'All 4 learners are here' : `${n} learners are here`)
  }
  function pushPlayers() { broadcast({ t: 'players', players: hostPlayers() }); hostStatus(); firePlayers() }
  function incoming(cn, my) {
    if (phase !== 'host') { try { cn.close() } catch (e) { } return }
    let seat = null, refused = false
    const helloTimer = setTimeout(() => { if (!seat) try { cn.close() } catch (e) { } }, 10000)
    cn.on('data', (raw) => {
      if (my !== epoch) return
      const m = unchunk(cn, raw)
      if (!m || typeof m.t !== 'string') return
      if (!seat) {
        if (m.t !== 'hello' || refused) return
        clearTimeout(helloTimer)
        seat = admit(cn, m)
        if (!seat) refused = true
        return
      }
      if (seats[seat.idx] !== seat || seat.conn !== cn) return // this seat moved to a newer connection
      seat.lastSeen = Date.now()
      if (!seat.online) { seat.online = true; seat.offSince = 0; pushPlayers() }
      if (m.t === 'key') guestKey(seat, m.key)
      else if (m.t === 'bye') { seats[seat.idx] = null; try { cn.close() } catch (e) { } pushPlayers() }
    })
    cn.on('close', () => {
      clearTimeout(helloTimer)
      if (my !== epoch || !seat || seats[seat.idx] !== seat || seat.conn !== cn) return
      seat.conn = null; seat.online = false; seat.offSince = Date.now()
      pushPlayers()
    })
    cn.on('error', () => { })
  }
  function admit(cn, m) {
    const tok = typeof m.token === 'string' ? m.token.slice(0, 64) : ''
    const name = cleanName(m.name)
    const now = Date.now()
    let s = tok ? seats.find((x) => x && x.idx > 0 && x.token === tok) : null
    if (s) {
      if (s.conn && s.conn !== cn) { const old = s.conn; s.conn = null; try { old.close() } catch (e) { } }
      s.conn = cn; s.online = true; s.offSince = 0; s.lastSeen = now
      if (name) s.name = name
    } else {
      let idx = [1, 2, 3].find((i) => !seats[i])
      if (idx === undefined) idx = [1, 2, 3].find((i) => seats[i] && !seats[i].online && now - seats[i].offSince > RETRY_FOR_MS)
      if (idx === undefined) { send(cn, { t: 'full' }); setTimeout(() => { try { cn.close() } catch (e) { } }, 400); return null }
      s = seats[idx] = { idx, name, token: tok, conn: cn, online: true, lastSeen: now, offSince: 0, keys: [] }
    }
    send(cn, { t: 'welcome', v: 1, idx: s.idx, code, players: hostPlayers(), state: snap })
    pushPlayers()
    return s
  }
  function guestKey(seat, key) {
    if (typeof key !== 'string' || !/^[\w.-]{1,24}$/.test(key)) return
    const now = Date.now()
    seat.keys = (seat.keys || []).filter((t) => now - t < 1000)
    if (seat.keys.length >= 25) return // more than 25 presses a second: ignore
    seat.keys.push(now)
    emit('key', { key, from: seat.idx })
  }
  function sendState(obj) {
    if (phase !== 'host') return false
    let c
    try { c = JSON.parse(JSON.stringify(obj === undefined ? null : obj)) } catch (e) { console.warn('[FS] sendState needs plain JSON', e); return false }
    snap = c
    if (sendTimer) return true
    const wait = STATE_GAP_MS - (Date.now() - lastSend)
    if (wait <= 0) flushState(); else sendTimer = setTimeout(flushState, wait)
    return true
  }
  function flushState() { sendTimer = null; lastSend = Date.now(); broadcast({ t: 'state', s: snap }) }

  // ---------- guest ----------
  async function join(raw, name) {
    need()
    const c = normCode(raw)
    if (!CODE_RE.test(c)) { const e = errObj('bad-code', 'A session code has 4 letters or numbers (no O, I, 0 or 1).'); setStatus(e.message); throw e }
    leave(true)
    const my = ++epoch
    myName = cleanName(name)
    phase = 'connecting'; code = c
    setStatus('Connecting…')
    try {
      const p = await openPeer()
      if (my !== epoch) { try { p.destroy() } catch (e) { } throw errObj('cancelled', 'Cancelled.') }
      peer = p
      wirePeer(p, my)
      await connectHost(my)
      startTick(my)
    } catch (e) {
      if (my === epoch) { reset(); setStatus(errText(e, c)) }
      throw toError(e, c)
    }
  }
  function connectHost(my) {
    return new Promise((resolve, reject) => {
      let done = false
      const p = peer
      const finish = (err) => { if (done) return; done = true; clearTimeout(to); p && p.off('error', onPeerErr); err ? reject(err) : resolve() }
      let cn
      try { cn = p.connect(PREFIX + code, { reliable: true, serialization: 'json', metadata: { app: 'fufu-lab', v: 1 } }) } catch (e) { finish(e); return }
      if (!cn) { finish(errObj('network')); return }
      const onPeerErr = (e) => { if (e && e.type === 'peer-unavailable') { try { cn.close() } catch (x) { } finish(e) } }
      p.on('error', onPeerErr)
      const to = setTimeout(() => { try { cn.close() } catch (e) { } finish(errObj('timeout')) }, JOIN_TIMEOUT_MS)
      cn.on('open', () => { if (my === epoch) send(cn, { t: 'hello', v: 1, name: myName, token }) })
      cn.on('data', (raw) => {
        if (my !== epoch) return
        const m = unchunk(cn, raw)
        if (!m || typeof m.t !== 'string') return
        if (cn === conn || !done) hostSeen = Date.now()
        if (m.t === 'welcome') {
          if (done) return
          if (!Number.isInteger(m.idx) || m.idx < 1 || m.idx > 3) { finish(errObj('error')); return }
          const again = lostAt > 0
          me = m.idx; conn = cn; connected = true; lostAt = 0; phase = 'guest'
          players = sanitizePlayers(m.players)
          finish(null)
          firePlayers()
          if (m.state !== undefined && m.state !== null) { lastState = m.state; emit('state', m.state) }
          setStatus(again ? `Back in the session as Learner ${me + 1}` : `Connected as Learner ${me + 1}`)
          return
        }
        if (m.t === 'full') { finish(errObj('full')); setTimeout(() => { try { cn.close() } catch (e) { } }, 50); return }
        if (cn !== conn) return
        if (m.t === 'players') { players = sanitizePlayers(m.players); firePlayers() }
        else if (m.t === 'state') { lastState = m.s; emit('state', m.s) }
        else if (m.t === 'end') endAsGuest('The group session has ended.')
      })
      cn.on('close', () => {
        if (my !== epoch) return
        if (!done) { finish(errObj('timeout')); return }
        if (cn === conn) lost(my)
      })
      cn.on('error', (e) => { if (!done) { try { cn.close() } catch (x) { } finish(e) } })
    })
  }
  function lost(my) {
    if (my !== epoch || phase !== 'guest') return
    const c = conn; conn = null; connected = false
    try { c && c.close() } catch (e) { }
    if (!lostAt) lostAt = Date.now()
    setStatus('Connection lost, trying again')
    retry(my, true)
  }
  function retry(my, now) {
    clearTimeout(retryTimer)
    if (my !== epoch) return
    if (Date.now() - lostAt > RETRY_FOR_MS) { endAsGuest('Connection lost. The group session has ended.'); return }
    retryTimer = setTimeout(async () => {
      if (my !== epoch || connected) return
      try {
        await ensurePeer(my)
        await connectHost(my)
      } catch (e) {
        if (my !== epoch) return
        if (e && e.type === 'full') { endAsGuest('Your seat was given to someone else. The session is full.'); return }
        retry(my, false)
      }
    }, now ? 0 : RETRY_MS)
  }
  async function ensurePeer(my) {
    if (peer && !peer.destroyed && !peer.disconnected) return
    if (peer && !peer.destroyed && peer.disconnected) {
      const p = peer
      await new Promise((resolve, reject) => {
        const t = setTimeout(() => { p.off('open', ok); reject(errObj('timeout')) }, 8000)
        const ok = () => { clearTimeout(t); resolve() }
        p.once('open', ok)
        try { p.reconnect() } catch (e) { clearTimeout(t); reject(e) }
      })
      return
    }
    const p = await openPeer()
    if (my !== epoch) { try { p.destroy() } catch (e) { } throw errObj('cancelled') }
    peer = p
    wirePeer(p, my)
  }
  function endAsGuest(text) { const p = peer; reset(); epoch++; if (p) setTimeout(() => { try { p.destroy() } catch (e) { } }, 200); setStatus(text) }
  function sendKey(key) {
    if (phase !== 'guest' || !connected || !conn) return false
    if (typeof key !== 'string' || !/^[\w.-]{1,24}$/.test(key)) return false
    return send(conn, { t: 'key', key })
  }

  // ---------- both ----------
  function startTick(my) {
    clearInterval(tick)
    let lastHb = Date.now()
    tick = setInterval(() => {
      if (my !== epoch) { clearInterval(tick); return }
      const now = Date.now()
      if (now - lastHb >= HB_MS) {
        lastHb = now
        if (phase === 'host') broadcast({ t: 'hb' })
        else if (phase === 'guest' && connected && conn) send(conn, { t: 'hb' })
      }
      if (phase === 'host') {
        let changed = false
        for (const s of seats) if (s && s.idx > 0 && s.online && now - s.lastSeen > DEAD_MS) { s.online = false; s.offSince = now; changed = true }
        if (changed) pushPlayers()
      } else if (phase === 'guest' && connected && now - hostSeen > DEAD_MS) lost(my)
    }, 1000)
  }
  function reset() {
    const had = currentPlayers().length > 0
    phase = 'idle'; peer = null; code = null; me = 0
    clearInterval(tick); tick = null; clearTimeout(retryTimer); retryTimer = null; clearTimeout(sendTimer); sendTimer = null
    seats = [null, null, null, null]; snap = null
    conn = null; connected = false; lostAt = 0; players = []; lastState = null
    if (had) firePlayers(); else paint()
  }
  function leave(quiet) {
    const was = phase
    const p = peer
    epoch++
    if (was === 'host') {
      broadcast({ t: 'end' })
      for (const s of seats) if (s && s.conn) { const c = s.conn; setTimeout(() => { try { c.close() } catch (e) { } }, 150) }
    } else if (was === 'guest' && conn) {
      send(conn, { t: 'bye' })
      const c = conn; setTimeout(() => { try { c.close() } catch (e) { } }, 150)
    }
    if (p) setTimeout(() => { try { p.destroy() } catch (e) { } }, 300)
    if (was === 'idle') return
    reset()
    if (!quiet) setStatus(was === 'host' ? 'You ended the group session.' : was === 'guest' ? 'You left the group session.' : '')
  }
  // a host that closes the page ends the session for everyone straight away
  addEventListener('pagehide', () => { if (phase === 'host') broadcast({ t: 'end' }) })

  // ---------- invite links (#join-CODE) ----------
  function readInvite() {
    const m = /^#join-([A-Za-z0-9]{4})$/.exec(location.hash)
    if (!m) return
    const c = normCode(m[1])
    if (!CODE_RE.test(c) || c === FS.invite) return
    FS.invite = c
    for (const el of boxes) {
      const ci = el.querySelector('#fs-code')
      if (ci) ci.value = c
      el.__fsCode = c
      if (phase === 'idle') el.__fsView = 'join'
    }
    paint()
    emit('invite', c)
  }

  // ---------- lobby ----------
  const boxes = new Set()
  function injectStyle() {
    if (document.getElementById('fs-style')) return
    const st = document.createElement('style')
    st.id = 'fs-style'
    st.textContent = `
.fs-box{--fs-ink:#1d2433;--fs-paper:#fbfaf6;--fs-line:#e3ddcf;--fs-blue:#2f6df6;--fs-soft:#5b6170;background:var(--fs-paper);background-image:repeating-linear-gradient(transparent 0 27px,rgba(47,109,246,.07) 27px 28px);color:var(--fs-ink);border:1.5px solid var(--fs-line);border-radius:18px;padding:14px 16px 16px;font:15px/1.45 Nunito,system-ui,sans-serif;box-shadow:0 8px 20px -14px rgba(29,36,51,.45);color-scheme:light}
.fs-box *{box-sizing:border-box;min-width:0}
.fs-h{font:700 20px/1.15 Fredoka,Nunito,sans-serif;margin:0 0 6px;color:var(--fs-ink)}
.fs-p{margin:0 0 8px}
.fs-lab{display:block;font-weight:800;font-size:14px;margin:10px 0 4px}
.fs-in{width:100%;min-height:44px;border:1.5px solid #cfc8b8;border-radius:12px;background:#fff;color:var(--fs-ink);font:700 16px Nunito,sans-serif;padding:0 12px}
.fs-in--code{font:700 24px Fredoka,Nunito,sans-serif;letter-spacing:.35em;text-transform:uppercase;max-width:9.5em}
.fs-in--link{font-size:16px;color:var(--fs-soft);margin-top:6px}
.fs-row{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 2px}
.fs-btn{min-height:44px;border-radius:999px;border:1.5px solid #cfc8b8;background:#fff;color:var(--fs-ink);font:800 15px Nunito,sans-serif;padding:0 16px;cursor:pointer}
.fs-btn--pri{background:var(--fs-blue);border-color:var(--fs-blue);color:#fff}
.fs-btn[disabled]{opacity:.5;cursor:not-allowed}
.fs-box :is(button,input):focus-visible{outline:3px solid var(--fs-ink);outline-offset:2px}
.fs-code{display:block;font:700 46px/1.05 Fredoka,Nunito,sans-serif;letter-spacing:.28em;margin:2px 0;color:var(--fs-ink);user-select:all;-webkit-user-select:all}
.fs-seats{list-style:none;margin:12px 0 4px;padding:0;display:grid;gap:6px}
.fs-seat{display:flex;align-items:center;gap:8px;min-height:42px;padding:6px 10px;border:1.5px solid #e0d9c9;border-radius:12px;background:#fff}
.fs-seat.is-empty{background:transparent;border-style:dashed;color:var(--fs-soft)}
.fs-seat.is-off{opacity:.55}
.fs-seat.is-me{border-color:var(--fs-blue);box-shadow:0 0 0 1.5px var(--fs-blue) inset}
.fs-dot{width:14px;height:14px;border-radius:50%;flex:none}
.fs-seat.is-empty .fs-dot{opacity:.35}
.fs-seat-n{font-weight:800;flex:none}
.fs-seat-name{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fs-tag{flex:none;font-size:13px;font-weight:800;border-radius:999px;padding:2px 9px;background:#efeadf;color:var(--fs-ink)}
.fs-seat.is-me .fs-tag{background:var(--fs-blue);color:#fff}
.fs-status{min-height:1.45em;margin:10px 0 0;font-weight:800}
.fs-hint{min-height:1.3em;margin:4px 0 0;font-size:13.5px;color:var(--fs-soft)}
.fs-note{margin:10px 0 0;font-size:13px;color:var(--fs-soft)}`
    document.head.appendChild(st)
  }
  function h(tag, props, ...kids) {
    const el = document.createElement(tag)
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue
      if (k === 'class') el.className = v
      else if (k === 'text') el.textContent = v
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
      else el.setAttribute(k, v === true ? '' : String(v))
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)))
    return el
  }
  function inviteLink() { return location.href.split('#')[0] + '#join-' + (code || '') }
  function seatList() {
    const by = {}
    for (const p of currentPlayers()) by[p.idx] = p
    const inSession = phase === 'host' || phase === 'guest'
    return h('ul', { class: 'fs-seats', 'aria-label': 'Learners in this session' }, [0, 1, 2, 3].map((i) => {
      const p = by[i], mine = inSession && i === me
      const tag = !p ? 'free seat' : mine ? 'you' : !p.online ? 'offline' : ''
      return h('li', { class: 'fs-seat' + (!p ? ' is-empty' : '') + (p && !p.online ? ' is-off' : '') + (mine ? ' is-me' : '') },
        h('span', { class: 'fs-dot', style: `background:${SEAT_COLORS[i]}` }),
        h('span', { class: 'fs-seat-n', text: `Learner ${i + 1}` }),
        h('span', { class: 'fs-seat-name', text: p ? p.name : '' }),
        tag ? h('span', { class: 'fs-tag', text: tag }) : null)
    }))
  }
  function hintFor(el, text) { const x = el.querySelector('.fs-hint'); if (x) { x.textContent = text; clearTimeout(x.__t); x.__t = setTimeout(() => { x.textContent = '' }, 4000) } }
  async function copy(el, text, target) {
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('no clipboard')
      await navigator.clipboard.writeText(text)
      hintFor(el, 'Copied. Send it to your friends.')
    } catch (e) {
      if (target) {
        if (target.select) { target.focus(); target.select() } else { const r = document.createRange(); r.selectNodeContents(target); const s = getSelection(); s.removeAllRanges(); s.addRange(r) }
      }
      hintFor(el, 'Selected: press Ctrl+C (⌘C on a Mac) to copy.')
    }
  }
  function build(el) {
    const view = el.__fsView || 'choose'
    const ok = !reasonText()
    const key = [ok, phase, view].join('|')
    if (el.__fsKey === key && el.firstChild) { refresh(el); return }
    // keep what was typed
    const nameIn = el.querySelector('#fs-name'), codeIn = el.querySelector('#fs-code')
    if (nameIn) el.__fsName = nameIn.value
    if (codeIn) el.__fsCode = codeIn.value
    el.__fsKey = key
    const statusEl = h('p', { class: 'fs-status', role: 'status', 'aria-live': 'polite', text: status })
    const hint = h('p', { class: 'fs-hint', 'aria-live': 'polite' })
    const note = h('p', { class: 'fs-note', text: NOTE })
    let body
    if (!ok) {
      body = [h('h3', { class: 'fs-h', text: 'Study together' }), h('p', { class: 'fs-p', text: reasonText() })]
    } else if (phase === 'host') {
      const codeEl = h('output', { class: 'fs-code', 'aria-label': `Session code ${String(code).split('').join(' ')}`, text: code })
      const linkIn = h('input', { class: 'fs-in fs-in--link', id: 'fs-link', readonly: true, 'aria-label': 'Invite link', value: inviteLink() })
      body = [
        h('h3', { class: 'fs-h', text: 'Group session' }),
        h('p', { class: 'fs-p', text: 'Send this code to up to three friends. They open this page and press "Join with a code".' }),
        codeEl,
        h('div', { class: 'fs-row' },
          h('button', { class: 'fs-btn fs-btn--pri', type: 'button', text: 'Copy code', onclick: () => copy(el, code, codeEl) }),
          h('button', { class: 'fs-btn', type: 'button', text: 'Copy invite link', onclick: () => copy(el, inviteLink(), linkIn) })),
        linkIn, hint, seatList(), statusEl,
        h('div', { class: 'fs-row' }, h('button', { class: 'fs-btn', type: 'button', text: 'End session', onclick: () => leave() })),
      ]
    } else if (phase === 'guest') {
      body = [
        h('h3', { class: 'fs-h', text: `Group session ${code}` }),
        h('p', { class: 'fs-p' }, h('span', { class: 'fs-dot', style: `display:inline-block;vertical-align:-1px;margin-right:6px;background:${SEAT_COLORS[me]}` }), `You are Learner ${me + 1}.`),
        seatList(), statusEl,
        h('div', { class: 'fs-row' }, h('button', { class: 'fs-btn', type: 'button', text: 'Leave', onclick: () => leave() })),
      ]
    } else {
      const busy = phase === 'connecting'
      const nameField = [h('label', { class: 'fs-lab', for: 'fs-name', text: 'Your first name (optional)' }),
        h('input', { class: 'fs-in', id: 'fs-name', maxlength: 12, autocomplete: 'given-name', value: el.__fsName || '', disabled: busy })]
      const name = () => (el.querySelector('#fs-name') || {}).value || ''
      if (view === 'join') {
        const doJoin = () => { const c = (el.querySelector('#fs-code') || {}).value || ''; join(c, name()).catch(() => { }) }
        const codeField = h('input', {
          class: 'fs-in fs-in--code', id: 'fs-code', maxlength: 4, inputmode: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false',
          'aria-describedby': 'fs-code-help', value: el.__fsCode || FS.invite || '', disabled: busy,
          oninput: (e) => { const t = e.target, v = normCode(t.value).split('').filter((ch) => ALPHA.includes(ch)).join('').slice(0, 4); if (t.value !== v) t.value = v },
          onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); doJoin() } },
        })
        body = [
          h('h3', { class: 'fs-h', text: 'Join a group session' }),
          h('label', { class: 'fs-lab', for: 'fs-code', text: 'Session code' }), codeField,
          h('p', { class: 'fs-hint', id: 'fs-code-help', text: 'Letters and the numbers 2 to 9. Codes have no O, I, 0 or 1.' }),
          ...nameField,
          h('div', { class: 'fs-row' },
            h('button', { class: 'fs-btn fs-btn--pri', type: 'button', text: busy ? 'Joining…' : 'Join', disabled: busy, onclick: doJoin }),
            busy ? h('button', { class: 'fs-btn', type: 'button', text: 'Cancel', onclick: () => { leave(true); setStatus('') } })
              : h('button', { class: 'fs-btn', type: 'button', text: 'Back', onclick: () => { el.__fsView = 'choose'; setStatus(''); build(el) } })),
          statusEl,
        ]
      } else {
        body = [
          h('h3', { class: 'fs-h', text: 'Study together' }),
          h('p', { class: 'fs-p', text: 'Up to 4 learners, each on their own computer or tablet, learn on one fufu together and take turns.' }),
          ...nameField,
          h('div', { class: 'fs-row' },
            h('button', { class: 'fs-btn fs-btn--pri', type: 'button', text: busy ? 'Starting…' : 'Start a group session', disabled: busy, onclick: () => host(name()).catch(() => { }) }),
            busy ? h('button', { class: 'fs-btn', type: 'button', text: 'Cancel', onclick: () => { leave(true); setStatus('') } })
              : h('button', { class: 'fs-btn', type: 'button', text: 'Join with a code', onclick: () => { el.__fsView = 'join'; setStatus(''); build(el); const c = el.querySelector('#fs-code'); c && c.focus() } })),
          statusEl,
        ]
      }
    }
    el.replaceChildren(h('div', { class: 'fs-box' }, body, note))
  }
  function refresh(el) {
    const st = el.querySelector('.fs-status'); if (st && st.textContent !== status) st.textContent = status
    const ul = el.querySelector('.fs-seats'); if (ul) ul.replaceWith(seatList())
    const ci = el.querySelector('#fs-code'); if (ci && FS.invite && !ci.value) ci.value = FS.invite
  }
  function paint() { for (const el of boxes) { if (!el.isConnected) { boxes.delete(el); continue } build(el) } }
  function renderLobby(el) {
    if (!el) return
    injectStyle()
    boxes.add(el)
    if (!el.__fsView) el.__fsView = FS.invite && phase === 'idle' ? 'join' : 'choose'
    el.__fsKey = null
    build(el)
  }

  // ---------- public object ----------
  const FS = {
    debug: 1,
    invite: null,
    host, join, leave: () => leave(false), sendState, sendKey, renderLobby,
    onState: listen('state'), onKey: listen('key'), onPlayers: listen('players'), onStatus: listen('status'),
    onInvite(fn) { const off = listen('invite')(fn); if (FS.invite && typeof fn === 'function') setTimeout(() => { if (L.invite.has(fn)) fn(FS.invite) }, 0); return off },
    get available() { return !reasonText() },
    get reason() { return reasonText() },
    get role() { return phase === 'host' ? 'host' : phase === 'guest' ? 'guest' : 'solo' },
    get code() { return phase === 'host' || phase === 'guest' ? code : null },
    get me() { return phase === 'guest' ? me : 0 },
    get players() { return currentPlayers() },
    get status() { return status },
    get connected() { return phase === 'host' || (phase === 'guest' && connected) },
    get state() { return lastState },
    get _debug() { return { phase, peer, conn, seats, token } },
  }
  window.FS = FS
  readInvite()
  addEventListener('hashchange', readInvite)
})()
