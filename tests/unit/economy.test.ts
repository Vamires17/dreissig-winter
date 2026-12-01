import { describe, expect, it } from "vitest";
import {
  foodConsumption,
  normalizeJobs,
  productionPreview,
  resolveConsumption,
  resolveConstruction,
  resolveMorale,
  resolvePopulation,
  resolveProduction,
} from "../../src/core/economy/economy";
import { cancelConstruction, setJob, startConstruction } from "../../src/core/game";
import { foodStorage, housing, moraleTier, workerSlots } from "../../src/core/helpers";
import { Rng } from "../../src/core/rng";
import type { ReportEntry } from "../../src/core/types";
import { data, game } from "./helpers";

describe("Wirtschaft (Spec 3.3–3.5)", () => {
  it("Feldarbeit: Ertrag = Arbeiter × Ertrag × Jahreszeit × Moral", () => {
    const d = data();
    const s = game();
    s.jobs = { field: 5, wood: 0, build: 0 };
    s.resources.morale = 50;
    expect(productionPreview(d, s).food).toBeCloseTo(5 * d.rules.economy.output.foodPerFieldWorker);
    s.turn = 18; // Winter
    expect(productionPreview(d, s).food).toBe(0);
    s.turn = 12; // Herbst
    expect(productionPreview(d, s).food).toBeCloseTo(5 * d.rules.economy.output.foodPerFieldWorker * d.rules.season.seasons.autumn.fieldYield);
  });

  it("Moral wirkt als Multiplikator (Zuversicht +10 %, Verzweiflung −20 %)", () => {
    const d = data();
    const s = game();
    s.jobs = { field: 5, wood: 0, build: 0 };
    s.resources.morale = 50;
    const base = productionPreview(d, s).food;
    s.resources.morale = 75;
    expect(productionPreview(d, s).food).toBeCloseTo(base * 1.1);
    s.resources.morale = 30;
    expect(productionPreview(d, s).food).toBeCloseTo(base * 0.8);
    expect(moraleTier(d, 10).id).toBe("unrest");
  });

  it("Holzarbeit teilt sich in Material und Brennholz", () => {
    const d = data();
    const s = game();
    s.jobs = { field: 0, wood: 4, build: 0 };
    s.resources.morale = 50;
    s.firewoodShare = 0.5;
    const p = productionPreview(d, s);
    expect(p.material).toBeCloseTo(p.firewood);
    const before = { ...s.resources };
    resolveProduction(d, s, []);
    expect(s.resources.firewood).toBeCloseTo(before.firewood + p.firewood);
  });

  it("Arbeiterplätze sind begrenzt, Gebäude erhöhen sie", () => {
    const d = data();
    const s = game();
    const before = workerSlots(d, s).field;
    setJob(d, s, "field", 99);
    expect(s.jobs.field).toBeLessThanOrEqual(before);
    s.buildings["fields"] = 1;
    expect(workerSlots(d, s).field).toBe(before + (d.buildings["fields"]?.workerSlots.field ?? 0));
  });

  it("Arbeiter können nicht mehr sein als verfügbare Leute", () => {
    const d = data();
    const s = game();
    s.jobs = { field: 8, wood: 4, build: 30 };
    normalizeJobs(d, s);
    expect(s.jobs.field + s.jobs.wood + s.jobs.build).toBeLessThanOrEqual(s.population);
  });

  it("Bau: Kosten sofort, Fortschritt durch Bauarbeiter, mehr Bauarbeiter = schneller", () => {
    const d = data();
    const s = game();
    s.resources.material = 50;
    expect(startConstruction(d, s, "huts")).toBeNull();
    expect(s.resources.material).toBe(50 - (d.buildings["huts"]?.materialCost ?? 0));
    expect(startConstruction(d, s, "fields")).toMatch(/schon gebaut/);
    s.resources.morale = 50;
    s.jobs = { field: 0, wood: 0, build: 6 };
    resolveConstruction(d, s, []);
    expect(s.buildings["huts"]).toBe(1);
    expect(s.construction).toBeNull();
    expect(housing(d, s)).toBe(d.rules.economy.baseHousing + (d.buildings["huts"]?.housing ?? 0));
  });

  it("Bau abbrechen ohne Fortschritt erstattet das Material", () => {
    const d = data();
    const s = game();
    s.resources.material = 30;
    startConstruction(d, s, "granary");
    expect(cancelConstruction(d, s)).toBeNull();
    expect(s.resources.material).toBe(30);
  });

  it("Verbrauch: Nahrung pro Einwohner, im Winter Brennholz, Kälte und Hunger töten", () => {
    const d = data();
    const s = game();
    s.resources.food = 100;
    const c = foodConsumption(d, s);
    expect(c.population).toBeCloseTo(s.population * d.rules.economy.foodPerPopulation);
    s.resources.food = 0;
    s.turn = 18;
    s.resources.firewood = 0;
    const entries: ReportEntry[] = [];
    const r = resolveConsumption(d, s, 0, entries);
    expect(r.hungerDeaths).toBeGreaterThan(0);
    expect(r.coldDeaths).toBeGreaterThan(0);
    const pop = s.population;
    resolvePopulation(d, s, new Rng(1), r, entries);
    expect(s.population).toBe(pop - r.hungerDeaths - r.coldDeaths);
  });

  it("Lagerlimit: Überschuss verdirbt, der Kornspeicher hebt das Limit", () => {
    const d = data();
    const s = game();
    const cap = foodStorage(d, s);
    s.resources.food = cap + 50;
    resolveConsumption(d, s, 0, []);
    expect(s.resources.food).toBeLessThan(cap);
    s.buildings["granary"] = 1;
    expect(foodStorage(d, s)).toBe(cap + (d.buildings["granary"]?.storageBonus ?? 0));
  });

  it("Moral: Betstube, Untätige, Winter", () => {
    const d = data();
    const s = game();
    for (const l of s.leaders) l.traitIds = [];
    s.resources.morale = 50;
    s.jobs = { field: 0, wood: 0, build: 0 };
    s.resources.food = 0;
    resolveMorale(d, s, []);
    const idleOnly = s.resources.morale;
    expect(idleOnly).toBeCloseTo(50 + d.rules.morale.maxIdleBonus);
    s.buildings["prayer_room"] = 1;
    s.resources.morale = 50;
    resolveMorale(d, s, []);
    expect(s.resources.morale).toBeCloseTo(idleOnly + 2);
    s.buildings = { camp: 1 };
    s.turn = 18;
    s.resources.morale = 50;
    resolveMorale(d, s, []);
    expect(s.resources.morale).toBeCloseTo(idleOnly + d.rules.season.seasons.winter.moralePerTurn);
  });

  it("Bevölkerung wächst nur mit Überschuss, Wohnraum und Moral", () => {
    const d = data();
    let grew = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = game(seed);
      s.resources.morale = 60;
      const before = s.population;
      resolvePopulation(d, s, new Rng(seed), { hungerDeaths: 0, coldDeaths: 0, netFood: 5 }, []);
      if (s.population > before) grew++;
      const t = game(seed);
      t.population = housing(d, t);
      resolvePopulation(d, t, new Rng(seed), { hungerDeaths: 0, coldDeaths: 0, netFood: 5 }, []);
      expect(t.population).toBe(housing(d, t));
    }
    expect(grew).toBeGreaterThan(0);
  });

  it("Abwanderung bei Unruhe, außer nach „Durchgreifen“", () => {
    const d = data();
    const s = game();
    s.resources.morale = 10;
    const before = s.population;
    resolvePopulation(d, s, new Rng(1), { hungerDeaths: 0, coldDeaths: 0, netFood: 0 }, []);
    expect(s.population).toBe(before - d.rules.economy.emigration.perTurnBelowThreshold);
    s.flags["order"] = 2;
    const mid = s.population;
    resolvePopulation(d, s, new Rng(1), { hungerDeaths: 0, coldDeaths: 0, netFood: 0 }, []);
    expect(s.population).toBe(mid);
  });
});
