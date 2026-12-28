// Who is in the film, and the hand-keyed poses they snap between.
window.CAST = (function () {
const { reach } = FIG;
const C = {
  man:  { s: 1, cap: -1, adult: 1, hem: 1, thick: 1.03, hd: 1.04 },                       // the videographer
  tiny: { s: .64, hd: 1.42, thick: 1.14, cap: 1, shorts: 1 },                             // the smallest pupil: brim forwards, for now
  boy:  { s: .80, hd: 1.2, thick: 1.0, trousers: 1 },
  boy2: { s: .84, hd: 1.17, thick: 1.08, shorts: 1 },
  song: { s: .82, hd: 1.18, thick: 1.0, trousers: 1, hair: 'songkok' },
  tud:  { s: .80, hd: 1.18, thick: .98, hair: 'tudung', skirt: 2, long: 1 },
  pony: { s: .82, hd: 1.18, thick: .95, hair: 'pony', skirt: 1 },
  bun:  { s: .78, hd: 1.2, thick: .95, hair: 'bun', skirt: 1 },
};
const ST = [[.05,0,0],[-.07,0,0]], WD = [[.13,0,0],[-.15,0,0]];
const FR = [[.13,0,0],[-.13,0,0]], FW = [[.27,0,0],[-.27,0,0]];
const P = {
  stand:  { hip: [0,.93], lean: .02, head: .02, feet: ST, arms: [[.08,.22],[-.04,.25]] },
  proud:  { hip: [0,.935], lean: -.05, head: -.08, feet: ST, arms: [[-.35,1.25],[-.3,1.3]], hands: ['fist','fist'] },
  slump:  { hip: [0,.915], lean: .14, head: .42, neck: .12, feet: ST, arms: [[.02,.18],[.10,.2]] },
  look:   { hip: [0,.935], lean: -.02, head: -.10, feet: ST, arms: [[.05,.3],[0,.3]] },
  tug:    { hip: [0,.93], lean: -.03, head: -.10, feet: WD, arms: [[2.72,1.95],[.55,.75]], hands: ['fist'] },   // hand to the brim at the nape
  me:     { hip: [0,.93], lean: -.07, head: .10, feet: ST, arms: [[-.12,2.35],[-.05,.3]], hands: ['point'] },
  point:  { hip: [0,.93], lean: .06, head: -.12, feet: WD, arms: [[1.62,.05],[-.25,.5]], hands: ['point'] },
  wave:   { hip: [0,.93], lean: -.03, head: -.15, feet: ST, arms: [[2.7,.35],[0,.3]], hands: ['spread'] },
  salute: { hip: [0,.94], lean: -.04, head: -.10, feet: [[.02,0,0],[-.02,0,0]], arms: [[1.5,2.25],[.0,.04]] },
  // dance, one per beat
  d1: { hip: [0,.93], lean: -.10, head: -.30, feet: WD, arms: [[2.85,.10],[2.45,.15]], hands: ['spread','spread'] },
  d2: { hip: [.06,.78], lean: .12, head: -.05, feet: [[.42,0,0],[-.42,0,.55]], arms: [[1.6,.0],[-1.45,-.0]], hands: ['open','open'] },
  d3: { hip: [-.10,.66], lean: .55, head: -.35, feet: WD, arms: [[1.15,.55],[1.35,.5]], hands: ['fist','fist'] },
  d4: { hip: [-.02,.92], lean: -.22, head: -.2, feet: [[-.02,0,0],[.55,.42,-.6]], arms: [[-1.2,-.15],[2.0,.4]], hands: ['open','fist'] },
  d5: { hip: [.02,.93], lean: .05, head: .05, feet: [[.0,0,.0],[-.25,.42,.9]], arms: [[1.75,1.6],[-.6,1.7]], hands: ['fist','fist'] },
  clap: { hip: [0,.93], lean: .05, head: -.05, feet: ST, arms: [[1.75,.55],[1.72,.58]] },
  clapO:{ hip: [0,.91], lean: .0, head: -.05, feet: ST, arms: [[1.1,.8],[2.05,.6]] },
  // facing us
  fstand: { tw: 1, hip: [0,.93], lean: 0, head: 0, feet: FR, kd: [1,-1], arms: [[.16,.10],[-.16,-.10]] },
  fshy:   { tw: 1, hip: [.02,.925], lean: .04, head: .12, feet: FR, kd: [1,-1], arms: [[2.25,2.15],[-.14,-.12]] }, // hand to the back of the head
  fup:    { tw: 1, hip: [0,.93], lean: 0, head: -.05, feet: FR, kd: [1,-1], arms: [[.62,1.95],[-.62,-1.95]], hands: ['open','open'] },
  fclap:  { tw: 1, hip: [0,.92], lean: 0, head: 0, feet: FR, kd: [1,-1], arms: [[.75,-2.35],[-.75,2.35]] },
  fopen:  { tw: 1, hip: [0,.92], lean: 0, head: 0, feet: FR, kd: [1,-1], arms: [[1.3,.85],[-1.3,-.85]], hands: ['spread','spread'] },
  fcrouch:{ tw: 1, hip: [0,.70], lean: 0, head: .05, feet: FW, kd: [1,-1], arms: [[.75,.1],[-.75,-.1]], hands: ['fist','fist'] },
};
// jumps: hip height is set by the shot
const J = [
  { tw: 1, hip: [0,.93], lean: .05, head: -.22, kd: [1,-1], feet: [[.34,.36,.9],[-.30,.10,.5]], arms: [[2.55,.25],[-2.3,-.3]], hands: ['spread','spread'] },
  { tw: .9, hip: [0,.93], lean: -.08, head: -.2, kd: [1,-1], feet: [[.42,.22,.4],[-.42,.22,.4]], arms: [[2.2,.1],[-2.75,-.2]], hands: ['spread','spread'] },
  { tw: .6, hip: [0,.93], lean: -.05, head: -.25, feet: [[-.26,.40,1.0],[-.40,.28,1.2]], arms: [[2.95,-.1],[-1.5,-.9]], hands: ['fist','spread'] },
  { tw: 1, hip: [0,.93], lean: .0, head: -.15, kd: [1,-1], feet: [[.10,.20,.3],[-.10,.20,.3]], arms: [[2.7,.1],[-2.7,-.1]], hands: ['spread','spread'] },
  { tw: .8, hip: [0,.93], lean: .1, head: -.2, kd: [1,-1], feet: [[.50,.12,-.1],[-.42,.38,1]], arms: [[1.9,.3],[-2.5,.2]], hands: ['open','spread'] },
];
// operating the camera on a tripod of plate height h whose foot is dx in front of him: eye on the finder, one hand on the lens, one on the handle
function operate(h, dx, s = 1, o = {}, who = C.man) { // everything in his own metres
  const H = h / s, D = dx / s, low = cl((1.47 - H) / .8), Q = { hip: [-.02 - low * .10, .925 - low * .30], lean: .16 + low * .32, head: .03 + low * .12, neck: .06, feet: [[.14,0,0],[-.20 - low * .1,0,low * .5]], hands: ['fist','fist'], arms: [[0,0],[0,0]] };
  Object.assign(Q, o); for (let i = 0; i < 2; i++) { const e = FIG.eye(who, Q); Q.hip = [Q.hip[0] + D - .115 / s - e[0], Math.min(.945, Q.hip[1] + H + .147 / s - e[1])]; }
  Q.arms = [reach(Q, 0, [D + .06 / s, H + .035 / s]), reach(Q, 1, [D - .28 / s, H - .32 / s])]; return Q; }
const cl = x => Math.max(0, Math.min(1, x));
// planted walking: phase f in steps, step length st (own metres). Foot n lands on beat n
function walk(f, st, o = {}) {
  const n = Math.floor(f), u = f - n, ds = .16, feet = [];
  const foot = k => { // k = n: just landed; k = n-1: leaving or swinging
    if (k === n) { const p = u < .18 ? -(1 - u / .18) * .42 : 0; return [(.5 - u) * st, 0, p]; }
    if (u < ds) { const q = u / ds; return [(-.5 - u) * st, .035 * q, .55 * q + .15]; }
    const q = (u - ds) / (1 - ds), e = q * q * (3 - 2 * q); return [(-.5 - ds + (1.0 + ds) * e) * st, .035 + .075 * Math.sin(Math.PI * Math.min(1, q * 1.05)) - .035 * q, .70 * (1 - q * 1.6)]; };
  feet[n & 1] = foot(n); feet[1 - (n & 1)] = foot(n - 1);
  const sw = Math.cos(Math.PI * f), a = .5 * (o.swing ?? 1);
  return Object.assign({ hip: [0, .905 + .022 * -Math.cos(2 * Math.PI * u)], lean: .06, head: 0, feet, arms: [[-a * sw - .06, .2 + .16 * Math.max(0, -sw)], [a * sw - .06, .2 + .16 * Math.max(0, sw)]], sway: sw * .5 }, o.over); }
function run(f, st, o = {}) { // a sprint: foot n lands at f = n, 40 % contact
  const n = Math.floor(f), feet = [], cyc = k => { const v = ((f - k) % 2 + 2) % 2; // time since this foot landed, in steps
    if (v < .55) return [(.32 - v) * st, 0, v < .3 ? 0 : (v - .3) * 2.6];
    const q = (v - .55) / 1.45, e = q * q * (3 - 2 * q); return [(-.23 + .55 * e) * st + .16 * Math.sin(Math.PI * q), .52 * Math.pow(Math.sin(Math.PI * Math.pow(q, .72)), 1.1), lerp(.9, -.05, e) + .5 * Math.sin(Math.PI * q)]; };
  feet[0] = cyc(0); feet[1] = cyc(1); const sw = Math.cos(Math.PI * (f - .1)), b = Math.abs(Math.sin(Math.PI * (f - .25)));
  return Object.assign({ hip: [0, .86 + .055 * b], lean: .26, head: -.06, feet, arms: [[-.95 * sw - .1, 1.55], [.95 * sw - .1, 1.55]], hands: ['open','open'], sway: .6 + .4 * sw }, o.over); }
const lerp = (a, b, u) => a + (b - a) * u, mixA = (a, b, u) => a.map((v, i) => Array.isArray(v) ? mixA(v, b[i], u) : lerp(v, b[i], u));
function mix(a, b, u) { if (u <= 0) return a; const o = Object.assign({}, b); for (const k of ['lean','head','neck','tw','curl','sway','shr']) if (a[k] !== undefined || b[k] !== undefined) { const d = k === 'curl' ? .05 : 0; o[k] = lerp(a[k] ?? d, b[k] ?? d, u); }
  if (u < .5) { o.hands = a.hands; o.kd = a.kd; }
  for (const k of ['hip','feet','arms']) o[k] = mixA(a[k], b[k], u); if (a.cap !== undefined || b.cap !== undefined) o.cap = b.cap ?? a.cap; return o; }
return { C, P, J, operate, walk, run, mix };
})();
