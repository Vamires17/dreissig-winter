import type { GameData } from "../data-loader";
import type { Rng } from "../rng";
import type { Region } from "../types";

interface Cell {
  col: number;
  row: number;
}

const key = (c: Cell) => `${c.col},${c.row}`;

/**
 * Erzeugt die Karte als zusammenhängenden Graphen.
 * Garantien (Spec 6): 15–20 Regionen, Startregion mit ≥ 2 Nachbarn,
 * genau eine Heerstraßen-Kette (2–4 Regionen), mindestens eine Wüstung.
 */
export function generateMap(data: GameData, rng: Rng): { regions: Region[]; homeId: string } {
  const m = data.rules.game.map;
  const count = rng.int(m.regionsMin, Math.min(m.regionsMax, m.gridCols * m.gridRows));

  // 1) Zellen wählen: Gitter, dann zufällige Zellen entfernen, solange der Rest zusammenhängt
  const all: Cell[] = [];
  for (let row = 0; row < m.gridRows; row++) for (let col = 0; col < m.gridCols; col++) all.push({ col, row });
  const center: Cell = { col: Math.floor(m.gridCols / 2), row: Math.floor(m.gridRows / 2) };
  let cells = [...all];
  let guard = 0;
  while (cells.length > count && guard++ < 500) {
    const candidate = rng.pick(cells);
    if (key(candidate) === key(center)) continue;
    const rest = cells.filter((c) => key(c) !== key(candidate));
    if (isGridConnected(rest)) cells = rest;
  }

  // 2) Kanten: zufälliger Spannbaum über Gitter-Nachbarn, dann Zusatzkanten
  const ids = new Map<string, string>();
  cells.forEach((c, i) => ids.set(key(c), `r${i}`));
  const edges = new Set<string>();
  const addEdge = (a: string, b: string) => edges.add(a < b ? `${a}|${b}` : `${b}|${a}`);

  const visited = new Set<string>([key(center)]);
  const frontier: Cell[] = [center];
  while (frontier.length) {
    const idx = rng.int(0, frontier.length - 1);
    const cur = frontier[idx] as Cell;
    const options = orthNeighbors(cur, cells).filter((n) => !visited.has(key(n)));
    if (options.length === 0) {
      frontier.splice(idx, 1);
      continue;
    }
    const next = rng.pick(options);
    visited.add(key(next));
    addEdge(ids.get(key(cur)) as string, ids.get(key(next)) as string);
    frontier.push(next);
  }
  for (const c of cells) {
    for (const n of orthNeighbors(c, cells)) {
      if (key(c) < key(n) && rng.chance(m.extraEdgeChance)) addEdge(ids.get(key(c)) as string, ids.get(key(n)) as string);
    }
    // Pro Quadrat höchstens eine Diagonale, damit sich Kanten nicht kreuzen
    const diag = cells.find((d) => d.col === c.col + 1 && d.row === c.row + 1);
    const anti = cells.find((d) => d.col === c.col + 1 && d.row === c.row);
    const antiDown = cells.find((d) => d.col === c.col && d.row === c.row + 1);
    if (diag && rng.chance(m.diagonalChance)) addEdge(ids.get(key(c)) as string, ids.get(key(diag)) as string);
    else if (anti && antiDown && rng.chance(m.diagonalChance)) addEdge(ids.get(key(anti)) as string, ids.get(key(antiDown)) as string);
  }

  // 3) Regionen anlegen
  const cellW = m.width / m.gridCols;
  const cellH = m.height / m.gridRows;
  const names = rng.shuffle(data.namePool.places);
  const regions: Region[] = cells.map((c, i) => ({
    id: ids.get(key(c)) as string,
    name: names[i % names.length] as string,
    typeId: "forest",
    x: Math.round((c.col + 0.5 + (rng.next() * 2 - 1) * m.jitter) * cellW),
    y: Math.round((c.row + 0.5 + (rng.next() * 2 - 1) * m.jitter) * cellH),
    neighbors: [],
    state: "unknown",
    danger: 0,
    gatheredInSeasonIndex: null,
    findsRolled: false,
  }));
  const byId = new Map(regions.map((r) => [r.id, r]));
  for (const e of edges) {
    const [a, b] = e.split("|") as [string, string];
    byId.get(a)?.neighbors.push(b);
    byId.get(b)?.neighbors.push(a);
  }
  for (const r of regions) r.neighbors.sort();

  const home = byId.get(ids.get(key(center)) as string) as Region;
  // Startregion braucht mindestens 2 Nachbarn
  if (home.neighbors.length < 2) {
    for (const n of orthNeighbors(center, cells)) {
      const nid = ids.get(key(n)) as string;
      if (!home.neighbors.includes(nid)) {
        home.neighbors.push(nid);
        byId.get(nid)?.neighbors.push(home.id);
      }
      if (home.neighbors.length >= 2) break;
    }
  }

  // 4) Typen: Lager, Heerstraßen-Kette, Rest nach Gewicht
  home.typeId = "home";
  const dist = distancesFrom(regions, home.id);
  const chain = buildHighwayChain(regions, dist, rng, m.highwayMin, m.highwayMax);
  for (const id of chain) (byId.get(id) as Region).typeId = "highway";

  const weighted = Object.values(data.regionTypes).filter((t) => t.spawnWeight > 0);
  const totalWeight = weighted.reduce((s, t) => s + t.spawnWeight, 0);
  const others = regions.filter((r) => r.typeId !== "home" && r.typeId !== "highway");
  for (const r of others) {
    let roll = rng.next() * totalWeight;
    let chosen = weighted[0];
    for (const t of weighted) {
      roll -= t.spawnWeight;
      if (roll < 0) {
        chosen = t;
        break;
      }
    }
    r.typeId = chosen?.id ?? "forest";
    // Kein Marodeurslager direkt neben dem Lager
    if (r.typeId === "marauder_camp" && (dist.get(r.id) ?? 99) <= 1) r.typeId = "forest";
  }
  const deserted = others.filter((r) => r.typeId === "deserted_village").length;
  if (deserted < m.minDeserted) {
    const candidates = rng.shuffle(others.filter((r) => r.typeId !== "deserted_village"));
    for (const r of candidates.slice(0, m.minDeserted - deserted)) r.typeId = "deserted_village";
  }

  // 5) Gefahr und Sichtbarkeit
  for (const r of regions) {
    const t = data.regionTypes[r.typeId];
    r.danger = t ? rng.int(t.dangerMin, t.dangerMax) : 0;
  }
  home.state = "secured";
  for (const n of home.neighbors) (byId.get(n) as Region).state = "visible";

  return { regions, homeId: home.id };
}

function orthNeighbors(c: Cell, cells: Cell[]): Cell[] {
  return cells.filter((d) => Math.abs(d.col - c.col) + Math.abs(d.row - c.row) === 1);
}

function isGridConnected(cells: Cell[]): boolean {
  if (cells.length === 0) return true;
  const seen = new Set<string>([key(cells[0] as Cell)]);
  const stack = [cells[0] as Cell];
  while (stack.length) {
    const c = stack.pop() as Cell;
    for (const n of orthNeighbors(c, cells)) {
      if (!seen.has(key(n))) {
        seen.add(key(n));
        stack.push(n);
      }
    }
  }
  return seen.size === cells.length;
}

export function distancesFrom(regions: Region[], startId: string): Map<string, number> {
  const byId = new Map(regions.map((r) => [r.id, r]));
  const dist = new Map<string, number>([[startId, 0]]);
  const queue = [startId];
  while (queue.length) {
    const id = queue.shift() as string;
    for (const n of byId.get(id)?.neighbors ?? []) {
      if (!dist.has(n)) {
        dist.set(n, (dist.get(id) ?? 0) + 1);
        queue.push(n);
      }
    }
  }
  return dist;
}

/** Zusammenhängende Kette (Pfad) aus min–max Regionen, nicht im Lager, mit Abstand ≥ 1 zum Lager. */
function buildHighwayChain(
  regions: Region[],
  dist: Map<string, number>,
  rng: Rng,
  min: number,
  max: number,
): string[] {
  const byId = new Map(regions.map((r) => [r.id, r]));
  const target = rng.int(min, max);
  const starts = rng.shuffle(regions.filter((r) => (dist.get(r.id) ?? 0) >= 2));
  let best: string[] = [];
  for (const s of starts) {
    const chain = [s.id];
    while (chain.length < target) {
      const last = byId.get(chain[chain.length - 1] as string) as Region;
      const options = last.neighbors.filter(
        (n) => !chain.includes(n) && (dist.get(n) ?? 0) >= 1 && !chain.slice(0, -1).some((c) => byId.get(c)?.neighbors.includes(n)),
      );
      if (options.length === 0) break;
      chain.push(rng.pick(options));
    }
    if (chain.length > best.length) best = chain;
    if (best.length >= target) break;
  }
  if (best.length < min) throw new Error("Heerstraße konnte nicht erzeugt werden");
  return best;
}
