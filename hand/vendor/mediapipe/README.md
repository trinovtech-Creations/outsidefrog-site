# MediaPipe Tasks Vision (vendored)

These files are copied here so the SoCo hand gestures load only from our own
site. Nothing is fetched from a CDN at run time.

| File | From | Version |
|---|---|---|
| `vision_bundle.mjs` | npm `@mediapipe/tasks-vision` | 0.10.35 |
| `wasm/vision_wasm_internal.js` + `.wasm` | same package (SIMD build) | 0.10.35 |
| `wasm/vision_wasm_nosimd_internal.js` + `.wasm` | same package (fallback for browsers without WASM SIMD) | 0.10.35 |
| `hand_landmarker.task` | https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task | float16 "latest", last-modified 26-Apr-2023, md5 `15318430ea3851670fe9914116a9cfad`, 7 819 105 bytes |

Downloaded 1-Jan-2027.

Not copied: `wasm/vision_wasm_module_internal.*` (only used when
`FilesetResolver.forVisionTasks(path, true)` asks for the ES-module loader,
which we do not), the `.cjs` bundle, the source maps and the TypeScript types.

Note: npm's `latest` tag for this package is now 1.5.0; 0.10.35 is the newest
0.10.x and was chosen on purpose (stable, well-known API).

SHA-256:

```
55d7ab624fbb70dcc5adc4ae6d7ea9cfcb569139d3dbfbf2b1deafcb966bc0fe  vision_bundle.mjs
e7fd9858e8e8f221d9b96eddc11f8e077f263e0b7bbd79d3cbe882b134274f8c  wasm/vision_wasm_internal.js
6a5c64584c2ab61c763b6e204afbdbc7ce1caf7f5216187322bca8df94f646bc  wasm/vision_wasm_internal.wasm
438d1fe8ff7f4d946025bc211c291543c037d8a3785ed4eee60f1f521b236296  wasm/vision_wasm_nosimd_internal.js
8a3092d34c79d3f57e6ba8592105e8a90f6b07c27891ffecd14cca428bfd3e31  wasm/vision_wasm_nosimd_internal.wasm
fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1  hand_landmarker.task
```

## Licence

MediaPipe and the hand landmarker model are (c) Google LLC, released under the
Apache License 2.0. The full text is in `LICENSE` next to this file. We have
not changed any of the files.

## Runs on the processor only

The hand model runs with the CPU delegate (see `../../gesture-worker.js`). The GPU delegate finds no hand on the Galaxy Z Fold7, without any error: 0 of 30 pictures with 0.10.35 and with 1.5.0, against 30 of 30 on the CPU (measured 1-Jan-2027 in Chrome). Test on a real phone before changing this.
