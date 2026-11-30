# Spielkonzept: Dreißigjähriger Krieg (1618–1648)

> **Arbeitstitel:** **„Dreißig Winter“** (gewählt am 30.11.2026, Markenrecht vor der Veröffentlichung prüfen)
> **Status:** Setting-Entscheidung vom 30.11.2026. Ersetzt das frühere Mittelalter-Setting.
> **Zugehörige Dokumente:**
> - Technik, Claude-Code-Setup und Roadmap: `claude/Entwicklungsplan-Claude-Code.md`
> - Prototyp-Spec (Version 1.4, offene Fragen entschieden): `claude/specs/strategy-mvp.md`
> **Hinweis zur Genauigkeit:** Historische Zahlen sind Schätzungen der Forschung und als solche gekennzeichnet. Alles Spielmechanische ist Designvorschlag, kein historischer Fakt.

---

## 1. Pitch

> **„Der Krieg ernährt den Krieg.“**
> Du führst eine Handvoll Überlebender durch dreißig Jahre Krieg im Heiligen Römischen Reich. Heere ziehen durch, fordern Kontribution und brennen nieder, was nicht zahlt. Pest, Hunger und Glaubenshass zerreißen Dörfer. Aus einem Flüchtlingshaufen wird eine Gemeinde, vielleicht eine Stadt, vielleicht eine Macht, mit der selbst Obristen verhandeln müssen. Am Ende zählt nicht, wer den Krieg gewinnt, sondern wer ihn überlebt und was dann noch steht.

**Die Spielfantasie:** Du bist kein Feldherr. Du bist der, über den die Feldherren hinwegziehen, und du lernst, sie zu überlisten, zu bezahlen oder zu bekämpfen.

---

## 2. Design-Säulen (an das Setting angepasst)

| Säule | Umsetzung im Dreißigjährigen Krieg |
|---|---|
| **Knappheit** | Nahrung, Brennholz, Geld (das ständig an Wert verliert), Pulver, Pferde |
| **Ohnmacht → Handlungsmacht** | Am Anfang ist man den Heeren ausgeliefert, später kann man verhandeln oder sich wehren |
| **Kein „richtiger“ Glaube** | Konfessionen sind Fraktionen mit Vor- und Nachteilen, das Spiel urteilt nicht |
| **Harte Entscheidungen** | Kontribution zahlen oder fliehen, Pestkranke aufnehmen, Deserteure ausliefern |
| **Erkennbar historisch** | Reale Ereignisse prägen die Welt, die Spielfiguren sind erfunden |

---

## 3. Schauplatz und Zeitstruktur

### 3.1 Der Schauplatz
**Entschieden (30.11.2026):** Eine **fiktive Herrschaft** in Mitteldeutschland, zwischen realen Mächten und Heerstraßen gelegen. Die Arbeitsidee ist eine kleine Grafschaft an einer Durchzugsroute.
- **Vorteil:** Freiheit für Ereignisse und Karten, aber reale Rahmenereignisse (Prager Fenstersturz, Magdeburg, Nördlingen, Westfälischer Friede) wirken von außen.
- **Prozedural:** Die Region wird pro Partie neu erzeugt (Dörfer, Wälder, Klöster, Heerstraßen, Flüsse). Die großen Kriegsphasen bleiben historisch.

### 3.2 Zeitstruktur: Kapitel statt 30 Jahre am Stück
Bei 24 Runden pro Jahr wären 30 Jahre 720 Runden. Das ist zu viel. Deshalb:

| Kapitel | Kriegsphase (historisch) | Gespielter Zeitraum | Druck auf die Region |
|---|---|---|---|
| I | Böhmisch-Pfälzischer Krieg (1618–1623) | ca. 1 Jahr | **Kipper- und Wipperzeit**: Geldentwertung, Teuerung |
| II | Dänisch-Niedersächsischer Krieg (1625–1629) | ca. 1 Jahr | Einquartierung, Kontributionssystem, Restitutionsedikt 1629 |
| III | Schwedischer Krieg (1630–1635) | ca. 1–2 Jahre | Brutalste Phase, Magdeburg 1631 als Schockereignis, Pestwellen |
| IV | Schwedisch-Französischer Krieg (1635–1648) | ca. 1–2 Jahre | Verödete Landstriche, Marodeure, Hungerjahre |
| V | Friedensverhandlungen (1643–1648) | Epilog, wenige Runden | Wer steht noch? Rechte sichern, Endwertung |

**Zwischen den Kapiteln:** Ein **Chronik-Bildschirm** im Stil eines Flugblatts überspringt die Jahre. Er würfelt Folgen aus (Tote, Geburten, Abwanderung, Verfall) und zeigt, was in der Welt passiert ist.

**Für den Prototyp** (siehe Abschnitt 11) genügt ein einzelnes Jahr (Frühjahr 1635 bis Winterende).

---

## 4. Fraktionen

### 4.1 Große Mächte (Hintergrund, nicht spielbar)
Sie erscheinen als **durchziehende Heere** und Forderungen, nicht als Diplomatie-Partner auf Augenhöhe. *Das entspricht den „Ancients“ in Afterworld.*

| Macht | Rolle im Spiel |
|---|---|
| **Kaiserliche / Katholische Liga** | Kontributionen, Rekatholisierungs-Druck (Restitutionsedikt) |
| **Schweden und protestantische Verbündete** | Ab 1630, ebenfalls Kontributionen, Protestanten-Schutz als Versprechen |
| **Spanier, Franzosen** | Später im Krieg, eigene Interessen, Zahlungskraft |

**Darstellung realer Feldherren:** Wallenstein, Tilly, Gustav Adolf usw. bleiben **im Hintergrund**: in Briefen, Erlassen und Gerüchten. Auf der Karte agieren **erfundene Obristen und Rittmeister**. Das wahrt die historische Genauigkeit und lässt erzählerische Freiheit.

### 4.2 Lokale Fraktionen (aktiv, mit Beziehungswerten)

| Fraktion | Was sie will | Was sie bietet | Spannung |
|---|---|---|---|
| **Bauerngemeinden** | Schutz, Saatgut, Ruhe | Nahrung, Arbeitskräfte, Wissen über das Land | Misstrauen gegen Fremde und Soldaten |
| **Städte (Rat und Zünfte)** | Handel, Mauern, Privilegien | Geld, Handwerk, Waffen, Kredit | Lassen Flüchtlinge nur gegen Gegenleistung ein |
| **Kirchen (lutherisch, reformiert, katholisch)** | Gläubige, Kirchengut, Recht | Moral, Fürsorge, Schriftkundige, Netzwerke | Glaubenskonflikte, Konversionsdruck |
| **Freischärler** (z. B. „Schnapphähne“, bewaffnete Bauern) | Rache, Beute, Unabhängigkeit | Kämpfer, Waldkenntnis, Hinterhalte | Unberechenbar, ziehen Vergeltung von Heeren an |
| **Marodeure und Deserteure** | Überleben, Beute | Können angeworben werden | Plündern, verbreiten Seuchen |
| **Tross und Marketender** | Handel mit den Heeren | Waren, Nachrichten, Rekruten | Am Rand der Legalität |
| **Kriegsunternehmer (Obristen)** | Geld, Quartier, Rekruten | Schutzbriefe, Söldner, Waffen | Jeder Vertrag hat einen Preis |

---

## 5. Kernsysteme

### 5.1 Ressourcen (Erweiterung der MVP-Ressourcen)

| Ressource | Neu oder aus dem MVP | Besonderheit |
|---|---|---|
| Nahrung, Material, Brennholz | MVP | wie gehabt |
| Moral (Gemeinde) | MVP | Stress auf Fraktionsebene |
| Bevölkerung | MVP | wie gehabt |
| **Geld** | Phase 2 | **Verliert in Kapitel I pro Runde an Wert** (Kipper- und Wipperzeit). Gutes Silber vs. „leichtes“ Geld |
| **Pulver und Blei** | Phase 2 | Ohne Munition sind Musketen wertlos, beides selten und teuer |
| **Pferde und Futter** | Phase 3 | Mobilität, beliebtes Ziel für Plünderer |

### 5.2 Kontribution und Schutzbriefe *(Kernmechanik, neu)*
Die zentrale Spielidee, die das Setting einzigartig macht:
- **Heere ziehen** auf Heerstraßen durch die Region. Ihre Route ist teilweise **vorhersehbar** (Gerüchte, Kundschafter).
- Erreicht ein Heer deine Region, **fordert es Kontribution** (Nahrung, Geld, Pferde, Männer).
- **Optionen:**
  1. **Zahlen** → Ressourcenverlust, aber Sicherheit.
  2. **Verhandeln** → Abhängig vom Anführer, ein Teilerlass ist möglich.
  3. **Schutzbrief (Salva Guardia) kaufen** → Teuer, schützt vor einer Kriegspartei, nicht vor allen.
  4. **Fliehen** → In Wälder oder Sumpf ausweichen, die Siedlung bleibt leer, das Risiko der Brandschatzung steigt.
  5. **Widerstand** → Kampf, bei Erfolg Beute, bei Misserfolg drohen Vergeltung und Plünderung.
- **Einquartierung:** Soldaten bleiben über den Winter. Sie verbrauchen Nahrung, die Moral sinkt, aber sie schützen vor Marodeuren.
- **Im Prototyp vorgetestet** durch Ereignis 3 „Fouragiertrupp“ (Spec 3.10).

### 5.3 Konfession *(neu)*
- Jede Gemeinde hat eine Mehrheitskonfession und Minderheiten.
- **Wirkung:** Beziehungen zu Mächten und Kirchen, Zugang zu Netzwerken (z. B. Aufnahme in einer gleichkonfessionellen Stadt).
- **Spannung:** Gemischte Gemeinden haben mehr Konfliktereignisse, aber auch mehr Optionen.
- **Ereignisse:** Restitutionsedikt (1629), Ausweisung von Pfarrern, Konversionsangebote mit Vorteilen.
- **Regel:** Keine Konfession ist spielmechanisch „die beste“.

### 5.4 Seuchen *(Erweiterung von „Pestdorf“)*
- **Krankheiten:** Pest, Fleckfieber, Ruhr. Unterschiedliche Verbreitung (Flüchtlinge, Soldaten, Wasser).
- **Gegenmaßnahmen:** Quarantäne (kostet Moral und Arbeitskraft), Pesthaus, Wundarzt oder Bader, Kräuterkundige. Abweisen von Fremden schützt, verhindert aber Wachstum.
- **Pestwellen** als Jahreszeiten-Risiko (Sommer). Historisch gab es mehrere Wellen, besonders in den 1630ern. *Regionale Daten vor der Festlegung prüfen.*

### 5.5 Wissen und Handwerk *(statt Ideenbaum)*
Wissen kommt durch **Begegnungen und Funde**, wie bei Afterworld:

| Wissen | Freigeschaltet durch |
|---|---|
| Schanzenbau | Einen Söldner-Veteranen aufnehmen |
| Salpetersiederei (Pulver) | Erkunden einer Stadt oder eines Zeughauses |
| Wundarznei | Bader oder Feldscher in der Gemeinde |
| Flugblattdruck (Propaganda, Moral) | Druckerei in einer Stadt, schriftkundiger Anführer |
| Waldwirtschaft und Köhlerei | Kontakt mit Waldbauern |
| Fernhandel | Kontakt mit Marketendern oder Kaufleuten |

### 5.6 Urkunden und Kostbarkeiten *(statt Relikte)*
Realistisch und spielmechanisch stark:
- **Schutzbrief** einer Kriegspartei
- **Stadtrecht oder Marktprivileg** (Endgame-Ziel)
- **Kirchenschatz oder Reliquie** (Moral, Verkaufswert, Plünderungsmagnet)
- **Lehensbrief oder Erbtitel** (Anspruch auf Land nach dem Krieg)
- **Kriegskasse eines gefallenen Obristen** (Geld, zieht Verfolger an)

### 5.7 Gemeindeordnung *(statt Gesetze und Rat)*
Ein Rat aus Vertretern (Bauern, Handwerker, Geistliche, Bewaffnete) stimmt über Ordnungen ab:
- Rationierung (gleich, nach Arbeit, nach Stand)
- Umgang mit Fremden und Flüchtlingen
- Bewaffnung der Gemeinde (Bürgerwehr ja oder nein)
- Konfessionelle Duldung
- Umgang mit Deserteuren (ausliefern, aufnehmen, hängen)
- Strafen bei Diebstahl in Hungerzeiten

### 5.8 Anführer und Trupps *(aus dem MVP, mit Flavour)*
- **Archetypen (im Prototyp):** Abgedankter Söldner, Pfarrer, Bader, Wilderer, Marketenderin, Schulmeister, Bauernsohn, Schmiedewitwe
- **Eigenschaften:** 10 im Prototyp (siehe Spec 3.7). Spätere Kandidaten: *Schnapphahn* (+Hinterhalt, −Ansehen bei Städten), *Trinker*, Konfessions-Eigenschaften
- **Erfahrung:** Im Prototyp einfache Stufen (Unerfahren, Erprobt, Bewährt) mit Stärke-Bonus. Ab Phase 2 Ausbau mit Narben, Biografien und Beziehungen
- **Bewegung:** Auf der Heerstraße bis zu 2 Regionen pro Runde, sonst 1
- **Todesschwelle und Permadeath** wie im MVP

### 5.9 Kampf *(Auto-Resolve aus dem MVP, historisch gefärbt)*
- **Einheitentypen der Trupps:** Spieße, Musketen (nur mit Pulver), Reiter (nur mit Pferden), Bauernhaufen (Äxte, Dreschflegel)
- **Taktiken:** Angriff, Vorsicht, Hinterhalt (Wald), **Schanzen** (Verteidigung), **Verhandeln** (Alternative ohne Kampf, siehe 5.2)
- **Gegner:** Marodeure, Fouragiertrupps, Freischärler, Wölfe (verwaiste Landstriche), reguläre Kompanien (sehr stark)

### 5.10 Siegbedingungen *(Vollversion)*
Am Ende von Kapitel V gibt es eine Wertung nach mehreren Kriterien, keinen einzelnen Sieg:
- **Überleben** (Bevölkerung)
- **Recht** (Urkunden, Privilegien, Land)
- **Frieden** (Konfessionsfriede, Beziehungen)
- **Wohlstand** (Gebäude, Handel)

→ Verschiedene **Enden**, z. B. „Freie Landstadt“, „Verödete Wüstung“, „Neue Herrschaft“, „Flucht in die Fremde“

---

## 6. Origins (Startgruppen)

| Origin | Start | Stärke | Schwäche |
|---|---|---|---|
| **Pestburg-Flüchtlinge** *(Prototyp)* | Viele Leute, wenig Kämpfer | Arbeitskraft, Zusammenhalt | Krankheit, Misstrauen von außen |
| **Abgedankte Söldnerkompanie** | Kämpfer, Waffen | Kampf, Einschüchterung | Kein Ackerwissen, Ruf als Plünderer |
| **Klostergemeinschaft** | Schriftkundige, Vorräte | Wissen, Heilung, Urkunden | Konfessionelles Ziel, wenig Verteidigung |
| **Freischärlerhaufen** | Bewaffnete Bauern | Hinterhalt, Waldkenntnis | Heere jagen sie |
| **Ratsherren einer Kleinstadt** | Geld, Mauern | Handel, Kredit | Wenig Flexibilität, hohe Ansprüche |

---

## 7. Ereignis-Bibliothek (Auswahl, 20 Ideen)

1. **Der Werber kommt:** Junge Männer melden sich für Handgeld. Lässt du sie gehen?
2. **Leichtes Geld:** Ein Händler zahlt mit neuen Münzen. Annehmen? *(Kipper- und Wipperzeit)*
3. **Quartiermeister vor dem Tor:** Ein Regiment will überwintern.
4. **Brief eines Obristen:** Kontribution bis zum nächsten Vollmond, „oder wir kommen selbst“.
5. **Rauch im Osten:** Das Nachbardorf brennt. Helfen, Flüchtlinge aufnehmen oder Tore schließen?
6. **Die Pestfrau:** Eine Kranke bittet um Einlass, sie trägt ein Kind.
7. **Kirchenglocke:** Soll die Glocke versteckt oder zu Geld gemacht werden, bevor Soldaten sie holen?
8. **Der Deserteur:** Ein Soldat bittet um Versteck, seine Kompanie sucht ihn.
9. **Schnapphähne:** Freischärler bieten Hilfe gegen Fouragiere, aber die Vergeltung droht euch.
10. **Restitution:** Ein Erlass fordert Kirchengut zurück *(1629)*.
11. **Nachricht aus Magdeburg:** Schock, Moral sinkt, Konfessionsspannung steigt *(1631)*.
12. **Der Wolf im Dorf:** Verwaiste Höfe, Wölfe kommen näher.
13. **Marketenderin:** Bietet Waren gegen Nachrichten über Heerbewegungen.
14. **Saatgut oder Brot:** Die Gemeinde hungert, aber die Aussaat steht an.
15. **Feldscher sucht Arbeit:** Nimmt er die Pest mit oder bringt er Heilung?
16. **Hexengerücht:** Eine Nachbarin wird beschuldigt. *(Siehe Sensibilität, Abschnitt 9)*
17. **Gefallener Obrist:** Seine Kriegskasse liegt im Wald.
18. **Konversionsangebot:** Ein Fürst verspricht Schutz gegen Glaubenswechsel.
19. **Hungerwinter:** Eicheln, Baumrinde, und schlimmere Gerüchte.
20. **Friedensgerücht:** Gesandte in Münster und Osnabrück, glaubt man es?

---

## 8. Grafik, Ton und Präsentation

### 8.1 Stilrichtung
| Element | Vorgabe |
|---|---|
| Hauptreferenz | **Jacques Callot, „Les Grandes Misères de la guerre“ (1633)** – gemeinfreie Radierungen. Feine Linien, Menschenmassen, Galgenbaum |
| Darkest-Dungeon-Anleihe | Dicke Konturen bei Figuren, harte Schatten, entsättigt, Vignette |
| Farben | Ruß, Rauch und Erde als Basis. Akzente: Blutrot, Fackelorange, Pestgelb, kaiserliches Rot und schwedisches Blau als Feldzeichen *(historische Farben vor Festlegung prüfen)* |
| UI | Flugblätter, Kirchenbücher, Wachssiegel, gedruckte Holzschnitt-Rahmen |
| Erzähler | Ein **Chronist** (Pfarrer oder Schulmeister) im leicht barocken Ton, kein Pseudo-Altdeutsch |
| Typografie | Fraktur für Titel (Lizenz prüfen), Antiqua für Text (lesbar) |

Weitere Details zur Asset-Pipeline: `Entwicklungsplan-Claude-Code.md`, Abschnitt 3.

### 8.2 Weitere gemeinfreie Quellen
- **Grimmelshausen, „Der abenteuerliche Simplicissimus“ (1668):** Ton, Typen, Episoden. Der Text ist gemeinfrei, moderne Übersetzungen und Ausgaben aber nicht unbedingt.
- **Peter Hagendorf, Söldnertagebuch:** Alltag eines Söldners. Die Edition von Jan Peters (1993) ist urheberrechtlich geschützt, als Recherchequelle aber wertvoll.
- **Musik:** Kompositionen der Zeit (z. B. Praetorius, Schütz) sind gemeinfrei, **Aufnahmen meist nicht**. Eigene Einspielung oder gemeinfreie bzw. CC-Aufnahmen nutzen.

---

## 9. Sensibilität und historische Verantwortung

| Thema | Umgang |
|---|---|
| **Gewalt gegen Zivilisten** | Zeigen, nicht ausschlachten. Andeuten über Text und Folgen, keine Gore-Mechanik |
| **Konfessionen** | Gleichwertig behandeln, keine Siegerkonfession |
| **Hexenverfolgung** | Als gesellschaftlicher Druck darstellen, **nie als belohnte Spielmechanik**. Spieler kann sich widersetzen |
| **Antijudaismus** | Falls jüdische Gemeinden vorkommen: historisch korrekt, nicht als Feindbild, Beratung einholen |
| **Reale Personen** | Nur im Hintergrund (Briefe, Erlasse), keine erfundenen Taten |
| **Altersfreigabe** | Inhalte und Darstellung früh mit USK-Kriterien abgleichen |

---

## 10. Anachronismus-Fallen (Checkliste für Inhalte)

- ❌ **Kartoffel** als Grundnahrung (in Deutschland erst später verbreitet)
- ❌ **Einheitliche Uniformen** (eher Feldzeichen, Schärpen, Feldbinden)
- ❌ **Bajonett, Steinschloss als Standard** (Luntenschloss dominiert)
- ❌ **„Deutschland“ als Nationalstaat** (Reich, Territorien, Landesherren)
- ❌ **Kaffee, Tee** als Alltagsgetränke
- ✅ Bier, Brot, Brei, Rüben, Kraut, Hülsenfrüchte
- ✅ Gulden, Taler, Kreuzer, Groschen (regional unterschiedlich)

*Diese Liste ist die Startbasis für `data/setting/anachronism_terms.json` und das Skript `tools/check-anachronisms.ts` (Spec, Abschnitt 5). Ab Phase 2 prüft zusätzlich ein „Historiker“-Subagent.*

---

## 11. Umsetzung im Prototyp (`strategy-mvp.md`)

**Status:** ✅ Setting in Spec-Version 1.2 umgesetzt, Technik in 1.3, offene Fragen in 1.4 entschieden (alle 30.11.2026).

**Grundsatz:** Die Mechanik des MVP bleibt, nur Namen, Regionstypen und Ereignisse wurden angepasst. Dazu kommen drei kleine Erweiterungen aus dem Interview (Heerstraßen-Bewegung, Sammeln pro Jahreszeit, einfache Erfahrungsstufen). Neue Systeme (Kontribution, Konfession, Geld) kommen erst in Phase 2.

| MVP-Element | Im Dreißigjährigen Krieg |
|---|---|
| Origin „Flüchtlinge einer Pestburg“ | **bleibt** |
| Regionstyp „Ruine der Alten“ | **Wüstung** (verlassenes Dorf) |
| Regionstyp „Plündererlager“ | **Marodeurslager** |
| Regionstypen Wald, Acker, Moor, Pestdorf | bleiben |
| *Neuer Regionstyp* | **Heerstraße** (Nahrung durch Tausch, hohes Überfallrisiko, schnelle Bewegung) |
| Gebäude „Speicher“ | **Kornspeicher mit Versteck** (schützt bei Fouragier-Ereignissen) |
| Gebäude „Palisade“ | **Verhau**, später **Schanze** |
| Gebäude „Kapelle“ | **Betstube** (konfessionsneutral im Prototyp) |
| Ereignis „Fund aus der alten Zeit“ | **Versteckter Kirchenschatz** in der Wüstung |
| Ereignis „Ein Fremder bietet Dienste an“ | **Abgedankter Söldner** |
| Ereignis „Plünderer-Überfall“ | **Fouragiertrupp** einer Kriegspartei |
| Prototyp-Szenario | **Frühjahr 1635** (festgelegt, nach Nördlingen). Plausibilität geprüft, siehe 11.1 |
| Siegziel | Unverändert: Überleben bis Winterende |

### 11.1 Plausibilität des Startjahrs 1635 (Recherche vom 30.11.2026)
**Ergebnis: plausibel.** Kurze Websuche, keine Fachrecherche in Archiven.

| Punkt | Befund | Quelle |
|---|---|---|
| Pest 1634–1636 im Raum Hessen/Rhein-Main | Für Groß-Umstadt (Hessen) ist ein eigenes Pestbuch der Kirchengemeinde für 1634–1636 überliefert. Für Frankfurt a. M. nennt eine ältere Darstellung stark erhöhte Pest-Todeszahlen für 1634, 1635 und 1636 | Archion (Zentralarchiv der EKHN) · Digitalisat der Badischen Landesbibliothek *(ältere Sekundärquelle, Zahlen nicht übernommen)* |
| Pest 1635 in Süddeutschland | Lokalgeschichten berichten von schweren Pestjahren 1635, z. B. Aalen nach Plünderung 1634 | Stadt Aalen (PDF zur Stadtgeschichte) |
| Hunger 1634/35 | Einzelschicksale von Hungertoten 1634 und 1635 sind belegt | bpb, APuZ-Beitrag von Frauke Adrians |
| Mitteldeutschland als Kriegsgebiet | Thüringen liegt auf der sogenannten „Zerstörungsdiagonale“ der am stärksten betroffenen Gebiete | bpb, ebd. |
| Politischer Rahmen | Nördlingen am 5./6. September 1634, danach Prager Frieden 1635 und Frankreichs Bündnisse 1635: Der Krieg weitet sich aus, statt zu enden | Encyclopaedia Britannica |

**Folgen für die Texte:**
- Pest, Hunger und ziehende Heere im Frühjahr 1635 sind als Kulisse stimmig.
- Der **Prager Frieden** (1635) eignet sich als Hintergrund-Nachricht im Prototyp: Frieden verkündet, aber die Heere ziehen weiter. *Konkretes Datum vor Verwendung im Ereignistext nachschlagen.*
- Da die Herrschaft fiktiv ist, keine konkreten Orte oder Opferzahlen nennen.
- **Offen:** Eine echte Regionalstudie (z. B. Marburger Dissertation zu Pest und Krieg in Kirchenbüchern, 2023) wurde gefunden, aber nicht gelesen. Für Phase 4/5 vormerken.

---

## 12. Roadmap nach Systemen

*Abgestimmt mit `Entwicklungsplan-Claude-Code.md`, Abschnitt 6.*

| Phase | Inhalt |
|---|---|
| 1 – Prototyp | Spec 1.4: Siedlung + Expansion, Szenario 1635, im Browser |
| 2 – Kontribution & Anführer | Heerzüge, Forderungen, Schutzbriefe, Einquartierung, Geld · Anführer mit ausgebauter Erfahrung, Narben, Biografien |
| 3 – Gesellschaft | Konfession, Gemeindeordnung, lokale Fraktionen mit Beziehungen, Urkunden |
| 4 – Vertical Slice | Endgrafik im Callot-Stil, Chronisten-Stimme, Demo |
| 5 – Seuchen, Wissen, Kapitel, Origins | Pest, Fleckfieber, Ruhr · Wissen und Handwerk · 5 Kapitel mit Chronik · Enden · 5 Origins |
| 6 – Content & Release | 60+ Ereignisse, Tutorial, Lokalisierung, Altersfreigabe, Steam |

---

## 13. Arbeitstitel

**Gewählt (30.11.2026): „Dreißig Winter“**
- Passt zum Winter als Härtetest jeder Partie und zu den dreißig Kriegsjahren.
- **Noch prüfen:** Markenregister (DPMA, EUIPO), Steam- und itch.io-Suche, Domain. *Eine erste Websuche am 30.11.2026 ergab keinen gleichnamigen Spieltitel. Das ersetzt keine Markenrecherche.*
- **Achtung:** Die Kartenstil-Variante im Style-Guide heißt ebenfalls „Dreißig Winter“. Vor Phase 4 umbenennen.

Verworfene Alternativen: Kontribution, Salva Guardia, Wüstung, Brandschatz, Der Krieg ernährt den Krieg *(bleibt als Pitch-Zeile)*.

---

## 14. Quellen (für die Recherche)

**Online, für dieses Konzept geprüft:**
- Kipper- und Wipperzeit: Deutsche Bundesbank, „Die Kipper- und Wipperzeit von 1618 bis 1623“ (bundesbank.de) · Numismatische Kommission der Länder (Hrsg.), *Die „Kipper- und Wipperzeit“ 1619–1623*, Heidelberg: arthistoricum.net 2023
- Bevölkerungsverluste: Schätzungen schwanken stark. Häufig genannt werden etwa 40 % auf dem Land und 33 % in Städten, regional über 50 %. Grundlage ist oft Günther Franz (1979), dessen Zahlen in der Forschung diskutiert werden.
- Magdeburg 1631: Encyclopaedia Britannica, Artikel „Germany – The Thirty Years’ War and the Peace of Westphalia“
- Tross und Kriegsfinanzierung: Tim Nyenhuis, „Ordnung oder Gewalt?“, Portal Militärgeschichte 2021 · Christoph Enders, „Public Private Partnerships und die Finanzierung des Dreißigjährigen Krieges“, Kreditwesen 24/2019

**Literatur zur Vertiefung (nicht online geprüft, nach eigenem Kenntnisstand):**
- Johannes Burkhardt, *Der Krieg der Kriege* (2018)
- Peter H. Wilson, *Der Dreißigjährige Krieg. Eine europäische Tragödie* (dt. 2017)
- Georg Schmidt, *Die Reiter der Apokalypse* (2018)
- Jan Peters (Hrsg.), *Ein Söldnerleben im Dreißigjährigen Krieg* (1993)
