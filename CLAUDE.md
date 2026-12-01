# Projektregeln für Claude

## Projekt
Rundenbasiertes 2D-Survival-Strategiespiel im Dreißigjährigen Krieg (1618–1648):
Siedlung, Expansion, Anführer, Auto-Resolve-Kämpfe, später Kontribution und Konfession.
Realistisch, keine Fantasy. Browser: TypeScript (strict), Vite, React, Karte als SVG.

## Wann welche Datei lesen
- Spielregeln betroffen → docs/GDD.md
- Setting, Fraktionen, Texte, Namen → docs/Konzept-Dreissigjaehriger-Krieg.md
  (Abschnitte 9 Sensibilität und 10 Anachronismen beachten)
- Neues System oder neue Dateien → docs/ARCHITECTURE.md
- Aktueller Stand und nächster Schritt → docs/NEXT.md (zuerst lesen)
- Konkrete Aufgabe → passende Spec in docs/specs/ (aktuell: strategy-mvp.md)
- Zahlenwerte/Balancing → NUR data/ (niemals Werte ins GDD schreiben)

## Harte Regeln
- src/core/ importiert NICHTS aus React, DOM oder Browser-APIs und läuft in Node.
- Rundenauflösung nur über src/core/turn/TurnResolver in der Reihenfolge der Spec.
- Inhalte und Regelwerte sind JSON in data/, mit zod-Schema in src/core/schemas/. Kein Hardcode.
- Zufall NUR über den seedbaren Rng aus src/core/rng.ts. Kein Math.random() in core/.
- Logik → UI nur über den EventBus. UI ändert den Zustand nur über Befehle an core/.
- Bordmittel zuerst (Browser, CSS, React). Neue npm-Abhängigkeit: vorher fragen.
- Jede neue Logik bekommt Unit-Tests in tests/unit/.
- Texte: historisch plausibel, keine Fantasy, keine Konfession bevorzugen.
  Reale Personen nur im Hintergrund (Briefe, Erlasse), keine erfundenen Taten.
  Neue Texte immer durch die Anachronismus-Prüfung laufen lassen.
- Keine Assets, Namen oder UI-Elemente aus Darkest Dungeon kopieren.
- Kleine Commits, Conventional Commits (feat:, fix:, refactor:, test:, docs:).

## Befehle
- Dev-Server: npm run dev   (Debug: ?dev=1&seed=42)
- Typprüfung: npm run typecheck
- Unit-Tests: npm test
- Browser-Tests mit Screenshots: npm run test:e2e   (Screenshots in tests/out/)
- Simulation: npm run sim -- --games=200   (ab Spec-Schritt 3)
- Anachronismus-Prüfung: npm run check:anachronisms   (ab Spec-Schritt 7)
- Szenario mit Screenshots: npm run scenario   (ab Spec-Schritt 9, Datei tests/e2e/scenario.spec.ts)
- Build: npm run build

## Definition of Done (jede Aufgabe)
1. Alle Akzeptanzkriterien der Spec einzeln abgehakt (nichts stillschweigend weglassen).
2. Typprüfung und Unit-Tests grün.
3. Bei Regeländerungen: Simulation gelaufen, Ergebnis berichtet.
4. Bei neuen Texten: Anachronismus-Prüfung ohne Treffer.
5. Bei sichtbaren Änderungen: Szenario ausgeführt, Screenshot angesehen, keine Fehler in der Browser-Konsole.
6. Kurzbericht: was erledigt, was offen, was abweicht.

## Arbeitsweise
- Bei Features > 1 Datei: erst Plan (Plan Mode), dann umsetzen.
- Bei unklaren Design- oder Geschichtsfragen: mich fragen oder ADR-Entwurf in docs/decisions/, nicht raten.
- Nach jedem Meilenstein: docs/ARCHITECTURE.md aktualisieren.
