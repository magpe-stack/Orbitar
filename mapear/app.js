(() => {
'use strict';

/* ============ Utilidades ============ */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const finiteCoord = v => Number.isFinite(+v) ? Math.round(+v) : 0;
const sid = v => String(v == null ? '' : v).replace(/[^\w-]/g, '').slice(0, 40);

const KEY = 'orbitar.mapear.v1';
const COLOR_NAMES = ['Neutro', 'Conflito', 'Cena', 'Ideia', 'Personagem', 'Local', 'Tema'];
const MINW = 80, MAXW = 520, DEFW = 170, MINK = 0.2, MAXK = 3;

const vp = $('#vp'), world = $('#world'), nodesEl = $('#nodes'), eg = $('#eg'), tmp = $('#tmp');
const panel = $('#panel'), titleIn = $('#title');

/* ============ Estado ============ */
let store;            // { cur, maps: [] }
let map;              // mapa aberto
let sel = null;       // { t: 'n' | 'e', id } ou { t: 'g' } (grupo de caixas)
let grp = new Set();  // ids das caixas quando sel.t === 'g'
let multiMode = false; // modo "selecionar várias" (botão da barra)
let editing = null;   // { id, fresh }
let hist = [], hi = 0;
const els = new Map();

const N = id => map.nodes.find(n => n.id === id);
const hOf = n => { const el = els.get(n.id); return el ? el.offsetHeight : 56; };
const rectOf = n => ({ x: n.x, y: n.y, w: n.w, h: hOf(n) });

/* ============ Dados ============ */
function cleanMap(m) {
  m = m || {};
  const seen = new Set();
  const nodes = (Array.isArray(m.nodes) ? m.nodes : []).filter(n => n && typeof n === 'object').map(n => {
    let id = sid(n.id) || uid();
    while (seen.has(id)) id = uid();
    seen.add(id);
    return {
      id, x: finiteCoord(n.x), y: finiteCoord(n.y),
      w: clamp(Math.round(+n.w || DEFW), MINW, MAXW),
      text: String(n.text == null ? '' : n.text).slice(0, 5000),
      c: clamp(parseInt(n.c, 10) || 0, 0, 6)
    };
  });
  const ids = new Set(nodes.map(n => n.id));
  const pairs = new Set(), eseen = new Set();
  const edges = [];
  (Array.isArray(m.edges) ? m.edges : []).forEach(e => {
    if (!e) return;
    const f = sid(e.from), t = sid(e.to);
    if (!ids.has(f) || !ids.has(t) || f === t) return;
    const k = [f, t].sort().join('|');
    if (pairs.has(k)) return;
    pairs.add(k);
    let id = sid(e.id) || uid();
    while (eseen.has(id)) id = uid();
    eseen.add(id);
    edges.push({ id, from: f, to: t });
  });
  let view = null;
  if (m.view && isFinite(+m.view.x) && isFinite(+m.view.y) && isFinite(+m.view.k)) {
    view = { x: +m.view.x, y: +m.view.y, k: clamp(+m.view.k, MINK, MAXK) };
  }
  return { id: sid(m.id) || uid(), name: String(m.name ?? 'Sem título').slice(0, 80), nodes, edges, view, ...(typeof m.titleDraft==='string'?{titleDraft:m.titleDraft.slice(0,80)}:{}), ...(m.nodeDraft && ids.has(m.nodeDraft.id) && typeof m.nodeDraft.text==='string'?{nodeDraft:{id:m.nodeDraft.id,text:m.nodeDraft.text.slice(0,5000),fresh:!!m.nodeDraft.fresh}}:{}), updated: +m.updated || Date.now() };
}

function starter() {
  return {
    id: uid(), name: 'Meu mapa',
    nodes: [{ id: uid(), x: 0, y: 0, w: DEFW, text: 'Novo nó', c: 0 }],
    edges: [],
    view: null, updated: Date.now()
  };
}

function load() {
  try {
    const central=parent.orbitarMapearRead();
    const s = central===undefined ? JSON.parse(localStorage.getItem(KEY)) : central;
    if (s && Array.isArray(s.maps) && s.maps.length) {
      s.maps = s.maps.map(cleanMap);
      if (!s.maps.some(m => m.id === s.cur)) s.cur = s.maps[0].id;
      return s;
    }
  } catch (_) { /* sem dados salvos */ }
  const m = starter();
  return { cur: m.id, maps: [m] };
}

let saveTimer = 0;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); }
function save() {
  clearTimeout(saveTimer);
  try {
    map.updated = Date.now();
    captureDraft();
    store.pdfPrefs = pdfOptions();
    store.multiMode = multiMode;
    if(!parent.orbitarMapearWrite(store))throw Error('save');
    return true;
  } catch (_) { toast('Não foi possível salvar: armazenamento cheio ou bloqueado.'); return false; }
}

/* ============ Histórico (desfazer / refazer) ============ */
const snap = () => JSON.stringify({ n: map.nodes, e: map.edges });
function resetHist() { hist = [snap()]; hi = 0; }
function commit() {
  const s = snap();
  if (s === hist[hi]) { save(); updUI(); return; }
  hist = hist.slice(0, hi + 1);
  hist.push(s);
  if (hist.length > 150) hist.shift();
  hi = hist.length - 1;
  save(); updUI();
}
function selIds() {
  if (!sel) return [];
  if (sel.t === 'n') return [sel.id];
  if (sel.t === 'g') return [...grp];
  return [];
}
const isSel = id => !!sel && ((sel.t === 'n' && sel.id === id) || (sel.t === 'g' && grp.has(id)));
function setSelIds(ids) {
  ids = [...new Set(ids)].filter(id => N(id));
  if (!ids.length) sel = null;
  else if (ids.length === 1) sel = { t: 'n', id: ids[0] };
  else { sel = { t: 'g' }; grp = new Set(ids); }
  renderNodes(); renderEdges(); updUI();
}
function restore(i) {
  const o = JSON.parse(hist[i]);
  map.nodes = o.n; map.edges = o.e;
  if (sel && sel.t === 'e' && !map.edges.some(e => e.id === sel.id)) sel = null;
  else if (sel && sel.t !== 'e') { const ids = selIds().filter(id => N(id)); if (!ids.length) sel = null; else if (ids.length === 1) sel = { t: 'n', id: ids[0] }; else grp = new Set(ids); }
  render(); save();
}
function undo() { endEdit(); if (hi > 0) { hi--; restore(hi); } }
function redo() { endEdit(); if (hi < hist.length - 1) { hi++; restore(hi); } }

/* ============ Renderização ============ */
let raf = 0;
function schedEdges() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; renderEdges(); }); }
const ro = typeof ResizeObserver !== 'undefined'
  ? new ResizeObserver(schedEdges)
  : { observe() {}, unobserve() {}, disconnect() {} };

function mkNode(n) {
  const el = document.createElement('div');
  el.className = 'node';
  el.dataset.id = n.id;
  el.innerHTML = '<div class="txt" data-ph="Novo nó" spellcheck="false"></div>' +
    '<div class="ln" title="Arraste para ligar a outra caixa"></div>' +
    '<div class="rs" title="Redimensionar"></div>';
  return el;
}

function renderNodes() {
  const seen = new Set();
  for (const n of map.nodes) {
    seen.add(n.id);
    let el = els.get(n.id);
    if (!el) { el = mkNode(n); els.set(n.id, el); nodesEl.appendChild(el); ro.observe(el); }
    el.style.left = n.x + 'px';
    el.style.top = n.y + 'px';
    el.style.width = n.w + 'px';
    el.dataset.c = n.c;
    const txt = el.firstChild;
    if (!(editing && editing.id === n.id) && txt.textContent !== n.text) txt.textContent = n.text;
    el.classList.toggle('sel', isSel(n.id));
    el.classList.toggle('grp', !!(sel && sel.t === 'g' && grp.has(n.id)));
  }
  for (const [id, el] of els) {
    if (!seen.has(id)) { ro.unobserve(el); el.remove(); els.delete(id); }
  }
}

function pathFor(A, B) {
  const ca = { x: A.x + A.w / 2, y: A.y + A.h / 2 };
  const cb = { x: B.x + B.w / 2, y: B.y + B.h / 2 };
  const dx = cb.x - ca.x, dy = cb.y - ca.y;
  const horiz = Math.abs(dx) / (((A.w + B.w) / 2) || 1) >= Math.abs(dy) / (((A.h + B.h) / 2) || 1);
  let p1, p2, d1, d2;
  if (horiz) {
    const s = dx >= 0 ? 1 : -1;
    p1 = { x: s > 0 ? A.x + A.w : A.x, y: ca.y };
    p2 = { x: s > 0 ? B.x : B.x + B.w, y: cb.y };
    d1 = { x: s, y: 0 }; d2 = { x: -s, y: 0 };
  } else {
    const s = dy >= 0 ? 1 : -1;
    p1 = { x: ca.x, y: s > 0 ? A.y + A.h : A.y };
    p2 = { x: cb.x, y: s > 0 ? B.y : B.y + B.h };
    d1 = { x: 0, y: s }; d2 = { x: 0, y: -s };
  }
  const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const o = clamp(dist * 0.45, 30, 220);
  const r = v => Math.round(v * 10) / 10;
  return 'M' + r(p1.x) + ' ' + r(p1.y) +
    'C' + r(p1.x + d1.x * o) + ' ' + r(p1.y + d1.y * o) + ' ' +
    r(p2.x + d2.x * o) + ' ' + r(p2.y + d2.y * o) + ' ' + r(p2.x) + ' ' + r(p2.y);
}

function renderEdges() {
  let h = '';
  for (const e of map.edges) {
    const a = N(e.from), b = N(e.to);
    if (!a || !b) continue;
    const d = pathFor(rectOf(a), rectOf(b));
    const s = !!(sel && sel.t === 'e' && sel.id === e.id);
    h += '<g class="edge' + (s ? ' sel' : '') + '" data-id="' + e.id + '"><path class="hit" d="' + d +
      '"/><path class="vis" d="' + d + '" marker-end="url(#' + (s ? 'arS' : 'ar') + ')"/></g>';
  }
  eg.innerHTML = h;
}

function updUI() {
  const hasN = !!(sel && sel.t === 'n'), hasE = !!(sel && sel.t === 'e');
  $$('[data-for="n"]').forEach(x => x.hidden = !hasN);
  $$('[data-for="e"]').forEach(x => x.hidden = !hasE);
  $$('[data-for="s"]').forEach(x => x.hidden = !sel);
  const ids = selIds();
  $$('[data-for="m"]').forEach(x => x.hidden = !ids.length);
  const cs = new Set(ids.map(i => N(i)).filter(Boolean).map(n => n.c));
  const curC = cs.size === 1 ? [...cs][0] : -1;
  $$('.sw').forEach(b => b.classList.toggle('on', curC === +b.dataset.c));
  const bm = $('#b-multi');
  bm.classList.toggle('on', multiMode);
  bm.setAttribute('aria-pressed', multiMode ? 'true' : 'false');
  $('#ml').textContent = ids.length > 1 ? ids.length + ' caixas' : 'Vários';
  vp.classList.toggle('multi', multiMode);
  $('#b-undo').disabled = hi <= 0;
  $('#b-redo').disabled = hi >= hist.length - 1;
  $('#empty').hidden = map.nodes.length > 0;
  if (document.activeElement !== titleIn) titleIn.value = map.titleDraft ?? map.name;
}

function render() { renderNodes(); renderEdges(); updUI(); applyView(); }
function select(t, id) { sel = t ? { t, id } : null; if (!t || t !== 'g') grp = new Set(); renderNodes(); renderEdges(); updUI(); }

/* ============ Câmera (pan / zoom) ============ */
function applyView() {
  const v = map.view;
  world.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px) scale(' + v.k + ')';
  const g = 24 * v.k;
  vp.style.backgroundSize = g + 'px ' + g + 'px';
  vp.style.backgroundPosition = v.x + 'px ' + v.y + 'px';
  $('#zl').textContent = Math.round(v.k * 100) + '%';
  saveSoon();
}
function toWorld(cx, cy) {
  const r = vp.getBoundingClientRect(), v = map.view;
  return { x: (cx - r.left - v.x) / v.k, y: (cy - r.top - v.y) / v.k };
}
function zoomAt(cx, cy, nk) {
  nk = clamp(nk, MINK, MAXK);
  const r = vp.getBoundingClientRect(), w = toWorld(cx, cy);
  map.view = { k: nk, x: cx - r.left - w.x * nk, y: cy - r.top - w.y * nk };
  applyView();
}
function animate() {
  world.classList.add('anim');
  clearTimeout(animate.t);
  animate.t = setTimeout(() => world.classList.remove('anim'), 260);
}
function fitView() {
  const r = vp.getBoundingClientRect();
  animate();
  if (!map.nodes.length) { map.view = { x: r.width / 2, y: r.height / 2, k: 1 }; applyView(); return; }
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const n of map.nodes) {
    const b = rectOf(n);
    x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y);
    x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h);
  }
  const top = document.getElementById('top').getBoundingClientRect().bottom + 12, bot = r.height - document.getElementById('bar').getBoundingClientRect().top + 12, pad = 24;
  const bw = Math.max(1, x2 - x1), bh = Math.max(1, y2 - y1);
  const availH = r.height - top - bot;
  const k = clamp(Math.min((r.width - pad * 2) / bw, (availH - pad) / bh, 1.5), MINK, MAXK);
  map.view = { k, x: (r.width - bw * k) / 2 - x1 * k, y: top + (availH - bh * k) / 2 - y1 * k };
  applyView();
}

vp.addEventListener('wheel', e => {
  e.preventDefault();
  let dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  dy = clamp(dy, -300, 300);
  zoomAt(e.clientX, e.clientY, map.view.k * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0016)));
}, { passive: false });

/* ============ Criação / edição de caixas ============ */
function newNode(x, y, c, text) {
  const n = { id: uid(), x: Math.round(x), y: Math.round(y), w: DEFW, text: text || '', c: c || 0 };
  map.nodes.push(n);
  return n;
}
function overlaps(n) {
  const h = hOf(n);
  return map.nodes.some(o => o !== n &&
    n.x < o.x + o.w + 16 && n.x + n.w + 16 > o.x &&
    n.y < o.y + hOf(o) + 16 && n.y + h + 16 > o.y);
}
function freeSpot(n) { let g = 0; while (g++ < 300 && overlaps(n)) n.y += 70; }

function addEdge(from, to) {
  if (from === to || !N(from) || !N(to)) return null;
  if (map.edges.some(e => (e.from === from && e.to === to) || (e.from === to && e.to === from))) return null;
  const e = { id: uid(), from, to };
  map.edges.push(e);
  return e;
}

function addRoot() {
  endEdit();
  const r = vp.getBoundingClientRect();
  const p = toWorld(r.left + r.width / 2, r.top + r.height / 2);
  const n = newNode(p.x - DEFW / 2, p.y - 28, 0);
  freeSpot(n);
  select('n', n.id);
  render();
  startEdit(n.id, true);
}
function addChild(p) {
  if (!p) return;
  endEdit();
  const n = newNode(p.x + p.w + 70, p.y, p.c);
  freeSpot(n);
  addEdge(p.id, n.id);
  select('n', n.id);
  render();
  startEdit(n.id, true);
}
function addSibling(n) {
  if (!n) return;
  endEdit();
  const pe = map.edges.find(e => e.to === n.id);
  if (pe && N(pe.from)) return addChild(N(pe.from));
  const s = newNode(n.x, n.y + hOf(n) + 30, n.c);
  freeSpot(s);
  select('n', s.id);
  render();
  startEdit(s.id, true);
}
function dupNode(n) {
  if (!n) return;
  endEdit();
  const d = newNode(n.x + 24, n.y + hOf(n) + 24, n.c, n.text);
  d.w = n.w;
  freeSpot(d);
  select('n', d.id);
  render(); commit();
}
function dupSel() {
  const ids = selIds();
  if (!ids.length) return;
  if (ids.length === 1) return dupNode(N(ids[0]));
  endEdit();
  const src = ids.map(N).filter(Boolean);
  let y1 = Infinity, y2 = -Infinity;
  src.forEach(n => { y1 = Math.min(y1, n.y); y2 = Math.max(y2, n.y + hOf(n)); });
  let dy = Math.round(y2 - y1 + 40);
  const hits = () => src.some(n => map.nodes.some(o => 
    n.x < o.x + o.w + 16 && n.x + n.w + 16 > o.x &&
    n.y + dy < o.y + hOf(o) + 16 && n.y + dy + hOf(n) + 16 > o.y));
  let g = 0;
  while (g++ < 200 && hits()) dy += 70;
  const idMap = new Map();
  src.forEach(n => {
    const c = newNode(n.x, n.y + dy, n.c, n.text);
    c.w = n.w;
    idMap.set(n.id, c.id);
  });
  map.edges.slice().forEach(e => {
    if (idMap.has(e.from) && idMap.has(e.to)) addEdge(idMap.get(e.from), idMap.get(e.to));
  });
  setSelIds([...idMap.values()]);
  render(); commit();
}
function delSel() {
  endEdit();
  if (!sel) return;
  if (sel.t === 'e') {
    const id = sel.id;
    map.edges = map.edges.filter(e => e.id !== id);
  } else {
    const ids = new Set(selIds());
    map.nodes = map.nodes.filter(n => !ids.has(n.id));
    map.edges = map.edges.filter(e => !ids.has(e.from) && !ids.has(e.to));
  }
  sel = null; grp = new Set();
  render(); commit();
}
function setColor(c) {
  const ns = selIds().map(N).filter(n => n && n.c !== c);
  if (!ns.length) return;
  ns.forEach(n => { n.c = c; });
  render(); commit();
}
function flipEdge() {
  if (!sel || sel.t !== 'e') return;
  const e = map.edges.find(x => x.id === sel.id);
  if (!e) return;
  const t = e.from; e.from = e.to; e.to = t;
  render(); commit();
}

function startEdit(id, fresh) {
  if (editing && editing.id === id) return;
  if (editing) endEdit();
  const el = els.get(id), n = N(id);
  if (!el || !n) return;
  editing = { id, fresh: !!fresh };
  const t = el.firstChild;
  if(map.nodeDraft?.id===id)t.textContent=map.nodeDraft.text;
  el.classList.add('editing');
  t.contentEditable = 'true';
  t.spellcheck = true;
  t.focus({ preventScroll: true });
  const range = document.createRange();
  range.selectNodeContents(t);
  if (n.text && !fresh) range.collapse(false);
  const s = window.getSelection();
  s.removeAllRanges(); s.addRange(range);
  save();
}
function endEdit() {
  if (!editing) return;
  const { id, fresh } = editing;
  editing = null;
  delete map.nodeDraft;
  const el = els.get(id), n = N(id);
  if (!el || !n) return;
  const t = el.firstChild;
  const v = t.innerText.replace(/\r/g, '').trim().slice(0, 5000);
  t.contentEditable = 'false';
  t.spellcheck = false;
  el.classList.remove('editing');
  const s = window.getSelection();
  if (s) s.removeAllRanges();
  if (fresh && !v) {
    map.nodes = map.nodes.filter(x => x.id !== id);
    map.edges = map.edges.filter(e => e.from !== id && e.to !== id);
    if (sel && sel.id === id) sel = null;
  } else {
    n.text = v;
    t.textContent = v;
  }
  render(); commit();
  if (document.activeElement === t || document.activeElement === document.body) vp.focus({ preventScroll: true });
}

function captureDraft(){
  if(editing){const t=els.get(editing.id)?.firstChild;if(t)map.nodeDraft={id:editing.id,fresh:editing.fresh,text:t.innerText.replace(/\r/g,'').slice(0,5000)};}
}
nodesEl.addEventListener('input',()=>{if(editing)save();});
nodesEl.addEventListener('focusout', e => {
  if (editing && e.target.classList && e.target.classList.contains('txt')) {
    setTimeout(() => {
      if (!editing) return;
      const el = els.get(editing.id);
      if (!document.hasFocus()) {save();return;}
      if (!el || el.firstChild !== document.activeElement) endEdit();
    }, 0);
  }
});
nodesEl.addEventListener('paste', e => {
  if (!e.target.closest || !e.target.closest('.txt')) return;
  e.preventDefault();
  const text = (e.clipboardData || window.clipboardData).getData('text/plain');
  document.execCommand('insertText', false, text);
});
nodesEl.addEventListener('drop', e => e.preventDefault());

/* ============ Ponteiros (mouse, toque, caneta) ============ */
const ptrs = new Map();
let mode = null;
let tap = { id: null, t: 0 };

function hoverTarget(x, y, srcId) {
  const el = document.elementFromPoint(x, y);
  const nd = el && el.closest ? el.closest('.node') : null;
  $$('.node.target').forEach(n => n.classList.remove('target'));
  if (nd && nd.dataset.id !== srcId) nd.classList.add('target');
  return nd;
}

vp.addEventListener('pointerdown', e => {
  if (editing) {
    if (e.target.closest && e.target.closest('.node.editing')) return;
    endEdit();
  }
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
  const ae = document.activeElement;
  if (ae && ae !== document.body && ae.blur) ae.blur();
  vp.focus({ preventScroll: true });
  e.preventDefault();
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { vp.setPointerCapture(e.pointerId); } catch (_) {}
  if (ptrs.size === 2) { startPinch(); return; }
  if (ptrs.size > 2) return;

  const t = e.target;
  const nodeEl = t.closest ? t.closest('.node') : null;
  if (nodeEl) {
    const id = nodeEl.dataset.id, n = N(id);
    if (!n) return;
    if (t.classList.contains('ln')) {
      select('n', id);
      mode = { m: 'link', id, moved: false, sx: e.clientX, sy: e.clientY };
      vp.classList.add('linking');
    } else if (t.classList.contains('rs')) {
      select('n', id);
      mode = { m: 'rs', id, sx: e.clientX, w0: n.w, moved: false };
    } else {
      const toggle = multiMode || e.shiftKey || e.ctrlKey || e.metaKey;
      const wasSel = isSel(id);
      let ids = selIds();
      if (toggle) { if (!wasSel) { ids = ids.concat(id); setSelIds(ids); } }
      else if (!wasSel) { select('n', id); ids = [id]; }
      mode = { m: 'node', id, ids, toggle, wasSel, sx: e.clientX, sy: e.clientY, moved: false,
        orig: Object.fromEntries(ids.map(i => [i, { x: N(i).x, y: N(i).y }])) };
    }
    return;
  }
  const g = t.closest ? t.closest('.edge') : null;
  if (g) { select('e', g.dataset.id); mode = { m: 'tap' }; return; }
  if (multiMode || e.shiftKey) {
    mode = { m: 'box', sx: e.clientX, sy: e.clientY, base: selIds(), moved: false };
    return;
  }
  select(null);
  mode = { m: 'pan', sx: e.clientX, sy: e.clientY, vx: map.view.x, vy: map.view.y, moved: false };
});

vp.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!mode) return;
  const v = map.view;
  if (mode.m === 'pan') {
    const dx = e.clientX - mode.sx, dy = e.clientY - mode.sy;
    if (!mode.moved && Math.hypot(dx, dy) < 3) return;
    mode.moved = true;
    v.x = mode.vx + dx; v.y = mode.vy + dy;
    applyView();
  } else if (mode.m === 'node') {
    const dx = e.clientX - mode.sx, dy = e.clientY - mode.sy;
    if (!mode.moved && Math.hypot(dx, dy) < 4) return;
    if (!mode.moved) {
      mode.moved = true;
      mode.ids.forEach(i => { const el = els.get(i); if (el) el.classList.add('drag'); });
    }
    mode.ids.forEach(i => {
      const n = N(i), el = els.get(i), o = mode.orig[i];
      if (!n || !el || !o) return;
      n.x = Math.round(o.x + dx / v.k);
      n.y = Math.round(o.y + dy / v.k);
      el.style.left = n.x + 'px'; el.style.top = n.y + 'px';
    });
    renderEdges();
  } else if (mode.m === 'box') {
    if (!mode.moved && Math.hypot(e.clientX - mode.sx, e.clientY - mode.sy) < 5) return;
    mode.moved = true;
    const r = vp.getBoundingClientRect();
    const x1 = Math.min(mode.sx, e.clientX), x2 = Math.max(mode.sx, e.clientX);
    const y1 = Math.min(mode.sy, e.clientY), y2 = Math.max(mode.sy, e.clientY);
    const bx = $('#box');
    bx.hidden = false;
    bx.style.left = (x1 - r.left) + 'px'; bx.style.top = (y1 - r.top) + 'px';
    bx.style.width = (x2 - x1) + 'px'; bx.style.height = (y2 - y1) + 'px';
    const a = toWorld(x1, y1), b = toWorld(x2, y2);
    const hit = map.nodes.filter(n => {
      const q = rectOf(n);
      return q.x < b.x && q.x + q.w > a.x && q.y < b.y && q.y + q.h > a.y;
    }).map(n => n.id);
    setSelIds(mode.base.concat(hit));
  } else if (mode.m === 'rs') {
    const n = N(mode.id), el = els.get(mode.id);
    if (!n || !el) return;
    const dx = e.clientX - mode.sx;
    if (!mode.moved && Math.abs(dx) < 3) return;
    mode.moved = true;
    n.w = clamp(Math.round(mode.w0 + dx / v.k), MINW, MAXW);
    el.style.width = n.w + 'px';
    renderEdges();
  } else if (mode.m === 'link') {
    if (!mode.moved && Math.hypot(e.clientX - mode.sx, e.clientY - mode.sy) < 6) return;
    mode.moved = true;
    const a = N(mode.id);
    if (!a) return;
    const p = toWorld(e.clientX, e.clientY);
    tmp.setAttribute('d', pathFor(rectOf(a), { x: p.x, y: p.y, w: 0, h: 0 }));
    hoverTarget(e.clientX, e.clientY, mode.id);
  } else if (mode.m === 'pinch') {
    doPinch();
  }
});

function startPinch() {
  if (mode) {
    if (mode.m === 'node') { $$('.node.drag').forEach(x => x.classList.remove('drag')); if (mode.moved) commit(); }
    if (mode.m === 'box') $('#box').hidden = true;
    if (mode.m === 'rs' && mode.moved) commit();
    if (mode.m === 'link') { tmp.setAttribute('d', ''); vp.classList.remove('linking'); $$('.node.target').forEach(n => n.classList.remove('target')); }
  }
  const [a, b] = [...ptrs.values()];
  const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
  const w = toWorld((a.x + b.x) / 2, (a.y + b.y) / 2);
  mode = { m: 'pinch', d0: d, k0: map.view.k, wx: w.x, wy: w.y };
}
function doPinch() {
  const pts = [...ptrs.values()];
  if (pts.length < 2) return;
  const [a, b] = pts;
  const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
  const r = vp.getBoundingClientRect();
  const k = clamp(mode.k0 * d / mode.d0, MINK, MAXK);
  map.view = { k, x: cx - r.left - mode.wx * k, y: cy - r.top - mode.wy * k };
  applyView();
}

function finishLink(m, e, cancel) {
  tmp.setAttribute('d', '');
  $$('.node.target').forEach(n => n.classList.remove('target'));
  if (cancel || !m.moved) return;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const tel = el && el.closest ? el.closest('.node') : null;
  if (tel) {
    if (tel.dataset.id === m.id) return;
    if (addEdge(m.id, tel.dataset.id)) { render(); commit(); }
    else toast('Essas caixas já estão ligadas.');
  } else {
    const p = toWorld(e.clientX, e.clientY);
    const src = N(m.id);
    const n = newNode(p.x - DEFW / 2, p.y - 20, src ? src.c : 0);
    addEdge(m.id, n.id);
    select('n', n.id);
    render();
    startEdit(n.id, true);
  }
}

function pointerEnd(e, cancel) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  try { vp.releasePointerCapture(e.pointerId); } catch (_) {}
  if (mode && mode.m === 'pinch') {
    if (ptrs.size < 2) mode = ptrs.size ? { m: 'idle' } : null;
    saveSoon();
    return;
  }
  if (ptrs.size === 0 && mode && mode.m === 'idle') { mode = null; return; }
  const m = mode;
  mode = null;
  vp.classList.remove('linking');
  if (!m) return;
  if (m.m === 'node') {
    $$('.node.drag').forEach(x => x.classList.remove('drag'));
    if (m.moved) commit();
    else if (!cancel) {
      if (m.toggle) {
        if (m.wasSel) setSelIds(selIds().filter(i => i !== m.id));
        tap = { id: null, t: 0 };
      } else {
        if (sel && sel.t === 'g') select('n', m.id);
        const now = Date.now();
        if (tap.id === m.id && now - tap.t < 380) { tap = { id: null, t: 0 }; startEdit(m.id); }
        else tap = { id: m.id, t: now };
      }
    }
  } else if (m.m === 'box') {
    $('#box').hidden = true;
    if (!m.moved && !cancel) select(null);
  } else if (m.m === 'rs') {
    if (m.moved) commit();
  } else if (m.m === 'link') {
    finishLink(m, e, cancel);
  } else if (m.m === 'pan') {
    saveSoon();
  }
}
vp.addEventListener('pointerup', e => pointerEnd(e, false));
vp.addEventListener('pointercancel', e => pointerEnd(e, true));
vp.addEventListener('dblclick', e => {
  const el = e.target.closest ? e.target.closest('.node') : null;
  if (el && !editing && !multiMode && !e.shiftKey) { select('n', el.dataset.id); startEdit(el.dataset.id); }
});
vp.addEventListener('contextmenu', e => {
  if (!(e.target.closest && e.target.closest('.node.editing'))) e.preventDefault();
});
document.addEventListener('gesturestart', e => e.preventDefault());

/* ============ Teclado ============ */
document.addEventListener('keydown', e => {
  if (typeof parent !== 'undefined' && parent.orbitarMapearShortcutEnabled?.('mapear') === false) return;
  if (e.isComposing || e.keyCode === 229 || e.defaultPrevented) return;
  if (editing) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); endEdit(); return; }
    if (e.key === 'Escape') { e.preventDefault(); endEdit(); return; }
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const id = editing.id;
      endEdit();
      if (N(id)) addChild(N(id));
      return;
    }
    if ((e.ctrlKey || e.metaKey) && 'biu'.includes(e.key.toLowerCase())) e.preventDefault();
    return;
  }
  const tg = e.target;
  if (tg && tg.matches && tg.matches('input,textarea,select')) return;
  if (!panel.hidden) { if (e.key === 'Escape') closePanel(); return; }
  if (tg !== vp && !vp.contains(tg)) return;
  const mod = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (mod && e.key === '0') { e.preventDefault(); fitView(); return; }
  if (mod && k === 'd') { e.preventDefault(); dupSel(); return; }
  if (mod && k === 'a') { e.preventDefault(); setSelIds(map.nodes.map(n => n.id)); return; }
  if (mod) return;
  if (e.key === 'Tab' && !e.shiftKey && (!sel || sel.t !== 'g')) { e.preventDefault(); if (sel && sel.t === 'n') addChild(N(sel.id)); else if (!sel || sel.t === 'e') addRoot(); }
  else if (e.key === 'Enter' && sel && sel.t === 'n') { e.preventDefault(); e.shiftKey ? addSibling(N(sel.id)) : startEdit(sel.id); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); delSel(); }
  else if (e.key === 'Escape') select(null);
  else if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key) && selIds().length) {
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
    for (const id of selIds()) { const n = N(id); if (n) { n.x += dx; n.y += dy; } }
    render(); commit();
  }
});
titleIn.addEventListener('keydown', e => { if (e.key === 'Enter') titleIn.blur(); });
titleIn.addEventListener('input',()=>{map.titleDraft=titleIn.value.slice(0,80);save();});
titleIn.addEventListener('change', () => {
  delete map.titleDraft;
  map.name = titleIn.value.trim().slice(0, 80) || 'Sem título';
  titleIn.value = map.name;
  save();
});

/* ============ Botões ============ */
document.addEventListener('click', e => {
  const b = e.target.closest ? e.target.closest('[data-act]') : null;
  if (!b) return;
  const r = vp.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  switch (b.dataset.act) {
    case 'add': addRoot(); break;
    case 'child': if (sel && sel.t === 'n') addChild(N(sel.id)); break;
    case 'sibling': if (sel && sel.t === 'n') addSibling(N(sel.id)); break;
    case 'dup': dupSel(); break;
    case 'multi': multiMode = !multiMode; updUI(); save(); break;
    case 'edit': if (sel && sel.t === 'n') startEdit(sel.id); break;
    case 'color': setColor(+b.dataset.c); break;
    case 'flip': flipEdge(); break;
    case 'del': delSel(); break;
    case 'undo': undo(); break;
    case 'redo': redo(); break;
    case 'fit': fitView(); break;
    case 'zin': animate(); zoomAt(cx, cy, map.view.k * 1.25); break;
    case 'zout': animate(); zoomAt(cx, cy, map.view.k / 1.25); break;
    case 'menu': openPanel(); break;
    case 'pdf': openPDF(); break;
    case 'theme': toggleTheme(); break;
  }
});

/* Exportação integral, independente da transformação da tela. */
const pdfDialog = $('#pdf-dialog');
function pdfBounds(){
 const rs=map.nodes.map(rectOf); if(!rs.length)return null;
 let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity;
 const include=(a,b)=>{x=Math.min(x,a);y=Math.min(y,b);right=Math.max(right,a);bottom=Math.max(bottom,b);};
 for(const r of rs){include(r.x,r.y);include(r.x+r.w,r.y+r.h);}
 for(const e of map.edges){const a=N(e.from),z=N(e.to);if(!a||!z)continue;const v=pathFor(rectOf(a),rectOf(z)).match(/-?\d+(?:\.\d+)?/g).map(Number);for(let i=0;i<v.length;i+=2)include(v[i],v[i+1]);}
 return {x:x-16,y:y-16,w:right-x+32,h:bottom-y+32};
}
function pdfOptions(){const title=$('#pdf-title').checked,date=$('#pdf-date').checked;return {title,date,theme:$('#pdf-bg').value==='theme',paper:$('#pdf-paper').value,orientation:$('#pdf-orientation').value,header:(title?24:0)+(date?16:0)};}
function pdfInfo(){const b=pdfBounds();if(!b)return;const o=pdfOptions(),l=MapearPDF.layout(b,o.paper,o.orientation,o.header);$('#pdf-info').textContent=`Uma página · ${Math.round(l.w/72*25.4)} × ${Math.round(l.h/72*25.4)} mm`+(15*l.scale<8?' · Atenção: texto pequeno. Prefira papel maior.':'');}
function openPDF(){endEdit();if(!map.nodes.length){toast('Crie pelo menos uma caixa para gerar o PDF.');return;}pdfInfo();pdfDialog.showModal();refreshPDFPreview();}
pdfDialog.addEventListener('change',pdfInfo);
pdfDialog.addEventListener('change',save);
function restorePrefs(){const p=store.pdfPrefs||{};for(const [id,key,allowed] of [['paper','paper',['A4','A3','A5','Carta','mapa']],['orientation','orientation',['auto','landscape','portrait']]])$('#pdf-'+id).value=allowed.includes(p[key])?p[key]:allowed[0];$('#pdf-bg').value=p.theme===true?'theme':'white';$('#pdf-title').checked=p.title!==false;$('#pdf-date').checked=p.date===true;multiMode=store.multiMode===true;}
function refreshPDFPreview(){try{const canvas=renderPDFPage(true);const preview=$('#pdf-preview');preview.width=canvas.width;preview.height=canvas.height;preview.getContext('2d').drawImage(canvas,0,0);}catch(e){$('#pdf-info').textContent='Prévia indisponível: '+e.message;}}
pdfDialog.addEventListener('change',refreshPDFPreview);window.orbitarRefreshRegional=()=>{if(pdfDialog.open)refreshPDFPreview()};
function renderPDFPage(preview=false){
 const b=pdfBounds(),o=pdfOptions(),l=MapearPDF.layout(b,o.paper,o.orientation,o.header);
 const canvas=document.createElement('canvas'),density=Math.min(preview?1:3,(preview?900:4096)/Math.max(l.w,l.h));canvas.width=Math.ceil(l.w*density);canvas.height=Math.ceil(l.h*density);
 const ctx=canvas.getContext('2d');ctx.scale(canvas.width/l.w,canvas.height/l.h);
 const css=getComputedStyle(document.documentElement),ink=o.theme?css.getPropertyValue('--ink').trim():'#222';
 ctx.fillStyle=o.theme?css.getPropertyValue('--bg').trim():'#fff';ctx.fillRect(0,0,l.w,l.h);ctx.fillStyle=ink;ctx.textBaseline='alphabetic';
 let ty=24;if(o.title){ctx.font='bold 16px system-ui';ctx.fillText(map.name,24,ty+16,l.w-48);ty+=24;}if(o.date){ctx.font='11px system-ui';let date=new Date().toLocaleDateString('pt-BR');try{if(typeof parent.orbitarRegionalDate==='function')date=parent.orbitarRegionalDate(Date.now());else{const d=new Date(),f=JSON.parse(localStorage.getItem('orbitar.v1')||'{}')?.preferences?.date,y=String(d.getFullYear()).padStart(4,'0'),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');date=f==='iso'?y+'-'+m+'-'+day:f==='us'?m+'/'+day+'/'+y:day+'/'+m+'/'+y;}}catch{}ctx.fillText(date,24,ty+11);}
 ctx.translate(l.x,l.y);ctx.scale(l.scale,l.scale);ctx.translate(-b.x,-b.y);
 ctx.strokeStyle=o.theme?css.getPropertyValue('--line').trim():'#777';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=2;
 for(const e of map.edges){const a=N(e.from),z=N(e.to);if(!a||!z)continue;const d=pathFor(rectOf(a),rectOf(z));ctx.stroke(new Path2D(d));const nums=d.match(/-?\d+(?:\.\d+)?/g).map(Number);const [cx,cy,x,y]=nums.slice(-4),angle=Math.atan2(y-cy,x-cx);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-10*Math.cos(angle-.45),y-10*Math.sin(angle-.45));ctx.lineTo(x-10*Math.cos(angle+.45),y-10*Math.sin(angle+.45));ctx.closePath();ctx.fill();}
 for(const n of map.nodes){const r=rectOf(n),el=els.get(n.id),style=getComputedStyle(el),txt=el.firstChild,ts=getComputedStyle(txt);ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,12);ctx.fillStyle=o.theme?style.backgroundColor:'#fff';ctx.fill();ctx.strokeStyle=style.borderColor;ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=ink;ctx.font=`${ts.fontWeight} ${ts.fontSize} ${ts.fontFamily}`;ctx.textBaseline='top';
 // Reproduz as quebras reais do texto pelo layout DOM, inclusive Unicode.
 const walker=document.createTreeWalker(txt,NodeFilter.SHOW_TEXT);let node;const base=el.getBoundingClientRect(),k=map.view.k;while((node=walker.nextNode())){const range=document.createRange();let line='',lx=0,ly=0;for(let i=0;i<node.length;){const ch=String.fromCodePoint(node.data.codePointAt(i));range.setStart(node,i);i+=ch.length;range.setEnd(node,i);const q=range.getBoundingClientRect(),x=r.x+(q.left-base.left)/k,y=r.y+(q.top-base.top)/k;if(line&&Math.abs(y-ly)>1){ctx.fillText(line,lx,ly);line='';}if(!line){lx=x;ly=y;}if(ch!=='\n')line+=ch;}if(line)ctx.fillText(line,lx,ly);}
 }
 return canvas;
}
$('#pdf-download').addEventListener('click',async()=>{
 const button=$('#pdf-download');button.disabled=true;
 try{
 const b=pdfBounds(),o=pdfOptions(),l=MapearPDF.layout(b,o.paper,o.orientation,o.header),canvas=renderPDFPage();
 const jpeg=await new Promise((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(Error('Imagem indisponível')),'image/jpeg',.94));const pdf=MapearPDF.encode(new Uint8Array(await jpeg.arrayBuffer()),l.w,l.h,canvas.width,canvas.height);const url=URL.createObjectURL(pdf),a=document.createElement('a');a.href=url;a.download=(map.name.replace(/[\\/:*?"<>|]/g,'-').trim()||'Mapa')+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);pdfDialog.close();toast('PDF gerado.');
 }catch(e){$('#pdf-info').textContent='Não foi possível gerar o PDF. '+e.message;}finally{button.disabled=false;}
});

/* ============ Mapas, painel, importar/exportar ============ */
function openMap(id) {
  endEdit();
  const m = store.maps.find(x => x.id === id);
  if (!m) return;
  store.cur = id;
  map = m;
  sel = null; grp = new Set();
  for (const el of els.values()) { ro.unobserve(el); el.remove(); }
  els.clear();
  const needFit = !map.view;
  if (needFit) map.view = { x: 0, y: 0, k: 1 };
  resetHist();
  render();
  if(map.nodeDraft){const d=map.nodeDraft;select('n',d.id);startEdit(d.id,d.fresh);}
  if (needFit) fitView();
  save();
}
function newMap() {
  const name=prompt('Nome do novo mapa:', 'Mapa '+(store.maps.length+1));if(name===null||!name.trim())return;
  const m = cleanMap({ name: name.trim(), nodes: [{ id: uid(), x: 0, y: 0, w: DEFW, text: 'Novo nó', c: 0 }] });
  m.view = null;
  store.maps.push(m);
  openMap(m.id);
}
function deleteMap(id) {
  const m = store.maps.find(x => x.id === id);
  if (!m || !confirm('Excluir o mapa "' + m.name + '"? Isso não pode ser desfeito.')) return;
  store.maps = store.maps.filter(x => x.id !== id);
  if (!store.maps.length) { const s = starter(); store.maps.push(s); }
  if (store.cur === id) openMap(store.maps[0].id); else save();
  renderList();
}
let page=0;
function renderList() {
  const ul = $('#list');
  ul.innerHTML = '';
  const size=Math.max(1,Math.min(3,Math.floor((innerHeight-170)/58)));const pages=Math.ceil(store.maps.length/size);page=Math.max(0,Math.min(page,pages-1));
  $('#page-label').textContent=`${page+1} / ${pages}`;$('#prev').disabled=page===0;$('#next').disabled=page===pages-1;
  store.maps.slice(page*size,(page+1)*size).forEach(m => {
    const li = document.createElement('li');
    if (m.id === store.cur) li.className = 'cur';
    const b = document.createElement('button');
    b.className = 'open';
    b.textContent = m.name;
    const s = document.createElement('small');
    s.textContent = m.nodes.length + (m.nodes.length === 1 ? ' caixa' : ' caixas');
    b.appendChild(s);
    b.addEventListener('click', () => { openMap(m.id); closePanel(); });
    const x = document.createElement('button');
    x.className = 'rm';
    x.textContent = '🗑';
    x.setAttribute('aria-label', 'Excluir ' + m.name);
    x.addEventListener('click', () => deleteMap(m.id));
    const rename=document.createElement('button');rename.textContent='✎';rename.setAttribute('aria-label','Renomear '+m.name);rename.onclick=()=>{const n=prompt('Nome do mapa:',m.name);if(n?.trim()){m.name=n.trim().slice(0,80);save();updUI();renderList();}};
    const dup=document.createElement('button');dup.textContent='⧉';dup.setAttribute('aria-label','Duplicar '+m.name);dup.onclick=()=>{const copy=cleanMap({...m,id:uid(),name:(m.name.slice(0,72)+' — cópia')});store.maps.push(copy);openMap(copy.id);renderList();};
    li.append(b, rename, dup, x);
    ul.appendChild(li);
  });
}
function openPanel() { endEdit(); $('#help-page').hidden=true;$('#maps-page').hidden=false;renderList(); panel.hidden = false; }
function closePanel() { panel.hidden = true; }
$('#p-close').addEventListener('click', closePanel);
panel.addEventListener('click', e => { if (e.target === panel) closePanel(); });

$('#prev').onclick=()=>{page--;renderList();};$('#next').onclick=()=>{page++;renderList();};
$('#new-map').onclick=()=>{newMap();renderList();};
$('#help-map').onclick=()=>{const h=$('#help-page');h.hidden=!h.hidden;$('#maps-page').hidden=!h.hidden;};
$('#help-back').onclick=()=>{$('#help-page').hidden=true;$('#maps-page').hidden=false;};
window.addEventListener('resize',()=>{if(!panel.hidden)renderList();});
document.addEventListener('keydown',e=>{if(!e.isComposing&&!e.altKey&&!e.shiftKey&&(e.ctrlKey||e.metaKey)&&['s','o'].includes(e.key.toLowerCase())){const action=e.key.toLowerCase()==='s'?'save':'open';if(parent.orbitarMapearShortcutEnabled?.(action)===false)return;e.preventDefault();if(!e.repeat)parent.orbitarMapearFileAction(action);}});
// O mapa nunca recebe texto, título ou identificador da crença.
window.orbitarMapearResource=(mode,id)=>{
 if(editing||map?.titleDraft!==undefined)return false;
 if(mode==='new'){newMap();return true;}
 if(mode!=='open'||!store.maps.some(x=>x.id===id))return false;
 panel.hidden=true;openMap(id);return true;
};
window.orbitarMapearFlush=()=>save();
window.orbitarMapearReload=()=>{clearTimeout(saveTimer);editing=null;titleIn.value='';store=load();restorePrefs();openMap(store.cur);if(!panel.hidden)renderList();};
/* ============ Aviso rápido ============ */
let toastT = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ============ Tema claro / escuro (claro por padrão) ============ */
function toggleTheme() {
  const dark = document.documentElement.getAttribute('data-theme') !== 'dark';
  if (dark) document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.removeAttribute('data-theme');
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', dark ? '#1b1b1f' : '#f6f6f4');
  try { localStorage.setItem('mapear.theme', dark ? 'dark' : 'light'); } catch (_) {}
}

/* ============ Início ============ */
store = load();
restorePrefs();
openMap(store.cur);

document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); } });
window.addEventListener('pagehide', () => { save(); });
window.addEventListener('resize', () => schedEdges());

window.addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== parent || e.data?.type !== 'orbitar-mapear-theme') return;
  const root = document.documentElement;
  root.classList.add('orbitar-embedded');
  root.toggleAttribute('data-theme', !!e.data.dark);
  if(e.data.dark) root.setAttribute('data-theme','dark');
  for(const key of ['bg','panel','ink','acc','bd','dot','node','line']) {
    const value=e.data.colors?.[key]; if(typeof value==='string' && CSS.supports('color',value)) root.style.setProperty('--'+key,value);
  }
});
window.addEventListener('blur', () => { save(); });
})();
