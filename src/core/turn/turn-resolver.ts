import { dateLabel } from "../calendar";
import type { GameData } from "../data-loader";
import {
  normalizeJobs,
  resolveConsumption,
  resolveConstruction,
  resolveMorale,
  resolvePopulation,
  resolveProduction,
} from "../economy/economy";
import { drawEvent } from "../events/events";
import { addEntry, clamp, leaderIsDeployed, round1 } from "../helpers";
import { Rng } from "../rng";
import { computeOutcome } from "../score";
import { resolveSquads } from "../squads/squads";
import type { GameState, ReportEntry, TurnReport } from "../types";

/**
 * Auflösung einer Runde in der verbindlichen Reihenfolge aus Spec 3.2:
 * a) Trupps und Kämpfe · b) Produktion · c) Bau · d) Verbrauch · e) Moral · f) Bevölkerung · g) Zähler, Sieg/Niederlage.
 * Danach wird das Ereignis der nächsten Runde gezogen (Phase 1 der nächsten Runde).
 */
export const RESOLUTION_ORDER = [
  "squads",
  "production",
  "construction",
  "consumption",
  "morale",
  "population",
  "counters",
] as const;

export function resolveTurn(data: GameData, s: GameState, trace?: (step: (typeof RESOLUTION_ORDER)[number]) => void): TurnReport {
  if (s.phase !== "planning") throw new Error(`Runde kann in Phase ${s.phase} nicht aufgelöst werden`);
  const rng = new Rng(0);
  rng.setState(s.rngState);
  const entries: ReportEntry[] = [];
  const turn = s.turn;
  normalizeJobs(data, s);

  trace?.("squads");
  const combats = resolveSquads(data, s, rng, entries);
  normalizeJobs(data, s);

  trace?.("production");
  const foodBefore = s.resources.food;
  resolveProduction(data, s, entries);

  trace?.("construction");
  resolveConstruction(data, s, entries);

  trace?.("consumption");
  const consumption = resolveConsumption(data, s, foodBefore, entries);

  trace?.("morale");
  resolveMorale(data, s, entries);

  trace?.("population");
  resolvePopulation(data, s, rng, consumption, entries);
  s.resources.morale = round1(clamp(s.resources.morale, data.rules.morale.min, data.rules.morale.max));

  trace?.("counters");
  // Ausrüstung fertig, Anführer heilen, Flags herunterzählen
  for (const q of s.squads) {
    if (q.upgrading) {
      q.upgrading = false;
      q.equipment = Math.min(data.rules.economy.equipmentUpgradeCost.length, q.equipment + 1);
      addEntry(entries, "squad", `Ausrüstung von Trupp ${q.id.toUpperCase()} verbessert (Stufe ${q.equipment}).`);
    }
  }
  for (const l of s.leaders) {
    if (!l.alive || l.health === "healthy" || leaderIsDeployed(s, l.id)) continue;
    l.healTurnsLeft -= 1;
    if (l.healTurnsLeft <= 0) {
      l.health = l.health === "threshold" ? "wounded" : "healthy";
      l.healTurnsLeft = l.health === "wounded" ? data.rules.combat.healTurns.wounded : 0;
      addEntry(entries, "leader", `${l.name} ist ${l.health === "healthy" ? "genesen" : "über den Berg, aber noch verwundet"}.`);
    }
  }
  for (const k of Object.keys(s.flags)) {
    s.flags[k] = (s.flags[k] ?? 0) - 1;
    if ((s.flags[k] ?? 0) <= 0) delete s.flags[k];
  }

  const report: TurnReport = { turn, dateLabel: dateLabel(data, turn), entries, combats };
  s.lastReport = report;
  s.history.push({
    turn,
    population: s.population,
    food: s.resources.food,
    morale: s.resources.morale,
    secured: s.regions.filter((r) => r.state === "secured" && r.id !== s.homeRegionId).length,
  });

  // Niederlage / Sieg
  const g = data.rules.game;
  s.moraleLowStreak = s.resources.morale < g.defeat.moraleThreshold ? s.moraleLowStreak + 1 : 0;
  s.turn += 1;
  if (s.population <= 0) {
    s.outcome = computeOutcome(data, s, false, "Niemand ist mehr übrig.");
  } else if (s.moraleLowStreak >= g.defeat.moraleTurnsInRow) {
    s.outcome = computeOutcome(data, s, false, "Die Gemeinde hat sich zerstreut.");
  } else if (s.turn >= g.totalTurns) {
    s.outcome = computeOutcome(data, s, true, "Ihr habt den Winter überstanden.");
  }

  if (s.outcome) {
    s.phase = "over";
  } else {
    const eventId = drawEvent(data, s, rng);
    s.currentEvent = eventId ? { eventId } : null;
    s.phase = eventId ? "event" : "planning";
  }
  s.rngState = rng.getState();
  return report;
}
