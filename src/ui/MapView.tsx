import { actions, type UiState } from "../app/store";
import { dateLabel, seasonOf } from "../core/calendar";
import { leaderById } from "../core/helpers";
import { gatheredThisSeason, moveTargets } from "../core/squads/squads";
import type { Region } from "../core/types";
import { art, hideOnError } from "./art";
import { Tip } from "./Tip";

const STATE_LABEL: Record<Region["state"], string> = {
  unknown: "unbekannt",
  visible: "sichtbar, unerkundet",
  explored: "erkundet",
  secured: "gesichert",
};

/** Jahreszeiten-Filter über der Gouache-Karte (Style Guide 6.2), Winter hat eigene Palette (6.3). */
const SEASON_TINT: Record<string, { color: string; opacity: number }> = {
  spring: { color: "#6e6a45", opacity: 0.05 },
  summer: { color: "#b89a3a", opacity: 0.12 },
  autumn: { color: "#c46a2b", opacity: 0.12 },
  winter: { color: "#8e979a", opacity: 0.1 },
};

const NODE_R = 34;

/** Leicht geschwungener Pfad zwischen zwei Orten (Landtafel statt Lineal). */
function curve(a: Region, b: Region, bend = 0.12): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const sign = (a.id.charCodeAt(a.id.length - 1) + b.id.charCodeAt(b.id.length - 1)) % 2 ? 1 : -1;
  return `M${a.x},${a.y} Q${mx - dy * bend * sign},${my + dx * bend * sign} ${b.x},${b.y}`;
}

/** Karte als Landtafel: Regionen als Miniaturen, Heerstraße als breiteste Linie, Siegel und Rauchfahnen. */
export function MapView({ ui }: { ui: UiState }) {
  const { data, game: s } = ui;
  if (!s) return null;
  const m = data.rules.game.map;
  const turn = Math.min(s.turn, data.rules.game.totalTurns - 1);
  const season = seasonOf(data, turn);
  const winter = season === "winter";
  const tint = SEASON_TINT[season] ?? { color: "#6e6a45", opacity: 0.05 };
  const shown = s.regions.filter((r) => r.state !== "unknown");
  const byId = new Map(s.regions.map((r) => [r.id, r]));
  const selectedSquad = s.squads.find((q) => q.id === ui.selectedSquadId && q.leaderId);
  const targets = new Set(selectedSquad ? moveTargets(data, s, selectedSquad) : []);
  const edges: [Region, Region][] = [];
  const roads: [Region, Region][] = [];
  for (const r of shown) {
    for (const n of r.neighbors) {
      const o = byId.get(n);
      if (!o || o.state === "unknown" || r.id >= o.id) continue;
      if (r.typeId === "highway" && o.typeId === "highway") roads.push([r, o]);
      else edges.push([r, o]);
    }
  }
  const pad = 60;
  const top = 120;
  const vbY = -top;
  const vbH = m.height + pad + top;

  return (
    <div className="map-wrap">
      <svg
        className={`map season-${season} ${winter ? "winter" : ""}`}
        viewBox={`${-pad} ${vbY} ${m.width + pad * 2} ${vbH}`}
        data-testid="map"
        role="img"
        aria-label="Karte"
      >
        <defs>
          <filter id="paper-grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="3" result="noise" />
            <feColorMatrix in="noise" values="0 0 0 0 0.12 0 0 0 0 0.09 0 0 0 0 0.06 0 0 0 0.16 0" result="grain" />
            <feBlend in="SourceGraphic" in2="grain" mode="multiply" />
          </filter>
          <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
            <stop offset="60%" stopColor="#1e1812" stopOpacity="0" />
            <stop offset="100%" stopColor="#1e1812" stopOpacity={winter ? 0.18 : 0.32} />
          </radialGradient>
          <clipPath id="node-clip">
            <circle r={NODE_R - 3} />
          </clipPath>
          <clipPath id="home-clip">
            <circle r={NODE_R + 2} />
          </clipPath>
        </defs>

        {/* Papier, Jahreszeit, Vignette, Rahmen */}
        <rect x={-pad} y={vbY} width={m.width + pad * 2} height={vbH} className="map-paper" filter="url(#paper-grain)" />
        <rect x={-pad} y={vbY} width={m.width + pad * 2} height={vbH} fill={tint.color} opacity={tint.opacity} className="season-tint" />
        <rect x={-pad} y={vbY} width={m.width + pad * 2} height={vbH} fill="url(#vignette)" pointerEvents="none" />
        <rect x={-pad + 10} y={vbY + 10} width={m.width + pad * 2 - 20} height={vbH - 20} className="map-frame" />
        <rect x={-pad + 17} y={vbY + 17} width={m.width + pad * 2 - 34} height={vbH - 34} className="map-frame-inner" />

        {/* Wege und Heerstraße */}
        {edges.map(([a, b]) => (
          <path key={`${a.id}-${b.id}`} d={curve(a, b)} className="edge" />
        ))}
        {roads.map(([a, b]) => (
          <g key={`road-${a.id}-${b.id}`}>
            <path d={curve(a, b, 0.08)} className="road-base" />
            <path d={curve(a, b, 0.08)} className="road-fill" />
            <path d={curve(a, b, 0.08)} className="road-rut" />
          </g>
        ))}

        {/* Nebel: unbekannte Nachbarn nur als Ahnung */}
        {s.regions
          .filter((r) => r.state === "unknown" && r.neighbors.some((n) => byId.get(n)?.state !== "unknown"))
          .map((r) => (
            <circle key={r.id} cx={r.x} cy={r.y} r={14} className="node-fog" />
          ))}

        {shown.map((r) => {
          const t = data.regionTypes[r.typeId];
          const isHome = r.id === s.homeRegionId;
          const isTarget = targets.has(r.id);
          const known = r.state === "explored" || r.state === "secured";
          const r0 = isHome ? NODE_R + 4 : NODE_R;
          return (
            <g
              key={r.id}
              className={`node ${isHome ? "secured" : r.state} ${r.typeId} ${ui.selectedRegionId === r.id ? "selected" : ""} ${isTarget ? "target" : ""}`}
              transform={`translate(${r.x},${r.y})`}
              onClick={() => actions.selectRegion(r.id)}
              data-testid={`region-${r.id}`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && actions.selectRegion(r.id)}
            >
              <title>
                {`${r.name} – ${t?.displayName} (${STATE_LABEL[r.state]})${known && !isHome ? `, Gefahr ${r.danger}` : ""}${
                  known && !isHome && gatheredThisSeason(data, s, r) ? ", ausgeschöpft" : ""
                }`}
              </title>
              {isTarget && <circle r={r0 + 8} className="target-ring" />}
              <circle r={r0} className="node-ring" />
              {isHome ? (
                <HomeCamp />
              ) : (
                <>
                  <text className="node-icon" dy="0.35em">
                    {t?.icon}
                  </text>
                  <image
                    className="node-img"
                    href={art.region(r.typeId)}
                    x={-(NODE_R - 3)}
                    y={-(NODE_R - 3)}
                    width={(NODE_R - 3) * 2}
                    height={(NODE_R - 3) * 2}
                    clipPath="url(#node-clip)"
                    preserveAspectRatio="xMidYMid slice"
                    onError={hideOnError}
                  />
                </>
              )}
              <circle r={r0} fill="none" stroke="#1e1812" strokeWidth={r.state === "visible" ? 0 : 2.2} />
              {winter && (r.state === "secured" || isHome) && <Smoke />}
              <text className="node-name" y={r0 + 20}>
                {r.name}
              </text>
              {known && !isHome && (
                <g className="node-danger" transform={`translate(${r0 - 4},${-r0 + 4})`}>
                  <circle r={10} />
                  <text dy="0.36em">{r.danger}</text>
                </g>
              )}
              {r.state === "secured" && !isHome && (
                <g className="seal" transform={`translate(${-r0 + 4},${r0 - 6})`}>
                  <circle r={11} className="wax" />
                  <circle r={7.5} className="inner" />
                  <text dy="0.36em">✠</text>
                </g>
              )}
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
                transform={`translate(${r.x + (i === 0 ? -30 : 34)},${r.y - 46})`}
                onClick={(e) => {
                  e.stopPropagation();
                  actions.selectSquad(q.id);
                }}
                data-testid={`squad-marker-${q.id}`}
              >
                <title>{`Trupp ${leader?.name} (${q.size} Leute)`}</title>
                <line x1={0} y1={-16} x2={0} y2={22} className="pole" />
                <path d="M0 -16 L24 -11 L16 -4 L24 3 L0 3 Z" className="flag" />
                <text x={10} y={-2.5}>
                  {leader?.name.charAt(0)}
                </text>
              </g>
            );
          })}

        <Cartouche x={-pad + 34} y={vbY + 30} title={data.scenario.title} sub={`${dateLabel(data, turn)} · ${data.rules.season.seasons[season].displayName}`} />
        <Compass x={m.width + pad - 70} y={vbY + 64} />
      </svg>
      <div className="map-legend">
        <Tip tip="Gestrichelter Rand: noch nicht erkundet. Farbig: erkundet. Mit Wachssiegel: gesichert. Gesicherte Regionen liefern jede Runde Ertrag, erhöhen aber das Überfallrisiko. Im Winter steigt dort Rauch auf.">
          Legende
        </Tip>
        <span className="legend-item">
          <span className="sw highway" /> Heerstraße
        </span>
        <span className="legend-item">
          <span className="sw seal" /> gesichert
        </span>
        <span className="legend-item">Zahl im roten Kreis = Gefahr</span>
        {selectedSquad && <span className="legend-item hint">Ziele für den Trupp sind markiert</span>}
      </div>
    </div>
  );
}

function HomeCamp() {
  return (
    <g className="home-camp">
      <path d="M-22 12 L-8 -14 L6 12 Z" />
      <line x1={-8} y1={-14} x2={-8} y2={12} />
      <path d="M2 12 L14 -6 L26 12 Z" transform="translate(-6,0)" />
      <path className="fire" d="M0 18 C-4 12 -2 8 1 4 C2 9 6 10 4 18 Z" transform="translate(-2,-6)" />
      <line x1={-26} y1={14} x2={26} y2={14} />
    </g>
  );
}

function Smoke() {
  return (
    <g className="smoke" transform="translate(6,-40)">
      <path d="M0 0 C-6 -8 6 -14 0 -22 C-6 -30 6 -36 2 -44" />
    </g>
  );
}

function Cartouche({ x, y, title, sub }: { x: number; y: number; title: string; sub: string }) {
  // Breite aus der Titellänge: Fraktur läuft breit, feste 330 schnitten lange Titel ab.
  const w = Math.max(300, Math.round(title.length * 14.5 + 48));
  const h = 70;
  return (
    <g className="cartouche" transform={`translate(${x},${y})`} pointerEvents="none">
      <rect width={w} height={h} rx={4} />
      <rect x={5} y={5} width={w - 10} height={h - 10} rx={2} className="inner" />
      <text className="title" x={w / 2} y={33} textAnchor="middle">
        {title}
      </text>
      <text className="sub" x={w / 2} y={54} textAnchor="middle">
        {sub}
      </text>
    </g>
  );
}

function Compass({ x, y }: { x: number; y: number }) {
  return (
    <g className="compass" transform={`translate(${x},${y})`} pointerEvents="none">
      <circle r={30} />
      <circle r={24} strokeDasharray="2 3" />
      <path d="M0 -34 L6 0 L0 6 L-6 0 Z" />
      <path d="M0 34 L6 0 L0 -6 L-6 0 Z" opacity={0.45} />
      <path d="M-34 0 L0 -5 L6 0 L0 5 Z" opacity={0.45} />
      <path d="M34 0 L0 -5 L-6 0 L0 5 Z" opacity={0.45} />
      <text y={-40}>N</text>
    </g>
  );
}
