#!/bin/bash
# Modulor - pannello per Illustrator: installazione per macOS
cd "$(dirname "$0")"
BASE="$HOME/Library/Application Support/Adobe/CEP/extensions"
DEST="$BASE/Modulor"
rm -rf "$BASE/Tilework"   # la vecchia versione ha lo stesso identificativo
mkdir -p "$DEST/CSXS"
cp -f CSXS/manifest.xml "$DEST/CSXS/" && cp -f index.html main.js host.jsx "$DEST/"
for v in 9 10 11 12 13; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
echo "Pannello installato in: $DEST"
FOUND=0
for S in /Applications/Adobe\ Illustrator*/Presets.localized/*/Scripts /Applications/Adobe\ Illustrator*/Presets/*/Scripts; do
  [ -d "$S" ] || continue
  rm -f "$S/Tilework Rotate 90 CW.jsx" "$S/Tilework Rotate 90 CCW.jsx" 2>/dev/null
  cp -f Scripts/*.jsx "$S/" 2>/dev/null && FOUND=1
done
if [ "$FOUND" = "1" ]; then echo "Script per le scorciatoie installati: File > Script > Modulor Ruota 90 orario / antiorario"
else echo "Script per le scorciatoie non copiati: copia tu i file della cartella Scripts nella cartella Presets/<lingua>/Scripts di Illustrator."; fi
echo "Chiudi e riapri Illustrator, poi apri Finestra > Estensioni > Modulor."
