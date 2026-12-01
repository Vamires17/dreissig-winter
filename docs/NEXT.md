# Übergabe an Claude Code

> **Stand:** 01.12.2026 · Phase 0 erledigt (Gerüst, Tests grün). Nächster Schritt: **Spec-Schritt 1**.

## Status
| Bereich | Stand |
|---|---|
| Phase 0 | ✅ Vite + React + TS (strict), Vitest, Playwright, zod, Rng, EventBus, GameState, Pages-Workflow |
| Tests | ✅ `npm run typecheck`, `npm test` (12), `npm run test:e2e` (1) grün am 30.11.2026 |
| Offene Designfragen | ✅ alle entschieden (Spec 1.4, Abschnitt 9) |
| Plausibilität 1635 | ✅ geprüft (Konzept 11.1) |
| GitHub-Repo + Pages | ⏳ noch anzulegen (siehe unten) |
| Markenprüfung „Dreißig Winter“ | ⏳ vor dem ersten Devlog |

## Einmalig einrichten (Windows, PowerShell im Projektordner)
```powershell
npm install
npx playwright install chromium
npm run typecheck; npm test; npm run test:e2e
```
GitHub (falls `gh` installiert und angemeldet):
```powershell
gh repo create dreissig-winter --private --source . --remote origin --push
```
Danach im Repo unter *Settings → Pages → Source* „GitHub Actions“ wählen.
*Hinweis: GitHub Pages für private Repos braucht je nach GitHub-Plan ein Bezahl-Abo. Sonst das Repo öffentlich machen oder für Tests zunächst lokal spielen.*

## Claude Code starten
```powershell
claude
```

## Prompt für Spec-Schritt 1 (in Claude Code einfügen)
> Lies CLAUDE.md, docs/NEXT.md, docs/specs/strategy-mvp.md und docs/Konzept-Dreissigjaehriger-Krieg.md (nur als Hintergrund, nicht umsetzen). Prüfe zuerst, ob `npm run typecheck`, `npm test` und `npm run test:e2e` grün sind. Setze dann nur Schritt 1 aus Abschnitt 8 der Spec um: zod-Schemas in src/core/schemas/ für alle Regeldateien und Datentypen aus Abschnitt 5 (inklusive squad_rules.json mit Heerstraßen-Bewegung, Sammeln pro Jahreszeit und Erfahrungsstufen aus 3.7), JSON-Dateien mit den Startwerten aus der Spec in data/, inklusive scenario.json (Startjahr 1635, Startmonat März), und einen data-loader, der in Node und im Browser funktioniert. Schreibe Vitest-Tests, die alle Dateien laden und gegen die Schemas prüfen. Stell mir zuerst Fragen zu Unklarheiten, dann zeig den Plan im Plan Mode. Baue noch keine Spiellogik. Aktualisiere am Ende docs/NEXT.md und docs/ARCHITECTURE.md.

## Danach (Spec, Abschnitt 8)
2. `src/core/economy` + `src/core/turn` inkl. Kalender
3. Bot *passiv* + erste Simulation
4. `src/core/world` (Kartengenerator mit Heerstraße)
5. `src/core/squads` + `src/core/combat`
6. Bots *gierig* und *ausgewogen*, 200 Partien
7. `src/core/events` + Anachronismus-Prüfung
8. Graybox-UI
9. Playwright-Szenarien, Dev-Grid, Test-Link
10. Partie spielen → Spaß-Gate → ADR 0002

**Regel:** Eine Session pro Schritt. Nach jedem Schritt `docs/NEXT.md` aktualisieren, damit die nächste Session (oder Claude im Chat) den Stand kennt.
