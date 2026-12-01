import type { GameData } from "./data-loader";
import { SEASONS, type SeasonId } from "./schemas";

const MONTHS = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
] as const;

/** Runde (0-basiert) → Monat, Jahr und Monatshälfte. Zwei Runden pro Monat. */
export function turnToDate(data: GameData, turn: number): { year: number; month: number; half: 1 | 2 } {
  const startIndex = data.scenario.startMonth - 1 + Math.floor(turn / 2);
  return {
    year: data.scenario.startYear + Math.floor(startIndex / 12),
    month: (startIndex % 12) + 1,
    half: turn % 2 === 0 ? 1 : 2,
  };
}

/** z. B. „1. Hälfte März 1635“ */
export function dateLabel(data: GameData, turn: number): string {
  const d = turnToDate(data, turn);
  return `${d.half}. Hälfte ${MONTHS[d.month - 1]} ${d.year}`;
}

export function seasonIndex(data: GameData, turn: number): number {
  return Math.floor(turn / data.rules.game.turnsPerSeason);
}

/** Jahreszeit der Runde. Das Szenario beginnt im Frühling. */
export function seasonOf(data: GameData, turn: number): SeasonId {
  return SEASONS[seasonIndex(data, turn) % SEASONS.length] as SeasonId;
}

export function nextSeason(season: SeasonId): SeasonId {
  return SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length] as SeasonId;
}

/** Runden bis zum nächsten Jahreszeitwechsel (1 = nächste Runde ist schon neu). */
export function turnsUntilNextSeason(data: GameData, turn: number): number {
  const per = data.rules.game.turnsPerSeason;
  return per - (turn % per);
}
