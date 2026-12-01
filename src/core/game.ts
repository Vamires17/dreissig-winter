import type { GameData } from "./data-loader";
import { normalizeJobs } from "./economy/economy";
import { resolveEventChoice } from "./events/events";
import { availableWorkers, buildingCount, createLeader, workerSlots } from "./helpers";
import { Rng } from "./rng";
import type { JobId } from "./schemas";
import { validateDeploy, validateOrder } from "./squads/squads";
import { resolveTurn } from "./turn/turn-resolver";
import type { GameState, ReportEntry, SquadOrder, TurnReport } from "./types";
import { generateMap } from "./world/map-generator";

/**
 * Öffentliche Schnittstelle der Spiellogik. Alle Befehle verändern den Zustand direkt
 * und geben einen Fehlertext zurück (oder null bei Erfolg). Kein DOM, kein Zufall außer Rng.
 */
export function createGame(data: GameData, seed: number): GameState {
  const rng = new Rng(seed);
  const g = data.rules.game;
  const s: GameState = {
    seed,
    rngState: 0,
    turn: 0,
    phase: "planning",
    resources: { food: g.start.food, material: g.start.material, firewood: g.start.firewood, morale: g.start.morale },
    population: g.start.population,
    jobs: { field: 0, wood: 0, build: 0 },
    firewoodShare: data.rules.economy.defaultFirewoodShare,
    buildings: { camp: 1 },
    construction: null,
    regions: [],
    homeRegionId: "",
    squads: [],
    leaders: [],
    flags: {},
    eventHistory: {},
    pendingEventIds: [],
    currentEvent: null,
    moraleLowStreak: 0,
    lastReport: null,
    history: [],
    outcome: null,
    nextId: 0,
  };

  const { regions, homeId } = generateMap(data, rng);
  s.regions = regions;
  s.homeRegionId = homeId;

  const archetypes = rng.shuffle(Object.keys(data.archetypes).sort()).slice(0, g.startLeaders);
  for (const a of archetypes) s.leaders.push(createLeader(data, s, rng, a));
  for (let i = 1; i <= data.rules.squad.maxSquads; i++) {
    s.squads.push({ id: `t${i}`, leaderId: null, size: 0, equipment: 0, location: null, lastLocation: null, order: null, upgrading: false });
  }

  // Startverteilung: Felder und Holz voll, der Rest ist untätig, bis ein Bau beginnt
  const slots = workerSlots(data, s);
  s.jobs.field = Math.min(slots.field, s.population);
  s.jobs.wood = Math.min(slots.wood, s.population - s.jobs.field);
  s.jobs.build = 0;

  s.rngState = rng.getState();
  return s;
}

function withRng<T>(s: GameState, f: (rng: Rng) => T): T {
  const rng = new Rng(0);
  rng.setState(s.rngState);
  const result = f(rng);
  s.rngState = rng.getState();
  return result;
}

function requirePlanning(s: GameState): string | null {
  if (s.phase === "over") return "Die Partie ist vorbei.";
  if (s.phase === "event") return "Erst das Ereignis entscheiden.";
  return null;
}

export function setJob(data: GameData, s: GameState, job: Exclude<JobId, "idle">, count: number): string | null {
  const err = requirePlanning(s);
  if (err) return err;
  const slots = workerSlots(data, s);
  const max = job === "build" ? Infinity : slots[job];
  const others = (["field", "wood", "build"] as const).filter((j) => j !== job).reduce((sum, j) => sum + s.jobs[j], 0);
  const free = availableWorkers(s) - others;
  s.jobs[job] = Math.max(0, Math.min(Math.floor(count), max, free));
  return null;
}

export function setFirewoodShare(s: GameState, share: number): string | null {
  const err = requirePlanning(s);
  if (err) return err;
  s.firewoodShare = Math.max(0, Math.min(1, Math.round(share * 10) / 10));
  return null;
}

export function canBuild(data: GameData, s: GameState, buildingId: string): string | null {
  const b = data.buildings[buildingId];
  if (!b || !b.buildable) return "Dieses Gebäude kann nicht gebaut werden.";
  if (s.construction) return "Es wird schon gebaut.";
  if (buildingCount(s, buildingId) >= b.maxCount) return "Mehr davon geht nicht.";
  if (s.resources.material < b.materialCost) return `Zu wenig Material (${b.materialCost} nötig).`;
  return null;
}

export function startConstruction(data: GameData, s: GameState, buildingId: string): string | null {
  const err = requirePlanning(s) ?? canBuild(data, s, buildingId);
  if (err) return err;
  const b = data.buildings[buildingId];
  if (!b) return "Unbekanntes Gebäude.";
  s.resources.material -= b.materialCost;
  s.construction = { buildingId, progress: 0, required: b.buildTurns * data.rules.economy.standardBuildCrew };
  return null;
}

export function cancelConstruction(data: GameData, s: GameState): string | null {
  const err = requirePlanning(s);
  if (err) return err;
  if (!s.construction) return "Es wird nichts gebaut.";
  const b = data.buildings[s.construction.buildingId];
  if (b && s.construction.progress === 0) s.resources.material += b.materialCost;
  s.construction = null;
  return null;
}

export function deploySquad(data: GameData, s: GameState, squadId: string, leaderId: string, size: number): string | null {
  const err = requirePlanning(s);
  if (err) return err;
  const squad = s.squads.find((q) => q.id === squadId);
  if (!squad) return "Unbekannter Trupp.";
  const v = validateDeploy(data, s, squad, leaderId, size);
  if (v) return v;
  squad.leaderId = leaderId;
  squad.size = size;
  squad.location = s.homeRegionId;
  squad.lastLocation = null;
  squad.order = null;
  normalizeJobs(data, s);
  return null;
}

export function orderSquad(data: GameData, s: GameState, squadId: string, order: SquadOrder | null): string | null {
  const err = requirePlanning(s);
  if (err) return err;
  const squad = s.squads.find((q) => q.id === squadId);
  if (!squad) return "Unbekannter Trupp.";
  if (order) {
    const v = validateOrder(data, s, squad, order);
    if (v) return v;
  }
  squad.order = order;
  return null;
}

export function upgradeEquipment(data: GameData, s: GameState, squadId: string): string | null {
  const err = requirePlanning(s);
  if (err) return err;
  const squad = s.squads.find((q) => q.id === squadId);
  if (!squad) return "Unbekannter Trupp.";
  if (squad.leaderId) return "Ausrüstung nur im Lager verbessern.";
  if (squad.upgrading) return "Wird schon verbessert.";
  if (squad.equipment >= data.rules.economy.equipmentUpgradeCost.length) return "Beste Ausrüstung erreicht.";
  const cost = data.rules.economy.equipmentUpgradeCost[squad.equipment] ?? Infinity;
  if (s.resources.material < cost) return `Zu wenig Material (${cost} nötig).`;
  s.resources.material -= cost;
  squad.upgrading = true;
  return null;
}

export function chooseEventOption(data: GameData, s: GameState, optionId: string): { error: string | null; entries: ReportEntry[] } {
  if (s.phase !== "event" || !s.currentEvent) return { error: "Kein Ereignis offen.", entries: [] };
  const entries: ReportEntry[] = [];
  try {
    withRng(s, (rng) => resolveEventChoice(data, s, rng, optionId, entries));
  } catch (e) {
    return { error: (e as Error).message, entries };
  }
  s.phase = "planning";
  normalizeJobs(data, s);
  return { error: null, entries };
}

/** Ein Ereignis zu Partiebeginn ist nicht vorgesehen: die erste Runde startet in der Planung. */
export function endTurn(data: GameData, s: GameState): TurnReport | string {
  const err = requirePlanning(s);
  if (err) return err;
  return resolveTurn(data, s);
}

/** Nur für Tests und Debug: ein bestimmtes Ereignis sofort auslösen. */
export function debugTriggerEvent(data: GameData, s: GameState, eventId: string): string | null {
  if (!data.events[eventId]) return "Unbekanntes Ereignis.";
  if (s.phase === "over") return "Die Partie ist vorbei.";
  s.currentEvent = { eventId };
  s.phase = "event";
  return null;
}

/** Nur für Tests und Debug: zu einer Runde springen (ohne Auflösung). */
export function debugSetTurn(s: GameState, turn: number): void {
  s.turn = turn;
}
