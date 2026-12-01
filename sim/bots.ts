import { prognosis } from "../src/core/combat/auto-resolver";
import { seasonOf } from "../src/core/calendar";
import type { GameData } from "../src/core/data-loader";
import { foodConsumption } from "../src/core/economy/economy";
import { optionAvailable } from "../src/core/events/events";
import {
  chooseEventOption,
  deploySquad,
  endTurn,
  orderSquad,
  setFirewoodShare,
  setJob,
  startConstruction,
  upgradeEquipment,
  canBuild,
} from "../src/core/game";
import {
  availableWorkers,
  leaderById,
  livingLeaders,
  regionById,
  workerSlots,
  leaderIsDeployed,
} from "../src/core/helpers";
import { gatheredThisSeason, moveTargets } from "../src/core/squads/squads";
import type { GameState, Squad } from "../src/core/types";

/**
 * Bot-Strategien für die Headless-Simulation (Spec 6):
 * passiv: nur Siedlung · gierig: maximale Expansion · ausgewogen: Mischung.
 * Bots dürfen nur die öffentlichen Befehle aus src/core/game.ts verwenden.
 */
export type BotId = "passive" | "greedy" | "balanced";

interface BotProfile {
  buildOrder: string[];
  squadsOut: number;
  squadSize: number;
  tacticSecure: "attack" | "caution" | "ambush";
  minPrognosis: string[];
  eventPrefs: Record<string, string[]>;
  winterRecall: boolean;
}

const PROFILES: Record<BotId, BotProfile> = {
  passive: {
    buildOrder: ["fields", "granary", "woodcutter", "huts", "prayer_room", "abatis", "huts"],
    squadsOut: 0,
    squadSize: 0,
    tacticSecure: "caution",
    minPrognosis: [],
    eventPrefs: {
      refugees_at_gate: ["reject"],
      foraging_party: ["negotiate", "hand_over"],
      plague_rumor: ["isolate"],
      mercenary_offer: ["reject"],
      church_treasure: ["trade"],
      camp_quarrel: ["rations", "crack_down"],
    },
    winterRecall: true,
  },
  greedy: {
    buildOrder: ["fields", "woodcutter", "huts"],
    squadsOut: 2,
    squadSize: 8,
    tacticSecure: "attack",
    minPrognosis: ["Gute Chancen", "Ausgeglichen", "Riskant", "Aussichtslos"],
    eventPrefs: {
      refugees_at_gate: ["accept"],
      foraging_party: ["resist"],
      plague_rumor: ["help"],
      mercenary_offer: ["contract", "accept"],
      church_treasure: ["trade"],
      camp_quarrel: ["crack_down"],
    },
    winterRecall: false,
  },
  balanced: {
    buildOrder: ["fields", "granary", "woodcutter", "huts", "prayer_room", "abatis", "huts"],
    squadsOut: 1,
    squadSize: 6,
    tacticSecure: "caution",
    minPrognosis: ["Gute Chancen", "Ausgeglichen"],
    eventPrefs: {
      refugees_at_gate: ["accept"],
      foraging_party: ["negotiate", "hide", "hand_over"],
      plague_rumor: ["isolate"],
      mercenary_offer: ["contract", "accept"],
      church_treasure: ["enshrine", "trade"],
      camp_quarrel: ["rations", "crack_down"],
    },
    winterRecall: true,
  },
};

export function playTurn(data: GameData, s: GameState, bot: BotId): void {
  const p = PROFILES[bot];
  if (s.phase === "event" && s.currentEvent) {
    const event = data.events[s.currentEvent.eventId];
    if (!event) throw new Error("Ereignis fehlt");
    const prefs = p.eventPrefs[event.id] ?? [];
    const available = event.options.filter((o) => optionAvailable(data, s, o));
    const choice = prefs.map((id) => available.find((o) => o.id === id)).find(Boolean) ?? available[0];
    if (!choice) throw new Error("Keine Option verfügbar");
    const r = chooseEventOption(data, s, choice.id);
    if (r.error) throw new Error(r.error);
  }
  if (s.phase !== "planning") return;

  const season = seasonOf(data, s.turn);
  const winterSoon = season === "autumn" || season === "winter";

  // Bauen
  if (!s.construction) {
    for (const b of p.buildOrder) {
      if (!canBuild(data, s, b)) {
        startConstruction(data, s, b);
        break;
      }
    }
  }
  // Ausrüstung im Lager verbessern
  for (const q of s.squads) {
    if (!q.leaderId && q.equipment < 1 && bot !== "passive" && s.resources.material > 25) upgradeEquipment(data, s, q.id);
  }

  // Trupps
  const out = s.squads.filter((q) => q.leaderId).length;
  if (out < p.squadsOut && !(p.winterRecall && season === "winter")) {
    for (const q of s.squads) {
      if (q.leaderId || q.upgrading) continue;
      if (s.squads.filter((x) => x.leaderId).length >= p.squadsOut) break;
      const leader = livingLeaders(s).find((l) => !leaderIsDeployed(s, l.id) && l.health === "healthy");
      const size = Math.min(p.squadSize, availableWorkers(s) - 6);
      if (leader && size >= data.rules.squad.minSize) deploySquad(data, s, q.id, leader.id, size);
    }
  }
  for (const q of s.squads) if (q.leaderId) orderFor(data, s, q, p, season === "winter");

  // Arbeit
  const slots = workerSlots(data, s);
  const avail = availableWorkers(s);
  setJob(data, s, "build", 0);
  setJob(data, s, "wood", 0);
  const consumption = foodConsumption(data, s).total;
  const fieldTarget = Math.min(slots.field, avail);
  setJob(data, s, "field", fieldTarget);
  setJob(data, s, "wood", Math.min(slots.wood, avail - s.jobs.field));
  setJob(data, s, "build", s.construction ? avail - s.jobs.field - s.jobs.wood : 0);
  setFirewoodShare(s, winterSoon ? 0.7 : season === "summer" ? 0.5 : 0.3);
  if (season === "winter" && s.resources.firewood > s.population * 0.25 * 4) setFirewoodShare(s, 0.2);
  void consumption;

  const r = endTurn(data, s);
  if (typeof r === "string") throw new Error(r);
}

function orderFor(data: GameData, s: GameState, q: Squad, p: BotProfile, winter: boolean): void {
  const leader = leaderById(s, q.leaderId);
  const here = regionById(s, q.location);
  if (!leader || !here) return;
  if ((p.winterRecall && winter) || leader.health === "threshold" || q.size < data.rules.squad.minSize) {
    orderSquad(data, s, q.id, { type: "return" });
    return;
  }
  const isHome = here.id === s.homeRegionId;
  if (!isHome && here.state === "visible") {
    orderSquad(data, s, q.id, { type: "explore", tactic: "caution" });
    return;
  }
  if (!isHome && here.state === "explored") {
    const tactic = p.tacticSecure;
    const prog = prognosis(data, s, { squad: q, leader, region: here, tactic });
    if (p.minPrognosis.includes(prog)) {
      orderSquad(data, s, q.id, { type: "secure", tactic });
      return;
    }
    if (!gatheredThisSeason(data, s, here)) {
      orderSquad(data, s, q.id, { type: "gather" });
      return;
    }
  }
  if (!isHome && here.state === "secured" && !gatheredThisSeason(data, s, here)) {
    orderSquad(data, s, q.id, { type: "gather" });
    return;
  }
  // Weiterziehen: unerkundete oder ungesicherte Nachbarn bevorzugen
  const targets = moveTargets(data, s, q)
    .map((id) => regionById(s, id))
    .filter((r): r is NonNullable<typeof r> => !!r && r.id !== s.homeRegionId);
  const score = (r: (typeof targets)[number]) =>
    (r.state === "visible" ? 3 : r.state === "explored" ? 2 : 0) + (gatheredThisSeason(data, s, r) ? 0 : 1) - r.danger * 0.1;
  const best = targets.sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))[0];
  if (best) orderSquad(data, s, q.id, { type: "move", targetId: best.id });
  else orderSquad(data, s, q.id, { type: "return" });
}
