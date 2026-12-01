import { resolveCombat, tacticAllowed } from "../combat/auto-resolver";
import { seasonIndex, seasonOf } from "../calendar";
import type { GameData } from "../data-loader";
import {
  addEntry,
  availableWorkers,
  leaderById,
  leaderHasImmunity,
  leaderTraits,
  regionById,
  round1,
} from "../helpers";
import type { Rng } from "../rng";
import type { CombatResult, GameState, Region, ReportEntry, Squad, SquadOrder } from "../types";

/** Ziele, die ein Trupp mit „Bewegen“ erreichen kann (Nachbarn, auf der Heerstraße bis zu 2 Schritte). */
export function moveTargets(data: GameData, s: GameState, squad: Squad): string[] {
  const here = regionById(s, squad.location);
  if (!here) return [];
  const targets = new Set(here.neighbors);
  const range = data.rules.squad.moveRange;
  if (range.highway >= 2 && here.typeId === "highway") {
    for (const midId of here.neighbors) {
      const mid = regionById(s, midId);
      if (mid?.typeId !== "highway") continue;
      for (const farId of mid.neighbors) {
        const far = regionById(s, farId);
        if (far && far.id !== here.id && far.typeId === "highway") targets.add(far.id);
      }
    }
  }
  return [...targets].filter((id) => regionById(s, id)?.state !== "unknown").sort();
}

export function gatheredThisSeason(data: GameData, s: GameState, region: Region): boolean {
  return data.rules.squad.gatherOncePerSeason && region.gatheredInSeasonIndex === seasonIndex(data, s.turn);
}

/** Prüft einen Befehl. Gibt einen Fehlertext zurück oder null, wenn der Befehl erlaubt ist. */
export function validateOrder(data: GameData, s: GameState, squad: Squad, order: SquadOrder): string | null {
  if (!squad.leaderId) return "Der Trupp ist nicht ausgerückt.";
  const region = regionById(s, squad.location);
  if (!region) return "Unbekannter Standort.";
  switch (order.type) {
    case "move":
      return moveTargets(data, s, squad).includes(order.targetId) ? null : "Dieses Ziel ist nicht erreichbar.";
    case "explore":
      if (region.id === s.homeRegionId) return "Das Lager ist schon bekannt.";
      if (region.state === "explored" || region.state === "secured") return "Diese Region ist schon erkundet.";
      return null;
    case "secure":
      if (region.id === s.homeRegionId) return "Das Lager ist schon gesichert.";
      if (region.state === "secured") return "Diese Region ist schon gesichert.";
      if (!tacticAllowed(data, region, order.tactic)) return "Hinterhalt geht nur in erkundeten Regionen.";
      return null;
    case "gather":
      if (region.id === s.homeRegionId) return "Im Lager gibt es nichts zu sammeln.";
      if (region.state !== "explored" && region.state !== "secured") return "Erst erkunden, dann sammeln.";
      if (gatheredThisSeason(data, s, region)) return "Diese Region ist für diese Jahreszeit ausgeschöpft.";
      return null;
    case "return":
    case "hold":
      return null;
  }
}

export function validateDeploy(data: GameData, s: GameState, squad: Squad, leaderId: string, size: number): string | null {
  const r = data.rules.squad;
  if (squad.leaderId) return "Dieser Trupp ist schon ausgerückt.";
  if (squad.upgrading) return "Die Ausrüstung wird gerade verbessert.";
  const leader = leaderById(s, leaderId);
  if (!leader || !leader.alive) return "Unbekannter Anführer.";
  if (s.squads.some((q) => q.leaderId === leaderId)) return "Dieser Anführer führt schon einen Trupp.";
  if (leader.health === "threshold") return `${leader.name} ist schwer verwundet und muss sich erholen.`;
  if (!Number.isInteger(size) || size < r.minSize || size > r.maxSize) return `Truppgröße muss zwischen ${r.minSize} und ${r.maxSize} liegen.`;
  if (size > availableWorkers(s)) return "Nicht genug Leute im Lager.";
  return null;
}

function revealAround(s: GameState, region: Region): void {
  if (region.state === "unknown") region.state = "visible";
  for (const n of region.neighbors) {
    const r = regionById(s, n);
    if (r && r.state === "unknown") r.state = "visible";
  }
}

function plagueCheck(data: GameData, s: GameState, rng: Rng, squad: Squad, region: Region, entries: ReportEntry[]): void {
  const type = data.regionTypes[region.typeId];
  if (!type?.plagueOnEnter) return;
  const leader = leaderById(s, squad.leaderId);
  if (leaderHasImmunity(data, leader, "plague")) {
    addEntry(entries, "squad", `${leader?.name} kennt die Pest und hält den Trupp von den Kranken fern.`);
    return;
  }
  const p = data.rules.squad.plagueLossOnExplore;
  if (rng.chance(p.chance)) {
    const loss = Math.min(squad.size, rng.int(p.min, p.max));
    squad.size -= loss;
    s.population = Math.max(0, s.population - loss);
    addEntry(entries, "population", `Pest in ${region.name}: Trupp ${leader?.name ?? ""}`, -loss);
  }
}

function disband(data: GameData, s: GameState, squad: Squad, entries: ReportEntry[], reason: string): void {
  const leader = leaderById(s, squad.leaderId);
  if (leader?.alive && leader.health !== "healthy") {
    for (const t of leaderTraits(data, leader)) {
      if (t.woundedReturnMorale) {
        s.resources.morale += t.woundedReturnMorale;
        addEntry(entries, "morale", `${leader.name} kehrt verwundet heim (${t.displayName})`, t.woundedReturnMorale);
      }
    }
  }
  addEntry(entries, "squad", reason);
  squad.leaderId = null;
  squad.size = 0;
  squad.location = null;
  squad.lastLocation = null;
  squad.order = null;
}

/** Auflösungsschritt a): alle Trupp-Befehle in fester Reihenfolge (nach Trupp-id). */
export function resolveSquads(data: GameData, s: GameState, rng: Rng, entries: ReportEntry[]): CombatResult[] {
  const combats: CombatResult[] = [];
  const season = data.rules.season.seasons[seasonOf(data, s.turn)];
  for (const squad of [...s.squads].sort((a, b) => a.id.localeCompare(b.id))) {
    if (!squad.leaderId) continue;
    const leader = leaderById(s, squad.leaderId);
    const order = squad.order ?? { type: "hold" };
    squad.order = null;
    if (!leader || !leader.alive) {
      disband(data, s, squad, entries, "Ein Trupp ohne Anführer kehrt ins Lager zurück.");
      continue;
    }
    const region = regionById(s, squad.location);
    if (!region) continue;
    const name = leader.name.split(" ")[0];

    switch (order.type) {
      case "move": {
        const target = regionById(s, order.targetId);
        if (!target) break;
        squad.lastLocation = region.id;
        squad.location = target.id;
        revealAround(s, target);
        addEntry(entries, "squad", `Trupp ${name} zieht nach ${target.name}.`);
        break;
      }
      case "explore": {
        region.state = region.state === "secured" ? "secured" : "explored";
        revealAround(s, region);
        addEntry(entries, "squad", `Trupp ${name} erkundet ${region.name}.`);
        if (!region.findsRolled) {
          region.findsRolled = true;
          const bonus = leaderTraits(data, leader).reduce((sum, t) => sum + t.exploreFindBonus, 0);
          for (const find of data.regionTypes[region.typeId]?.finds ?? []) {
            if (!rng.chance(Math.min(1, find.chance + bonus))) continue;
            addEntry(entries, "find", `${region.name}: ${find.text}`);
            for (const [k, v] of Object.entries(find.effects)) {
              if (!v) continue;
              if (k === "population") s.population += v;
              else s.resources[k as "food" | "material" | "firewood" | "morale"] += v;
              addEntry(entries, k, `Fund in ${region.name}`, v);
            }
            if (find.triggersEvent) s.pendingEventIds.push(find.triggersEvent);
          }
        }
        plagueCheck(data, s, rng, squad, region, entries);
        const encounter = region.danger * data.rules.combat.encounterChancePerDanger * season.dangerMod;
        if (squad.size > 0 && rng.chance(Math.min(0.9, encounter))) {
          addEntry(entries, "squad", `Trupp ${name} stößt in ${region.name} auf ${data.regionTypes[region.typeId]?.enemy}.`);
          const result = resolveCombat(data, s, rng, { squad, leader, region, tactic: order.tactic });
          combats.push(result);
          afterCombat(data, s, squad, region, result, entries, false);
        }
        break;
      }
      case "secure": {
        const result = resolveCombat(data, s, rng, { squad, leader, region, tactic: order.tactic });
        combats.push(result);
        afterCombat(data, s, squad, region, result, entries, true);
        break;
      }
      case "gather": {
        const type = data.regionTypes[region.typeId];
        region.gatheredInSeasonIndex = seasonIndex(data, s.turn);
        for (const [k, v] of Object.entries(type?.gatherYield ?? {})) {
          if (!v) continue;
          const amount = round1(v * season.gatherMod);
          s.resources[k as "food" | "material"] += amount;
          addEntry(entries, k, `Gesammelt in ${region.name} (Trupp ${name})`, amount);
        }
        plagueCheck(data, s, rng, squad, region, entries);
        break;
      }
      case "return":
        disband(data, s, squad, entries, `Trupp ${name} kehrt ins Lager zurück.`);
        break;
      case "hold":
        break;
    }
    if (squad.leaderId && (squad.size <= 0 || !leaderById(s, squad.leaderId)?.alive)) {
      disband(data, s, squad, entries, squad.size <= 0 ? `Vom Trupp ${name} ist niemand mehr übrig.` : `Die Überlebenden des Trupps ${name} kehren ohne Anführer heim.`);
    }
  }
  return combats;
}

function afterCombat(
  data: GameData,
  s: GameState,
  squad: Squad,
  region: Region,
  result: CombatResult,
  entries: ReportEntry[],
  securing: boolean,
): void {
  const label: Record<CombatResult["outcome"], string> = {
    clear: "Klarer Sieg",
    narrow: "Knapper Sieg",
    retreat: "Rückzug",
    defeat: "Niederlage",
  };
  addEntry(entries, "combat", `${label[result.outcome]} in ${region.name}`);
  if (result.losses > 0) addEntry(entries, "population", `Gefallen in ${region.name}`, -result.losses);
  const moraleDelta = data.rules.combat.morale[result.outcome] + (result.leaderWound === "dead" ? data.rules.combat.morale.leaderDeath : 0);
  if (moraleDelta) addEntry(entries, "morale", `Kampf in ${region.name}`, moraleDelta);
  if (result.leaderWound === "dead") addEntry(entries, "leader", `${result.leaderName} ist gefallen.`);
  if (securing && (result.outcome === "clear" || result.outcome === "narrow")) {
    region.state = "secured";
    revealAround(s, region);
    addEntry(entries, "region", `${region.name} ist gesichert.`);
  }
  if ((result.outcome === "retreat" || result.outcome === "defeat") && squad.lastLocation) {
    squad.location = squad.lastLocation;
    squad.lastLocation = null;
  }
}
