import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import { sideFrame } from '../kit/annex.js';
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
import { LIB } from './_glsl.js';
import { chamR, faceAt, facetBody, faceFrame, prism, ribbon, pxSky, traced } from './_gf_lib.js';
const { M, TAU, PI, clamp, mix, smooth, rng } = K;
// materials: WALL black stone, TRIM and METAL gold leaf, ROOF ribbed gold, PATH gold deck, A black paving, B gold inlay, GLOW lit panes, ROCK black or gold by tint

const BASE = 1.72, half = c => c.R * .69, SQ = { n: 4 };
const bodyOf = c => { const k = c.R / 1.35, b = 1.47 * k, d = 1.66 * k, s = half(c), y = BASE * Math.min(1, c.H / 5); return { ...SQ, y, rad: (a, v) => v < y ? chamR(a, b, d) : chamR(a, s, 9), ap: v => v < y ? b : s, bands: [y], corners: [.5, .30, .70], b, d, s }; };
/** Gold ribs standing on a flat face, leaving gaps where openings are. */
const ribs = (g, xs, w, y0, y1, z, holes = [], o = {}) => { for (const x of xs) { let run = [[y0, y1]]; for (const [hx, hw, a, b] of holes) if (Math.abs(x - hx) < hw + w / 2 + .03) run = run.flatMap(([p, q]) => b < p || a > q ? [[p, q]] : [[p, a], [b, q]].filter(r => r[1] - r[0] > .1)); for (const [a, b] of run) { g.set(o.mat ?? M.METAL, K.hash(Math.round(x * 50), 3), o.aux ?? 0); g.with({ p: [x, (a + b) / 2, z] }, q => q.box(w, b - a, o.d ?? .07, { r: .012, div: [0, Math.ceil((b - a) / .5), 0], loc: [x * 3, (a + b) / 2, 0] })); } } };
const spread = (n, w) => Array.from({ length: n }, (_, i) => n > 1 ? (i / (n - 1) * 2 - 1) * w : 0);
/** Thin raised gold frame around the top or foot of a prism. */
const lip = (g, s, y, h, o = {}) => { g.set(o.mat ?? M.METAL, o.tint ?? .7); prism(g, s, y, y + h, { bevel: .012, ...o }); };
/** Sunburst of gold rays around an arch, cut to a rectangle. */
function burst(g, z, W, H, n, d) {
  const cy = z.h - z.w / 2, P = a => { const x = Math.sin(a), y = Math.cos(a), t = Math.min(Math.abs(x) > 1e-4 ? W / 2 / Math.abs(x) : 99, y > 1e-4 ? (H - cy) / y : cy > 0 && y < 0 ? cy / -y : 99); return [x * t, cy + y * t]; };
  g.set(M.WALL, .2); const arch = K.headPath(z.shape, z.w + .06, z.h, 24).reverse(); g.with({ p: [0, 0, d * .3] }, q => q.extrude([[-W / 2, .0], ...arch, [W / 2, .0], [W / 2, H], [-W / 2, H]], d * .6, { bevel: .008, bs: 1, crease: 25 }));
  const A = PI * .93; for (let i = 0; i < n; i++) { const a = -A + (i + .5) / n * 2 * A, da = A / n * .5, inn = b => { const x = Math.sin(b), y = Math.cos(b), r = z.w / 2 + .17; return y > 0 || cy < .1 ? [x * r, cy + y * r] : [Math.sign(x) * r, cy - r / Math.max(Math.abs(x), .05) * -y]; }, p0 = inn(a - da * .5), p1 = inn(a + da * .5), q0 = P(a - da), q1 = P(a + da); if (p0[1] < .05 && q0[1] < .05) continue; g.set(M.METAL, .45 + .5 * K.hash(i, 2), 1); g.with({ p: [0, 0, d * .6] }, q => { const h = d * .75, m0 = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], m1 = [(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2], V = [[...p0, 0], [...q0, 0], [...m1, h], [...m0, h * .7], [...q1, 0], [...p1, 0]], tri = (a, b, e, f) => { const u = V[b].map((v, k) => v - V[a][k]), w = V[e].map((v, k) => v - V[a][k]); let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N) || 1; const sg = N[2] < 0 ? -1 : 1; N = N.map(x => x / l * sg); const B = [a, b, e, f].map(k => q.v(V[k], N, [V[k][0], V[k][1], i])); sg > 0 ? q.quad(...B) : q.quad(B[0], B[3], B[2], B[1]); }; tri(0, 1, 2, 3); tri(3, 2, 4, 5); }); }
  g.set(M.METAL, .9, 1); K.mould(g, { ...z, w: z.w + .02, h: z.h + .01, prof: K.rrect(.15, .16, .04, 2, .075, d * .8) }); g.set(M.TRIM, .3); K.mould(g, { ...z, w: z.w + .36, h: z.h + .18, prof: K.rrect(.035, .05, .012, 1, .0, d * .8) });
}
/** Half-round fan crest: gold pleats rising from a small boss. */
function fan(g, r, d, n = 13) { for (let i = 0; i < n; i++) { const a = (i + .5) / n * PI - PI / 2, da = PI / n * .46, R = r * (.86 + .14 * Math.cos(a) ** 2 + (i % 2 ? .03 : 0)); g.set(M.METAL, .35 + .6 * K.hash(i, 5)); g.with({ r: [0, 0, -a] }, q => q.with({ p: [0, R * .5, d / 2] }, z => z.box(Math.tan(da) * R * 1.75, R, d, { r: .02, div: [0, 2, 0], loc: [i, 0, 0], warp: s => { const t = clamp(s[1] / R + .5); s[0] *= .12 + .88 * t; s[2] += Math.max(0, d * .55 * (1 - Math.abs(s[0]) / (Math.tan(da) * R + .01))) * (s[2] > 0 ? 1 : 0); } }))); } g.set(M.METAL, .9); g.with({ p: [0, .0, d] }, q => q.ball(r * .13, { seg: 10, s: [1, 1, .8] })); }
/** Tiered crown: s half side of the shaft it stands on, H total height, small on turrets. */
function crown(g, s, y, H, o = {}) {
  const T = [[.815, 0, .28, 1], [.65, .28, .462, 2], [.52, .462, .57, 0], [.315, .57, .705, 0]], nR = o.small ? 3 : 0;
  for (const [i, [k, a, b, kind]] of T.entries()) { const w = s * k, y0 = y + a * H, y1 = y + b * H, gold = kind !== 1; g.set(gold ? M.TRIM : M.WALL, .4); prism(g, w, y0 - .02, y1, { bevel: .015, loc: [i * 5, y0, 0] });
    const n = nR || (kind === 1 ? 3 : Math.max(4, Math.round(w * 8.6))), rw = kind === 1 ? w * .15 : w * 2 / n * .55, span = kind === 1 ? w * .52 : w - rw * .55 - (kind === 2 ? w * .2 : 0); for (let f = 0; f < 4; f++) g.with({ r: [0, f * PI / 2, 0] }, q => { if (kind === 2) { q.set(M.WALL, .3); for (const e of [-1, 1]) q.with({ p: [e * (w - w * .09), (y0 + y1) / 2, w - w * .085] }, z => z.box(w * .2, y1 - y0 - .04, w * .2, { r: .01 })); } ribs(q, spread(n, span), rw, y0 + (kind === 1 ? .1 : .02), y1 - (kind === 1 ? .16 : .06), w + .012, [], { d: .06, mat: M.METAL }); });
    lip(g, w + .05 * s, y1 - .06, .075, { tint: .85 }); }
  let w = s * .235, h = y + .705 * H; for (let i = 0; i < 4; i++) { lip(g, w, h, .024 * H, { tint: .5 + i * .12, bevel: .01 }); h += .0225 * H; w *= .74; }
  g.set(M.METAL, .9); g.lathe([[w * .9, h - .02], [w * .7, h + H * .03], [w * .3, h + H * .035], [.016, h + H * .2], [.004, y + H]], { seg: 8, crease: 40 });
}

// ---- sky: torn leaf and paper, traced from the reference ------------------------------------------------------
const px = pxSky(642), T0 = '#2f6b70';
const paper = (hex, pts, o = {}) => ({ kind: 0, hex, pts, ...o }), gold = (t, pts, g = [0, 0], o = {}) => ({ kind: 1, t, pts, g, ...o }), facet = (t, pts, g = [0, 0]) => ({ kind: 2, t, pts, g }), veil = (hex, k, pts) => ({ kind: 3, hex, k, pts });
const PAPERS = [
  paper('#4c7c80', [[-200, -260], [120, -300], [230, -60], [228, 60], [205, 120], [172, 163], [60, 200], [-200, 230]]), paper('#5f9295', [[150, -60], [226, 20], [222, 80], [200, 150], [150, 150]], { soft: .4 }),
  paper('#356b71', [[0, 95], [22, 110], [60, 180], [40, 205], [-60, 200], [-90, 120]]), veil('#a9c4bd', .42, [[208, 112], [270, 135], [246, 200], [160, 168], [196, 140]]),
  paper('#153f46', [[640, 180], [925, 95], [975, 110], [1100, 175], [1090, 520], [955, 480], [955, 330], [900, 230], [720, 205]]), paper('#0f2c32', [[1085, 185], [1290, 112], [1500, 170], [1640, 205], [1670, 340], [1620, 430], [1400, 470], [1085, 500]]),
  paper('#141314', [[940, 130], [1080, 36], [1195, 0], [1180, -260], [2300, -300], [2320, 190], [2000, 214], [1857, 190], [1700, 235], [1560, 200], [1470, 168], [1300, 118], [1086, 180], [1085, 218], [1020, 200], [1000, 157], [972, 150]]),
  paper('#2b7a7e', [[935, 134], [972, 150], [1000, 157], [1022, 200], [1085, 218], [1084, 242], [1000, 212], [955, 170]]), paper('#20494e', [[1035, 235], [1084, 242], [1084, 310], [1040, 316], [1015, 305]]), veil('#4aa7a6', .7, [[1040, 318], [1076, 311], [1074, 345], [1015, 385], [1045, 345]]),
  veil('#3b8f90', .55, [[1150, 204], [1190, 210], [1300, 258], [1420, 292], [1300, 275], [1210, 240]]), veil('#37898a', .6, [[1300, 128], [1370, 138], [1460, 150], [1538, 175], [1440, 160], [1350, 146]]), veil('#3c9294', .8, [[1372, 60], [1400, 70], [1418, 77], [1395, 78]]), veil('#4fb0b1', .85, [[1610, 4], [1660, 0], [1734, 17], [1700, 43], [1658, 32]]), veil('#4fb0b1', .7, [[1585, 82], [1620, 86], [1665, 108], [1630, 101]]), veil('#4aa2a4', .7, [[1730, 160], [1790, 178], [1835, 199], [1808, 195]]),
  veil('#4db5b5', .82, [[1612, 200], [1640, 138], [1698, 172], [1698, 230], [1652, 210], [1650, 320], [1612, 285]]), veil('#4cabad', .62, [[1462, 268], [1500, 250], [1560, 260], [1600, 262], [1632, 296], [1560, 335], [1515, 312], [1498, 285], [1475, 292]]), veil('#2f8486', .5, [[1500, 262], [1560, 330], [1530, 400], [1545, 330]]),
  paper('#12454c', [[1590, 405], [1740, 430], [1925, 455], [2280, 415], [2280, 520], [2000, 512], [1840, 486], [1790, 452], [1700, 452]]), paper('#3a7f84', [[600, 540], [705, 500], [780, 402], [830, 455], [1240, 492], [1600, 420], [1625, 460], [1700, 450], [1790, 455], [1845, 488], [2300, 560], [2300, 660], [600, 660]]), paper('#1f6167', [[1560, 645], [1625, 604], [1672, 578], [1720, 596], [1835, 610], [1900, 580], [2000, 566], [2300, 575], [2300, 662], [1560, 662]]), veil('#7fb0ae', .35, [[1560, 642], [1625, 602], [1600, 600], [1565, 606]]),
  paper('#417c84', [[-250, 400], [95, 385], [210, 458], [445, 462], [520, 520], [905, 650], [905, 662], [-250, 662]]), paper('#2a666c', [[95, 385], [210, 458], [300, 462], [200, 520], [60, 480], [0, 452]], { soft: .3 }), paper('#103138', [[438, 462], [592, 462], [700, 462], [706, 498], [770, 545], [895, 645], [810, 645], [600, 560], [482, 515]], { hatch: 1 }),
];
const GOLDS = [
  gold(.70, [[310, 55], [388, 20], [465, 70], [463, 18], [412, 0], [380, -70], [430, -190], [600, -250], [900, -230], [1110, -140], [1195, -20], [1195, 5], [1080, 38], [970, 115], [925, 100], [850, 132], [655, 180], [638, 170], [633, 87], [608, 90], [608, 200], [535, 242], [490, 146], [335, 139], [303, 128]], [.02, .03]),
  facet(.95, [[310, 55], [388, 20], [385, 135], [335, 139]], [-.02, 0]), facet(.42, [[303, 128], [311, 58], [334, 112], [337, 139]]), facet(.40, [[491, 146], [608, 153], [608, 200], [535, 242]]), facet(.86, [[600, -40], [745, -60], [742, 10], [726, 98], [690, 92], [633, 87], [600, 80]], [.03, 0]), facet(.36, [[978, 20], [1100, -40], [1195, -20], [1195, 5], [1080, 38], [972, 112]]), facet(.34, [[640, 170], [925, 99], [850, 132], [655, 180]]), facet(.55, [[745, -60], [980, -80], [978, 20], [970, 112], [925, 98], [726, 120], [728, 50]], [-.02, .02]),
  gold(.62, [[-250, 240], [-120, 212], [0, 191], [45, 200], [162, 164], [240, 198], [318, 198], [318, 228], [357, 238], [357, 325], [388, 350], [458, 350], [462, 358], [515, 347], [590, 355], [594, 362], [594, 462], [207, 461], [95, 385], [0, 400], [-150, 425], [-290, 380]], [.01, .02]),
  facet(.94, [[-250, 240], [-120, 212], [0, 191], [45, 200], [162, 164], [155, 240], [140, 277], [95, 272], [0, 298], [-130, 330]], [-.01, .01]), facet(.36, [[-130, 330], [0, 298], [95, 272], [140, 277], [146, 355], [165, 388], [95, 385], [0, 400], [-150, 425]], [0, .03]), veil('#a39a72', .8, [[318, 228], [357, 238], [357, 326], [318, 298]]), facet(.44, [[140, 277], [200, 300], [205, 340], [165, 388], [150, 355]]), facet(1.02, [[146, 366], [172, 336], [201, 322], [198, 352], [168, 388]]), facet(.45, [[210, 460], [150, 418], [290, 300], [318, 298], [318, 360], [300, 365]]), facet(.93, [[303, 361], [562, 362], [566, 448], [222, 451], [285, 392]], [.02, 0]), facet(.5, [[207, 461], [222, 451], [594, 449], [594, 462]]),
  gold(.40, [[562, 298], [640, 225], [680, 225], [738, 203], [765, 217], [815, 197], [922, 225], [922, 243], [956, 248], [956, 318], [963, 320], [960, 430], [978, 437], [980, 405], [1010, 390], [1060, 340], [1092, 357], [1155, 342], [1202, 370], [1205, 348], [1290, 340], [1400, 352], [1390, 495], [1300, 502], [1235, 497], [1060, 475], [1057, 515], [1046, 515], [1020, 470], [820, 460], [776, 410], [700, 462], [592, 462], [592, 385], [590, 355]], [0, .02]),
  facet(.93, [[562, 298], [640, 225], [680, 225], [738, 203], [742, 316], [655, 318], [585, 328]], [.01, .0]), facet(.62, [[742, 205], [765, 217], [815, 197], [922, 225], [890, 316], [742, 316]], [.05, 0]), facet(.88, [[896, 240], [922, 225], [890, 316], [872, 316]]), facet(.52, [[922, 243], [956, 248], [956, 318], [892, 316], [914, 262]]), facet(.60, [[1005, 405], [1060, 340], [1092, 357], [1122, 350], [1125, 420], [1062, 445], [1040, 432], [1010, 430]]), facet(.68, [[1145, 425], [1182, 362], [1188, 440], [1172, 440]]), facet(.52, [[1208, 350], [1400, 350], [1392, 420], [1230, 400]]), facet(.30, [[1000, 440], [1040, 432], [1062, 445], [1057, 515], [1046, 515], [1020, 470]]), veil('#6f7a66', .7, [[855, 436], [900, 432], [905, 440], [840, 448]]),
  gold(.50, [[1380, 446], [1410, 440], [1465, 424], [1592, 410], [1587, 485], [1380, 486]]), facet(.68, [[1410, 442], [1577, 413], [1570, 450], [1500, 460], [1470, 478], [1412, 474]]),
  gold(.38, [[1650, 207], [1722, 230], [1740, 220], [1857, 193], [1965, 230], [2000, 212], [2110, 190], [2260, 225], [2240, 335], [1990, 345], [1650, 352], [1625, 352], [1645, 325]], [.0, .0], { hexk: 1 }), facet(.34, [[1859, 193], [1965, 230], [2000, 212], [2110, 190], [2260, 225], [2240, 335], [1863, 310]]),
  gold(.36, [[1592, 357], [1660, 352], [1710, 298], [1804, 287], [1845, 312], [1880, 300], [2000, 272], [2120, 236], [2300, 300], [2250, 410], [2080, 402], [1935, 423], [1922, 452], [1760, 425], [1758, 413], [1738, 413], [1736, 426], [1592, 408]], [.01, .03]), facet(.72, [[1592, 357], [1660, 352], [1710, 298], [1722, 352], [1690, 418], [1592, 408]], [.03, 0]), facet(.60, [[1715, 298], [1804, 287], [1800, 345], [1735, 350], [1722, 330]]), facet(.92, [[1757, 345], [1800, 345], [1765, 395]]), facet(.8, [[1802, 330], [1862, 310], [1862, 336], [1802, 346]]), facet(.76, [[1902, 395], [2010, 300], [2100, 280], [2020, 352], [1910, 412]], [.0, .02]), facet(.30, [[1735, 352], [1758, 345], [1765, 395], [1800, 346], [1900, 336], [1895, 420], [1762, 422], [1695, 414]]),
  veil('#b08a56', .85, [[1602, 420], [1700, 450], [1620, 458]]),
  gold(.42, [[1588, 585], [1612, 542], [1683, 497], [1850, 515], [1885, 492], [1790, 455], [1840, 485], [2000, 512], [2170, 505], [2240, 545], [2090, 572], [1965, 563], [1935, 587], [1900, 577], [1835, 608], [1720, 595], [1670, 575], [1625, 602]]), facet(.60, [[1612, 542], [1683, 497], [1850, 515], [1835, 592], [1670, 570], [1590, 585]], [.03, 0]), facet(.86, [[1850, 515], [1890, 495], [1885, 545], [1835, 592]]), facet(.62, [[1900, 520], [1935, 516], [1905, 572], [1900, 577]]), veil('#3f7478', .9, [[1938, 522], [2060, 525], [1955, 538], [1945, 552], [1922, 556]]),
  gold(.56, [[-250, 590], [-120, 560], [45, 556], [68, 530], [148, 508], [180, 515], [240, 548], [270, 530], [350, 530], [380, 560], [410, 580], [460, 590], [720, 650], [720, 664], [-250, 664]], [0, -.02]), facet(.90, [[70, 530], [130, 520], [190, 540], [225, 565], [240, 600], [195, 585], [150, 580], [72, 592]]), facet(.88, [[225, 565], [350, 530], [337, 570], [240, 600]], [.02, 0]), facet(.40, [[350, 530], [380, 560], [410, 580], [382, 600], [337, 570]]), facet(.45, [[50, 556], [68, 530], [70, 592], [48, 595]]),
];
/** The other half of the panorama reuses the sheets, turned over and shifted. */
const flip = (s, ax, dy = 0, k = 1) => ({ ...s, pts: s.pts.map(([x, y]) => [ax - x * k, y * k + dy]).reverse(), g: s.g ? [-s.g[0], s.g[1]] : s.g });
const idx = (L, a, b) => L.slice(a, b), firstGold = GOLDS.map((s, i) => s.kind === 1 ? i : -1).filter(i => i >= 0), group = i => idx(GOLDS, firstGold[i], firstGold[i + 1] ?? GOLDS.length);
const PER = 48 / 25.3 * 2000, clear = s => { const X = s.pts.map(p => p[0]), a = Math.min(...X), b = Math.max(...X); return ![-PER, 0, PER].some(k => b + k > -60 && a + k < 2060); };
const LAYERS = [...PAPERS.map(s => flip(s, 3900, 0)).filter(clear), ...PAPERS, ...[...group(0).map(s => flip(s, 3560, 30)), ...group(2).map(s => flip(s, 4080, 60)), ...group(6).map(s => flip(s, 4620, -40)), ...group(7).map(s => flip(s, 3180, 12))].filter(clear), ...GOLDS];
const glslOf = (name, L) => traced(name, L.map(s => ({ p: s.pts.map(px), pad: s.kind === 1 ? .32 : .05, code: r => s.kind === 0 ? `d=pg${name}(p,${r});a=smoothstep(${s.soft ? (s.soft * .5).toFixed(2) + ',-' + s.soft.toFixed(2) : '.014,-.014'},d);if(a>0.){k=sheet(${C(s.hex)},q,${(s.pts[0][0] * .013 % 7).toFixed(2)});${s.hatch ? 'k+=.05*vec3(.5,1.,1.)*hatchS(q);' : ''}c=mix(c,k,a);}`
  : s.kind === 3 ? `d=pg${name}(p,${r});a=smoothstep(.014,-.014,d);if(a>0.){float w=smoothstep(.34,.70,nz(q*vec2(2.1667,1.7)+gP*.5)*.6+nz2(q*vec2(4.1667,3.2))*.4),gg=grain(q*vec2(9.,11.));c=mix(c,${C(s.hex)}*(.45+.75*w+.9*smoothstep(.62,.82,gg)),a*${s.k.toFixed(2)}*sat(.25+w*.8+.3*gg));}`
    : s.kind === 1 ? `d=pg${name}(p,${r});e=abs(d)<.2?pg${name}(p+vec2(-.07,.11),${r}):d;if(d>0.)c*=1.-.46*smoothstep(.09,-.03,e);a=smoothstep(.014,-.014,d);if(a>0.){k=${s.hexk ? `mix(leafS(q,${s.t.toFixed(2)},0.),${C('#7a7558')},.62)` : `leafS(q,${s.t.toFixed(2)}+dot(p,vec2(${s.g.map(x => x.toFixed(3))})),${(s.pts[0][0] * .017 % 5).toFixed(2)})`};k+=${C('#ffe6ae')}*.55*smoothstep(-.05,-.015,d)*sat((d-e)*9.);k*=1.-.35*smoothstep(-.05,-.015,d)*sat((e-d)*9.);c=mix(c,k,a);}`
      : `d=pg${name}(p,${r});a=smoothstep(.012,-.012,d);if(a>0.){k=leafS(q,${s.t.toFixed(2)}+dot(p,vec2(${s.g.map(x => x.toFixed(3))})),${(s.pts[0][0] * .017 % 5).toFixed(2)});k+=${C('#ffe9b8')}*.10*smoothstep(-.04,-.01,d);c=mix(c,k,a);}` })), 48), SK = glslOf('D', LAYERS), SL = glslOf('L', LAYERS.filter(s => Math.min(...s.pts.map(p => px(p)[1])) < .75));

export default defineStyle({
  id: 'deco', n: 25, name: 'Art Deco gold leaf', blurb: 'Black stone and beaten gold: stepped skyscrapers, a sunburst gate and a suspension bridge over a teal sea.', accent: '#5fe0d8', chrome: { bg: '#141210', ink: '#ead3a2', hi: '#c9964a' },
  horizon: 16.885, shoreline: 1.11,
  sun: { az: -138, el: 37, color: '#ffe9c4', int: 1, soft: .0009 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: .8, k: .9, tint: '#0a0705' }, mirror: true, bloom: .16, bloomTh: .72 },
  land: { rough: 0, dome: 0, wob: .10, wf: .22, water: -2.3, tm: 2.72, reach: 0, back: 0, islet: [2.6, 2.45] },
  metrics: { towerR: 1.35, towerH: 6.16, roofH: 4.24, wallH: 3.95, wallT: 1.45, gateW: 3.0, gateH: 5.0, gateT: 1.95, bridgeW: 1.28, towerTop: .35, parapet: .95, gate: { w: 1.12, h: 2.35, shape: 'round' }, win: { w: .34, h: .82, shape: 'rect' }, slit: { w: .13, h: .8, shape: 'rect' }, door: { w: .9, h: 1.8, shape: 'round' } },
  kit: {
    prof: t => 1, drumH: 0, eave: 1, corbels: null, parapet: null, drum: null, finial: null, flag: null, niche: null, stringcourse: false,
    // ---- tower
    towerBody(g, c) {
      const o = bodyOf(c); facetBody(g, c, { ...o, th: .5, step: .5, vstep: .7, round: .015, top: c.H });
      const holes = f => c.ops.filter(q => ((faceAt(q.s * TAU, 4)[0] % 4) + 4) % 4 === f).map(q => { const z = c.plan.size(q), [, d] = faceAt(q.s * TAU, 4); return [o.ap(q.v + z.h / 2) * Math.tan(d), z.w / 2 + .05, q.v - .08, q.v + z.h + .08]; });
      const { b, d, s, y } = o, k = c.R / 1.35, n = Math.max(3, Math.round(4 * k)), sp = .3;
      // gold plinth with fluted faces, set forward of the block
      const pb = b + .40 * k, pd = d + .47 * k; g.set(M.TRIM, .3, 1); prism(g, pb - .05, -.35, .42, { d: pd - .05, bevel: .02 }); lip(g, pb, .40, .1, { d: pd, tint: .8, bevel: .02 }); lip(g, pb + .01, -.3, .37, { d: pd + .01, tint: .45, bevel: .02 });
      const cut = Math.SQRT2 * pb - pd, fl = pb - cut * Math.SQRT2; for (let f = 0; f < 4; f++) g.with({ r: [0, f * PI / 2, 0] }, q => { const m = Math.round(fl * 9); ribs(q, spread(m, fl - .06), .075, .07, .40, pb - .035, [], { d: .06 }); }); for (let f = 0; f < 4; f++) g.with({ r: [0, f * PI / 2 + PI / 4, 0] }, q => { const m = Math.max(3, Math.round(cut * 9)); ribs(q, spread(m, cut - .06), .075, .07, .40, pd - .035, [], { d: .06 }); });
      // block: panels and gold bars between plain corners, a double band under the ledge
      const cb = Math.SQRT2 * b - d, bw = b - cb * Math.SQRT2; for (let f = 0; f < 4; f++) { const H = holes(f); g.with({ r: [0, f * PI / 2, 0] }, q => { ribs(q, spread(4, bw * .74), bw * .14, .5, y - .44, b + .012, H, { d: .07 }); if (!H.some(h => h[3] > y - .5 && h[2] < y - .2)) { q.set(M.TRIM, .0, 1); q.with({ p: [0, y - .32, b + .012] }, z => z.box(bw * 1.8, .13, .05, { r: .01, loc: [f * 4, 0, 0] })); } ribs(q, [-bw * .97, bw * .97], .022, .5, y - .24, b + .004, H, { d: .03 }); }); g.with({ r: [0, f * PI / 2 + PI / 4, 0] }, q => ribs(q, [0], .14, .5, y - .62, d + .01, [], { d: .06 })); }
      lip(g, b + .04, y - .17, .03, { d: d + .04, tint: .7 }); lip(g, b + .05, y - .02, .07, { d: d + .05, tint: .85 }); g.set(M.WALL, .7); prism(g, b - .015, y + .0, y + .062, { d: d - .015, bevel: .01 }); lip(g, b - .115, y + .05, .045, { d: d - .115, tint: .6 }); g.set(M.WALL, .6); prism(g, b - .150, y + .05, y + .102, { d: d - .150, bevel: .008 });
      // shaft: tall gold ribs
      for (let f = 0; f < 4; f++) g.with({ r: [0, f * PI / 2, 0] }, q => { const H = holes(f), X = spread(n, (n - 1) / 2 * sp * Math.min(1, s / .93)).map(x => H.reduce((a, h) => h[2] > y && Math.abs(h[0] - x) < sp * .5 ? h[0] : a, x)); ribs(q, X, .062 * Math.min(1, s / .9), y + .08, c.H - .1, s + .012, H, { d: .075, aux: .5 }); });
      for (const q of c.ops) { const z = c.plan.size(q); g.with(faceFrame(c, q, o, .03), w => { if (z.w > .2 || z.shape !== 'rect') frame(w, z, .035, .07); }); g.with(faceFrame(c, q, o, z.w > .2 ? -.12 : -.02), w => { w.set(M.GLOW, .9); K.pane(w, { shape: z.shape, w: z.w * 1.3, h: z.h * 1.05 }); }); }
    },
    towerTop(g, c) { const { k } = c; k.roof(g, { ...c, body: true }); },
    roof(g, c) {
      const s = c.body ? half(c) : c.R * .72, y = c.H + (c.k.drumH || 0), H = c.m.roofH * c.kk; g.set(M.WALL, .4); g.with({ p: [0, y + .012, 0] }, q => q.box(s * 2 - .1, .03, s * 2 - .1, { r: .01 }));
      lip(g, s + .055, y - .09, .09, { tint: .85 }); lip(g, s + .02, y - .16, .03, { tint: .5 }); crown(g, s, y, H, { small: !c.body });
    },
    // ---- wall: fluted black piers, dentils under a gold coping, a small gold crest along the back
    wallCarve: null,
    battlement(g, c, a, b, s) {
      const { h, t } = c, L = b - a, z = s * t / 2, x = (a + b) / 2, n = Math.max(2, Math.round(L / .3)), box = (w, hh, d, y, zz, m, tn) => { g.set(m, tn); g.with({ p: [x, y, zz] }, q => q.box(w, hh, d, { r: .012, div: [Math.ceil(L / .8), 0, 0], loc: [x, y, zz] })); };
      g.set(M.WALL, .5); box(L, .52, .26, h - .1, z - s * .12, M.WALL, .5); if (s > 0) { box(L, .06, .20, h + .185, z - s * .04, M.METAL, .85); box(L, .03, .05, h - .20, z + .015, M.METAL, .6); box(L, .035, .1, h - .47, z + .02, M.METAL, .5); box(L, .13, .07, h - .38, z + .0, M.WALL, .3); for (let i = 0; i < n; i++) { g.set(M.METAL, K.hash(i, 8)); g.with({ p: [a + (i + .5) * L / n, h - .01, z + .015] }, q => q.box(L / n * .56, .27, .07, { r: .01 })); } }
      else { box(L, .05, .16, h + .18, z + .04, M.METAL, .6); const m = Math.max(2, Math.round(L / .42)); for (let i = 0; i < m; i++) { g.set(M.METAL, K.hash(i, 4)); g.with({ p: [a + (i + .5) * L / m, h + .26, z + .04] }, q => q.box(.14, .13, .13, { r: .012 })); } box(L, .04, .05, h - .4, z - .01, M.METAL, .5); }
    },
    winTrim(g, c, s, o) { const z = c.m.win; z.shape === 'rect' ? frame(g, z, .03, .05) : (g.set(M.METAL, .7), K.mould(g, { ...z, prof: K.rrect(.045, .07, .012, 1, .02, 0) })); },
    winFill(g, c) { const z = c.m.win; for (const s of [1, -1]) g.with({ p: [0, 0, s * (c.t ? c.t / 2 - .05 : .3)], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(M.GLOW, .6); K.pane(q, { ...z, w: z.w * 1.05, h: z.h * 1.03 }); }); },
    hallWinFill(g, c) { const z = c.m.win; g.set(M.GLOW, .6); g.with({ p: [0, 0, .1] }, q => K.pane(q, { ...z, w: z.w * 1.05, h: z.h * 1.03 })); g.set(M.METAL, .5); for (const x of [-.17, .17]) if (z.w > .3) K.slab(g, .025, z.h, .03, [x * z.w * 2, z.h / 2, .12], { r: .006 }); },
    wallDeco(g, c) {
      const { h, t, runs } = c; for (const [a, b] of runs) for (const s of [1, -1]) { const L = b - a, n = Math.max(1, Math.round(L / .52)), w = L / n; for (let i = 0; i <= n; i++) { const u = a + i * w; if (u < a + .1 || u > b - .1) continue; let y0 = -.1; const hit = c.ops.find(o => o.kind !== 'gate' && Math.abs(o.u - u) < c.plan.size(o).w / 2 + .15); if (hit) { const z = c.plan.size(hit); y0 = hit.v + z.h + .12; if (hit.v > .5) { g.set(M.WALL, .6); g.with({ p: [u, hit.v / 2 - .1, s * (t / 2 + .04)] }, q => q.box(.2, hit.v + .1, .12, { r: .02 })); } } if (h - .5 - y0 < .3) continue; g.set(M.WALL, .35 + .3 * K.hash(i, 6)); g.with({ p: [u, (y0 + h - .5) / 2, s * (t / 2 + .045)] }, q => { q.box(.22, h - .5 - y0, .13, { r: .025, div: [0, 5, 0], loc: [u, (y0 + h) / 2, 0] }); }); g.set(M.WALL, .7); g.with({ p: [u, h - .66, s * (t / 2 + .06)] }, q => q.box(.25, .22, .14, { r: .015 })); if (s > 0) { g.set(M.METAL, 0, 2); for (const e of [-1, 1]) g.with({ p: [u + e * .115, (y0 + h - .5) / 2, t / 2 + .075] }, q => q.box(.012, h - .5 - y0, .07, { r: .004 })); } }
        // lit strips between the piers, gold skirting
        if (s > 0) { g.set(M.METAL, .5); g.with({ p: [(a + b) / 2, .07, t / 2 + .1] }, q => q.box(L, .1, .1, { r: .015, div: [Math.ceil(L), 0, 0] })); for (let i = 0; i < n; i++) { const u = a + (i + .5) * w, r = K.hash(i + 3, c.seed, 7); if (r < .45 || c.ops.some(o => Math.abs(o.u - u) < (o.kind === 'gate' ? 1.7 : c.plan.size(o).w / 2 + .24))) continue; const hh = .34 + r * .5; g.set(M.GLOW, r); g.with({ p: [u, .16 + hh / 2, t / 2 + .012] }, q => q.box(w * .36, hh, .03, { r: .006 })); } } }
      // walk: slabs and two hatches between the parapets
      const R = c.rng; for (const [a, b] of runs) { const n = Math.max(1, Math.round((b - a) / 1.1)); for (let i = 0; i < n; i++) { g.set(M.A, R()); g.with({ p: [a + (i + .5) * (b - a) / n, h - .26, 0] }, q => q.box((b - a) / n - .035, .05, t - .5, { r: .01 })); if (i % 2) { g.set(M.A, 1, 1); g.with({ p: [a + (i + .5) * (b - a) / n, h - .22, .12] }, q => q.box(.26, .05, .2, { r: .01 })); } } }
    },
    pilasters: false,
    gatehouse(g, c, o) {
      const { m } = c, w = m.gateW, T = m.gateT, H = m.gateH; g.set(M.WALL, .5);
      carve(g, { aux: (u, v, z, d) => 1 - Math.abs(2 * d - 1), u0: o.u - w / 2 + .12, u1: o.u + w / 2 - .12, v0: -.5, v1: H - .75, w0: -T / 2 + .14, w1: T / 2 - .14, step: .5, vstep: .5, fine: .07, round: .02, openings: [{ u: o.u, v: -.6, w: m.gate.w, h: m.gate.h + .6, shape: m.gate.shape, round: .02 }], map: (u, v, z) => [u, v, z], loc: (u, v, z) => [u, v, z] });
      const at = (y0, y1, ww, tt, mat, tn, b = .02) => { g.set(mat, tn); g.with({ p: [o.u, 0, 0] }, q => prism(q, [ww / 2, tt / 2], y0, y1, { bevel: b, loc: [o.u, (y0 + y1) / 2, 0] })); };
      // attic box with a gold rim and engraved fans
      at(H - .8, H - .22, w * .82, T * .86, M.WALL, .5); for (const [x, z, a, b] of [[0, 1, w * .82, .1], [0, -1, w * .82, .1], [1, 0, .1, T * .86], [-1, 0, .1, T * .86]]) { g.set(M.WALL, .5); g.with({ p: [o.u + x * (w * .41 - .05), H - .06, z * (T * .43 - .05)] }, q => q.box(a, .5, b, { r: .012, loc: [x * 3, H, z * 3] })); } for (const [x, z, sx, sz] of [[0, 1, w * .41, .055], [0, -1, w * .41, .055], [1, 0, .055, T * .43], [-1, 0, .055, T * .43]]) { g.set(M.METAL, .85); g.with({ p: [o.u + x * (w * .41 - .05), H + .2, z * (T * .43 - .05)] }, q => q.box(sx * 2 + .02, .06, sz * 2 + .02, { r: .01 })); }
      at(H - .24, H - .19, w * .82 - .2, T * .86 - .2, M.A, .8); g.set(M.A, 1, 2); for (const x of [-.2, .02, .27]) g.with({ p: [o.u + x * w, H - .185, 0] }, q => q.box(.03, .012, T * .86 - .24, { r: .004 })); for (const s of [1, -1]) { g.set(M.METAL, .5); K.slab(g, w * .82 + .03, .03, .03, [o.u, H - .07, s * T * .43], { r: .006 }); K.slab(g, w * .82 + .05, .05, .05, [o.u, H - .72, s * T * .43], { r: .01 }); g.with({ p: [o.u, H - .68, s * T * .43], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(M.METAL, .12); for (let i = -6; i <= 6; i++) { const a = i / 7 * 1.45, L = Math.min(.58 / Math.cos(a), Math.abs(a) > .01 ? w * .38 / Math.abs(Math.sin(a)) : 9); q.with({ r: [0, 0, -a] }, z => z.with({ p: [0, L / 2 + .03, .004] }, b => b.box(.014, L, .012, { r: .003 }))); } }); }
      for (const s of [1, -1]) { g.set(M.METAL, .4); g.with({ p: [o.u + s * w * .41, H - .07, 0], r: [0, PI / 2, 0] }, q => K.slab(q, T * .86, .03, .03, [0, 0, 0], { r: .006 })); g.with({ p: [o.u + s * w * .41, H - .3, 0], r: [0, s * PI / 2, 0] }, q => { q.set(M.METAL, .1); for (let i = -4; i <= 4; i++) q.with({ p: [i * T * .09, 0, .004], r: [0, 0, i * -.1] }, z => z.box(.012, .4, .012, { r: .003 })); }); }
      for (const s of [1, -1]) g.with({ p: [o.u, 0, s * T / 2], r: [0, s < 0 ? PI : 0, 0] }, q => {
        for (const e of [-1, 1]) { const x = e * (w / 2 - .2), hh = H - .62; q.set(M.WALL, .4); q.with({ p: [x, hh / 2 - .15, -.12] }, z => z.box(.42, hh + .3, .42, { r: .02, div: [0, 5, 0], loc: [x, hh / 2, 0] })); ribs(q, [x - .14, x, x + .14], .05, .1, hh - .1, .09, [], { mat: M.WALL, d: .05 }); ribs(q, [x - .2, x + .2], .014, .1, hh - .1, .095, [], { d: .02 }); for (const [y, a, b, t2] of [[hh + .05, .52, .09, .8], [hh + .14, .45, .09, .55], [hh + .23, .38, .09, .8]]) { q.set(M.METAL, t2); q.with({ p: [x, y, -.12] }, z => z.box(a, b, a, { r: .012 })); } q.set(M.METAL, .5); q.with({ p: [x, .1, -.1] }, z => z.box(.52, .2, .52, { r: .02 })); }
        const W = w - .82, bh = Math.min(H - 1.45, m.gate.h + 1.05); burst(q, m.gate, W, bh, 38, .1); q.set(M.WALL, .4); q.with({ p: [0, bh + .07, .02] }, z => z.box(W + .04, .13, .2, { r: .015 })); q.set(M.METAL, .8); q.with({ p: [0, bh + .15, .03] }, z => z.box(W + .04, .035, .22, { r: .01 })); q.with({ p: [0, bh + .17, .03] }, z => { z.with({ s: [1, .82, 1] }, y => fan(y, Math.min(W * .54, (H - bh - .1) / .8), .12)); });
      });
    },
    gateTrim(g, c) { const z = c.m.gate; burst(g, z, z.w + .9, z.h + .62, 26, .08); g.set(M.METAL, .7); K.slab(g, z.w + 1.0, .06, .14, [0, z.h + .65, .05], { r: .01 }); },
    gateFill: null,
    // ---- suspension bridge
    arches: 3, spans(g, c) {
      const { L, w, y1 } = c; c.py = [clamp(L * .33, 1.6, 4), L - .38]; c.piers = [c.py[0]];
      g.set(M.METAL, .5); for (const s of [1, -1]) { const x = s * (w / 2 - .03); g.with({ p: [x, -.08, L / 2 - .1] }, q => q.box(.07, .07, L + .9, { r: .012, div: [0, 0, 10] })); g.with({ p: [x, -.42, L / 2 - .1] }, q => q.box(.07, .06, L + .9, { r: .012, div: [0, 0, 10] })); g.set(M.METAL, .5); g.with({ p: [x, -.17, L / 2 - .1] }, q => q.box(.06, .2, L + .9, { r: .01, div: [0, 0, 10] })); const n = Math.round(L / .22); for (let i = 0; i <= n; i++) { g.set(M.METAL, .4 + .3 * K.hash(i, 1)); g.with({ p: [x, -.33, i / n * L] }, q => q.box(.06, .16, .09, { r: .006 })); } g.set(M.WALL, .1); g.with({ p: [x - s * .05, -.25, L / 2] }, q => q.box(.02, .3, L + .6, { r: .004 })); }
      g.set(M.TRIM, .1); g.with({ p: [0, -.44, L / 2] }, q => q.box(w - .1, .05, L + .8, { r: .01, div: [0, 0, 8] }));
      const z = c.py[0]; g.set(M.TRIM, .4); for (const s of [1, -1]) { K.slab(g, .42, -y1 - .4, .46, [s * (w / 2 + .02), (y1 - .4) / 2, z], { r: .02, div: [0, 4, 0] }); g.set(M.METAL, .7); K.slab(g, .54, .22, .62, [s * (w / 2 + .02), y1 + .82, z], { r: .02 }); g.set(M.TRIM, .4); }
      K.slab(g, w, .16, .5, [0, y1 + .8, z], { r: .02 }); g.set(M.WALL, .3); K.slab(g, w, .9, .24, [0, y1 + 1.2, z], { r: .02 });
      for (const [a, d] of [[z, 1], [z, -1], [0, 1]]) { const r = Math.min(1.5, z * .5), P = K.sample(t => [0, -.44 - 1.35 * (1 - Math.sqrt(Math.max(0, 1 - (1 - t) ** 2))), a + d * (.2 + r * t)], 9); for (const s of [1, -1]) { g.set(M.METAL, .45); g.tube(P.map(p => [s * (w / 2 - .05), p[1], p[2]]), .05, { seg: 6, sub: 1 }); } }
    },
    deck(g, c) { const { L, w } = c, n = Math.round((L + 1.2) / 1.05); for (let i = 0; i < n; i++) { const l = (L + 1.5) / n; g.set(M.PATH, .5); g.with({ p: [0, 0, -.7 + (i + .5) * l] }, q => q.box(w * .98, .1, l + .01, { r: .004, div: [1, 0, 1], loc: [0, 0, i * l] })); } for (const s of [1, -1]) { g.set(M.METAL, .8); g.with({ p: [s * (w / 2 - .06), .07, L / 2 - .1] }, q => q.box(.12, .1, L + .9, { r: .015, div: [0, 0, 8] })); } },
    rails(g, c) {
      const { L, w } = c, [a, b] = c.py, H = 2.55, X = w / 2 + .02;
      for (const [j, z] of c.py.entries()) { // pylon: stepped legs, pointed portal, small caps
        for (const s of [1, -1]) { const y0 = j ? -.25 : -.5; g.set(M.TRIM, .45); g.with({ p: [s * X, 0, z] }, q => { prism(q, [.15, .17], y0, H, { tp: .05, bevel: .015 }); q.set(M.METAL, .7); for (const [x, zz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const e of [-.055, .055]) q.with({ p: [x * .145 + (z ? e * Math.abs(zz) : 0), H * .47, zz * .165 + e * Math.abs(x)] }, v => v.box(x ? .025 : .035, H * .82, x ? .035 : .025, { r: .006 })); prism(q, [.2, .22], y0, y0 + .32, { bevel: .015 }); prism(q, [.17, .19], y0 + .32, y0 + .42, { bevel: .012 }); prism(q, [.175, .195], H - .02, H + .06, { bevel: .012 }); prism(q, .13, H + .06, H + .14, { bevel: .012 }); prism(q, .08, H + .14, H + .2, { bevel: .01 }); }); }
        g.set(M.METAL, .6); K.slab(g, w - .1, .15, .2, [0, H - .13, z], { r: .015 }); K.slab(g, w - .1, .05, .26, [0, H - .03, z], { r: .01 }); g.set(M.TRIM, .4); for (const s of [1, -1]) g.tube(K.sample(t => [s * (X - .15) * Math.cos(t * PI / 2) ** .8, H - .95 + .8 * Math.sin(t * PI / 2) ** .9, z], 8), .055, { seg: 6, sub: 1, fx: 1.4 });
      }
      const line = (z0, y0, z1, y1, sag, n) => K.sample(t => [mix(z0, z1, t), mix(y0, y1, t) - sag * 4 * t * (1 - t)], n);
      for (const s of [1, -1]) for (const [P, hang] of [[line(a, H, b, H, Math.min(1.75, (b - a) * .28), 18), 1], [line(-.05, .32, a, H, .32, 8), 1], [line(b, H, L + 1.75, .05, .12, 8), .6]]) { g.set(M.METAL, .85); g.tube(P.map(([z, y]) => [s * X, y, z]), .042, { seg: 6, sub: 1 }); const z0 = P[0][0], z1 = P[P.length - 1][0], n = Math.round(Math.abs(z1 - z0) / .36); for (let i = 1; i < n; i++) { const z = mix(z0, z1, i / n), k = i / n * (P.length - 1), q = Math.floor(k), y = mix(P[q][1], P[Math.min(q + 1, P.length - 1)][1], k - q); if (z > L + 1.2 * hang || y < .16) continue; g.set(M.METAL, .5); g.with({ p: [s * X, (y + .02) / 2, z] }, v => v.box(.018, y - .02, .018, { r: .004 })); } }
    },
    railShort(g, c) { // the suspension bridge has no parapet, so stairs and balconies get posts, a gold rail and fine bars
      const { L, w } = c, m = Math.max(1, Math.round(L / 1.1)), n = Math.max(2, Math.round(L / .16)); for (const s of [1, -1]) { const x = s * (w / 2 - .06); for (let i = 0; i <= m; i++) g.with({ p: [x, 0, mix(.09, L - .09, i / m)] }, q => { g.set(M.TRIM, .45); prism(q, .085, -.04, .74, { bevel: .014 }); g.set(M.METAL, .7); prism(q, .105, .74, .8, { bevel: .012 }); prism(q, .06, .8, .87, { bevel: .01 }); });
        g.set(M.METAL, .75); for (const [y, h] of [[.62, .06], [.5, .025], [.1, .035]]) g.with({ p: [x, y, L / 2] }, q => q.box(.06, h, L - .1, { r: .01, div: [0, 0, 4] })); g.set(M.METAL, .5); for (let i = 1; i < n; i++) g.with({ p: [x, .3, i / n * L] }, q => q.box(.018, .4, .018, { r: .004 })); }
    },
    landing(g, c) { const { L, w } = c; g.set(M.PATH, .5); g.with({ p: [0, -.03, L + 1.15] }, q => q.box(w * .72, .09, 1.6, { r: .015, div: [1, 0, 2], loc: [0, 0, 9] })); g.set(M.METAL, .7); for (const s of [1, -1]) K.slab(g, .3, .12, .34, [s * (w / 2 + .02), .02, L + 1.75], { r: .02 }); },
    // ---- island: black terrace with a gold rim, black and gold slabs
    island(g, c) {
      const { k, land } = c, y1 = land.water - .7; K.turf(g, land, { mat: M.A, y: () => 0, lip: false, step: .4 }); K.skirt(g, land, y1); for (const loop of land.rim(0, .22)) { rimBand(g, loop); g.set(M.ROCK, .5); k.cliff(g, c, loop, y1); }
    },
    terrace(g, c, y1) { const { land, k } = c; K.turf(g, land, { mat: M.A, y: () => 0, lip: false, step: .3 }); K.skirt(g, land, y1); for (const loop of land.rim(0, .22)) { rimBand(g, loop, .7); g.set(M.ROCK, .5); K.columns(g, loop, { y1, y0: -.3, w: [.5, 1.1], flare: .16, bevel: .02, round: .3, drop: .03, out: .05, jz: .08, jit: 0, seed: 7 }); } },
    cliff(g, c, loop, y1) {
      const { land } = c; K.columns(g, loop, { y1, w: [.75, 1.6], y0: -.36, flare: .40, bevel: .022, round: .35, drop: .06, split: .35, jit: 0, jz: .22, out: .02, depth: 1.2, fit: 1.02, seed: 13 });
      const R = rng(5), held = K.quayRuns(c, loop, { end: .1 }).flat(); for (let s = 0; s < loop.len; s += R.range(.6, 1.7)) { // leaning gold and black blades
        const p = loop[Math.floor(s / loop.len * loop.length) % loop.length]; if (held.some(q => Math.hypot(q.x - p.x, q.z - p.z) < .4)) continue; const h = R.range(.9, 1.9), w = R.range(.22, .42), gl = R() < .30; g.set(M.ROCK, gl ? R.range(.76, 1) : R.range(0, .5)); g.with(K.shoreFrame(p, .32, -.42 - R() * .25), q => q.with({ r: [-.34 + R.range(-.08, .05), R.range(-.3, .3), R.range(-.12, .12)] }, z => z.gem([[0, 0, 1, .1], [0, 0, -1, .5], [1, -.12, .15, w], [-1, -.12, .15, w], [R.range(-.3, .3), 1, .35, .0], [0, -1, 0, h + 1.2]], { bevel: .02, round: .3, size: 8, loc: [s, 0, 0] })));
      }
      K.boulders(g, loop, { y: land.water + .1, density: .52, s: [.5, .85], out: .8, make: (z, s, i, r) => { g.tint = r() < .50 ? r.range(.76, 1) : r.range(0, .5); z.stone(s * 1.1, s * .85, s, { planes: 9, seed: i * 3 + 5, bevel: .022, round: .25, jit: 0 }); } });
      const runs = K.quayRuns(c, loop, { end: .4 }); for (const r of runs) brickQuay(g, r);
    },
    rimTufts: null,
    dress(g, c) {
      const { land, plan } = c, R = c.rng, Y = (x, z) => land.lift(x, z) + .012, ok = (x, z, m = .66) => land.d(x, z) < -m && land.foot(x, z) > .1, B = (P, w, t = .5) => { let run = []; const flush = () => { if (run.length > 1) { g.set(M.B, t); ribbon(g, run, w, Y); } run = []; }; for (const p of P) ok(...p) ? run.push(p) : flush(); flush(); };
      // clock-like inlay: rings, spokes, ladders and solid bars around every tower
      for (const t of plan.s.towers) {
        const r0 = plan.tr(t) / 1.35, q = 2.2 * r0, P = (a, r) => [t.x + Math.sin(a) * r, t.z + Math.cos(a) * r], arc = (a, b, r) => K.sample(k => P(mix(a, b, k), r), Math.max(6, Math.round(Math.abs(b - a) * r / .2))), ray = (a, r1, r2) => K.sample(k => P(a, mix(r1, r2, k)), Math.max(3, Math.round((r2 - r1) / .12))), line = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return K.sample(k => [mix(a[0], b[0], k), mix(a[1], b[1], k)], Math.max(2, Math.round(l / .12))); };
        B(arc(0, TAU, q + .46), .028); B(arc(0, TAU, q + 1.02), .022); const n = 16, W = TAU / n; for (let i = 0; i < n; i++) { const a = i * W + .12, e = K.hash(i, 5); B(ray(a, q - .3, q + (e < .72 ? 3 : .46)), .026);
          if (e < .3) for (let j = 1; j < 6; j++) B(ray(a + j * .052, q + .48, q + 1.0), .020, .8); else if (e < .5) for (let j = 1; j < 5; j++) B(arc(a, a + W * .7, q + 1.02 + j * .13), .014); else if (e < .62) { B(ray(a + W * .3, q + .48, q + 1.0), .055, .9); B(ray(a + W * .55, q + .48, q + 1.0), .03, .9); } else if (e < .8) B(line(P(a, q + .46), P(a + W, q + 1.75)), .024);
          if (e > .7) for (let j = 1; j < 4; j++) B(ray(a + j * .06, q - .2, q + .44), .013); }
      }
      // walk in front of the walls: a gold border strip and joints
      for (const f of plan.W.values()) for (const s of [1, -1]) { const at = (u, o) => { const p = f.at(u, 0, s * (f.t / 2 + o)); return [p[0], p[2]]; }, line = o => K.sample(k => at(mix(f.r0 + .2, f.L - f.r1 - .2, k), o), Math.round(f.L / .2)), okP = p => !c.onPath(p[0], p[1], .05) && ok(p[0], p[1], .4); for (const [o, w, tn] of [[.72, .11, .8], [1.16, .024, .5]]) { let run = []; for (const p of [...line(o), null]) if (p && okP(p)) run.push(p); else { if (run.length > 1) { g.set(M.B, tn); ribbon(g, run, w, Y); } run = []; } } for (let u = f.r0 + .5; u < f.L - f.r1 - .3; u += .62) { const P = [at(u, .84), at(u, 1.16), at(u, 1.9)].filter(okP); if (P.length > 1) { g.set(M.B, .4); ribbon(g, P, .022, Y); } } }
      // landing rock: a maze of inlay either side of the path, cut stones between
      for (const s of land.islets) {
        const at = (a, b) => [s.x + s.dx * a + s.dz * b, s.z + s.dz * a - s.dx * b], seg = (a0, b0, a1, b1, w = .02, t = .5) => { const l = Math.hypot(a1 - a0, b1 - b0); B(K.sample(k => at(mix(a0, a1, k), mix(b0, b1, k)), Math.max(2, Math.round(l / .1))), w, t); }, W = 1.06;
        for (const e of [-1, 1]) { seg(-3, e * W, 1.4, e * W, .03, .8); for (let i = 0; i < 7; i++) { const a = -1.7 + i * .55, h = K.hash(i, e + 3); seg(a, e * W, a + (h < .4 ? .5 : 0), e * 3, h > .8 ? .05 : .018); if (h > .45) seg(a, e * (W + .28), a + .55, e * (W + .28)); if (h > .25) seg(a, e * (W + .62), a + .55, e * (W + .62), .018); if (h < .35) for (let j = 1; j < 5; j++) seg(a + j * .1, e * W, a + j * .1, e * (W + .28), .016, .8); if (h > .6) seg(a, e * (W + .28), a + .55, e * (W + .62)); } }
        for (let i = 0; i < 6; i++) { const a = .25 + i * .2, h = K.hash(i, 9); seg(a, -W, a, h < .5 ? W : .1, .02, .8); if (h > .4) for (let j = 0; j < 4; j++) seg(a, -.7 + j * .45, a + .2, -.7 + j * .45 + (h > .7 ? .2 : 0), .02, .8); } for (const a of [1.42, 1.62, 1.98]) seg(a, -3, a, 3, a > 1.5 && a < 1.8 ? .045 : .02); for (let i = -4; i < 5; i++) seg(1.62, i * .4, 1.98, i * .4 + (i % 2) * .2, .016); for (const e of [-1, 1]) { seg(1.98, 0, 3, e * 1.4); seg(1.98, e * .6, 3, e * .2); }
        for (let i = 0; i < 20; i++) { const a = R.range(-1.5, 2), e = i % 2 ? 1 : -1, q = at(a, e * R.range(1.2, 1.95)); if (!ok(q[0], q[1], .6)) continue; g.set(M.ROCK, R() < .6 ? R.range(.76, 1) : .2); const z = R.range(.06, .19); g.with({ p: [q[0], land.lift(...q) + z * .35, q[1]], r: [0, R() * 6, 0] }, v => v.gem([[1, .5, 0, z], [-1, .5, 0, z], [0, .5, 1, z * .8], [0, .5, -1, z * .8], [0, 1, 0, z * .7], [0, -1, 0, z * .6]], { bevel: .012, round: .3, size: 3, loc: [i, 0, 0] })); }
      }
      // landing rock: loose geometric inlay
      K.scatter(land, .85, 5, (x, z, d, f, r, isl) => { if (!isl || d > -.75 || c.onPath(x, z, .1)) return; if (r() < .15) { g.set(M.ROCK, r()); g.with({ p: [x + .1, land.lift(x, z) + .06, z], r: [0, r() * 6, 0] }, q => q.stone(r.range(.14, .24), .16, .2, { planes: 8, seed: r() * 90, bevel: .012, round: .2 })); } });
      // clipped rosettes: dark leaves edged in gold
      const cab = (x, z, s, r) => { if (land.d(x, z) > -.3 || c.onPath(x, z, s * .6)) return; const y = land.lift(x, z), n = Math.round(30 * (s / .4)); g.set(M.LEAF, .1, .5); g.with({ p: [x, y + s * .55, z] }, q => q.ball(s * .62, { seg: 9, s: [1, .95, 1] })); for (let i = 0; i < n; i++) { const v = 1 - 1.5 * (i + .5) / n, a = i * 2.39996, k = Math.sqrt(Math.max(0, 1 - v * v)); g.set(M.LEAF, r(), clamp(.3 - v * .3), 0); g.with({ p: [x + Math.sin(a) * k * s * .62, y + s * .55 + v * s * .62, z + Math.cos(a) * k * s * .62], r: [.55 - Math.asin(clamp(v, -1, 1)) * .75, a, 0] }, q => q.leaf(s * .5, s * .46, { bend: .7, cup: .28, nv: 3, nu: 4, id: 5, shape: v2 => Math.sin(PI * clamp(v2 * .80 + .16)) ** .55 })); } };
      for (const t of plan.s.towers) { const r = plan.tr(t) / 1.35, n = 9; for (let i = 0; i < n; i++) { const a = -2.75 + i * .24 + R.range(-.08, .08) + (i > 5 ? 3.2 : 0); if (R() < .5) continue; const q = 2.42 * r + R.range(.15, .4); cab(t.x + Math.sin(a) * q, t.z + Math.cos(a) * q, R.range(.26, .46), R); } }
      for (const f of plan.W.values()) for (const s of [1, -1]) { const m = Math.round(f.L / .62); for (let i = 0; i < m; i++) { const u = mix(f.r0 + .3, f.L - f.r1 - .3, (i + .5) / m), p = f.at(u, 0, s * (f.t / 2 + .3)); if (land.d(p[0], p[2]) > -.3 || c.onPath(p[0], p[2], .3)) continue; if (s > 0) { g.set(M.LEAF, .0, .2); g.with({ p: [p[0], land.lift(p[0], p[2]) + .13, p[2]] }, q => q.ball(.19, { seg: 10, s: [1.1, .9, 1] })); } if (R() < (s > 0 ? .2 : .3)) { const q = f.at(u, 0, s * (f.t / 2 + (s > 0 ? 1.25 : .8))); cab(q[0], q[2], s > 0 ? .34 : R.range(.5, .75), R); } } }
      K.scatter(land, 1.2, 8, (x, z, d, f, r, isl) => { if (isl && r() < .75 && d < -.5) cab(x, z, r.range(.2, .32), r); });
    },
    // ---- buildings: stepped black blocks
    quoins: false, plinth: false,
    hallTrim(g, c) {
      const { W, D, H, rise, lean } = c; for (let i = 0; i < 4; i++) { if (lean && i === 2) continue; const L = i % 2 ? D : W, cut = c.ops.filter(q => Math.floor(q.s) === i).map(q => { const z = c.plan.size(q); return [(q.s - i - .5) * L, z.w / 2 + .1, q.kind === 'door' ? -1 : q.v - .12, (q.kind === 'door' ? 0 : q.v) + z.h + .14]; }), n = Math.max(2, Math.round(L / .6)); g.with(sideFrame(c, i), q => { ribs(q, spread(n + 1, L / 2 - .12), .09, .16, H - .3, .015, cut, { d: .07 }); q.set(M.METAL, .5); for (const [y, h, d] of [[H - .22, .05, .07], [H - .1, .1, .1]]) q.with({ p: [0, y, .02] }, z => z.box(L + d, h, d, { r: .012 })); let run = [[-L / 2 - .08, L / 2 + .08]]; for (const [x, w, a] of cut) if (a < 0) run = run.flatMap(([p, r]) => [[p, x - w], [x + w, r]].filter(e => e[1] - e[0] > .05)); for (const [a, b] of run) { q.set(M.TRIM, .4); q.with({ p: [(a + b) / 2, .04, .05] }, z => z.box(b - a, .24, .14, { r: .015 })); } }); }
    },
    door(g, c) { const z = c.m.gate; g.set(M.METAL, .8); burst(g, z, z.w + .7, z.h + .42, 22, .07); g.set(M.METAL, .3); const hy = K.headY(z.shape, z.w * .98, z.h); g.with({ p: [0, 0, -.2] }, q => K.planks(q, { w: z.w * .98, h: z.h, n: 6, top: x => Math.max(.2, hy(x)), d: .08, seed: c.seed })); g.set(M.PATH, .6); K.slab(g, z.w + .5, .12, .5, [0, .03, .28], { r: .015 }); },
    /** Ziggurat instead of a gable: tiers that follow the ridge. */
    gable(g, c, o) { const n = o.small ? 2 : 4, L = o.L; for (let i = 0; i < n; i++) { const y0 = o.y + o.rise * i / n - (i ? 0 : .06), y1 = o.y + o.rise * (i + 1) / n + .05, d = o.D / 2 * (1 - i / n) + .06, l = L / 2 + .06 - (o.small ? 0 : i * Math.min(.34, L * .06) * (c.kind === 'chapel' ? .35 : 1)); g.set(i === n - 1 ? M.TRIM : M.WALL, .4); prism(g, [l, d], y0, y1, { bevel: .015, x: 0, loc: [i * 3, y0, 0] }); lip(g, [l + .035, d + .035], y1 - .05, .06, { tint: .8 }); if (o.small) continue; for (const f of [0, 1]) for (const s of [1, -1]) { const ll = f ? d : l; g.with({ r: [0, f * PI / 2 + (s < 0 ? PI : 0), 0] }, q => ribs(q, spread(Math.max(2, Math.round(ll * 2 / .34)), ll - .12), .07, y0 + .06, y1 - .06, (f ? l : d) + .01, [], { d: .05 })); } } if (!o.small && c.kind !== 'chapel') { g.set(M.METAL, .8); for (const s of [-1, 0, 1]) g.with({ p: [s * L * .28, o.y + o.rise + .05, 0] }, q => crownlet(q, .12)); } },
    ridge: null, chimney: null, dormer: null,
    leanRoof(g, c) { const { W, D, H, rise } = c, n = 3; for (let i = 0; i < n; i++) { const y0 = H + rise * i / n - .06, y1 = H + rise * (i + 1) / n + .04, d = D * (1 - i / n); g.set(M.WALL, .4); prism(g, [W / 2 + .05, d / 2 + .03], y0, y1, { z: -D / 2 + d / 2, bevel: .015 }); lip(g, [W / 2 + .08, d / 2 + .05], y1 - .05, .055, { z: -D / 2 + d / 2, tint: .8 }); g.with({ p: [0, 0, -D / 2 + d + .03] }, q => ribs(q, spread(Math.round(W / .34), W / 2 - .1), .07, y0 + .06, y1 - .06, .005, [], { d: .05 })); } },
    turret(g, c, x, z, y, r = .56) { const s = r * .8; g.with({ p: [x, 0, z] }, q => { q.set(M.WALL, .4); prism(q, s, y - 1.3, y + 1.0, { bevel: .015 }); for (let f = 0; f < 4; f++) q.with({ r: [0, f * PI / 2, 0] }, v => ribs(v, spread(3, s * .55), .07, y - 1.25, y + .9, s + .01, [], { d: .05 })); lip(q, s + .05, y + .96, .08, { tint: .85 }); crown(q, s, y + 1.02, 1.7 * (r / .56), { small: true }); }); },
    keepTop(g, c) { const { W, D, H } = c; for (let i = 0; i < 4; i++) { const L = i % 2 ? D : W, t = i % 2 ? W : D; g.with({ r: [0, i * PI / 2, 0] }, q => c.k.battlement(q, { ...c, h: H + .3, t: t + .1, L }, -L / 2 - .02, L / 2 + .02, 1)); } g.set(M.A, .5); g.with({ p: [0, H - .02, 0] }, q => q.box(W - .3, .12, D - .3, { r: .02 })); for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) c.k.turret(g, c, x * (W / 2 - .1), z * (D / 2 - .1), H, Math.min(.6, W * .15)); prismTier(g, Math.min(W, D) * .26, H + .04); },
    fleche(g, c) { const { W, H, rise } = c, x = c.skipL ? W * .12 : -W * .22, y = H + rise; g.with({ p: [x, 0, 0] }, q => { q.set(M.WALL, .4); prism(q, .52, y - .6, y + .9, { bevel: .015 }); for (let f = 0; f < 4; f++) q.with({ r: [0, f * PI / 2, 0] }, v => ribs(v, spread(3, .3), .08, y - .3, y + .8, .53, [], { d: .05 })); lip(q, .57, y + .86, .08, { tint: .85 }); crown(q, .52, y + .92, 3.2, { small: true }); }); },
    pinnacle(g, c, p, s) { g.with({ p }, q => { q.set(M.WALL, .4); prism(q, s * .5, -.02, s * 1.0, { bevel: .012 }); lip(q, s * .55, s * .96, .06, { tint: .8 }); crown(q, s * .5, s * 1.0, s * 3, { small: true }); }); },
    water(g, c) { K.sea(g, c.land.water); },
  },
  glsl: {
    lib: LIB + `
/// beaten gold: 0 deep shadow .. 1 full light
vec3 goldR(float t){vec3 c=mix(${C('#24150a')},${C('#5d4120')},smoothstep(0.,.2,t));c=mix(c,${C('#8f6a38')},smoothstep(.16,.40,t));c=mix(c,${C('#c1965a')},smoothstep(.36,.62,t));c=mix(c,${C('#e6bd80')},smoothstep(.58,.79,t));c=mix(c,${C('#f5dba8')},smoothstep(.76,.93,t));return mix(c,${C('#fff0cb')},smoothstep(.92,1.15,t));}
/// height of crumpled leaf: soft swells, creases, fine wrinkles
float foilH(vec2 q){float a=nz(q*vec2(.8333,1.1)),b=nz2(q*vec2(1.8333,1.6)+a*1.5);float r=abs(nz2(q*vec2(.8333,.7)+b*.35)*2.-1.),r2=abs(nz(q*vec2(2.1667,2.6)+a*2.)*2.-1.);return a*.55+b*.45-.42*smoothstep(.22,.0,r)-.20*smoothstep(.25,.0,r2)+.16*nz(q*vec2(5.8333,6.3))+.09*nz2(q*vec2(11.6667,13.));}
/// embossed light on the leaf, lit from the upper left, plus metal grain
float foil(vec2 q){float h=foilH(q);float e=(h-foilH(q+vec2(-.05,.055)))*.36+(nz(q*vec2(.3333,.5)+3.)-.5)*.26+(h-.42)*.14;return clamp(e,-.18,.24)+(grain(q*19.)-.5)*.42+(grain(q*9.)-.5)*.24+.10*smoothstep(.78,.9,grain(q*vec2(12.,15.)+.3));}
/// tapered paper strokes on a jittered brick grid: u in units, W cell length, rh row height; x coverage, y random, z shade
vec3 lens(vec2 u,float W,float rh,float sd,float dens,float fat){float r=floor(u.y/rh),x=u.x/W+hash11(r*3.17+sd);vec2 id=vec2(floor(x),r);vec3 h=hash32(id*vec2(1.,1.7)+sd*13.+vec2(3.,200.));float l=.20+.26*h.z*h.z+.04*h.x,o=(h.y-.5)*(1.-2.*l),fx=fract(x)-.5-o,s=(hash11(h.x*91.)-.5)*.7,e=1.-abs(fx/l+s*(1.-sq(fx/l)));float w=fx*W;
 float fy=(fract(u.y/rh)-.5)*rh+rh*.09*sin(w*3.1+h.z*40.);float th=e<=0.?-1.:rh*fat*(.22*smoothstep(0.,.25,e)+.78*pow(e,2.3)*(.6+.6*h.y))+rh*.04*sin(w*9.+h.y*20.)*e;return vec3(smoothstep(.011,-.005,abs(fy)-th)*step(h.x,dens),h.yz);}
`,
    sky: `
float gE,gP;vec2 gQ;
/// how far the painted horizon lies below the edge of the water
float hoff(vec3 rd,float v){return 1.11*max(sin(asin(clamp(-rd.y,-1.,1.))+(v-.5)*.0873),.05);}
vec3 leafS(vec2 q,float t,float sd){if(gE>8.)gE=foil(gQ);return goldR(t+gE*(.55+.5*t)+.035*sin(uTime*.4+q.x*.5+sd*2.)*smoothstep(.02,.16,gE));}
vec3 sheet(vec3 c,vec2 q,float sd){return c*(1.+gP*(.9+.3*sin(sd*4.)))+vec3(.02,.035,.035)*max(gP,0.);}
float hatchS(vec2 q){float y=q.y+.32*(q.x-8.)+.02*sq(q.x-8.);return smoothstep(.28,.08,abs(fract(y*7.)-.5))*smoothstep(.36,.62,grain(q*vec2(5.,11.)));}
${SK.decl}${SL.decl}
vec3 sheets(vec2 q,vec3 c){vec2 p;vec3 k;float d,e,a;
 ${SK.body}
 return c;}
vec3 sheetsLow(vec2 q,vec3 c){vec2 p;vec3 k;float d,e,a;
 ${SL.body}
 return c;}
void paperAt(inout vec2 q){q.x+=.22*sin(uTime*.07);gE=9.;gQ=q;
 gP=(nz(q*vec2(.8333,1.1))-.5)*.95+(nz2(q*vec2(2.1667,2.6))-.5)*.75+(nz(q*vec2(5.1667,6.))-.5)*.50+(grain(q*13.)-.5)*.62+(grain(q*6.)-.5)*.35+.55*smoothstep(.70,.80,nz2(q*vec2(1.3333,4.6))*.55+grain(q*vec2(3.,8.))*.45);
}
vec3 horiz(vec2 q,vec3 c){return mix(c,leafS(q*vec2(1.,.5),.60,1.),smoothstep(.042,.028,abs(q.y-.015)));}
vec3 skyLow(vec2 q){paperAt(q);return horiz(q,sheetsLow(q,sheet(${C(T0)},q,0.)));}
vec3 skyP(vec2 q){paperAt(q);
 vec3 c=sheet(${C(T0)},q,0.);
 if(q.y<11.5)c=sheets(q,c);if(q.y>8.6){vec2 r=vec2(q.x+19.,q.y-9.6);vec3 u=sheet(${C('#141314')},q,2.);if(r.y>-.05)u=sheets(r,u);c=mix(c,u,smoothstep(11.3,11.45,q.y+(nz(vec2(q.x*.6667,3.))-.5)*1.2));}
 return horiz(q,c);}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5){float y=rd.y;vec3 c=mix(${C('#2c5a5e')},${C('#191a1a')},smoothstep(.1,.8,y));return mix(c,${C('#d9b070')},.75*smoothstep(.35,.6,nz(vec2(atan(rd.x,rd.z)*2.6,y*5.)))*smoothstep(.9,.3,y));}
 return skyP(skyQ(uv)+vec2(0.,hoff(rd,uv.y)));}`,
    surface: `
void surface(P p,inout S s){vec3 w=p.w;vec2 t=tri2(w,p.gn);
 if(p.m==M_WATER)return;
 float n=nz3(w*.9,p.gn),m=nz3(w*3.7+7.,p.gn),g=gr3(w*21.,p.gn),g2=gr3(w*7.,p.gn);s.hs=1.;
 bool au=p.m==M_TRIM||p.m==M_METAL||p.m==M_B||p.m==M_C||p.m==M_PATH||p.m==M_ROOF||(p.m==M_ROCK&&p.tint>.72);
 if(au){s.metal=1.;float big=p.m==M_ROCK||p.m==M_PATH||p.m==M_TRIM?1.:.45;s.alb=vec3(.5+(p.tint-.5)*(p.m==M_ROCK?.10:.16)+(m-.5)*.34*big+(n-.5)*.22*big+(g-.5)*.72+(g2-.5)*.26+.35*smoothstep(.72,.9,g));if(p.m==M_ROCK)s.alb+=foil(t*2.0+floor(p.tint*40.)*1.7)*.95-(g-.5)*.35+.30*smoothstep(.66,.84,gr3(w*vec3(13.,15.,13.)+3.,p.gn))*smoothstep(.35,.65,m);s.h=m*.02;}
 else if(p.m==M_GLOW){s.alb=vec3(1.);}
 else if(p.m==M_LEAF){float e=p.l.z>4.5?smoothstep(.34,.46,abs(p.l.x))+smoothstep(.80,.94,p.l.y):0.;s.metal=sat(e)*.95;s.alb=s.metal>.4?vec3(.5+(g-.5)*.6):mix(${C('#0d100a')},${C('#33371d')},sat(p.tint*.6+m*.7-.2))*(.7+.6*g);}
 else{float st=nz3(w*vec3(5.,.7,5.),p.gn);vec3 k=mix(${C('#080606')},${C('#241f1c')},sat(n*.8+m*.7-.30));k*=.45+.62*g+.45*g2+.35*(st-.5);k=mix(k,${C('#4a433d')},smoothstep(.60,.84,m*.50+g2*.3+g*.2)*.6);if(p.m==M_A){k=mix(k,k*vec3(.95,1.02,1.08),.6);if(p.aux>.5)k=p.aux>1.5?${C('#8d8478')}*(.6+.6*g):${C('#5a5249')}*(.6+.7*g);}if(p.m==M_ROCK)k*=1.1;s.alb=k*(.85+.3*p.tint);}
}`,
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz()-hoff(-p.V,gl_FragCoord.y/uRes.y),t=uTime,qy=q.y*.58;if(hz<0.)return skyLow(vec2(skyQ(gl_FragCoord.xy/uRes).x,-hz));
  float lf=smoothstep(3.,-12.,q.x),far=smoothstep(9.,1.,hz),rt=smoothstep(-2.,9.,q.x);
  // washed paper: soft blots, dry horizontal bristles, grain
  float n1=nz(vec2(q.x*.22,qy*.55)+t*.02),n2=nz2(vec2(q.x*.7,qy*1.9)-t*.03),br=nz(vec2(q.x*.8+t*.05,qy*9.))*.6+nz2(vec2(q.x*1.7,qy*17.))*.4,g=grain(vec2(q.x*7.,qy*13.)),g2=grain(vec2(q.x*2.1,qy*3.));
  vec3 c=mix(mix(${C('#164049')},${C('#0e323a')},rt),${C('#38646a')},lf*far*.85+.25*far*(1.-rt));
  c*=.36+.62*n1+.58*n2+.42*(br-.5)+.42*(g-.5)+.40*g2;c=mix(c,c*1.8+vec3(.0,.016,.016),smoothstep(.55,.70,br*.7+n2*.3)*.6);
  // cut-paper swells: dark, then teal
  vec2 u=vec2(q.x+t*.05,qy),wv=vec2(0.,.10*sin(q.x*.8+t*.2)+.18*(n1-.5));float near=smoothstep(1.,6.5,hz);vec3 k;
  k=lens(u+wv,5.2,.50,1.,.75,.48);c=mix(c,${C('#0a242b')}*(.75+.5*g2+.3*g),k.x*(.25+.6*near)*(.6+.4*k.z));
  k=lens(u*vec2(1.,1.)+wv*1.4+vec2(1.7,.13),4.4,.46,5.,.55,.44);c=mix(c,mix(${C('#24706f')},${C('#3b8b8a')},k.y)*(.55+.5*g2+.45*g),k.x*(.30+.50*near)*(.55+.45*k.z)*(1.-.45*rt));
  k=lens(u*vec2(1.,1.)-wv+vec2(4.2,.31),2.7,.21,9.,.50,.40);c=mix(c,k.y>.45?${C('#071c22')}:${C('#2b7274')}*(.7+.5*g),k.x*(.25+.45*near)*(k.y>.45?1.:.8-.4*rt));
  c*=mix(1.,.52,(1.-p.sh)*.95);
  // reflected gold, broken into bars
  vec2 off=vec2((nz(vec2(q.x*.5,qy*3.)+t*.10)-.5)*.012,(nz2(vec2(q.x*.8,qy*3.)-t*.08)-.5)*.012);vec3 m=mirror(off);float isC=smoothstep(.10,.32,max(m.r-m.b*.9,0.));
  float bars=smoothstep(.46,.60,nz(vec2(q.x*.7,qy*8.)+vec2(0.,t*.12))*.7+nz2(vec2(q.x*2.,qy*17.))*.3)*(.5+.8*g);c=mix(c,goldR(.22+.75*luma(m)+(g-.5)*.4),isC*bars*.80*smoothstep(11.,2.5,sh.x));c*=1.-.30*smoothstep(-13.,-9.,q.x-hz*.3)*smoothstep(-1.,-6.,q.x)*smoothstep(7.,11.,hz);
  // gold path under the clouds: a column of long-tailed flakes, dimmer and thinner to the sides
  float lx=laneX(48.),cx=(lx+8.0)/2.3,pc=exp(-cx*cx)*smoothstep(-.02,.10,hz)*smoothstep(8.2,4.6,hz);vec2 v=vec2(lx+.10*sin(t*.5+hz*3.),hz);
  k=lens(v,2.5,.29,21.,smoothstep(.06,.7,pc)*.95,.30);c=mix(c,goldR(.26+.54*pc+(g-.5)*.42+.10*k.y),k.x*sat(.25+pc));
  k=lens(v+vec2(1.1,.16),2.1,.205,33.,smoothstep(.02,.8,pc)*.72,.24);c=mix(c,goldR(.22+.48*pc+(g-.5)*.45),k.x*sat(.2+pc*.9));
  k=lens(v+vec2(.4,.05),1.3,.36,41.,.10*step(cx,3.),.20);c=mix(c,goldR(.40+(g-.5)*.4),k.x*.55);
  // white flakes
  k=lens(vec2(q.x*1.+.05*sin(t*.4),hz+.21),1.7,.42,57.,.13,.12);c=mix(c,k.y>.86?goldR(.8):${C('#cfdedf')},k.x*step(.2,hz)*(.7+.3*sin(t*.9+k.z*30.)));
  // foam: chalky collar, then smooth curling lines with tapered ends
  float w1=nz(w*.75+t*.03),w2=nz2(w*2.4-t*.04),w3=nz(w*5.);vec3 fc=${C('#9fb0b2')}*(.62+.45*g2+.30*g)*mix(.55,1.,p.sh);
  float cr=.27+(w1-.5)*.8+(w2-.5)*.45,col=smoothstep(cr,cr-.05,sh.x)*smoothstep(.36,.50,w2*.5+w3*.5);
  c=mix(c,fc,col*.80);
  // loose curls: short bent strokes, thick near the rocks and gone a few steps out
  {float b1=.34*sin(q.x*1.9+q.y*1.1+w1*5.)+.16*sin(q.x*4.3-q.y*2.2),b2=.30*sin(q.y*2.1+w1*6.)+.14*sin(q.y*4.7+q.x*1.7);float ne=smoothstep(3.4,.5,sh.y);
  k=lens(vec2(q.x*.94+qy*.5,qy*.94-q.x*.10)+vec2(t*.03,b1),1.75,.50,71.,.44*ne,.125);c=mix(c,fc*1.15,k.x*.85);
  k=lens(vec2(qy*1.3+q.x*.2,q.x*.8-qy*.2)+vec2(-t*.03,b2),1.35,.62,83.,.32*ne,.085);c=mix(c,fc*1.1,k.x*.8);}
  return c;}
 vec3 N=s.n,V=p.V,H=normalize(uSun+V);float nl=dot(N,uSun),d=max(nl,0.)*p.sh,up=N.y*.5+.5,fr=pow(1.-sat(dot(N,V)),4.);
 // glow of the lit strips, climbing the lower part of the masonry
 float low=0.;if((p.m==M_WALL||p.m==M_METAL||p.m==M_TRIM)&&abs(N.y)<.9&&p.w.y>-.15){float y=max(p.w.y-.1,0.);low=exp(-y*(p.m==M_WALL?1.9:1.05))*(p.m==M_WALL?smoothstep(.50,.72,nz(vec2(p.w.x*1.4+p.w.z,2.))+.08)*step(.2,N.z):.75+.4*nz(vec2(p.w.x*.9+p.w.z,2.)));}
 if(p.m==M_GLOW){float f=.72+.28*nz(p.w.xy*2.+uTime*.12);return mix(${C('#8f5a1c')},${C('#f3c67c')},sat(f*(.35+.7*p.tint)+(gr3(p.w*14.,p.gn)-.5)*.5));}
 float gl=sat(s.metal),g=s.alb.r-.5;
 if(gl>.4){float sp=pow(sat(dot(N,H)),14.)*p.sh,r=reflect(-V,N).y;float t=.03+.80*d+.40*sp+.12*up+.12*smoothstep(-.1,.6,r)+.06*N.z+low*.42+.16*smoothstep(5.2,2.2,p.w.y)*smoothstep(.6,2.,p.w.y)*(1.-abs(N.y));if(p.m==M_TRIM||p.m==M_METAL)t+=.13*smoothstep(.1,-.5,p.w.y);if(p.m==M_TRIM)t-=.10*(1.-abs(N.y));if(p.m==M_C){t=t*.74+.12+.11*(1.-abs(N.y))+.20*(nz(p.w.xz*.35)-.5)*2.*max(N.y,0.);}if(p.m==M_TRIM&&p.aux>.5)t-=.20;if(p.m==M_METAL&&abs(p.aux-.5)<.3)t+=.14+.30*exp(-max(p.w.y-2.1,0.)*1.1)+.22*smoothstep(.62,.78,gr3(p.w*vec3(9.,3.,9.),N));if(p.m==M_ROCK){vec3 fn=p.gn;t+=.20*sin(dot(fn,vec3(5.1,2.3,3.7))+p.tint*40.)+.10*smoothstep(.0,.8,fn.y)+.03+.05*(1.-p.sh);t=mix(t,min(t,.80),.7);}if(p.m==M_PATH)t+=(.44*exp(-max(p.l.z,0.)*.50)+.07*(1.-p.sh))*step(.7,N.y);if(p.m==M_METAL&&abs(p.aux-1.)<.3)t+=.46*exp(-max(p.w.y-.2,0.)*.85);t+=.16*(nz3(p.w*1.7,N)-.5)*(.4+t);t+=g*(.34+.62*t);t-=.07*(1.-p.sh)*step(0.,nl);t=min(t,.90+g*.4);vec3 c=goldR(t+fr*.08);c*=mix(p.m==M_ROCK?vec3(1.06,.95,.70):vec3(1.05,.97,.82),vec3(1.16,.84,.46),smoothstep(.62,.12,t)*(p.m==M_PATH?.35:1.));if(p.m==M_PATH)c*=vec3(.96,.99,1.10);if(p.m==M_METAL&&p.aux>1.5)c=mix(c*.35,${C('#4a4036')},.5);return c;}
 vec3 c=s.alb*(.55+1.35*d+.55*up)+${C('#8c8a86')}*(.05*pow(sat(dot(N,H)),10.)*p.sh+.03*fr);c+=${C('#d08a34')}*low*(.10+s.alb.r*1.6);if(p.m==M_LEAF)c*=1.2;return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);vec2 px=uv*uRes/uS;int id=idAt(uv);vec3 ln=lines(uv,.45);float g=grain(px*.11);
 if(id==0||id==17){c=mix(c,${S('#8a7355')}*(.6+.7*g),ln.y*.34*smoothstep(.35,.1,luma(c)));}
 else if(id==1||id==4||id==19)c+=${S('#ffe2a6')}*ln.y*.26*(.5+g)*smoothstep(.10,.40,luma(c));
 else if(id==5){float bk=smoothstep(.42,.2,luma(c));c=mix(c,mix(${S('#fbe0a8')},${S('#b98d50')}*(.6+.8*g),bk),ln.y*mix(.35,.85,bk));}
 if(id<31&&id!=12)c=mix(c,c*.4,ln.x*.35);
 c*=.93+.14*g;return contrast(satu(c,1.02),1.04,.42);}`,
  },
});
/** Gold rim of a terrace: raised lip, black band with a fine gold line, black fascia with a gold foot. */
function rimBand(g, loop, k = 1) {
  const B = (P, mat, tint) => { g.set(mat, tint); g.band(loop, P.length - 1, (s, j) => P[j]); }; B([[-.62 * k, .012], [-.58 * k, .012]], M.B, .6); B([[-.40 * k, .0], [-.38 * k, .035], [-.16 * k, .035]], M.A, .7);
  B([[-.165 * k, .055], [-.12 * k, .06], [.03, .06], [.05, .045], [.055, -.05], [.03, -.06]], M.C, .9); g.set(M.METAL, .5); g.band(loop, 1, (s, j) => [[-.17 * k, -.01], [-.163 * k, .056]][j], { inward: true }); B([[.035, -.05], [.03, -.27]], M.WALL, .3); B([[.03, -.26], [.06, -.27], [.06, -.32], [.0, -.33]], M.METAL, .6); B([[.0, -.32], [-.02, -.55]], M.WALL, .2);
}
const crownlet = (g, s) => { lip(g, s, 0, .1, { tint: .7 }); lip(g, s * .65, .1, .1, { tint: .8 }); g.set(M.METAL, .9); g.lathe([[s * .3, .2], [.012, .62], [.003, .64]], { seg: 6 }); };
const prismTier = (g, s, y) => { for (let i = 0; i < 3; i++) { const w = s * (1 - i * .24), y0 = y + i * .36; g.set(M.WALL, .4); prism(g, w, y0, y0 + .38, { bevel: .015 }); for (let f = 0; f < 4; f++) g.with({ r: [0, f * PI / 2, 0] }, q => ribs(q, spread(4, w * .6), .07, y0 + .06, y0 + .28, w + .01, [], { d: .05 })); lip(g, w + .04, y0 + .33, .06, { tint: .8 }); } crown(g, s * .4, y + 1.1, 1.5, { small: true }); };
/** Square gold frame round a rectangular light. */
function frame(g, z, w, d) { g.set(M.METAL, .8); for (const e of [-1, 1]) K.slab(g, w, z.h + w * 2, d, [e * (z.w + w) / 2, z.h / 2, 0], { r: .006 }); K.slab(g, z.w + w * 2, w, d, [0, z.h + w / 2, 0], { r: .006 }); K.slab(g, z.w + w * 4, w * 1.3, d * 1.5, [0, -w * .6, d * .2], { r: .006 }); }
/** Retaining wall at the bridge head: gold bricks set in black mortar under loose gold cap blocks. */
function brickQuay(g, r) {
  const n = r.length, R = rng(31), P = s => { const k = clamp(s / r.len * (n - 1), 0, n - 1.001), i = Math.floor(k), t = k - i, a = r[i], b = r[Math.min(i + 1, n - 1)]; return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), nx: mix(a.nx, b.nx, t), nz: mix(a.nz, b.nz, t) }; }, y1 = -1.36, out = .30, rows = 5, bh = .24, b = g.count, m = n - 1;
  g.set(M.WALL, .15); for (let i = 0; i <= m; i++) { const p = P(i / m * r.len); for (const [o, y] of [[-.1, .02], [out, .02], [out, y1]]) g.v([p.x + p.nx * o, y, p.z + p.nz * o], o < 0 ? [0, 1, 0] : [p.nx, 0, p.nz], [i, y, 0]); } for (let i = 0; i < m; i++) for (const k of [0, 1]) { const a = b + i * 3 + k; g.quad(a, a + 1, a + 4, a + 3); }
  for (let j = 0; j < rows; j++) for (let s = j % 2 ? .02 : -.18; s < r.len - .1;) { const w = Math.min(R.range(.34, .62), r.len - s), a = Math.max(s, 0); if (s + w - a > .12) { g.set(M.C, R()); g.with(K.shoreFrame(P((a + s + w) / 2), out + .01, -.16 - j * (bh + .012)), q => q.box(s + w - a - .06, bh - .052, .07, { r: .01, loc: [s, j, 0] })); } s += w; }
  for (let s = 0; s < r.len - .2;) { const w = Math.min(R.range(.5, .9), r.len - s); g.set(M.C, R()); g.with(K.shoreFrame(P(s + w / 2), .12, .1), q => q.box(w - .13, .2, .44, { r: .015, loc: [s, 9, 0] })); s += w; }
}
