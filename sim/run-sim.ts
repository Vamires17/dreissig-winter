import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadNodeData } from "../tools/node-data";
import type { BotId } from "./bots";
import { checkCorridor, formatReport, simulate } from "./simulate";

// Aufruf: npm run sim -- --games=200
const gamesArg = process.argv.find((a) => a.startsWith("--games="));
const games = gamesArg ? Number(gamesArg.split("=")[1]) : 200;

const data = loadNodeData();
const bots: BotId[] = ["passive", "greedy", "balanced"];
const stats = bots.map((b) => simulate(data, b, games));
const table = formatReport(stats);
const problems = checkCorridor(stats);

const report = [
  `# Simulation (${games} Partien je Bot)`,
  "",
  table,
  "",
  problems.length ? "## Außerhalb des Zielkorridors\n" + problems.map((p) => `- ${p}`).join("\n") : "## Zielkorridor erreicht ✅",
  "",
].join("\n");

console.log(report);
const outDir = join(import.meta.dirname, "..", "tests", "out");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "sim-report.md"), report);
