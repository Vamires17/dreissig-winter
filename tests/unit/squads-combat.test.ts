import { describe, expect, it } from "vitest";
import { computeStrength, prognosis, resolveCombat } from "../../src/core/combat/auto-resolver";
import { deploySquad, orderSquad, upgradeEquipment } from "../../src/core/game";
import { leaderLevel } from "../../src/core/helpers";
import { Rng } from "../../src/core/rng";
import { moveTargets, resolveSquads, validateOrder } from "../../src/core/squads/squads";
import type { CombatResult, GameState, Region } from "../../src/core/types";
import { data, deployedSquadAt, firstNonHome, game, regionOfType } from "./helpers";

function highwayChainGame(): { s: GameState; chain: Region[] } {
  for (let seed = 1; seed < 200; seed++) {
    const s = game(seed);
    const chain = s.regions.filter((r) => r.typeId === "highway");
    if (chain.length >= 3) return { s, chain };
  }
  throw new Error("Keine Karte mit 3er-Heerstraße gefunden");
}

describe("Trupps (Spec 3.7)", () => {
  it("Ausrücken nimmt Leute aus der Arbeit, max. 2 Trupps", () => {
    const d = data();
    const s = game();
    const [l1, l2, l3] = s.leaders;
    expect(deploySquad(d, s, "t1", l1?.id ?? "", 6)).toBeNull();
    expect(s.jobs.field + s.jobs.wood + s.jobs.build).toBeLessThanOrEqual(s.population - 6);
    expect(deploySquad(d, s, "t2", l1?.id ?? "", 4)).toMatch(/schon einen Trupp/);
    expect(deploySquad(d, s, "t2", l2?.id ?? "", 2)).toMatch(/zwischen/);
    expect(deploySquad(d, s, "t2", l2?.id ?? "", 4)).toBeNull();
    expect(s.squads).toHaveLength(d.rules.squad.maxSquads);
    expect(l3?.alive).toBe(true); // Reserve
  });

  it("Bewegen: nur Nachbarn, auf der Heerstraße bis zu 2 Regionen", () => {
    const d = data();
    const { s, chain } = highwayChainGame();
    for (const r of s.regions) if (r.state === "unknown") r.state = "visible";
    // Endpunkt der Kette finden (nur 1 Heerstraßen-Nachbar)
    const end = chain.find((r) => r.neighbors.filter((n) => chain.some((c) => c.id === n)).length === 1) as Region;
    const mid = chain.find((r) => end.neighbors.includes(r.id)) as Region;
    const far = chain.find((r) => mid.neighbors.includes(r.id) && r.id !== end.id) as Region;
    const squad = deployedSquadAt(s, end);
    expect(moveTargets(d, s, squad)).toContain(far.id);
    expect(validateOrder(d, s, squad, { type: "move", targetId: far.id })).toBeNull();
    // Abseits der Heerstraße nur Nachbarn
    const off = s.regions.find((r) => r.typeId !== "highway" && r.id !== s.homeRegionId) as Region;
    squad.location = off.id;
    for (const t of moveTargets(d, s, squad)) expect(off.neighbors).toContain(t);
  });

  it("Doppelschritt, der die Heerstraße verlässt, wird abgelehnt", () => {
    const d = data();
    const { s, chain } = highwayChainGame();
    for (const r of s.regions) if (r.state === "unknown") r.state = "visible";
    const start = chain[0] as Region;
    const squad = deployedSquadAt(s, start);
    const twoAwayOffRoad = s.regions.find(
      (r) => !start.neighbors.includes(r.id) && r.id !== start.id && start.neighbors.some((n) => s.regions.find((x) => x.id === n)?.neighbors.includes(r.id) && s.regions.find((x) => x.id === n)?.typeId !== "highway"),
    );
    if (twoAwayOffRoad && !chain.some((c) => c.id === twoAwayOffRoad.id)) {
      expect(validateOrder(d, s, squad, { type: "move", targetId: twoAwayOffRoad.id })).not.toBeNull();
    }
  });

  it("Erkunden macht die Region erkundet und deckt Nachbarn auf", () => {
    const d = data();
    const s = game(5);
    const region = s.regions.find((r) => r.state === "visible") as Region;
    region.danger = 0;
    const squad = deployedSquadAt(s, region);
    expect(orderSquad(d, s, squad.id, { type: "explore", tactic: "caution" })).toBeNull();
    resolveSquads(d, s, new Rng(1), []);
    expect(region.state).toBe("explored");
    for (const n of region.neighbors) expect(s.regions.find((r) => r.id === n)?.state).not.toBe("unknown");
  });

  it("Sammeln nur einmal pro Jahreszeit, nach Jahreszeitwechsel wieder möglich", () => {
    const d = data();
    const s = game(3);
    const region = firstNonHome(s);
    region.state = "explored";
    const squad = deployedSquadAt(s, region);
    expect(orderSquad(d, s, squad.id, { type: "gather" })).toBeNull();
    resolveSquads(d, s, new Rng(1), []);
    expect(validateOrder(d, s, squad, { type: "gather" })).toMatch(/ausgeschöpft/);
    s.turn += d.rules.game.turnsPerSeason;
    expect(validateOrder(d, s, squad, { type: "gather" })).toBeNull();
  });

  it("Hinterhalt nur in erkundeten Regionen", () => {
    const d = data();
    const s = game(3);
    const region = s.regions.find((r) => r.state === "visible") as Region;
    const squad = deployedSquadAt(s, region);
    expect(validateOrder(d, s, squad, { type: "secure", tactic: "ambush" })).toMatch(/Hinterhalt/);
    region.state = "explored";
    expect(validateOrder(d, s, squad, { type: "secure", tactic: "ambush" })).toBeNull();
  });

  it("Zurückkehren löst den Trupp auf", () => {
    const d = data();
    const s = game(3);
    const squad = deployedSquadAt(s, firstNonHome(s));
    orderSquad(d, s, squad.id, { type: "return" });
    resolveSquads(d, s, new Rng(1), []);
    expect(squad.leaderId).toBeNull();
    expect(squad.size).toBe(0);
  });

  it("Ausrüstung nur im Lager verbessern, kostet Material", () => {
    const d = data();
    const s = game(3);
    s.resources.material = 50;
    expect(upgradeEquipment(d, s, "t1")).toBeNull();
    expect(s.resources.material).toBe(50 - (d.rules.economy.equipmentUpgradeCost[0] ?? 0));
    deployedSquadAt(s, firstNonHome(s));
    expect(upgradeEquipment(d, s, "t1")).toMatch(/schon|Lager/);
  });

  it("Pestdorf: Pestnarbig schützt den Trupp", () => {
    const d = data();
    for (let seed = 1; seed < 100; seed++) {
      const s = game(seed);
      const plague = regionOfType(s, "plague_village");
      if (!plague) continue;
      plague.state = "explored";
      const squad = deployedSquadAt(s, plague, 6);
      const leader = s.leaders.find((l) => l.id === squad.leaderId);
      if (!leader) continue;
      leader.traitIds = ["plague_scarred"];
      orderSquad(d, s, squad.id, { type: "gather" });
      resolveSquads(d, s, new Rng(seed), []);
      expect(squad.size).toBe(6);
      return;
    }
  });
});

describe("Auto-Resolve-Kampf (Spec 3.8)", () => {
  function fight(seed: number, size: number, danger: number, tactic: "attack" | "caution" | "ambush" = "attack"): { r: CombatResult; s: GameState } {
    const s = game(1);
    const region = firstNonHome(s);
    region.danger = danger;
    region.state = "explored";
    const squad = deployedSquadAt(s, region, size);
    const leader = s.leaders.find((l) => l.id === squad.leaderId);
    if (!leader) throw new Error("kein Anführer");
    leader.traitIds = ["tracker"];
    return { r: resolveCombat(data(), s, new Rng(seed), { squad, leader, region, tactic }), s };
  }

  it("liefert alle 4 Ergebnisstufen (feste Seeds)", () => {
    const outcomes = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      outcomes.add(fight(seed, 10, 1).r.outcome);
      outcomes.add(fight(seed, 6, 4).r.outcome);
      outcomes.add(fight(seed, 3, 9).r.outcome);
    }
    expect([...outcomes].sort()).toEqual(["clear", "defeat", "narrow", "retreat"]);
  });

  it("Taktik wirkt: Angriff stärker als Vorsicht", () => {
    const d = data();
    const s = game(1);
    const region = firstNonHome(s);
    region.danger = 5;
    const squad = deployedSquadAt(s, region, 6);
    const leader = s.leaders.find((l) => l.id === squad.leaderId);
    if (!leader) throw new Error();
    const attack = computeStrength(d, s, { squad, leader, region, tactic: "attack" }).ratio;
    const caution = computeStrength(d, s, { squad, leader, region, tactic: "caution" }).ratio;
    expect(attack).toBeGreaterThan(caution);
    expect(typeof prognosis(d, s, { squad, leader, region, tactic: "attack" })).toBe("string");
  });

  it("Niederlage bringt den Anführer an die Todesschwelle", () => {
    for (let seed = 1; seed < 100; seed++) {
      const { r, s } = fight(seed, 3, 9);
      if (r.outcome !== "defeat") continue;
      const leader = s.leaders.find((l) => l.name === r.leaderName);
      expect(leader?.health).toBe("threshold");
      return;
    }
    throw new Error("Keine Niederlage gefunden");
  });

  it("An der Todesschwelle führt ein Rückschlag zum Todeswurf, Tod ist endgültig", () => {
    const d = data();
    let died = false;
    let survived = false;
    for (let seed = 1; seed < 200 && !(died && survived); seed++) {
      const s = game(1);
      const region = firstNonHome(s);
      region.danger = 9;
      const squad = deployedSquadAt(s, region, 3);
      const leader = s.leaders.find((l) => l.id === squad.leaderId);
      if (!leader) throw new Error();
      leader.traitIds = [];
      leader.health = "threshold";
      const moraleBefore = s.resources.morale;
      const r = resolveCombat(d, s, new Rng(seed), { squad, leader, region, tactic: "attack" });
      if (r.outcome === "clear") continue;
      if (r.leaderWound === "dead") {
        died = true;
        expect(leader.alive).toBe(false);
        expect(s.resources.morale).toBeLessThan(moraleBefore);
      } else survived = true;
    }
    expect(died).toBe(true);
    expect(survived).toBe(true);
  });

  it("Erfahrung: Punkte pro Kampf und Sieg, Stufen erhöhen die Stärke", () => {
    const d = data();
    const { s } = fight(3, 10, 1);
    const leader = s.leaders[0];
    if (!leader) throw new Error();
    expect(leader.xp).toBeGreaterThanOrEqual(d.rules.squad.experience.perCombat);
    leader.xp = 0;
    expect(leaderLevel(d, leader).id).toBe("green");
    leader.xp = 3;
    expect(leaderLevel(d, leader).id).toBe("proven");
    leader.xp = 7;
    expect(leaderLevel(d, leader).id).toBe("veteran");
    const region = firstNonHome(s);
    const squad = s.squads[0];
    if (!squad) throw new Error();
    leader.xp = 0;
    const base = computeStrength(d, s, { squad, leader, region, tactic: "caution" }).strength;
    leader.xp = 7;
    expect(computeStrength(d, s, { squad, leader, region, tactic: "caution" }).strength).toBeCloseTo(base * 1.2);
  });

  it("Sichern: Sieg sichert die Region, Rückzug führt in die Vorregion", () => {
    const d = data();
    let secured = false;
    let retreated = false;
    for (let seed = 1; seed < 150 && !(secured && retreated); seed++) {
      const s = game(1);
      const region = firstNonHome(s);
      region.state = "explored";
      region.danger = 2;
      const squad = deployedSquadAt(s, region, 5);
      orderSquad(d, s, squad.id, { type: "secure", tactic: "caution" });
      const [r] = resolveSquads(d, s, new Rng(seed), []);
      if (!r) continue;
      if (r.outcome === "clear" || r.outcome === "narrow") {
        expect(region.state).toBe("secured");
        secured = true;
      } else if (squad.leaderId) {
        expect(squad.location).toBe(s.homeRegionId);
        retreated = true;
      }
    }
    expect(secured && retreated).toBe(true);
  });
});
