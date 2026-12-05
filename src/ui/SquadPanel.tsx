import { useState } from "react";
import { actions, type UiState } from "../app/store";
import { prognosis, tacticAllowed } from "../core/combat/auto-resolver";
import type { GameData } from "../core/data-loader";
import { availableWorkers, leaderIsDeployed, leaderLevel, leaderTraits, regionById } from "../core/helpers";
import { TACTICS, type TacticId } from "../core/schemas";
import { gatheredThisSeason, moveTargets, validateOrder } from "../core/squads/squads";
import type { GameState, Leader, Squad, SquadOrder } from "../core/types";
import { describeOrder } from "./format";
import { art, hideOnError } from "./art";
import { Tip } from "./Tip";

const HEALTH: Record<Leader["health"], string> = { healthy: "gesund", wounded: "verwundet", threshold: "an der Todesschwelle" };
const EQUIP = ["Knüppel und Sensen", "Äxte und Spieße", "Spieße und alte Harnische", "einzelne Musketen"];

export function Portrait({ leader, small }: { leader: Leader; small?: boolean }) {
  const state = leader.alive ? leader.health : "dead";
  return (
    <span className={`portrait ${state} ${small ? "small" : ""}`} data-testid={`portrait-${leader.id}`}>
      <img src={art.leader(leader.archetypeId)} alt="" onError={hideOnError} />
    </span>
  );
}

export function LeaderLine({ data, leader }: { data: GameData; leader: Leader }) {
  const level = leaderLevel(data, leader);
  const next = data.rules.squad.experience.levels.find((l) => l.minXp > leader.xp);
  return (
    <span className={`leader ${leader.alive ? leader.health : "dead"}`}>
      <Tip tip={data.archetypes[leader.archetypeId]?.description ?? ""}>
        <b>{leader.name}</b> <span className="muted">{data.archetypes[leader.archetypeId]?.displayName}</span>
      </Tip>{" "}
      {leaderTraits(data, leader).map((t) => (
        <Tip key={t.id} tip={t.description} className="trait">
          {t.displayName}
        </Tip>
      ))}{" "}
      <Tip
        tip={`Erfahrung ${leader.xp} EP. ${level.name}${level.strengthBonus ? ` (+${Math.round(level.strengthBonus * 100)} % Stärke)` : ""}.${next ? ` Nächste Stufe „${next.name}“ ab ${next.minXp} EP.` : ""}`}
        className="level"
      >
        {level.name}
      </Tip>{" "}
      {!leader.alive ? (
        <span className="dead-tag">gefallen</span>
      ) : leader.health !== "healthy" ? (
        <Tip
          tip={leader.health === "threshold" ? "Schwer verwundet. Noch ein Rückschlag kann tödlich sein. Erholt sich nur im Lager." : "Verwundet: weniger Stärke. Erholt sich im Lager."}
          className="health"
        >
          {HEALTH[leader.health]} ({leader.healTurnsLeft})
        </Tip>
      ) : null}
    </span>
  );
}

export function SquadPanel({ ui }: { ui: UiState }) {
  const { data, game: s } = ui;
  if (!s) return null;
  return (
    <section className="panel" data-testid="squad-panel">
      {s.squads.map((q, i) => (
        <SquadCard key={q.id} ui={ui} s={s} squad={q} index={i} />
      ))}
      <h2>Anführer</h2>
      <ul className="leaders">
        {s.leaders.map((l) => (
          <li key={l.id}>
            <Portrait leader={l} small />
            <LeaderLine data={data} leader={l} />
            {l.alive && !leaderIsDeployed(s, l.id) && <span className="muted leader-where">im Lager</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SquadCard({ ui, s, squad, index }: { ui: UiState; s: GameState; squad: Squad; index: number }) {
  const { data } = ui;
  const locked = s.phase !== "planning";
  const r = data.rules.squad;
  const resting = s.leaders.filter((l) => l.alive && !leaderIsDeployed(s, l.id) && l.health !== "threshold");
  const [leaderId, setLeaderId] = useState<string>("");
  const [size, setSize] = useState(5);
  const [tactic, setTactic] = useState<TacticId>("caution");
  const effectiveLeader = leaderId && resting.some((l) => l.id === leaderId) ? leaderId : (resting[0]?.id ?? "");
  const title = `Trupp ${index + 1}`;
  const selected = ui.selectedSquadId === squad.id;

  if (!squad.leaderId) {
    const maxSize = Math.min(r.maxSize, availableWorkers(s));
    const upgradeCost = data.rules.economy.equipmentUpgradeCost[squad.equipment];
    return (
      <div className="squad-card home" data-testid={`squad-${squad.id}`}>
        <h2>
          {title} <span className="muted">im Lager</span>
        </h2>
        <p className="small-text">
          Ausrüstung: <Tip tip="Jede Stufe: +25 % Stärke. Verbessern dauert 1 Runde im Lager.">Stufe {squad.equipment} ({EQUIP[squad.equipment]})</Tip>
          {squad.upgrading ? " · wird verbessert" : ""}{" "}
          {squad.equipment < 3 && !squad.upgrading && (
            <button type="button" className="small" disabled={locked || s.resources.material < (upgradeCost ?? Infinity)} onClick={() => actions.upgrade(squad.id)} data-testid={`upgrade-${squad.id}`}>
              Verbessern ({upgradeCost} Mat.)
            </button>
          )}
        </p>
        {resting.length === 0 ? (
          <p className="muted">Kein einsatzfähiger Anführer im Lager.</p>
        ) : (
          <div className="deploy">
            <select value={effectiveLeader} onChange={(e) => setLeaderId(e.target.value)} disabled={locked} data-testid={`deploy-leader-${squad.id}`} aria-label="Anführer">
              {resting.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({data.archetypes[l.archetypeId]?.displayName}
                  {l.health !== "healthy" ? ", verwundet" : ""})
                </option>
              ))}
            </select>
            <span className="stepper">
              <button type="button" onClick={() => setSize(Math.max(r.minSize, size - 1))} aria-label="Weniger Leute">
                −
              </button>
              <span data-testid={`deploy-size-${squad.id}`}>{Math.min(size, Math.max(r.minSize, maxSize))}</span>
              <button type="button" onClick={() => setSize(Math.min(maxSize, size + 1))} aria-label="Mehr Leute">
                +
              </button>
            </span>
            <Tip tip={`${r.minSize}–${r.maxSize} Leute. Sie fehlen dann bei der Arbeit, und jeder Trupp braucht ${r.foodPerSquad} Nahrung extra pro Runde.`}>
              <button
                type="button"
                disabled={locked || squad.upgrading || maxSize < r.minSize}
                onClick={() => actions.deploy(squad.id, effectiveLeader, Math.min(size, maxSize))}
                data-testid={`deploy-${squad.id}`}
              >
                Ausrücken
              </button>
            </Tip>
          </div>
        )}
      </div>
    );
  }

  const leader = s.leaders.find((l) => l.id === squad.leaderId);
  const region = regionById(s, squad.location);
  if (!leader || !region) return null;
  const isHome = region.id === s.homeRegionId;
  const order = squad.order;
  const err = (o: SquadOrder) => (locked ? "Erst das Ereignis entscheiden." : validateOrder(data, s, squad, o));
  const targets = moveTargets(data, s, squad);
  const tacticOk = tacticAllowed(data, region, tactic);
  const prog = !isHome && region.state !== "secured" ? prognosis(data, s, { squad, leader, region, tactic: tacticOk ? tactic : "caution" }) : null;

  return (
    <div className={`squad-card out ${selected ? "selected" : ""}`} data-testid={`squad-${squad.id}`} onClick={() => actions.selectSquad(squad.id)}>
      <h2>
        {title} <span className="muted">· {squad.size} Leute · Ausrüstung {squad.equipment}</span>
      </h2>
      <div className="squad-head">
        <Portrait leader={leader} />
        <div>
          <LeaderLine data={data} leader={leader} />
      <p className="small-text">
        Standort: <b>{region.name}</b> ({data.regionTypes[region.typeId]?.displayName}, {region.state === "secured" ? "gesichert" : region.state === "explored" ? "erkundet" : "unerkundet"})
        {!isHome && (region.state === "explored" || region.state === "secured") ? ` · Gefahr ${region.danger}` : ""}
      </p>
        </div>
      </div>
      <div className="tactic">
        <Tip tip="Gilt für Erkunden (falls es zur Begegnung kommt) und Sichern.">Taktik:</Tip>
        {TACTICS.map((t) => (
          <label key={t} className={tacticAllowed(data, region, t) ? "" : "disabled"}>
            <input type="radio" name={`tactic-${squad.id}`} checked={tactic === t} disabled={!tacticAllowed(data, region, t)} onChange={() => {
                setTactic(t);
                if (order && (order.type === "explore" || order.type === "secure")) actions.order(squad.id, { ...order, tactic: t });
              }} />
            <Tip tip={data.rules.combat.tactics[t].description}>{data.rules.combat.tactics[t].displayName}</Tip>
          </label>
        ))}
      </div>
      {prog && (
        <p className="prognosis" data-testid={`prognosis-${squad.id}`}>
          Prognose gegen {data.regionTypes[region.typeId]?.enemy}: <b>{region.state === "visible" ? "unbekannt (erst erkunden)" : prog}</b>
        </p>
      )}
      <div className="orders">
        <OrderButton label="Erkunden" order={{ type: "explore", tactic: tacticOk ? tactic : "caution" }} current={order} err={err} squadId={squad.id} tip="Region erkunden: Funde, Gefahr wird sichtbar, Nachbarn werden aufgedeckt. Es kann zu einer Begegnung kommen." />
        <OrderButton label="Sichern" order={{ type: "secure", tactic: tacticOk ? tactic : "caution" }} current={order} err={err} squadId={squad.id} tip="Kampf gegen die Gefahr der Region. Bei Sieg liefert sie jede Runde Ertrag, aber das Überfallrisiko steigt." />
        <OrderButton
          label={gatheredThisSeason(data, s, region) ? "Sammeln (ausgeschöpft)" : "Sammeln"}
          order={{ type: "gather" }}
          current={order}
          err={err}
          squadId={squad.id}
          tip="Einmaliger Ertrag der Region, einmal pro Jahreszeit."
        />
        <OrderButton label="Heimkehren" order={{ type: "return" }} current={order} err={err} squadId={squad.id} tip="Trupp löst sich auf, die Leute arbeiten wieder im Lager." />
      </div>
      <div className="move">
        <Tip tip="Ziel wählen oder auf der Karte nachsehen (Ziele sind hervorgehoben). Auf der Heerstraße bis zu 2 Regionen weit.">Ziehen nach:</Tip>
        <select
          value={order?.type === "move" ? order.targetId : ""}
          disabled={locked}
          onChange={(e) => actions.order(squad.id, e.target.value ? { type: "move", targetId: e.target.value } : null)}
          data-testid={`move-${squad.id}`}
          aria-label="Ziel"
        >
          <option value="">– bleiben –</option>
          {targets.map((id) => {
            const t = regionById(s, id);
            return (
              <option key={id} value={id}>
                {t?.name} ({data.regionTypes[t?.typeId ?? ""]?.displayName})
              </option>
            );
          })}
        </select>
      </div>
      <p className="current-order" data-testid={`order-${squad.id}`}>
        Befehl: <b>{describeOrder(data, s, order)}</b>
      </p>
    </div>
  );
}

function OrderButton(props: {
  label: string;
  order: SquadOrder;
  current: SquadOrder | null;
  err: (o: SquadOrder) => string | null;
  squadId: string;
  tip: string;
}) {
  const e = props.err(props.order);
  const active = props.current?.type === props.order.type;
  return (
    <Tip tip={e ? `${props.tip} – ${e}` : props.tip}>
      <button
        type="button"
        className={active ? "active" : ""}
        disabled={!!e}
        onClick={() => actions.order(props.squadId, active ? null : props.order)}
        data-testid={`order-${props.squadId}-${props.order.type}`}
      >
        {props.label}
      </button>
    </Tip>
  );
}
