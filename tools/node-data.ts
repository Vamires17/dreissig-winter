import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { loadGameData, type GameData, type RawData } from "../src/core/data-loader";

export const DATA_DIR = join(import.meta.dirname, "..", "data");

/** Liest alle JSON-Dateien aus data/ (Node: Tests, Simulation, Tools). */
export function readRawData(dir = DATA_DIR): RawData {
  const raw: RawData = {};
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith(".json")) raw[relative(dir, p).split(sep).join("/")] = JSON.parse(readFileSync(p, "utf8"));
    }
  };
  walk(dir);
  return raw;
}

export function loadNodeData(): GameData {
  return loadGameData(readRawData());
}
