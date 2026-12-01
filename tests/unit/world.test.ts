import { describe, expect, it } from "vitest";
import { dateLabel, seasonOf } from "../../src/core/calendar";
import { distancesFrom } from "../../src/core/world/map-generator";
import { data, game } from "./helpers";

describe("Kalender", () => {
  it("rechnet Runden in Datumsangaben um", () => {
    const d = data();
    expect(dateLabel(d, 0)).toBe("1. Hälfte März 1635");
    expect(dateLabel(d, 1)).toBe("2. Hälfte März 1635");
    expect(dateLabel(d, 5)).toBe("2. Hälfte Mai 1635");
    expect(dateLabel(d, 20)).toBe("1. Hälfte Januar 1636");
    expect(dateLabel(d, 23)).toBe("2. Hälfte Februar 1636");
  });

  it("ordnet 6 Runden je Jahreszeit zu, Start im Frühling", () => {
    const d = data();
    expect([0, 5, 6, 11, 12, 17, 18, 23].map((t) => seasonOf(d, t))).toEqual([
      "spring", "spring", "summer", "summer", "autumn", "autumn", "winter", "winter",
    ]);
  });
});

describe("Kartengenerator (Spec 3.6)", () => {
  const seeds = Array.from({ length: 60 }, (_, i) => i + 1);

  it.each(seeds)("Seed %i: 15–20 zusammenhängende Regionen, Start mit ≥ 2 Nachbarn", (seed) => {
    const s = game(seed);
    expect(s.regions.length).toBeGreaterThanOrEqual(15);
    expect(s.regions.length).toBeLessThanOrEqual(20);
    expect(distancesFrom(s.regions, s.homeRegionId).size).toBe(s.regions.length);
    const home = s.regions.find((r) => r.id === s.homeRegionId);
    expect(home?.neighbors.length).toBeGreaterThanOrEqual(2);
    // Kanten sind symmetrisch
    for (const r of s.regions) for (const n of r.neighbors) expect(s.regions.find((x) => x.id === n)?.neighbors).toContain(r.id);
  });

  it.each(seeds)("Seed %i: genau eine Heerstraßen-Kette (2–4) und mindestens eine Wüstung", (seed) => {
    const s = game(seed);
    const highway = s.regions.filter((r) => r.typeId === "highway");
    expect(highway.length).toBeGreaterThanOrEqual(2);
    expect(highway.length).toBeLessThanOrEqual(4);
    // zusammenhängend über Heerstraßen-Kanten
    const ids = new Set(highway.map((r) => r.id));
    const seen = new Set([highway[0]?.id]);
    const stack = [highway[0]];
    while (stack.length) {
      const r = stack.pop();
      for (const n of r?.neighbors ?? []) if (ids.has(n) && !seen.has(n)) {
        seen.add(n);
        stack.push(highway.find((h) => h.id === n));
      }
    }
    expect(seen.size).toBe(highway.length);
    expect(s.regions.filter((r) => r.typeId === "deserted_village").length).toBeGreaterThanOrEqual(1);
  });

  it("Startregion ist gesichert, Nachbarn sichtbar, der Rest unbekannt", () => {
    const s = game(7);
    const home = s.regions.find((r) => r.id === s.homeRegionId);
    expect(home?.state).toBe("secured");
    for (const n of home?.neighbors ?? []) expect(s.regions.find((r) => r.id === n)?.state).toBe("visible");
    const others = s.regions.filter((r) => r.id !== s.homeRegionId && !home?.neighbors.includes(r.id));
    expect(others.every((r) => r.state === "unknown")).toBe(true);
  });

  it("ist deterministisch", () => {
    expect(game(99).regions).toEqual(game(99).regions);
  });
});
