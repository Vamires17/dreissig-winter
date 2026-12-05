# Übergabe an Claude Code

> **Stand:** 05.12.2026 · **Erste spielbare Version mit Look** (Spec 1.4, Schritte 1–9 umgesetzt; Style Guide „Ruß & Radierung“ umgesetzt). Nächster Schritt: **Schritt 10 – selbst spielen, Spaß-Gate**.

## Status
| Bereich | Stand |
|---|---|
| Spiellogik (Schritte 1–7) | ✅ Daten, Wirtschaft, Karte, Trupps, Kampf, Ereignisse, Rundenauflösung |
| UI (Schritt 8) | ✅ Graybox im Browser, Tooltips, Rundenbericht, Kampf-Prognose |
| Verifikation (Schritt 9) | ✅ 3 Szenarien mit Screenshots, Konsolen-Check, Debug-Panel, Raster |
| Look | ✅ Style Guide „Ruß & Radierung“: Landtafel-Karte, Almanach-Kopf, Musterrolle, Flugblatt-Dialoge; 19 Illustrationen (7 Regionen, 8 Porträts, 4 Kampfbilder) via `npm run fetch:art` → `public/assets/art`. Ereignisse ohne Bild (nur Holzschnitt-Rahmen). |
| Tests | ✅ `npm run typecheck`, `npm test` (181), `npm run test:e2e` (5) |
| Simulation | ✅ passiv 62 %, gierig 30 %, ausgewogen 79 % (200 Partien, Zielkorridor erreicht) → `docs/playtest/sim-2026-12-01.md` |
| Anachronismus-Prüfung | ✅ keine Treffer |
| GitHub | ✅ öffentlich: https://github.com/Vamires17/dreissig-winter |
| Test-Link | https://vamires17.github.io/dreissig-winter/ (GitHub Pages, baut bei jedem Push auf `main`) |
| Markenprüfung „Dreißig Winter“ | ⏳ vor dem ersten Devlog |

## Offen in der Spec (Abschnitt 6)
- Eine komplette Partie von Hand im Browser spielen (Bots schaffen es, ein Mensch noch nicht geprüft).
- Test-Link nach dem Deploy mit Bildern prüfen.
- Bilder für Ereignisse (8) und die Heimat-Region fehlen noch.

## Nächste Schritte
1. **Selbst 3 Partien spielen** (Test-Link oder `npm run dev`). Notizen in `docs/playtest/open.md` (Format: Datum · Seed · Beobachtung · Vorschlag). Der Seed steht im Partieende-Dialog und mit `?dev=1` im Debug-Panel.
2. **2–3 Testspieler** je eine Partie spielen lassen (Link schicken).
3. **Spaß-Gate** (Spec, Abschnitt 7) auswerten → ADR 0002 (Engine) und Entscheidung über Phase 2.
4. Danach Balancing anhand der Notizen: nur Werte in `data/` ändern, dann `npm run sim`.

## Prompt für die nächste Claude-Code-Session (nach den Playtests)
> Lies CLAUDE.md, docs/NEXT.md und docs/playtest/open.md. Sortiere die Playtest-Notizen nach Wirkung und Aufwand und schlage Änderungen vor: zuerst Werte in data/, dann UI-Klarheit, dann Mechanik. Ändere nichts, bevor ich den Plan freigegeben habe. Nach Änderungen: typecheck, Tests, Simulation (Zielkorridor) und Anachronismus-Prüfung laufen lassen und docs/NEXT.md aktualisieren.

## Bedienung (Kurzfassung)
- **Siedlung:** Leute auf Feld, Holz, Bau verteilen. Bau beginnen, dann Bauarbeiter einteilen. Brennholz-Anteil vor dem Winter erhöhen.
- **Trupps:** Anführer und Größe wählen, ausrücken. Ziehen (auf der Heerstraße bis zu 2 Regionen), erkunden, sammeln, sichern, heimkehren. Ein Befehl pro Runde.
- **Debug:** `?dev=1` an die Adresse hängen. `?seed=42` für eine reproduzierbare Partie.
