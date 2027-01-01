/*
 * SoCo hand gestures (window.SoCoGesture)
 *
 * PRIVACY: camera frames never leave the device. Hand tracking runs inside
 * this browser tab (MediaPipe, WebAssembly). The only network requests this
 * file makes are to load the vendored MediaPipe files and model from our own
 * site (vendor/mediapipe/). No frame, picture, point or event is sent anywhere.
 *
 * Plain script, no build step. Load it with <script src="gesture.js"></script>.
 *
 *   SoCoGesture.start({ video, onEvent, base })  -> Promise
 *   SoCoGesture.stop()
 *   SoCoGesture.feed(hands, tMs)                  test hook, same recogniser
 *   SoCoGesture.state                             for a debug overlay
 *   SoCoGesture.config                            thresholds (tunable)
 *   SoCoGesture.reset()                           forget all gesture memory
 *
 * Event x, y are 0..1 screen coordinates, mirrored like a selfie view.
 */
(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : globalThis;

  // Where this script lives, so 'vendor/mediapipe/' is found next to it,
  // whichever page loads it.
  var scriptURL = '';
  try {
    scriptURL = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) ||
      (root.location && root.location.href) || '';
  } catch (e) { scriptURL = ''; }

  // ---- Tunable thresholds. All distances are in "hand sizes" (wrist to
  // middle-finger knuckle) unless they say "screen". -------------------------
  var config = {
    pinchStart: 0.25,      // thumb tip to index tip below this: pinch starts
    pinchEnd: 0.38,        // ...above this: pinch ends (the gap stops flicker)
    pinchReach: 1.1,       // index tip must be this far from the wrist (not a fist)
    extendRatio: 1.15,     // finger straight: wrist-tip / wrist-middle joint above this
    curlRatio: 0.95,       // finger curled: the same ratio below this
    thumbUpRise: 0.6,      // thumb tip must be this far above the thumb knuckle
    swipeDist: 0.35,       // screen widths ...
    swipeWindowMs: 300,    // ...within this time
    swipeCooldownMs: 700,
    fastSpeed: 0.6,        // screen widths per second: faster = maybe a swipe, hold rotate back
    holdMs: 400,           // thumbs-up must be held this long
    fistHoldMs: 900,       // a fist clears the board, so it takes longer: no accidents
    lostGraceMs: 300,      // the camera may lose the hand this long before we believe it is gone
    poseGraceMs: 180,      // a pose may flicker this long without starting its hold again
    poseCooldownMs: 1000,
    depthStart: 0.13,      // open hand: this much bigger or smaller (13%) starts the one-hand zoom
    depthGain: 1.4,        // how strongly the distance of the hand zooms
    depthStillMs: 450,     // distance steady this long: the zoom is over, turning works again
    matchDist: 0.25,       // how far a wrist may jump between frames and still be "the same hand"
    hands: 0,              // 1: one hand, all others are ignored. 2: two hands hold the part (turn and zoom), one hand
                           // alone only points and pinches. 0: one hand does everything, two pinches also zoom
    touch: false,          // true: the hand works like a finger on a touch screen. Fingers apart: only the dot moves.
                           // Finger and thumb together: the finger is on the glass. Two hands pinching: zoom. No open-hand
                           // turning or zooming, no swipe, no fist: a hand that only moves changes nothing
    pinchEndFrames: 2,     // touch: the fingers must be apart this many pictures, so that one bad picture drops nothing
    maxFps: 30,
    aspect: 4 / 3,         // camera width / height; set from the real camera
    filter: { minCutoff: 1.2, beta: 4, dCutoff: 1 } // One Euro smoothing
  };

  // ---- One Euro filter (Casiez et al. 2012): smooth when still, quick when moving.
  function alpha(cutoff, dt) { var tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); }
  function OneEuro() { this.x = null; this.dx = 0; this.t = null; }
  OneEuro.prototype.filter = function (v, tMs) {
    if (this.t === null) { this.t = tMs; this.x = v; this.dx = 0; return v; }
    var dt = Math.max((tMs - this.t) / 1000, 1e-3);
    this.t = tMs;
    var p = config.filter;
    var d = (v - this.x) / dt;
    this.dx = this.dx + alpha(p.dCutoff, dt) * (d - this.dx);
    var cutoff = p.minCutoff + p.beta * Math.abs(this.dx);
    this.x = this.x + alpha(cutoff, dt) * (v - this.x);
    return this.x;
  };
  function Filter2() { this.fx = new OneEuro(); this.fy = new OneEuro(); }
  Filter2.prototype.filter = function (x, y, t) { return { x: this.fx.filter(x, t), y: this.fy.filter(y, t) }; };

  // ---- Geometry. Landmarks are 0..1 of the image; x is stretched by the
  // aspect so distances are true on a 4:3 camera.
  function dist(a, b) {
    var dx = (a.x - b.x) * config.aspect, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function screen(p) { return { x: 1 - p.x, y: p.y }; } // mirror like a selfie
  // touch: the dot hangs between the index knuckle and the finger tips. It stays put while the fingers close, where a
  // finger tip alone would slide off the button just before the press.
  function anchor(L) { return screen(mid(L[5], mid(L[4], L[8]))); }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

  var FINGERS = [[6, 8], [10, 12], [14, 16], [18, 20]]; // [middle joint, tip] of index..pinky

  // Look at one hand and describe its shape.
  function analyse(L) {
    var w = L[0];
    var size = dist(w, L[9]) || 1e-6;
    var ext = 0, curl = 0;
    for (var i = 0; i < 4; i++) {
      var r = dist(w, L[FINGERS[i][1]]) / (dist(w, L[FINGERS[i][0]]) || 1e-6);
      if (r > config.extendRatio) ext++;
      else if (r < config.curlRatio) curl++;
    }
    // Thumbs up: thumb tip well above its knuckle and above every other point.
    var thumbUp = (L[2].y - L[4].y) / size > config.thumbUpRise;
    for (var j = 0; j < 21 && thumbUp; j++) {
      if (j >= 2 && j <= 4) continue;
      if (L[4].y > L[j].y - 0.15 * size) thumbUp = false;
    }
    var pose = 'other';
    if (ext === 4) pose = 'open';
    else if (curl >= 3 && thumbUp) pose = 'thumbsup';
    else if (curl === 4) pose = 'fist';
    return {
      size: size,
      pinchRatio: dist(L[4], L[8]) / size,
      reach: dist(w, L[8]) / size,
      pose: pose
    };
  }

  // ---- Recogniser memory ---------------------------------------------------
  var onEvent = function () {};
  var delegateUsed = null; // 'GPU' or 'CPU' once the model is loaded
  var state, tracks, nextId, primaryId, pinchActive, lastPinchPos, zoomF, lastZoom, holdF, lastHold,
    sizeF, depthAt, depthOn, depthLast, depthRef, depthT,
    palmF, lastPalm, lastRaw, history, pending, lastSwipeT, holdPose, holdSince, holdFired, badSince, lastPoseT, lostSince;

  function reset() {
    state = {
      running: false, delegate: delegateUsed, count: undefined, mode: 'none', hands: [],
      pointer: null, frames: 0, fps: 0, lastEvent: null
    };
    if (api) api.state = state;
    tracks = []; nextId = 1; primaryId = null;
    pinchActive = false; lastPinchPos = null;
    zoomF = null; lastZoom = null; holdF = null; lastHold = null;
    lastSwipeT = -1e9; lastPoseT = {}; lostSince = null;
    resetMotion(); resetHold();
  }
  function resetMotion() { palmF = new Filter2(); lastPalm = null; lastRaw = null; history = []; pending = { dx: 0, dy: 0 };
    sizeF = new OneEuro(); depthAt = null; depthOn = false; }
  function resetHold() { holdPose = null; holdSince = 0; holdFired = false; badSince = null; }

  function emit(e, t) {
    e.t = t;
    state.lastEvent = e;
    try { onEvent(e); } catch (err) { if (root.console) console.error('SoCoGesture onEvent failed', err); }
  }

  // Give each hand a lasting id by matching wrists with the last frame.
  function match(hands) {
    var used = {}, out = [];
    hands.forEach(function (h) {
      var w = h.landmarks[0], best = null, bestD = config.matchDist;
      tracks.forEach(function (tr) {
        if (used[tr.id]) return;
        var d = dist(w, tr.w);
        if (d < bestD) { bestD = d; best = tr; }
      });
      if (!best) best = { id: nextId++, pinching: false, blocked: false, pointF: new Filter2(), pinchF: new Filter2() };
      used[best.id] = true;
      best.w = { x: w.x, y: w.y };
      out.push({ hand: h, track: best, info: analyse(h.landmarks) });
    });
    tracks = out.map(function (e) { return e.track; });
    return out;
  }

  // cancelled: the finger was not lifted, a second hand came in: it must not count as a press
  function endPinch(t, cancelled) {
    if (pinchActive) emit({ type: 'pinchend', x: lastPinchPos.x, y: lastPinchPos.y, cancelled: !!cancelled }, t);
    pinchActive = false;
  }

  // The recogniser. hands = [{ landmarks: [21 x {x,y,z}], handedness }].
  function process(hands, t) {
    hands = (hands || []).filter(function (h) { return h && h.landmarks && h.landmarks.length >= 21; });
    state.frames++;
    // One or two missed camera frames are normal: keep everything as it is (a held part stays held).
    if (!hands.length && state.count > 0) {
      if (lostSince === null) lostSince = t;
      if (t - lostSince < config.lostGraceMs) return;
    } else lostSince = null;
    var list = match(hands);
    if (config.hands === 1 && list.length > 1) { // keep the hand we already follow
      var keep = list.filter(function (e) { return e.track.id === primaryId; })[0] || list[0];
      list = [keep];
    }

    if (list.length !== state.count) { state.count = list.length; emit({ type: 'hand', count: list.length }, t); }

    state.hands = list.map(function (e) {
      return {
        id: e.track.id, handedness: e.hand.handedness, landmarks: e.hand.landmarks,
        pose: e.info.pose, pinchRatio: e.info.pinchRatio, pinching: e.track.pinching
      };
    });

    var prim = null;
    list.forEach(function (e) { if (e.track.id === primaryId) prim = e; });
    if (!prim) prim = list[0] || null;

    if (!prim) {
      endPinch(t); primaryId = null; state.mode = 'none'; state.pointer = null;
      lastZoom = null; resetMotion(); resetHold();
      return;
    }
    if (prim.track.id !== primaryId) { endPinch(t); primaryId = prim.track.id; resetMotion(); resetHold(); }

    // Pinch with hysteresis, for every hand.
    list.forEach(function (e) {
      var i = e.info, tr = e.track;
      if (!tr.pinching) {
        if (i.pinchRatio < config.pinchStart && i.reach > config.pinchReach) tr.pinching = true;
        tr.apart = 0;
      } else if (i.pinchRatio > config.pinchEnd) {
        tr.apart = (tr.apart || 0) + 1;
        if (!config.touch || tr.apart >= config.pinchEndFrames) { tr.pinching = false; tr.blocked = false; }
      } else tr.apart = 0;
    });
    state.hands.forEach(function (h, k) { h.pinching = list[k].track.pinching; h.primary = list[k] === prim; });

    // Pointer: index fingertip of the main hand, smoothed.
    var L = prim.hand.landmarks;
    var tip = config.touch ? anchor(L) : screen(L[8]);
    var p = prim.track.pointF.filter(tip.x, tip.y, t);
    state.pointer = p;
    emit({ type: 'point', x: p.x, y: p.y, gap: prim.info.pinchRatio }, t);

    // Two hands both pinching: zoom.
    var pinchers = list.filter(function (e) { return e.track.pinching; });
    if (list.length >= 2 && pinchers.length >= 2) {
      endPinch(t, true);
      pinchers.forEach(function (e) { e.track.blocked = true; }); // no drag after zoom until released
      var a = mid(pinchers[0].hand.landmarks[4], pinchers[0].hand.landmarks[8]);
      var b = mid(pinchers[1].hand.landmarks[4], pinchers[1].hand.landmarks[8]);
      if (!zoomF) zoomF = new OneEuro();
      var d = zoomF.filter(dist(a, b), t);
      if (lastZoom) emit({ type: 'zoom', factor: d / lastZoom }, t);
      lastZoom = d;
      if (config.hands === 2 && !config.touch) { // both hands hold the part: moving them together turns it
        if (!holdF) holdF = new Filter2();
        var c2 = screen(mid(a, b)), hp = holdF.filter(c2.x, c2.y, t);
        if (lastHold) emit({ type: 'rotate', dx: hp.x - lastHold.x, dy: hp.y - lastHold.y }, t);
        lastHold = hp;
      }
      state.mode = 'zoom';
      resetMotion(); resetHold();
      return;
    }
    zoomF = null; lastZoom = null; holdF = null; lastHold = null;

    // One hand pinching: press / drag / release.
    if (prim.track.pinching && !prim.track.blocked) {
      var m = screen(mid(L[4], L[8]));
      var q = config.touch ? p : prim.track.pinchF.filter(m.x, m.y, t); // touch: the same point as before the press, no jump
      lastPinchPos = q;
      emit({ type: pinchActive ? 'pinchmove' : 'pinchstart', x: q.x, y: q.y }, t);
      pinchActive = true;
      state.mode = 'pinch';
      resetMotion(); resetHold();
      return;
    }
    endPinch(t);
    if (!prim.track.pinching) prim.track.pinchF = new Filter2();

    // One open palm: rotate, or swipe when fast.
    if (list.length === 1 && prim.info.pose === 'open' && config.hands !== 2 && !config.touch) {
      state.mode = 'rotate';
      var c = { x: 0, y: 0 };
      [0, 5, 9, 13, 17].forEach(function (k) { c.x += L[k].x / 5; c.y += L[k].y / 5; });
      var raw = screen(c);
      var sp = palmF.filter(raw.x, raw.y, t);

      history.push({ t: t, x: raw.x, y: raw.y });
      while (history.length && t - history[0].t > config.swipeWindowMs) history.shift();

      var cooling = t - lastSwipeT < config.swipeCooldownMs;
      if (!cooling && history.length > 1) {
        var h0 = history[0], sdx = raw.x - h0.x, sdy = raw.y - h0.y;
        if (Math.abs(sdx) > config.swipeDist && Math.abs(sdx) > 2 * Math.abs(sdy)) {
          emit({ type: 'swipe', dir: sdx > 0 ? 'right' : 'left' }, t);
          lastSwipeT = t; cooling = true;
          history = [{ t: t, x: raw.x, y: raw.y }];
          pending = { dx: 0, dy: 0 };
        }
      }

      var fast = false;
      if (lastRaw) {
        var dt = Math.max((t - lastRaw.t) / 1000, 1e-3);
        fast = Math.abs(raw.x - lastRaw.x) / dt > config.fastSpeed;
      }

      // One-hand zoom: the open hand comes closer (bigger) or goes away (smaller).
      var ls = Math.log(sizeF.filter(Math.max(prim.info.size, 1.3 * dist(L[5], L[17])), t));
      if (depthAt === null) depthAt = ls;
      if (!depthOn) {
        if (Math.abs(ls - depthAt) > config.depthStart && !cooling) { depthOn = true; depthLast = depthRef = ls; depthT = t; }
        else depthAt += (ls - depthAt) * 0.04; // slow drift is not a zoom
      } else {
        if (Math.abs(ls - depthRef) > 0.03) { depthRef = ls; depthT = t; }
        emit({ type: 'zoom', factor: Math.exp((ls - depthLast) * config.depthGain) }, t);
        depthLast = ls;
        if (t - depthT > config.depthStillMs) { depthOn = false; depthAt = ls; }
      }
      if (depthOn) { pending = { dx: 0, dy: 0 }; state.mode = 'zoom'; }
      else if (lastPalm && !cooling) {
        var rdx = sp.x - lastPalm.x, rdy = sp.y - lastPalm.y;
        if (fast) { pending.dx += rdx; pending.dy += rdy; } // maybe a swipe: wait
        else {
          rdx += pending.dx; rdy += pending.dy; pending = { dx: 0, dy: 0 };
          if (Math.abs(rdx) > 1e-5 || Math.abs(rdy) > 1e-5) emit({ type: 'rotate', dx: rdx, dy: rdy }, t);
        }
      } else if (cooling) {
        pending = { dx: 0, dy: 0 };
      }
      lastPalm = sp;
      lastRaw = { t: t, x: raw.x, y: raw.y };
    } else {
      state.mode = prim.info.pose === 'open' ? 'point' : (prim.info.pose === 'other' ? 'point' : prim.info.pose);
      resetMotion();
    }

    // Thumbs up / fist held still for a moment: fire once per hold.
    var pose = prim.info.pose;
    if (config.touch && pose === 'fist') pose = 'other';
    if (pose === holdPose) badSince = null;
    else {
      if (badSince === null) badSince = t;
      var held = holdPose === 'thumbsup' || holdPose === 'fist';
      if (!held || t - badSince >= config.poseGraceMs) { holdPose = pose; holdSince = t; holdFired = false; badSince = null; }
    }
    if (pose === holdPose && (pose === 'thumbsup' || pose === 'fist') && !holdFired &&
        t - holdSince >= (pose === 'fist' ? config.fistHoldMs : config.holdMs) &&
        t - (lastPoseT[pose] === undefined ? -1e9 : lastPoseT[pose]) >= config.poseCooldownMs) {
      emit({ type: pose }, t);
      holdFired = true; lastPoseT[pose] = t;
    }
  }

  // ---- Camera path -----------------------------------------------------------
  // The hand is found by gesture-worker.js on the processor, not on the graphics chip: on the Galaxy
  // Z Fold7 the GPU build runs without any error but never finds a hand, not even in Google's own
  // sample photo (measured 1-Jan-2027, versions 0.10.35 and 1.5.0).
  var worker = null, workerReady = null, busy = false, stream = null, video = null, ownVideo = false,
    raf = 0, lastRun = 0, lastVideoTime = -1, fpsCount = 0, fpsSince = 0;

  function plainError(err) {
    var n = err && err.name;
    if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError')
      return 'The camera is blocked for this page. Please allow the camera in the browser settings, then try again.';
    if (n === 'NotFoundError' || n === 'OverconstrainedError' || n === 'DevicesNotFoundError')
      return 'No front camera was found on this device.';
    if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError')
      return 'The camera is busy in another app. Close that app and try again.';
    if (err && err.code === 'unsupported')
      return 'This browser cannot use the camera here. Please open the page in Chrome, using the https:// address.';
    if (err && err.code === 'model')
      return 'The hand-tracking files could not be loaded. Please check the internet connection and reload the page.';
    return 'Hand control could not start. Please reload the page and try again.';
  }

  function loadTracker(base) {
    if (workerReady) return workerReady;
    delegateUsed = 'CPU';
    workerReady = new Promise(function (ok, no) {
      worker = new Worker(new URL('gesture-worker.js?v=2', scriptURL).href);
      worker.onmessage = function (e) {
        var m = e.data;
        if (m.ready) { ok(); return; }
        busy = false;
        if (m.failed) { no(new Error(m.failed)); trackerFailed(m.failed); return; }
        if (!state.running) return;
        fpsCount++;
        var now = performance.now();
        if (now - fpsSince >= 1000) { state.fps = Math.round(fpsCount * 1000 / (now - fpsSince)); fpsCount = 0; fpsSince = now; }
        state.ms = Math.round(m.ms);
        process(toHands(m), m.t);
      };
      worker.onerror = function (e) { no(new Error(e.message || 'worker')); trackerFailed(e.message); };
      worker.postMessage({ base: base });
    });
    workerReady.catch(function () { if (worker) worker.terminate(); worker = null; workerReady = null; });
    return workerReady;
  }
  function trackerFailed(why) {
    if (!state.running) return;
    emit({ type: 'error', message: plainError(null), detail: String(why) }, performance.now());
    if (worker) worker.terminate();
    worker = null; workerReady = null; stop();
  }

  function toHands(res) {
    var out = [], lms = (res && res.landmarks) || [], hd = (res && (res.handedness || res.handednesses)) || [];
    for (var i = 0; i < lms.length; i++) {
      var cat = hd[i] && hd[i][0];
      out.push({ landmarks: lms[i], handedness: cat ? (cat.categoryName || cat.displayName) : 'Right' });
    }
    return out;
  }

  function tick() {
    if (!state.running) return;
    raf = root.requestAnimationFrame(tick);
    var now = performance.now();
    if (busy || now - lastRun < 1000 / config.maxFps - 2) return; // one picture at a time: never a queue, never a delay that grows
    if (!video || video.readyState < 2 || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime; lastRun = now; busy = true;
    if (video.videoWidth && video.videoHeight) config.aspect = video.videoWidth / video.videoHeight;
    root.createImageBitmap(video).then(function (picture) {
      if (!worker || !state.running) { picture.close(); busy = false; return; }
      worker.postMessage({ picture: picture, t: now, holding: pinchActive, hands: config.hands }, [picture]);
    }, function () { busy = false; });
  }

  // start() called twice while the camera is still opening returns the same promise.
  var starting = null;
  function start(opts) {
    opts = opts || {};
    if (typeof opts.onEvent === 'function') onEvent = opts.onEvent;
    if (state.running) return Promise.resolve(state);
    if (!starting) starting = startCamera(opts).finally(function () { starting = null; });
    return starting;
  }

  async function startCamera(opts) {
    var base = new URL(opts.base || 'vendor/mediapipe/', scriptURL || undefined).href;
    if (base.slice(-1) !== '/') base += '/';
    try {
      var md = root.navigator && root.navigator.mediaDevices;
      if (!md || !md.getUserMedia || root.isSecureContext === false) { var u = new Error('unsupported'); u.code = 'unsupported'; throw u; }
      var modelP = loadTracker(base).catch(function (e) { var m = new Error('model: ' + (e && e.message)); m.code = 'model'; throw m; });
      modelP.catch(function () {}); // handled below
      stream = await md.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } }
      });
      video = opts.video || null; ownVideo = !video;
      if (ownVideo) {
        video = document.createElement('video');
        video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
        document.body.appendChild(video);
      }
      video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.autoplay = true;
      video.srcObject = stream;
      await video.play();
      await modelP;
      if (!stream) throw new Error('stopped'); // stop() was called while loading
      reset();
      state.running = true; lastVideoTime = -1; lastRun = 0; busy = false; fpsCount = 0; fpsSince = performance.now();
      raf = root.requestAnimationFrame(tick);
      return state;
    } catch (err) {
      releaseCamera();
      if (err && err.message === 'stopped') return state;
      emit({ type: 'error', message: plainError(err), detail: String(err && (err.name || err.message)) }, performance.now());
      throw err;
    }
  }

  function releaseCamera() {
    if (raf && root.cancelAnimationFrame) root.cancelAnimationFrame(raf);
    raf = 0;
    if (stream) stream.getTracks().forEach(function (tr) { tr.stop(); });
    stream = null;
    if (video) {
      video.srcObject = null;
      if (ownVideo && video.parentNode) video.parentNode.removeChild(video);
    }
    video = null; ownVideo = false;
  }

  function stop() {
    var wasRunning = state.running;
    state.running = false;
    releaseCamera();
    if (wasRunning) { lostSince = -1e9; process([], performance.now()); } // say "no hands", end any pinch
    state.mode = 'none';
  }

  var api = {
    start: start,
    stop: stop,
    feed: function (hands, tMs) { process(hands, tMs === undefined ? performance.now() : tMs); },
    reset: reset,
    config: config,
    state: null,
    version: '1.0',
    set onEvent(fn) { onEvent = typeof fn === 'function' ? fn : function () {}; },
    get onEvent() { return onEvent; }
  };
  reset();
  root.SoCoGesture = api;
})();
