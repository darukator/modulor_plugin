# Modulor

**Plugin per Adobe Illustrator**

Modulor è un plugin per creare e gestire moduli e pattern in Adobe Illustrator.

- **Autore:** Tobias Ribisch
- **Codice sorgente:** [darukator/modulor_plugin](https://github.com/darukator/modulor_plugin)

---

## Indice

- [Installazione](#installazione)
- [Utilizzo](#utilizzo)
- [Rotazione](#rotazione)
  - [Preset](#preset)
  - [Multi](#multi)
  - [Manuale](#manuale)
- [Scorciatoie per la rotazione manuale](#scorciatoie-per-la-rotazione-manuale)
- [Note](#note)

---

## Installazione

1. **macOS:** fai doppio clic su `install-mac.command`.
   - Se il file è bloccato, fai clic destro e seleziona **Apri**.
2. **Windows:** fai doppio clic su `install-windows.bat`.
3. Chiudi e riapri Illustrator.
4. Apri **Finestra → Estensioni → Modulor**.

> [!NOTE]
> L'installazione copia il pannello nella cartella CEP e attiva `PlayerDebugMode` (necessario per i pannelli non firmati).

### Installazione degli script per le scorciatoie

Gli script per le scorciatoie vanno copiati nella cartella `Scripts` di Illustrator.

Su Windows, esegui `install-windows.bat` come amministratore (**clic destro → Esegui come amministratore**). Il pannello viene comunque installato anche senza questo passaggio.

---

## Utilizzo

### Modulo attivo

- Il menu in alto permette di scegliere il modulo su cui lavorare.
- La freccia circolare accanto al menu aggiorna l'elenco.
- Il pulsante **X** elimina il modulo.

### Nuovo modulo

- Crea `modulo N` e, a destra, il quadrato del pattern.
- Il riquadro accanto al pulsante indica la misura del nuovo modulo in punti (`pt`).
- Il modulo viene riconosciuto dal quadrato, **non dal titolo**: puoi quindi cancellare o riscrivere il titolo.
- Le impostazioni sono conservate in un oggetto nascosto e bloccato chiamato `tile N - data`.
- Il nuovo modulo compare al centro della vista. Se nella zona è già presente un altro modulo, quello nuovo viene posizionato subito sotto.

### Guide

Mostra le linee guida sul quadrato del modulo. Il controllo **Suddivisione** permette di regolarne il numero usando i pulsanti `−` e `+`, oppure inserendo direttamente un valore.

### Disegno

Disegna liberamente sopra il quadrato del modulo.

- Le parti che fuoriescono dal quadrato vengono ritagliate.
- Le immagini e alcuni effetti non sono supportati.

### Griglia

Imposta il numero di celle per lato del pattern (`1–32`).

In modalità **Multi**, questo valore diventa la misura di ciascuno dei quattro moduli.

### Linee

Mostra le linee guida sul quadrato del pattern.

### Aggiornamento automatico

Il pattern si aggiorna quando il disegno nel modulo smette di cambiare per circa **1,5 secondi**.

> [!WARNING]
> La funzione non è del tutto stabile e potrebbe causare occasionali errori di rendering temporanei, senza compromettere il funzionamento del plugin.

### Aggiorna

Consente di aggiornare manualmente il pattern.

### Rimuovi

Rimuove il pattern del modulo attivo, senza eliminare il modulo.

### Applica

Crea a destra del pattern una copia unica e scollegata, con le parti esterne al modulo ritagliate.

Durante l'operazione:

- tracciati e testo vengono espansi;
- viene applicato **Elaborazione tracciati → Ritaglia**.

**Non sono supportati:** immagini, effetti e traccia.

Ogni volta che usi **Applica**, viene creato un nuovo gruppo.

---

## Rotazione

### Preset

Sono disponibili **47 preset**, suddivisi in tre categorie:

- **Classici**
- **Casuali**
- **Dispari e irregolari**

L'icona a forma di occhio mostra le anteprime.

- Per i preset casuali, ogni clic genera una nuova variazione.
- **Antiorario** inverte il senso della rotazione.

### Multi

La griglia viene divisa in quattro moduli, selezionabili tramite le frecce in alto.

- Ogni modulo può avere un preset e un senso di rotazione indipendenti.
- Selezionando un modulo, viene selezionato anche quello corrispondente nel pattern.
- La casella **Antiorario** inverte il senso di rotazione del modulo selezionato.

### Manuale

Permette di selezionare le celle direttamente nel pattern e ruotarle tramite i pulsanti oppure con le scorciatoie:

- `R` — rotazione in senso orario
- `Maiusc + R` — rotazione in senso antiorario

Le scorciatoie funzionano solo quando il pannello è attivo (selezionato).

Altri controlli:

- La freccia circolare azzera la rotazione.
- **Salva rotazione attuale** aggiunge la rotazione all'elenco.
- Fai clic su una rotazione salvata per applicarla.
- Il menu con i tre puntini permette di rinominare, sovrascrivere o eliminare una rotazione.

Le rotazioni salvate restano disponibili nel pannello per tutti i documenti.

> Ogni modalità conserva la propria rotazione quando passi da una modalità all'altra.

---

## Scorciatoie per la rotazione manuale

Le scorciatoie `R` e `Maiusc + R` funzionano quando il pannello è attivo.

Illustrator non inoltra i tasti premuti sulla tavola da disegno ai pannelli. Per usare una scorciatoia mentre fai clic sulle celle direttamente sulla tavola, configura due azioni:

1. Installa i due script (si trovano nella cartella `Modulor_Plugin/Scripts`) oppure copiali manualmente in `Presets/<lingua>/Scripts` nella cartella di Illustrator.
2. Riavvia Illustrator.
3. Apri **Finestra → Azioni** e crea una nuova azione.
4. Assegna all'azione un tasto funzione.
5. Dal menu del pannello **Azioni**, scegli **Inserisci voce di menu…**.
6. Quando la finestra è aperta, fai clic su **File → Script → Modulor Ruota 90 orario** nella barra dei menu.
7. Ripeti la procedura per la rotazione antioraria, assegnandole un altro tasto.

> [!IMPORTANT]
> L'azione deve essere in registrazione quando selezioni il comando dello script.

---

## Note

- Tutto il contenuto si trova nel livello `Modulor`.
- Il pattern è il sottolivello `tile N - output`.
- Un clic sul pattern seleziona una cella.

---

*Modulor — ideato da Tobias Ribisch.*
