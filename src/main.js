import crownHarbour from './core/crown-harbour.json';
import * as THREE from 'three';
import { Engine } from './render/engine.js';
import { Stage } from './stage.js';
import { serve } from './parts-list.js';
import { starter, twoTowers, courtyard, abbey, harbour, clone, tidy, pick } from './core/castle.js';
import { fit, openingUnder } from './core/fit.js';
import { rowsNew, rowsOf, setDim, gripsOf, spotOf, nameOf, lifted, moveTo } from './core/dims.js';
import { BRACES, find, remove } from './core/castle.js';
import { PARTS } from './parts/index.js';
import { STYLES } from 'styles';
import css from './ui/style.css';
import GG from '@fontsource-variable/grenze-gotisch/files/grenze-gotisch-latin-wght-normal.woff2';
import A5 from '@fontsource/alegreya-sans/files/alegreya-sans-latin-500-normal.woff2';
import A7 from '@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal.woff2';

if (typeof document === 'undefined') serve(STYLES); else boot();

function boot() {
  const me = document.currentScript, $ = id => document.getElementById(id), q = new URLSearchParams(location.search), bare = q.has('bare'), canvas = $('c'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css.replace('%GG%', GG).replace('%A5%', A5).replace('%A7%', A7) })); if (bare) document.body.className = 'bare';
  let url = null; if (!bare && me?.textContent) try { url = URL.createObjectURL(new Blob([me.textContent], { type: 'text/javascript' })); } catch { /* build on this thread */ }
  let eng; try { eng = new Engine(canvas, { preserve: bare, maxPx: bare ? 6e6 : 2.4e6 }); } catch { $('wait').textContent = 'This castle needs WebGL 2, which this browser does not offer.'; return; }
  const stage = new Stage(eng, url); stage.still = still;

  // ---- camera -------------------------------------------------------------------------------------------------
  const HOME = { az: -45, el: 35.5, vh: 25.3, f: [-.8, 3.0, 1.5] }, FOV = 5, view = { ...HOME, f: [...HOME.f] }, goal = { ...HOME, f: [...HOME.f] };
  const aim = () => { const a = view.az * Math.PI / 180, e = view.el * Math.PI / 180, D = view.vh / 2 / Math.tan(FOV * Math.PI / 360); eng.focus = new THREE.Vector3(...view.f); const c = eng.cam; c.fov = FOV; c.near = Math.max(5, D - 90); c.far = D + 260; c.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(D).add(eng.focus); c.lookAt(eng.focus); c.updateProjectionMatrix(); c.updateMatrixWorld(); };
  const axes = () => { const a = goal.az * Math.PI / 180, e = goal.el * Math.PI / 180; return { r: [Math.cos(a), 0, -Math.sin(a)], u: [-Math.sin(a) * Math.sin(e), Math.cos(e), -Math.cos(a) * Math.sin(e)] }; };
  /** The gallery framing, or as far back as this castle and window need. */
  let framed = true; function home(plan, turn = false, w = innerWidth, h = innerHeight) {
    const was = [goal.az, goal.el], vh0 = goal.vh, f0 = [...goal.f]; framed = true; Object.assign(goal, HOME, stage.st?.view || {}); if (turn) [goal.az, goal.el] = was; goal.f = [...(stage.st?.view?.f || HOME.f)]; const { r, u } = axes(), se = Math.sin(goal.el * Math.PI / 180); let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    const disc = (x, z, q, top) => { const s = x * r[0] + z * r[2], t = x * u[0] + z * u[2]; a = Math.min(a, s - q); b = Math.max(b, s + q); c = Math.min(c, t - q * se - 2.6 * u[1]); d = Math.max(d, t + q * se, t + top * u[1]); };
    for (const t of plan.s.towers) disc(t.x, t.z, plan.tr(t) + 2.3, (t.y || 0) + plan.th(t) + plan.m.roofH * plan.tk(t) + 1.25); for (const h of plan.H.values()) disc(h.x, h.z, Math.hypot(h.W, h.D) / 2 + 1.7, h.y + h.H + h.rise + (h.crown || 0) + 1.2); for (const b of plan.X.values()) disc(b.p1[0], b.p1[2], .8, 0); for (const s of plan.land.islets) disc(s.x, s.z, 2.6, 0); for (const e of plan.E.values()) if (e.tip) disc(e.tip[0], e.tip[1], 1.2, 0); for (const g of plan.G.values()) if (g.kind !== 'path' && g.kind !== 'cove') disc(g.x, g.z, Math.max(g.a, g.b) * .85, g.e);
    if (turn) { const q = vh0 / h, s = f0[0] * r[0] + f0[2] * r[2], t = f0[0] * u[0] + f0[1] * u[1] + f0[2] * u[2], n = w <= 820; if (a > s - (w / 2 - (n ? 0 : 30)) * q && b < s + (w / 2 - (n ? 0 : 140)) * q && d < t + (h / 2 - (n ? 66 : 6)) * q && c > t - (h / 2 - (n ? 160 : 70)) * q) { goal.vh = vh0; goal.f = f0; return; } } // still in view: leave the camera alone
    const wide = w > 820, W = wide ? w - 150 : w, top = wide ? 14 : 74, bot = wide ? 84 : 170, H = h - top - bot; if (W < H * .95 || b - a > 25 || d - c > 23.6 || a < -14 || b > 14) { const cs = (a + b) / 2, ct = (c + d) / 2; goal.vh = Math.max(d - c + 2.4, (b - a + 1.2) * H / W); goal.f = [r[0] * cs + u[0] * ct, u[1] * ct, r[2] * cs + u[2] * ct]; } else goal.vh *= Math.max(1, .92 * H / W);
    const k = goal.vh / H, dx = wide ? 66 * k : 0, dy = (top - bot) / 2 * k; goal.vh *= h / H; for (let i = 0; i < 3; i++) goal.f[i] += r[i] * dx + u[i] * dy;
  }
  const project = p => { const v = new THREE.Vector3(...p).project(eng.cam); return [(v.x * .5 + .5) * innerWidth, (.5 - v.y * .5) * innerHeight]; };
  const ray = new THREE.Raycaster(), hitAt = (x, y) => { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), eng.cam); return pick(stage.cur, ray.ray.origin, ray.ray.direction); };

  // ---- headless hooks used by tools/shot.mjs ---------------------------------------------------------------------
  if (bare) {
    window.shot = (id, o = {}) => { const st = STYLES.find(s => s.id === id || s.n === +id); stage.setStyle(st); Object.assign(view, HOME, st.view || {}, o.view || {}); eng.resize(innerWidth, innerHeight, o.dpr || 1); aim(); stage.set(o.state ? tidy(o.state) : ({ court: courtyard, two: twoTowers, abbey, harbour }[o.scene] || starter)()); eng.time = o.t ?? 3; eng.still = !o.live; eng.lay = o.lay; for (let i = 0; i < 3; i++) eng.render(.016); return { tris: eng.r.info.render.triangles, calls: eng.r.info.render.calls }; };
    window.app = { eng, stage, STYLES, view, aim, fit, pick, THREE }; $('wait').remove(); window.ready = true; return;
  }

  // ---- state --------------------------------------------------------------------------------------------------
  const crown = () => tidy(clone(crownHarbour)); const KEY = 'castle-editor-1', SCENES = [['Two towers', 'Empty ground between them', twoTowers], ['Gatehouse', 'Wall, gate, windows and bridge', starter], ['Courtyard', 'Five towers around a green', courtyard], ['Abbey', 'Chapel and flying buttresses on a rise', abbey], ['Harbour', 'Windmill hill, manor, stairs and a dock', harbour], ['Crown Harbour', 'Eleven towers, a hilltop keep and two docks', crown]];
  const TOOLS = [
    { id: 'select', label: 'Select', hint: `${matchMedia('(pointer:coarse)').matches ? 'Tap' : 'Click'} a part to size it, drag it to move it`, icon: '<path class="f" d="M9 5l16 14-7 1 4 8-4 2-4-8-5 5z"/><path d="M9 5l16 14-7 1 4 8-4 2-4-8-5 5z"/>' }, ...PARTS,
    { id: 'erase', label: 'Remove', hint: 'Point at any part, or at an opening to fill it', verb: 'remove', icon: '<path class="f" d="M5 9c7-6 15-6 22 0-7-2-15-2-22 0z"/><path d="M5 9.500c7-6 15-6 22 0-7-2.500-15-2.500-22 0zM14.500 7.500l-1 22h5l-1-22"/>' },
  ].map((t, i) => ({ ...t, key: i < 9 ? String(i + 1) : t.id === 'erase' ? 'X' : t.label[0] })), T = Object.fromEntries(TOOLS.map(t => [t.id, t])), verb = () => T[tool].verbOf?.(o0()) || T[tool].verb, hint = () => T[tool].kinds?.[o0().kind]?.hint || T[tool].hint;
  let S = starter(), tool = 'window', sel = null, over = null, draft = null, opt = Object.fromEntries(PARTS.filter(p => p.kinds).map(p => [p.id, { kind: p.kind0 }])), past = [], next = [], F = null, ptr = null, dirty = false, touch = null, st = null, intro = 0;
  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })(), valid = s => s?.towers && s.walls && s.openings && s.bridges;
  const snap = () => ({ S, style: st?.id, tool, opt }), save = () => { try { localStorage.setItem(KEY, JSON.stringify(snap())); } catch { /* private window */ } };

  // ---- editing -------------------------------------------------------------------------------------------------
  function commit(n, f) { past.push(S); if (past.length > 120) past.shift(); next = []; S = n; stage.set(S, !still); if (f?.carve || f?.erase) stage.burst(f); F = null; draft = null; quiet = ptr && { ...ptr }; ui(); save(); if (framed) home(stage.cur, true); }
  function step(a, b) { if (!a.length) return; b.push(S); S = a.pop(); draft = null; cancel(); stage.set(S, !still); dirty = true; ui(); save(); }
  const ctx = () => ({ land: stage.st.land, eye: [Math.sin(view.az * Math.PI / 180), Math.cos(view.az * Math.PI / 180)] }), own = o => o && (o.by || o.id), idOf = h => h.type === 'none' ? null : h.type === 'ground' ? h.under || null : own(openingUnder(stage.cur, h)) || h.id; // a doorway cut by stairs or a balcony stands for them
  function solve() { if (!ptr) return null; const h = hitAt(ptr.x, ptr.y); if (tool !== 'select') return fit(tool, stage.cur, h, { ...opt[tool], ...ctx() }); const id = idOf(h); return id ? { ok: true, pick: id, note: nameOf(S, id), verb: 'Click to adjust' } : null; }
  function hover() { dirty = false; if (intro || drag?.on || quiet || draft) { if (quiet) marks(); return; } F = solve(); if (tool === 'select') { over = F?.pick || null; glow(); canvas.style.cursor = !over ? 'default' : over === sel ? 'move' : 'pointer'; if (over === sel) F = null; } else if (F?.ok) stage.preview(F); else stage.clear(); marks(); }
  function place() { F = solve(); if (tool === 'select') { choose(F?.pick || null); return; } if (F?.ok) commit(F.state, F); else marks(true); }
  function cancel() { F = null; touch = null; ptr = null; over = null; if (!draft) stage.clear(); glow(); marks(); }

  // ---- selecting, sizing and moving a part that already stands ----------------------------------------------------
  const plan = () => draft ? draft.plan : stage.cur, glow = () => stage.mark([sel, over].filter(Boolean).map(id => ({ id, spot: spotOf(plan(), id), k: id === sel ? .3 : .55 })));
  function choose(id) { sel = id; F = null; over = null; glow(); marks(); panel(); }
  function edit(state, note) { draft = { state, plan: stage.plan(state), note }; stage.preview({ ok: true, state, plain: true }); glow(); }
  /** Set one dimension of the selected part; the change shows at once and is kept on release. */
  function tweak(k, val) { const n = setDim(stage.cur, sel, k, val, ctx()); if (!n) return false; edit(n); values(); return true; }
  function keep() { if (!draft) return; const n = draft.state; draft = null; if (JSON.stringify(n) === JSON.stringify(S)) { stage.clear(); glow(); panel(); return; } commit(n); glow(); }
  let mv = null; function shift(x, y) { mv ||= { id: sel, base: lifted(stage.cur, sel, stage.st.land) }; ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), eng.cam); ptr = { x, y }; F = moveTo(stage.cur, mv.base, sel, pick(mv.base, ray.ray.origin, ray.ray.direction), ctx()); if (F.ok) edit(F.state); else { draft = null; stage.clear(); glow(); } marks(); }
  /** Outlines of selected and hovered land, which has no mesh of its own to light up. */
  const landed = () => [sel, over].map(id => id && plan()?.G.get(id)).filter(Boolean);
  function rim(q) { if (q.kind === 'path') { const s = q.w / 2 + .12, n = q.pts.length - 1, e = q.pts.map(([x, z], i) => { const a = q.pts[Math.max(i - 1, 0)], b = q.pts[Math.min(i + 1, n)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, y = plan().land.lift(x, z) + .06; return [[x + (b[1] - a[1]) / l * s, y, z - (b[0] - a[0]) / l * s], [x - (b[1] - a[1]) / l * s, y, z + (b[0] - a[0]) / l * s]]; }); return [...e.map(p => p[0]), ...e.map(p => p[1]).reverse()]; } const c = Math.cos(q.r), s = Math.sin(q.r); return Array.from({ length: 48 }, (_, i) => { const a = i / 24 * Math.PI, u = Math.cos(a) * q.a, v = Math.sin(a) * q.b; return [q.x + u * c + v * s, q.kind === 'cove' ? .02 : q.e + .06, q.z - u * s + v * c]; }); }
  /** Shrink a balanced two-line label to its text. */
  function snug(e) { e.style.width = ''; const r = document.createRange(), c = getComputedStyle(e); r.selectNodeContents(e); const w = Math.max(...[...r.getClientRects()].filter(q => q.width).map(q => q.right)) - e.getBoundingClientRect().left + parseFloat(c.paddingRight); if (w > 0 && w < e.offsetWidth - 3) e.style.width = Math.ceil(w) + 'px'; }
  function marks(shake) {
    const n = $('note'), ov = $('ov'), ok = $('ok'); let g = landed().map(q => `<path class="land" d="M${rim(q).map(p => project(p).map(v => v.toFixed(1)).join(' ')).join('L')}Z"/>`).join(''); if (!F || !ptr) { n.hidden = ok.hidden = true; ov.innerHTML = g; return; }
    if (F.ok) for (const [x, z, ax] of F.guides || []) { const a = project([x, .1, z]), b = project([F.at[0], .1, F.at[2]]); g += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`; }
    else if (F.at) { const [x, y] = project(F.at); g += `<circle cx="${x}" cy="${y}" r="13"/><path d="M${x - 9} ${y - 9}L${x + 9} ${y + 9}"/>`; }
    ov.innerHTML = g; n.className = F.ok ? '' : 'bad'; n.textContent = ''; const s = document.createElement('span'); s.textContent = F.note; n.append(s); if (F.ok && !touch && (F.verb || verb())) { const b = document.createElement('b'); b.textContent = F.verb || `Click to ${verb()}`; n.append(b); } n.hidden = false; snug(n);
    const w = n.offsetWidth, h = n.offsetHeight; let x = ptr.x + 20, y = ptr.y + 22; if (touch) { x = ptr.x - w / 2; y = ptr.y - h - 74; } else if (x + w > innerWidth - 160) x = ptr.x - w - 16; if (y + h > innerHeight - 130) y = ptr.y - h - 16; x = Math.max(10, Math.min(x, innerWidth - w - 10)); y = Math.max(10, y); n.style.transform = `translate(${x}px,${y}px)`;
    if (shake && !still) n.animate([{ marginLeft: '0' }, { marginLeft: '-6px' }, { marginLeft: '6px' }, { marginLeft: '0' }], 180);
    ok.hidden = !(touch && F.ok && verb()); if (!ok.hidden) { const v = verb(); $('yes').textContent = v[0].toUpperCase() + v.slice(1); const ow = ok.offsetWidth; ok.style.transform = `translate(${Math.max(10, Math.min(ptr.x - ow / 2, innerWidth - ow - 10))}px,${Math.min(ptr.y + 46, innerHeight - 230)}px)`; }
  }

  // ---- pointer: point, click, drag to turn, pinch ---------------------------------------------------------------
  const P = new Map(), onSel = h => idOf(h) === sel || h.id === sel; let drag = null, quiet = null;
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => { if (intro) skip(); menu(false); canvas.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 1) drag = { x: e.clientX, y: e.clientY, on: false, pan: e.button > 0 || e.shiftKey, type: e.pointerType, move: tool === 'select' && sel && !e.shiftKey && !e.button && onSel(hitAt(e.clientX, e.clientY)) }; else if (P.size === 2) { const [a, b] = [...P.values()]; drag = { on: true, pinch: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, vh: goal.vh, type: 'touch' }; } });
  const pan = (dx, dy) => { framed = false; const { r, u } = axes(), k = goal.vh / innerHeight; for (let i = 0; i < 3; i++) goal.f[i] += (-r[i] * dx + u[i] * dy) * k; const l = Math.hypot(goal.f[0], goal.f[2]); if (l > 24) { goal.f[0] *= 24 / l; goal.f[2] *= 24 / l; } goal.f[1] = Math.max(-6, Math.min(12, goal.f[1])); };
  canvas.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) { if (e.pointerType !== 'touch') { ptr = { x: e.clientX, y: e.clientY }; wake(); if (quiet && Math.hypot(ptr.x - quiet.x, ptr.y - quiet.y) < 7) return; quiet = null; dirty = true; } return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; wake(); if (!drag) return;
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; if (drag.pinch) goal.vh = zoom(drag.vh * drag.pinch / Math.max(d, 1)); pan(cx - drag.cx, cy - drag.cy); drag.cx = cx; drag.cy = cy; return; }
    if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > (drag.type === 'touch' ? 9 : 5)) { drag.on = true; canvas.classList.add('turn'); if (!touch) { F = null; stage.clear(); marks(); } }
    if (drag.on && drag.move) { shift(e.clientX, e.clientY); return; } if (drag.on) { if (drag.pan) pan(dx, dy); else { goal.az -= dx * .32; goal.el = Math.max(9, Math.min(78, goal.el + dy * .24)); } }
  });
  const up = e => { const d = drag; P.delete(e.pointerId); if (P.size) { drag = { on: true, x: 0, y: 0, type: 'touch' }; return; } drag = null; canvas.classList.remove('turn'); if (d?.move && d.on) { mv = null; F = null; if (e.type === 'pointercancel') draft = null; if (draft) keep(); else { stage.clear(); glow(); } marks(); ptr = null; panel(); return; } if (e.type === 'pointercancel' || !d) return; if (d.on) { if (d.type !== 'touch') { ptr = { x: e.clientX, y: e.clientY }; dirty = true; } return; } if (e.button > 0) return; ptr = { x: e.clientX, y: e.clientY }; if (e.pointerType === 'touch' && tool === 'select') { place(); ptr = null; } else if (e.pointerType === 'touch') { touch = true; hover(); if (!F?.ok) setTimeout(() => { if (touch && !F?.ok) cancel(); }, 1900); } else place(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !P.size) { cancel(); } });
  const zoom = v => Math.max(6, Math.min(70, v)); canvas.addEventListener('wheel', e => { e.preventDefault(); wake(); framed = false; const f = Math.exp((e.ctrlKey ? .012 : .0016) * e.deltaY * (e.deltaMode ? 18 : 1)), n = zoom(goal.vh * f), k = 1 - n / goal.vh, { r, u } = axes(), sx = (e.clientX - innerWidth / 2) * goal.vh / innerHeight * k, sy = (innerHeight / 2 - e.clientY) * goal.vh / innerHeight * k; for (let i = 0; i < 3; i++) goal.f[i] += r[i] * sx + u[i] * sy; goal.vh = n; dirty = true; }, { passive: false });
  $('yes').onclick = () => { if (F?.ok) { const f = F; touch = null; ptr = null; commit(f.state, f); marks(); } }; $('no').onclick = cancel;

  // ---- interface ----------------------------------------------------------------------------------------------
  $('dock').innerHTML = TOOLS.map(t => `<button role="radio" data-t="${t.id}" id="t-${t.id}"><svg viewBox="0 0 32 36">${t.icon}</svg>${t.label}<kbd>${t.key}</kbd></button>`).join('');
  $('menu').innerHTML = SCENES.map(([n, d], i) => `<button data-i="${i}"><b>${n}</b><span>${d}</span></button>`).join('');
  $('styles').innerHTML = STYLES.map(s => `<button data-s="${s.id}" title="${s.name}" aria-label="${s.name}">${__THUMBS__[s.id] ? `<img src="${__THUMBS__[s.id]}" alt="">` : ''}</button>`).join('');
  const setTool = t => { if (intro) skip(); tool = t; sel = over = null; draft = null; if (touch) cancel(); F = null; quiet = null; canvas.style.cursor = ''; glow(); stage.clear(); dirty = !!ptr; marks(); ui(); save(); wake(); $('t-' + t).scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' }); }, menu = v => { $('menu').hidden = !v; $('new').setAttribute('aria-expanded', v); };
  $('dock').onclick = e => { const b = e.target.closest('button'); if (b) setTool(b.dataset.t); };
  $('undo').onclick = () => step(past, next); $('redo').onclick = () => step(next, past); $('home').onclick = () => { home(stage.cur); wake(); }; $('new').onclick = () => menu($('menu').hidden);
  $('menu').onclick = e => { const b = e.target.closest('button'); if (!b) return; menu(false); if (intro) skip(); commit(SCENES[+b.dataset.i][2]()); home(stage.cur); if (+b.dataset.i === 0) setTool('wall'); else if (SCENES[+b.dataset.i][2] === crown) setTool('select'); };
  $('styles').onclick = e => { const b = e.target.closest('button'); if (b) setStyle(b.dataset.s); };
  function ui() { for (const b of $('dock').children) b.setAttribute('aria-checked', b.dataset.t === tool); $('hint').textContent = hint(); $('undo').disabled = !past.length; $('redo').disabled = !next.length; if (sel && !find(S, sel)) sel = null; panel(); }

  // ---- size panel: settings for the next part, or for the selected one ------------------------------------------------
  const o0 = () => opt[tool] ||= {}, fmt = (r, v) => r.unit === '%' ? Math.round(v * 100) + '%' : r.unit === '°' ? Math.round(v) + '°' : r.unit ? v.toFixed(r.step === .25 && v % 1 === 0 ? 0 : v < 10 ? 2 : 1).replace(/(\.\d)0$/, '$1') + ' m' : String(Math.round(v)); let rows = [], pkey = '', chip = 0;
  const now = r => sel ? r.value : r.k === 'y' ? o0().y ?? r.start ?? 0 : (o0()[r.k] ?? 1) * r.base;
  function panel() {
    const P = $('props'), kinds = sel ? null : T[tool].kinds; rows = !stage.cur ? [] : sel ? rowsOf(plan(), sel) : tool === 'select' ? [] : rowsNew(tool, stage.cur.m, o0()); P.hidden = !rows.length; if (P.hidden) { pkey = ''; grips(); return; }
    const key = [sel || tool, o0().kind, rows.map(r => r.k)].join(); if (key !== pkey) {
      pkey = key; chip = Math.min(chip, rows.length - 1); $('ptitle').textContent = sel ? nameOf(S, sel) : 'New ' + T[tool].label.toLowerCase(); $('kinds').hidden = !kinds; if (kinds) $('kinds').innerHTML = Object.entries(kinds).map(([k, q]) => `<button role="radio" data-k="${k}" aria-checked="${k === o0().kind}">${q.name}</button>`).join('');
      $('rows').innerHTML = rows.map((r, i) => `<button class="chip${i === chip ? ' on' : ''}" data-i="${i}" tabindex="-1"><span>${r.label}</span><output></output></button><input type="range" class="${i === chip ? 'on' : ''}" data-i="${i}" min="${r.min}" max="${r.max}" step="${r.step}" aria-label="${r.label}">`).join(''); $('rm').hidden = !sel; $('done').hidden = !sel;
    } values(); grips();
  }
  function values() { if (sel) rows = rowsOf(plan(), sel); const C = $('rows').querySelectorAll('.chip output'), I = $('rows').querySelectorAll('input'); rows.forEach((r, i) => { if (!I[i]) return; const v = now(r); C[i].textContent = fmt(r, v); if (document.activeElement !== I[i] || !held) I[i].value = v; I[i].style.setProperty('--f', (clampN((v - r.min) / (r.max - r.min || 1)) * 100).toFixed(1) + '%'); I[i].setAttribute('aria-valuetext', fmt(r, v)); }); $('reset').hidden = sel ? !Object.keys(find(S, sel)?.o || {}).some(k => ['w', 'h', 'd', 'y', 'kw', 'kh', 'len', 'hh'].includes(k)) : !Object.keys(o0()).some(k => k !== 'kind'); }
  const clampN = x => Math.max(0, Math.min(1, x)); let held = false, lastPtr = null;
  $('rows').addEventListener('input', e => { const r = rows[+e.target.dataset.i], v = +e.target.value; held = true; wake(); if (sel) { if (!tweak(r.k, v)) say('That size does not fit here'); return; } const o = o0(); if (r.k === 'y') { if (v !== (r.start ?? 0)) o.y = v; else delete o.y; } else { const q = v / r.base; if (Math.abs(q - 1) < .012) delete o[r.k]; else o[r.k] = q; } values(); if (!ptr && lastPtr) ptr = lastPtr; quiet = null; dirty = !!ptr; });
  $('rows').addEventListener('change', () => { held = false; if (sel) keep(); else { values(); save(); } });
  $('rows').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; chip = +b.dataset.i; $('rows').querySelectorAll('.on').forEach(x => x.classList.remove('on')); $('rows').querySelectorAll(`[data-i="${chip}"]`).forEach(x => x.classList.add('on')); };
  $('kinds').onclick = e => { const b = e.target.closest('button'); if (!b) return; o0().kind = b.dataset.k; ui(); if (!ptr && lastPtr) ptr = lastPtr; quiet = null; dirty = !!ptr; save(); };
  $('reset').onclick = () => { if (!sel) { const k = o0().kind; opt[tool] = k ? { kind: k } : {}; panel(); dirty = !!ptr; save(); return; } let P0 = stage.cur, n = null; for (const r of rowsOf(P0, sel)) { if (['r', 'ang', 'v'].includes(r.k)) continue; const q = setDim(n ? stage.plan(n) : P0, sel, r.k, r.reset ?? (r.k === 'y' ? r.start ?? 0 : r.k === 'len' ? (find(S, sel).list === 'bridges' ? P0.m.bridgeL ?? 10 : BRACES[find(S, sel).o.kind].reach) : r.base), ctx()); if (q) n = q; } if (n) { commit(n); glow(); } };
  $('rm').onclick = () => { if (!sel) return; const n = remove(S, sel); sel = null; commit(n); glow(); }; $('done').onclick = () => choose(null);
  let sayT = 0; function say(t) { const h = $('hint'); h.textContent = t; h.classList.add('warn'); clearTimeout(sayT); sayT = setTimeout(() => { h.classList.remove('warn'); h.textContent = hint(); }, 1600); }

  // ---- handles in the view: height, width, elevation --------------------------------------------------------------------
  const box = $('grips'), GL = k => rows.find(r => r.k === k)?.label || 'Size'; let G = [], gk = '', gd = null;
  function grips() {
    const a = view.az * Math.PI / 180; G = sel && !intro && !drag?.move ? gripsOf(plan(), sel, { r: [Math.cos(a), 0, -Math.sin(a)], t: [Math.sin(a), 0, Math.cos(a)] }) : []; const k = sel + G.map(g => g.k).join(); if (k !== gk) { gk = k; box.innerHTML = G.map((g, i) => `<button data-i="${i}" class="${g.k === 'y' || g.k === 'v' ? 'lift' : ''}" aria-label="Drag to change ${GL(g.k).toLowerCase()}" title="${GL(g.k)}" tabindex="-1"><svg viewBox="0 0 24 24"><path d="M5 12h14M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg></button>`).join(''); }
    G.forEach((g, i) => { const [x, y] = project(g.p), [u, v] = project(g.p.map((c, j) => c + g.a[j])), b = box.children[i]; g.dx = u - x; g.dy = v - y; const l = Math.hypot(g.dx, g.dy), flat = l < 7; b.hidden = flat && !gd; b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${Math.atan2(g.dy, g.dx).toFixed(3)}rad)`; });
  }
  box.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); b.setPointerCapture(e.pointerId); const g = G[+b.dataset.i], r = rowsOf(stage.cur, sel).find(q => q.k === g.k); gd = { k: g.k, x: e.clientX, y: e.clientY, dx: g.dx, dy: g.dy, l: g.dx * g.dx + g.dy * g.dy || 1, f: g.f, v: r.value }; b.classList.add('on'); wake(); });
  box.addEventListener('pointermove', e => { if (!gd) return; wake(); const u = ((e.clientX - gd.x) * gd.dx + (e.clientY - gd.y) * gd.dy) / gd.l; if (!tweak(gd.k, gd.v + u * gd.f)) say('That size does not fit here'); const r = rows.find(q => q.k === gd.k); if (r) { ptr = { x: e.clientX, y: e.clientY }; F = { ok: true, note: r.label, verb: fmt(r, r.value) }; marks(); } });
  for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, () => { if (!gd) return; gd = null; box.querySelector('.on')?.classList.remove('on'); F = null; ptr = null; keep(); marks(); panel(); });
  addEventListener('keydown', e => {
    if (e.target.closest?.('input,textarea') && e.key.startsWith('Arrow')) return; const k = e.key.toLowerCase(), t = TOOLS.find(t => t.key.toLowerCase() === k); wake();
    if ((e.metaKey || e.ctrlKey) && k !== 'z' && k !== 'y') return; if (t) setTool(t.id); else if (k === 'z') { e.preventDefault(); e.shiftKey ? step(next, past) : step(past, next); } else if (k === 'y') step(next, past); else if (k === 'escape') { menu(false); if (sel) choose(null); cancel(); } else if ((k === 'delete' || k === 'backspace') && sel) $('rm').click(); else if (k === '[' || k === ']') { const n = STYLES.findIndex(s => s.id === (wanted || st).id); setStyle(STYLES[(n + (k === ']' ? 1 : STYLES.length - 1)) % STYLES.length].id); } else if (k === '0' || k === 'home') home(stage.cur);
    else if (e.target === canvas && k.startsWith('arrow')) { e.preventDefault(); if (k === 'arrowleft') goal.az -= 12; if (k === 'arrowright') goal.az += 12; if (k === 'arrowup') goal.el = Math.min(78, goal.el + 6); if (k === 'arrowdown') goal.el = Math.max(9, goal.el - 6); } else if (k === '-') goal.vh = zoom(goal.vh * 1.15); else if (k === '=' || k === '+') goal.vh = zoom(goal.vh / 1.15);
  });

  // ---- styles -------------------------------------------------------------------------------------------------
  let wanted = null; const lum = h => { const n = parseInt(h.slice(1), 16), f = x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); };
  const con = (a, b) => { const x = lum(a) + .05, y = lum(b) + .05; return Math.max(x, y) / Math.min(x, y); }, blendHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  function chrome(s) { const c = s.chrome || {}, r = document.documentElement.style; r.setProperty('--bg', c.bg || '#f4e6cf'); r.setProperty('--ink', c.ink || '#33424e'); r.setProperty('--hi', c.hi || '#2f6e9c'); r.setProperty('--on', con(c.hi || '#2f6e9c', '#16181c') > con(c.hi || '#2f6e9c', '#ffffff') * 1.15 ? '#16181c' : '#ffffff'); let t = c.hi || '#2f6e9c'; for (let i = 1; i < 12 && con(t, c.bg || '#f4e6cf') < 4.6; i++) t = blendHex(c.hi || '#2f6e9c', c.ink || '#33424e', i / 11); r.setProperty('--hit', t); $('sname').textContent = s.name; for (const b of $('styles').children) { const on = b.dataset.s === s.id; b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } }
  async function setStyle(id, first) {
    const s = STYLES.find(x => x.id === id); if (!s || s === (wanted || st)) return; wanted = s; const b = $('styles').querySelector(`[data-s="${id}"]`); b?.classList.add('busy'); wake();
    try { await Promise.all([eng.warm(s), stage.prepare(s, S, () => wanted === s)]); } finally { b?.classList.remove('busy'); } if (wanted !== s) return; wanted = null; swap(s, first); if (!first) { try { location.replace('#' + id); } catch { /* sandboxed */ } save(); }
  }
  function swap(s, first) { if (!first && !still) eng.snapshot(); st = s; stage.setStyle(s); fitSize(); draft = null; stage.set(S); F = null; dirty = !!ptr; chrome(s); pkey = ''; panel(); glow(); if (first) Object.assign(view, goal, { f: [...goal.f] }); }
  addEventListener('hashchange', () => setStyle(location.hash.slice(1)));

  // ---- frame loop: adaptive resolution, idles at half rate ----------------------------------------------------------
  let last = 0, ema = 16, slow = 0, quick = 0, ceil = 1, awake = 0, odd = 0, busy = 0; const wake = () => { awake = performance.now(); };
  function fitSize() { if (stage.st) eng.resize(innerWidth, innerHeight, devicePixelRatio || 1); } addEventListener('resize', () => { fitSize(); if (stage.cur) home(stage.cur); wake(); });
  function tune(ms) { if (ms > 200) return; ema += (ms - ema) * .08; if (ema > 21) { quick = 0; if (++slow > 40 && eng.scale > .5) { if (eng.scale < ceil) ceil = eng.scale; eng.scale = Math.max(.5, eng.scale * .87); slow = 0; ema = 16; fitSize(); } } else { slow = 0; if (ema < 17.5 && eng.scale < ceil * .99 && ++quick > 300) { eng.scale = Math.min(ceil, eng.scale * 1.08); quick = 0; fitSize(); } } }
  function frame(t) {
    requestAnimationFrame(frame); const ms = t - last; if (!stage.st) { last = t; return; } const idle = t - awake > 9000 && !stage.moving && eng.wipe >= 1; if (idle && (odd ^= 1)) return; last = t; const dt = Math.min(ms / 1000, .05); if (!idle) tune(ms);
    const k = 1 - Math.exp(-dt * 13); let mo = 0; for (const i of ['az', 'el', 'vh']) { const d = goal[i] - view[i]; view[i] += d * k; mo += Math.abs(d); } for (let i = 0; i < 3; i++) { const d = goal.f[i] - view.f[i]; view.f[i] += d * k; mo += Math.abs(d); } aim(); eng.goalAz = drag?.on ? undefined : goal.az * Math.PI / 180; if (mo > .02) { if (ptr && !drag?.on && !gd) dirty = !touch; if (F || landed().length) marks(); } if (sel && (mo > .001 || draft)) grips(); if (ptr && !gd) lastPtr = ptr;
    if (dirty && !drag) hover(); stage.tick(dt); eng.render(dt);
  }

  // ---- opening: the castle assembles itself once, showing the three moves ---------------------------------------------
  let seq = []; function skip() { if (!intro) return; clearTimeout(intro); intro = 0; stage.set(S, false); }
  function play() { const full = S, a = twoTowers(), w = clone(a); w.walls = clone(full.walls); const b = clone(w); b.openings = full.openings.filter(o => o.kind === 'gate').map(clone); b.bridges = clone(full.bridges); const o = clone(full); seq = [w, b, o]; stage.set(a, true); const go = () => { const n = seq.shift(); if (!n) { intro = 0; dirty = !!ptr; return; } const before = stage.cur; stage.set(n, true); if (n === b || n === o) { const p = stage.cur; for (const x of p.s.openings) if (!before.O.has(x.id)) { const f = p.openingAt(x), z = p.size(x); stage.burst({ at: [f.p[0], f.p[1] + z.h / 2, f.p[2]], nrm: [f.nx, 0, f.nz], sz: z.h }); } } intro = setTimeout(go, 760); }; intro = setTimeout(go, 700); }
  async function start(h) {
    const from = valid(h?.S) ? h : valid(saved?.S) ? saved : null; if (from) { S = tidy(from.S); tool = T[from.tool] ? from.tool : tool; if (from.opt) opt = { ...opt, ...from.opt }; }
    const id = STYLES.find(s => s.id === location.hash.slice(1))?.id || (STYLES.some(s => s.id === from?.style) ? from.style : null) || 'storybook'; ui(); chrome(STYLES.find(s => s.id === id) || STYLES[0]);
    const s0 = STYLES.find(s => s.id === id) || STYLES[0]; stage.st = s0; stage.cur = stage.plan(S); home(stage.cur); stage.st = null; await setStyle(s0.id, true); if (!from && !still) play(); requestAnimationFrame(() => { $('wait').classList.add('off'); setTimeout(() => $('wait').remove(), 700); }); wake();
  }
  requestAnimationFrame(frame); window.claude?.hot?.snapshot?.(snap); window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
  if (q.has('debug')) window.app = { eng, stage, STYLES, view, goal, project, get busy() { return !!(dirty || intro || wanted || stage.async && (stage.fast.busy || stage.slow.busy)); }, get S() { return S; }, get F() { return F; }, get sel() { return sel; }, get G() { return G; }, get ema() { return ema; }, setTool, setStyle, under: (x, y) => { const id = idOf(hitAt(x, y)); return id && { id, kind: find(S, id)?.list }; }, THREE };
}
