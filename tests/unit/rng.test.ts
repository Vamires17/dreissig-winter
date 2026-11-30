import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng";

const draw = (rng: Rng, n: number) => Array.from({ length: n }, () => rng.next());

describe("Rng", () => {
  it("liefert bei gleichem Seed dieselbe Folge (Determinismus)", () => {
    expect(draw(new Rng(42), 100)).toEqual(draw(new Rng(42), 100));
  });

  it("liefert bei verschiedenen Seeds verschiedene Folgen", () => {
    expect(draw(new Rng(1), 10)).not.toEqual(draw(new Rng(2), 10));
  });

  it("bleibt im Intervall [0, 1)", () => {
    for (const x of draw(new Rng(7), 10_000)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it("int() bleibt in den Grenzen und trifft beide Ränder", () => {
    const rng = new Rng(3);
    const seen = new Set<number>();
    for (let i = 0; i < 2_000; i++) {
      const v = rng.int(1, 6);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(6);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("setzt nach setState() exakt an derselben Stelle fort", () => {
    const rng = new Rng(99);
    draw(rng, 5);
    const saved = rng.getState();
    const a = draw(rng, 10);
    rng.setState(saved);
    expect(draw(rng, 10)).toEqual(a);
  });

  it("shuffle() verändert das Original nicht und ist deterministisch", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const a = new Rng(5).shuffle(items);
    const b = new Rng(5).shuffle(items);
    expect(a).toEqual(b);
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...a].sort()).toEqual(items);
  });

  it("lehnt ungültige Eingaben ab", () => {
    expect(() => new Rng(1.5)).toThrow();
    expect(() => new Rng(1).int(5, 1)).toThrow();
    expect(() => new Rng(1).chance(2)).toThrow();
    expect(() => new Rng(1).pick([])).toThrow();
  });
});
