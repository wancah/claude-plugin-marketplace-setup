// The cast: one black contour per person, solved from a small skeleton. Metres, y up, facing +x.
// Pose: hip[x,y] lean head arms[[shoulder,elbow],..] feet[[x,y,pitch],..] tw (0 profile .. 1 facing us). Index 0 = near side.
window.FIG = (function () {
const PI = Math.PI, lerp = (a, b, u) => a + (b - a) * u, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const L = { th: .435, sh: .425, ua: .29, fa: .255, torso: .50, ank: .075 };
function smooth(c, pts, closed = true) { // Catmull-Rom through the points
  const n = pts.length, g = i => closed ? pts[(i + n) % n] : pts[cl(i, 0, n - 1)];
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2), k = 1 / 6;
    c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1]);
  }
  if (closed) c.closePath();
}
const blob = (c, pts) => { c.beginPath(); smooth(c, pts); c.fill(); };
const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
function line(c, a, b, w0, w1) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, v = w1 ?? w0;
  poly(c, [[a[0] + nx * w0, a[1] + ny * w0], [b[0] + nx * v, b[1] + ny * v], [b[0] - nx * v, b[1] - ny * v], [a[0] - nx * w0, a[1] - ny * w0]]); }
// a limb: half widths at 0, .3, .65, 1 on the left (l) and right (r) side of a->b
function limb(c, a, b, l, r) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, S = [0, .3, .65, 1], A = [], B = [];
  S.forEach((s, i) => { const x = lerp(a[0], b[0], s), y = lerp(a[1], b[1], s); A.push([x - uy * l[i], y + ux * l[i]]); B.unshift([x + uy * r[i], y - ux * r[i]]); });
  c.beginPath(); smooth(c, A, false); B.forEach((p, i) => { if (!i) c.lineTo(p[0], p[1]); });
  for (let i = 0; i < 3; i++) { const p = B[Math.max(0, i - 1)], q = B[i], s = B[i + 1], t = B[Math.min(3, i + 2)]; c.bezierCurveTo(q[0] + (s[0] - p[0]) / 6, q[1] + (s[1] - p[1]) / 6, s[0] - (t[0] - q[0]) / 6, s[1] - (t[1] - q[1]) / 6, s[0], s[1]); }
  c.closePath(); c.fill(); dot(c, a[0], a[1], (l[0] + r[0]) / 2); dot(c, b[0], b[1], (l[3] + r[3]) / 2);
}
function ik(a, b, l1, l2, dir) { let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), m = (l1 + l2) * .9985; if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  d = Math.max(d, Math.abs(l1 - l2) + .01); const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), ux = dx / d, uy = dy / d;
  return [[a[0] + ux * k - uy * h * dir, a[1] + uy * k + ux * h * dir], [a[0] + ux * d, a[1] + uy * d]]; }
function hull(p) { p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), f = q => { const h = []; for (const x of q) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); } h.pop(); return h; };
  return f(p).concat(f(p.slice().reverse())); }

// skeleton joints from a pose (also used to put hands on things)
function joints(P) {
  const tw = P.tw || 0, hip = P.hip, le = P.lean || 0, up = [Math.sin(le), Math.cos(le)], curl = P.curl ?? .05;
  const chest = [hip[0] + up[0] * L.torso - Math.cos(le) * curl * 0, hip[1] + up[1] * L.torso];
  const s2 = [Math.cos(le), -Math.sin(le)], shr = P.shr || 0;
  const sh = [0, 1].map(i => { const q = (i ? -1 : 1) * .175 * tw, z = (i ? .015 : -.01) * (1 - tw); return [chest[0] + s2[0] * (q + z) + up[0] * (-.035 + shr), chest[1] + s2[1] * (q + z) + up[1] * (-.035 + shr)]; });
  const hp = [0, 1].map(i => { const q = (i ? -1 : 1) * .085 * tw; return [hip[0] + q, hip[1]]; });
  return { chest, up, s2, sh, hp };
}
// arm angles that put hand i on a point (local metres); el = elbow side (1: elbow down/back)
function reach(P, i, pt, el = 1) { const s = joints(P).sh[i], [e, h] = ik(s, pt, L.ua, L.fa + .06, -el);
  const a = Math.atan2(e[0] - s[0], -(e[1] - s[1])), b = Math.atan2(h[0] - e[0], -(h[1] - e[1])); let f = b - a; while (f > PI) f -= 2 * PI; while (f < -PI) f += 2 * PI; return [a, f]; }

const HEAD = [[.13,-.10],[.20,-.02],[.33,-.005],[.40,.06],[.372,.15],[.405,.20],[.378,.238],[.418,.28],[.392,.33],[.482,.375],[.432,.47],[.372,.565],[.395,.64],[.365,.78],[.24,.93],[.02,1.0],[-.24,.95],[-.41,.77],[-.455,.55],[-.39,.35],[-.28,.20],[-.24,-.10]];
const FACE = [[0,-.09],[.13,-.03],[.22,.06],[.31,.25],[.335,.42],[.36,.44],[.355,.55],[.34,.60],[.325,.8],[.2,.96],[0,1.01],[-.2,.96],[-.325,.8],[-.34,.60],[-.355,.55],[-.36,.44],[-.335,.42],[-.31,.25],[-.22,.06],[-.13,-.03]];
function head(c, C, P) { // origin: chin level under the skull, unit = head height
  const hair = C.hair, sw = P.sway || 0, B = P.cap ?? C.cap; // cap: -1 backwards, 1 forwards
  blob(c, HEAD);
  if (hair === 'tudung') {
    blob(c, [[.36,.60],[.36,.80],[.24,.98],[0,1.06],[-.28,1.0],[-.47,.78],[-.50,.5],[-.47,.2],[-.56,-.12],[-.70,-.42],[-.66,-.62],[-.2,-.74],[.3,-.78],[.52,-.70],[.47,-.40],[.40,-.12],[.365,.02],[.30,.14]]);
  } else if (hair === 'pony') {
    blob(c, [[.36,.66],[.30,.9],[.05,1.04],[-.25,1.0],[-.47,.78],[-.49,.52],[-.35,.40],[0,.62]]);
    dot(c, -.47, .80, .07); const s = sw * .5; blob(c, [[-.44,.86],[-.60,.88],[-.78 - s,.66],[-.84 - s * 1.6,.30],[-.76 - s * 2,-.02],[-.68 - s * 1.5,.25],[-.58 - s * .7,.55],[-.46,.74]]);
  } else if (hair === 'bun') {
    blob(c, [[.36,.66],[.30,.9],[.05,1.04],[-.25,1.0],[-.47,.78],[-.49,.52],[-.35,.40],[0,.62]]); dot(c, -.46, .93, .17);
  } else if (hair === 'songkok') {
    poly(c, [[.40,.70],[.33,1.12],[-.36,1.14],[-.49,.66]]);
  } else if (!B) {
    blob(c, [[.38,.68],[.41,.84],[.33,1.0],[.08,1.09],[-.24,1.05],[-.47,.84],[-.50,.55],[-.41,.33],[-.3,.45],[0,.62]]);
  }
  if (C.grad || P.grad) { poly(c, [[.40,.72],[.36,.98],[-.40,.98],[-.47,.62]]); poly(c, [[.62,.98],[.60,1.04],[0,1.16],[-.64,1.06],[-.66,1.0],[0,.95]]); line(c, [.5,1.0], [.55 + sw * .2,.62], .018, .05); }
  if (B) { // crown, then the brim: a long tongue on one side; mid-flip it swings past us and foreshortens
    blob(c, [[.385,.62],[.415,.72],[.40,.88],[.27,1.05],[.02,1.13],[-.25,1.09],[-.44,.95],[-.515,.74],[-.485,.52],[-.2,.55],[.1,.60]]);
    dot(c, .0, 1.13, .035);
    const u = Math.abs(B), s = Math.sign(B), r = s < 0 ? -.44 : .33, y = s < 0 ? .60 : .68, len = .66 * u;
    c.beginPath(); c.moveTo(r - s * .14, y + .17); c.bezierCurveTo(r + s * len * .3, y + .12, r + s * len * .8, y + .03, r + s * len, y - .13);
    c.bezierCurveTo(r + s * len * 1.05, y - .20, r + s * len * .95, y - .21, r + s * len * .86, y - .175); c.bezierCurveTo(r + s * len * .55, y - .08, r + s * len * .2, y - .07, r - s * .1, y - .09); c.closePath(); c.fill();
    if (s < 0) blob(c, [[-.40,.5],[-.47,.36],[-.38,.22],[-.27,.2],[-.2,.45]]); // hair at the nape
  }
}
function hand(c, w, ang, k, type) { // ang: direction of the fingers
  c.save(); c.translate(w[0], w[1]); c.rotate(ang); c.scale(k, k);
  if (type === 'fist') blob(c, [[-.02,.026],[.03,.042],[.082,.036],[.092,0],[.08,-.036],[.03,-.038],[-.02,-.026]]);
  else if (type === 'point') { blob(c, [[-.02,.026],[.03,.04],[.075,.032],[.08,-.03],[.03,-.036],[-.02,-.026]]); line(c, [.05,.02], [.17,.026], .0125, .009); }
  else if (type === 'thumb') { blob(c, [[-.02,.026],[.03,.04],[.08,.034],[.09,0],[.08,-.034],[.03,-.036],[-.02,-.026]]); line(c, [.03,.02], [.045,.115], .017, .013); dot(c,.045,.115,.013); }
  else if (type === 'spread') { blob(c, [[-.02,.026],[.03,.042],[.085,.044],[.09,-.04],[.03,-.036],[-.02,-.026]]); [[.17,.066],[.188,.022],[.183,-.022],[.155,-.062]].forEach(([x, y], i) => { line(c, [.07,.036 - i * .024], [x, y], .0135, .009); dot(c, x, y, .009); }); line(c, [.02,.02], [.075,.095], .016, .011); dot(c,.075,.095,.011); }
  else { blob(c, [[-.02,.026],[.03,.036],[.09,.036],[.15,.022],[.18,.004],[.15,-.014],[.08,-.030],[.02,-.03],[-.02,-.026]]); blob(c, [[.01,.02],[.045,.058],[.085,.062],[.075,.044],[.05,.02]]); }
  c.restore();
}
function shoe(c, a, pitch, k, tw, side) { c.save(); c.translate(a[0], a[1]); c.rotate(-pitch); c.scale(k, k);
  if (tw > .6) blob(c, [[-.045,.05],[.045,.05],[.055 + (side > 0 ? .05 : 0),-.03],[.05 + (side > 0 ? .06 : 0),-.075],[-.05 - (side < 0 ? .06 : 0),-.075],[-.055 - (side < 0 ? .05 : 0),-.03]]);
  else { c.beginPath(); c.moveTo(-.055,.05); c.bezierCurveTo(-.075,.0,-.085,-.04,-.075,-.075); c.lineTo(.17,-.075); c.bezierCurveTo(.20,-.07,.195,-.035,.155,-.022); c.bezierCurveTo(.10,-.005,.07,.02,.05,.05); c.closePath(); c.fill(); }
  c.restore(); }

// C: { s: size, hd: head factor, thick, cap, hair, skirt: 0|1 short|2 long, pack, shorts, adult }
function person(c, C, P) {
  const k = C.thick || 1, tw = P.tw || 0, J = joints(P), { chest, up, s2, sh, hp } = J, at = (h, o) => [P.hip[0] + up[0] * L.torso * h + s2[0] * o, P.hip[1] + up[1] * L.torso * h + s2[1] * o];
  c.fillStyle = '#000';
  // legs
  const kd = P.kd || [1, 1], bag = C.adult ? 1.12 : 1, leg = [];
  for (const i of [1, 0]) {
    const f = P.feet[i], ank = [f[0], f[1] + L.ank], [kn, an] = ik(hp[i], ank, L.th, L.sh, kd[i]); leg[i] = [kn, an];
    const b = bag * k, sh_ = C.shorts;
    limb(c, hp[i], kn, [.078 * b, .088 * b, .068 * b, .054 * b], [.088 * b, .082 * b, .064 * b, .052 * b]);
    if (sh_) { const m = [lerp(hp[i][0], kn[0], .8), lerp(hp[i][1], kn[1], .8)]; limb(c, hp[i], m, [.09,.1,.1,.095], [.09,.1,.1,.095]); }
    if (C.adult || C.trousers) limb(c, kn, an, [.054 * b, .056 * b, .054 * b, .052 * b], [.052 * b, .062 * b, .056 * b, .052 * b]);
    else limb(c, kn, an, [.046 * k, .042 * k, .034 * k, .03 * k], [.046 * k, .062 * k, .044 * k, .03 * k]);
    shoe(c, an, f[2] || 0, C.adult ? 1.08 : 1.05, tw, i ? -1 : 1);
  }
  if (C.skirt) { const e = C.skirt === 2 ? .82 : .02, p = [at(.28, .10 + .06 * tw), at(.28, -.10 - .06 * tw)];
    for (const [kn, an] of leg) { const q = [lerp(kn[0], an[0], e), lerp(kn[1], an[1], e)], w = C.skirt === 2 ? .085 : .12; p.push([q[0] + w, q[1]], [q[0] - w - .02 - (P.sway || 0) * .06, q[1] + .015], [kn[0] + .07, kn[1]], [kn[0] - .06, kn[1]]); }
    poly(c, hull(p)); }
  // torso, two silhouettes blended by tw
  const A = [[-.06,.10,-.115],[.12,.105,-.125],[.40,.092,-.085],[.68,.118,-.105],[.88,.105,-.122],[1.0,.055,-.085],[1.08,.045,-.05]];
  const F = [[-.06,.155,-.155],[.12,.155,-.155],[.40,.135,-.135],[.68,.165,-.165],[.88,.195,-.195],[.985,.135,-.135],[1.08,.05,-.05]];
  const fr = [], bk = [], cv = P.curl ?? .05; const wide = (C.wide || 1) * Math.sqrt(k);
  A.forEach((a, i) => { const h = a[0] + (F[i][0] - a[0]) * tw, off = -cv * Math.sin(cl(h) * PI) ; fr.push(at(h, lerp(a[1], F[i][1], tw) * wide + off)); bk.unshift(at(h, lerp(a[2], F[i][2], tw) * wide + off)); });
  blob(c, fr.concat(bk));
  { const w = C.adult ? 1.1 : 1, a = v => at(v[0], lerp(v[1], v[2], tw) * w), h = C.skirt ? .02 : -.17; // loose shirt, hanging from the chest
    c.beginPath(); smooth(c, [[.78,.108,.17],[.55,.112,.158],[.25,.118,.158],[h,.128,.168]].map(a), false);
    const q = [[h - .015,-.135,-.168],[.25,-.128,-.158],[.55,-.118,-.158],[.78,-.118,-.17]].map(a); c.lineTo(q[0][0], q[0][1]); q.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); }
  if (C.pack) { const o = -.13; blob(c, [at(.95, o + .04), at(1.0, o - .08), at(.82, o - .19), at(.45, o - .23), at(.12, o - .19), at(.05, o - .05), at(.12, o + .05)]); }
  // head on a neck that leans less than the torso
  const NK = C.adult ? .105 : .085, nb = at(1.0, -.01), na = le => [nb[0] + Math.sin(le) * NK, nb[1] + Math.cos(le) * NK], nl = (P.lean || 0) * .55 + .16 * (1 - tw) + (P.neck || 0), nt = na(nl), hh = .232 * (C.hd || 1);
  limb(c, nb, nt, [.068,.056,.053,.055].map(v => v * k), [.068,.054,.05,.052].map(v => v * k));
  c.save(); c.translate(nt[0], nt[1] - .01); c.rotate(-(P.head || 0)); c.scale(hh * (P.hf ?? 1), hh); c.translate(.06, 0); head(c, C, P); c.restore();
  // arms
  const H = [];
  for (const i of [1, 0]) {
    const [a, e] = P.arms[i], el = [sh[i][0] + Math.sin(a) * L.ua, sh[i][1] - Math.cos(a) * L.ua], b = a + e, w = [el[0] + Math.sin(b) * L.fa, el[1] - Math.cos(b) * L.fa];
    const m = [lerp(sh[i][0], el[0], .72), lerp(sh[i][1], el[1], .72)];
    limb(c, sh[i], el, [.056,.05,.043,.037].map(v => v * k), [.056,.05,.043,.037].map(v => v * k));
    if (C.sleeve !== 0) limb(c, sh[i], m, [.062,.066,.066,.064].map(v => v * k), [.062,.066,.066,.064].map(v => v * k));
    limb(c, el, w, [.037,.041,.033,.024].map(v => v * k), [.037,.04,.032,.024].map(v => v * k));
    if (C.long) limb(c, el, w, [.05,.054,.056,.055], [.05,.054,.056,.055]);
    hand(c, w, b - PI / 2 + ((P.wrist || [0, 0])[i]), Math.sqrt(k) * (C.adult ? 1.02 : 1.05), (P.hands || [])[i]); H[i] = [w[0] + Math.sin(b) * .06, w[1] - Math.cos(b) * .06];
  }
  return { hands: H, J, nt, hh };
}
// where the eye is, same maths as person()
function eye(C, P) { const { up, s2 } = joints(P), nb = [P.hip[0] + up[0] * L.torso - s2[0] * .01, P.hip[1] + up[1] * L.torso - s2[1] * .01], nl = (P.lean || 0) * .55 + .16 * (1 - (P.tw || 0)) + (P.neck || 0), NK = C.adult ? .105 : .085, hh = .232 * (C.hd || 1), h = P.head || 0;
  return [nb[0] + Math.sin(nl) * NK + hh * (Math.cos(h) * .43 + Math.sin(h) * .5), nb[1] + Math.cos(nl) * NK - .01 + hh * (Math.cos(h) * .5 - Math.sin(h) * .43)]; }
// ---------------------------------------------------------------- DSLR and tripod, lens to +x
function dslr(c) { // origin: tripod plate; about 1.45 × life size so it reads
  c.beginPath(); c.roundRect(-.075, .012, .13, .15, .02); c.fill();                       // body
  poly(c, [[-.055,.15],[-.035,.205],[.035,.21],[.05,.15]]);                                // prism
  c.beginPath(); c.roundRect(-.105, .125, .05, .045, .012); c.fill();                      // eyepiece
  poly(c, [[.05,.03],[.05,.135],[.17,.138],[.17,.028]]); poly(c, [[.10,.022],[.10,.145],[.145,.145],[.145,.022]]); // barrel, focus ring
  poly(c, [[.165,.034],[.165,.132],[.235,.155],[.235,.012]]);                              // hood
  line(c, [-.005,.2], [-.005,.245], .012); c.beginPath(); c.roundRect(-.07, .24, .235, .052, .026); c.fill(); // microphone
  c.lineWidth = .011; c.strokeStyle = '#000'; c.beginPath(); c.moveTo(-.07,.13); c.bezierCurveTo(-.16,.0,-.11,-.13,-.03,-.10); c.bezierCurveTo(.02,-.08,.01,-.02,.0,.02); c.stroke(); // strap
}
// h: plate height; sp: [front, back, side] leg opening 0..1; o.cam 0/1; drawn with its feet on y = 0
function tripod(c, h, sp, o = {}) {
  c.fillStyle = '#000'; const ap = h - .20, foot = [.40, -.40, .07], r = ap / 1.22;
  [2, 1, 0].forEach(i => { const s = sp[i], x = lerp([.03, -.03, 0][i], foot[i] * Math.min(1, .55 + r * .45), s), y = 0, a = [[.035, -.035, 0][i], ap], b = [x, y], q = u => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    line(c, a, q(.5), .021, .02); line(c, q(.48), q(.78), .0155); line(c, q(.76), b, .0115);
    for (const u of [.49, .77]) { const p = q(u); line(c, [p[0] - .001, p[1] + .025], [p[0] + (b[0] - a[0]) * .03, p[1] - .025], .029); } dot(c, x, y + .012, .02); });
  line(c, [0, ap - .12], [0, h - .07], .017); blob(c, [[-.055, ap - .03],[-.05, ap + .035],[.05, ap + .035],[.055, ap - .03]]);
  c.save(); c.translate(0, h); c.rotate(o.tilt || 0); c.beginPath(); c.roundRect(-.055, -.075, .11, .06, .015); c.fill(); poly(c, [[-.07,-.02],[.075,-.02],[.075,.014],[-.07,.014]]);
  if (o.handle !== 0) { line(c, [-.03,-.045], [-.30,-.34], .0095); line(c, [-.235,-.27], [-.315,-.357], .018); }
  if (o.cam) { const u = o.cam; c.translate(0, (1 - u) * .28); dslr(c); } c.restore();
}
return { L, eye, person, tripod, dslr, reach, joints, ik, line, blob, poly, dot, smooth, lerp, cl, limb };
})();
