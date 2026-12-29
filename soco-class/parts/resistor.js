/* Resistor */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, PI = Math.PI, INK = { orange: '#ee6a12', brown: '#5a2c12', red: '#c41d1a', black: '#17171a', yellow: '#f2c414', green: '#1d7a3a' };
  // name, the three rings, how much light is left
  const KIND = [['330 Ω', 'orange', 'orange', 'brown', 1], ['1 kΩ', 'brown', 'black', 'red', 0.42], ['10 kΩ', 'brown', 'black', 'orange', 0.07]], Y = 1.22, R = 0.92;
  C.part('resistor', {
    n: 'Resistor', tag: 'Keeps the light safe', model: 'resistor', view: [0.42, 0.4, 1], size: '6½ mm long and 2½ mm thick, without the legs',
    what: 'A resistor makes the path for electricity long and narrow. Less current gets through, so the light does not burn out.',
    focus: [[-5.4, 0, -1.4], [5.4, 2.6, 1.4]],
    pieces: [
      P('Ceramic rod', 'The middle of the resistor. It does not let electricity through, and it can take a lot of heat.', 'does not let electricity through', { out: [0, 0, 0] }),
      P('Carbon path', 'A dark layer of carbon, thinner than paper. A groove is cut round it, so electricity has to go round and round through a narrow strip. That way less current gets through.', 'electricity has to go round and round', { out: [0, 3.2, 0] }),
      P('Left leg and cap', 'A steel cap with a leg. It is pressed onto the end of the rod and touches the carbon. Electricity can come in here.', 'is the metal leg on the left', { out: [-2.6, 6.2, 0], sym: 'leg' }),
      P('Right leg and cap', 'The other leg. It does not matter which way round you put a resistor.', 'is the metal leg on the right', { out: [2.6, 6.2, 0], sym: 'leg' }),
      P('Coat with stripes', 'The hard lacquer protects the inside. The coloured rings are a code: orange, orange, brown means 330 ohms. Gold tells how exact it is.', 'has a colour code', { out: [0, 9.6, 0] }),
    ],
    demo: {
      t: 'Current runs through the legs and winds round the rod. Choose another resistor: the rings change, and the light gets weaker.',
      ui: [{ k: 'r', type: 'pick', label: 'Resistor', list: KIND.map((k) => k[0]), v: 0 }], xray: { 'Coat with stripes': 0.2 }, props: ['led'], box: [[-8, 0, -5], [19, 17, 3]], view: [0.12, 0.3, 1],
      start(p, X) {
        const path = [[-14, Y - 0.1, 0.1], [-9, Y, 0], [-3.6, Y, 0.1], [-2.7, Y + 0.6, 0.5]], N = 5.25, x0 = -1.2, x1 = 1.2; for (let i = 0; i <= 84; i++) { const a = PI / 2 + (i / 84) * N * 2 * PI; path.push([x0 + ((x1 - x0) * i) / 84, Y + Math.sin(a) * R, Math.cos(a) * R]); } path.push([2.7, Y + 0.6, 0.5], [3.6, Y, 0.1], [9, Y, 0], [14, Y - 0.1, -0.1]);
        X.f = X.flow(path, 34, '#ffd21f', 0.34, { round: 0.5 }); X.led = X.prop('led', [16, 0, -3]); X.halo = X.glow('#ff4a30', 13, [16, 23, -3]); X.lit = 1;
      },
      tick(p, X, v, dt) { const k = KIND[v.r]; ['ring1', 'ring2', 'ring3'].forEach((h, i) => p.h(h).colour(INK[k[i + 1]])); X.lit += (k[4] - X.lit) * Math.min(1, dt * 5); X.f.set(0.03 + 0.09 * k[4]); X.led.h('lamp').light('#ff2a18', X.lit * 2.4); X.halo.set(X.lit * 0.8); },
      read: (v) => { const k = KIND[v.r]; return `${k[1]}, ${k[2]}, ${k[3]} = <b>${k[0]}</b>. The light is ${['bright', 'weaker', 'very dim'][v.r]}.`; },
    },
    quiz: ['You change 330 Ω for 10 kΩ. What does the light do?', 'It gets much weaker', 'It gets brighter', 'It changes its colour'],
  });
})();
