import { loadGameData, type GameData, type RawData } from "../core/data-loader";

// Vite bindet alle JSON-Dateien aus data/ beim Build ein.
const modules = import.meta.glob("../../data/**/*.json", { eager: true, import: "default" });

let cached: GameData | null = null;

export function browserGameData(): GameData {
  if (cached) return cached;
  const raw: RawData = {};
  for (const [path, value] of Object.entries(modules)) raw[path.replace(/^.*\/data\//, "")] = value;
  cached = loadGameData(raw);
  return cached;
}
