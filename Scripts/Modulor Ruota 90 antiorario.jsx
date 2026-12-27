// Modulor: ruota di 90 gradi in senso antiorario le celle del pattern selezionate (modalita Manuale del pannello)
(function () {
  var d = -1, sel, i, si, m, k;
  if (app.documents.length === 0) return;
  sel = app.activeDocument.selection;
  if (!sel || !sel.length) return;
  for (i = 0; i < sel.length; i++) {
    si = sel[i];
    if (si.typename !== 'SymbolItem') continue;
    m = /^r(\d+)c(\d+)k(\d)$/.exec(si.name);
    if (!m) continue;
    si.rotate(-90 * d, true, true, true, true, Transformation.CENTER);
    k = ((parseInt(m[3], 10) + d) % 4 + 4) % 4;
    si.name = 'r' + m[1] + 'c' + m[2] + 'k' + k;
  }
  app.redraw();
})();
