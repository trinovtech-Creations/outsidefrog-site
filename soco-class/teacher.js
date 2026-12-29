/* The teacher who guides the child through the classroom: a drawn 2D figure with a few poses, blinking eyes and a moving mouth. */
(function () {
  'use strict';
  const SK = '#c98a63', SK2 = '#b87650', SK3 = '#e0a47c', HR = '#2a1b18', HR2 = '#46302a', KU = '#17697a', KU2 = '#0f5361', GO = '#e9a93a', GO2 = '#cf8f22';
  const f = (d, c, x) => `<path d="${d}" fill="${c}" ${x || ''}/>`, l = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x || ''}/>`;
  // an arm: sleeve from the shoulder over the elbow, then the bare forearm to the wrist
  const arm = (sx, sy, ex, ey, wx, wy) => { const k = 0.34, mx = ex + (wx - ex) * k, my = ey + (wy - ey) * k; return l(`M${ex} ${ey} L${wx} ${wy}`, SK, 25) + l(`M${sx} ${sy} L${ex} ${ey}`, KU, 45) + l(`M${ex} ${ey} L${mx} ${my}`, KU, 39) + l(`M${sx + 6} ${sy + 12} L${ex + 5} ${ey - 4}`, KU2, 8, 'opacity=".35"') + band(ex, ey, mx, my); };
  const band = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L * 14.500, ny = (bx - ax) / L * 14.500, dx = (bx - ax) / L * 16, dy = (by - ay) / L * 16; return l(`M${bx + dx + nx} ${by + dy + ny} L${bx + dx - nx} ${by + dy - ny}`, GO, 6); };
  const bangle = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${l('M-13 0 Q0 5 13 0', GO, 4)}</g>`;
  const at = (x, y, a, s, c) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s || 1})">${c}</g>`;
  // hands point up, the wrist is at 0,0
  const open = f('M-13 4 C-17 -14 -17 -26 -14 -34 C-6 -40 8 -40 15 -34 C18 -24 16 -10 13 4Z', SK) + l('M-11 -34 L-15 -62', SK, 9.5) + l('M-3 -38 L-4 -70', SK, 9.5) + l('M6 -38 L7 -68', SK, 9.5) + l('M13 -33 L18 -58', SK, 9) + l('M-12 -14 Q-25 -22 -30 -36', SK, 10) + l('M-7 -36 L-8 -44 M1.500 -38 L1.500 -47 M10 -36 L11 -44', SK2, 1.6) + l('M-8 -14 Q0 -22 10 -16', SK2, 1.6);
  const point = f('M-13 4 C-18 -10 -17 -26 -11 -32 C-2 -37 10 -35 15 -28 C18 -18 16 -6 13 4Z', SK) + l('M-8 -30 L-10 -66', SK, 10) + l('M2 -31 L4 -26', SK, 12) + l('M10 -28 L11 -22', SK, 11) + l('M-13 -12 Q-10 -22 2 -20', SK3, 9) + l('M-3 -33 L-2 -20 M7 -32 L8 -19', SK2, 1.6);
  const thumb = f('M-15 6 C-19 -6 -19 -22 -13 -29 C-2 -34 12 -32 17 -25 C20 -14 18 -2 13 6Z', SK) + l('M-10 -26 Q-14 -42 -9 -56', SK, 12) + l('M-6 -20 L14 -21 M-6 -11 L15 -12 M-6 -2 L13 -3', SK2, 1.8) + l('M-9 -56 L-8.500 -53', SK3, 6);
  const chin = f('M-13 4 C-17 -10 -15 -24 -9 -30 C0 -35 11 -32 15 -25 C17 -15 15 -4 12 4Z', SK) + l('M-7 -28 L-9 -54', SK, 9.5) + l('M3 -26 L5 -17 M-3 -27 L-2 -15 M9 -25 L11 -15', SK2, 1.6) + l('M-11 -16 Q-22 -26 -23 -38', SK, 9.5);
  const book = at(118, 372, -9, 1, `<rect x="-52" y="-66" width="104" height="134" rx="7" fill="#c2412f"/><rect x="-52" y="-66" width="13" height="134" rx="5" fill="#9c3023"/><rect x="-26" y="-44" width="62" height="34" rx="4" fill="#fff3d9"/>${l('M-15 -33 H25 M-15 -22 H12', '#c2412f', 4)}<path d="M50 -60 h5 v124 h-5z" fill="#fff8e8"/>`);
  const left = l('M104 284 L70 372', KU, 45) + l('M70 372 L84 392', KU, 39) + l('M97 296 L70 362', KU2, 8, 'opacity=".35"') + book + l('M78 396 L112 416', SK, 25) + bangle(88, 401, 125) + l('M112 412 L143 408', SK, 10) + l('M112 420 L146 419', SK, 10) + l('M112 428 L143 430', SK, 10) + l('M117 416 L142 413.500 M117 424 L143 424.500', SK2, 1.500);
  const right = {
    idle: arm(256, 284, 288, 376, 226, 412) + bangle(236, 406, 60) + l('M228 412 L190 414', SK, 12) + l('M226 420 L186 424', SK, 11) + l('M224 428 L190 433', SK, 10) + l('M220 416 L192 419 M220 424 L191 428', SK2, 1.500),
    wave: arm(256, 284, 316, 342, 332, 252) + bangle(330, 262, 8) + `<g class="tw">${at(334, 250, 10, 1, open)}</g>`,
    point: arm(256, 284, 300, 366, 350, 306) + bangle(343, 314, 42) + `<g class="tp">${at(352, 303, 52, 1, point)}</g>`,
    cheer: arm(256, 284, 306, 370, 318, 290) + bangle(317, 300, 8) + `<g class="tc">${at(319, 288, 6, 1.08, thumb)}</g>`,
    think: arm(256, 284, 294, 376, 222, 262) + bangle(230, 274, -42) + at(220, 259, -28, 0.95, chin),
  };
  const eye = (x) => `<g transform="translate(${x} 128)"><g class="te"><path d="M-12.500 1.500 C-8 -7.500 7 -8.500 12.500 0.500 C8 6.500 -7 7.500 -12.500 1.500Z" fill="#fffdfa"/><g class="ti"><circle cx="0.500" cy="-0.700" r="6.300" fill="#4a2a1a"/><circle cx="0.500" cy="-0.700" r="3.100" fill="#150b07"/><circle cx="2.700" cy="-3" r="1.800" fill="#fff"/></g></g><path class="tl" d="M-12.500 1.500 C-8 -7.500 7 -8.500 12.500 0.500 C8 6.500 -7 7.500 -12.500 1.500Z" fill="${SK}"/>${l('M-13 1.500 C-8 -8 7 -9 13 0', HR, 2.900)}${l('M-10 -9.500 C-5 -13.500 5 -13.800 10.500 -9.500', SK2, 1.400)}</g>`;
  const svg = `<svg viewBox="0 0 400 440" aria-hidden="true"><defs>
<linearGradient id="tF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d99c74"/><stop offset=".55" stop-color="${SK}"/><stop offset="1" stop-color="${SK2}"/></linearGradient>
<linearGradient id="tH" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b332c"/><stop offset=".5" stop-color="${HR}"/><stop offset="1" stop-color="#1b100e"/></linearGradient>
<linearGradient id="tK" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f7f92"/><stop offset="1" stop-color="${KU2}"/></linearGradient>
<linearGradient id="tD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4bd57"/><stop offset="1" stop-color="${GO2}"/></linearGradient></defs>
<g class="tb">
<g class="th">${f('M126 104 C116 150 116 196 128 226 C146 240 214 240 232 226 C244 196 244 150 234 104 C226 66 134 66 126 104Z', 'url(#tH)')}</g>
${f('M160 176 L160 222 C150 236 210 236 200 222 L200 176Z', SK2)}
${f('M180 218 C150 222 112 236 90 262 C78 280 82 330 92 360 C98 390 96 420 94 440 L266 440 C264 420 262 390 268 360 C278 330 282 280 270 262 C248 236 210 222 180 218Z', 'url(#tK)')}
${f('M150 222 L161 204 L199 204 L210 222 C204 254 189 268 180 271 C171 268 156 254 150 222Z', SK)}${f('M158 196 C166 210 194 210 202 196 L201 218 C194 228 166 228 159 218Z', SK2, 'opacity=".75"')}
${l('M151 222 C157 256 171 271 180 273 C189 271 203 256 209 222', GO, 5)}${l('M180 276 L180 338', GO, 3)}${[290, 306, 322].map((y) => `<circle cx="180" cy="${y}" r="3.200" fill="${GO}"/>`).join('')}
${f('M206 222 C226 226 246 236 258 248 C262 290 246 350 236 440 L204 440 C214 370 222 300 206 222Z', 'url(#tD)')}${l('M220 240 C234 300 226 370 218 438 M238 246 C246 300 238 360 229 438', GO2, 2, 'opacity=".7"')}
<g class="ta">${left}</g>${Object.keys(right).map((k) => (k === 'think' ? '' : `<g class="ta p-${k}">${right[k]}</g>`)).join('')}
<g class="th">
<ellipse cx="128" cy="134" rx="9" ry="14" fill="${SK2}"/><ellipse cx="232" cy="134" rx="9" ry="14" fill="${SK2}"/><circle cx="127" cy="151" r="4.500" fill="${GO}"/><circle cx="233" cy="151" r="4.500" fill="${GO}"/>
${f('M130 108 C127 146 134 172 154 191 C168 203 192 203 206 191 C226 172 233 146 230 108 C228 72 206 58 180 58 C154 58 132 72 130 108Z', 'url(#tF)')}
<ellipse cx="149" cy="158" rx="13" ry="8" fill="#e2775f" opacity=".28"/><ellipse cx="211" cy="158" rx="13" ry="8" fill="#e2775f" opacity=".28"/>
${eye(157)}${eye(203)}
<g class="tr">${l('M143 111 C149 105 160 104 169 109', HR2, 4.200)}${l('M191 109 C200 104 211 105 217 111', HR2, 4.200)}</g>
${l('M183 131 C185 143 188 149 186 153 C183 157 176 157 173 153', SK2, 2.400)}
<g class="m-smile">${f('M162 171 C170 168 176 169 180 170.500 C184 169 190 168 198 171 C192 181 168 181 162 171Z', '#b34b45')}${f('M166 172 C174 173.500 186 173.500 194 172 C188 177 172 177 166 172Z', '#fff')}${l('M160 170 Q162 171.500 163.500 171 M200 170 Q198 171.500 196.500 171', SK2, 1.800)}</g>
<g class="m-open">${f('M165 169 C174 166.500 186 166.500 195 169 C194 184 188 189 180 189 C172 189 166 184 165 169Z', '#7c2427')}${f('M167.500 170 C176 168.500 184 168.500 192.500 170 C191 174 169 174 167.500 170Z', '#fff')}<ellipse cx="180" cy="184.500" rx="8" ry="4" fill="#d8736e"/></g>
<g class="m-small">${f('M169 170 C175 167.500 185 167.500 191 170 C190 178 186 180.500 180 180.500 C174 180.500 170 178 169 170Z', '#7c2427')}${f('M171 170.500 C177 169.500 183 169.500 189 170.500 C187 173 173 173 171 170.500Z', '#fff')}</g>
<g class="m-think">${l('M169 172.500 C175 175.500 184 176 191 171.500', '#9c3f3b', 3.400)}</g>
${f('M127 126 C122 84 144 46 184 46 C222 46 240 82 233 126 C229 108 224 96 212 86 C196 92 172 88 160 74 C152 92 134 100 127 126Z', 'url(#tH)')}${l('M160 74 C164 62 172 54 182 51 M150 66 C142 76 136 88 134 100 M196 58 C212 64 222 76 227 92', '#6a4a40', 1.800, 'opacity=".55"')}
</g>
<g class="ta p-think">${right.think}</g>
</g></svg>`;
  window.SoCoTeacher = function () {
    const el = document.createElement('div'); el.className = 'teacher'; el.innerHTML = svg; let until = 0, base = 'idle';
    const set = (p) => { if (el.dataset.pose !== p) el.dataset.pose = p; }; set('idle');
    return { el, pose(p, sec) { set(p); until = sec ? performance.now() + sec * 1000 : 0; }, rest(p) { base = p; if (!until) set(p); }, tick(now) { if (until && now > until) { until = 0; set(base); } }, talk(on) { el.classList.toggle('talk', !!on); } };
  };
})();
