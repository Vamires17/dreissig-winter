import { seasonOf } from "../calendar";
import type { GameData } from "../data-loader";
import { leaderLevel, leaderTraits, moraleTier } from "../helpers";
import type { Rng } from "../rng";
import type { TacticId } from "../schemas";
import type { CombatResult, GameState, Leader, Region, Squad } from "../types";

export interface CombatInput {
  squad: Squad;
  leader: Leader;
  region: Region;
  tactic: TacticId;
}

export interface StrengthBreakdown {
  strength: number;
  enemy: number;
  ratio: number;
  factors: { label: string; value: number }[];
}

/**
 * Stärke und Verhältnis nach Spec 3.8 (ohne Zufall).
 * ambushFailed: Hinterhalt ohne Spurenleser ist schiefgegangen.
 */
export function computeStrength(
  data: GameData,
  state: GameState,
  input: CombatInput,
  ambushFailed = false,
): StrengthBreakdown {
  const c = data.rules.combat;
  const { squad, leader, region, tactic } = input;
  const traits = leaderTraits(data, leader);
  const archetype = data.archetypes[leader.archetypeId];

  let leaderMod = archetype?.strengthMod ?? 1;
  for (const t of traits) leaderMod *= t.strengthMod;
  if (tactic === "ambush") for (const t of traits) leaderMod *= t.ambushStrengthMod;
  if (leader.health === "wounded") leaderMod *= c.woundedStrength;
  if (leader.health === "threshold") leaderMod *= c.thresholdStrength;

  const xpMod = 1 + leaderLevel(data, leader).strengthBonus;
  const t = c.tactics[tactic];
  const tacticMod = ambushFailed ? t.failStrength : t.strength;
  const moraleMod = moraleTier(data, state.resources.morale).combatMod;
  const equipMod = 1 + squad.equipment * c.equipmentFactor;

  const strength = squad.size * equipMod * leaderMod * xpMod * tacticMod * moraleMod;
  const seasonMod = data.rules.season.seasons[seasonOf(data, state.turn)].dangerMod;
  const enemy = Math.max(0.5, region.danger * c.dangerFactor * seasonMod);
  return {
    strength,
    enemy,
    ratio: strength / enemy,
    factors: [
      { label: "Truppgröße", value: squad.size },
      { label: "Ausrüstung", value: equipMod },
      { label: "Anführer", value: leaderMod },
      { label: "Erfahrung", value: xpMod },
      { label: "Taktik", value: tacticMod },
      { label: "Moral", value: moraleMod },
    ],
  };
}

/** Prognose für die UI: Text statt Zahl (Spec 4). */
export function prognosis(data: GameData, state: GameState, input: CombatInput): string {
  const { ratio } = computeStrength(data, state, input);
  const sorted = [...data.rules.combat.prognosis].sort((a, b) => b.minRatio - a.minRatio);
  return (sorted.find((p) => ratio >= p.minRatio) ?? sorted[sorted.length - 1])?.label ?? "";
}

export function tacticAllowed(data: GameData, region: Region, tactic: TacticId): boolean {
  const t = data.rules.combat.tactics[tactic];
  return !t.requiresExplored || region.state === "explored" || region.state === "secured";
}

/**
 * Führt einen Kampf aus und verändert Trupp, Anführer und Moral.
 * Gibt das Ergebnis für Bericht und Ergebnis-Panel zurück.
 */
export function resolveCombat(data: GameData, state: GameState, rng: Rng, input: CombatInput): CombatResult {
  const c = data.rules.combat;
  const { squad, leader, region, tactic } = input;
  const traits = leaderTraits(data, leader);
  const isTracker = traits.some((t) => t.ambushTracker);
  const ambushFailed = tactic === "ambush" && !isTracker && rng.chance(c.tactics.ambush.failChanceWithoutTracker);

  const { ratio } = computeStrength(data, state, input, ambushFailed);
  const roll = ratio * (1 + (rng.next() * 2 - 1) * c.randomVariance);
  let outcome: CombatResult["outcome"] =
    roll >= c.thresholds.clearVictory ? "clear" : roll >= c.thresholds.narrowVictory ? "narrow" : roll >= c.thresholds.retreat ? "retreat" : "defeat";
  if (outcome === "defeat" && rng.chance(c.tactics[tactic].defeatToRetreatChance)) outcome = "retreat";

  // Verluste
  let lossMod = c.tactics[tactic].losses;
  for (const t of traits) lossMod *= t.lossMod;
  const fraction = c.lossFraction[outcome] * lossMod;
  const losses = Math.min(squad.size, Math.round(squad.size * fraction + (rng.next() - 0.5)));
  squad.size -= Math.max(0, losses);
  state.population = Math.max(0, state.population - Math.max(0, losses));

  // Anführer: Verwundung, Todesschwelle, Tod
  let leaderWound: CombatResult["leaderWound"] = null;
  const setback = outcome === "narrow" || outcome === "retreat" || outcome === "defeat";
  if (leader.health === "threshold" && setback) {
    let deathChance = c.deathChanceAtThreshold;
    for (const t of traits) deathChance *= t.deathChanceMod;
    if (rng.chance(deathChance)) {
      leader.alive = false;
      leader.diedTurn = state.turn;
      leaderWound = "dead";
      state.resources.morale += c.morale.leaderDeath;
    }
  } else if (outcome === "defeat") {
    leader.health = "threshold";
    leader.healTurnsLeft = c.healTurns.threshold;
    leaderWound = "threshold";
  } else if (outcome === "narrow" && rng.chance(c.woundChanceOnNarrow)) {
    if (leader.health === "healthy") {
      leader.health = "wounded";
      leader.healTurnsLeft = c.healTurns.wounded;
      leaderWound = "wounded";
    }
  }

  // Erfahrung (nur Überlebende)
  if (leader.alive) {
    leader.xp += data.rules.squad.experience.perCombat;
    if (outcome === "clear" || outcome === "narrow") leader.xp += data.rules.squad.experience.perVictory;
  }

  state.resources.morale += c.morale[outcome];

  return {
    squadId: squad.id,
    leaderName: leader.name,
    regionId: region.id,
    regionName: region.name,
    enemy: data.regionTypes[region.typeId]?.enemy ?? "Feinde",
    outcome,
    ratio: Math.round(ratio * 100) / 100,
    losses: Math.max(0, losses),
    survivors: squad.size,
    leaderWound,
    chronicle: chronicleLine(data, state, leader, region, squad.size + Math.max(0, losses), Math.max(0, losses), outcome, leaderWound),
  };
}

function chronicleLine(
  data: GameData,
  _state: GameState,
  leader: Leader,
  region: Region,
  men: number,
  losses: number,
  outcome: CombatResult["outcome"],
  wound: CombatResult["leaderWound"],
): string {
  const first = leader.name.split(" ")[0];
  const typeName = data.regionTypes[region.typeId]?.displayName ?? "das Land";
  const start = `${first} zog mit ${men} Leuten nach ${region.name} (${typeName}).`;
  const lost = losses === 0 ? "Alle kehrten zurück." : losses === 1 ? "Einer kehrte nicht zurück." : `${losses} kehrten nicht zurück.`;
  const res: Record<CombatResult["outcome"], string> = {
    clear: "Der Feind wich, ehe es Abend wurde.",
    narrow: "Sie behaupteten das Feld, doch teuer erkauft.",
    retreat: "Sie mussten weichen.",
    defeat: "Es wurde ein schwarzer Tag.",
  };
  const w = wound === "dead" ? ` ${first} selbst fiel und wurde am Wegrand begraben.` : wound === "threshold" ? ` ${first} wurde schwer verwundet zurückgetragen.` : wound === "wounded" ? ` ${first} trug eine Wunde davon.` : "";
  return `${start} ${res[outcome]} ${lost}${w}`;
}
