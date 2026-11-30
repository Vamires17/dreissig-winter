import { describe, expect, it } from "vitest";
import { EventBus, type GameEvents } from "../../src/app/event-bus";
import { GameState, seedFromUrl } from "../../src/app/game-state";

describe("EventBus und GameState", () => {
  it("meldet den Start einer Partie mit Seed", () => {
    const bus = new EventBus<GameEvents>();
    const received: number[] = [];
    bus.on("game:started", (e) => received.push(e.seed));

    const state = new GameState(bus);
    state.newGame(42);

    expect(received).toEqual([42]);
    expect(state.seed).toBe(42);
    expect(state.isRunning).toBe(true);
  });

  it("meldet nach dem Abmelden nichts mehr", () => {
    const bus = new EventBus<GameEvents>();
    const received: number[] = [];
    const off = bus.on("game:started", (e) => received.push(e.seed));
    off();
    bus.emit("game:started", { seed: 1 });
    expect(received).toEqual([]);
  });

  it("liest den Seed aus der Adresse", () => {
    expect(seedFromUrl("?seed=1635")).toBe(1635);
    expect(seedFromUrl("?dev=1&seed=7")).toBe(7);
    expect(Number.isInteger(seedFromUrl("?seed=abc"))).toBe(true);
  });
});
