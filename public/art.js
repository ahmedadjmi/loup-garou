'use strict';
// All the drawings: 24 villager portraits to choose from, and one illustrated card per role.
const ART = (() => {
  const W = '#1b1b33', B = '#f6ecd9', R = '#cf3527', O = '#f0b04f', T = '#1f63a8', G = '#5d7038', P = '#8a3b52', S = '#86aac0', N = '#6b4226';
  const p = (d, c, x = '') => `<path d="${d}" fill="${c}" ${x}/>`, c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const line = (d, col, w = 2) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const SK = ['#f4cfae', '#e3ad82', '#c68657', '#93592f', '#633a20'];

  const BACK = {
    long: h => p('M27 48Q25 17 50 17t23 31l3 32H24z', h),
    bob: h => p('M27 46Q26 18 50 18t23 28v16H27z', h),
    curly: h => [[30, 34, 11], [28, 48, 10], [39, 23, 11], [52, 19, 11], [64, 26, 11], [71, 38, 10], [72, 51, 9], [31, 60, 8], [70, 62, 8]].map(a => c(...a, h)).join(''),
    bun: h => c(50, 13, 10, h) + p('M29 44Q28 20 50 20t21 24z', h),
    braids: h => p('M28 46Q27 18 50 18t22 28z', h) + [27, 73].map(x => [54, 63, 72, 80].map((y, i) => c(x, y, 6 - i * .7, h)).join('')).join(''),
  };
  const FRONT = {
    part: h => p('M30 45Q30 22 50 22t20 23q-4-11-16-14-8 9-24 14z', h),
    fringe: h => p('M30 44Q30 22 50 22t20 22q-3-6-6-7H36q-4 2-6 7z', h),
    short: h => p('M30 46q-3-28 20-27 23-1 20 27-3-11-8-13-14 3-24 0-5 3-8 13z', h),
    spiky: h => p('M29 44l-3-14 8 2 0-12 9 6 6-11 6 10 9-6 1 12 8-1-3 14q-4-10-9-11H38q-6 2-9 11z', h),
    sides: h => p('M30 50q-5-14 2-20l3 9zM70 50q5-14-2-20l-3 9z', h),
  };
  const BEARD = {
    full: h => p('M30 48q0 32 20 32t20-32q-4 9-10 8-10-4-20 0-6 1-10-8z', h) + line('M45 63q5 2 10 0', B, 1.6),
    long: h => p('M30 48q0 26 20 50 20-24 20-50-4 9-10 8-10-4-20 0-6 1-10-8z', h) + line('M45 63q5 2 10 0', W, 1.6),
    stache: h => p('M50 56q-9-1-15 6 9 3 15-2 6 5 15 2-6-7-15-6z', h),
    goatee: h => p('M50 57q-7 0-8 3h16q-1-3-8-3zM44 67h12l-6 12z', h),
  };
  const HAT = {
    chechia: () => p('M30 35Q29 15 34 13q16-5 32 0 5 2 4 22-20-6-40 0z', R) + p('M30 35q20-6 40 0l-.2-5q-19.800-5-39.600 0z', '#a5261b') + line('M50 11q14-2 19 9', W, 2) + p('M67 19h5l1 13h-7z', W),
    turban: () => p('M27 39Q22 20 36 14q14-6 28 0 14 6 9 25-23-8-46 0z', B) + line('M29 33q20-13 40-15M30 25q16-8 28-10M36 37q18-10 36-9', '#cdb894', 2) + p('M43 13q7-6 14 0z', R),
    sefseri: () => p('M20 104Q14 12 50 10q36 2 30 94l-15 2q8-20 6-48 0-32-21-32T29 58q-2 28 6 48z', B) + line('M29 60q-1-35 21-35t21 35M24 74q0 16 3 28M76 74q0 16-3 28', '#d3c2a2', 1.800),
    fouta: k => p('M28 44Q24 14 50 13q26 1 22 31-4-14-22-14t-22 14z', k) + line('M30 34q4-12 20-12t20 12M33 25q6-7 17-7t17 7', B, 1.800) + p('M70 38l10 12-9-2-2 9z', k),
    coins: k => p('M28 44Q24 14 50 13q26 1 22 31-4-14-22-14t-22 14z', k) + [31, 37, 43.500, 50, 56.500, 63, 69].map((x, i) => c(x, 40 - [0, 5, 8, 9, 8, 5, 0][i], 2.600, O)).join(''),
    chef: () => p('M32 32V22q-10-3-6-12 6-7 13-3 5-8 14-5 7-4 13 2 10 1 8 11-1 5-6 7v10q-18-5-36 0z', B) + line('M32 28q18-5 36 0', '#c9b391'),
    straw: () => p('M12 36q38-16 76 0-38 5-76 0z', O) + p('M31 31q2-20 19-20t19 20q-19-6-38 0z', O) + p('M31 31q19-6 38 0l.3-5q-19-6-38.600 0z', R),
    hood: k => p('M22 74Q16 12 50 9q34 3 28 65l-8-4q4-44-20-46-24 2-20 46z', k),
    scarf: k => p('M27 60Q22 14 50 14t23 46q4 14 2 18H25q-2-4 2-18zM33 48q0 20 17 20t17-20q-1-19-17-19t-17 19z', k, 'fill-rule="evenodd"'),
    cap: k => p('M28 34q0-20 23-20 20 0 21 18l10 4q-28-6-54-2z', k),
    feather: k => p('M20 35q30-12 60-1-6-6-12-7-2-15-19-14-15 1-16 15-8 2-13 7z', k) + p('M62 25q4-18 18-22-2 16-14 23z', R) + line('M63 26 77 6', B, 1),
    beret: k => p('M26 33q-4-16 20-19 28-2 30 11 0 7-9 8-18-5-41 0z', k) + c(50, 13, 3, k),
    flowers: () => [[31, 32, R], [39, 26, B], [48, 23, O], [57, 24, R], [65, 29, B], [70, 36, O]].map(([x, y, f]) => c(x, y, 5.500, f) + c(x, y, 1.800, W)).join(''),
    helmet: () => p('M29 44V34q2-22 21-22t21 22v10l-7-5H36z', S) + p('M47 12h6v44h-6z', '#5b7c82') + c(34, 36, 1.500, W) + c(66, 36, 1.500, W),
    bandana: k => p('M29 37q1-19 21-19t21 19q-20-7-42 0z', k) + p('M70 34l12 4-6 3 3 8-10-9z', k) + c(42, 26, 1.500, B) + c(54, 25, 1.500, B) + c(62, 30, 1.500, B),
    night: k => p('M29 36q1-22 24-22 22 2 28 30l-8-6q-3-8-6-2-19-6-38 0z', k) + c(80, 46, 5, B) + p('M28 38q22-8 44 0l-1-6q-21-7-42 0z', B),
    top: k => p('M26 33q24-8 48 0v3q-24-6-48 0z', k) + p('M33 30l-2-26q19-5 38 0l-2 26q-17-5-34 0z', k) + p('M33 29q17-5 34 0l.4-6q-17-5-34.800 0z', R),
    bonnet: () => p('M26 52Q22 14 50 13t24 39l-6-2q0-20-18-20T32 50z', B) + line('M31 50q0-21 19-21t19 21', R, 2.500),
    bicorne: k => p('M12 34q8-6 16-22 22-10 44 0 8 16 16 22-38-10-76 0z', k) + line('M13 34q8-6 16-21 21-9 42 0 8 15 16 21', O, 2) + c(50, 21, 6, B) + c(50, 21, 3, R),
    witch: k => p('M10 36q40-15 80 0-40 6-80 0z', k) + p('M31 31Q42 14 40-6q16 6 14 8 10 10 15 29-19-6-38 0z', k) + p('M31 31q19-6 38 0l-1.500-6q-17-5-34 0z', R),
    circlet: () => line('M31 35q19-7 38 0', O, 3) + p('M50 25l4 7-4 5-4-5z', R),
  };
  // One person, on a 100 x 100 field.
  function person(o) {
    const k = SK[o.skin ?? 0], h = o.hc || W, dark = o.skin > 3 ? '#3b2010' : W;
    const eyes = o.closed ? line('M39 47q3.500 3 7 0M54 47q3.500 3 7 0', dark, 2) : o.eyes || (c(42.500, 47, 2.300, dark) + c(57.500, 47, 2.300, dark));
    return (o.back ? BACK[o.back](h) : '')
      + p(o.robe ? 'M4 124v-20q2-28 30-30h32q28 2 30 30v20z' : 'M10 124v-20q2-24 28-27h24q26 3 28 27v20z', o.cloth || R)
      + p('M42 60h16v15q-8 9-16 0z', k) + p('M42 67q8 6 16 0v3q-8 7-16 0z', '#0002')
      + (o.collar === 'jebba' ? p('M42 77l8 26 8-26-3-1-5 12-5-12z', o.cc || O) + line('M38 78l10 27M62 78l-10 27', o.cc || O, 1.800) + c(50, 94, 1.500, o.cc || O) + c(50, 101, 1.500, o.cc || O) : o.collar === 'v' ? p('M38 76l12 17 12-17-4-1-8 7-8-7z', o.cc || B) : o.collar === 'apron' ? p('M36 86h28v38H36zM36 86l-2-10h3l3 10zM64 86l2-10h-3l-3 10z', o.cc || B) : o.collar === 'ruff' ? [36, 43, 50, 57, 64].map(x => c(x, 77 - Math.abs(50 - x) / 6, 5, B)).join('') : '')
      + `<ellipse cx="50" cy="47" rx="20" ry="23" fill="${k}"/>` + c(30, 49, 3.500, k) + c(70, 49, 3.500, k)
      + p('M36 55a4 3 0 108 0 4 3 0 10-8 0zM56 55a4 3 0 108 0 4 3 0 10-8 0z', R, 'opacity=".2"')
      + eyes + line('M38.500 41.500q4-2 8 0M53.500 41.500q4-2 8 0', o.brow || h, 1.800) + line('M50 47l-2 7h3', '#0005', 1.500)
      + (BEARD[o.beard] ? BEARD[o.beard](h) : line(o.frown ? 'M44 64q6-3 12 0' : 'M44 62q6 4 12 0', dark, 1.800))
      + (o.front ? FRONT[o.front](h) : '') + (o.hat ? HAT[o.hat](o.hatc || W) : '')
      + (o.glasses ? `<g fill="#fff3" stroke="${W}" stroke-width="1.600"><circle cx="42" cy="47" r="6"/><circle cx="58" cy="47" r="6"/></g>` + line('M48 46q2-1 4 0', W, 1.600) : '')
      + (o.jasmine ? [[72, 38], [76, 42], [71, 44], [76, 35]].map(a => c(...a, 3, '#fff') + c(...a, 1, O)).join('') + line('M73 44l-2 9', G, 1.800) : '')
      + (o.patch ? p('M36 43h12q0 10-6 10t-6-10z', W) + line('M30 38l10 5M48 43l22-8', W, 1.500) : '') + (o.rings ? c(29.500, 56, 2.500, O) + c(70.500, 56, 2.500, O) : '')
      + (o.freckles ? [[39, 54], [42, 56], [45, 54], [55, 54], [58, 56], [61, 54]].map(a => c(...a, 1, '#0004')).join('') : '');
  }

  const gray = '#a89a92', ginger = '#b4471f', blond = '#d99a3b';
  const PEOPLE = [
    ['الخبّاز', O, { skin: 1, front: 'sides', hc: N, beard: 'stache', hat: 'chef', cloth: B, collar: 'v', cc: R }],
    ['الفلّاحة', T, { skin: 1, back: 'braids', front: 'part', hc: N, hat: 'straw', cloth: R, freckles: 1 }],
    ['الحدّاد', R, { skin: 3, beard: 'full', cloth: B, collar: 'apron', cc: N }],
    ['الراعي', G, { skin: 2, hat: 'hood', hatc: N, cloth: N, robe: 1, front: 'fringe', beard: 'goatee' }],
    ['النسّاجة', P, { skin: 2, hat: 'scarf', hatc: T, cloth: O, robe: 1 }],
    ['المزاودي', S, { skin: 1, front: 'sides', beard: 'stache', hc: W, hat: 'chechia', cloth: B, collar: 'jebba', cc: R }],
    ['الحوّات', '#e5d2b4', { skin: 2, front: 'short', beard: 'full', hat: 'cap', hatc: T, cloth: T, collar: 'v' }],
    ['الميمة', R, { skin: 0, front: 'part', hc: gray, glasses: 1, cloth: P, hat: 'sefseri' }],
    ['بيّاع الياسمين', T, { skin: 1, front: 'short', hc: W, hat: 'chechia', cloth: '#ded0b5', collar: 'jebba', jasmine: 1 }],
    ['الحنّانة', O, { skin: 4, back: 'curly', hc: W, hat: 'flowers', cloth: G, collar: 'jebba' }],
    ['الرسّام', G, { skin: 0, back: 'bob', front: 'fringe', hc: W, hat: 'beret', hatc: R, cloth: B, collar: 'v', cc: W }],
    ['الدرويش', S, { skin: 1, beard: 'long', hc: '#e4dacb', hat: 'turban', cloth: G, robe: 1 }],
    ['القهواجي', O, { skin: 2, front: 'sides', beard: 'stache', hc: W, hat: 'chechia', cloth: T, collar: 'apron' }],
    ['الفنّانة', R, { skin: 3, back: 'curly', cloth: O, collar: 'jebba', cc: W, rings: 1 }],
    ['الراقد', S, { skin: 1, front: 'fringe', hc: N, hat: 'night', hatc: T, cloth: B, closed: 1 }],
    ['العروسة', P, { skin: 0, back: 'long', front: 'part', hc: W, hat: 'coins', hatc: R, cloth: R, collar: 'jebba', rings: 1 }],
    ['البنّاي', B, { skin: 2, hat: 'bandana', hatc: O, beard: 'goatee', cloth: R, collar: 'v' }],
    ['الشطّاحة', S, { skin: 3, back: 'bun', front: 'part', hc: '#1b070d', rings: 1, cloth: R, brow: W, jasmine: 1 }],
    ['التلميذ', O, { skin: 1, front: 'short', hc: W, glasses: 1, cloth: T, collar: 'v' }],
    ['الكوّارجي', G, { skin: 0, front: 'spiky', hc: ginger, freckles: 1, cloth: R, collar: 'v' }],
    ['العطّار', R, { skin: 2, beard: 'full', hat: 'turban', cloth: O, collar: 'jebba', cc: W }],
    ['القابلة', T, { skin: 4, hat: 'scarf', hatc: B, cloth: R, robe: 1, glasses: 1 }],
    ['الجرّاية', P, { skin: 1, front: 'part', back: 'braids', hc: W, hat: 'fouta', hatc: T, cloth: B, collar: 'jebba', cc: T }],
    ['الشوّاشي', '#e5d2b4', { skin: 0, beard: 'full', front: 'sides', hc: gray, hat: 'chechia', cloth: P, collar: 'jebba' }],
  ];
  const avatar = i => { const a = PEOPLE[i] || PEOPLE[0]; return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${a[1]}"/>${person(a[2])}</svg>`; };

  // ---------- the role cards, on a 200 x 220 field ----------
  const at = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  const sky = (a, extra = '') => `<rect width="200" height="220" fill="${a}"/>${extra}`;
  const stars = [[20, 30], [48, 14], [170, 40], [184, 96], [14, 88], [150, 14], [30, 130], [188, 150]].map(([x, y]) => c(x, y, 1.800, B)).join('');
  const hut = (x, y, s, wall, lit) => at(x, y, s, p('M0 60V16h48v44z', wall) + p('M-2 12h52v6H-2z', wall) + p('M12 12a12 11 0 0124 0z', wall) + p('M17 60V44q7-11 14 0v16z', T) + p('M7 26h9v9H7zM32 26h9v9h-9z', lit));
  const hand = (x, y, k = SK[0], r = 9) => c(x, y, r, k);
  const bottle = (x, y, liquid, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${p('M-6-26H6v14q13 6 13 20 0 15-19 15T-19 8q0-14 13-20z', B)}${p('M-15 4h30q3 15-15 15T-15 4z', liquid)}${p('M-8-32H8v8H-8z', N)}${c(-5, 10, 2, B)}${c(5, 8, 1.500, B)}</g>`;
  const cardback = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-17" y="-25" width="34" height="50" rx="4" fill="${B}"/><rect x="-13" y="-21" width="26" height="42" rx="2" fill="${R}"/>${p('M-7-7l4 4h6l4-4 0 9-7 7-7-7z', B)}</g>`;

  const wolfHead = (fur, inner, eye, nose) => p('M18 220q2-60 40-84h84q38 24 40 84z', fur) + p('M42 18l34 34h48l34-34 8 62 14 34-24 10-20 36-36 30-36-30-20-36-24-10 14-34z', fur)
    + p('M50 36l20 24-16 14zM150 36l-20 24 16 14z', inner) + p('M60 88l28 12-6 10q-16-2-22-22zM140 88l-28 12 6 10q16-2 22-22z', eye) + c(77, 101, 4, W) + c(123, 101, 4, W)
    + p('M84 118h32l-6 14q-10 6-20 0z', nose) + p('M66 142q34 18 68 0-8 32-34 42-26-10-34-42z', fur === B ? W : R)
    + p('M70 144l7 15 7-11zM130 144l-7 15-7-11zM88 150l5 9 5-8zM112 150l-5 9-5-8zM84 176l5-11 5 14zM116 176l-5-11-5 14z', B);

  const SCENES = {
    guard: sky('#2c3f66', [0, 1, 2, 3, 4, 5].map(r => line(`M0 ${20 + r * 38}h200` + [0, 1, 2, 3].map(k => `M${(r % 2 ? 0 : 28) + k * 56} ${20 + r * 38}v38`).join(''), '#22335a', 3)).join('') + `<circle cx="46" cy="150" r="60" fill="${O}" opacity=".3"/>`)
      + at(24, 32, 1.550, person({ skin: 3, hat: 'hood', hatc: N, beard: 'full', cloth: N, robe: 1 })) + line('M168 220V60', '#3b2414', 8) + c(168, 56, 9, '#3b2414') + hand(168, 170, SK[3], 11)
      + line('M34 126q12-22 24 0', W, 3) + p('M32 126h28l5 10H27zM30 176h32v8H30z', W) + p('M31 136h30v40H31z', O) + p('M46 146q12 14 0 24-12-10 0-24z', R) + line('M31 136v40M61 136v40', W, 2.500) + hand(46, 116, SK[3], 10),
    elder: sky('#d9863f', c(100, 80, 74, O) + p('M0 170q100-40 200 0v50H0z', '#8e4a2a'))
      + at(24, 32, 1.550, person({ skin: 1, beard: 'long', hc: '#fff', hat: 'turban', cloth: '#7d5a3c', robe: 1, brow: '#d8ccba' }))
      + line('M168 220V70q0-20-18-18-14 4-8 16', N, 7) + hand(168, 156, SK[0], 11),
    idiot: sky(O, [[24, 40], [176, 30], [30, 150], [184, 130], [60, 18], [140, 14]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="9" height="9" fill="${[R, T, P][i % 3]}" transform="rotate(${i * 25} ${x} ${y})"/>`).join(''))
      + at(24, 56, 1.550, `<g>${person({ skin: 1, front: 'spiky', hc: N, cloth: T, collar: 'jebba' })}<g transform="rotate(24 60 20) translate(6 -6)">${HAT.chechia()}</g></g>` + p('M44 61q6 6 12 0l-1 8q-5 6-9 0z', R) + p('M22 88h12v11H22z', R) + p('M66 90h11v10H66z', O) + line('M22 88h12v11H22zM66 90h11v10H66z', B, 1) + [[73, 44], [77, 48], [72, 50]].map(a => c(...a, 3, '#fff') + c(...a, 1, O)).join('')),
    scapegoat: sky('#a9b58a', p('M0 160q90-30 200 4v56H0z', '#6f7f4c') + line('M0 130h200M0 154h200M24 112v70M176 112v70', '#8a6a48', 7))
      + p('M66 220q-6-60 34-76 40 16 34 76z', B) + line('M72 66Q30 38 22 72q-2 26 20 24 14-4 8-16M128 66q42-28 50 6 2 26-20 24-14-4-8-16', '#8a6f52', 14) + line('M60 54l-8 9M42 50l-2 12M28 58l6 9M24 76l12-1M140 54l8 9M158 50l2 12M172 58l-6 9M176 76l-12-1', '#6b5238', 2.500) + p('M66 88q-18 4-22 22 18 2 26-8zM134 88q18 4 22 22-18 2-26-8z', '#d8c4a8')
      + p('M62 72q38-36 76 0l-10 66q-28 34-56 0z', B) + p('M86 134q14 8 28 0-4 16-14 16t-14-16z', '#d9a99a') + p('M84 156q16 10 32 0l-8 34q-8 8-16 0z', '#d8c4a8')
      + c(80, 96, 8, O) + c(120, 96, 8, O) + `<rect x="74" y="94" width="12" height="4" fill="${W}"/><rect x="114" y="94" width="12" height="4" fill="${W}"/>` + line('M70 80l16 4M130 80l-16 4', '#8a7a66', 4) + line('M68 190q32 20 64 0', R, 9) + line('M126 196l50 24', N, 5),
    sister: sky('#7a5a78', stars + c(100, 46, 26, B))
      + at(-6, 62, 1.250, person({ skin: 1, back: 'long', front: 'part', hc: W, hat: 'fouta', hatc: R, cloth: R, robe: 1, collar: 'jebba' })) + `<g transform="translate(206 62) scale(-1.250 1.250)">${person({ skin: 1, back: 'long', front: 'part', hc: W, hat: 'fouta', hatc: T, cloth: T, robe: 1, collar: 'jebba' })}</g>`
      + hand(92, 200, SK[1], 10) + hand(108, 200, SK[1], 10),
    fox: sky('#3d5a46', p('M0 220V120l20-50 20 50 18-70 20 70 22-60 22 60 20-70 18 70 20-50 20 50v100z', '#2c4435'))
      + p('M50 220q0-56 50-70 50 14 50 70z', '#d9702c') + p('M78 220q0-40 22-54 22 14 22 54z', B) + p('M34 34l44 30h44l44-30-4 66-26 36-36 42-36-42-26-36z', '#d9702c') + p('M46 52l24 18-20 18zM154 52l-24 18 20 18z', W)
      + p('M38 100l44 8 18 40 18-40 44-8-26 36-36 42-36-42z', B) + line('M66 100q9-9 19 0M115 100q10-9 19 0', W, 5) + p('M90 162h20l-10 14z', W),
    bear: sky('#e2b36c', p('M0 176q100-26 200 0v44H0z', '#c98a4b') + hut(140, 116, 1.150, '#fff', '#8fc7e0'))
      + p('M78 220q-6-60 16-96l44-6q34 34 34 102z', '#d9a86a') + p('M80 40q-16 4-22 36l12 26 22-34zM134 40q16 4 22 36l-12 26-22-34z', '#a9743c') + p('M78 44q29-20 58 0l2 40-16 60q-15 12-30 0L76 84z', '#e6bd82') + p('M95 118h24l-2 26q-10 10-20 0z', W) + p('M97 112h20l-3 13h-14z', W)
      + c(91, 78, 5.500, B) + c(123, 78, 5.500, B) + c(91, 78, 3.300, W) + c(123, 78, 3.300, W) + p('M94 142h26l-4 14q-9 7-18 0z', R) + p('M96 142l4 7 4-7zM110 142l4 7 4-7z', B) + line('M88 168q22 14 46-2', R, 9) + c(110, 178, 5, O)
      + at(-16, 112, 1.020, person({ skin: 1, front: 'sides', beard: 'stache', hc: W, hat: 'chechia', cloth: B, collar: 'jebba', cc: T })) + line('M72 204q24 4 36-24', N, 4),
    raven: sky('#7d3a4a', c(118, 86, 66, B)) + line('M0 190q90-20 200-4M150 184l30-34', W, 9)
      + p('M44 70l34-10q10-30 40-28 32 4 34 46 2 50 26 82l-30-8-4 20-22-18q-40 0-46-46-2-22-8-32z', W) + p('M98 100q30 0 44 58-36 0-44-58z', '#4d2030') + c(98, 58, 7, R) + c(98, 58, 3, W) + line('M100 154v30M116 156v28', O, 5) + p('M22 196q16-30 34-34-2 24-26 40z', W, `stroke="${B}" stroke-width="2"`),
    villager: sky('#8fc7e0', c(158, 40, 24, O) + p('M0 150q60-24 200-8v80H0z', '#e2bd86') + hut(4, 92, 1.300, '#fff', '#8fc7e0') + hut(144, 96, 1.200, '#fff', '#8fc7e0'))
      + at(26, 62, 1.550, person({ skin: 1, front: 'short', hc: W, beard: 'stache', hat: 'chechia', cloth: B, collar: 'jebba', cc: R })) + p('M150 168h26l-4 34h-18z', '#d9e6d2') + p('M151.500 178h23l-2.500 24h-18z', '#a5651f') + p('M158 170q-8-12 2-16 2 8 0 16zM166 170q0-14 10-14-2 10-8 15z', G) + hand(152, 194, SK[1], 10),
    wolf: sky('#5b1c2c', stars + c(100, 92, 76, B)) + wolfHead(W, P, O, '#5b1c2c'),
    bigbad: sky(R, c(100, 92, 78, '#8e1f10')) + wolfHead('#3a2a26', '#8a5a48', B, W) + line('M124 66l24 46M132 64l8 12', '#c9907c', 4) + p('M40 206q60 26 120 0l6 14H34z', B) + p('M88 210l12 10 12-10z', R),
    white: sky('#27343f', stars + c(100, 92, 76, '#4d6472')) + wolfHead(B, '#d9a99a', R, '#8d7f78') + p('M100 40l7 16-7 14-7-14z', '#c9d4d6'),
    seer: sky('#1d4d58', stars + `<circle cx="100" cy="164" r="76" fill="${O}" opacity=".22"/>`)
      + at(30, 6, 1.400, person({ skin: 2, back: 'long', front: 'part', hc: W, hat: 'coins', hatc: P, cloth: P, robe: 1, rings: 1 }))
      + p('M100 212q-34-4-36-40-14-6-16-20 0-8 7-8 7 0 11 10l2-32q0-8 7-8t7 8v20l2-32q1-8 8-8h16q7 0 8 8l2 32v-20q0-8 7-8t7 8l2 32q4-10 11-10 7 0 7 8-2 14-16 20-2 36-36 40z', T) + p('M92 118q0-14 8-14t8 14v26H92z', T)
      + p('M72 170q28-26 56 0-28 26-56 0z', B) + c(100, 170, 11, S) + c(100, 170, 5, W) + c(100, 196, 3, O) + c(88, 192, 2, O) + c(112, 192, 2, O) + c(80, 122, 2, O) + c(120, 122, 2, O) + c(100, 116, 2, O),
    witch: sky('#3f3553', stars + c(36, 46, 22, B))
      + line('M28 146q-10-16 2-30t0-30M172 146q10-16-2-30t0-30', '#8d82a6', 4)
      + at(24, 30, 1.550, person({ skin: 0, front: 'part', hc: '#cfc6d6', brow: '#8f8799', hat: 'hood', hatc: W, cloth: W, robe: 1, collar: 'v', cc: P }) + c(57, 57, 1.600, '#7a4a3a'))
      + bottle(40, 172, G, -10) + bottle(160, 172, R, 10) + hand(50, 196, SK[0], 10) + hand(150, 196, SK[0], 10),
    hunter: sky('#c4785a', p('M0 220V96l16-44 16 44 14-60 18 70 18-40 16 46 22-66 18 60 16-50 16 56 14-30 16 40v96z', '#5d3a2c'))
      + at(24, 48, 1.550, person({ skin: 1, front: 'short', beard: 'full', hc: W, hat: 'chechia', cloth: N, robe: 1, collar: 'jebba' }))
      + `<g transform="rotate(-32 100 180)">${p('M-6 176h150v7H-6z', '#4a5a60')}${p('M96 173h40l66 8v22l-22 2-40-18h-44z', N)}${line('M126 188q2 10 12 6', W, 3)}</g>` + hand(72, 196, SK[1], 11) + hand(136, 164, SK[1], 11),
    cupid: sky('#e8927c', [[26, 34], [172, 28], [20, 110], [182, 104]].map(([x, y]) => at(x - 10, y - 9, .4, p('M32 56Q6 38 8 22 12 8 24 12q6 2 8 8 2-6 8-8 12-4 16 10 2 16-24 34z', R))).join(''))
      + at(24, 30, 1.550, person({ skin: 1, front: 'part', hc: N, hat: 'sefseri', cloth: R, collar: 'jebba', rings: 0 }))
      + at(64, 134, 1.120, p('M32 58Q4 38 6 22 10 6 24 11q6 2 8 9 2-7 8-9 14-5 18 11 2 16-26 36z', R)) + `<circle cx="92" cy="166" r="13" fill="none" stroke="${O}" stroke-width="5"/><circle cx="109" cy="166" r="13" fill="none" stroke="${O}" stroke-width="5"/>` + hand(60, 186, SK[1], 12) + hand(140, 186, SK[1], 12),
    girl: sky('#1b070d') + `<svg x="58" y="0" width="142" height="220" viewBox="58 0 142 220">${`<rect x="58" width="142" height="220" fill="${O}"/>` + at(20, 50, 1.600, person({ skin: 0, back: 'braids', front: 'fringe', hc: blond, cloth: R, collar: 'ruff', freckles: 1, eyes: c(42.500, 47, 3.500, W) + c(57.500, 47, 3.500, W) + c(41.300, 46, 1.200, B) + c(56.300, 46, 1.200, B) }))}</svg>`
      + p('M0 0h92v220H0z', T) + p('M92 0h6v220h-6z', '#143f6d') + line('M10 220V60Q46 6 82 60v160', '#143f6d', 3)
      + [[46, 44], [34, 54], [58, 54], [24, 68], [68, 68], [46, 84], [36, 94], [56, 94], [46, 104], [20, 96], [72, 96], [20, 124], [72, 124], [20, 152], [72, 152], [20, 180], [72, 180], [46, 160], [36, 170], [56, 170], [46, 180], [46, 206], [20, 206], [72, 206]].map(([x, y]) => c(x, y, 2.800, W)).join('') + `<circle cx="46" cy="130" r="8" fill="none" stroke="${O}" stroke-width="4"/>`
      + [0, 1, 2, 3].map(i => `<rect x="84" y="${138 + i * 9}" width="22" height="8" rx="4" fill="${SK[0]}"/>`).join(''),
    thief: sky('#38303f', stars + p('M130 24a26 26 0 1026 34 22 22 0 01-26-34z', B) + hut(4, 120, 1.300, '#5d6684', O))
      + at(24, 48, 1.550, person({ skin: 1, front: 'fringe', hc: W, hat: 'hood', hatc: N, cloth: N, robe: 1, eyes: p('M31 42q19-5 38 0-1 11-9 11-6 0-10-5-4 5-10 5-8 0-9-11z', W) + c(42.500, 47, 2.500, B) + c(57.500, 47, 2.500, B) }))
      + cardback(56, 178, -14) + cardback(146, 178, 14) + hand(68, 200, SK[1], 10) + hand(134, 200, SK[1], 10),
    captain: sky('#2a72b8', Array.from({ length: 12 }, (_, i) => `<path d="M100 110L${100 + 200 * Math.cos(i * .5236)} ${110 + 200 * Math.sin(i * .5236)}L${100 + 200 * Math.cos(i * .5236 + .26)} ${110 + 200 * Math.sin(i * .5236 + .26)}z" fill="#1f5f9f"/>`).join(''))
      + at(24, 42, 1.550, person({ skin: 2, front: 'sides', beard: 'stache', hc: gray, hat: 'chechia', cloth: B, robe: 1, collar: 'jebba' }))
      + line('M54 168l84 50', R, 9) + p('M136 160l7 15 17 2-13 11 4 17-15-9-15 9 4-17-13-11 17-2z', O) + c(136, 181, 5, R),
  };
  return { PEOPLE, avatar, has: r => Object.hasOwn(SCENES, r), scene: r => `<svg class="scene" viewBox="0 0 200 220" aria-hidden="true">${SCENES[r]}</svg>` };
})();
