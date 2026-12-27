(function () {
'use strict';
const $ = id => document.getElementById(id);
const cep = window.__adobe_cep__;
const ev = s => new Promise(res => { if (!cep) return res('{"ok":false,"err":"Apri questo pannello dentro Illustrator."}'); cep.evalScript(s, res); });
const call = async (fn, ...a) => {
  const r = await ev(fn + '(' + a.map(x => JSON.stringify(x)).join(',') + ')');
  try { return JSON.parse(r); } catch (e) { return { ok: false, err: 'Errore dello script di Illustrator: ' + r }; }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const label = nm => nm ? nm.replace(/^tile /, 'Modulo ') : '';

/* ---- preset di rotazione: identici a Modulor (quarti di giro in senso orario) ---- */
let S;
const rnd=(r,c,o=0)=>{const x=Math.sin(r*127.1+c*311.7+S.seed*74.7+o*19.3)*43758.5453;return x-Math.floor(x)};
const face=(r,c,n)=>{const y=r-(n-1)/2,x=c-(n-1)/2;return Math.abs(y)>=Math.abs(x)?(y<0?2:0):(x>0?3:1)};
const loc=(m,f)=>(r,c,n,o)=>f(r%m,c%m,m,o);
const ringFlow=(r,c,m)=>(r===0&&c<m-1)?1:(c===m-1&&r<m-1)?2:(r===m-1&&c>0)?3:0;
const quad=(r,c,m)=>{const dy=r-(m-1)/2,dx=c-(m-1)/2;return dx||dy?Math.floor((Math.atan2(dy,dx)+Math.PI)/(Math.PI/2)+1e-9)%4:0};
const noise=(x,y,o)=>{const x0=Math.floor(x),y0=Math.floor(y),s=t=>t*t*(3-2*t),u=s(x-x0),v=s(y-y0),a=rnd(y0,x0,o),b=rnd(y0,x0+1,o),c=rnd(y0+1,x0,o),d=rnd(y0+1,x0+1,o);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const mirror=(r,c,n,o)=>{const rr=Math.min(r,n-1-r),cc=Math.min(c,n-1-c);let k=Math.floor(rnd(rr,cc,o)*4);if(c===n-1-c)k&=2;else if(r===n-1-r)k=1+(k&2);return[k,c>n-1-c,r>n-1-r]};
const windmill=m=>(r,c,n,o)=>{const h=m/2,q=r<h?(c<h?0:1):(c<h?3:2);let a=r%h,b=c%h;for(let i=0;i<q;i++)[a,b]=[h-1-b,a];return Math.floor(rnd(a,b,o)*4)+q};
const PHI=(1+Math.sqrt(5))/2,pop=x=>{let s=0;while(x){s^=x&1;x>>=1}return s},fib=x=>Math.floor((x+1)*PHI)-Math.floor(x*PHI)-1;
const CATS=[['C','Classici'],['R','Casuali'],['I','Dispari e irregolari']],CO={'Mulino casuale 4×4':-2,'Caleidoscopio casuale':-1};
const P=[].concat([
['C','Lettura 2×2',(r,c)=>(r%2)*2+c%2],['C','Girandola 2×2',(r,c)=>[[0,1],[3,2]][r%2][c%2]],['C','Girandola inversa',(r,c)=>[[0,3],[1,2]][r%2][c%2]],
['C','Ruota per righe',(r,c)=>c],['C','Ruota per colonne',(r,c)=>r],['C','Diagonale',(r,c)=>r+c],['C','Anti-diagonale',(r,c)=>r-c],
['C','Scacchiera 90°',(r,c)=>(r+c)%2],['C','Scacchiera 180°',(r,c)=>((r+c)%2)*2],['C','Righe 180°',r=>(r%2)*2],['C','Colonne 90°',(r,c)=>c%2],
['C','Anelli',(r,c,n)=>Math.min(r,c,n-1-r,n-1-c)],['C','Verso il centro',face],['C','Verso l\'esterno',(r,c,n)=>2+face(r,c,n)],
['R','Casuale totale',(r,c,n,o)=>Math.floor(rnd(r,c,o)*4)],['R','Casuale 0/90°',(r,c,n,o)=>rnd(r,c,o)<.5?0:1],['R','Casuale 0/180°',(r,c,n,o)=>rnd(r,c,o)<.5?0:2],
['I','Flusso ad anello 3×3',loc(3,ringFlow)],['C','Flusso ad anello 4×4',loc(4,ringFlow)],['I','Flusso ad anello 5×5',loc(5,ringFlow)],
['I','Mulino 3×3',loc(3,quad)],['C','Mulino 4×4',loc(4,quad)],['I','Mulino 5×5',loc(5,quad)],
['I','Fiore 3×3',loc(3,face)],['I','Fiore 5×5',loc(5,face)],['I','Esplosione 3×3',loc(3,(r,c,m)=>2+face(r,c,m))],['C','Esplosione 4×4',loc(4,(r,c,m)=>2+face(r,c,m))],
['I','Scalini 3×3',loc(3,(r,c)=>r+c)],['I','Scalini 5×5',loc(5,(r,c)=>r+c)],['I','Misto 3×3',loc(3,(r,c)=>[[0,1,1],[2,0,3],[3,2,2]][r][c])],['C','Latino 4×4',loc(4,(r,c)=>[[0,1,2,3],[1,3,0,2],[2,0,3,1],[3,2,1,0]][r][c])],
['C','Flusso ad anello (intera griglia)',(r,c,n)=>{const k=Math.min(r,c,n-1-r,n-1-c);return ringFlow(r-k,c-k,n-2*k)}],['C','Mulino (intera griglia)',quad],
['C','Vortice',(r,c,n)=>quad(r,c,n)+Math.floor(Math.hypot(r-(n-1)/2,c-(n-1)/2)*.6)],['C','Diamanti',(r,c,n)=>Math.floor(Math.abs(r-(n-1)/2)+Math.abs(c-(n-1)/2))],
['C','Cavallo',(r,c)=>r*2+c],
['C','Croce a X',(r,c,n)=>(r===c||r+c===n-1)?1:0],['C','Pattern XOR',(r,c)=>r^c],['I','Sierpinski',(r,c)=>(r&c)?0:2],
['I','Modulo casuale 3×3',loc(3,(r,c,m,o)=>Math.floor(rnd(r,c,o)*4))],['R','Modulo casuale 4×4',loc(4,(r,c,m,o)=>Math.floor(rnd(r,c,o)*4))],['I','Modulo casuale 5×5',loc(5,(r,c,m,o)=>Math.floor(rnd(r,c,o)*4))],
['R','Macchie casuali',(r,c,n,o)=>Math.min(3,Math.max(0,Math.floor(((noise(c/2.5,r/2.5,o)-.5)*1.7+.5)*4)))],
['R','Caleidoscopio casuale',(r,c,n,o)=>{let[k,mx,my]=mirror(r,c,n,o);if(mx)k=(4-k)%4;if(my)k=(6-k)%4;return k}],
['R','Mulino casuale 4×4',loc(4,windmill(4))],['I','Mulino casuale 6×6',loc(6,windmill(6))],
['I','Spirale aurea',(r,c,n)=>{const y=r-(n-1)/2,x=c-(n-1)/2;return Math.floor(Math.atan2(y,x)/(Math.PI/2)+Math.log(Math.hypot(x,y)+1)/Math.log(PHI)*.9)}]
].map(([k,nm,f])=>({k,nm,f})));
const byName = {}; P.forEach((p, i) => { byName[p.nm] = i; });
const kOf = (f, r, c, m, o, d) => (((f(r, c, m, o || 0) * d) % 4) + 4) % 4;
const pf = nm => (P[byName[nm]] || P[0]).f;

/* ---- vecchie versioni del pannello: preset per indice ('b0'...) con nomi inglesi ---- */
const OLD = ['Lettura 2×2', 'Girandola 2×2', 'Girandola inversa', 'Ruota per righe', 'Ruota per colonne', 'Diagonale', 'Anti-diagonale', 'Scacchiera 90°', 'Scacchiera 180°', 'Righe 180°', 'Colonne 90°', 'Anelli', 'Verso il centro', 'Verso l\'esterno', 'Casuale totale', 'Casuale 0/90°', 'Casuale 0/180°',
  'Flusso ad anello 3×3', 'Flusso ad anello 4×4', 'Flusso ad anello 5×5', 'Mulino 3×3', 'Mulino 4×4', 'Mulino 5×5', 'Fiore 3×3', 'Fiore 5×5', 'Esplosione 3×3', 'Esplosione 4×4', 'Scalini 3×3', 'Scalini 5×5', 'Misto 3×3', 'Latino 4×4',
  'Flusso ad anello (intera griglia)', 'Mulino (intera griglia)', 'Vortice', 'Diamanti', '#onde', '#mattoni', 'Cavallo', '#zigzag', 'Croce a X', 'Pattern XOR', 'Sierpinski',
  'Modulo casuale 3×3', 'Modulo casuale 4×4', 'Modulo casuale 5×5', 'Macchie casuali', '#specchio-lr', '#specchio-ab', 'Caleidoscopio casuale', 'Mulino casuale 4×4', 'Mulino casuale 6×6'];
const GONE = {   /* preset che Modulor non ha più: servono solo a non cambiare i documenti già fatti */
  '#onde': ['Onde', (r, c) => Math.round(1.5 + 1.5 * Math.sin(c * .8 + r * .35))],
  '#mattoni': ['Mattoni', (r, c) => c + (r >> 1)],
  '#zigzag': ['Zigzag', (r, c) => [0, 1, 2, 3, 2, 1][(r + c) % 6]],
  '#specchio-lr': ['Specchio sinistra-destra', (r, c, n, o) => { const a = mirror(r, c, n, o); return a[1] ? (4 - a[0]) % 4 : a[0]; }],
  '#specchio-ab': ['Specchio alto-basso', (r, c, n, o) => { const rr = Math.min(r, n - 1 - r); let k = Math.floor(rnd(rr, c, o) * 4); if (r === n - 1 - r) k = 1 + (k & 2); return r > n - 1 - r ? (6 - k) % 4 : k; }]
};

/* ---- stato (salvato in un oggetto nascosto accanto al modulo, viaggia con il documento) ---- */
const DEF = () => ({ v: 2, n: 8, gridOn: false, gridN: 4, mode: 'presets', man: '0'.repeat(1024), pi: P[0].nm, mpre: [P[0].nm, P[1].nm, P[5].nm, P[11].nm], cur: 0, ccw: false, mdir: [1, 1, 1, 1], mm: 4, seed: 1, size: 200, live: true, outGrid: true });
S = DEF();
let tiles = [], name = null, busy = false, lastSig = '', hasOut = false, st = null, prevOn = false;
const N = () => S.mode === 'multi' ? 2 * S.mm : S.n;
function migrate(s) {
  if (s.v >= 2) return null;
  let note = null;
  const conv = id => { if (typeof id !== 'string' || id[0] !== 'b') return id; const o = OLD[+id.slice(1)]; return o || P[0].nm; };
  const pi0 = conv(s.pi);
  s.mpre = (s.mpre || []).map(conv).map(x => GONE[x] ? P[0].nm : x);
  while (s.mpre.length < 4) s.mpre.push(P[0].nm);
  s.mdir = [1, 1, 1, 1].map(() => s.ccw ? -1 : 1); s.mm = 4;
  if (GONE[pi0]) {                       /* il preset non esiste più: la sua rotazione passa in Manuale */
    const g = GONE[pi0], d = s.ccw ? -1 : 1, n = s.n || 8;
    const a = []; for (let i = 0; i < 1024; i++) a.push('0');
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) a[r * 32 + c] = String(kOf(g[1], r, c, n, 0, d));
    s.man = a.join(''); s.pi = P[0].nm;
    if (s.mode === 'presets') s.mode = 'manual';
    note = 'Il preset «' + g[0] + '» non c\'è più in Modulor: la sua rotazione è stata copiata in Manuale.';
  } else s.pi = pi0 || P[0].nm;
  s.v = 2;
  return note;
}
function raw() {
  const m = N(), o = [];
  for (let r = 0; r < m; r++) for (let c = 0; c < m; c++) {
    let k;
    if (S.mode === 'manual') k = +S.man[r * 32 + c];
    else if (S.mode === 'presets') k = kOf(pf(S.pi), r, c, m, 0, S.ccw ? -1 : 1);
    else { const mm = S.mm, j = (r >= mm ? 2 : 0) + (c >= mm ? 1 : 0); k = kOf(pf(S.mpre[j]), r % mm, c % mm, mm, j * 7, S.mdir[j]); }
    o.push(((k % 4) + 4) % 4);
  }
  return o;
}
const rots = raw;
const setMan = (r, c, k) => { const i = r * 32 + c; S.man = S.man.slice(0, i) + k + S.man.slice(i + 1); };
const save = () => { clearTimeout(st); st = setTimeout(() => name && call('tw_setState', name, JSON.stringify(S)), 150); };
const err = (t, info) => { $('status').textContent = t || ''; $('status').className = info ? 'info' : ''; };

/* le rotazioni manuali possono cambiare anche fuori dal pannello (script scorciatoia): prima si rileggono */
async function syncMan() {
  if (!name || S.mode !== 'manual') return;
  const r = await call('tw_readRots', name);
  if (!r.ok || r.n !== S.n) return;
  for (let i = 0; i < r.ks.length; i++) setMan((i / r.n) | 0, i % r.n, +r.ks[i]);
  save();
}
/* dopo ogni ricostruzione: rilettura + ridisegno, che "sbloccano" le forme rimaste desincronizzate */
async function generate(quiet) {
  const r = await genCore(quiet), heal = () => { if (name) return call('tw_heal', name); };
  await heal(); setTimeout(heal, 700); return r;
}
async function genCore(quiet) {
  if (!name || busy) return;
  busy = true;
  try {
    await syncMan(); save();
    const r = await call('tw_generate', name, N(), rots().join(','), S.outGrid);
    if (r.ok) { err(''); hasOut = true; }
    else if (!(quiet && /^Niente dentro/.test(r.err || ''))) err(r.err);
  } finally { busy = false; }
}
async function push() {                  /* tiene il pattern allineato allo stato */
  save(); if (!name) return;
  const r = await call('tw_setRots', name, N(), rots().join(','));
  if (r.ok) return err('');
  if (r.has) return generate();
  const g = await call('tw_outGrid', name, S.outGrid, N());   /* niente pattern ancora: seguono solo le linee */
  if (!g.ok) err(g.err);
}

/* ---- anteprime dei preset (come in Modulor) ---- */
const periodOf = (f, d) => { for (let p = 1; p <= 6; p++) { let ok = true; for (let r = 0; r < 12 && ok; r++) for (let c = 0; c < 12; c++) if (kOf(f, r, c, 12, 0, d) !== kOf(f, r % p, c % p, 12, 0, d)) { ok = false; break; } if (ok) return p; } return 0; };
function preview(cv, f, d) {
  const x = cv.getContext('2d'), Z = 128, pd = 6, g = 2, p = periodOf(f, d), m = p || 6, cell = Math.min(44, (Z - 2 * pd - (m - 1) * g) / m), tot = m * cell + (m - 1) * g, o = (Z - tot) / 2;
  x.clearRect(0, 0, Z, Z); x.fillStyle = '#454545'; x.fillRect(0, 0, Z, Z);
  for (let r = 0; r < m; r++) for (let j = 0; j < m; j++) {
    const cx = o + j * (cell + g), cy = o + r * (cell + g);
    x.fillStyle = '#5c5c5c'; x.beginPath(); if (x.roundRect) x.roundRect(cx, cy, cell, cell, 1); else x.rect(cx, cy, cell, cell); x.fill();
    x.save(); x.translate(cx + cell / 2, cy + cell / 2); x.rotate(kOf(f, r, j, m, 0, d) * Math.PI / 2);
    const s = cell * .5; x.fillStyle = x.strokeStyle = '#f0f0f0'; x.lineJoin = 'round'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, -s * .55); x.lineTo(s * .45, s * .4); x.lineTo(-s * .45, s * .4); x.closePath(); x.fill(); x.stroke(); x.restore();
  }
}
const closed = {};
function renderList() {
  const box = $('list'), cur = S.mode === 'multi' ? S.mpre[S.cur] : S.pi, d = S.mode === 'multi' ? S.mdir[S.cur] : (S.ccw ? -1 : 1);
  box.innerHTML = ''; box.classList.toggle('prev', prevOn);
  CATS.forEach(([k, tt]) => {
    const s = document.createElement('div'); s.className = 'sub' + (closed[k] ? ' c' : '');
    const h = document.createElement('div'); h.className = 'sh2'; h.textContent = tt; h.onclick = () => { closed[k] = !closed[k]; s.classList.toggle('c'); };
    const g = document.createElement('div'); g.className = 'pg';
    P.map((x, i) => [x, i]).filter(([x]) => x.k === k).sort((a, b) => (CO[a[0].nm] || 0) - (CO[b[0].nm] || 0)).forEach(([x]) => {
      const b = document.createElement('button'); b.className = 'b pb' + (x.nm === cur ? ' on' : '');
      if (prevOn) { const c = document.createElement('canvas'); c.width = c.height = 128; preview(c, x.f, d); b.append(c); }
      b.append(x.nm); b.onclick = () => choose(x.nm); g.append(b);
    });
    s.append(h, g); box.append(s);
  });
}
function choose(nm) {
  if (/casual/i.test(nm)) S.seed++;      /* i preset casuali cambiano variazione a ogni clic */
  if (S.mode === 'multi') S.mpre[S.cur] = nm; else S.pi = nm;
  renderList(); push();
}
function gridUI() {
  const m = S.mode === 'multi', g = $('n');
  g.max = m ? 16 : 32; g.value = m ? S.mm : S.n;
  $('nv').textContent = m ? 'modulo ' + S.mm + ' × ' + S.mm : S.n + ' × ' + S.n;
}
function ui() {
  $('tile').value = name || ''; $('size').value = S.size; $('gon').checked = S.gridOn; $('gn').value = S.gridN;
  gridUI(); $('live').checked = S.live; $('ogrid').checked = S.outGrid;
  $('dirccw').checked = S.mode === 'multi' ? S.mdir[S.cur] < 0 : S.ccw;
  document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === S.mode));
  document.querySelectorAll('[data-j]').forEach(b => b.classList.toggle('on', +b.dataset.j === S.cur));
  $('pm').hidden = S.mode !== 'manual'; $('pmulti').hidden = S.mode !== 'multi'; $('pl').hidden = S.mode === 'manual'; $('eye').hidden = S.mode === 'manual';
  ['new', 'del', 'gen', 'rm', 'apply'].forEach(i => { if (i !== 'new') $(i).disabled = !name; });
  renderList();
}
async function refresh(pick) {
  const r = await call('tw_list');
  if (!r.ok) { tiles = []; $('tile').innerHTML = ''; name = null; ui(); return err(r.err); }
  tiles = r.tiles || []; $('tile').innerHTML = '';
  tiles.forEach(t => { const o = document.createElement('option'); o.value = t.name; o.textContent = label(t.name); $('tile').append(o); });
  if (!tiles.length) { const o = document.createElement('option'); o.value = ''; o.textContent = 'Nessun modulo'; $('tile').append(o); }
  const prevName = name;
  name = tiles.some(t => t.name === pick) ? pick : tiles.some(t => t.name === name) ? name : (tiles[0] ? tiles[0].name : null);
  if (name !== prevName) lastSig = '';
  S = DEF(); hasOut = false; let note = null;
  if (name) {
    const t = tiles.find(t => t.name === name); hasOut = !!t.out;
    let s = {}; try { s = JSON.parse(t.state || '{}'); } catch (e) {}
    if (t.state) { const old = !s.v; if (old) note = migrate(s); S = Object.assign(DEF(), s); if (old) save(); }
  }
  ui(); err(note || '', !!note);
}

$('refresh').onclick = () => refresh(name);
$('tile').onchange = e => refresh(e.target.value);
$('new').onclick = async () => {
  const s = Object.assign(DEF(), { size: Math.max(20, +$('size').value || 200) });
  const r = await call('tw_newTile', s.size, JSON.stringify(s), s.n, s.outGrid);
  if (!r.ok) return err(r.err);
  lastSig = ''; await refresh(r.name);
};
$('del').onclick = async () => {
  if (!name) return;
  const r = await call('tw_deleteTile', name); if (!r.ok) err(r.err); name = null; await refresh();
};
/* l'elenco si riallinea da solo quando torni sul pannello (es. dopo Ctrl/Cmd+Z) */
let syncing = false;
async function syncList() {
  if (syncing) return; syncing = true;
  try { const r = await call('tw_list'); if (r.ok && String((r.tiles || []).map(t => t.name)) !== String(tiles.map(t => t.name))) await refresh(name); }
  finally { syncing = false; }
}
document.documentElement.addEventListener('mouseenter', syncList); window.addEventListener('focus', syncList);
$('gon').onchange = async e => { S.gridOn = e.target.checked; save(); if (!name) return; const r = await call('tw_grid', name, S.gridOn, S.gridN); if (!r.ok) err(r.err); };
const setGN = async v => { S.gridN = clamp(Math.round(v) || 4, 2, 64); $('gn').value = S.gridN; save(); if (S.gridOn && name) { const r = await call('tw_grid', name, true, S.gridN); if (!r.ok) err(r.err); } };
$('gn').onchange = e => setGN(+e.target.value); $('gnm').onclick = () => setGN(S.gridN - 1); $('gnp').onclick = () => setGN(S.gridN + 1);
let nT = 0;
$('n').oninput = e => { const v = +e.target.value; if (S.mode === 'multi') S.mm = v; else S.n = v; gridUI(); clearTimeout(nT); nT = setTimeout(push, 250); };
$('ogrid').onchange = async e => { S.outGrid = e.target.checked; save(); if (!name) return; const r = await call('tw_outGrid', name, S.outGrid, N()); if (!r.ok) err(r.err); };
$('live').onchange = e => { S.live = e.target.checked; save(); lastSig = ''; hasOut = false; };
$('gen').onclick = () => generate(false);
$('rm').onclick = async () => { if (!name) return; const r = await call('tw_removeOutput', name); if (!r.ok) err(r.err); hasOut = false; };
$('apply').onclick = async () => {
  if (!name) return;
  await syncMan(); err('Applico…', true);
  const r = await call('tw_apply', name, N(), rots().join(','));
  if (!r.ok) return err(r.err);
  err(r.mode === 'mask' ? 'Applicato con maschere di ritaglio: il disegno contiene immagini o effetti che non si possono tagliare.' : 'Pattern applicato.', true);
};
$('dirccw').onchange = e => { const d = e.target.checked ? -1 : 1; if (S.mode === 'multi') S.mdir[S.cur] = d; else S.ccw = d < 0; renderList(); push(); };
$('eye').onclick = () => { prevOn = !prevOn; $('eye').classList.toggle('on', prevOn); $('eye').firstChild.className = 'ic ' + (prevOn ? 'i-eyeon' : 'i-eyeoff'); renderList(); };
document.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => {   /* ogni modalità tiene la propria rotazione */
  await syncMan(); S.mode = b.dataset.m; ui(); push();
});
document.querySelectorAll('[data-j]').forEach(b => b.onclick = async () => {
  S.cur = +b.dataset.j; save(); ui();
  if (!name) return;
  const r = await call('tw_selectModule', name, S.cur, S.mm); if (!r.ok) err(r.err);
});
async function rot(d) {
  if (S.mode !== 'manual') return;
  const r = await call('tw_rotSel', d);
  if (!r.ok) return err(r.err);
  r.changes.forEach(ch => { if (ch.tile === name) setMan(ch.r, ch.c, ch.k); });
  save(); err('');
}
$('rcw').onclick = () => rot(1); $('rccw').onclick = () => rot(-1);
$('rzero').onclick = () => { S.man = '0'.repeat(1024); push(); };

/* ---- rotazioni salvate (Manuale), come in Modulor: restano salvate nel pannello ---- */
const saved = []; let svN = 0; const pendS = new Set();
try { (JSON.parse(localStorage.getItem('modulor-saved') || '[]') || []).forEach(s => { saved.push(s); svN++; }); } catch (e) {}
const storeSaved = () => { try { localStorage.setItem('modulor-saved', JSON.stringify(saved)); } catch (e) {} };
const curMan = () => { const a = []; for (let i = 0; i < 1024; i++) a.push(0); for (let r = 0; r < S.n; r++) for (let c = 0; c < S.n; c++) a[r * 32 + c] = +S.man[r * 32 + c]; return a; };
function toast(txt, commit, cancel, ms) {
  ms = ms || 1500;
  const el = document.createElement('div'); el.className = 'ut'; el.innerHTML = '<span></span><button class="b">Annulla</button><i class="upb"></i>';
  el.firstChild.textContent = txt; el.querySelector('.upb').style.animationDuration = ms + 'ms'; $('utoast').append(el); void el.offsetWidth; el.classList.add('show');
  let fin = false; const end = () => { fin = true; clearTimeout(tm); el.classList.remove('show'); setTimeout(() => el.remove(), 200); };
  const tm = setTimeout(() => { if (!fin) { end(); commit(); } }, ms);
  el.querySelector('.b').onclick = () => { if (fin) return; end(); if (cancel) cancel(); };
}
function menu(e, list) {
  const m = $('ctx'); m.innerHTML = '';
  list.forEach(([t, fn, hr]) => { if (hr) m.append(document.createElement('hr')); const d = document.createElement('div'); d.textContent = t; d.onclick = () => { m.style.display = 'none'; fn(); }; m.append(d); });
  m.style.display = 'block'; m.style.left = Math.min(e.clientX, innerWidth - 170) + 'px'; m.style.top = Math.max(4, Math.min(e.clientY, innerHeight - m.offsetHeight - 8)) + 'px';
}
addEventListener('pointerdown', e => { if (!e.target.closest('#ctx')) $('ctx').style.display = 'none'; });
function renderSaved() {
  const L = $('svl'); L.innerHTML = '';
  saved.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'tr'; d.hidden = pendS.has(s);
    const pn = document.createElement('span'); pn.className = 'pn'; pn.textContent = s.nm;
    const z = document.createElement('small'); z.textContent = s.n + '×' + s.n;
    const b = document.createElement('button'); b.className = 'ib ei'; b.title = 'Opzioni'; b.innerHTML = '<i class="ic i-pts"></i>';
    b.onclick = e => { e.stopPropagation(); menu(e, [
      ['Rinomina', () => renSaved(i, pn)],
      ['Sovrascrivi', () => { const na = { nm: s.nm, n: S.n, a: curMan() }; toast('«' + s.nm + '» sovrascritta', () => { const k = saved.indexOf(s); if (k >= 0) { saved[k] = na; storeSaved(); renderSaved(); } }); }],
      ['Elimina', () => { pendS.add(s); renderSaved(); toast('«' + s.nm + '» eliminata', () => { const k = saved.indexOf(s); if (k >= 0) saved.splice(k, 1); pendS.delete(s); storeSaved(); renderSaved(); }, () => { pendS.delete(s); renderSaved(); }); }, 1]]); };
    d.append(pn, z, b); d.onclick = () => applySaved(s); L.append(d);
  });
}
function renSaved(i, el) {
  el.contentEditable = true; el.focus(); getSelection().selectAllChildren(el);
  el.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); el.blur(); } };
  el.onblur = () => { el.onblur = null; const v = el.textContent.trim(); if (v && saved[i]) { saved[i].nm = v; storeSaved(); } renderSaved(); };
}
function applySaved(s) { for (let r = 0; r < S.n; r++) for (let c = 0; c < S.n; c++) setMan(r, c, s.a[(r % s.n) * 32 + (c % s.n)] || 0); push(); }
$('msv').onclick = async () => { await syncMan(); saved.push({ nm: 'Manuale ' + (++svN), n: S.n, a: curMan() }); storeSaved(); renderSaved(); err('Rotazione salvata', true); };
renderSaved();

/* scorciatoie con il pannello attivo: R = 90° orario, Maiusc+R = antiorario */
addEventListener('keydown', e => {
  const t = e.target; if (t && (t.tagName === 'SELECT' || t.isContentEditable || (t.tagName === 'INPUT' && t.type !== 'checkbox' && t.type !== 'range'))) return;
  if (e.ctrlKey || e.metaKey || e.altKey || e.key.toLowerCase() !== 'r') return;
  e.preventDefault(); rot(e.shiftKey ? -1 : 1);
});
try { if (cep && cep.registerKeyEventsInterest) cep.registerKeyEventsInterest(JSON.stringify([{ keyCode: 82 }, { keyCode: 82, shiftKey: true }])); } catch (e) {}
document.querySelectorAll('.sh').forEach(h => h.onclick = () => h.parentNode.classList.toggle('c'));

/* aggiornamento automatico: Illustrator non avvisa i pannelli quando il disegno cambia, quindi il pannello confronta
   due istantanee di seguito e ricostruisce quando restano uguali per SETTLE ms (non mentre trascini o scali). */
const GAP = 400, SETTLE = 1500;
let pending = null, changedAt = 0;
(async function watch() {
  try {
    if (S.live && name && !busy) {
      const r = await call('tw_sig', name);
      if (r.ok && !busy) {
        if (r.sig === lastSig) pending = null;
        else {
          const now = Date.now();
          if (pending !== r.sig) { pending = r.sig; changedAt = now; }
          else if (now - changedAt >= SETTLE) {
            const first = lastSig === ''; lastSig = r.sig; pending = null;
            if (!(first && hasOut)) generate(true);   /* aprendo un documento con un pattern già fatto: non lo tocca */
          }
        }
      }
    }
  } catch (e) {}
  setTimeout(watch, GAP);
})();
addEventListener('focus', () => { syncMan(); });

(async function boot() {
  if (cep) {                             /* carica lo script di Illustrator se serve */
    const t = await ev('typeof tw_ping');
    if (t !== 'function') { const p = decodeURI(cep.getSystemPath('extension')).replace(/^file:\/\//, ''); await ev('$.evalFile(File("' + p + '/host.jsx"))'); }
  }
  ui(); await refresh();
})();
})();
