import type { UiState } from "../app/store";
import { dateLabel, nextSeason, seasonOf, turnsUntilNextSeason } from "../core/calendar";
import { firewoodConsumption, foodConsumption, productionPreview } from "../core/economy/economy";
import { availableWorkers, foodStorage, housing, membersOut, moraleTier, spoilageMod } from "../core/helpers";
import { fmt } from "./format";
import { IconBread, IconCandle, IconFirewood, IconMaterial, IconPeople } from "./Icons";
import { Tip } from "./Tip";

function lastDelta(ui: UiState, key: string): number | null {
  const r = ui.game?.lastReport;
  if (!r) return null;
  return r.entries.filter((e) => e.key === key && e.delta !== undefined).reduce((s, e) => s + (e.delta ?? 0), 0);
}

export function TopBar({ ui }: { ui: UiState }) {
  const { data, game: s } = ui;
  if (!s) return null;
  const turn = Math.min(s.turn, data.rules.game.totalTurns - 1);
  const season = seasonOf(data, turn);
  const sr = data.rules.season.seasons[season];
  const next = data.rules.season.seasons[nextSeason(season)];
  const p = productionPreview(data, s);
  const cons = foodConsumption(data, s);
  const spoil = s.resources.food * data.rules.economy.spoilageRate * spoilageMod(data, s);
  const foodTrend = p.food + p.regionFood - cons.total - spoil;
  const woodUse = firewoodConsumption(data, s);
  const tier = moraleTier(data, s.resources.morale);
  const popDelta = lastDelta(ui, "population");
  const moraleDelta = lastDelta(ui, "morale");

  return (
    <header className="topbar" data-testid="topbar">
      <div className="date">
        <Tip
          tip={
            <>
              <b>{sr.displayName}</b>: {sr.description}
              <br />
              <br />
              In {turnsUntilNextSeason(data, turn)} {turnsUntilNextSeason(data, turn) === 1 ? "Runde" : "Runden"}: <b>{next.displayName}</b>. {next.description}
            </>
          }
        >
          <span data-testid="date">{dateLabel(data, turn)}</span>
          <span className="season">
            {sr.displayName} · danach {next.displayName} ({turnsUntilNextSeason(data, turn)})
          </span>
        </Tip>
        <Tip tip="Eine Runde ist ein halber Monat. Ziel: bis zum Ende des Winters (Runde 24) durchhalten.">
          <span className="turn" data-testid="turn">
            Runde {Math.min(s.turn + 1, data.rules.game.totalTurns)} / {data.rules.game.totalTurns}
          </span>
        </Tip>
      </div>
      <div className="resources">
        <Res
          id="population"
          label="Einwohner"
          value={fmt(s.population)}
          trend={popDelta}
          tip={
            <>
              {s.population} Einwohner, davon {membersOut(s)} in Trupps und {availableWorkers(s)} im Lager.
              <br />
              Wohnraum: {housing(data, s)}. Wachstum nur mit Nahrungsüberschuss, Wohnraum und Moral ab {data.rules.economy.growth.minMorale}.
            </>
          }
        />
        <Res
          id="food"
          label="Nahrung"
          value={`${fmt(s.resources.food)} / ${foodStorage(data, s)}`}
          trend={foodTrend}
          tip={
            <>
              Vorrat und Lagerlimit. Prognose für diese Runde: Felder {fmt(p.food, true)}, Regionen {fmt(p.regionFood, true)}, Einwohner{" "}
              {fmt(-cons.population)}
              {cons.squads ? `, Trupps ${fmt(-cons.squads)}` : ""}, Verderb {fmt(-spoil)}.
              <br />
              Fehlt Nahrung, sterben Menschen und die Moral sinkt.
            </>
          }
        />
        <Res
          id="material"
          label="Material"
          value={fmt(s.resources.material)}
          trend={p.material + p.regionMaterial}
          tip={<>Holz, Steine und Eisenreste für Bau und Ausrüstung. Prognose: Holzarbeit {fmt(p.material, true)}, Regionen {fmt(p.regionMaterial, true)}.</>}
        />
        <Res
          id="firewood"
          label="Brennholz"
          value={fmt(s.resources.firewood)}
          trend={p.firewood - woodUse}
          tip={
            <>
              Wird nur im Winter verbraucht: {data.rules.economy.firewoodPerPopulationWinter} pro Einwohner und Runde (jetzt {fmt(woodUse)}). Fehlt es, erfrieren Menschen.
              <br />
              Prognose: Holzarbeit {fmt(p.firewood, true)}.
            </>
          }
        />
        <Res
          id="morale"
          label="Moral"
          value={`${fmt(s.resources.morale)} · ${tier.name}`}
          trend={moraleDelta}
          warn={s.resources.morale < data.rules.game.defeat.moraleThreshold}
          tip={
            <>
              Stimmung der Gemeinde (0–100). Jetzt: <b>{tier.name}</b> ({tier.description}).
              <br />
              ≥ 70 Zuversicht (+10 % Produktion) · 40–69 gefasst · 20–39 Verzweiflung (−20 %) · unter 20 Unruhe: Abwanderung. Drei Runden
              unter {data.rules.game.defeat.moraleThreshold} in Folge, und die Gemeinde zerstreut sich.
              {s.moraleLowStreak > 0 ? ` Schon ${s.moraleLowStreak} Runde(n) unter ${data.rules.game.defeat.moraleThreshold}!` : ""}
            </>
          }
        />
      </div>
    </header>
  );
}

const RESOURCE_ICONS = {
  population: IconPeople,
  food: IconBread,
  material: IconMaterial,
  firewood: IconFirewood,
  morale: IconCandle,
} as const;

function Res(props: { id: keyof typeof RESOURCE_ICONS; label: string; value: string; trend: number | null; tip: React.ReactNode; warn?: boolean }) {
  const t = props.trend;
  const Icon = RESOURCE_ICONS[props.id];
  return (
    <Tip tip={props.tip} className={`res ${props.warn ? "warn" : ""}`}>
      <span className="res-icon">
        <Icon />
      </span>
      <span className="res-label">{props.label}</span>
      <span className="res-value" data-testid={`res-${props.id}`}>
        {props.value}
      </span>
      {t !== null && Math.abs(t) >= 0.05 && <span className={`trend ${t > 0 ? "up" : "down"}`}>{fmt(t, true)}</span>}
    </Tip>
  );
}
