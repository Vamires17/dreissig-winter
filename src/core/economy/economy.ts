import { seasonOf } from "../calendar";
import type { GameData } from "../data-loader";
import {
  addEntry,
  availableWorkers,
  buildingCount,
  clamp,
  deployedSquads,
  foodStorage,
  housing,
  idleWorkers,
  leaderById,
  leaderTraits,
  moraleTier,
  restingLeaders,
  round1,
  spoilageMod,
  workerSlots,
} from "../helpers";
import type { Rng } from "../rng";
import type { GameState, ReportEntry } from "../types";

/** Arbeiter an verfügbare Leute und Plätze anpassen (z. B. nachdem ein Trupp ausgerückt ist). */
export function normalizeJobs(data: GameData, s: GameState): void {
  const slots = workerSlots(data, s);
  s.jobs.field = clamp(Math.floor(s.jobs.field), 0, slots.field);
  s.jobs.wood = clamp(Math.floor(s.jobs.wood), 0, slots.wood);
  s.jobs.build = Math.max(0, Math.floor(s.jobs.build));
  let excess = s.jobs.field + s.jobs.wood + s.jobs.build - availableWorkers(s);
  for (const job of ["build", "wood", "field"] as const) {
    if (excess <= 0) break;
    const cut = Math.min(excess, s.jobs[job]);
    s.jobs[job] -= cut;
    excess -= cut;
  }
}

/** Erwarteter Nahrungsverbrauch pro Runde (Einwohner + Trupps). */
export function foodConsumption(data: GameData, s: GameState): { total: number; population: number; squads: number } {
  const e = data.rules.economy;
  const season = data.rules.season.seasons[seasonOf(data, s.turn)];
  const population = s.population * e.foodPerPopulation;
  let squads = 0;
  for (const q of deployedSquads(s)) {
    const leader = leaderById(s, q.leaderId);
    let mod = 1;
    if (leader) for (const t of leaderTraits(data, leader)) mod *= t.foodUpkeepMod;
    squads += data.rules.squad.foodPerSquad * mod * season.squadFoodMod;
  }
  return { total: population + squads, population, squads };
}

export function firewoodConsumption(data: GameData, s: GameState): number {
  const season = data.rules.season.seasons[seasonOf(data, s.turn)];
  return season.needsFirewood ? s.population * data.rules.economy.firewoodPerPopulationWinter : 0;
}

export interface ProductionPreview {
  food: number;
  material: number;
  firewood: number;
  regionFood: number;
  regionMaterial: number;
  buildPoints: number;
}

/** Produktion dieser Runde ohne Zufall (auch für Tooltips und Prognosen). */
export function productionPreview(data: GameData, s: GameState): ProductionPreview {
  const e = data.rules.economy;
  const season = data.rules.season.seasons[seasonOf(data, s.turn)];
  const prod = moraleTier(data, s.resources.morale).productionMod;
  const slots = workerSlots(data, s);
  const field = Math.min(s.jobs.field, slots.field);
  const wood = Math.min(s.jobs.wood, slots.wood);
  const food = field * e.output.foodPerFieldWorker * season.fieldYield * prod;
  const woodTotal = wood * e.output.woodPerWoodWorker * prod;
  let regionFood = 0;
  let regionMaterial = 0;
  for (const r of s.regions) {
    if (r.state !== "secured" || r.id === s.homeRegionId) continue;
    const y = data.regionTypes[r.typeId]?.securedYield ?? {};
    regionFood += (y.food ?? 0) * season.gatherMod;
    regionMaterial += (y.material ?? 0) * season.gatherMod;
  }
  return {
    food: round1(food),
    material: round1(woodTotal * (1 - s.firewoodShare)),
    firewood: round1(woodTotal * s.firewoodShare),
    regionFood: round1(regionFood),
    regionMaterial: round1(regionMaterial),
    buildPoints: round1(s.jobs.build * e.output.buildPointsPerBuilder * prod),
  };
}

/** Schritt b) Produktion */
export function resolveProduction(data: GameData, s: GameState, entries: ReportEntry[]): void {
  const p = productionPreview(data, s);
  s.resources.food = round1(s.resources.food + p.food + p.regionFood);
  s.resources.material = round1(s.resources.material + p.material + p.regionMaterial);
  s.resources.firewood = round1(s.resources.firewood + p.firewood);
  if (p.food) addEntry(entries, "food", `Feldarbeit (${Math.min(s.jobs.field, workerSlots(data, s).field)} Leute)`, p.food);
  if (p.regionFood) addEntry(entries, "food", "Gesicherte Regionen", p.regionFood);
  if (p.material) addEntry(entries, "material", `Holzarbeit (${Math.min(s.jobs.wood, workerSlots(data, s).wood)} Leute)`, p.material);
  if (p.regionMaterial) addEntry(entries, "material", "Gesicherte Regionen", p.regionMaterial);
  if (p.firewood) addEntry(entries, "firewood", "Holzarbeit (Brennholz-Anteil)", p.firewood);
}

/** Schritt c) Bau-Fortschritt */
export function resolveConstruction(data: GameData, s: GameState, entries: ReportEntry[]): void {
  if (!s.construction) return;
  const p = productionPreview(data, s);
  s.construction.progress += p.buildPoints;
  const b = data.buildings[s.construction.buildingId];
  if (s.construction.progress >= s.construction.required) {
    s.buildings[s.construction.buildingId] = buildingCount(s, s.construction.buildingId) + 1;
    addEntry(entries, "building", `${b?.displayName ?? s.construction.buildingId} ist fertig.`);
    s.construction = null;
  } else if (p.buildPoints > 0) {
    addEntry(entries, "building", `Bau ${b?.displayName}: ${round1(s.construction.progress)} von ${s.construction.required}`);
  } else {
    addEntry(entries, "building", `Bau ${b?.displayName} ruht: niemand arbeitet daran.`);
  }
}

export interface ConsumptionResult {
  hungerDeaths: number;
  coldDeaths: number;
  netFood: number;
}

/** Schritt d) Verbrauch: Verderb, Lagerlimit, Nahrung, im Winter Brennholz */
export function resolveConsumption(data: GameData, s: GameState, foodBefore: number, entries: ReportEntry[]): ConsumptionResult {
  const e = data.rules.economy;
  const result: ConsumptionResult = { hungerDeaths: 0, coldDeaths: 0, netFood: 0 };

  const spoil = round1(s.resources.food * e.spoilageRate * spoilageMod(data, s));
  if (spoil > 0) {
    s.resources.food -= spoil;
    addEntry(entries, "food", "Verderb (Nässe, Mäuse)", -spoil);
  }
  const cap = foodStorage(data, s);
  if (s.resources.food > cap) {
    const lost = round1(s.resources.food - cap);
    s.resources.food = cap;
    addEntry(entries, "food", `Lager voll (Limit ${cap})`, -lost);
  }

  const c = foodConsumption(data, s);
  s.resources.food -= c.total;
  addEntry(entries, "food", `${s.population} Einwohner`, -c.population);
  if (c.squads) addEntry(entries, "food", "Versorgung der Trupps", -c.squads);
  if (s.resources.food < 0) {
    const deficit = -s.resources.food;
    s.resources.food = 0;
    result.hungerDeaths = Math.ceil(deficit / e.hunger.deficitPerDeath);
    s.resources.morale += e.hunger.morale;
    addEntry(entries, "morale", "Hunger", e.hunger.morale);
  }

  const wood = firewoodConsumption(data, s);
  if (wood > 0) {
    s.resources.firewood -= wood;
    addEntry(entries, "firewood", `Heizen (${s.population} Einwohner)`, -wood);
    if (s.resources.firewood < 0) {
      const deficit = -s.resources.firewood;
      s.resources.firewood = 0;
      result.coldDeaths = Math.ceil(deficit / e.cold.deficitPerDeath);
      s.resources.morale += e.cold.morale;
      addEntry(entries, "morale", "Kälte", e.cold.morale);
    }
  }
  s.resources.food = round1(s.resources.food);
  s.resources.firewood = round1(s.resources.firewood);
  result.netFood = s.resources.food - foodBefore;
  return result;
}

/** Schritt e) Moral */
export function resolveMorale(data: GameData, s: GameState, entries: ReportEntry[]): void {
  const m = data.rules.morale;
  const season = data.rules.season.seasons[seasonOf(data, s.turn)];
  if (season.moralePerTurn) {
    s.resources.morale += season.moralePerTurn;
    addEntry(entries, "morale", season.displayName, season.moralePerTurn);
  }
  for (const [id, n] of Object.entries(s.buildings)) {
    const b = data.buildings[id];
    if (b && b.moralePerTurn && n > 0) {
      s.resources.morale += b.moralePerTurn * n;
      addEntry(entries, "morale", b.displayName, b.moralePerTurn * n);
    }
  }
  const idle = idleWorkers(s);
  const idleBonus = round1(Math.min(m.maxIdleBonus, idle * m.perIdleWorker));
  if (idleBonus > 0) {
    s.resources.morale += idleBonus;
    addEntry(entries, "morale", `Ruhe (${idle} Untätige)`, idleBonus);
  }
  for (const l of restingLeaders(s)) {
    for (const t of leaderTraits(data, l)) {
      if (t.restingMorale) {
        s.resources.morale += t.restingMorale;
        addEntry(entries, "morale", `${l.name} (${t.displayName}) im Lager`, t.restingMorale);
      }
    }
  }
  const need = foodConsumption(data, s).total * m.fullStoresTurns;
  if (s.resources.food >= need && need > 0) {
    s.resources.morale += m.fullStoresBonus;
    addEntry(entries, "morale", "Volle Vorräte", m.fullStoresBonus);
  }
  s.resources.morale = round1(clamp(s.resources.morale, m.min, m.max));
}

/** Schritt f) Bevölkerung: Hunger, Kälte, Wachstum, Abwanderung */
export function resolvePopulation(
  data: GameData,
  s: GameState,
  rng: Rng,
  consumption: ConsumptionResult,
  entries: ReportEntry[],
): void {
  const e = data.rules.economy;
  const kill = (n: number, cause: string) => {
    const dead = Math.min(n, s.population);
    if (dead <= 0) return;
    s.population -= dead;
    addEntry(entries, "population", cause, -dead);
  };
  kill(consumption.hungerDeaths, "Verhungert");
  kill(consumption.coldDeaths, "Erfroren");

  if (
    consumption.netFood > 0 &&
    consumption.hungerDeaths === 0 &&
    s.population < housing(data, s) &&
    s.resources.morale >= e.growth.minMorale &&
    rng.chance(e.growth.chancePerTurn)
  ) {
    s.population += e.growth.amount;
    addEntry(entries, "population", "Geburt oder Zuzug", e.growth.amount);
  }

  if (s.resources.morale < data.rules.game.defeat.moraleThreshold && !(s.flags["order"] ?? 0)) {
    kill(e.emigration.perTurnBelowThreshold, "Abwanderung (Unruhe)");
  }

  // Trupps dürfen nicht größer sein als die Bevölkerung
  let over = deployedSquads(s).reduce((sum, q) => sum + q.size, 0) - s.population;
  for (const q of deployedSquads(s)) {
    if (over <= 0) break;
    const cut = Math.min(over, q.size);
    q.size -= cut;
    over -= cut;
  }
}
