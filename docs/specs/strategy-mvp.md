# Spec: Strategie-Prototyp „Siedlung + Expansion“ (Phase 1)

> **Projekt:** Arbeitstitel **„Dreißig Winter“** · **Ablage im Repo:** `docs/specs/strategy-mvp.md`
> **Stand:** 30.11.2026 · **Version 1.4**: Alle offenen Fragen aus dem Interview vom 30.11.2026 entschieden (Abschnitt 9).
> **Regel:** Diese Spec beschreibt Regeln und Ziele. **Alle Zahlen sind Startwerte**. Sie stehen im Code nur in `data/` und werden im Playtest angepasst.
> **Hintergrund:** `docs/decisions/0001-strategie-fokus.md` · Setting und spätere Systeme: `docs/Konzept-Dreissigjaehriger-Krieg.md` · Technik: `docs/ARCHITECTURE.md` (aus dem Entwicklungsplan, Abschnitt 4)

### Änderungen gegenüber Version 1.3
| Bereich | Änderung |
|---|---|
| Startjahr | **1635 festgelegt** (regionale Plausibilität wird nachträglich recherchiert) |
| Schauplatz | **Fiktive Herrschaft** festgelegt |
| Bewegung | **Neu:** Auf der Heerstraße bis zu 2 Regionen pro Runde (3.7) |
| Sammeln | Pro Region **einmal pro Jahreszeit** (3.7) |
| Anführer | **Neu:** Einfache Erfahrungsstufen schon im Prototyp (3.7, 3.8) |
| Daten | Neue Datei `data/rules/squad_rules.json` |
| Arbeitstitel | **„Dreißig Winter“** |
| Test-Link | Hosting über **GitHub Pages** |

### Änderungen gegenüber Version 1.2
| Bereich | Änderung |
|---|---|
| Technik | Browser statt Godot: TypeScript (strict), Vite, React, Karte als SVG |
| Daten | JSON statt `.tres`, Prüfung mit zod-Schemas |
| Tests | Vitest für Logik, Playwright für Szenarien und Screenshots (headless) |
| Pfade | Logik in `src/core/`, UI in `src/ui/`, Skripte als `.ts` |
| Spielbarkeit | Prototyp ist über einen Test-Link spielbar (für das Spaß-Gate) |
| Mechanik | **Keine Änderung** |

### Änderungen gegenüber Version 1.1
| Bereich | Änderung |
|---|---|
| Setting | Dreißigjähriger Krieg statt Mittelalter. Startjahr als Datenwert (Vorschlag 1635) |
| Regionstypen | „Ruine der Alten“ → **Wüstung**, „Plündererlager“ → **Marodeurslager**, neu: **Heerstraße** (7 statt 6 Typen) |
| Gebäude | „Speicher“ → **Kornspeicher mit Versteck**, „Palisade“ → **Verhau**, „Kapelle“ → **Betstube** |
| Anführer | Neue Archetypen und 10 neue Eigenschaften, historische Namen |
| Ereignisse | Alle 8 an das Setting angepasst, Mechanik gleich |
| Jahreszeiten | Herbst: zusätzlich höhere Gefahr durch Fouragiertrupps |
| Endwertung | Ränge umbenannt |
| Neu | Szenario-Datei mit Startjahr und eine Anachronismus-Prüfung für alle Texte |

---

## 1. Ziel und Hypothese

**Hypothese, die der Prototyp prüft:**
> Der Kreislauf *Knappheit → Erkunden und Sichern von Regionen → Ausbau der Siedlung → Überleben des Winters* erzeugt in jeder Runde echte Abwägungen. Die Partie fühlt sich spannend an, obwohl nur Graybox-Grafik zu sehen ist.

**Szenario des Prototyps:**
> **Frühjahr 1635** (festgelegt, technisch weiter als Datenwert änderbar). Nach der Schlacht bei Nördlingen im Herbst 1634 ziehen Heere und Marodeure durchs Land. Die Pest hat eure Stadt geleert. Eine Gruppe Überlebender flieht in einen verwüsteten Landstrich und versucht, bis zum Ende des nächsten Winters durchzuhalten.
> *Die Herrschaft ist fiktiv. Die Plausibilität wurde am 30.11.2026 geprüft (Konzept, Abschnitt 11.1): Pest, Hunger und Durchzüge um 1635 sind belegt.*

**Entscheidungen (bestätigt):**

| Thema | Entscheidung |
|---|---|
| Fokus des Spiels | Strategie und Fraktionsaufbau (Vorbild Afterworld). Darkest Dungeon nur für Art Style und Design |
| Setting | **Dreißigjähriger Krieg (1618–1648)**, fiktive Herrschaft in Mitteldeutschland |
| Startjahr | **Frühjahr 1635** |
| Arbeitstitel | **„Dreißig Winter“** (Markenrecht vor der Veröffentlichung prüfen) |
| Technik | **Browser** (TypeScript, Vite, React, SVG). Engine-Entscheidung für spätere Phasen nach dem Spaß-Gate (ADR 0002) |
| Test-Link | **GitHub Pages** |
| Zeitmodell | Rundenbasiert. **Eine Runde = halber Monat, 24 Runden = 1 Jahr** |
| Kämpfe | Auto-Resolve mit Vorbereitung (Trupp, Taktik, Ausrüstung), illustriertes Ergebnis. Ein Kampf dauert nur wenige Sekunden |
| Figuren | Trupps, angeführt von benannten Anführern |
| Anführer-Tod | Todesschwelle + Permadeath |
| Stress | Wird zur **Moral der gesamten Gemeinde** |
| Origin im Prototyp | Fest: **Flüchtlinge einer Pestburg** (viele Leute, wenig Kämpfer) |
| Prototyp-Loop | Siedlung & Wirtschaft + Expansion |
| Siegziel | Überleben bis zum Ende des Winters |
| Partiedauer | 30–45 Minuten (etwa 1,5 Min. pro Runde) |
| Für später (nicht im Prototyp) | Kontribution und Schutzbriefe, Geld (Kipper- und Wipperzeit), Konfession, Gemeindeordnung, lokale Fraktionen, Wissen und Handwerk, Urkunden, Seuchenarten, Kapitelstruktur, Origins-Auswahl |

---

## 2. Scope

### Im Prototyp
- Siedlung mit Bevölkerung, Arbeitszuweisung, 6 Gebäudetypen
- 3 Ressourcen + Moral + Bevölkerung
- Karte mit 15–20 Regionen (Graph), Nebel des Krieges, **7 Regionstypen**
- 2 Trupps mit 3 benannten Anführern (einer als Reserve)
- Trupp-Aktionen: Bewegen, Erkunden, Sichern, Sammeln, Zurückkehren
- Auto-Resolve-Kampf gegen Gefahren in Regionen
- 4 Jahreszeiten mit Auswirkungen, Winter als Härtetest
- 8 Ereignisse mit Entscheidungen
- Rundenbericht, Tooltips für alle Werte
- Sieg, Niederlage und Endwertung
- Spielbar im Desktop-Browser über einen Test-Link
- Speichern und Laden **nicht** im Prototyp (eine Partie dauert 30–45 Min.)

### Bewusst NICHT im Prototyp
Kontribution, Schutzbriefe und Einquartierung, Geld und Handel, Konfession, Gemeindeordnung, Diplomatie und Fraktionen, Wissen und Handwerk, Urkunden und Kostbarkeiten, verschiedene Seuchenarten, Kapitel und Chronik, Origins-Auswahl, Endgrafik, Sound, Speicherstände, Mobil-Optimierung.

> **Grund:** Erst muss der Grundkreislauf Spaß machen. **Kontribution** ist das erste System für Phase 2, weil es das Alleinstellungsmerkmal des Settings ist. Ereignis 3 (Fouragiertrupp) testet die Idee bereits im Kleinen.

---

## 3. Spielablauf

### 3.1 Start
- Datum: **Frühjahr 1635** (aus `data/setting/scenario.json`), Runde 1 von 24
- Bevölkerung: 20 · Nahrung: 40 · Material: 20 · Brennholz: 10 · Moral: 60
- Gebäude: Lagerplatz (Startgebäude, nicht baubar)
- Anführer: 3 (zufällig aus einem Pool von 8, mit dem Seed bestimmt)
- Karte: Die Startregion ist gesichert, die direkten Nachbarregionen sind sichtbar, aber unerkundet

### 3.2 Rundenablauf (verbindliche Reihenfolge)
```
1. Ereignisphase   → ggf. ein Ereignis mit Entscheidung (max. 1 pro Runde)
2. Planungsphase   → Arbeiter zuweisen, Bau beauftragen, Trupps Befehle geben
3. Auflösung       → in fester Reihenfolge:
                     a) Trupp-Bewegung und Aktionen (inkl. Kampf)
                     b) Produktion (Arbeiter, gesicherte Regionen)
                     c) Bau-Fortschritt
                     d) Verbrauch (Nahrung, im Winter Brennholz)
                     e) Moral-Änderung
                     f) Bevölkerungsänderung (Wachstum, Hunger, Kälte, Abwanderung)
                     g) Runden- und Saisonzähler, Sieg/Niederlage prüfen
4. Rundenbericht   → Zusammenfassung aller Änderungen mit Ursachen
```
Die feste Reihenfolge ist verbindlich, damit Tests und Simulationen deterministisch bleiben.

**Datumsanzeige:** Runde 1 = „1. Hälfte März 1635“, Runde 2 = „2. Hälfte März 1635“ usw. *(Frühling beginnt im Spiel mit dem März.)*

### 3.3 Ressourcen

| Ressource | Quelle | Verbrauch | Besonderheit |
|---|---|---|---|
| **Nahrung** (Korn, Rüben, Kraut) | Feldarbeiter, Sammeln, Regionen mit Acker oder Wald | 1 pro 2 Einwohner pro Runde, Trupps zusätzlich | Speicherlimit ohne Kornspeicher |
| **Material** (Holz, Steine, Eisenreste) | Holzfäller, Wüstungen | Bau, Ausrüstung | – |
| **Brennholz** | Holzfäller (Teil der Produktion wahlweise) | Nur im Winter: 1 pro 4 Einwohner pro Runde | Fehlt Brennholz → Kälte |
| **Moral** (0–100) | Siege, Betstube, volle Vorräte | Hunger, Kälte, Tod von Anführern, Niederlagen | Wirkt als Multiplikator auf die Produktion |
| **Bevölkerung** | Wachstum bei Überschuss und Wohnraum, Ereignisse, Vertriebene in Regionen | Hunger, Kälte, Kampfverluste, Abwanderung | Arbeitskraft und Trupp-Mitglieder |

**Moral-Stufen:** ≥ 70 Zuversicht (+10 % Produktion) · 40–69 Normal · 20–39 Verzweiflung (−20 % Produktion) · < 20 Unruhe (Abwanderung, Unruhe-Ereignisse).

### 3.4 Bevölkerung und Arbeit
- Einwohner sind eine **Zahl**, keine einzelnen Figuren.
- Zuweisung über Schieberegler oder +/− auf die Jobs: **Feld**, **Holz**, **Bau**, **Untätig**.
- Trupp-Mitglieder werden aus der Bevölkerung genommen und fehlen dann als Arbeiter.
- Untätige erhalten +Moral (wenig), produzieren aber nichts.

### 3.5 Gebäude (6)

| Gebäude | Wirkung | Kosten | Bauzeit |
|---|---|---|---|
| Feldflur | +Feldarbeiter-Plätze, im Winter 0 Ertrag | Material 10 | 2 Runden |
| Holzfällerhütte | +Holzarbeiter-Plätze | Material 8 | 2 Runden |
| **Kornspeicher mit Versteck** | Höheres Lagerlimit, weniger Verderb, **weniger Verlust bei Fouragier-Ereignissen** | Material 15 | 3 Runden |
| Hütten | +Wohnraum (Wachstum möglich) | Material 12 | 2 Runden |
| **Verhau** (Palisade und Gräben) | Schutz vor Überfall-Ereignissen | Material 20 | 4 Runden |
| **Betstube** | +Moral pro Runde *(im Prototyp konfessionsneutral)* | Material 15 | 3 Runden |

Die Bauzeit verkürzt sich mit mehr Bauarbeitern (Formel in `data/rules/economy_rules.json`).

### 3.6 Karte und Regionen
- **15–20 Regionen** als Graph (Knoten und Kanten), prozedural mit Seed erzeugt.
- **Regionstypen (7):**

| Typ | Ertrag (gesichert) | Gefahr | Funde beim Erkunden |
|---|---|---|---|
| Wald | Material, etwas Nahrung (Wild, Pilze) | niedrig–mittel | Versteckte Flüchtlinge, Wölfe |
| Acker | Nahrung | niedrig | Vorräte in verlassenen Scheunen |
| Moor | wenig | niedrig | Sicheres Versteck (später relevant) |
| **Wüstung** (verlassenes Dorf) | Material | mittel | Kirchenschatz, Vorräte, Überlebende |
| Pestdorf | Material | Seuche | Vorräte, Risiko für die Bevölkerung |
| **Marodeurslager** | – (nach Sicherung: Beute) | hoch | Beute, befreite Gefangene |
| **Heerstraße** | Nahrung durch Tausch mit Durchziehenden | mittel | Nachrichten, Händler, Deserteure |

- **Zustand:** unbekannt → sichtbar → erkundet → gesichert.
- **Eigenschaften:** Ertrag pro Runde, wenn gesichert. Gefahr (0–10). Einmalige Funde beim Erkunden.
- **Gesicherte Regionen** liefern Ertrag, erhöhen aber die Gefahr von Überfall-Ereignissen. **Eine gesicherte Heerstraße erhöht diese Gefahr besonders stark.** *Das ist die Kern-Abwägung: Expansion bringt Ertrag und Risiko.*
- **Kartengenerator:** Pro Karte genau 1 Heerstraße (als zusammenhängende Kette aus 2–4 Regionen) und mindestens 1 Wüstung.
- **Darstellung:** Die Knotenpositionen erzeugt der Generator mit (Layout-Daten im Kartenmodell), die UI zeichnet sie als SVG.

### 3.7 Trupps und Anführer
- **Max. 2 Trupps.** Jeder Trupp hat 1 Anführer und 3–10 Leute aus der Bevölkerung.
- **Ausrüstung:** Stufe 0–3 (*0 Knüppel und Sensen · 1 Äxte und Spieße · 2 Spieße und alte Harnische · 3 einzelne Musketen*). Ein Upgrade kostet Material und dauert 1 Runde in der Siedlung.
- **Anführer-Pool (8 Archetypen):** Abgedankter Söldner, Pfarrer, Bader, Wilderer, Marketenderin, Schulmeister, Bauernsohn, Schmiedewitwe
- **Namen:** Historisch plausibel, aus `data/leaders/name_pool.json` (z. B. Hans, Jörg, Caspar, Melchior, Barbara, Margaretha, Ursula, Anna)
- **Eigenschaften (Pool von 10, je Anführer 1–2):**

| Eigenschaft | Wirkung |
|---|---|
| Vorsichtig | −Verluste |
| Draufgänger | +Stärke, +Verluste |
| Spurenleser | Erkunden schneller, Hinterhalt sicherer |
| Hungerleider | Trupp braucht weniger Nahrung |
| Pestnarbig | Immun gegen Pestdorf-Folgen |
| Kriegserfahren | +Stärke |
| Ortskundig | Häufigere Funde beim Erkunden |
| Fromm | +Moral, solange der Anführer in der Siedlung ruht |
| Schriftkundig | Zusätzliche Option in bestimmten Ereignissen (z. B. 3, 5) |
| Gebrandmarkt | +Stärke bei Hinterhalt, −Moral, wenn er verwundet heimkehrt |

- **Aktionen pro Runde (eine pro Trupp):**
  - *Bewegen* in eine Nachbarregion. **Auf der Heerstraße:** bis zu 2 Regionen weit, wenn jeder Schritt entlang der Heerstraßen-Kette führt (Reichweite als Datenwert in `squad_rules.json`). Wer schnell vorankommt, steht dafür in der Region mit dem höchsten Überfallrisiko
  - *Erkunden*: Region wird erkundet, Funde, mögliche Begegnung
  - *Sichern*: Kampf gegen die Gefahr der Region. Bei Erfolg wird sie gesichert
  - *Sammeln*: Ertrag der Region mitnehmen. **Pro Region einmal pro Jahreszeit.** Danach ist die Region bis zum nächsten Jahreszeitwechsel ausgeschöpft (in der UI sichtbar)
  - *Zurückkehren*: Trupp löst sich in der Siedlung auf oder ruht
- **Versorgung:** Jeder Trupp verbraucht pro Runde zusätzliche Nahrung.
- **Erfahrung (einfache Stufen):**

| Stufe | Schwelle (Startwert) | Wirkung (Startwert) |
|---|---|---|
| Unerfahren | 0 EP | – |
| Erprobt | 3 EP | +10 % Stärke |
| Bewährt | 7 EP | +20 % Stärke |

  - **EP-Quellen (Startwerte):** +1 EP pro Kampf, +1 EP zusätzlich bei klarem oder knappem Sieg.
  - Die Stufe ist im Trupp-Panel und im Tooltip sichtbar. Ein Aufstieg wird im Rundenbericht erwähnt (Chronisten-Ton).
  - Stirbt ein Anführer, geht seine Erfahrung verloren. *Das soll den Verlust spürbarer machen.*
  - Narben, Beziehungen und Biografien bleiben in Phase 2.
  - Alle Werte stehen in `data/rules/squad_rules.json`.

### 3.8 Auto-Resolve-Kampf
**Vorbereitung (Spielerentscheidungen):** Trupp-Größe, Ausrüstungsstufe, **Taktik**:

| Taktik | Wirkung |
|---|---|
| Angriff | +Stärke, +Verluste |
| Vorsicht | −Stärke, −Verluste, Rückzug wahrscheinlicher statt Niederlage |
| Hinterhalt | Nur nach Erkunden möglich. +Stärke, ohne Spurenleser riskant |

**Gegnertypen (nur Text und Gefahrenwert im Prototyp):** Marodeure, Fouragiertrupp, Wölfe, Deserteure, verzweifelte Bauern.

**Berechnung (Startformel, Werte in `data/rules/combat_rules.json`):**
```
Stärke = Truppgröße × (1 + Ausrüstung × 0,25) × Anführer-Modifikator × Erfahrungs-Modifikator × Taktik-Modifikator × Moral-Modifikator
Verhältnis = Stärke / (Gefahr × Gefahrenfaktor)
Ergebnis = Stufe aus Verhältnis + Zufallswurf (Rng mit Seed)
```

| Ergebnis | Folge |
|---|---|
| Klarer Sieg | Region gesichert, wenige Verluste, +Moral |
| Knapper Sieg | Region gesichert, Verluste, Anführer ggf. verwundet |
| Rückzug | Keine Sicherung, Verluste, Trupp zurück in die Vorregion |
| Niederlage | Hohe Verluste, Anführer an der **Todesschwelle**, −Moral |

**Anführer-Todesschwelle:**
- Ein Anführer an der Todesschwelle ist *schwer verwundet* (Malus auf die Stärke, Heilung: mehrere Runden in der Siedlung).
- Erleidet er in diesem Zustand einen knappen Sieg, Rückzug oder eine Niederlage, wird ein **Todeswurf** fällig. Bei einem Fehlschlag ist der Anführer **endgültig tot** (−Moral für die ganze Siedlung).
- Ohne Anführer kann ein Trupp nicht ausziehen. Ersatz kommt aus der Reserve oder über ein Ereignis.

**Darstellung:** Ein Ergebnis-Panel im **Ton eines Chronisten** (z. B. *„Am Tag nach Lichtmess zog Jörg mit sieben Mann in die Wüstung. Drei kehrten nicht zurück.“*), mit Verlusten, Folgen und einer Platzhalter-Illustration.

### 3.9 Jahreszeiten (6 Runden je Jahreszeit)

| Jahreszeit | Wirkung |
|---|---|
| Frühling | Normal, Wachstum möglich |
| Sommer | +Feldertrag, Pestdorf-Gefahr steigt |
| Herbst | +Feldertrag (Ernte), Sammeln lohnt sich, **Fouragier-Gefahr steigt** (Heere suchen Wintervorräte) |
| Winter | Feldertrag 0, Brennholzverbrauch, Trupps verbrauchen mehr Nahrung, höhere Gefahr |

Die Jahreszeit und die nächste Jahreszeit mit ihren Wirkungen sind immer sichtbar, damit der Spieler vorplanen kann.

### 3.10 Ereignisse (8 im Prototyp, datengetrieben)
Jedes Ereignis hat Bedingungen, Text, 2–3 Optionen und Folgen. Startset:

| # | Ereignis | Optionen und Folgen |
|---|---|---|
| 1 | **Vertriebene am Tor:** Überlebende eines gebrandschatzten Dorfes | Aufnehmen → +Bevölkerung, −Nahrung · Abweisen → −Moral |
| 2 | **Verdorbene Vorräte:** Nässe und Mäusefraß | −Nahrung, mit Kornspeicher abgeschwächt |
| 3 | **Fouragiertrupp:** Soldaten einer Kriegspartei fordern Vorräte | Herausgeben → −Nahrung · Verstecken → Risiko (Kornspeicher hilft) · Wehren → Kampf, Verhau hilft · *Schriftkundig: verhandeln → weniger Verlust* |
| 4 | **Pestgerücht:** Ein Pestdorf in der Nähe | Isolieren → −Moral, Schutz · Helfen → +Moral, Ansteckungsrisiko |
| 5 | **Abgedankter Söldner:** bietet seine Dienste an | Annehmen → neuer Anführer gegen Nahrung · Ablehnen · *Schriftkundig: Vertrag aufsetzen → günstiger* |
| 6 | **Frühe Kälte:** Frost im Herbst | Brennholz-Prüfung, bei Mangel −Moral und −Bevölkerung |
| 7 | **Versteckter Kirchenschatz:** beim Erkunden einer Wüstung | Eintauschen → +Nahrung · In der Betstube aufstellen → +Moral · Liegenlassen |
| 8 | **Streit im Lager:** Moral < 40 | Rationen erhöhen → −Nahrung, +Moral · Durchgreifen → +Ordnung, −Moral |

### 3.11 Partieende
- **Niederlage:** Bevölkerung = 0 **oder** Moral < 20 für 3 Runden in Folge (die Gemeinde zerstreut sich).
- **Sieg:** Das Ende von Runde 24 (Winterende) wird mit Bevölkerung > 0 erreicht.
- **Endwertung:** Punkte für Bevölkerung, gesicherte Regionen, lebende Anführer und Moral, mit Rang (*Versprengt · Überlebt · Gefestigt · Aufstrebend*). Das erhöht den Wiederspielwert.
- **Abschlusstext:** Kurzer Chronik-Eintrag, der die Partie zusammenfasst.

---

## 4. UI (Graybox, Browser)
- **Ressourcenleiste** oben: Werte, Trend pro Runde (+/−), **Datum** (z. B. „2. Hälfte Mai 1635“), Jahreszeit, Runde x/24
- **Kartenansicht (SVG):** Regionen als Knoten mit Typ-Icon und Zustand, Trupp-Marker, Heerstraße deutlich markiert
- **Siedlungspanel:** Arbeitszuweisung, Bauauftrag, Gebäudeliste
- **Trupp-Panel:** Anführer, Eigenschaften, Größe, Ausrüstung, Aktion wählen, **Prognose** für den Kampf (z. B. „Gute Chancen“ statt einer Zahl)
- **Ereignis-Dialog** und **Rundenbericht** mit Ursachen („−6 Nahrung: 20 Einwohner, Trupp Jörg“)
- **Tooltips** für jeden Wert von Anfang an *(die Schwäche der Afterworld-Alpha vermeiden)*
- **Dev-Grid-Overlay** und **Debug-Panel** (Seed, Ressourcen setzen, Runde überspringen), nur mit URL-Parameter `?dev=1`
- **URL-Parameter:** `?seed=<zahl>` startet eine reproduzierbare Partie (für Bugmeldungen von Testspielern)
- **Stabile Test-Selektoren:** Interaktive Elemente erhalten `data-testid`-Attribute für Playwright
- **Zielauflösung:** Desktop ab 1280 × 720. Mobil nicht im Fokus
- Grafik bleibt Graybox. Schrift und Farben dürfen schon in Richtung Flugblatt und Ruß gehen, ohne Aufwand.

---

## 5. Daten und Code-Struktur

```
data/setting/       scenario.json (Startjahr, Startmonat, Szenario-Text), anachronism_terms.json
data/rules/         game_rules.json, economy_rules.json, combat_rules.json, season_rules.json, morale_rules.json,
                    squad_rules.json (Bewegung inkl. Heerstraße, Sammeln, Erfahrungsstufen)
data/buildings/     *.json (6)
data/regions/       region_types/*.json (7)
data/leaders/       archetypes/*.json (8), traits/*.json (10), name_pool.json
data/events/        *.json (8)
src/core/rng.ts     seedbarer Zufall (einzige Zufallsquelle)
src/core/schemas/   zod-Schemas für alle Datentypen
src/core/data-loader.ts   lädt und prüft alle Dateien aus data/
src/core/economy/   Produktion, Verbrauch, Bau, Bevölkerung, Moral
src/core/world/     Kartengenerator (inkl. Heerstraßen-Kette und Layout), Regionszustand, Nebel
src/core/squads/    Trupps, Aktionen, Anführer
src/core/combat/    AutoResolver
src/core/events/    Bedingungen, Folgen
src/core/turn/      TurnResolver (feste Reihenfolge aus 3.2), TurnReport, Kalender (Runde → Datum)
src/app/            EventBus, GameState, Befehle von der UI an core/
src/ui/             React-Komponenten (Leiste, Karte, Panels, Dialoge, Bericht)
src/dev/            Dev-Grid, Debug-Panel
sim/                Bots (passive, greedy, balanced), run-sim.ts
tools/              check-anachronisms.ts (prüft alle Texte in data/ gegen anachronism_terms)
tests/unit/         Vitest
tests/scenarios/    *.json Schrittlisten
tests/e2e/          Playwright: Szenario-Runner, Screenshots nach tests/out/
```
Alles in `src/core/` läuft ohne DOM, React und Browser-APIs, headless in Node.

**Laden der Daten:** Im Browser werden die JSON-Dateien beim Build eingebunden (z. B. über Vite-Imports). In Node (Tests, Simulation, Tools) liest derselbe `data-loader` sie vom Dateisystem. Beide Wege prüfen gegen dieselben zod-Schemas.

---

## 6. Akzeptanzkriterien (Definition of Done)

### Logik
- [x] `TurnResolver` führt die Phasen exakt in der Reihenfolge aus 3.2 aus
- [x] Bei gleichem Seed und gleichen Eingaben entsteht ein identischer Spielverlauf (Test)
- [x] `src/core/` enthält kein `Math.random()` und keinen Import aus React, DOM oder `src/ui/` (automatische Prüfung, z. B. ESLint-Regel oder Test)
- [x] Produktion, Verbrauch, Bau, Moral und Bevölkerung folgen den Regeln aus 3.3–3.5 (je ein Unit-Test)
- [x] Der Kartengenerator erzeugt 15–20 zusammenhängende Regionen. Die Startregion hat mindestens 2 Nachbarn. **Es gibt genau eine Heerstraßen-Kette (2–4 Regionen) und mindestens eine Wüstung**
- [x] Alle Trupp-Aktionen aus 3.7 funktionieren und haben Tests
- [x] Auf der Heerstraße sind 2 Regionen pro Runde möglich, außerhalb nur 1. Ein Doppelschritt, der die Heerstraße verlässt, wird abgelehnt (Test)
- [x] Sammeln ist pro Region nur einmal pro Jahreszeit möglich und wird beim Jahreszeitwechsel zurückgesetzt (Test)
- [x] Erfahrungspunkte und Stufenaufstieg folgen 3.7, der Stufenbonus wirkt im Auto-Resolver (Tests)
- [x] Der Auto-Resolver liefert alle 4 Ergebnisstufen, und die Todesschwelle verhält sich wie in 3.8 beschrieben (Tests mit festen Seeds)
- [x] Die Jahreszeiten wirken wie in 3.9 beschrieben
- [x] Der Kalender rechnet Runden korrekt in Datumsangaben um (Test)
- [x] Alle 8 Ereignisse lassen sich laden, Bedingungen und Folgen sind getestet, auch die Zusatzoptionen für *Schriftkundig*
- [x] Sieg, Niederlage und Endwertung funktionieren wie in 3.11 beschrieben
- [x] Alle Zahlen kommen aus `data/`, im Code steht keine Zahl als Regelwert
- [x] Alle Dateien in `data/` bestehen die zod-Prüfung (Test)
- [x] `npm run typecheck` läuft ohne Fehler

### Inhalt
- [x] `npm run check:anachronisms` läuft ohne Treffer über alle Texte (Startliste: Kartoffel, Kaffee, Tee, Uniform, Bajonett, Deutschland, Steinschloss, siehe Konzept Abschnitt 10)

### UI und Spielbarkeit
- [ ] Eine komplette Partie (24 Runden) ist ohne Absturz von Anfang bis Ende spielbar *(Bots: ja; im Browser von Hand: steht aus)*
- [ ] Die Partie ist über einen Test-Link (statisches Hosting) in einem aktuellen Desktop-Browser spielbar *(nach dem Push prüfen)*
- [x] Jeder Wert hat einen Tooltip. Der Rundenbericht nennt die Ursachen
- [x] Die Kampf-Prognose wird vor dem Befehl angezeigt
- [x] Während einer kompletten Partie gibt es keine Fehler in der Browser-Konsole (Playwright-Prüfung)

### Verifikation
- [x] Szenario `tests/scenarios/first_turns.json`: 3 Runden mit Bau, Erkunden und Sichern, jeweils mit Screenshot
- [x] Szenario `tests/scenarios/winter.json`: Start in Runde 18, Brennholzmangel führt zu Kälte-Folgen
- [x] Szenario `tests/scenarios/fouragier.json`: Ereignis 3 mit allen Optionen, mit und ohne Kornspeicher
- [x] **Headless-Simulation:** 200 Partien mit 3 Bot-Strategien (*passiv*: nur Siedlung · *gierig*: maximale Expansion · *ausgewogen*). Ausgabe: Überlebensrate, Ø Bevölkerung, Ø gesicherte Regionen
  - Zielkorridor (Startannahme): *ausgewogen* überlebt in 60–85 % der Partien, *passiv* und *gierig* jeweils deutlich seltener. Damit lohnt sich Abwägung mehr als jedes Extrem

---

## 7. Spaß-Gate (nach Phase 1)
Spiele 3 Partien selbst und lass 2–3 andere Personen je 1 Partie über den Test-Link spielen. Bitte sie, bei Problemen den Seed aus der URL mitzuschicken.

| Frage | Ja → weiter | Nein → handeln |
|---|---|---|
| Gibt es in fast jeder Runde eine echte Abwägung (Arbeit vs. Expansion vs. Vorrat)? | ✅ | Kosten und Erträge enger machen, Expansion riskanter oder lohnender machen |
| Ist der Winter spannend, aber machbar? | ✅ | `season_rules` und `morale_rules` anpassen |
| Lösen Anführer Bindung aus (tut ein Tod weh)? | ✅ | Eigenschaften spürbarer, Namen und Kurzbiografie ergänzen |
| Verstehen Testspieler das Spiel ohne Erklärung? | ✅ | Tooltips, Rundenbericht und Prognosen verbessern |
| Will man direkt noch eine Partie spielen? | ✅ | Zufall bei Karte und Ereignissen, Endwertung, Origins vorziehen |
| *Zusatzfrage Setting:* Fühlt sich der Fouragiertrupp (Ereignis 3) wie der spannendste Moment an? | → Kontribution zuerst in Phase 2 | → Phase-2-Priorität überdenken |

**Regel:** Mindestens 4 der 5 Hauptfragen mit Ja → Phase 2. Sonst eine Umbau-Iteration.
**Danach:** Engine-Entscheidung für die weiteren Phasen als ADR 0002 (Kriterien im Entwicklungsplan, Abschnitt 4).

---

## 8. Umsetzungsreihenfolge für Claude Code (je eine Session pro Schritt)

| # | Schritt | Ergebnis |
|---|---|---|
| 1 | zod-Schemas + `data/` mit Startwerten, inkl. `scenario.json`, `data-loader` | Daten laden und geprüft (Tests) |
| 2 | `src/core/economy` + `src/core/turn` inkl. Kalender (ohne Karte) | Siedlung läuft headless über 24 Runden |
| 3 | Bot *passiv* + erste Simulation | Erster Balancing-Eindruck |
| 4 | `src/core/world` (Kartengenerator mit Heerstraße, Layout, Zustände) | Testbarer Graph |
| 5 | `src/core/squads` + `src/core/combat` (Auto-Resolve, Todesschwelle, Heerstraßen-Bewegung, Sammeln pro Jahreszeit, Erfahrung) | Expansion headless |
| 6 | Bots *gierig* und *ausgewogen*, Simulation über 200 Partien | Zielkorridor prüfen |
| 7 | `src/core/events` + 8 Ereignisse + `check-anachronisms.ts` | – |
| 8 | Graybox-UI: Leiste mit Datum, SVG-Karte, Panels, Bericht, Tooltips | Spielbar im Browser |
| 9 | Playwright-Szenario-Runner, Screenshots, Konsolen-Check, Dev-Grid, Test-Link | Verifikations-Loop |
| 10 | Komplette Partie spielen → Spaß-Gate → ADR 0002 | Entscheidung über Phase 2 und Technik |

**Prompt für Schritt 1:**
> „Lies CLAUDE.md, docs/specs/strategy-mvp.md und docs/Konzept-Dreissigjaehriger-Krieg.md (nur als Hintergrund, nicht umsetzen). Setze nur Schritt 1 aus Abschnitt 8 der Spec um: zod-Schemas in src/core/schemas/ für alle Regeldateien und Datentypen aus Abschnitt 5, JSON-Dateien mit den Startwerten aus der Spec in data/, inklusive scenario.json (Startjahr 1635, Startmonat März), und einen data-loader, der in Node und im Browser funktioniert. Schreibe Vitest-Tests, die alle Dateien laden und gegen die Schemas prüfen. Stell mir zuerst Fragen zu Unklarheiten, dann zeig den Plan. Baue noch keine Spiellogik.“

---

## 9. Entscheidungen aus dem Interview (30.11.2026)

| # | Frage | Entscheidung | Wirkt in |
|---|---|---|---|
| 1 | Zwei Regionen pro Runde? | **Ja, nur auf der Heerstraße** | 3.7, Schritt 5 |
| 2 | Sammeln ausschöpfen? | **Einmal pro Jahreszeit** | 3.7, Schritt 5 |
| 3 | Anführer-Erfahrung im Prototyp? | **Ja, einfache Stufen** (3 Stufen, Stärke-Bonus) | 3.7, 3.8, Schritt 5 |
| 4 | Startjahr | **1635 festgelegt**, Plausibilität geprüft | 1, 3.1 |
| 5 | Schauplatz | **Fiktive Herrschaft** | 1 |
| 6 | Arbeitstitel | **„Dreißig Winter“** | Repo-Name `dreissig-winter` |
| 7 | Hosting Test-Link | **GitHub Pages** | Schritt 9 |

### Noch zu erledigen (keine Designfragen)
- ~~Plausibilität 1635 recherchieren~~ ✅ erledigt am 30.11.2026, Ergebnis: plausibel (Konzept 11.1).
- **Arbeitstitel prüfen:** Markenregister (DPMA, EUIPO) und Steam-Suche → vor dem ersten öffentlichen Devlog. *Eine erste Websuche am 30.11.2026 ergab keinen gleichnamigen Spieltitel. Das ersetzt keine Markenrecherche.*
- **Namenskonflikt im Style-Guide:** Die Kartenstil-Variante heißt ebenfalls „Dreißig Winter“. Vor Phase 4 umbenennen, damit Titel und Stilname nicht verwechselt werden.
