/* SoCo classroom, the public edition: Level 1 only (parts/<id>.js) */
(function () {
  'use strict';
  const C = window.SoCoClass;
  C.brand = { home: 'box1', back: 'First page', lead: 'See every part in 3D, find out how it works, and put the kit together with your own hands.', won: 'You know every part now.', play: 'Program with SoCo' };
  C.stands = ['distance', 'sound', 'motor', 'led'];   // these stand upright: "Turn it over" turns them round, all others are turned upside down
  C.level({ id: 1, n: 'Level 1', t: 'Lights, sound and motion', d: 'Meet the Controller and the sensors. See how each part works, and build your first machine.', c: '#ff6f59', parts: ['controller', 'breadboard', 'resistor', 'led', 'button', 'buzzer', 'motor', 'light', 'sound', 'distance', 'kit1'], show: 'box1', play: '../soco-program/index.html' });
})();
