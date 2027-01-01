/* Finds the hands in one camera picture, away from the page's main thread, so that the 3D stays smooth.
   The picture comes from the page in this same browser and is thrown away here: nothing is sent anywhere.
   Looking for two hands costs twice as much. So: one hand normally, a look for a second hand now and then, and two hands for as long as both are there. */
'use strict';
let mp, files, base, solo, duo, mode = 1, lastLook = 0, twoAt = 0, clock = 0;
const make = (n) => mp.HandLandmarker.createFromOptions(files, {
  baseOptions: { modelAssetPath: base + 'hand_landmarker.task', delegate: 'CPU' }, runningMode: 'VIDEO', numHands: n,
  minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5,
});
onmessage = async (e) => {
  const m = e.data;
  if (m.base) {
    try { base = m.base; mp = await import(base + 'vision_bundle.mjs'); files = await mp.FilesetResolver.forVisionTasks(base + 'wasm'); solo = await make(1); postMessage({ ready: true }); duo = await make(2); }
    catch (err) { postMessage({ failed: String(err && err.message || err) }); }
    return;
  }
  try {
    clock = Math.max(clock + 1, m.t); const t0 = performance.now(); let r;
    if (m.hands === 1) mode = 1;
    if (mode === 1) {
      r = solo.detectForVideo(m.picture, clock);
      if (duo && m.hands !== 1 && r.landmarks.length && (m.hands === 2 || !m.holding) && m.t - lastLook > (m.hands === 2 ? 450 : 800)) { lastLook = m.t; const two = duo.detectForVideo(m.picture, clock); if (two.landmarks.length > 1) { mode = 2; twoAt = m.t; r = two; } }
    } else {
      r = duo.detectForVideo(m.picture, clock);
      if (r.landmarks.length > 1) twoAt = m.t; else if (m.t - twoAt > 400) { mode = 1; lastLook = m.t; }
    }
    m.picture.close(); postMessage({ t: m.t, ms: performance.now() - t0, landmarks: r.landmarks, handedness: r.handedness });
  } catch (err) { postMessage({ failed: String(err && err.message || err) }); }
};
