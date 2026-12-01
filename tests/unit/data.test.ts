import { describe, expect, it } from "vitest";
import { DataError, loadGameData } from "../../src/core/data-loader";
import { findAnachronisms } from "../../tools/check-anachronisms";
import { readRawData } from "../../tools/node-data";
import { data } from "./helpers";

describe("Daten (Spec 5, Schritt 1)", () => {
  it("lädt alle Dateien und prüft sie gegen die Schemas", () => {
    const d = data();
    expect(d.scenario.startYear).toBe(1635);
    expect(d.scenario.startMonth).toBe(3);
    expect(Object.keys(d.buildings)).toHaveLength(7); // 6 baubare + Lagerplatz
    expect(Object.values(d.buildings).filter((b) => b.buildable)).toHaveLength(6);
    expect(Object.values(d.regionTypes).filter((t) => t.id !== "home")).toHaveLength(7);
    expect(Object.keys(d.archetypes)).toHaveLength(8);
    expect(Object.keys(d.traits)).toHaveLength(10);
    expect(Object.keys(d.events)).toHaveLength(8);
    expect(d.rules.squad.experience.levels).toHaveLength(3);
    expect(d.rules.squad.moveRange.highway).toBe(2);
  });

  it("meldet fehlende Pflichtfelder mit Dateipfad", () => {
    const raw = readRawData();
    const broken = { ...raw, "rules/game_rules.json": { ...(raw["rules/game_rules.json"] as object), totalTurns: undefined } };
    expect(() => loadGameData(broken)).toThrow(/data\/rules\/game_rules\.json/);
  });

  it("meldet fehlende Dateien", () => {
    const raw = readRawData();
    delete raw["rules/squad_rules.json"];
    expect(() => loadGameData(raw)).toThrow(DataError);
  });

  it("prüft Querverweise (unbekanntes Gebäude in Ereignis)", () => {
    const raw = readRawData();
    const ev = structuredClone(raw["events/07_church_treasure.json"]) as { options: { requires?: { building?: string } }[] };
    (ev.options[1] as { requires: { building: string } }).requires.building = "gibt_es_nicht";
    expect(() => loadGameData({ ...raw, "events/07_church_treasure.json": ev })).toThrow(/unbekanntes Gebäude/);
  });

  it("enthält keine Anachronismen (Spec 6, Inhalt)", () => {
    expect(findAnachronisms(readRawData())).toEqual([]);
  });

  it("findet Anachronismen, wenn sie vorkommen", () => {
    const raw = readRawData();
    const ev = structuredClone(raw["events/01_refugees_at_gate.json"]) as { text: string };
    ev.text = "Sie bringen Kartoffeln mit.";
    expect(findAnachronisms({ ...raw, "events/01_refugees_at_gate.json": ev }).map((h) => h.term)).toContain("Kartoffeln");
  });
});
