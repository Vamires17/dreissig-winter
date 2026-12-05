import { actions, type UiState } from "../app/store";
import { dateLabel } from "../core/calendar";
import { optionAvailable } from "../core/events/events";
import type { ReportEntry, TurnReport } from "../core/types";
import { fmt } from "./format";
import { art, hideOnError } from "./art";
import { Tip } from "./Tip";

function Ornament() {
  return (
    <p className="modal-ornament" aria-hidden="true">
      ❧ ✠ ❧
    </p>
  );
}

const KEY_LABEL: Record<string, string> = {
  food: "Nahrung",
  material: "Material",
  firewood: "Brennholz",
  morale: "Moral",
  population: "Einwohner",
};

export function EntryList({ entries }: { entries: ReportEntry[] }) {
  const withDelta = entries.filter((e) => e.delta !== undefined && Math.abs(e.delta) >= 0.05);
  const notes = entries.filter((e) => e.delta === undefined);
  const groups = new Map<string, ReportEntry[]>();
  for (const e of withDelta) groups.set(e.key, [...(groups.get(e.key) ?? []), e]);
  return (
    <div className="entries">
      {notes.length > 0 && (
        <ul className="notes">
          {notes.map((e, i) => (
            <li key={i} className={`entry-note entry-${e.key}`}>
              {e.text}
            </li>
          ))}
        </ul>
      )}
      <div className="deltas">
        {["population", "food", "material", "firewood", "morale"]
          .filter((k) => groups.has(k))
          .map((k) => {
            const list = groups.get(k) ?? [];
            const sum = list.reduce((s, e) => s + (e.delta ?? 0), 0);
            return (
              <div key={k} className="delta-group">
                <h4>
                  {KEY_LABEL[k]} <span className={sum >= 0 ? "up" : "down"}>{fmt(sum, true)}</span>
                </h4>
                <ul>
                  {list.map((e, i) => (
                    <li key={i}>
                      <span className={(e.delta ?? 0) >= 0 ? "up" : "down"}>{fmt(e.delta ?? 0, true)}</span> {e.text}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
      </div>
    </div>
  );
}

const OUTCOME: Record<string, string> = { clear: "Klarer Sieg", narrow: "Knapper Sieg", retreat: "Rückzug", defeat: "Niederlage" };

export function ReportDialog({ report }: { report: TurnReport }) {
  return (
    <div className="modal-backdrop">
      <div className="modal report" role="dialog" aria-label="Rundenbericht" data-testid="report">
        <h2>Chronik</h2>
        <p className="event-date">{report.dateLabel}</p>
        <Ornament />
        {report.combats.map((c, i) => (
          <div key={i} className={`combat ${c.outcome}`} data-testid="combat-result">
            <div className="combat-art" aria-hidden="true">
              <img src={art.combat(c.outcome)} alt="" onError={hideOnError} />
            </div>
            <div className="combat-text">
              <h3>
                {OUTCOME[c.outcome]} in {c.regionName} <span className="muted">gegen {c.enemy}</span>
              </h3>
              <p className="chronicle">„{c.chronicle}“</p>
              <p className="small-text">
                Verluste: {c.losses} · Überlebende: {c.survivors}
                {c.leaderWound === "threshold" ? ` · ${c.leaderName} an der Todesschwelle` : ""}
                {c.leaderWound === "wounded" ? ` · ${c.leaderName} verwundet` : ""}
                {c.leaderWound === "dead" ? ` · ${c.leaderName} gefallen` : ""}
              </p>
            </div>
          </div>
        ))}
        <EntryList entries={report.entries} />
        <button type="button" className="primary" onClick={() => actions.closeReport()} data-testid="close-report" autoFocus>
          Weiter
        </button>
      </div>
    </div>
  );
}

export function EventDialog({ ui }: { ui: UiState }) {
  const { data, game: s } = ui;
  if (!s?.currentEvent) return null;
  const event = data.events[s.currentEvent.eventId];
  if (!event) return null;
  const result = s.currentEvent.resultText;
  return (
    <div className="modal-backdrop">
      <div className="modal event" role="dialog" aria-label={event.title} data-testid="event-dialog">
        <p className="event-date">{dateLabel(data, s.turn)}</p>
        <h2>{event.title}</h2>
        <Ornament />
        <p className="event-text">{event.text}</p>
        {result === undefined ? (
          <div className="options">
            {event.options.map((o) => {
              const ok = optionAvailable(data, s, o);
              return (
                <button
                  key={o.id}
                  type="button"
                  disabled={!ok}
                  onClick={() => actions.chooseOption(o.id)}
                  data-testid={`event-option-${o.id}`}
                  title={ok ? o.description : "Nicht verfügbar"}
                >
                  <b>{o.label}</b>
                  <span>{o.description}</span>
                  {!ok && <span className="muted">{o.requires?.building ? `Braucht: ${data.buildings[o.requires.building]?.displayName}` : "Braucht einen schriftkundigen Anführer"}</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <p className="event-result" data-testid="event-result">
              {result}
            </p>
            <EntryList entries={ui.eventEntries} />
            <button type="button" className="primary" onClick={() => actions.closeEventResult()} data-testid="close-event" autoFocus>
              Weiter
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function GameOverDialog({ ui }: { ui: UiState }) {
  const s = ui.game;
  if (!s?.outcome) return null;
  const o = s.outcome;
  return (
    <div className="modal-backdrop">
      <div className={`modal gameover ${o.victory ? "victory" : "defeat"}`} role="dialog" aria-label="Partieende" data-testid="game-over">
        <h2>{o.victory ? "Überlebt" : "Untergegangen"}</h2>
        <Ornament />
        <div className="combat-art" aria-hidden="true">
          <img src={art.combat(o.victory ? "clear" : "defeat")} alt="" onError={hideOnError} />
        </div>
        <p className="chronicle">{o.chronicle}</p>
        {o.victory && (
          <p className="score">
            <Tip
              tip={`Punkte: Einwohner ×${ui.data.rules.game.score.perPopulation}, gesicherte Regionen ×${ui.data.rules.game.score.perSecuredRegion}, lebende Anführer ×${ui.data.rules.game.score.perLivingLeader}, Moral ×${ui.data.rules.game.score.perMoralePoint}.`}
            >
              {o.score} Punkte · Rang: <b data-testid="rank">{o.rankName}</b>
            </Tip>
          </p>
        )}
        <p className="small-text">
          Seed {s.seed} · {s.population} Einwohner · {s.leaders.filter((l) => l.alive).length} Anführer am Leben
        </p>
        <button type="button" className="primary" onClick={() => actions.newGame(Math.floor(Math.random() * 1_000_000))} data-testid="new-game-again">
          Neue Partie
        </button>
      </div>
    </div>
  );
}
