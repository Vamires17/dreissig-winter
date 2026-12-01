import { seasonOf } from "../calendar";
import type { GameData } from "../data-loader";
import { addEntry, anyLeaderUnlock, createLeader, hasBuilding, raidRisk } from "../helpers";
import type { Rng } from "../rng";
import type { EffectSet, GameEvent } from "../schemas";
import type { GameState, ReportEntry } from "../types";

export function eventEligible(data: GameData, s: GameState, e: GameEvent): boolean {
  if (e.triggeredOnly) return false;
  const c = e.conditions;
  if (c.minTurn !== undefined && s.turn < c.minTurn) return false;
  if (c.maxTurn !== undefined && s.turn > c.maxTurn) return false;
  if (c.seasons && !c.seasons.includes(seasonOf(data, s.turn))) return false;
  if (c.moraleBelow !== undefined && s.resources.morale >= c.moraleBelow) return false;
  const last = s.eventHistory[e.id];
  if (last !== undefined) {
    if (c.oncePerGame) return false;
    if (c.cooldownTurns !== undefined && s.turn - last < c.cooldownTurns) return false;
  }
  return true;
}

export function eventWeight(data: GameData, s: GameState, e: GameEvent): number {
  const season = data.rules.season.seasons[seasonOf(data, s.turn)];
  const seasonMod = season.eventWeightMods[e.id] ?? 1;
  return (e.weight + e.raidRiskWeight * raidRisk(data, s)) * seasonMod;
}

/** Ereignisphase: ausgelöste Ereignisse zuerst, sonst mit Wahrscheinlichkeit ein gewichtetes Ereignis. */
export function drawEvent(data: GameData, s: GameState, rng: Rng): string | null {
  const pending = s.pendingEventIds.shift();
  if (pending) return pending;
  if (!rng.chance(data.rules.game.eventChancePerTurn)) return null;
  const candidates = Object.values(data.events)
    .filter((e) => eventEligible(data, s, e))
    .map((e) => ({ e, w: eventWeight(data, s, e) }))
    .filter((x) => x.w > 0)
    .sort((a, b) => a.e.id.localeCompare(b.e.id));
  const total = candidates.reduce((sum, x) => sum + x.w, 0);
  if (total <= 0) return null;
  let roll = rng.next() * total;
  for (const x of candidates) {
    roll -= x.w;
    if (roll < 0) return x.e.id;
  }
  return candidates[candidates.length - 1]?.e.id ?? null;
}

export function optionAvailable(data: GameData, s: GameState, option: GameEvent["options"][number]): boolean {
  if (option.requires?.building && !hasBuilding(s, option.requires.building)) return false;
  if (option.requires?.leaderUnlock && !anyLeaderUnlock(data, s, option.requires.leaderUnlock)) return false;
  return true;
}

/** Wendet Folgen an. Gibt die Ergebnistexte zurück (für Dialog und Bericht). */
export function applyEffects(
  data: GameData,
  s: GameState,
  rng: Rng,
  fx: EffectSet,
  entries: ReportEntry[],
  cause: string,
): string[] {
  const texts: string[] = [];
  if (fx.text) texts.push(fx.text);

  const change = (key: "food" | "material" | "firewood" | "morale", amount: number) => {
    if (amount === 0) return;
    const before = s.resources[key];
    s.resources[key] = Math.max(0, before + amount);
    addEntry(entries, key, cause, s.resources[key] - before);
  };

  if (fx.food) change("food", fx.food);
  if (fx.material) change("material", fx.material);
  if (fx.firewood) change("firewood", fx.firewood);
  if (fx.morale) change("morale", fx.morale);
  if (fx.foodPercent) {
    let pct = fx.foodPercent;
    if (fx.mitigatedBy && hasBuilding(s, fx.mitigatedBy.building)) pct *= fx.mitigatedBy.factor;
    change("food", Math.round(s.resources.food * pct));
  }
  if (fx.population) {
    const before = s.population;
    s.population = Math.max(0, s.population + fx.population);
    addEntry(entries, "population", cause, s.population - before);
  }
  if (fx.addLeader) {
    const leader = createLeader(data, s, rng, fx.addLeader);
    s.leaders.push(leader);
    addEntry(entries, "leader", `${leader.name} (${data.archetypes[leader.archetypeId]?.displayName}) schließt sich an`);
    texts.push(`${leader.name} schließt sich euch an.`);
  }
  if (fx.setFlag) s.flags[fx.setFlag.id] = fx.setFlag.turns;
  if (fx.firewoodCheck) {
    if (s.resources.firewood >= fx.firewoodCheck.amount) {
      change("firewood", -fx.firewoodCheck.amount);
    } else {
      change("firewood", -s.resources.firewood);
      texts.push("Das Holz reicht nicht.");
      texts.push(...applyEffects(data, s, rng, fx.firewoodCheck.shortfall, entries, cause));
    }
  }
  if (fx.chance) {
    let p = fx.chance.p;
    if (fx.chance.bonus && hasBuilding(s, fx.chance.bonus.building)) p = Math.min(1, p + fx.chance.bonus.add);
    const branch = rng.chance(p) ? fx.chance.success : fx.chance.failure;
    texts.push(...applyEffects(data, s, rng, branch, entries, cause));
  }
  return texts;
}

/** Spieler wählt eine Option des aktuellen Ereignisses. */
export function resolveEventChoice(data: GameData, s: GameState, rng: Rng, optionId: string, entries: ReportEntry[]): string {
  if (!s.currentEvent) throw new Error("Kein Ereignis offen");
  const event = data.events[s.currentEvent.eventId];
  if (!event) throw new Error(`Unbekanntes Ereignis ${s.currentEvent.eventId}`);
  const option = event.options.find((o) => o.id === optionId);
  if (!option) throw new Error(`Unbekannte Option ${optionId}`);
  if (!optionAvailable(data, s, option)) throw new Error(`Option ${optionId} ist nicht verfügbar`);
  const texts = applyEffects(data, s, rng, option.effects, entries, `Ereignis: ${event.title}`);
  s.eventHistory[event.id] = s.turn;
  const resultText = [option.resultText, ...texts].filter(Boolean).join(" ");
  s.currentEvent = { eventId: event.id, resultText };
  return resultText;
}
