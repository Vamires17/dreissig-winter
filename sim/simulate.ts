import type { GameData } from "../src/core/data-loader";
import { createGame } from "../src/core/game";
import { securedRegionCount } from "../src/core/helpers";
import { playTurn, type BotId } from "./bots";

export interface SimStats {
  bot: BotId;
  games: number;
  survivalRate: number;
  avgPopulation: number;
  avgSecured: number;
  avgScore: number;
  avgDeathTurn: number | null;
  defeatReasons: Record<string, number>;
}

export function simulate(data: GameData, bot: BotId, games: number, seedOffset = 1): SimStats {
  let survived = 0;
  let pop = 0;
  let secured = 0;
  let score = 0;
  let deathTurns = 0;
  let deaths = 0;
  const reasons: Record<string, number> = {};
  for (let i = 0; i < games; i++) {
    const s = createGame(data, seedOffset + i);
    let guard = 0;
    while (s.phase !== "over" && guard++ < 200) playTurn(data, s, bot);
    if (!s.outcome) throw new Error(`Partie ${seedOffset + i} endet nicht`);
    if (s.outcome.victory) {
      survived++;
      pop += s.population;
      secured += securedRegionCount(s);
      score += s.outcome.score;
    } else {
      deaths++;
      deathTurns += s.turn;
      reasons[s.outcome.reason] = (reasons[s.outcome.reason] ?? 0) + 1;
    }
  }
  return {
    bot,
    games,
    survivalRate: survived / games,
    avgPopulation: survived ? pop / survived : 0,
    avgSecured: survived ? secured / survived : 0,
    avgScore: survived ? score / survived : 0,
    avgDeathTurn: deaths ? deathTurns / deaths : null,
    defeatReasons: reasons,
  };
}

export function formatReport(stats: SimStats[]): string {
  const pct = (x: number) => `${Math.round(x * 100)} %`;
  const lines = [
    "| Bot | Partien | Überlebensrate | Ø Bevölkerung (Überlebende) | Ø gesicherte Regionen | Ø Punkte | Ø Runde des Scheiterns | Gründe |",
    "|---|---|---|---|---|---|---|---|",
    ...stats.map(
      (s) =>
        `| ${s.bot} | ${s.games} | ${pct(s.survivalRate)} | ${s.avgPopulation.toFixed(1)} | ${s.avgSecured.toFixed(1)} | ${s.avgScore.toFixed(0)} | ${
          s.avgDeathTurn === null ? "–" : s.avgDeathTurn.toFixed(1)
        } | ${Object.entries(s.defeatReasons).map(([k, v]) => `${k} ${v}`).join("; ") || "–"} |`,
    ),
  ];
  return lines.join("\n");
}

/** Zielkorridor aus der Spec: ausgewogen 60–85 %, passiv und gierig deutlich seltener. */
export function checkCorridor(stats: SimStats[]): string[] {
  const by = Object.fromEntries(stats.map((s) => [s.bot, s.survivalRate]));
  const problems: string[] = [];
  const b = by["balanced"] ?? 0;
  if (b < 0.6 || b > 0.85) problems.push(`ausgewogen überlebt ${Math.round(b * 100)} % (Ziel 60–85 %)`);
  for (const other of ["passive", "greedy"]) {
    if ((by[other] ?? 0) > b - 0.15) problems.push(`${other} (${Math.round((by[other] ?? 0) * 100)} %) ist nicht deutlich schlechter als ausgewogen`);
  }
  return problems;
}
