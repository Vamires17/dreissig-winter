# Dreißig Winter

Rundenbasiertes Survival-Strategiespiel im Dreißigjährigen Krieg. Prototyp im Browser (TypeScript, Vite, React).

## Start
```bash
npm install
npx playwright install chromium   # einmalig, für die Browser-Tests
npm run dev                        # http://localhost:5173/?seed=42
```

## Befehle
| Befehl | Zweck |
|---|---|
| `npm run dev` | Dev-Server |
| `npm run typecheck` | TypeScript-Prüfung |
| `npm test` | Unit-Tests (Vitest) |
| `npm run test:e2e` | Browser-Tests mit Screenshots nach `tests/out/` (Playwright) |
| `npm run build` | Statischer Build nach `dist/` |
| `npm run sim` | Bot-Simulation *(ab Spec-Schritt 3)* |
| `npm run check:anachronisms` | Anachronismus-Prüfung *(ab Spec-Schritt 7)* |

**Eigener Chromium:** Wenn der Playwright-Download nicht klappt, `PW_CHROMIUM_PATH=/pfad/zu/chrome npm run test:e2e`.

## Testversion
Jeder Push auf `main` baut die Seite und veröffentlicht sie über GitHub Pages (`.github/workflows/pages.yml`). Einmalig im Repo unter *Settings → Pages → Source* „GitHub Actions“ wählen.

## Dokumentation
- `CLAUDE.md` – Regeln für Claude Code
- `docs/GDD.md` – Regeln und Designziele (ohne Zahlen)
- `docs/Konzept-Dreissigjaehriger-Krieg.md` – Setting, Fraktionen, spätere Systeme
- `docs/ARCHITECTURE.md` – Technik und System-Map
- `docs/specs/strategy-mvp.md` – Spec für Phase 1
