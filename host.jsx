/* Modulor - script di Illustrator (ex Tilework) (ExtendScript = ES3: no let/const, arrow functions, forEach, JSON). ASCII only. */
var TW_LAYER = 'Modulor', TW_OLD_LAYER = 'Tilework';
var TW_MARGIN = 24;

function twEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r/g, '\\r').replace(/\n/g, '\\n'); }
function twJ(v) {
  var t = typeof v, i, out, k;
  if (v === null || v === undefined) return 'null';
  if (t === 'number') return isFinite(v) ? String(v) : 'null';
  if (t === 'boolean') return v ? 'true' : 'false';
  if (t === 'string') return '"' + twEsc(v) + '"';
  if (v instanceof Array) { out = []; for (i = 0; i < v.length; i++) out.push(twJ(v[i])); return '[' + out.join(',') + ']'; }
  out = []; for (k in v) { if (v.hasOwnProperty(k)) out.push('"' + k + '":' + twJ(v[k])); }
  return '{' + out.join(',') + '}';
}
function twFail(e) { return twJ({ ok: false, err: (e && e.message ? e.message : String(e)) + (e && e.line ? ' (line ' + e.line + ')' : '') }); }
function tw_ping() { return 'ok'; }
function twLabel(n) { return String(n).replace(/^tile /, 'modulo '); }

function twLayer(doc, create) {
  var l = null, prev;
  try { l = doc.layers.getByName(TW_LAYER); } catch (e) { l = null; }
  if (!l) { try { l = doc.layers.getByName(TW_OLD_LAYER); l.name = TW_LAYER; } catch (e3) { l = null; } }   /* documenti fatti con Tilework */
  if (!l && create) {
    prev = doc.activeLayer;
    l = doc.layers.add(); l.name = TW_LAYER;
    try { doc.activeLayer = prev; } catch (e2) {}
  }
  return l;
}
function twFind(coll, name) { var i; for (i = 0; i < coll.length; i++) { if (coll[i].name === name) return coll[i]; } return null; }
function twOut(l, name, create) {
  var s = null;
  try { s = l.layers.getByName(name + ' - output'); } catch (e) { s = null; }
  if (!s && create) { s = l.layers.add(); s.name = name + ' - output'; }
  return s;
}
function twRGB(r, g, b) { var c = new RGBColor(); c.red = r; c.green = g; c.blue = b; return c; }
function twDeleteSymbol(doc, n) { try { doc.symbols.getByName(n).remove(); } catch (e) {} }
function twRemoveOutput(doc, l, name) {
  var s = twOut(l, name, false);
  if (s) { try { s.locked = false; } catch (e) {} s.remove(); }
  twDeleteSymbol(doc, name + ' - symbol');
}

/* artwork that overlaps the tile square, top-level items only */
function twCollect(doc, F) {
  var res = [], i, it, b, par, nm;
  for (i = 0; i < doc.pageItems.length; i++) {
    it = doc.pageItems[i];
    try {
      par = it.parent;
      if (!par || par.typename !== 'Layer') continue;
      if (par.locked || !par.visible) continue;
      if (it.typename === 'PathItem' && it.guides) continue;
      if (it.locked || it.hidden) continue;
      nm = it.name;
      if (/^tile \d+( - .+)?$/.test(nm)) continue;
      if (par.name.indexOf(' - output') > -1) continue;
      b = it.geometricBounds;
      if (b[0] < F[2] && b[2] > F[0] && b[3] < F[1] && b[1] > F[3]) res.push(it);
    } catch (e) {}
  }
  return res;
}

/* clipped copy of the artwork -> symbol (all instances stay linked to one definition).
   A transparent square centred on the tile and big enough for any overflow keeps the symbol's
   centre on the tile centre, so instances can be placed by centre and always sit on the grid. */
function twBuildSymbol(doc, l, name, F, items) {
  var size = F[2] - F[0], cx = (F[0] + F[2]) / 2, cy = (F[1] + F[3]) / 2, h = size / 2, i, b, g, pad, clip, sym;
  for (i = 0; i < items.length; i++) {
    b = items[i].visibleBounds;
    h = Math.max(h, cx - b[0], b[2] - cx, cy - b[3], b[1] - cy);
  }
  h += 1;
  g = l.groupItems.add(); g.name = name + ' - source';
  for (i = 0; i < items.length; i++) { items[i].duplicate(g, ElementPlacement.PLACEATEND); }
  pad = g.pathItems.rectangle(cy + h, cx - h, 2 * h, 2 * h);
  pad.filled = true; pad.fillColor = twRGB(255, 255, 255); pad.stroked = false; pad.opacity = 0;
  clip = g.pathItems.rectangle(F[1], F[0], size, size);
  clip.filled = false; clip.stroked = false; clip.clipping = true;
  g.clipped = true;
  twDeleteSymbol(doc, name + ' - symbol');
  sym = doc.symbols.add(g);
  sym.name = name + ' - symbol';
  try { g.remove(); } catch (e) {}
  return sym;
}

/* guide square (+ optional grid lines) marking where the output sits: right of the tile */
function twOutGuides(l, name, F, n, showGrid) {
  var size = F[2] - F[0], ox = F[2] + TW_MARGIN, oy = F[1], i, p, x, y, nm;
  for (i = l.pathItems.length - 1; i >= 0; i--) {
    nm = l.pathItems[i].name;
    if (nm === name + ' - outgrid' || nm === name + ' - outframe') l.pathItems[i].remove();
  }
  p = l.pathItems.rectangle(oy, ox, size, size); p.filled = false; p.stroked = false; p.name = name + ' - outframe'; p.guides = true;
  if (showGrid) {
    for (i = 1; i < n; i++) {
      x = ox + size * i / n; y = oy - size * i / n;
      p = l.pathItems.add(); p.setEntirePath([[x, oy], [x, oy - size]]); p.filled = false; p.name = name + ' - outgrid'; p.guides = true;
      p = l.pathItems.add(); p.setEntirePath([[ox, y], [ox + size, y]]); p.filled = false; p.name = name + ' - outgrid'; p.guides = true;
    }
  }
}

/* signature of everything that makes up the tile artwork (for live update) */
function twCol(c, on) {
  if (!on || !c) return '-';
  if (c.typename === 'RGBColor') return c.red + ',' + c.green + ',' + c.blue;
  if (c.typename === 'CMYKColor') return c.cyan + ',' + c.magenta + ',' + c.yellow + ',' + c.black;
  if (c.typename === 'GrayColor') return String(c.gray);
  return c.typename;
}
function twItemSig(it) {
  var b = it.visibleBounds, s = it.typename + ':' + b[0].toFixed(2) + ',' + b[1].toFixed(2) + ',' + b[2].toFixed(2) + ',' + b[3].toFixed(2) + ':' + it.opacity, k, a, h = 0, n;
  try {
    if (it.typename === 'PathItem') {
      n = it.pathPoints.length;
      if (n > 300) n = 300;
      for (k = 0; k < n; k++) { a = it.pathPoints[k].anchor; h += a[0] * (k + 1) + a[1] * 3 * (k + 2); }
      s += ':' + it.pathPoints.length + ':' + h.toFixed(2) + ':' + twCol(it.fillColor, it.filled) + ':' + twCol(it.strokeColor, it.stroked) + ':' + it.strokeWidth;
    } else if (it.typename === 'GroupItem') { s += ':' + it.pageItems.length; }
  } catch (e) {}
  return s;
}

/* a real, cut copy of the tile artwork: strokes/text outlined, then Pathfinder > Crop against the tile square.
   Falls back to a clipping mask when the artwork has things Crop can't handle (images, effects, ...). */
function twPad(g, name, cx, cy, h) {
  var pad = g.pathItems.rectangle(cy + h, cx - h, 2 * h, 2 * h);
  pad.filled = true; pad.fillColor = twRGB(255, 255, 255); pad.stroked = false; pad.opacity = 0; pad.name = name + ' - pad';
  return pad;
}
function twDropPad(c, name) {
  var i, p;
  for (i = c.pathItems.length - 1; i >= 0; i--) { p = c.pathItems[i]; if (p.name === name + ' - pad') p.remove(); }
}
function twMakeCut(doc, l, name, F, items) {
  var size = F[2] - F[0], cx = (F[0] + F[2]) / 2, cy = (F[1] + F[3]) / 2, h = size / 2, i, b, g, rect, res, bad, cut, clip;
  g = l.groupItems.add(); g.name = name + ' - cut';
  for (i = 0; i < items.length; i++) { items[i].duplicate(g, ElementPlacement.PLACEATEND); }
  bad = g.rasterItems.length + g.placedItems.length + g.meshItems.length + g.pluginItems.length + g.symbolItems.length + g.nonNativeItems.length;
  if (!bad) {
    try {
      for (i = g.textFrames.length - 1; i >= 0; i--) { g.textFrames[i].createOutline(); }
      doc.selection = [g]; app.executeMenuCommand('outline');
      rect = g.pathItems.rectangle(F[1], F[0], size, size);
      rect.filled = true; rect.fillColor = twRGB(255, 255, 255); rect.stroked = false; rect.name = name + ' - cutshape';
      doc.selection = [g];
      app.executeMenuCommand('Live Pathfinder Crop');
      app.executeMenuCommand('expandStyle');
      if (!doc.selection || !doc.selection.length) throw new Error('crop produced nothing');
      res = doc.selection[0]; b = res.geometricBounds;
      if (b[0] < F[0] - 0.5 || b[1] > F[1] + 0.5 || b[2] > F[2] + 0.5 || b[3] < F[3] - 0.5) throw new Error('crop did not cut');
      cut = l.groupItems.add(); cut.name = name + ' - cut';
      res.move(cut, ElementPlacement.PLACEATEND);
      twPad(cut, name, cx, cy, h);
      doc.selection = null;
      return { group: cut, mode: 'cut' };
    } catch (e) { doc.selection = null; }
  }
  for (i = l.groupItems.length - 1; i >= 0; i--) { if (l.groupItems[i].name === name + ' - cut') l.groupItems[i].remove(); }
  for (i = 0; i < items.length; i++) {
    b = items[i].visibleBounds;
    h = Math.max(h, cx - b[0], b[2] - cx, cy - b[3], b[1] - cy);
  }
  h += 1;
  g = l.groupItems.add(); g.name = name + ' - cut';
  for (i = 0; i < items.length; i++) { items[i].duplicate(g, ElementPlacement.PLACEATEND); }
  twPad(g, name, cx, cy, h);
  clip = g.pathItems.rectangle(F[1], F[0], size, size);
  clip.filled = false; clip.stroked = false; clip.clipping = true;
  g.clipped = true;
  return { group: g, mode: 'mask' };
}

/* bake a real (unlinked) pattern next to the live output; the live output is left alone */
function tw_apply(name, n, rotsStr) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, true), f = twFind(l.pathItems, name + ' - frame');
    if (!f) return twJ({ ok: false, err: 'Quadrato del modulo non trovato.' });
    var F = f.geometricBounds, size = F[2] - F[0], items = twCollect(doc, F), i, j, k, c, w, h, cut, pat, count = 0, prev = doc.activeLayer;
    if (items.length === 0) return twJ({ ok: false, err: 'Niente dentro ' + twLabel(name) + ': prima disegna qualcosa sopra il quadrato.' });
    for (i = 0; i < l.groupItems.length; i++) { if (l.groupItems[i].name.indexOf(name + ' - pattern') === 0) count++; }
    cut = twMakeCut(doc, l, name, F, items);
    var rots = rotsStr.split(','), cell = size / n, pct = 100 / n, ox = F[2] + TW_MARGIN + (count + 1) * (size + TW_MARGIN), oy = F[1];
    pat = l.groupItems.add(); pat.name = name + ' - pattern' + (count ? ' ' + (count + 1) : '');
    for (i = 0; i < n; i++) {
      for (j = 0; j < n; j++) {
        k = parseInt(rots[i * n + j], 10) || 0;
        c = cut.group.duplicate(pat, ElementPlacement.PLACEATEND);
        c.resize(pct, pct, true, true, true, true, pct, Transformation.CENTER);
        w = c.width; h = c.height;
        c.position = [ox + (j + 0.5) * cell - w / 2, oy - (i + 0.5) * cell + h / 2];
        if (k) c.rotate(-90 * k, true, true, true, true, Transformation.CENTER);
        twDropPad(c, name);
      }
    }
    cut.group.remove();
    try { doc.activeLayer = prev; } catch (e4) {}
    doc.selection = [pat];
    app.redraw();
    return twJ({ ok: true, mode: cut.mode });
  } catch (e) { return twFail(e); }
}

/* a tile's state lives on a hidden, locked, unpainted 1pt square - the visible title is only decoration */
function twData(l, name) { return twFind(l.pathItems, name + ' - data'); }
function twSetData(l, name, state, F) {
  var d = twData(l, name);
  if (!d) { d = l.pathItems.rectangle(F[1], F[0], 1, 1); d.filled = false; d.stroked = false; d.name = name + ' - data'; }
  else { try { d.locked = false; } catch (e) {} }
  d.note = state;
  try { d.locked = true; } catch (e2) {}
}

function tw_list() {
  try {
    if (app.documents.length === 0) return twJ({ ok: false, err: 'Apri prima un documento.' });
    var doc = app.activeDocument, l = twLayer(doc, false), tiles = [], i, m, nm, d, lab, st;
    if (l) {
      for (i = 0; i < l.pathItems.length; i++) {
        m = /^(tile \d+) - frame$/.exec(l.pathItems[i].name);
        if (!m) continue;
        nm = m[1]; d = twData(l, nm); st = d ? d.note : '';
        if (!st) { lab = twFind(l.textFrames, nm); if (lab) st = lab.note; }    /* older versions kept the state in the title */
        tiles.push({ name: nm, state: st, out: !!twOut(l, nm, false) });
      }
    }
    tiles.sort(function (a, b) { return parseInt(a.name.substr(5), 10) - parseInt(b.name.substr(5), 10); });
    return twJ({ ok: true, tiles: tiles });
  } catch (e) { return twFail(e); }
}

/* where an existing tile (square + label + output + applied patterns) sits, so a new tile never lands on it */
function twUnion(a, b) { if (!a) return b.slice(); return [Math.min(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2]), Math.min(a[3], b[3])]; }
function twFootprints(l) {
  var map = {}, key, i, m, it, res = [];
  for (i = 0; i < l.pathItems.length; i++) { it = l.pathItems[i]; m = /^(tile \d+) - (frame|outframe)$/.exec(it.name); if (m) map[m[1]] = twUnion(map[m[1]], it.geometricBounds); }
  for (i = 0; i < l.groupItems.length; i++) { it = l.groupItems[i]; m = /^(tile \d+) - pattern/.exec(it.name); if (m) map[m[1]] = twUnion(map[m[1]], it.geometricBounds); }
  for (i = 0; i < l.textFrames.length; i++) { it = l.textFrames[i]; m = /^(tile \d+)$/.exec(it.name); if (m) map[m[1]] = twUnion(map[m[1]], it.geometricBounds); }
  for (key in map) { if (map.hasOwnProperty(key)) res.push(map[key]); }
  return res;
}
function twOverlap(a, b, gap) { return a[0] < b[2] + gap && a[2] > b[0] - gap && a[3] < b[1] + gap && a[1] > b[3] - gap; }
/* top edge for a new tile: as asked if free, otherwise just below whatever it would overlap */
function twFreeTop(l, left, top, size) {
  var fps = twFootprints(l), g, i, fp, hit;
  for (g = 0; g < 60; g++) {
    fp = [left, top + 16, left + size + TW_MARGIN + size, top - size];
    hit = null;
    for (i = 0; i < fps.length; i++) { if (twOverlap(fp, fps[i], TW_MARGIN) && (!hit || fps[i][3] < hit[3])) hit = fps[i]; }
    if (!hit) break;
    top = hit[3] - TW_MARGIN - 16;
  }
  return top;
}

function tw_newTile(size, state, n, grid) {
  try {
    if (app.documents.length === 0) return twJ({ ok: false, err: 'Apri prima un documento.' });
    var doc = app.activeDocument, l = twLayer(doc, true), max = 0, i, m, name, c, half, f, t, top;
    for (i = 0; i < l.pathItems.length; i++) {
      m = /^tile (\d+) - frame$/.exec(l.pathItems[i].name);
      if (m && parseInt(m[1], 10) > max) max = parseInt(m[1], 10);
    }
    for (i = 0; i < l.textFrames.length; i++) {
      m = /^tile (\d+)$/.exec(l.textFrames[i].name);
      if (m && parseInt(m[1], 10) > max) max = parseInt(m[1], 10);
    }
    name = 'tile ' + (max + 1);
    c = doc.views[0].centerPoint; half = size / 2;
    top = twFreeTop(l, c[0] - half, c[1] + half, size);
    f = l.pathItems.rectangle(top, c[0] - half, size, size);
    f.filled = false; f.stroked = false;
    f.name = name + ' - frame';
    f.guides = true;                       /* square edges behave like guides */
    t = l.textFrames.add();                /* cosmetic title: delete or edit it freely */
    t.contents = twLabel(name); t.name = name;
    t.textRange.characterAttributes.size = 10;
    t.textRange.characterAttributes.fillColor = twRGB(0, 150, 200);
    t.position = [c[0] - half, top + 16];
    twSetData(l, name, state, [c[0] - half, top, c[0] + half, top - size]);
    twOutGuides(l, name, [c[0] - half, top, c[0] + half, top - size], n, grid);
    app.redraw();
    return twJ({ ok: true, name: name });
  } catch (e) { return twFail(e); }
}

function tw_setState(name, state) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, false), f;
    if (!l) return twJ({ ok: false });
    f = twFind(l.pathItems, name + ' - frame');
    if (!f) return twJ({ ok: false, err: 'Quadrato del modulo non trovato.' });
    twSetData(l, name, state, f.geometricBounds);
    return twJ({ ok: true });
  } catch (e) { return twFail(e); }
}

function tw_grid(name, on, n) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, true), f = twFind(l.pathItems, name + ' - frame'), i, p, b, L, T, R, B, x, y;
    if (!f) return twJ({ ok: false, err: 'Quadrato del modulo non trovato.' });
    for (i = l.pathItems.length - 1; i >= 0; i--) { if (l.pathItems[i].name === name + ' - grid') l.pathItems[i].remove(); }
    if (on) {
      b = f.geometricBounds; L = b[0]; T = b[1]; R = b[2]; B = b[3];
      for (i = 1; i < n; i++) {
        x = L + (R - L) * i / n; y = T - (T - B) * i / n;
        p = l.pathItems.add(); p.setEntirePath([[x, T], [x, B]]); p.filled = false; p.name = name + ' - grid'; p.guides = true;
        p = l.pathItems.add(); p.setEntirePath([[L, y], [R, y]]); p.filled = false; p.name = name + ' - grid'; p.guides = true;
      }
    }
    app.redraw();
    return twJ({ ok: true });
  } catch (e) { return twFail(e); }
}

/* unico punto che posiziona una cella: stesso risultato per Aggiorna e per il cambio di preset */
function twPlace(s, sym, i, j, k, cell, pct, ox, oy) {
  var si = s.symbolItems.add(sym);
  si.resize(pct, pct, true, true, true, true, pct, Transformation.CENTER);
  si.position = [ox + (j + 0.5) * cell - si.width / 2, oy - (i + 0.5) * cell + si.height / 2];
  if (k) si.rotate(-90 * k, true, true, true, true, Transformation.CENTER);
  return si;
}
function twTouch(it) {
  var i, x;
  try {
    x = it.visibleBounds; x = it.opacity;
    if (it.typename === 'PathItem') {
      for (i = 0; i < it.pathPoints.length; i++) x = it.pathPoints[i].anchor;
      x = it.filled; x = it.fillColor; x = it.stroked; x = it.strokeColor; x = it.strokeWidth;
    } else if (it.typename === 'GroupItem') { for (i = 0; i < it.pageItems.length; i++) twTouch(it.pageItems[i]); }
    else if (it.typename === 'CompoundPathItem') { for (i = 0; i < it.pathItems.length; i++) twTouch(it.pathItems[i]); }
  } catch (e) {}
}
function tw_heal(name) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, false), f = l ? twFind(l.pathItems, name + ' - frame') : null, sel = doc.selection, items = [], i;
    if (f) items = twCollect(doc, f.geometricBounds);
    if (sel instanceof Array) items = items.concat(sel);
    for (i = 0; i < items.length; i++) twTouch(items[i]);
    app.redraw();
    return twJ({ ok: true });
  } catch (e) { return twFail(e); }
}
function tw_generate(name, n, rotsStr, grid) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, true), f = twFind(l.pathItems, name + ' - frame');
    if (!f) return twJ({ ok: false, err: 'Quadrato del modulo non trovato.' });
    var F = f.geometricBounds, size = F[2] - F[0], items = twCollect(doc, F), i, j, k, si, sym, s, prev, w, h;
    if (items.length === 0) return twJ({ ok: false, err: 'Niente dentro ' + twLabel(name) + ': prima disegna qualcosa sopra il quadrato.' });
    prev = doc.activeLayer;
    twRemoveOutput(doc, l, name);
    sym = twBuildSymbol(doc, l, name, F, items);
    var rots = rotsStr.split(','), cell = size / n, pct = 100 / n, ox = F[2] + TW_MARGIN, oy = F[1];
    s = twOut(l, name, true);
    for (i = 0; i < n; i++) {
      for (j = 0; j < n; j++) {
        k = parseInt(rots[i * n + j], 10) || 0;
        si = twPlace(s, sym, i, j, k, cell, pct, ox, oy);
        si.name = 'r' + i + 'c' + j + 'k' + k;
      }
    }
    twOutGuides(l, name, F, n, grid);
    try { doc.activeLayer = prev; } catch (e4) {}
    app.redraw();
    return twJ({ ok: true, count: n * n });
  } catch (e) { return twFail(e); }
}

function tw_outGrid(name, on, n) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, true), f = twFind(l.pathItems, name + ' - frame');
    if (!f) return twJ({ ok: false, err: 'Quadrato del modulo non trovato.' });
    twOutGuides(l, name, f.geometricBounds, n, on);
    app.redraw();
    return twJ({ ok: true });
  } catch (e) { return twFail(e); }
}

function tw_sig(name) {
  try {
    if (app.documents.length === 0) return twJ({ ok: false });
    var doc = app.activeDocument, l = twLayer(doc, false), f, F, items, i, s;
    if (!l) return twJ({ ok: false });
    f = twFind(l.pathItems, name + ' - frame');
    if (!f) return twJ({ ok: false });
    F = f.geometricBounds; items = twCollect(doc, F); s = [F.join(',')];
    for (i = 0; i < items.length; i++) s.push(twItemSig(items[i]));
    return twJ({ ok: true, sig: s.join('|'), count: items.length });
  } catch (e) { return twFail(e); }
}

/* current rotation of every output tile, row by row (so rotations done outside the panel are not lost) */
function tw_readRots(name) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, false), s, n, ks = [], i, m, idx;
    if (!l) return twJ({ ok: false });
    s = twOut(l, name, false);
    if (!s) return twJ({ ok: false });
    n = Math.round(Math.sqrt(s.symbolItems.length));
    for (i = 0; i < n * n; i++) ks.push('0');
    for (i = 0; i < s.symbolItems.length; i++) {
      m = /^r(\d+)c(\d+)k(\d)$/.exec(s.symbolItems[i].name);
      if (!m) continue;
      idx = parseInt(m[1], 10) * n + parseInt(m[2], 10);
      if (idx < n * n) ks[idx] = m[3];
    }
    return twJ({ ok: true, n: n, ks: ks.join('') });
  } catch (e) { return twFail(e); }
}

/* re-rotate the existing instances (fast path, no rebuild) */
function tw_setRots(name, n, rotsStr) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, true), s = twOut(l, name, false), rots, i, si, m, idx, cur, want, d;
    if (!s) return twJ({ ok: false, has: false });
    if (s.symbolItems.length !== n * n) return twJ({ ok: false, has: true });
    rots = rotsStr.split(',');
    var f = twFind(l.pathItems, name + ' - frame'); if (!f) return twJ({ ok: false, has: true });
    var F = f.geometricBounds, cell = (F[2] - F[0]) / n, all = [], nu;
    for (i = 0; i < s.symbolItems.length; i++) all.push(s.symbolItems[i]);
    for (i = 0; i < all.length; i++) {
      si = all[i];
      m = /^r(\d+)c(\d+)k(\d)$/.exec(si.name);
      if (!m) continue;
      idx = parseInt(m[1], 10) * n + parseInt(m[2], 10);
      cur = parseInt(m[3], 10); want = parseInt(rots[idx], 10) || 0;
      d = (want - cur + 4) % 4;
      if (d) {
        nu = twPlace(s, si.symbol, +m[1], +m[2], want, cell, 100 / n, F[2] + TW_MARGIN, F[1]);
        nu.name = 'r' + m[1] + 'c' + m[2] + 'k' + want; si.remove();
      }
    }
    app.redraw();
    return twJ({ ok: true });
  } catch (e) { return twFail(e); }
}

/* manual mode: rotate the selected output tiles by d quarter turns (+1 clockwise) */
function tw_rotSel(d) {
  try {
    var doc = app.activeDocument, sel = doc.selection, i, si, m, k, res = [], t;
    if (!sel || !sel.length) return twJ({ ok: false, err: 'Seleziona prima una o pi\u00f9 celle del pattern.' });
    for (i = 0; i < sel.length; i++) {
      si = sel[i];
      if (si.typename !== 'SymbolItem') continue;
      m = /^r(\d+)c(\d+)k(\d)$/.exec(si.name);
      t = /^(tile \d+) - output$/.exec(si.parent.name);
      if (!m || !t) continue;
      var b0 = si.geometricBounds;
      si.rotate(-90 * d, true, true, true, true, Transformation.CENTER);
      var b1 = si.geometricBounds;
      si.translate((b0[0] + b0[2] - b1[0] - b1[2]) / 2, (b0[1] + b0[3] - b1[1] - b1[3]) / 2);
      k = ((parseInt(m[3], 10) + d) % 4 + 4) % 4;
      si.name = 'r' + m[1] + 'c' + m[2] + 'k' + k;
      res.push({ tile: t[1], r: parseInt(m[1], 10), c: parseInt(m[2], 10), k: k });
    }
    if (!res.length) return twJ({ ok: false, err: 'Nella selezione non ci sono celle del pattern.' });
    app.redraw();
    return twJ({ ok: true, changes: res });
  } catch (e) { return twFail(e); }
}

function tw_selectModule(name, j, mm) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, true), s = twOut(l, name, false), sel = [], i, m, r, c;
    mm = mm || 4;
    if (!s) return twJ({ ok: false, err: 'Genera prima il pattern.' });
    for (i = 0; i < s.symbolItems.length; i++) {
      m = /^r(\d+)c(\d+)k/.exec(s.symbolItems[i].name);
      if (!m) continue;
      r = parseInt(m[1], 10); c = parseInt(m[2], 10);
      if (((r >= mm ? 2 : 0) + (c >= mm ? 1 : 0)) === j) sel.push(s.symbolItems[i]);
    }
    doc.selection = sel;
    app.redraw();
    return twJ({ ok: true });
  } catch (e) { return twFail(e); }
}

function tw_removeOutput(name) {
  try { var doc = app.activeDocument; twRemoveOutput(doc, twLayer(doc, true), name); app.redraw(); return twJ({ ok: true }); } catch (e) { return twFail(e); }
}

function tw_deleteTile(name) {
  try {
    var doc = app.activeDocument, l = twLayer(doc, true), i, tf, f;
    twRemoveOutput(doc, l, name);
    for (i = l.pathItems.length - 1; i >= 0; i--) {
      if (/ - (grid|outgrid|outframe)$/.test(l.pathItems[i].name) && l.pathItems[i].name.indexOf(name + ' - ') === 0) l.pathItems[i].remove();
    }
    f = twFind(l.pathItems, name + ' - frame'); if (f) f.remove();
    tf = twFind(l.textFrames, name); if (tf) tf.remove();
    tf = twData(l, name); if (tf) { try { tf.locked = false; } catch (e5) {} tf.remove(); }
    app.redraw();
    return twJ({ ok: true });
  } catch (e) { return twFail(e); }
}
