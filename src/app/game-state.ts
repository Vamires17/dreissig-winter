import { Rng } from "../core/rng";
import { eventBus, type EventBus, type GameEvents } from "./event-bus";

/**
 * Verbindet die Logik in src/core/ mit der UI.
 *
 * Phase 0: hält nur Seed und Rng. Ab Spec-Schritt 2 kommt hier der
 * Spielzustand aus core/turn dazu. Die UI ändert den Zustand nur über
 * Methoden dieser Klasse, nie direkt.
 */
export class GameState {
  private rng: Rng | null = null;
  private currentSeed: number | null = null;

  private readonly bus: EventBus<GameEvents>;

  constructor(bus: EventBus<GameEvents> = eventBus) {
    this.bus = bus;
  }

  newGame(seed: number): void {
    this.currentSeed = seed;
    this.rng = new Rng(seed);
    this.bus.emit("game:started", { seed });
  }

  get seed(): number | null {
    return this.currentSeed;
  }

  get isRunning(): boolean {
    return this.rng !== null;
  }
}

/** Liest ?seed=<zahl> aus der Adresse, sonst ein zufälliger Startwert. */
export function seedFromUrl(search: string): number {
  const raw = new URLSearchParams(search).get("seed");
  if (raw !== null && /^\d+$/.test(raw)) {
    return Number(raw);
  }
  // Einziger Ort mit Math.random: außerhalb von core/, nur für den Startwert.
  return Math.floor(Math.random() * 1_000_000);
}

export const gameState = new GameState();
