import type { GameData } from "../../src/core/data-loader";
import { createGame } from "../../src/core/game";
import type { GameState, Region, Squad } from "../../src/core/types";
import { loadNodeData } from "../../tools/node-data";

let cached: GameData | null = null;
export function data(): GameData {
  cached ??= loadNodeData();
  return cached;
}

export function game(seed = 42): GameState {
  return createGame(data(), seed);
}

/** Ausgerückter Trupp in einer bestimmten Region (für gezielte Tests). */
export function deployedSquadAt(s: GameState, region: Region, size = 6): Squad {
  const squad = s.squads[0] as Squad;
  const leader = s.leaders[0];
  if (!leader) throw new Error("kein Anführer");
  squad.leaderId = leader.id;
  squad.size = size;
  squad.location = region.id;
  squad.lastLocation = s.homeRegionId;
  return squad;
}

export function regionOfType(s: GameState, typeId: string): Region | undefined {
  return s.regions.find((r) => r.typeId === typeId);
}

export function firstNonHome(s: GameState): Region {
  const r = s.regions.find((x) => x.id !== s.homeRegionId);
  if (!r) throw new Error("keine Region");
  return r;
}
