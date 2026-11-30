# ARCHITECTURE

> System-Map und Technik-Entscheidungen. Nach jedem Meilenstein aktualisieren.
> Quelle: Entwicklungsplan, Abschnitt 4 (Stand 30.11.2026).

## Stand nach Phase 0
| Modul | Datei | Status |
|---|---|---|
| Zufall | `src/core/rng.ts` | ✅ seedbar, getestet |
| Event-Bus | `src/app/event-bus.ts` | ✅ typisiert, getestet |
| Spielzustand | `src/app/game-state.ts` | ✅ Gerüst (Seed, Start) |
| UI | `src/ui/App.tsx` | ✅ Graybox-Startbildschirm |
| Reinheits-Wächter | `tests/unit/core-purity.test.ts` | ✅ prüft `src/core/` |
| Daten, Wirtschaft, Karte, Trupps, Kampf, Ereignisse, Runden | – | ⏳ Spec-Schritte 1–7 |

## Technik-Stack

> **Versionen aller Tools vor dem Start prüfen.** Die Auswahl beruht auf meinem Kenntnisstand, nicht auf einem aktuellen Vergleich.

| Bereich | Empfehlung | Begründung |
|---|---|---|
| Plattform | **Browser** (Desktop-Browser, Mobil nicht im Fokus) | Prototyp ist UI-lastig, rundenbasiert, ohne Animation. Testspieler bekommen einen Link |
| Sprache | **TypeScript** im `strict`-Modus | Sehr verbreitet, gut für Claude Code, Typfehler fallen früh auf |
| Build | **Vite** | Schneller Dev-Server, einfacher statischer Build |
| UI | **React** für Panels, Dialoge, Tooltips · **SVG** für die Karte | Standardwerkzeuge, viel Beispielcode. Kein Spiele-Framework im Prototyp |
| Grafik später | CSS und SVG zuerst. **PixiJS** (Canvas/WebGL) nur, falls Phase 4 es braucht | Kein Framework auf Vorrat |
| Daten | **JSON** in `data/`, Prüfung mit **zod**-Schemas beim Laden und in Tests | Datengetrieben: Balancing ohne Codeänderungen, Fehler in Daten werden sofort gemeldet |
| Tests | **Vitest** für Logik | Schnell, headless, gleiche Sprache wie der Code |
| Szenarien & Screenshots | **Playwright** (headless Chromium) | Klicks, Prüfungen und Screenshots ohne Fenster. Claude kann die Bilder direkt ansehen |
| Simulation | Headless-Bots (passiv, gierig, ausgewogen) über Node (`tsx`) | Bei Strategiespielen das wichtigste Balancing-Werkzeug |
| Inhaltsprüfung | Skript `tools/check-anachronisms.ts` | Historische Plausibilität aller Texte |
| Speicherstand | Ab Phase 3 als versioniertes JSON (`localStorage` oder IndexedDB, plus Export als Datei) | Vorher eine Spec |
| Versionierung | Git + GitHub, Git LFS für Grafiken und Audio | Checkpoints vor jeder größeren Claude-Aufgabe |
| CI | GitHub Actions: Tests und Build. **Ab Phase 2** | Lokale Tests reichen am Anfang |
| Testversionen | **GitHub Pages**, automatisch per GitHub Actions bei jedem Push auf `main` | Ein Link für das Spaß-Gate |
| Distribution | itch.io (HTML5-Demo) → Steam über **Tauri oder Electron** (Steamworks-Gebühr und Steam-Anbindung, z. B. steamworks.js, prüfen) | |

### Engine-Entscheidung (ADR 0002, nach dem Spaß-Gate)
Die Wahl „Browser“ gilt sicher für Phase 1. Nach dem Spaß-Gate wird entschieden:

| Frage | Ja → | Nein → |
|---|---|---|
| Reicht die Darstellung im Browser für die Ziel-Ästhetik (Karte, Illustrationen, Parallax, Vignette)? | Im Browser bleiben | Port nach Godot prüfen |
| Funktioniert der Steam-Weg über Tauri/Electron inkl. Achievements und Cloud-Saves? | Im Browser bleiben | Port nach Godot prüfen |
| Läuft die UI mit 40 Regionen und vielen Panels flüssig? | Im Browser bleiben | Rendering umstellen (PixiJS) oder Port |

**Absicherung:** `core/` hat keine Abhängigkeit zu Browser, DOM oder React. Bei einem Port wird `core/` übersetzt, und die Vitest-Tests dienen als Referenz für das neue Verhalten. Der Aufwand ist real, aber planbar.

**Warum nicht Unity oder Unreal?** Für ein 2D-Strategiespiel mit viel UI sind beide schwerer. Seit Sept. 2026 gibt es zwar ein offizielles Unity-Plugin für Claude Code. Ein Devlog berichtet aber, dass Unity-MCP spürbar langsam war und zum Engpass wurde.

### Architekturprinzipien (für Claude Code verbindlich)
1. **Logik getrennt von Darstellung:** Wirtschaft, Karte, Trupps, Kampf und Rundenauflösung liegen in `src/core/` als reines TypeScript, **ohne DOM, React oder Browser-APIs**. Sie sind testbar und laufen headless in Node. *Für ein Strategiespiel ist das noch wichtiger, weil Bot-Simulationen ohne UI laufen müssen.*
2. **Feste Reihenfolge der Rundenauflösung** in einem zentralen `TurnResolver`.
3. **Datengetrieben:** Jede Regel, jedes Gebäude, jede Eigenschaft, jedes Ereignis und das Szenario (Startjahr) ist eine JSON-Datei mit zod-Schema.
4. **Event-Bus** (`src/app/event-bus.ts`) für die lose Kopplung zwischen Logik und UI. Die UI liest den Zustand, ändert ihn aber nur über Befehle an `core/`.
5. **Deterministischer Zufall:** Ein zentraler, seedbarer `Rng` (`src/core/rng.ts`). **Kein `Math.random()`** in `core/`.
6. **Speicherstand** (ab Phase 3) als versioniertes JSON. Vorher eine Spec mit vollständiger Liste der gespeicherten Daten.
7. **Bordmittel zuerst:** Erst Browser-, CSS- und React-Standardmittel nutzen (z. B. für Layout und Tooltips). Neue Abhängigkeiten nur nach Rückfrage.
8. **Kleine Dateien:** pro Datei eine klar umrissene Verantwortung.

### Ordnerstruktur
```
dreissig-winter/
├── CLAUDE.md               # schlank, verweist auf docs/
├── .claude/
│   ├── commands/          # erst anlegen, wenn sich Aufgaben wiederholen
│   └── agents/            # erst ab Phase 2, bei konkretem Bedarf
├── docs/
│   ├── GDD.md             # Regeln und Designziele (KEINE Zahlen)
│   ├── Konzept-Dreissigjaehriger-Krieg.md   # Setting, Fraktionen, spätere Systeme
│   ├── ARCHITECTURE.md    # System-Map, nach jedem Meilenstein aktualisieren
│   ├── decisions/         # ADRs (0001 Strategie-Fokus, 0002 Engine nach dem Spaß-Gate)
│   ├── specs/             # strategy-mvp.md usw., je mit Akzeptanzkriterien
│   └── playtest/
│       ├── open.md
│       └── done.md
├── package.json  tsconfig.json  vite.config.ts  playwright.config.ts
├── index.html
├── data/                  # JSON-Daten, keine Logik
│   ├── setting/  rules/  buildings/  regions/  leaders/  events/
├── src/
│   ├── core/              # reine Logik, kein DOM, kein React
│   │   ├── rng.ts  schemas/  data-loader.ts
│   │   ├── economy/  world/  squads/  combat/  events/  turn/
│   ├── app/               # EventBus, GameState, Verbindung core ↔ UI
│   ├── ui/                # React-Komponenten
│   │   ├── world-map/  settlement/  panels/  dialogs/
│   └── dev/               # Dev-Grid, Debug-Panel (nur mit ?dev=1)
├── sim/                   # Bot-Strategien und run-sim.ts
├── tools/                 # check-anachronisms.ts u. a.
├── public/assets/         # Grafik, Audio, Fonts (LFS)
└── tests/
    ├── unit/  integration/
    ├── scenarios/         # *.json Schrittlisten
    └── e2e/               # Playwright: Szenario-Runner, Screenshots nach tests/out/
```
