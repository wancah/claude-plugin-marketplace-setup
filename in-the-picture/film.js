// IN THE PICTURE — the whole film on one timeline: window.render(t), t = 0 .. 50 s. 120 bpm, one beat = .5 s.
// Layers: LF people, LR their reflections, LX light on the water, LB the far school; sky.js composites them over the sunset.
(function () {
const W = innerWidth, H = innerHeight, K = H / 1080, B = .5, PI = Math.PI, TAU = PI * 2; window.DUR = 50;
const G = document.getElementById('g'), O = document.getElementById('o'); G.width = O.width = W; G.height = O.height = H;
const octx = O.getContext('2d'), mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const LF = mk(), LR = mk(), LX = mk(), LB = mk(), SM = mk(), [f, r, x_, b_] = [LF, LR, LX, LB].map(c => c.getContext('2d'));
const draw = SKY.make(G), { C, P, J, operate, walk, run, mix } = CAST, { lerp, cl } = FIG;
const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const ss = u => { u = cl(u); return u * u * (3 - 2 * u); }, eo = u => 1 - Math.pow(1 - cl(u), 3), ei = u => Math.pow(cl(u), 3), back = u => { u = cl(u) - 1; return 1 + u * u * (2.9 * u + 1.9); };
const key = (t, k, e = ss) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (k[i][2] || e)((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; };
const snap = (t, k, d = .13, e = back) => { let v = k[0][1]; for (let i = 1; i < k.length && t >= k[i][0]; i++) v = lerp(v, k[i][1], e((t - k[i][0]) / (k[i][2] || d))); return v; };
// poses that land on the beat: [[t, pose or t => pose, settle time], ...]
const val = (p, t) => typeof p === 'function' ? p(t) : p;
const seq = (t, k) => { t += .06; let v = val(k[0][1], t); for (let i = 1; i < k.length && t >= k[i][0]; i++) { const u = (t - k[i][0]) / (k[i][2] || .14); v = u >= 1 ? val(k[i][1], t) : mix(v, val(k[i][1], t), back(u)); } return v; };
const EV = window.EV = [], ev = (t, type, o) => EV.push({ t: +t.toFixed(4), type, ...o });

// ---------------------------------------------------------------- camera and layers
const project = (cam, x, y, z) => { const zz = Math.max(.05, z - (cam.cz || 0)), k = cam.f * H; return [W / 2 + ((x - cam.cx) / zz - (cam.yaw || 0)) * k, cam.hor * H + (cam.ch - y) / zz * k, k / zz]; };
function both(cam, x, y, z, s, face, fn, rot = 0) { const wl = project(cam, x, 0, z)[1], k = Math.abs(face) < .12 ? .12 * Math.sign(face || 1) : face;
  for (const [c, m] of [[f, 1], [r, -1]]) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); m > 0 ? c.rect(-10, -10, W + 20, wl + 12) : c.rect(-10, wl, W + 20, H); c.clip();
    const p = project(cam, x, y * m, z), q = p[2] * s; c.setTransform(q * k, 0, 0, -q * m, p[0], p[1]); if (rot) c.rotate(rot); c.fillStyle = c.strokeStyle = '#000'; fn(c); c.restore(); } }
const per = (cam, who, x, z, face, pose, o = {}) => both(cam, x, o.y || 0, z, who.s, face, c => { o.under && o.under(c); FIG.person(c, who, pose); o.over && o.over(c); });
const rig = (cam, x, z, face, h, sp = [1, 1, 1], o = { cam: 1 }) => both(cam, x, o.y || 0, z, 1, face, c => FIG.tripod(c, h, sp, o));
function ring(cam, x, z, rad, al, lw) { if (al <= .003 || rad <= 0) return; const p = project(cam, x, 0, z), rx = rad * p[2], ry = Math.max(.6, rx * cam.ch / (z - (cam.cz || 0))); if (p[0] + rx < -50 || p[0] - rx > W + 50) return;
  x_.globalAlpha = cl(al); x_.lineWidth = Math.max(1, lw * K); x_.beginPath(); x_.ellipse(p[0], p[1], rx, ry, 0, 0, TAU); x_.stroke(); x_.globalAlpha = 1;
  const g = Math.max(1.2, lw * 1.1 * K); r.save(); r.globalAlpha = cl(al * .5); r.lineWidth = g; r.beginPath(); r.ellipse(p[0], p[1] + g * .3, Math.max(.5, rx - g * 1.3), Math.max(.4, ry - g * .4), 0, 0, TAU); r.stroke(); r.restore(); }
function ripple(cam, x, z, age, big = 0) { if (age < 0 || age > 1.8) return; for (let j = 0; j < 2 + big; j++) { const a = age - j * .16; if (a > 0) ring(cam, x, z, .05 + (.4 + .22 * big) * Math.pow(a, .6), Math.pow(1 - a / 1.8, 2) * (.7 + .2 * big) * (j ? .6 : 1), 2.3); } }
function drops(cam, x, z, age, seed, n, big = 0) { if (age < 0 || age > 1) return; for (let i = 0; i < n; i++) { const vx = (hash(seed * 31 + i) - .5) * (1.7 + big), vy = 1 + hash(seed * 17 + i * 3) * (1.4 + big), y = vy * age - 4.9 * age * age; if (y < 0) continue;
  const p = project(cam, x + vx * age, y, z + (hash(seed * 7 + i) - .5) * .4 * age); x_.globalAlpha = .95; x_.beginPath(); x_.arc(p[0], p[1], Math.max(1.1 * K, (.006 + hash(i + seed) * .008) * p[2]), 0, TAU); x_.fill(); } x_.globalAlpha = 1; }
const splash = (cam, x, z, age, seed, big = 0) => { ripple(cam, x, z, age, big); drops(cam, x, z, age, seed, 9 + 9 * big, big); };
// walking or running feet: a ripple where each one lands. at(t) = body x; the foot lands half a step ahead
function feet(cam, t, t0, t1, dt, at, half, z, seed, big = 0) { for (let n = Math.ceil(t0 / dt - 1e-6); n * dt <= Math.min(t, t1) + 1e-6; n++) { const a = t - n * dt; if (a < 1.8) splash(cam, at(n * dt) + half, z, a, seed + n, big); } }

// ---------------------------------------------------------------- the far school: three open corridors, a stair tower, flagpole, palms
function far(cam, items) { b_.fillStyle = '#000'; for (const [type, x, z, s = 1, sd = 1] of items) { const p = project({ ...cam, ch: Math.min(cam.ch, 1) }, x, 0, z), k = p[2] * s; b_.setTransform(k, 0, 0, -k, p[0], cam.hor * H); const R = (a, b, w, h) => b_.fillRect(a, b, w, h);
  if (type === 'school') { for (let i = 0; i < 3; i++) { R(-26, i * 3.4 - .2, 52, 1.35); R(-26, i * 3.4 + 2.95, 52, .5); for (let q = 0; q <= 13; q++) R(-26 + q * 4 - .22, i * 3.4, .44, 3.4); for (let q = 0; q < 13; q++) if (hash(q * 3 + i * 17 + sd) > .45) R(-25.4 + q * 4, i * 3.4 + 1, 1.5, 2.2); }
    b_.beginPath(); b_.moveTo(-27.5, 10.1); b_.lineTo(-24, 12.6); b_.lineTo(24, 12.6); b_.lineTo(27.5, 10.1); b_.fill(); R(26, 0, 6, 13.6); R(25.4, 13.4, 7.2, .7); R(-60, 0, 34, 5.2); b_.beginPath(); b_.moveTo(-61, 5); b_.lineTo(-43, 8.2); b_.lineTo(-25, 5); b_.fill(); }
  if (type === 'pole') { R(-.12, 0, .24, 15); b_.beginPath(); b_.moveTo(.1, 14.8); b_.bezierCurveTo(1.6, 15.4, 2.8, 14.1, 4.6, 14.8); b_.lineTo(4.5, 12.1); b_.bezierCurveTo(2.8, 11.5, 1.6, 12.7, .1, 12.1); b_.fill(); }
  if (type === 'goal') { b_.lineWidth = .16; b_.strokeStyle = '#000'; b_.strokeRect(-3.6, 0, 7.2, 2.5); b_.lineWidth = .035; for (let i = 0; i < 18; i++) { b_.beginPath(); b_.moveTo(-3.6 + i * .42, 0); b_.lineTo(-3.6 + i * .42, 2.5); b_.stroke(); } for (let i = 0; i < 6; i++) { b_.beginPath(); b_.moveTo(-3.6, i * .42); b_.lineTo(3.6, i * .42); b_.stroke(); } }
  if (type === 'palm') { b_.lineWidth = .32; b_.strokeStyle = '#000'; const l = (hash(sd) - .5) * 2.4, h = 9 + hash(sd * 3) * 4; b_.beginPath(); b_.moveTo(0, 0); b_.quadraticCurveTo(l * .2, h * .6, l, h); b_.stroke();
    for (let i = 0; i < 11; i++) { const a = -.5 + i / 10 * (PI + 1), len = 2.6 + hash(i + sd) * 1.1, ex = l + Math.cos(a) * len, ey = h + Math.sin(a) * len * .75 - 1.0, mx = l + Math.cos(a) * len * .55, my = h + Math.sin(a) * len * .8 + .55; b_.beginPath(); b_.moveTo(l, h); b_.quadraticCurveTo(mx, my + .2, ex, ey); b_.quadraticCurveTo(mx, my - .55, l, h - .12); b_.fill(); } }
  if (type === 'trees') { b_.beginPath(); b_.moveTo(-90, 0); for (let i = 0; i <= 180; i++) b_.lineTo(-90 + i, 2.2 + 2.6 * hash(Math.floor(i / 9) + sd) * Math.sin((i % 9) / 9 * PI) + .7 * hash(i + sd)); b_.lineTo(90, 0); b_.fill(); }
} b_.setTransform(1, 0, 0, 1, 0, 0); }
const YARD = (x = 0, z = 190) => [['trees', x, z * 1.3, 1, 3], ['trees', x + 150, z * 1.3, 1, 8], ['trees', x - 150, z * 1.3, 1, 5], ['school', x, z], ['pole', x + 42, z * .9], ['palm', x + 55, z * .85, 1, 2], ['palm', x + 62, z * .9, 1, 5], ['palm', x - 74, z * .9, 1, 7]];

// ---------------------------------------------------------------- small props
const strap = c => {};
const shoulderRig = c => { c.save(); c.translate(.52, 1.30); c.rotate(1.27); FIG.tripod(c, 1.42, [0, 0, 0], { cam: 1, handle: 0 }); c.restore(); }; // carried over the shoulder, camera behind
const stick = c => FIG.line(c, [.42, 1.30], [-.75, 1.68], .017);
const CARRY = { arms: [[1.12, .75], [0, 0]], hands: ['fist'] };
const strut = (t, st, carry) => { const p = walk(t / B, st); if (carry) p.arms[0] = FIG.reach(p, 0, [.30, 1.37]), p.hands = ['fist']; return p; };
const LOW = .98, HI = 1.46; // tripod heights: his, and the small boy's

// ================================================================ the shots
const S = [];
const shot = (a, b, fn) => S.push({ a, b, fn });

// 1 · 0–4 · the ritual, in front of the sun
{ const legs = [.5, 1, 1.5]; ev(0, 'plant', { pan: 0 }); legs.forEach((t, i) => ev(t, 'leg', { i, pan: 0 })); ev(1.62, 'cloth'); ev(2, 'latch'); ev(2.5, 'cap'); ev(3, 'cloth'); ev(3.5, 'shutter');
  const mx = -.42, hold = p => ({ ...p, arms: [FIG.reach(p, 0, [.40, 1.12]), p.arms[1]], hands: ['fist', 'fist'] });
  shot(0, 4, t => { const cam = { f: lerp(6.7, 7.4, ss(t / 4)), hor: .80, ch: .28, cx: -.10, yaw: 0 }, z = 17;
    // the camera hangs in his far hand, then goes up onto the plate
    const u = ss((t - 1.58) / .40), cp = [lerp(-.60, 0, u) - .18 * Math.sin(PI * u), lerp(.66, HI, u) + .10 * Math.sin(PI * u)];
    const bob = .012 * Math.sin(PI * 2 * t), base = { ...P.stand, lean: .03 + bob, feet: [[.10,0,0],[-.12,0,0]] };
    const carry = p => { const q = hold(p); q.arms[1] = FIG.reach(q, 1, [cp[0] - mx + .02, cp[1] + .15]); return q; };
    const nod = { ...base, head: .22, lean: .08 };
    const pose = seq(t, [[-1, carry(base)], [0, carry({ ...base, hip: [0, .905], lean: .10 }), .1], [.25, carry(base)], [.5, carry(nod)], [.75, carry(base)], [1, carry(nod)], [1.25, carry(base)], [1.5, carry(nod)], [1.75, carry({ ...base, head: -.05 })],
      [2.12, () => { const q = { ...base, lean: .08, head: .1 }; q.arms = [FIG.reach(q, 0, [.50, 1.50]), FIG.reach(q, 1, [.18, 1.16])]; q.hands = ['fist','fist']; return q; }],
      [2.5, () => { const q = { ...P.tug, feet: base.feet }; q.arms = [P.tug.arms[0], FIG.reach(q, 1, [.14, 1.14])]; q.hands = ['fist','fist']; return q; }], [2.72, () => { const q = { ...P.tug, feet: base.feet, head: .04, lean: .03 }; q.arms = [P.tug.arms[0], FIG.reach(q, 1, [.14, 1.14])]; q.hands = ['fist','fist']; return q; }], [3, operate(HI, .42), .16]]);
    per(cam, C.man, mx, z, 1, pose, { under: c => { if (t < 2) { c.save(); c.translate(cp[0] - mx, cp[1]); c.rotate((1 - u) * -.5); FIG.dslr(c); c.restore(); } } });
    rig(cam, 0, z, 1, HI, legs.map(q => back((t + .06 - q) / .12) * (t + .06 >= q)), { cam: t >= 2 ? 1 : 0, handle: t < .5 ? 0 : 1 });
    splash(cam, 0, z, t, 3, 1); legs.forEach((q, i) => splash(cam, [.40, -.40, .07][i], z, t - q, 11 + i));
    return { cam, sun: [-.017, .047], sunR: .053, rays: 1, vs: 1.9 }; }); }

// 2 · 4–8 · everybody walks, he walks with the rig on his shoulder
{ const v = .62 / B, row = [[C.pony, 1.35, 9.1, 1], [C.boy, 2.55, 9, 1], [C.tud, -2.85, 9.05, 1], [C.song, -4.0, 9, 1]];
  for (let t = 4; t < 8; t += .5) { ev(t, 'step', { who: 'man', pan: 0 }); ev(t, 'steps', { pan: .5 }); } for (let t = 4; t < 8; t += .25) ev(t, 'patter', { pan: -.4 });
  shot(4, 8, t => { const X = v * (t - 4), cam = { f: 2.2, hor: .60, ch: .55, cx: X - .25 + .3 * (t - 4) / 4, yaw: 0 }; far(cam, YARD(-6, 170));
    for (const [w, dx, z, pack] of row) { per(cam, { ...w, pack }, X + dx, z, 1, strut(t, .62 / w.s)); feet(cam, t, 2.5, 9, B, q => v * (q - 4) + dx, .31, z, dx * 9 | 0); }
    per(cam, C.tiny, X - 1.62, 9, 1, (() => { const p = walk(t / .25, .31 / .64, { over: {} }); p.arms[0] = FIG.reach(p, 0, [.24, 1.36]); p.hands = ['fist']; return p; })(), { over: stick }); feet(cam, t, 2.5, 9, .25, q => v * (q - 4) - 1.62, .15, 9, 77);
    per(cam, C.man, X, 8.9, 1, strut(t, .62, 1), { under: shoulderRig }); feet(cam, t, 2.5, 9, B, q => v * (q - 4), .31, 8.9, 5);
    return { cam, sun: [.02, .075], sunR: .085, rays: 1, vs: 1.25 }; }); }

// 3 · 8–12 · the sprint; whip pan out
{ const RUN = [[C.boy2, 8.75], [C.pony, 9.25], [C.boy, 9.75], [C.bun, 10.25], [C.song, 10.75], [C.tiny, 11.5]], mx = 1.35, turn = 10;
  RUN.forEach(([w, tc], i) => { const dt = i === 5 ? .125 : .25; for (let t = Math.ceil((tc - .75) / dt) * dt; t < Math.min(12, tc + .6); t += dt) ev(t, i === 5 ? 'patter' : 'run', { pan: cl((t - tc) / .7, -1, 1), v: 1 - .5 * Math.abs(t - tc) }); }); ev(10, 'cloth'); ev(11.45, 'whip');
  shot(8, 12, t => { const yaw = .13 * ss((t - 8.4) / 3) + 1.5 * ei((t - 11.45) / .55), cam = { f: 2.25, hor: .64, ch: .6, cx: .35, yaw }, z = 7.4; far(cam, [...YARD(-70, 170), ['goal', 24, 60], ['goal', -16, 60]]);
    RUN.forEach(([w, tc], i) => { const small = i === 5, dt = small ? .125 : .25, st = small ? 1.05 : 1.45, sp = st * w.s / dt, at = q => mx - .3 + sp * (q - tc), z = 9.6 + (i % 2) * .5, x = at(t); if (Math.abs(x) > 9) return; per(cam, w, x, z, 1, run(t / dt, st)); feet(cam, t, Math.max(7, tc - 2), 12, dt, at, .25 * w.s, z, i * 40, 1); });
    const fc = snap(t, [[0, -1], [turn, 1]], .16, eo), fx = mx; rig(cam, fx, z, fc, HI); per(cam, C.man, fx - .42 * fc, z, fc, operate(HI, .42, 1, { neck: .06 + .02 * Math.sin(t * 6) }));
    return { cam, sun: [-.10, .085], sunR: .08, rays: 1, vs: 1.25, smear: ei((t - 11.45) / .4) }; }); }

// 4 · 12–16 · the dance row, one pose per beat, one beat frozen in the air
{ const R = [[C.pony, -2.75, 9], [C.boy2, -1.55, 9.05], [C.song, -.35, 9], [C.tiny, .72, 8.95]], K_ = [[0, P.d1], [12, P.d1], [12.5, P.d3], [13, P.d2], [13.5, P.d3], [14, P.d4], [14.5, P.d3, .12]];
  for (let t = 12; t < 16; t += .5) if (t !== 15) ev(t, 'dance', { pan: -.3 }); ev(14.75, 'jump'); ev(15, 'freeze1'); ev(15, 'shutter'); ev(15.5, 'land', { pan: -.3 });
  shot(12, 16, t0 => { const fz = t0 >= 15 && t0 < 15.45, t = fz ? 15 : t0, w = ss((t0 - 12) / 4), cam = { f: 2.28 + .16 * w, hor: .68, ch: .55, cx: -.34 + .1 * w, yaw: -.9 * Math.pow(1 - cl((t0 - 12) / .16), 2) }; far(cam, [...YARD(60, 170)]);
    const hop = t0 < 14.75 ? 0 : t0 < 15 ? .45 * eo((t0 - 14.75) / .25) : fz ? .45 : t0 < 15.55 ? .45 * (1 - ei((t0 - 15.45) / .1)) : 0;
    R.forEach(([w, x, z], i) => { let p = seq(t, K_); if (t >= 14.72) p = mix(p, { ...J[[3, 0, 4, 1][i]], hip: [0, .95] }, back((t - 14.72) / .16)); if (t0 >= 15.45) p = mix(J[[3, 0, 4, 1][i]], P.d3, eo((t0 - 15.45) / .1)); if (t0 >= 15.75) p = mix(P.d3, P.d1, back((t0 - 15.75) / .14));
      const y = hop * (w.s + .1) / .9 - (hop > 0 ? .10 * w.s : 0) * hop / .45; per(cam, w, x, z, 1, p, { y });
      for (const q of [12, 12.5, 13, 13.5, 14, 14.5]) if (t >= q && t - q < 1.8) ripple(cam, x + .1, z, t - q); drops(cam, x, z, fz ? .16 : t0 < 15 ? t0 - 14.75 + .0 : t0 > 15.55 ? 9 : t0 - 14.75, i * 13 + 2, 22, 1); splash(cam, x, z, t0 - 15.53, i * 7 + 90, 1); });
    rig(cam, 1.98, 8.7, -1, HI); per(cam, C.man, 2.40, 8.7, -1, operate(HI, .42));
    return { cam, sun: [.02, .070], sunR: .085, rays: 1, vs: 1.3, T: t, smear: Math.pow(1 - cl((t0 - 12) / .16), 2), flash: t0 >= 15 ? .55 * Math.exp(-(t0 - 15) / .1) : 0 }; }); }

// 5 · 16–20 · match cuts: he is the same, everything else changes
{ [16, 17, 18, 19].forEach(t => ev(t, 'shutter')); ev(16.5, 'kick'); [17, 17.25, 17.5, 17.75].forEach((t, i) => ev(t, 'drum', { i })); ev(18.25, 'hats'); ev(19, 'flag'); ev(19.5, 'flag');
  const flag = (c, w, h, t) => { c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= 14; i++) { const u = i / 14; c.lineTo(u * w, .09 * u * Math.sin(u * 7 - t * 11) * h * 2); } for (let i = 14; i >= 0; i--) { const u = i / 14; c.lineTo(u * w, -h + .09 * u * Math.sin(u * 7 - t * 11 - .5) * h * 2); } c.closePath(); c.fill(); };
  shot(16, 20, t => { const n = Math.floor(t) - 16, cam = { f: 2.6, hor: .72, ch: .5, cx: -.30, yaw: 0 }, z = 7.4; far(cam, [[['trees', 0, 200, 1, 3], ['goal', -9, 42], ['palm', 40, 150, 1, 4]], YARD(-20, 150), [['trees', 0, 200, 1, 9], ['palm', -46, 130, 1, 2], ['palm', -38, 140, 1, 6], ['palm', 50, 120, 1, 7]], YARD(28, 130)][n]);
    rig(cam, 1.02, 7.2, -1, HI); per(cam, C.man, 1.44, 7.2, -1, operate(HI, .42)); const u = t - 16 - n;
    if (n === 0) { const a = { hip: [-.05,.86], lean: .12, head: .12, feet: [[.02,0,0],[-.48,.38,1.1]], arms: [[1.3,.2],[-1.0,-.1]] }, b = { hip: [.0,.93], lean: -.20, head: -.02, feet: [[-.02,0,0],[.62,.50,-.7]], arms: [[-1.35,-.1],[1.5,.3]] };
      per(cam, C.boy2, -1.45, z, 1, seq(t, [[0, a], [16.5, b, .13]])); const q = t - 16.5, bx = q < 0 ? -.90 : -.90 + 3.6 * q, by = q < 0 ? .12 : .30 + 4.6 * q - 3.2 * q * q; both(cam, bx, 0, z - .2, 1, 1, c => FIG.dot(c, 0, by, .115)); splash(cam, -.9, z, q, 5, 1); }
    if (n === 1) { const hit = Math.floor(u * 4 + 1e-6), v = (u * 4) % 1, up = Math.max(0, Math.sin(v * PI)) , beat = i => (hit % 2 === i ? 1 - Math.exp(-v * 5) : Math.exp(-v * 4)); const p = { ...P.stand, lean: -.06, head: -.02, feet: [[.10,0,0],[-.10,0,0]], hands: ['fist','fist'] };
      p.arms = [FIG.reach(p, 0, [.46 + .10 * beat(0), 1.34 + .30 * beat(0)]), FIG.reach(p, 1, [.50 + .1 * beat(1), 1.30 + .3 * beat(1)])];
      per(cam, C.song, -1.0, z, 1, p, { over: c => { c.beginPath(); c.roundRect(.09, .66, .46, .52, .05); c.fill(); FIG.line(c, [.02, 1.40], [.30, 1.14], .02); for (const i of [0, 1]) { const h = [.46 + .1 * beat(i), 1.34 - i * .04 + .3 * beat(i)]; FIG.line(c, h, [h[0] + .16 - .1 * beat(i), h[1] - .16 + .22 * beat(i)], .013); } } });
      const q = { ...P.stand, lean: -.10, head: -.16, feet: [[.08,0,0],[-.08,0,0]], hands: ['fist','fist'] }; q.arms = [FIG.reach(q, 0, [.42, 1.66]), FIG.reach(q, 1, [.36, 1.62])]; per(cam, C.pony, -2.15, z, 1, q, { over: c => { FIG.line(c, [.20, 1.62], [.72, 1.80], .014); FIG.poly(c, [[.70, 1.80], [.92, 1.99], [.98, 1.75], [.72, 1.785]]); FIG.line(c, [.36, 1.61], [.56, 1.68], .04); } }); for (let i = 0; i < 2; i++) ripple(cam, -1.0, z, u - i * .5); }
    if (n === 2) { const lift = t < 18.25 ? 0 : 1, q = t - 18.25, fly = q <= 0 ? 0 : Math.min(q, .42), who = [[C.tud, -2.3, 3], [C.boy, -1.25, 1], [C.bun, -.25, 0]];
      who.forEach(([w, x, j], i) => { const dn = { ...P.stand, lean: .06, hip: [0, .86], head: .12, arms: [[.35, 1.5], [.2, 1.6]], hands: ['fist','fist'] }, up = { ...P.d1, lean: -.10, head: -.34, feet: [[.04,0,.25],[-.10,0,.3]], hip: [0, .97] }; per(cam, { ...w, skirt: 2, long: 1, pack: 0, thick: 1.05, grad: !lift }, x, z, 1, seq(t, [[0, dn], [18.25, up]]));
        if (lift) both(cam, x + .12 + (hash(i * 7) - .3) * fly * .9, 1.52 + 3.6 * fly - 4.2 * fly * fly, z - .1, .27, 1, c => { FIG.poly(c, [[-.70, 0], [0, .20], [.70, 0], [0, -.12]]); FIG.poly(c, [[-.40, .0], [.40, .0], [.36, -.30], [-.36, -.30]]); FIG.line(c, [.60, 0], [.78, -.42], .022, .055); }, (hash(i * 3 + 1) - .5) * 5 * fly); }); }
    if (n === 3) { const pull = i => .24 * ((u * 2 + i * .5) % 1); both(cam, -.78, 0, z + .1, 1, 1, c => { FIG.line(c, [0, 0], [0, 7], .035, .03); FIG.line(c, [-.10, .2], [-.03, 7], .007); c.save(); c.translate(.03, 1.75 + u * .75 + .0); c.scale(1, 1); flag(c, 1.05, .62, t); c.restore(); });
      const p = { ...P.stand, lean: -.04, head: -.38, feet: [[.12,0,0],[-.12,0,0]], hands: ['fist','fist'] }; p.arms = [FIG.reach(p, 0, [.36, 1.85 - pull(0)]), FIG.reach(p, 1, [.38, 1.52 - pull(1)])]; per(cam, C.tud, -1.16, z, 1, p); per(cam, C.boy, -2.2, z, 1, { ...P.salute, head: -.2 }); }
    return { cam, sun: [[-.10, .06], [-.13, .055], [-.11, .05], [-.07, .045]][n], sunR: .08, rays: 1, vs: 1.4, flash: .3 * Math.exp(-u / .06) }; }); }

// 6 · 20–26 · the bell. everyone goes; no beat
{ const v = 1.24, OUT = [[C.pony, -1.5, 13.4, -1], [C.boy, -2.5, 13.1, -1], [C.tud, -3.6, 13.6, -1], [C.boy2, 1.5, 13.5, 1], [C.song, 2.6, 13.2, 1], [C.bun, 3.6, 13.7, 1], [C.tiny, -.75, 13.3, -1]];
  ev(20, 'bell'); for (let t = 20.5; t < 24.5; t += .5) ev(t + .03, 'steps', { pan: t % 1 ? -.7 : .7, v: 1 - (t - 20) / 5 }); ev(24.6, 'drip'); ev(25.3, 'drip');
  shot(20, 26, t => { const u = ss((t - 20) / 6), cam = { f: 1.5, hor: .385, ch: 1.95, cx: .1, cz: 1.2 - 2.4 * u, yaw: 0 }, z = 11.6; far(cam, YARD(-24, 230));
    OUT.forEach(([w, x0, z, d], i) => { const st = i === 6 ? .25 : B, L = v * st, at = q => x0 + d * v * Math.max(0, q - 19); per(cam, { ...w, pack: 1 }, at(t), z, d, walk(t / st, L / w.s)); feet(cam, t, 20, 26, st, at, .3 * d, z, i * 30); });
    rig(cam, .22, z, 1, HI); const fc = snap(t, [[0, 1], [22, -1], [23, 1]], .22, ss);
    per(cam, C.man, -.24, z, fc, seq(t, [[0, operate(HI, .42)], [21, P.look, .5], [24, P.slump, .8]])); ring(cam, -.1, z, .3 + ((t - 20) % 2) * .8, .30 * (1 - ((t - 20) % 2) / 2), 1.6);
    return { cam, sun: [.0, .012], sunR: .058, rays: .8, vs: 1.3, quiet: 1 }; }); }

// 7 · 26–33 · the smallest one comes back
const tinyIn = t => t < 27.75 ? -1.5 - 1.4 * (27.75 - t) : t < 30.5 ? -1.5 : lerp(-1.5, -.36, cl((t - 30.5) / 1));
{ for (let t = 26.25; t < 27.75; t += .25) ev(t, 'patter', { pan: -.8 + (t - 26) * .3, v: 1.3 }); ev(28, 'point'); ev(28.5, 'me'); [29, 29.5, 30].forEach((t, i) => ev(t, 'leg', { i, pan: 0 })); for (let t = 30.5; t < 31.5; t += .25) ev(t, 'patter', { pan: -.3, v: 1 }); for (let t = 30.5; t < 32.5; t += .5) ev(t, 'step', { who: 'man', pan: (t - 30.5) * .25 }); ev(32, 'cap'); ev(32.5, 'cloth');
  const h = t => snap(t, [[0, HI], [29, 1.30], [29.5, 1.14], [30, LOW]], .14);
  shot(26, 33, t => { const cam = { f: lerp(2.95, 3.3, ss((t - 26) / 7)), hor: .745, ch: .42, cx: key(t, [[26, -.35], [28.5, -.35], [32, .30]]), yaw: 0 }, z = 10; far(cam, YARD(-20, 200)); const H_ = h(t);
    // him: caught head down, turns, "me?", lowers the legs, walks round to the front
    const mw = cl((t - 30.5) / 2), mx = t < 30.5 ? -.42 : lerp(-.42, 1.62, mw), fc = snap(t, [[0, 1], [27.75, -1], [28.95, 1], [32.5, -1]], .16, eo);
    const mp = t >= 30.5 && t < 32.5 ? walk(t / B, .51) : seq(t, [[0, P.slump], [27.75, { ...P.look, head: .30, neck: .06, lean: .05 }], [28.5, { ...P.me, head: .22 }], [28.95, () => { const p = operate(H_, .42, 1, { }); return p; }, .18], [32.5, P.stand]]);
    per(cam, C.man, mx, t >= 30.5 ? 10.35 : z, fc, mp); if (t >= 30.5) feet(cam, t, 30.5, 32.4, B, q => lerp(-.42, 1.62, (q - 30.5) / 2), .25, 10.35, 60);
    rig(cam, 0, z, 1, H_); [29, 29.5, 30].forEach((q, i) => splash(cam, [.4, -.4, .07][i], z, t - q, 20 + i));
    const mv = t < 27.75 || (t >= 30.5 && t < 31.5), st = t < 27.75 ? .35 : .285; const flip = t < 32 ? 1 : lerp(1, -1, ss((t - 32) / .2));
    const tp = mv ? walk(t / .25, st / .64, t < 27.75 ? { swing: 1.3 } : {}) : seq(t, [[0, P.stand], [28, { ...P.point, head: -.2 }], [29, { ...P.look, head: -.22 }], [31.5, { ...P.look, head: -.05 }], [31.85, { ...P.tug, arms: [P.tug.arms[0], [.3, .6]] }, .15], [32.5, operate(LOW, .36, .64, {}, C.tiny), .16]]);
    per(cam, { ...C.tiny, cap: Math.abs(flip) < .06 ? .06 : flip }, tinyIn(t), z - .05, 1, tp); feet(cam, t, 25, 27.7, .25, tinyIn, .17, z, 200); if (t > 30.5) feet(cam, t, 30.5, 31.4, .25, tinyIn, .14, z, 240);
    return { cam, sun: [-.03, .032], sunR: .062, rays: .9, vs: 1.5, quiet: t < 28.9 }; }); }

// 8 · 33–42 · he stands where everybody else stood; they all come; the jump, frozen
{ const GX = .85, GAP = .84, Z = 17, A = [[C.pony, -1, 34.5], [C.boy2, 1, 35], [C.tud, -2, 35.5], [C.song, 2, 36], [C.boy, -3, 36.5], [C.bun, 3, 37]], TO = 39, FZ = 39.5;
  A.forEach(([w, k, ta]) => { for (let q = ta - .75; q < ta; q += .25) ev(q, 'run', { pan: Math.sign(k) * (.4 + (ta - q)), v: .7 }); ev(ta, 'arrive', { i: Math.abs(k), pan: k * .25 }); }); [37.5, 38, 38.5].forEach(t => ev(t, 'count')); ev(39, 'jump'); ev(39.5, 'freeze'); ev(39.5, 'shutter'); ev(33.5, 'cloth'); ev(34, 'cloth');
  const hopY = t => t < TO ? 0 : .60 * (1 - Math.pow(1 - cl((t - TO) / .5), 2)), clapK = [[37.25, P.fup, .2], [37.5, P.fclap, .08], [37.72, P.fup, .2], [38, P.fclap, .08], [38.22, P.fup, .2], [38.5, P.fclap, .08], [38.7, P.fcrouch, .18]];
  const MJ = { tw: 1, hip: [0,.93], lean: .02, head: -.18, kd: [1,-1], feet: [[.36,.20,.4],[-.30,.34,.8]], arms: [[2.75,.12],[-2.0,-.75]], hands: ['fist','spread'] };
  shot(33, 42, t0 => { const fz = t0 >= FZ, t = fz ? FZ : t0, o = ss((t0 - FZ) / 2.5), cx0 = .28 + .1 * ss((t0 - 33) / 6), cx = fz ? lerp(cx0, 1.55, o) : cx0, cam = { f: lerp(3.95, 4.15, ss((t0 - 33) / 6)) + .1 * o, hor: .77, ch: .36, cx, yaw: fz ? (GX - cx) / Z - (GX - cx0) / Z + 0 : 0 }; far(cam, [['trees', 0, 300, 1, 3], ['palm', -34, 190, 1, 2], ['palm', 60, 200, 1, 5]]);
    const y = hopY(t);
    A.forEach(([w, k, ta], i) => { const z = Z + [.7, .35, -.6, .8, .5, -.4][i], tx = GX + k * GAP, side = Math.sign(k), sp = 1.3 * w.s / .25, at = q => tx + side * sp * Math.max(0, ta - q); if (t < ta - 1.6) return;
      let p; if (t < ta) p = run(t / .25, 1.3); else p = seq(t, [[0, { ...run(ta / .25, 1.3), tw: 0 }], [ta, P.fup, .12], [ta + .5, P.fstand, .18], ...clapK]); if (t >= TO - .02) p = mix(P.fcrouch, J[i % 5], eo((t - TO) / .22));
      per(cam, w, at(t), z, t < ta ? -side : k > 0 ? -1 : 1, p, { y: y * (.85 + .3 * hash(i * 5)) - .08 * (y > 0) * cl(y / .3) }); feet(cam, t, ta - 1.5, ta, .25, at, -side * .3, z, i * 50, 1);
      if (t >= TO) { splash(cam, tx, z, t - TO, i * 9 + 4, 1); air(cam, tx, z, t - TO, i); } });
    const mk = [[0, P.fstand], [33.5, { ...P.fstand, head: .15 }], [34, P.fshy], [34.55, { ...P.fstand, head: -.05 }], [36.5, { ...P.fstand, head: -.08 }], [37, P.fup], ...clapK]; let mp = seq(t, mk); if (t >= TO - .02) mp = mix(P.fcrouch, MJ, eo((t - TO) / .22));
    per(cam, C.man, GX, Z, snap(t, [[0, -1], [34.5, -1], [35, 1], [35.5, -1], [36, 1], [36.5, -1]], .14, eo), mp, { y: y * 1.05 }); if (t >= TO) { splash(cam, GX, Z, t - TO, 70, 1); air(cam, GX, Z, t - TO, 9); }
    for (const q of [37.5, 38, 38.5]) for (let k = -3; k <= 3; k++) ripple(cam, GX + k * GAP, Z, t - q);
    rig(cam, -2.30, 15.6, 1, LOW); per(cam, { ...C.tiny, cap: -1 }, -2.66, 15.6, 1, t0 >= 36.9 && t0 < 38.6 ? seq(t0, [[0, operate(LOW, .36, .64, {}, C.tiny)], [36.95, { ...P.wave, head: -.1 }], [38.4, operate(LOW, .36, .64, {}, C.tiny), .16]]) : operate(LOW, .36, .64, {}, C.tiny));
    return { cam, sun: [(GX - .28) / Z + .0, .036], sunR: .078, rays: 1, vs: 1.9, T: t, flash: t0 >= FZ ? 1.0 * Math.exp(-(t0 - FZ) / .16) : 0, quiet: t0 < 33.0 || t0 >= 38.75 }; });
  function air(cam, x, z, a, sd) { for (let i = 0; i < 34; i++) { const dz = (hash(i * 3 + sd * 41) - .5) * 5, dx = (hash(i * 7 + sd * 13) - .5) * (.4 + 1.5 * a), y = (1.4 + 3.0 * hash(i * 11 + sd)) * a - 4.9 * a * a * .62; if (y < 0) continue; const p = project(cam, x + dx, y, z + dz * a); x_.globalAlpha = .9; x_.beginPath(); x_.arc(p[0], p[1], Math.max(1.2 * K, (.006 + .012 * hash(i * 5 + sd)) * p[2]), 0, TAU); x_.fill(); } x_.globalAlpha = 1; } }

// 9 · 42–50 · two caps
{ ev(42.75, 'hop'); ev(43, 'five'); ev(43.25, 'landsmall'); ev(45.25, 'cap'); ev(46.5, 'shutter'); [44, 44.5].forEach((t, i) => ev(t, 'word', { i })); ev(48.2, 'drip');
  shot(42, 50, t => { const cam = { f: lerp(5.5, 5.0, ss((t - 42) / 8)), hor: .60, ch: .5, cx: lerp(.12, -.05, ss((t - 42) / 8)), yaw: 0 }, z = 18; far(cam, [['trees', 0, 300, 1, 3], ['palm', 62, 200, 1, 2], ['palm', 70, 215, 1, 5], ['palm', -40, 200, 1, 7]]);
    const hop = t < 42.75 || t > 43.25 ? 0 : .30 * (1 - Math.pow((t - 43) / .25, 2)), mx = .42, tx = 1.12, HX = .78, HY = 1.50;
    const m5 = { ...P.stand, lean: .16, head: .10, feet: [[.12,0,0],[-.14,0,0]], hands: ['open'] }; m5.arms = [FIG.reach(m5, 0, [HX - mx - .02, HY], 1), [-.1, .3]];
    const m0 = { ...m5, lean: .02 }; m0.arms = [[1.9, .9], [-.1, .3]];
    const s = .64, t5 = { ...P.stand, lean: .02, head: -.3, feet: [[.10,.0,.5],[-.12,.06,.9]], hands: ['open'] }; t5.arms = [FIG.reach(t5, 0, [(tx - HX) / s - .03, (HY - .30) / s], 1), [-.5, .2]];
    const t0 = { ...P.stand, hip: [0,.80], lean: .1, head: -.25, arms: [[.5,.6],[-.7,.4]] };
    per(cam, C.man, mx, z, 1, seq(t, [[0, m0], [42.9, m5, .1], [43.5, { ...P.look, head: .16, lean: .04 }, .2], [45.25, P.tug], [45.9, { ...P.look, head: .14, lean: .03 }, .2]]));
    const fc = snap(t, [[0, -1], [44.5, 1]], .18, eo); rig(cam, 1.72, z, 1, LOW);
    per(cam, { ...C.tiny, cap: -1 }, t < 44.5 ? tx : lerp(tx, 1.36, ss((t - 44.5) / .5)), z - .05, fc, seq(t, [[0, t0], [42.75, t5, .12], [43.25, P.stand, .15], [44.5, P.look], [45.25, { ...P.tug, arms: [P.tug.arms[0], [.3, .6]] }], [46, operate(LOW, .36, .64, {}, C.tiny), .2]]), { y: hop });
    splash(cam, tx, z, t - 43.25, 8, 1); ripple(cam, tx, z, t - 42.75); for (const q of [46.5, 48.2]) ripple(cam, 1.72, z, t - q);
    return { cam, sun: [.052, lerp(.012, -.022, (t - 42) / 8)], sunR: .066, rays: .9, vs: 2.3, flash: t >= 46.5 ? .4 * Math.exp(-(t - 46.5) / .1) : 0 }; }); }

// ---------------------------------------------------------------- type: a word per beat, landing on the water
const TX = [ { a: 4.5, b: 8, size: 118, w: [['HE FILMS', 4.5], ['EVERYONE.', 5]] }, { a: 22, b: 26, size: 118, w: [['WHO FILMS', 22], ['HIM?', 22.5]] }, { a: 44, b: 50, size: 136, w: [['IN THE', 44], ['PICTURE', 44.5]] } ];
const X0 = 104, Y0 = 1000;
function type(t) { for (const L of TX) { if (t < L.a || t >= L.b) continue; octx.font = `${L.size * K}px Anton`; octx.textBaseline = 'alphabetic'; let x = X0 * K; const g = L.size * .24 * K;
  for (const [w, tw] of L.w) { const m = octx.measureText(w).width, u = (t - tw) / .12; if (u >= 0) { const e = back(u); octx.globalAlpha = cl(u * 2.5); octx.fillStyle = '#FFF3D6'; octx.save(); octx.translate(x, Y0 * K + (1 - e) * -26 * K); octx.fillText(w, 0, 0); octx.restore(); octx.globalAlpha = 1; } x += m + g; } } }
function typeRings(t) { for (const L of TX) { if (t < L.a || t >= L.b) continue; octx.font = `${L.size * K}px Anton`; let x = X0 * K; for (const [w, tw] of L.w) { const m = octx.measureText(w).width, a = t - tw; if (a > 0 && a < 1.4) for (let j = 0; j < 2; j++) { const q = a - j * .14; if (q <= 0) continue; const R = m * (.36 + .34 * Math.pow(q, .6)); x_.globalAlpha = .55 * Math.pow(1 - a / 1.4, 2) * (j ? .6 : 1); x_.lineWidth = 2.4 * K; x_.beginPath(); x_.ellipse(x + m / 2, (Y0 + 12) * K, R, R * .10, 0, 0, TAU); x_.stroke(); } x_.globalAlpha = 1; x += m + L.size * .24 * K; } } }
window.TEXTS = t => TX.filter(L => t >= L.a && t < L.b).map((L, i) => ({ id: L.w[0][0], text: L.w.map(w => w[0]).join(' '), x0: X0 * K, y0: (Y0 - L.size) * K, x1: 1100 * K, y1: Y0 * K }));

// ---------------------------------------------------------------- the sky is the clock
const phase = t => key(t, [[0, 0], [10, .14], [20, .30], [26, .44], [33, .54], [39.4, .62], [42, .80], [46, .92], [50, 1]], u => u);
function smear(a) { const L = 300 * K * a, n = 16; if (L < 1) return; const s = SM.getContext('2d'); s.globalAlpha = 1; s.drawImage(G, 0, 0); for (let i = 0; i < n; i++) { s.globalAlpha = 1 / (i + 2); s.drawImage(G, -L / 2 + (i + .5) * L / n, 0); } octx.globalAlpha = 1; octx.drawImage(SM, 0, 0); for (let i = 0; i < n; i++) { octx.globalAlpha = 1 / (i + 2); octx.drawImage(SM, (-.5 + (i + .5) / n) * L / n, 0); } octx.globalAlpha = 1; }
const NODRAW = location.search.includes('nodraw'); // readcheck only needs TEXTS
window.render = t => { if (NODRAW) return; t = Math.max(0, Math.min(49.999, t)) + 1e-7; for (const c of [f, r, x_, b_]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); } x_.fillStyle = x_.strokeStyle = '#fff'; r.strokeStyle = r.fillStyle = '#000';
  const q = S.find(q => t >= q.a && t < q.b), R = q.fn(t), cam = R.cam; typeRings(t);
  draw({ T: R.T ?? t, hor: cam.hor * H, fpx: cam.f * H, yaw: cam.yaw || 0, cx: cam.cx, ch: cam.ch, sun: R.sun, sunR: R.sunR, ph: phase(t), pulse: R.quiet ? 0 : .6 * Math.exp(-(t % B) / .12), flash: R.flash || 0, rays: R.rays, vs: R.vs }, [LF, LR, LX, LB]);
  octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, W, H); if (R.smear > .01) smear(R.smear); type(t); };
document.fonts.load('100px Anton', 'HE FILMS').then(() => { window.render(0); window.READY = true; });
})();
