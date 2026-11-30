/**
 * Seedbarer Zufallsgenerator (mulberry32).
 *
 * Einzige erlaubte Zufallsquelle in src/core/. Gleicher Seed + gleiche Aufrufe
 * = gleiche Ergebnisse. Der Zustand lässt sich auslesen und wiederherstellen,
 * damit Simulationen, Tests und später Speicherstände reproduzierbar bleiben.
 */
export class Rng {
  private state: number;

  constructor(seed: number) {
    if (!Number.isInteger(seed)) {
      throw new Error(`Seed muss eine ganze Zahl sein, erhalten: ${seed}`);
    }
    this.state = seed >>> 0;
  }

  /** Gleichverteilte Zahl im Intervall [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Ganze Zahl im geschlossenen Intervall [min, max]. */
  int(min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new Error(`Ungültiges Intervall: [${min}, ${max}]`);
    }
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** true mit Wahrscheinlichkeit p (0–1). */
  chance(p: number): boolean {
    if (p < 0 || p > 1) {
      throw new Error(`Wahrscheinlichkeit außerhalb von 0–1: ${p}`);
    }
    return this.next() < p;
  }

  /** Zufälliges Element einer nicht leeren Liste. */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error("pick() auf leerer Liste");
    }
    return items[this.int(0, items.length - 1)] as T;
  }

  /** Neue Liste in zufälliger Reihenfolge (Fisher-Yates), Original bleibt unverändert. */
  shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [result[i], result[j]] = [result[j] as T, result[i] as T];
    }
    return result;
  }

  /** Aktueller Zustand, z. B. für Speicherstände. */
  getState(): number {
    return this.state;
  }

  /** Zustand wiederherstellen. */
  setState(state: number): void {
    this.state = state >>> 0;
  }
}
