import { describe, expect, it } from "vitest";
import { applyEffects, drawEvent, eventEligible, optionAvailable } from "../../src/core/events/events";
import { chooseEventOption, createGame, debugTriggerEvent, endTurn, setJob } from "../../src/core/game";
import { Rng } from "../../src/core/rng";
import { RESOLUTION_ORDER, resolveTurn } from "../../src/core/turn/turn-resolver";
import type { GameState } from "../../src/core/types";
import { playTurn } from "../../sim/bots";
import { data, game } from "./helpers";

describe("Ereignisse (Spec 3.10)", () => {
  it("alle 8 Ereignisse lassen sich auslösen, jede verfügbare Option anwenden", () => {
    const d = data();
    for (const e of Object.values(d.events)) {
      for (const o of e.options) {
        const s = game(11);
        s.buildings["prayer_room"] = 1;
        const leader = s.leaders[0];
        if (leader) leader.traitIds = ["literate"];
        expect(debugTriggerEvent(d, s, e.id)).toBeNull();
        expect(optionAvailable(d, s, o)).toBe(true);
        const r = chooseEventOption(d, s, o.id);
        expect(r.error).toBeNull();
        expect(s.phase).toBe("planning");
      }
    }
  });

  it("Schriftkundig-Optionen nur mit schriftkundigem Anführer", () => {
    const d = data();
    const s = game(11);
    for (const l of s.leaders) l.traitIds = l.traitIds.filter((t) => t !== "literate");
    const ev3 = d.events["foraging_party"];
    const ev5 = d.events["mercenary_offer"];
    const negotiate = ev3?.options.find((o) => o.id === "negotiate");
    const contract = ev5?.options.find((o) => o.id === "contract");
    if (!negotiate || !contract) throw new Error();
    expect(optionAvailable(d, s, negotiate)).toBe(false);
    expect(optionAvailable(d, s, contract)).toBe(false);
    (s.leaders[0] as { traitIds: string[] }).traitIds = ["literate"];
    expect(optionAvailable(d, s, negotiate)).toBe(true);
    expect(optionAvailable(d, s, contract)).toBe(true);
  });

  it("Ereignis 3 Fouragiertrupp: Verstecken gelingt mit Kornspeicher öfter", () => {
    const d = data();
    const hide = d.events["foraging_party"]?.options.find((o) => o.id === "hide");
    if (!hide) throw new Error();
    const losses = (withGranary: boolean) => {
      let lost = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const s = game(1);
        s.resources.food = 100;
        if (withGranary) s.buildings["granary"] = 1;
        applyEffects(d, s, new Rng(seed), hide.effects, [], "test");
        lost += 100 - s.resources.food;
      }
      return lost;
    };
    expect(losses(true)).toBeLessThan(losses(false));
  });

  it("Ereignis 3: Wehren gelingt mit Verhau öfter", () => {
    const d = data();
    const resist = d.events["foraging_party"]?.options.find((o) => o.id === "resist");
    if (!resist) throw new Error();
    const deaths = (abatis: boolean) => {
      let dead = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const s = game(1);
        if (abatis) s.buildings["abatis"] = 1;
        const before = s.population;
        applyEffects(d, s, new Rng(seed), resist.effects, [], "test");
        dead += before - s.population;
      }
      return dead;
    };
    expect(deaths(true)).toBeLessThan(deaths(false));
  });

  it("Bedingungen: Streit im Lager nur bei Moral < 40, Frühe Kälte nur im Herbst", () => {
    const d = data();
    const s = game(1);
    const quarrel = d.events["camp_quarrel"];
    const frost = d.events["early_frost"];
    if (!quarrel || !frost) throw new Error();
    s.resources.morale = 50;
    expect(eventEligible(d, s, quarrel)).toBe(false);
    s.resources.morale = 30;
    expect(eventEligible(d, s, quarrel)).toBe(true);
    s.turn = 5;
    expect(eventEligible(d, s, frost)).toBe(false);
    s.turn = 15;
    expect(eventEligible(d, s, frost)).toBe(true);
  });

  it("Kirchenschatz wird nur ausgelöst, nie zufällig gezogen", () => {
    const d = data();
    const s = game(1);
    for (let seed = 1; seed < 300; seed++) expect(drawEvent(d, s, new Rng(seed))).not.toBe("church_treasure");
    s.pendingEventIds.push("church_treasure");
    expect(drawEvent(d, s, new Rng(1))).toBe("church_treasure");
  });

  it("Frühe Kälte: Brennholz-Prüfung", () => {
    const d = data();
    const frost = d.events["early_frost"]?.options[0];
    if (!frost) throw new Error();
    const s = game(1);
    s.resources.firewood = 20;
    const morale = s.resources.morale;
    applyEffects(d, s, new Rng(1), frost.effects, [], "test");
    expect(s.resources.firewood).toBe(14);
    expect(s.resources.morale).toBe(morale);
    s.resources.firewood = 2;
    applyEffects(d, s, new Rng(1), frost.effects, [], "test");
    expect(s.resources.firewood).toBe(0);
    expect(s.resources.morale).toBeLessThan(morale);
  });
});

describe("Rundenauflösung (Spec 3.2, 3.11)", () => {
  it("führt die Phasen exakt in der Reihenfolge der Spec aus", () => {
    const d = data();
    const s = game(4);
    const steps: string[] = [];
    resolveTurn(d, s, (step) => steps.push(step));
    expect(steps).toEqual([...RESOLUTION_ORDER]);
    expect(steps).toEqual(["squads", "production", "construction", "consumption", "morale", "population", "counters"]);
  });

  it("gleicher Seed + gleiche Eingaben = identischer Spielverlauf", () => {
    const d = data();
    const run = (seed: number): GameState => {
      const s = createGame(d, seed);
      let guard = 0;
      while (s.phase !== "over" && guard++ < 100) playTurn(d, s, "balanced");
      return s;
    };
    for (const seed of [1, 7, 123]) expect(JSON.stringify(run(seed))).toBe(JSON.stringify(run(seed)));
  });

  it("Sieg: Ende von Runde 24 mit Bevölkerung > 0, mit Endwertung und Rang", () => {
    const d = data();
    const s = game(2);
    s.resources.food = 500;
    s.resources.firewood = 500;
    s.resources.morale = 90;
    s.buildings["granary"] = 3;
    let guard = 0;
    while (s.phase !== "over" && guard++ < 60) {
      if (s.phase === "event" && s.currentEvent) {
        const ev = d.events[s.currentEvent.eventId];
        const opt = ev?.options.find((o) => optionAvailable(d, s, o));
        chooseEventOption(d, s, opt?.id ?? "");
        continue;
      }
      s.resources.morale = Math.max(s.resources.morale, 60);
      endTurn(d, s);
    }
    expect(s.turn).toBe(24);
    expect(s.outcome?.victory).toBe(true);
    expect(s.outcome?.score).toBeGreaterThan(0);
    expect(d.rules.game.ranks.map((r) => r.name)).toContain(s.outcome?.rankName);
  });

  it("Niederlage: Moral < 20 für 3 Runden in Folge", () => {
    const d = data();
    const s = game(2);
    for (let i = 0; i < 3; i++) {
      s.phase = "planning";
      s.currentEvent = null;
      s.resources.morale = 5;
      s.resources.food = 100;
      resolveTurn(d, s);
      if ((s.phase as string) === "over") break;
    }
    expect(s.outcome?.victory).toBe(false);
    expect(s.outcome?.reason).toMatch(/zerstreut/);
  });

  it("Niederlage: Bevölkerung = 0", () => {
    const d = data();
    const s = game(2);
    s.population = 1;
    s.resources.food = 0;
    s.resources.morale = 50;
    setJob(d, s, "field", 0);
    s.jobs = { field: 0, wood: 0, build: 0 };
    s.turn = 18;
    s.resources.firewood = 0;
    resolveTurn(d, s);
    expect(s.population).toBe(0);
    expect(s.outcome?.reason).toMatch(/Niemand/);
  });
});
