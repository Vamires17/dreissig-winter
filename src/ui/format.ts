import type { GameData } from "../core/data-loader";
import { regionById } from "../core/helpers";
import type { GameState, SquadOrder } from "../core/types";

export function fmt(n: number, signed = false): string {
  const r = Math.round(n * 10) / 10;
  const s = Number.isInteger(r) ? String(r) : r.toFixed(1).replace(".", ",");
  return signed && r > 0 ? `+${s}` : s;
}

export function describeOrder(data: GameData, s: GameState, o: SquadOrder | null): string {
  if (!o || o.type === "hold") return "abwarten";
  const tactic = "tactic" in o ? ` (${data.rules.combat.tactics[o.tactic].displayName})` : "";
  switch (o.type) {
    case "move":
      return `nach ${regionById(s, o.targetId)?.name} ziehen`;
    case "explore":
      return `erkunden${tactic}`;
    case "secure":
      return `sichern${tactic}`;
    case "gather":
      return "sammeln";
    case "return":
      return "heimkehren";
  }
}
