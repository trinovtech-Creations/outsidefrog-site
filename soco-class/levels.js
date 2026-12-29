/* SoCo classroom: the three levels and their lessons (parts/<id>.js) */
(function () {
  'use strict';
  const C = window.SoCoClass;
  C.brand = { home: 'box1' };
  C.stands = ['distance', 'sound', 'motor', 'servo', 'led', 'stereo', 'wheel'];   // these stand upright: "Turn it over" turns them round, all others are turned upside down
  C.level({ id: 1, n: 'Level 1', t: 'Lights, sound and motion', d: 'Meet the Controller and the sensors. Open each part, see how it works, and build your first machine.', c: '#ff6f59', parts: ['controller', 'breadboard', 'resistor', 'led', 'button', 'buzzer', 'motor', 'light', 'sound', 'distance', 'kit1'], show: 'box1', play: '../soco-sim/index.html' });
  C.level({ id: 2, n: 'Level 2', t: 'SoCo learns to see and hear', d: 'Add the AI module, a camera and a microphone. Find out how a machine recognises things.', c: '#3f8cff', plan: true, parts: ['ai2', 'camera', 'mic', 'speaker', 'screen', 'servo', 'imu', 'kit2'], show: 'box2' });
  C.level({ id: 3, n: 'Level 3', t: 'A robot that thinks', d: 'Two eyes, a ring of ears, a laser that draws maps, and a computer strong enough to put it all together.', c: '#21a883', plan: true, parts: ['ai3', 'stereo', 'micarray', 'lidar', 'wheel', 'kit3'], show: 'box3' });
})();
