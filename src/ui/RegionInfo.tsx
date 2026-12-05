import { actions, type UiState } from "../app/store";
import { regionById, raidRisk } from "../core/helpers";
import { art, hideOnError } from "./art";
import { gatheredThisSeason, moveTargets } from "../core/squads/squads";
import { fmt } from "./format";
import { Tip } from "./Tip";

const YIELD_LABEL: Record<string, string> = { food: "Nahrung", material: "Material", firewood: "Brennholz", population: "Einwohner", morale: "Moral" };

function yields(y: Record<string, number | undefined>): string {
  const parts = Object.entries(y)
    .filter(([, v]) => v)
    .map(([k, v]) => `${fmt(v ?? 0, true)} ${YIELD_LABEL[k] ?? k}`);
  return parts.length ? parts.join(", ") : "nichts";
}

export function RegionInfo({ ui }: { ui: UiState }) {
  const { data, game: s } = ui;
  if (!s) return null;
  const r = regionById(s, ui.selectedRegionId);
  if (!r) return <p className="muted region-info">Region auf der Karte anklicken.</p>;
  const t = data.regionTypes[r.typeId];
  const known = r.state === "explored" || r.state === "secured";
  const isHome = r.id === s.homeRegionId;
  const squad = s.squads.find((q) => q.id === ui.selectedSquadId && q.leaderId);
  const canMove = squad && moveTargets(data, s, squad).includes(r.id);
  return (
    <div className={`region-info ${isHome ? "no-img" : ""}`} data-testid="region-info">
      {!isHome && <img className="ri-img" src={art.region(r.typeId)} alt="" onError={hideOnError} />}
      <h3>
        {r.name} <span className="muted">· {t?.displayName}</span>
      </h3>
      <p className="small-text">{t?.description}</p>
      {isHome ? (
        <p className="small-text">
          <Tip tip="Jede gesicherte Region erhöht das Risiko von Überfällen und Fouragiertrupps. Die Heerstraße besonders stark. Der Verhau senkt es.">
            Überfallrisiko durch gesicherte Regionen: <b>{Math.round(raidRisk(data, s) * 100)} %</b>
          </Tip>
        </p>
      ) : (
        <ul className="small-text facts">
          <li>Zustand: {r.state === "secured" ? "gesichert" : r.state === "explored" ? "erkundet" : "unerkundet"}</li>
          <li>
            <Tip tip="Gefahrenwert 0–10. Bestimmt, wie stark der Gegner beim Sichern ist.">Gefahr: {known ? `${r.danger} (${t?.enemy})` : "unbekannt"}</Tip>
          </li>
          <li>
            <Tip tip="Ertrag pro Runde, solange die Region gesichert ist (mal Jahreszeit).">Ertrag gesichert: {yields(t?.securedYield ?? {})}</Tip>
          </li>
          <li>
            <Tip tip="Einmaliger Ertrag beim Sammeln, einmal pro Jahreszeit.">Sammeln: {yields(t?.gatherYield ?? {})}</Tip>
            {known && gatheredThisSeason(data, s, r) ? " · für diese Jahreszeit ausgeschöpft" : ""}
          </li>
          {t?.plagueOnEnter && <li className="warn-text">Seuchengefahr für den Trupp</li>}
          {(t?.raidRiskWhenSecured ?? 0) > 0.1 && <li className="warn-text">Gesichert stark erhöhtes Überfallrisiko</li>}
        </ul>
      )}
      {canMove && squad && (
        <button type="button" className="small" onClick={() => actions.order(squad.id, { type: "move", targetId: r.id })} data-testid="move-here">
          Trupp hierhin ziehen lassen
        </button>
      )}
    </div>
  );
}
