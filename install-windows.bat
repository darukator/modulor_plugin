@echo off
setlocal
rem Modulor - pannello per Illustrator: installazione per Windows
set "DEST=%APPDATA%\Adobe\CEP\extensions\Modulor"
set "OLD=%APPDATA%\Adobe\CEP\extensions\Tilework"

rem --- 0. la vecchia versione (Tilework) ha lo stesso identificativo: va tolta
if exist "%OLD%\" rmdir /S /Q "%OLD%"

rem --- 1. il pannello (per utente, non servono permessi di amministratore)
mkdir "%DEST%\CSXS" 2>nul
copy /Y "%~dp0CSXS\manifest.xml" "%DEST%\CSXS\" >nul
copy /Y "%~dp0index.html" "%DEST%\" >nul
copy /Y "%~dp0main.js" "%DEST%\" >nul
copy /Y "%~dp0host.jsx" "%DEST%\" >nul
for %%v in (9 10 11 12 13) do reg add "HKCU\Software\Adobe\CSXS.%%v" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
echo Pannello installato in: %DEST%

rem --- 2. i due script per le scorciatoie, copiati in ogni cartella Scripts di Illustrator trovata
rem     (Programmi richiede i permessi di amministratore: clic destro su questo file > Esegui come amministratore)
set "FOUND=0"
set "DENIED=0"
for /d %%A in ("%ProgramFiles%\Adobe\Adobe Illustrator*") do (
  for /d %%L in ("%%A\Presets\*") do (
    if exist "%%L\Scripts\" (
      del /Q "%%L\Scripts\Tilework Rotate 90 CW.jsx" "%%L\Scripts\Tilework Rotate 90 CCW.jsx" 2>nul
      copy /Y "%~dp0Scripts\*.jsx" "%%L\Scripts\" >nul 2>nul
      if errorlevel 1 (set "DENIED=1") else (set "FOUND=1")
    )
  )
)
if "%FOUND%"=="1" echo Script per le scorciatoie installati: File ^> Script ^> Modulor Ruota 90 orario / antiorario
if "%FOUND%"=="0" if "%DENIED%"=="1" echo Non ho potuto copiare gli script senza permessi di amministratore. Esegui questo file come amministratore, oppure copia tu i due file della cartella Scripts.
if "%FOUND%"=="0" if "%DENIED%"=="0" echo Nessuna cartella Scripts di Illustrator trovata. Copia tu i due file della cartella Scripts in Presets\la tua lingua\Scripts di Illustrator.

echo.
echo Chiudi e riapri Illustrator, poi apri Finestra ^> Estensioni ^> Modulor.
pause
