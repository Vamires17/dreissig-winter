import { useSyncExternalStore } from "react";
import type { GameData } from "../core/data-loader";
import {
  cancelConstruction,
  chooseEventOption,
  createGame,
  debugSetTurn,
  debugTriggerEvent,
  deploySquad,
  endTurn,
  orderSquad,
  setFirewoodShare,
  setJob,
  startConstruction,
  upgradeEquipment,
} from "../core/game";
import type { JobId } from "../core/schemas";
import type { GameState, ReportEntry, SquadOrder, TurnReport } from "../core/types";
import { browserGameData } from "./data-browser";
import { eventBus } from "./event-bus";

/**
 * Verbindung zwischen Logik und UI. Die UI liest den Zustand über useGame()
 * und ändert ihn nur über die Aktionen dieses Moduls.
 */
export interface UiState {
  data: GameData;
  game: GameState | null;
  version: number;
  /** Bericht der letzten Runde, bis der Spieler ihn schließt */
  openReport: TurnReport | null;
  /** Folgen des gerade entschiedenen Ereignisses */
  eventEntries: ReportEntry[];
  selectedRegionId: string | null;
  selectedSquadId: string | null;
  lastError: string | null;
}

const listeners = new Set<() => void>();
let ui: UiState = {
  data: browserGameData(),
  game: null,
  version: 0,
  openReport: null,
  eventEntries: [],
  selectedRegionId: null,
  selectedSquadId: null,
  lastError: null,
};

function commit(patch: Partial<UiState> = {}): void {
  ui = { ...ui, ...patch, version: ui.version + 1 };
  for (const l of listeners) l();
}

function run(f: (data: GameData, s: GameState) => string | null): string | null {
  if (!ui.game) return "Keine Partie";
  const err = f(ui.data, ui.game);
  commit({ lastError: err });
  return err;
}

export const actions = {
  newGame(seed: number) {
    const game = createGame(ui.data, seed);
    commit({ game, openReport: null, eventEntries: [], selectedRegionId: game.homeRegionId, selectedSquadId: null, lastError: null });
    eventBus.emit("game:started", { seed });
  },
  setJob: (job: Exclude<JobId, "idle">, count: number) => run((d, s) => setJob(d, s, job, count)),
  setFirewoodShare: (share: number) => run((_d, s) => setFirewoodShare(s, share)),
  build: (id: string) => run((d, s) => startConstruction(d, s, id)),
  cancelBuild: () => run((d, s) => cancelConstruction(d, s)),
  deploy: (squadId: string, leaderId: string, size: number) =>
    run((d, s) => {
      const err = deploySquad(d, s, squadId, leaderId, size);
      if (!err) ui.selectedSquadId = squadId;
      return err;
    }),
  order: (squadId: string, order: SquadOrder | null) => run((d, s) => orderSquad(d, s, squadId, order)),
  upgrade: (squadId: string) => run((d, s) => upgradeEquipment(d, s, squadId)),
  chooseOption(optionId: string) {
    if (!ui.game) return;
    const r = chooseEventOption(ui.data, ui.game, optionId);
    commit({ eventEntries: r.entries, lastError: r.error });
  },
  closeEventResult() {
    if (ui.game?.currentEvent?.resultText) ui.game.currentEvent = null;
    commit({ eventEntries: [] });
  },
  endTurn() {
    if (!ui.game) return;
    const r = endTurn(ui.data, ui.game);
    if (typeof r === "string") commit({ lastError: r });
    else commit({ openReport: r, lastError: null });
  },
  closeReport: () => commit({ openReport: null }),
  selectRegion: (id: string | null) => commit({ selectedRegionId: id }),
  selectSquad: (id: string | null) => commit({ selectedSquadId: id }),
  clearError: () => commit({ lastError: null }),
  // Debug (nur mit ?dev=1 in der UI sichtbar)
  debugAdd(key: "food" | "material" | "firewood" | "morale", amount: number) {
    if (!ui.game) return;
    ui.game.resources[key] = Math.max(0, ui.game.resources[key] + amount);
    commit();
  },
  debugSetTurn(turn: number) {
    if (!ui.game) return;
    debugSetTurn(ui.game, turn);
    commit();
  },
  debugEvent(eventId: string) {
    return run((d, s) => debugTriggerEvent(d, s, eventId));
  },
  debugSetResource(key: "food" | "material" | "firewood" | "morale", value: number) {
    if (!ui.game) return;
    ui.game.resources[key] = value;
    commit();
  },
  debugAddBuilding(id: string) {
    if (!ui.game) return;
    ui.game.buildings[id] = (ui.game.buildings[id] ?? 0) + 1;
    commit();
  },
  debugMakeLiterate() {
    const leader = ui.game?.leaders.find((l) => l.alive);
    if (leader && !leader.traitIds.includes("literate")) leader.traitIds = [...leader.traitIds, "literate"];
    commit();
  },
  debugRevealMap() {
    if (!ui.game) return;
    for (const r of ui.game.regions) if (r.state === "unknown") r.state = "visible";
    commit();
  },
};

export function getUi(): UiState {
  return ui;
}

export function useGame(): UiState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => ui,
  );
}
