import type { z } from "zod";
import {
  AnachronismTermsSchema,
  ArchetypeSchema,
  BuildingSchema,
  CombatRulesSchema,
  EconomyRulesSchema,
  EventSchema,
  GameRulesSchema,
  LeaderTraitSchema,
  MoraleRulesSchema,
  NamePoolSchema,
  RegionTypeSchema,
  ScenarioSchema,
  SeasonRulesSchema,
  SquadRulesSchema,
  type AnachronismTerms,
  type Archetype,
  type Building,
  type CombatRules,
  type EconomyRules,
  type GameEvent,
  type GameRules,
  type LeaderTrait,
  type MoraleRules,
  type NamePool,
  type RegionType,
  type Scenario,
  type SeasonRules,
  type SquadRules,
} from "./schemas";

/** Alle geprüften Spieldaten. Wird einmal geladen und danach nur gelesen. */
export interface GameData {
  scenario: Scenario;
  anachronisms: AnachronismTerms;
  rules: {
    game: GameRules;
    economy: EconomyRules;
    combat: CombatRules;
    season: SeasonRules;
    morale: MoraleRules;
    squad: SquadRules;
  };
  buildings: Record<string, Building>;
  regionTypes: Record<string, RegionType>;
  archetypes: Record<string, Archetype>;
  traits: Record<string, LeaderTrait>;
  namePool: NamePool;
  events: Record<string, GameEvent>;
}

/**
 * Rohdaten: Pfad relativ zu data/ (z. B. "rules/game_rules.json") → geparstes JSON.
 * Browser und Node liefern diese Map auf eigenem Weg (siehe src/app/data-browser.ts, tools/node-data.ts).
 */
export type RawData = Record<string, unknown>;

export class DataError extends Error {}

function parseOne<T>(schema: z.ZodType<T>, raw: RawData, path: string): T {
  if (!(path in raw)) throw new DataError(`Datei fehlt: data/${path}`);
  const result = schema.safeParse(raw[path]);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    throw new DataError(`Ungültige Daten in data/${path}: ${issues}`);
  }
  return result.data;
}

function parseFolder<T extends { id: string }>(
  schema: z.ZodType<T>,
  raw: RawData,
  folder: string,
): Record<string, T> {
  const out: Record<string, T> = {};
  const paths = Object.keys(raw)
    .filter((p) => p.startsWith(folder + "/") && p.endsWith(".json"))
    .sort();
  if (paths.length === 0) throw new DataError(`Keine Dateien in data/${folder}/`);
  for (const p of paths) {
    const item = parseOne(schema, raw, p);
    if (out[item.id]) throw new DataError(`Doppelte id "${item.id}" in data/${folder}/`);
    out[item.id] = item;
  }
  return out;
}

export function loadGameData(raw: RawData): GameData {
  const data: GameData = {
    scenario: parseOne(ScenarioSchema, raw, "setting/scenario.json"),
    anachronisms: parseOne(AnachronismTermsSchema, raw, "setting/anachronism_terms.json"),
    rules: {
      game: parseOne(GameRulesSchema, raw, "rules/game_rules.json"),
      economy: parseOne(EconomyRulesSchema, raw, "rules/economy_rules.json"),
      combat: parseOne(CombatRulesSchema, raw, "rules/combat_rules.json"),
      season: parseOne(SeasonRulesSchema, raw, "rules/season_rules.json"),
      morale: parseOne(MoraleRulesSchema, raw, "rules/morale_rules.json"),
      squad: parseOne(SquadRulesSchema, raw, "rules/squad_rules.json"),
    },
    buildings: parseFolder(BuildingSchema, raw, "buildings"),
    regionTypes: parseFolder(RegionTypeSchema, raw, "regions/region_types"),
    archetypes: parseFolder(ArchetypeSchema, raw, "leaders/archetypes"),
    traits: parseFolder(LeaderTraitSchema, raw, "leaders/traits"),
    namePool: parseOne(NamePoolSchema, raw, "leaders/name_pool.json"),
    events: parseFolder(EventSchema, raw, "events"),
  };
  validateReferences(data);
  return data;
}

/** Querverweise prüfen (z. B. Eigenschaften in Archetypen, Gebäude in Ereignissen). */
function validateReferences(d: GameData): void {
  const errors: string[] = [];
  for (const a of Object.values(d.archetypes)) {
    for (const t of a.preferredTraits) if (!d.traits[t]) errors.push(`Archetyp ${a.id}: unbekannte Eigenschaft ${t}`);
  }
  for (const id of d.namePool.femaleArchetypes) {
    if (!d.archetypes[id]) errors.push(`name_pool: unbekannter Archetyp ${id}`);
  }
  if (!d.buildings["camp"]) errors.push("Startgebäude camp fehlt");
  if (!d.regionTypes["highway"]) errors.push("Regionstyp highway fehlt");
  if (!d.regionTypes["deserted_village"]) errors.push("Regionstyp deserted_village fehlt");
  for (const e of Object.values(d.events)) {
    for (const o of e.options) {
      if (o.requires?.building && !d.buildings[o.requires.building]) {
        errors.push(`Ereignis ${e.id}: unbekanntes Gebäude ${o.requires.building}`);
      }
      if (o.effects.addLeader && !d.archetypes[o.effects.addLeader]) {
        errors.push(`Ereignis ${e.id}: unbekannter Archetyp ${o.effects.addLeader}`);
      }
    }
  }
  for (const rt of Object.values(d.regionTypes)) {
    for (const f of rt.finds) {
      if (f.triggersEvent && !d.events[f.triggersEvent]) errors.push(`Region ${rt.id}: unbekanntes Ereignis ${f.triggersEvent}`);
    }
  }
  if (errors.length) throw new DataError(errors.join("\n"));
}
