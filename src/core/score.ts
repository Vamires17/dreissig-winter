import { dateLabel } from "./calendar";
import type { GameData } from "./data-loader";
import { livingLeaders, securedRegionCount } from "./helpers";
import type { GameState, Outcome } from "./types";

export function computeScore(data: GameData, s: GameState): number {
  const sc = data.rules.game.score;
  return Math.round(
    s.population * sc.perPopulation +
      securedRegionCount(s) * sc.perSecuredRegion +
      livingLeaders(s).length * sc.perLivingLeader +
      s.resources.morale * sc.perMoralePoint,
  );
}

export function computeOutcome(data: GameData, s: GameState, victory: boolean, reason: string): Outcome {
  const score = victory ? computeScore(data, s) : 0;
  const ranks = [...data.rules.game.ranks].sort((a, b) => b.minScore - a.minScore);
  const rank = victory ? (ranks.find((r) => score >= r.minScore) ?? ranks[ranks.length - 1]) : undefined;
  const fallen = s.leaders.filter((l) => !l.alive).map((l) => l.name.split(" ")[0]);
  const lastTurn = Math.max(0, s.turn - 1);
  const chronicle = victory
    ? `Als der Schnee schmolz, zählte die Gemeinde noch ${s.population} Seelen. ${securedRegionCount(s)} Landstriche standen unter ihrem Schutz.` +
      (fallen.length ? ` Man gedachte ${fallen.join(", ")}, die das Frühjahr nicht mehr sahen.` : " Kein Anführer war gefallen.")
    : `In der ${dateLabel(data, lastTurn)} endete die Geschichte dieser Gemeinde. ${reason}`;
  return { victory, reason, score, rankName: rank?.name ?? "Untergegangen", chronicle };
}
