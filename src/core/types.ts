import type { JobId, SeasonId, TacticId } from "./schemas";

/** Zustand einer Partie. Reines, serialisierbares Objekt (später Grundlage für Speicherstände). */
export interface GameState {
  seed: number;
  rngState: number;
  /** 0-basiert: 0 = 1. Hälfte März 1635 */
  turn: number;
  phase: "event" | "planning" | "over";
  resources: Resources;
  population: number;
  jobs: Record<Exclude<JobId, "idle">, number>;
  firewoodShare: number;
  buildings: Record<string, number>;
  construction: Construction | null;
  regions: Region[];
  homeRegionId: string;
  squads: Squad[];
  leaders: Leader[];
  flags: Record<string, number>;
  eventHistory: Record<string, number>;
  pendingEventIds: string[];
  currentEvent: { eventId: string; resultText?: string } | null;
  moraleLowStreak: number;
  lastReport: TurnReport | null;
  history: TurnSummary[];
  outcome: Outcome | null;
  nextId: number;
}

export interface Resources {
  food: number;
  material: number;
  firewood: number;
  morale: number;
}

export interface Construction {
  buildingId: string;
  progress: number;
  required: number;
}

export type RegionState = "unknown" | "visible" | "explored" | "secured";

export interface Region {
  id: string;
  name: string;
  typeId: string;
  x: number;
  y: number;
  neighbors: string[];
  state: RegionState;
  danger: number;
  /** Jahreszeit-Index (Runde / turnsPerSeason), in der zuletzt gesammelt wurde */
  gatheredInSeasonIndex: number | null;
  findsRolled: boolean;
}

export type LeaderHealth = "healthy" | "wounded" | "threshold";

export interface Leader {
  id: string;
  name: string;
  archetypeId: string;
  traitIds: string[];
  xp: number;
  health: LeaderHealth;
  healTurnsLeft: number;
  alive: boolean;
  diedTurn?: number;
}

export type SquadOrder =
  | { type: "move"; targetId: string }
  | { type: "explore"; tactic: TacticId }
  | { type: "secure"; tactic: TacticId }
  | { type: "gather" }
  | { type: "return" }
  | { type: "hold" };

export interface Squad {
  id: string;
  /** null = Trupp ist nicht ausgerückt */
  leaderId: string | null;
  size: number;
  equipment: number;
  location: string | null;
  /** Vorige Region, für Rückzug nach verlorenem Kampf */
  lastLocation: string | null;
  order: SquadOrder | null;
  /** Ausrüstung wird gerade verbessert (1 Runde, nur im Lager) */
  upgrading: boolean;
}

export interface ReportEntry {
  /** Ressource oder Bereich, z. B. "food", "population", "squad", "event" */
  key: string;
  delta?: number;
  text: string;
}

export interface CombatResult {
  squadId: string;
  leaderName: string;
  regionId: string;
  regionName: string;
  enemy: string;
  outcome: "clear" | "narrow" | "retreat" | "defeat";
  ratio: number;
  losses: number;
  survivors: number;
  leaderWound: LeaderHealth | "dead" | null;
  chronicle: string;
}

export interface TurnReport {
  turn: number;
  dateLabel: string;
  entries: ReportEntry[];
  combats: CombatResult[];
}

export interface TurnSummary {
  turn: number;
  population: number;
  food: number;
  morale: number;
  secured: number;
}

export interface Outcome {
  victory: boolean;
  reason: string;
  score: number;
  rankName: string;
  chronicle: string;
}

export type SeasonInfo = { id: SeasonId; index: number };
