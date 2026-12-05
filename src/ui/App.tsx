import { useEffect, useState } from "react";
import { seedFromUrl } from "../app/game-state";
import { actions, getUi, useGame, type UiState } from "../app/store";
import { foodConsumption, productionPreview } from "../core/economy/economy";
import { idleWorkers } from "../core/helpers";
import { art, hideOnError } from "./art";
import { DebugPanel, DevGrid } from "./DevTools";
import { IconWarn } from "./Icons";
import { EventDialog, GameOverDialog, ReportDialog } from "./Dialogs";
import { MapView } from "./MapView";
import { RegionInfo } from "./RegionInfo";
import { SettlementPanel } from "./SettlementPanel";
import { describeOrder } from "./format";
import { SquadPanel } from "./SquadPanel";
import { TopBar } from "./TopBar";

const DEV = new URLSearchParams(window.location.search).get("dev") === "1";

declare global {
  interface Window {
    __dw?: { getUi: typeof getUi; actions: typeof actions };
  }
}
if (DEV) window.__dw = { getUi, actions };

export function App() {
  const ui = useGame();
  const [tab, setTab] = useState<"settlement" | "squads">("settlement");
  const [grid, setGrid] = useState(false);

  useEffect(() => {
    if (ui.lastError) {
      const t = setTimeout(() => actions.clearError(), 3500);
      return () => clearTimeout(t);
    }
  }, [ui.lastError]);

  if (!ui.game) return <Intro ui={ui} />;
  const s = ui.game;

  return (
    <div className="app">
      <TopBar ui={ui} />
      <main className="main">
        <MapView ui={ui} />
        <aside className="side">
          <RegionInfo ui={ui} />
          <nav className="tabs">
            <button type="button" className={tab === "settlement" ? "active" : ""} onClick={() => setTab("settlement")} data-testid="tab-settlement">
              Siedlung
            </button>
            <button type="button" className={tab === "squads" ? "active" : ""} onClick={() => setTab("squads")} data-testid="tab-squads">
              Trupps
            </button>
          </nav>
          {tab === "settlement" ? <SettlementPanel ui={ui} /> : <SquadPanel ui={ui} />}
        </aside>
      </main>
      <footer className="bottombar">
        <Warnings ui={ui} />
        {ui.lastError && (
          <span className="error" role="alert" data-testid="error">
            {ui.lastError}
          </span>
        )}
        <button type="button" className="primary end-turn" disabled={s.phase !== "planning"} onClick={() => actions.endTurn()} data-testid="end-turn">
          Runde beenden
        </button>
      </footer>
      {ui.openReport ? <ReportDialog report={ui.openReport} /> : s.currentEvent ? <EventDialog ui={ui} /> : null}
      {!ui.openReport && s.phase === "over" && <GameOverDialog ui={ui} />}
      {DEV && <DebugPanel ui={ui} onToggleGrid={() => setGrid(!grid)} />}
      {DEV && grid && <DevGrid />}
    </div>
  );
}

function Warnings({ ui }: { ui: UiState }) {
  const { data, game: s } = ui;
  if (!s) return null;
  const list: string[] = [];
  const p = productionPreview(data, s);
  const need = foodConsumption(data, s).total;
  if (s.resources.food + p.food + p.regionFood < need) list.push("Die Nahrung reicht diese Runde nicht!");
  if (s.construction && s.jobs.build === 0) list.push("Niemand arbeitet am Bau.");
  if (!s.construction && s.jobs.build > 0) list.push(`${s.jobs.build} Bauarbeiter ohne Bauauftrag.`);
  if (idleWorkers(s) > 3) list.push(`${idleWorkers(s)} Leute sind untätig${s.construction ? "" : " – beginne einen Bau und teile Bauarbeiter ein"}.`);
  for (const q of s.squads) {
    if (q.leaderId && !q.order) list.push(`Trupp ${q.id.slice(1)} hat keinen Befehl (${describeOrder(data, s, null)}).`);
  }
  return (
    <ul className="warnings" data-testid="warnings">
      {list.map((w) => (
        <li key={w}>
          <IconWarn />
          {w}
        </li>
      ))}
    </ul>
  );
}

function Intro({ ui }: { ui: UiState }) {
  return (
    <main className="intro">
      <div className="intro-art">
        <img src={art.combat("retreat")} alt="" onError={hideOnError} />
      </div>
      <div className="intro-text-col">
        <h1 data-testid="title">Dreißig Winter</h1>
        <p className="subtitle">{ui.data.scenario.title}</p>
        <p className="modal-ornament" aria-hidden="true">
          ❧ ✠ ❧
        </p>
        <p className="intro-text">{ui.data.scenario.introText}</p>
        <ul className="intro-help">
          <li>Teile die Leute auf Feld, Holz und Bau auf und baue die Siedlung aus.</li>
          <li>Schicke Trupps unter benannten Anführern aus: erkunden, sammeln, Regionen sichern.</li>
          <li>Sorge vor: Im Winter wächst nichts, und ohne Brennholz erfriert ihr.</li>
          <li>Alle Werte haben Erklärungen. Fahre mit der Maus darüber.</li>
        </ul>
        <button type="button" className="primary" onClick={() => actions.newGame(seedFromUrl(window.location.search))} data-testid="new-game">
          Neue Partie
        </button>
        <footer className="note">Prototyp · Phase 1</footer>
      </div>
    </main>
  );
}
