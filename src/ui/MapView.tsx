import { actions, type UiState } from "../app/store";
import { leaderById } from "../core/helpers";
import { gatheredThisSeason, moveTargets } from "../core/squads/squads";
import type { Region } from "../core/types";
import { Tip } from "./Tip";

const STATE_LABEL: Record<Region["state"], string> = {
  unknown: "unbekannt",
  visible: "sichtbar, unerkundet",
  explored: "erkundet",
  secured: "gesichert",
};

/** Karte als SVG: Regionen als Knoten, Heerstraße deutlich markiert, Trupp-Marker. */
export function MapView({ ui }: { ui: UiState }) {
  const { data, game: s } = ui;
  if (!s) return null;
  const m = data.rules.game.map;
  const shown = s.regions.filter((r) => r.state !== "unknown");
  const byId = new Map(s.regions.map((r) => [r.id, r]));
  const selectedSquad = s.squads.find((q) => q.id === ui.selectedSquadId && q.leaderId);
  const targets = new Set(selectedSquad ? moveTargets(data, s, selectedSquad) : []);
  const edges: [Region, Region][] = [];
  for (const r of shown) {
    for (const n of r.neighbors) {
      const o = byId.get(n);
      if (o && o.state !== "unknown" && r.id < o.id) edges.push([r, o]);
    }
  }

  return (
    <div className="map-wrap">
      <svg className="map" viewBox={`-40 -40 ${m.width + 80} ${m.height + 80}`} data-testid="map" role="img" aria-label="Karte">
        <rect x={-40} y={-40} width={m.width + 80} height={m.height + 80} className="map-bg" />
        {edges.map(([a, b]) => (
          <line
            key={`${a.id}-${b.id}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            className={a.typeId === "highway" && b.typeId === "highway" ? "edge highway" : "edge"}
          />
        ))}
        {s.regions
          .filter((r) => r.state === "unknown" && r.neighbors.some((n) => byId.get(n)?.state !== "unknown"))
          .map((r) => (
            <circle key={r.id} cx={r.x} cy={r.y} r={10} className="node-fog" />
          ))}
        {shown.map((r) => {
          const t = data.regionTypes[r.typeId];
          const isTarget = targets.has(r.id);
          const known = r.state === "explored" || r.state === "secured";
          return (
            <g
              key={r.id}
              className={`node ${r.state} ${r.typeId} ${ui.selectedRegionId === r.id ? "selected" : ""} ${isTarget ? "target" : ""}`}
              transform={`translate(${r.x},${r.y})`}
              onClick={() => actions.selectRegion(r.id)}
              data-testid={`region-${r.id}`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && actions.selectRegion(r.id)}
            >
              <title>
                {`${r.name} – ${t?.displayName} (${STATE_LABEL[r.state]})${known ? `, Gefahr ${r.danger}` : ""}${
                  known && gatheredThisSeason(data, s, r) ? ", ausgeschöpft" : ""
                }`}
              </title>
              {isTarget && <circle r={36} className="target-ring" />}
              <circle r={r.id === s.homeRegionId ? 30 : 26} className="node-circle" />
              <text className="node-icon" dy="0.35em">
                {t?.icon}
              </text>
              <text className="node-name" y={44}>
                {r.name}
              </text>
              {known && r.id !== s.homeRegionId && (
                <text className="node-danger" x={22} y={-20}>
                  {r.danger}
                </text>
              )}
              {r.state === "secured" && r.id !== s.homeRegionId && <text className="node-seal" x={-26} y={-18}>✓</text>}
            </g>
          );
        })}
        {s.squads
          .filter((q) => q.leaderId && q.location)
          .map((q, i) => {
            const r = byId.get(q.location as string);
            if (!r) return null;
            const leader = leaderById(s, q.leaderId);
            return (
              <g
                key={q.id}
                className={`squad-marker ${ui.selectedSquadId === q.id ? "selected" : ""}`}
                transform={`translate(${r.x + (i === 0 ? -30 : 30)},${r.y - 34})`}
                onClick={(e) => {
                  e.stopPropagation();
                  actions.selectSquad(q.id);
                }}
                data-testid={`squad-marker-${q.id}`}
              >
                <title>{`Trupp ${leader?.name} (${q.size} Leute)`}</title>
                <path d="M -12 -16 L 12 -16 L 12 6 L 0 14 L -12 6 Z" />
                <text dy="0.1em">{leader?.name.charAt(0)}</text>
              </g>
            );
          })}
      </svg>
      <div className="map-legend">
        <Tip tip="Gestrichelt: noch nicht erkundet. Ausgefüllt: erkundet. Mit Haken: gesichert, liefert jede Runde Ertrag, erhöht aber das Überfallrisiko.">
          Legende
        </Tip>
        <span className="legend-item">
          <span className="sw highway" /> Heerstraße
        </span>
        <span className="legend-item">Zahl am Ort = Gefahr</span>
        {selectedSquad && <span className="legend-item hint">Ziele für den Trupp sind hervorgehoben</span>}
      </div>
    </div>
  );
}
