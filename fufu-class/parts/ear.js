/* fufu: the earphones. The pair lies on the desk; the bud in front is the one that comes apart, along its own axis */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI, A = [0.9245, -0.0759, 0.3735], along = (k) => A.map((a) => a * k);
  const FRONT = [-7.3, 6.4, 5.7], HOLE = [0.2, 5.3, -17.7];                                              // the middle of the skin, the small hole of the microphone
  // the way of the current: through the thin cable into the coil, and through the thick cable to the plug
  const TO_COIL = [[40.1, 0.8, -92], [47.3, 0.8, -87.1], [53.4, 0.8, -80.9], [57.7, 0.8, -73.3], [59.2, 1.2, -64.8], [57.3, 1.9, -56.3], [52.6, 1.6, -49], [46.2, 3.3, -43.1], [38.7, 2.7, -38.7], [30.8, 0.9, -35.2], [22.3, 0.8, -32.9], [13.8, 0.8, -31.3], [5.1, 0.8, -30.9], [-3.6, 0.8, -30.4], [-9.9, 1.6, -25], [-10.2, 3.5, -16.4], [-9.3, 2, -8], [-9.6, 3.9, -3], [-9.9, 5.2, 0.8], [-9.1, 6.5, 5]];
  const TO_PLUG = [[-35.4, 1.3, -82.8], [-39.9, 1.3, -75.4], [-40.8, 1.3, -66.8], [-39.3, 1.3, -58.2], [-37.5, 1.3, -49.7], [-35.2, 1.3, -41.3], [-32.1, 1.3, -33.2], [-29.1, 1.3, -25], [-27.5, 1.3, -16.4], [-26.6, 1.3, -7.8], [-25.1, 2.6, 0.8], [-22.1, 3.3, 9], [-19, 3.3, 16.5]], FROM_BOX = [[25, 2.6, -20.8], [32.5, 1.5, -24.8], [37.8, 1.3, -31.6], [41.7, 1.6, -39.4], [44.9, 3.4, -47.5], [48.6, 3.6, -55.4], [51.9, 2.9, -63.4], [51.2, 2.6, -72], [46.5, 2.2, -79.3], [39.8, 1.7, -84.7]];
  const bubble = (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#fff'; x.strokeStyle = '#2b3140'; x.lineWidth = 9; x.lineJoin = 'round'; x.beginPath(); x.moveTo(96, 186); x.lineTo(84, 244); x.lineTo(142, 194); x.arc(128, 104, 90, 1.41, 1.41 + 2 * PI - 0.56); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#17191f'; x.font = '700 130px Fredoka, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('b', 128, 108); };
  C.part('ear', {
    n: 'Earphones', tag: 'How sound gets to your ear', model: 'fufu-ear', view: [0.12, 0.62, 1], focus: [[-22, 0, -20], [34, 13, 31]], row: 105, size: 'one earphone is 23 mm long and 13 mm thick, the cable about 1.2 m',
    what: 'Every learner has a pair of earphones. One of them is opened here. It turns electricity into sound.',
    pieces: [
      P('Cable', 'The red cable brings the sound from fufu. It goes into the back half of the shell. A knot in there takes the pull, so the thin wires do not break.', 'is long and red', { out: [0, 0, 0] }),
      P('Magnet', 'A strong magnet in a steel cup. It pulls and pushes the coil without touching it.', 'is a strong magnet in a steel cup', { out: along(6) }),
      P('Coil', 'A very thin copper wire, wound round and round. The sound comes through it as electricity, and that makes the coil move.', 'is wound from thin copper wire', { out: along(11.5) }),
      P('Thin skin', 'It is thinner than paper, and the coil is glued to it. When the coil moves, the skin shakes and pushes the air. That is the sound you hear.', 'is round, thin and clear, and can shake', { out: along(16) }),
      P('Shell', 'The hard outside. It keeps the small parts safe. The sound leaves through the short tube, and a fine steel net keeps the dust out.', 'has a short tube with a fine net', { out: along(21.5) }),
      P('Soft tip', 'Soft silicone that fits into your ear. It keeps your sound in and the noise of the room out.', 'is soft and goes into your ear', { out: along(27.5) }),
      P('Microphone', 'fufu can listen too. When you say a letter, the microphone turns your voice into electricity.', 'listens to your voice', { out: [0, 5, 0] }),
      P('Small box', 'It covers the microphone. Your voice goes in through the small hole. Here the cable splits, one part for each ear.', 'has three round buttons and a small hole', { out: [0, 24, 0] }),
      P('Plug', 'It goes into the front of the keypad. It has four gold contacts: sound for the left ear, sound for the right ear, your voice, and the way back.', 'has a gold pin that goes into the keypad', { out: [5, 0, 10] }),
    ],
    demo: {
      t: 'Let fufu play a low or a high sound and watch the thin skin. Then speak yourself. We show the shaking much bigger and much slower than it is.',
      ui: [{ k: 's', type: 'pick', label: 'Sound', list: ['quiet', 'low sound', 'high sound', 'you speak'], v: 0 }],
      hide: ['Shell', 'Soft tip'], xray: { 'Small box': 0.3 }, box: [[-20, 0, -21], [24, 17, 14]], view: [0.5, 0.6, 1],
      eyes: [['All'], ['The skin', [[-17, 0, -3], [3, 13, 11]], [0.95, 0.42, 0.75]], ['The microphone', [[-6, 0, -26], [26, 14, -12]], [0.1, 0.8, 1]]],
      start(p, X) {
        X.a = X.flow(TO_COIL, 40, '#ffd21f', 2.2, { round: 0.5 }); X.b1 = X.flow(FROM_BOX, 11, '#ffd21f', 3.6, { round: 0.5 }); X.b2 = X.flow(TO_PLUG, 14, '#ffd21f', 3.6, { round: 0.5 }); X.air = X.waves(FRONT.map((a, i) => a + A[i] * 2), A, '#ffe3a0', 34, 4.4);
        X.voice = X.waves([HOLE[0], 19, HOLE[2] + 8], [0, 5.3 - 19, -8], '#ffe3a0', 15, 2.6); const m = new T.Sprite(new T.SpriteMaterial({ map: C.canvas(256, 256, bubble), transparent: true, depthWrite: false, toneMapped: false })); m.scale.set(14, 14, 1); m.position.set(HOLE[0] + 2.4, 26.5, HOLE[2] + 8); m.userData.flat = 1; X._g.add(m); X.bubble = m; X.ph = 0; X.was = -1;
      },
      tick(p, X, v, dt) {
        const play = v.s === 1 || v.s === 2, hz = v.s === 2 ? 2.4 : 1, w = 2 * PI * hz; if (v.s !== X.was) { X.was = v.s; X.tone(v.s === 1 ? 220 : v.s === 2 ? 660 : 0, 0.02); X.ph = 0; }
        const n = Math.floor(X.ph / (2 * PI)); X.ph += v.s ? w * dt : 0; const beat = Math.floor(X.ph / (2 * PI)) > n, k = play ? 0.62 * Math.sin(X.ph) : 0, d = along(k); p.h('skin').move(...d); p.h('coil').move(...d); if (beat) (play ? X.air : X.voice).send(play ? 1 : 0.8);
        // sound is a current that runs to and fro
        const c = 0.1 * Math.cos(X.ph) * hz; X.a.set(play ? c : 0); X.b1.set(v.s === 3 ? c * 2 : 0); X.b2.set(v.s === 3 ? c * 2 : 0); X.bubble.visible = v.s === 3;
      },
      read: (v) => ['No sound. The skin is still.', 'A low sound: the coil pulls and pushes the skin <b>slowly</b>.', 'A high sound: the skin shakes <b>faster</b>.', 'Your voice shakes a tiny skin in the <b>microphone</b>. The electricity runs back to fufu.'][v.s],
    },
    quiz: ['Which part pushes the air, so that you hear a sound?', 'The thin skin', 'The soft tip', 'The plug'], win: 'You built an earphone. Now fufu can talk to you, and you can talk to fufu.',
  });
})();
