# GDD: Dreißig Winter

> Regeln und Designziele. **Keine Zahlenwerte** – die stehen ausschließlich in `data/`.
> Quelle: Entwicklungsplan, Abschnitte 1–2 (Stand 30.11.2026).

## 1. Vision in einem Satz

Du führst eine Handvoll Überlebender durch den Dreißigjährigen Krieg. Du baust eine Gemeinde auf, sicherst mit Trupps unter benannten Anführern das verwüstete Land und überstehst Heerzüge, Pest und Hunger durch Zahlen, Verhandeln, Verstecken oder Widerstand. Alles in einer düsteren, handgezeichneten Ästhetik nach Vorbild zeitgenössischer Radierungen.

**Setting, Fraktionen, Systeme und Sensibilität:** siehe `Konzept-Dreissigjaehriger-Krieg.md`.

### Design-Säulen

| Säule | Bedeutung | Vorbild |
|---|---|---|
| **Knappheit** | Nahrung, Material, Brennholz, Moral, später Geld und Pulver sind immer zu knapp | Afterworld (Survival) |
| **Expansion mit Risiko** | Jede gesicherte Region bringt Ertrag und neue Gefahr | Afterworld |
| **Ohnmacht → Handlungsmacht** | Erst den Heeren ausgeliefert, später Verhandlungspartner | Setting-spezifisch (Kontribution) |
| **Entdeckung statt Tech-Tree** | Wissen kommt durch Begegnungen und Funde | Afterworld (Ideas Tree) |
| **Anführer mit Gewicht** | Wenige benannte Figuren mit Eigenschaften, ihr Tod tut weh | Afterworld (Bands) |
| **Kein „richtiger“ Glaube** | Konfessionen als gleichwertige Fraktionen | Setting-spezifisch |
| **Kurze Partien** | Prototyp 30–45 Min., Vollversion 4–8 h, hoher Wiederspielwert | Afterworld (Wochenend-Partien) |

### Das wird es bewusst NICHT (Scope-Schutz)
- Keine Echtzeit, keine spielbaren Taktik-Schlachten in Version 1.0
- Keine 3D-Welt, kein Multiplayer in Version 1.0
- Keine Simulation des ganzen Reiches. Eine Region, maximal ca. 40 Teilgebiete pro Karte
- Keine Fantasy-Elemente

---

## 2. Gameplay-Kern

### 2.1 Der Kern-Loop (rundenbasiert)

```
[Ereignis]  → Entscheidung mit Folgen
     ↓
[Planung]   → Arbeiter zuweisen · Bauen · Trupps befehlen (Erkunden, Sichern, Sammeln)
     ↓       · später: Kontribution beantworten, Gemeindeordnung, Diplomatie
[Auflösung] → Trupps & Auto-Resolve-Kämpfe · Produktion · Bau · Verbrauch · Moral · Bevölkerung
     ↓
[Bericht]   → Was ist passiert und warum (im Ton eines Chronisten)
     ↺
```

**Zeiteinheit:** Eine Runde entspricht einem halben Monat, eine Jahreszeit hat 6 Runden. Im Prototyp dauert die Partie ein Jahr (24 Runden, Frühjahr 1635 bis Winterende), das Ziel ist das Überleben. Die Vollversion gliedert sich in 5 Kapitel nach den Kriegsphasen (siehe Konzept, Abschnitt 3.2).

### 2.2 Systeme im Überblick

| System | Kurzbeschreibung | Phase |
|---|---|---|
| **Siedlung & Wirtschaft** | Bevölkerung, Arbeitszuweisung, Gebäude, Nahrung, Material, Brennholz | 1 |
| **Moral** | Stimmung der Gemeinde als Multiplikator, Zusammenbruch bei Tiefstand | 1 |
| **Karte & Expansion** | Regionen-Graph mit Heerstraße, Nebel des Krieges, Regionen erkunden und sichern | 1 |
| **Trupps & Anführer** | Trupps mit benannten Anführern, Eigenschaften, Todesschwelle | 1 (Basis), 2 (Ausbau) |
| **Auto-Resolve-Kampf** | Vorbereitung (Größe, Ausrüstung, Taktik), berechnetes Ergebnis | 1 |
| **Jahreszeiten** | Ertrag und Verbrauch saisonal, Winter als Härtetest | 1 |
| **Ereignisse** | Datengetriebene Entscheidungen | 1 (8), später 60+ |
| **Kontribution & Heerzüge** ⭐ | Durchziehende Heere, Forderungen, Schutzbriefe, Einquartierung | 2 |
| **Geld** | Münzen mit schwankendem Wert (Kipper- und Wipperzeit) | 2 |
| **Konfession** | Konfessionen als Fraktionen, Spannungen, Konversionsdruck | 3 |
| **Gemeindeordnung** | Rat aus inneren Gruppen, Ordnungen zu Rationen, Fremden, Bewaffnung | 3 |
| **Lokale Fraktionen** | Bauern, Städte, Kirchen, Freischärler, Marodeure, Tross, Obristen | 3 |
| **Urkunden & Kostbarkeiten** | Schutzbriefe, Privilegien, Kirchenschätze | 3 |
| **Seuchen** | Pest, Fleckfieber, Ruhr mit unterschiedlicher Ausbreitung | 5 |
| **Wissen & Handwerk** | Wissen durch Begegnungen (Schanzenbau, Salpetersiederei, Wundarznei …) | 5 |
| **Kapitelstruktur & Enden** | 5 Kapitel, Chronik-Bildschirm, mehrere Enden | 5 |
| **Origins** | 5 Startgruppen mit eigenem Profil | 5 |

### 2.3 Kampf: Auto-Resolve mit Vorbereitung
- Der Spieler entscheidet über **Truppgröße, Ausrüstung, Taktik** (Angriff, Vorsicht, Hinterhalt, später Schanzen und Verhandeln) und den Anführer.
- Das Ergebnis wird berechnet (Formel und Werte in `data/rules/combat_rules.json`) und in 4 Stufen ausgegeben: klarer Sieg, knapper Sieg, Rückzug, Niederlage.
- **Anführer:** Nach einer Niederlage stehen sie an der Todesschwelle (schwer verwundet). Ein weiterer Rückschlag in diesem Zustand löst einen Todeswurf aus. Ein Tod ist endgültig und senkt die Moral.
- **Darstellung:** Ein illustriertes Ergebnis-Panel im Ton eines Chronisten. Hier wirkt der Darkest-Dungeon-Stil am stärksten.
- Details: `specs/strategy-mvp.md`, Abschnitt 3.8.

### 2.4 Anführer
- Ein Pool benannter Figuren aus historischen Archetypen (z. B. Abgedankter Söldner, Bader, Schmiedewitwe) mit 1–2 Eigenschaften.
- Ab Phase 2: Erfahrung, Narben (negative Eigenschaften nach Verwundung), Beziehungen und Kurzbiografien, damit ein Tod Gewicht hat.
- Eigene Namen und Archetypen. Keine Klassen oder Figuren aus Darkest Dungeon übernehmen.
