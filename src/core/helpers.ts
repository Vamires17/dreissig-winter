import { seasonOf } from "./calendar";
import type { GameData } from "./data-loader";
import type { Rng } from "./rng";
import type { GameState, Leader, Region, ReportEntry, Squad } from "./types";

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const round1 = (v: number) => Math.round(v * 10) / 10;

export function moraleTier(data: GameData, morale: number) {
  const tiers = [...data.rules.morale.tiers].sort((a, b) => b.minMorale - a.minMorale);
  return tiers.find((t) => morale >= t.minMorale) ?? (tiers[tiers.length - 1] as (typeof tiers)[number]);
}

export const buildingCount = (s: GameState, id: string) => s.buildings[id] ?? 0;
export const hasBuilding = (s: GameState, id: string) => buildingCount(s, id) > 0;

function sumBuildings(data: GameData, s: GameState, f: (b: GameData["buildings"][string]) => number): number {
  let total = 0;
  for (const [id, n] of Object.entries(s.buildings)) {
    const b = data.buildings[id];
    if (b) total += f(b) * n;
  }
  return total;
}

export function workerSlots(data: GameData, s: GameState) {
  const base = data.rules.economy.baseWorkerSlots;
  return {
    field: base.field + sumBuildings(data, s, (b) => b.workerSlots.field ?? 0),
    wood: base.wood + sumBuildings(data, s, (b) => b.workerSlots.wood ?? 0),
  };
}

export const housing = (data: GameData, s: GameState) => data.rules.economy.baseHousing + sumBuildings(data, s, (b) => b.housing);
export const foodStorage = (data: GameData, s: GameState) =>
  data.rules.economy.baseFoodStorage + sumBuildings(data, s, (b) => b.storageBonus);
export function spoilageMod(data: GameData, s: GameState): number {
  let mod = 1;
  for (const [id, n] of Object.entries(s.buildings)) if (n > 0) mod *= data.buildings[id]?.spoilageMod ?? 1;
  return mod;
}
export const raidProtection = (data: GameData, s: GameState) =>
  clamp(sumBuildings(data, s, (b) => b.raidProtection), 0, 0.9);

export const deployedSquads = (s: GameState) => s.squads.filter((q) => q.leaderId !== null);
export const membersOut = (s: GameState) => deployedSquads(s).reduce((sum, q) => sum + q.size, 0);
export const availableWorkers = (s: GameState) => Math.max(0, s.population - membersOut(s));
export const assignedWorkers = (s: GameState) => s.jobs.field + s.jobs.wood + s.jobs.build;
export const idleWorkers = (s: GameState) => Math.max(0, availableWorkers(s) - assignedWorkers(s));

export const leaderById = (s: GameState, id: string | null): Leader | undefined =>
  id ? s.leaders.find((l) => l.id === id) : undefined;
export const regionById = (s: GameState, id: string | null): Region | undefined =>
  id ? s.regions.find((r) => r.id === id) : undefined;
export const livingLeaders = (s: GameState) => s.leaders.filter((l) => l.alive);
export const leaderIsDeployed = (s: GameState, leaderId: string) => s.squads.some((q) => q.leaderId === leaderId);
export const restingLeaders = (s: GameState) => livingLeaders(s).filter((l) => !leaderIsDeployed(s, l.id));
export const squadOfLeader = (s: GameState, leaderId: string): Squad | undefined =>
  s.squads.find((q) => q.leaderId === leaderId);

export function leaderLevel(data: GameData, leader: Leader) {
  const levels = [...data.rules.squad.experience.levels].sort((a, b) => b.minXp - a.minXp);
  return levels.find((l) => leader.xp >= l.minXp) ?? (levels[levels.length - 1] as (typeof levels)[number]);
}

export function leaderTraits(data: GameData, leader: Leader) {
  return leader.traitIds.map((t) => data.traits[t]).filter((t): t is NonNullable<typeof t> => !!t);
}

export const leaderHasImmunity = (data: GameData, leader: Leader | undefined, id: string) =>
  !!leader && leaderTraits(data, leader).some((t) => t.immunities.includes(id));

export function anyLeaderUnlock(data: GameData, s: GameState, unlock: string): boolean {
  return livingLeaders(s).some((l) => leaderTraits(data, l).some((t) => t.eventUnlocks.includes(unlock)));
}

/** Überfallrisiko aus gesicherten Regionen, abzüglich Schutz durch Gebäude. */
export function raidRisk(data: GameData, s: GameState): number {
  let risk = 0;
  for (const r of s.regions) {
    if (r.state === "secured" && r.id !== s.homeRegionId) risk += data.regionTypes[r.typeId]?.raidRiskWhenSecured ?? 0;
  }
  return Math.max(0, risk) * (1 - raidProtection(data, s));
}

export const securedRegionCount = (s: GameState) =>
  s.regions.filter((r) => r.state === "secured" && r.id !== s.homeRegionId).length;

export const currentSeason = (data: GameData, s: GameState) => seasonOf(data, Math.min(s.turn, data.rules.game.totalTurns - 1));

export function newId(s: GameState, prefix: string): string {
  s.nextId += 1;
  return `${prefix}${s.nextId}`;
}

/** Neuen Anführer aus einem Archetyp erzeugen (Name und Eigenschaften per Rng). */
export function createLeader(data: GameData, s: GameState, rng: Rng, archetypeId: string): Leader {
  const archetype = data.archetypes[archetypeId];
  if (!archetype) throw new Error(`Unbekannter Archetyp ${archetypeId}`);
  const female = data.namePool.femaleArchetypes.includes(archetypeId);
  const taken = new Set(s.leaders.map((l) => l.name.split(" ")[0]));
  const firstPool = (female ? data.namePool.female : data.namePool.male).filter((n) => !taken.has(n));
  const first = rng.pick(firstPool.length ? firstPool : female ? data.namePool.female : data.namePool.male);
  const name = `${first} ${rng.pick(data.namePool.surnames)}`;
  const gen = data.rules.squad.leaderGeneration;
  const allTraits = Object.keys(data.traits).sort();
  const traits: string[] = [];
  const preferred = archetype.preferredTraits;
  traits.push(preferred.length && rng.chance(gen.preferredTraitChance) ? rng.pick(preferred) : rng.pick(allTraits));
  if (rng.chance(gen.secondTraitChance)) {
    const second = rng.pick(allTraits.filter((t) => !traits.includes(t)));
    traits.push(second);
  }
  return { id: newId(s, "l"), name, archetypeId, traitIds: traits, xp: 0, health: "healthy", healTurnsLeft: 0, alive: true };
}

export function addEntry(entries: ReportEntry[], key: string, text: string, delta?: number): void {
  entries.push(delta === undefined ? { key, text } : { key, text, delta: round1(delta) });
}
