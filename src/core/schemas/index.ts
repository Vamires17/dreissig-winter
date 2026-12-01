import { z } from "zod";

/**
 * zod-Schemas für alle Dateien in data/.
 * Regel: Zahlenwerte stehen nur in data/. Defaults hier sind neutral (0, 1, leer).
 */

// ---------- gemeinsame Bausteine ----------

export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export const SeasonId = z.enum(SEASONS);
export type SeasonId = z.infer<typeof SeasonId>;

export const JOBS = ["field", "wood", "build", "idle"] as const;
export const JobId = z.enum(JOBS);
export type JobId = z.infer<typeof JobId>;

export const TACTICS = ["attack", "caution", "ambush"] as const;
export const TacticId = z.enum(TACTICS);
export type TacticId = z.infer<typeof TacticId>;

const ResourceDelta = z
  .object({
    food: z.number().default(0),
    material: z.number().default(0),
    firewood: z.number().default(0),
    population: z.number().default(0),
    morale: z.number().default(0),
  })
  .partial();
export type ResourceDelta = z.infer<typeof ResourceDelta>;

// ---------- Szenario ----------

export const ScenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  startYear: z.number().int(),
  startMonth: z.number().int().min(1).max(12),
  introText: z.string(),
});
export type Scenario = z.infer<typeof ScenarioSchema>;

export const AnachronismTermsSchema = z.object({
  terms: z.array(z.object({ term: z.string(), note: z.string() })),
});
export type AnachronismTerms = z.infer<typeof AnachronismTermsSchema>;

// ---------- Regeln ----------

export const GameRulesSchema = z.object({
  totalTurns: z.number().int().positive(),
  turnsPerSeason: z.number().int().positive(),
  start: z.object({
    population: z.number().int(),
    food: z.number(),
    material: z.number(),
    firewood: z.number(),
    morale: z.number(),
  }),
  startLeaders: z.number().int().positive(),
  eventChancePerTurn: z.number().min(0).max(1),
  defeat: z.object({
    moraleThreshold: z.number(),
    moraleTurnsInRow: z.number().int().positive(),
  }),
  score: z.object({
    perPopulation: z.number(),
    perSecuredRegion: z.number(),
    perLivingLeader: z.number(),
    perMoralePoint: z.number(),
  }),
  ranks: z.array(z.object({ id: z.string(), name: z.string(), minScore: z.number() })).min(1),
  map: z.object({
    regionsMin: z.number().int().positive(),
    regionsMax: z.number().int().positive(),
    gridCols: z.number().int().positive(),
    gridRows: z.number().int().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
    jitter: z.number().min(0).max(0.45),
    extraEdgeChance: z.number().min(0).max(1),
    diagonalChance: z.number().min(0).max(1),
    highwayMin: z.number().int().positive(),
    highwayMax: z.number().int().positive(),
    minDeserted: z.number().int().nonnegative(),
  }),
});
export type GameRules = z.infer<typeof GameRulesSchema>;

export const EconomyRulesSchema = z.object({
  foodPerPopulation: z.number(),
  firewoodPerPopulationWinter: z.number(),
  baseFoodStorage: z.number(),
  spoilageRate: z.number().min(0).max(1),
  baseHousing: z.number().int(),
  baseWorkerSlots: z.object({ field: z.number().int(), wood: z.number().int() }),
  output: z.object({
    foodPerFieldWorker: z.number(),
    woodPerWoodWorker: z.number(),
    buildPointsPerBuilder: z.number(),
  }),
  defaultFirewoodShare: z.number().min(0).max(1),
  standardBuildCrew: z.number().positive(),
  growth: z.object({ chancePerTurn: z.number().min(0).max(1), minMorale: z.number(), amount: z.number().int() }),
  hunger: z.object({ deficitPerDeath: z.number().positive(), morale: z.number() }),
  cold: z.object({ deficitPerDeath: z.number().positive(), morale: z.number() }),
  emigration: z.object({ perTurnBelowThreshold: z.number().int() }),
  equipmentUpgradeCost: z.array(z.number()).length(3),
});
export type EconomyRules = z.infer<typeof EconomyRulesSchema>;

export const CombatRulesSchema = z.object({
  equipmentFactor: z.number(),
  dangerFactor: z.number(),
  randomVariance: z.number().min(0).max(1),
  thresholds: z.object({ clearVictory: z.number(), narrowVictory: z.number(), retreat: z.number() }),
  tactics: z.record(
    TacticId,
    z.object({
      displayName: z.string(),
      description: z.string(),
      strength: z.number(),
      losses: z.number(),
      defeatToRetreatChance: z.number().min(0).max(1).default(0),
      requiresExplored: z.boolean().default(false),
      failChanceWithoutTracker: z.number().min(0).max(1).default(0),
      failStrength: z.number().default(1),
    }),
  ),
  lossFraction: z.object({ clear: z.number(), narrow: z.number(), retreat: z.number(), defeat: z.number() }),
  woundChanceOnNarrow: z.number().min(0).max(1),
  deathChanceAtThreshold: z.number().min(0).max(1),
  woundedStrength: z.number(),
  thresholdStrength: z.number(),
  healTurns: z.object({ wounded: z.number().int(), threshold: z.number().int() }),
  morale: z.object({ clear: z.number(), narrow: z.number(), retreat: z.number(), defeat: z.number(), leaderDeath: z.number() }),
  encounterChancePerDanger: z.number().min(0).max(1),
  prognosis: z.array(z.object({ minRatio: z.number(), label: z.string() })).min(1),
});
export type CombatRules = z.infer<typeof CombatRulesSchema>;

export const SeasonRulesSchema = z.object({
  seasons: z.record(
    SeasonId,
    z.object({
      displayName: z.string(),
      description: z.string(),
      fieldYield: z.number(),
      dangerMod: z.number(),
      gatherMod: z.number(),
      squadFoodMod: z.number(),
      needsFirewood: z.boolean(),
      moralePerTurn: z.number().default(0),
      eventWeightMods: z.record(z.string(), z.number()).default({}),
    }),
  ),
});
export type SeasonRules = z.infer<typeof SeasonRulesSchema>;

export const MoraleRulesSchema = z.object({
  tiers: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        minMorale: z.number(),
        productionMod: z.number(),
        combatMod: z.number(),
        description: z.string(),
      }),
    )
    .min(1),
  perIdleWorker: z.number(),
  maxIdleBonus: z.number(),
  fullStoresTurns: z.number(),
  fullStoresBonus: z.number(),
  min: z.number(),
  max: z.number(),
});
export type MoraleRules = z.infer<typeof MoraleRulesSchema>;

export const SquadRulesSchema = z.object({
  maxSquads: z.number().int().positive(),
  minSize: z.number().int().positive(),
  maxSize: z.number().int().positive(),
  foodPerSquad: z.number(),
  moveRange: z.object({ normal: z.number().int(), highway: z.number().int() }),
  gatherOncePerSeason: z.boolean(),
  experience: z.object({
    perCombat: z.number().int(),
    perVictory: z.number().int(),
    levels: z.array(z.object({ id: z.string(), name: z.string(), minXp: z.number().int(), strengthBonus: z.number() })).min(1),
  }),
  plagueLossOnExplore: z.object({ chance: z.number(), min: z.number().int(), max: z.number().int() }),
  leaderGeneration: z.object({
    preferredTraitChance: z.number().min(0).max(1),
    secondTraitChance: z.number().min(0).max(1),
  }),
});
export type SquadRules = z.infer<typeof SquadRulesSchema>;

// ---------- Gebäude ----------

export const BuildingSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  description: z.string(),
  buildable: z.boolean().default(true),
  materialCost: z.number().nonnegative(),
  buildTurns: z.number().int().positive(),
  workerSlots: z.object({ field: z.number().int().default(0), wood: z.number().int().default(0) }).partial().default({}),
  housing: z.number().int().default(0),
  storageBonus: z.number().default(0),
  spoilageMod: z.number().default(1),
  forageProtection: z.number().min(0).max(1).default(0),
  raidProtection: z.number().min(0).max(1).default(0),
  moralePerTurn: z.number().default(0),
  maxCount: z.number().int().positive().default(1),
});
export type Building = z.infer<typeof BuildingSchema>;

// ---------- Regionen ----------

export const RegionTypeSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  description: z.string(),
  icon: z.string(),
  spawnWeight: z.number().nonnegative(),
  dangerMin: z.number(),
  dangerMax: z.number(),
  enemy: z.string(),
  securedYield: ResourceDelta.default({}),
  gatherYield: ResourceDelta.default({}),
  raidRiskWhenSecured: z.number().default(0),
  plagueOnEnter: z.boolean().default(false),
  finds: z
    .array(
      z.object({
        id: z.string(),
        text: z.string(),
        chance: z.number().min(0).max(1),
        effects: ResourceDelta.default({}),
        triggersEvent: z.string().optional(),
      }),
    )
    .default([]),
});
export type RegionType = z.infer<typeof RegionTypeSchema>;

// ---------- Anführer ----------

export const ArchetypeSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  description: z.string(),
  strengthMod: z.number().default(1),
  preferredTraits: z.array(z.string()).default([]),
});
export type Archetype = z.infer<typeof ArchetypeSchema>;

export const LeaderTraitSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  description: z.string(),
  strengthMod: z.number().default(1),
  lossMod: z.number().default(1),
  foodUpkeepMod: z.number().default(1),
  exploreFindBonus: z.number().default(0),
  ambushTracker: z.boolean().default(false),
  ambushStrengthMod: z.number().default(1),
  immunities: z.array(z.string()).default([]),
  eventUnlocks: z.array(z.string()).default([]),
  restingMorale: z.number().default(0),
  woundedReturnMorale: z.number().default(0),
  deathChanceMod: z.number().default(1),
});
export type LeaderTrait = z.infer<typeof LeaderTraitSchema>;

export const NamePoolSchema = z.object({
  male: z.array(z.string()).min(1),
  female: z.array(z.string()).min(1),
  surnames: z.array(z.string()).min(1),
  femaleArchetypes: z.array(z.string()).default([]),
  places: z.array(z.string()).min(20),
});
export type NamePool = z.infer<typeof NamePoolSchema>;

// ---------- Ereignisse ----------

export interface EffectSet {
  food?: number;
  material?: number;
  firewood?: number;
  population?: number;
  morale?: number;
  foodPercent?: number;
  mitigatedBy?: { building: string; factor: number };
  addLeader?: string;
  setFlag?: { id: string; turns: number };
  firewoodCheck?: { amount: number; shortfall: EffectSet };
  chance?: { p: number; bonus?: { building: string; add: number }; success: EffectSet; failure: EffectSet };
  text?: string;
}

export const EffectSetSchema: z.ZodType<EffectSet> = z.lazy(() =>
  z.object({
    food: z.number().optional(),
    material: z.number().optional(),
    firewood: z.number().optional(),
    population: z.number().optional(),
    morale: z.number().optional(),
    foodPercent: z.number().optional(),
    mitigatedBy: z.object({ building: z.string(), factor: z.number() }).optional(),
    addLeader: z.string().optional(),
    setFlag: z.object({ id: z.string(), turns: z.number().int() }).optional(),
    firewoodCheck: z.object({ amount: z.number(), shortfall: EffectSetSchema }).optional(),
    chance: z
      .object({
        p: z.number().min(0).max(1),
        bonus: z.object({ building: z.string(), add: z.number() }).optional(),
        success: EffectSetSchema,
        failure: EffectSetSchema,
      })
      .optional(),
    text: z.string().optional(),
  }),
);

export const EventSchema = z.object({
  id: z.string(),
  number: z.number().int(),
  title: z.string(),
  text: z.string(),
  weight: z.number().nonnegative(),
  triggeredOnly: z.boolean().default(false),
  conditions: z
    .object({
      minTurn: z.number().int().optional(),
      maxTurn: z.number().int().optional(),
      seasons: z.array(SeasonId).optional(),
      moraleBelow: z.number().optional(),
      oncePerGame: z.boolean().optional(),
      cooldownTurns: z.number().int().optional(),
    })
    .default({}),
  raidRiskWeight: z.number().default(0),
  options: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        description: z.string(),
        requires: z
          .object({ building: z.string().optional(), leaderUnlock: z.string().optional() })
          .optional(),
        effects: EffectSetSchema,
        resultText: z.string(),
      }),
    )
    .min(1)
    .max(4),
});
export type GameEvent = z.infer<typeof EventSchema>;
