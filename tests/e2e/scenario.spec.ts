import { expect, test, type Page } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Szenario-Runner (Spec 6, Verifikation): spielt die Schrittlisten aus tests/scenarios/*.json
 * im Browser ab, prüft Bedingungen und speichert Screenshots nach tests/out/.
 * Normale Schritte laufen über die UI (data-testid), Debug-Schritte über window.__dw (nur mit ?dev=1).
 */
type Step = Record<string, unknown> & { do: string };
interface Scenario {
  description: string;
  seed: number;
  steps: Step[];
}

const DIR = join(import.meta.dirname, "..", "scenarios");
const scenarios = readdirSync(DIR)
  .filter((f) => f.endsWith(".json"))
  .map((f) => ({ name: f.replace(".json", ""), ...(JSON.parse(readFileSync(join(DIR, f), "utf8")) as Scenario) }));

async function dw<T>(page: Page, fn: string, ...args: unknown[]): Promise<T> {
  return page.evaluate(
    ([f, a]) => {
      const w = (globalThis as unknown) as { __dw: { getUi: () => unknown; actions: Record<string, (...x: unknown[]) => unknown> } };
      if (f === "getUi") return JSON.parse(JSON.stringify(w.__dw.getUi())) as unknown;
      return w.__dw.actions[f as string]?.(...(a as unknown[])) as unknown;
    },
    [fn, args] as const,
  ) as Promise<T>;
}

interface UiSnapshot {
  game: {
    turn: number;
    phase: string;
    squads: { id: string; location: string | null }[];
    regions: { id: string; state: string }[];
    lastReport: { entries: { text: string }[] } | null;
  };
}

async function handleDialogs(page: Page, keepReport: boolean): Promise<void> {
  for (let i = 0; i < 6; i++) {
    if (await page.getByTestId("report").isVisible()) {
      if (keepReport) return;
      await page.getByTestId("close-report").click();
      continue;
    }
    if (await page.getByTestId("event-dialog").isVisible()) {
      if (await page.getByTestId("close-event").isVisible()) {
        await page.getByTestId("close-event").click();
      } else {
        await page.locator("[data-testid^=event-option-]:enabled").first().click();
      }
      continue;
    }
    return;
  }
}

for (const sc of scenarios) {
  test(`Szenario ${sc.name}: ${sc.description}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(`./?seed=${sc.seed}&dev=1`);

    for (const step of sc.steps) {
      switch (step.do) {
        case "new_game":
          await page.getByTestId("new-game").click();
          await expect(page.getByTestId("topbar")).toBeVisible();
          break;
        case "screenshot":
          await page.screenshot({ path: `tests/out/${String(step.name)}.png` });
          break;
        case "tab":
          await page.getByTestId(`tab-${String(step.tab)}`).click();
          break;
        case "build":
          await page.getByTestId("tab-settlement").click();
          await page.getByTestId(`build-${String(step.building)}`).click();
          await expect(page.getByTestId("construction")).toBeVisible();
          break;
        case "deploy": {
          await page.getByTestId("tab-squads").click();
          const card = page.getByTestId(`squad-${String(step.squad)}`);
          const sizeEl = page.getByTestId(`deploy-size-${String(step.squad)}`);
          for (let i = 0; i < 10 && Number(await sizeEl.textContent()) < Number(step.size); i++) {
            const before = Number(await sizeEl.textContent());
            await card.getByRole("button", { name: "Mehr Leute" }).click();
            await expect(sizeEl).toHaveText(String(before + 1));
          }
          await expect(sizeEl).toHaveText(String(step.size));
          await page.getByTestId(`deploy-${String(step.squad)}`).click();
          await expect(page.getByTestId(`order-${String(step.squad)}`)).toBeVisible();
          break;
        }
        case "move_to_neighbor": {
          const select = page.getByTestId(`move-${String(step.squad)}`);
          const value = await select.locator("option").nth(1).getAttribute("value");
          await select.selectOption(value ?? "");
          await expect(page.getByTestId(`order-${String(step.squad)}`)).toContainText("ziehen");
          break;
        }
        case "order":
          await page.getByTestId("tab-squads").click();
          await page.getByTestId(`order-${String(step.squad)}-${String(step.order)}`).click();
          break;
        case "set_firewood_share":
          await page.getByTestId("tab-settlement").click();
          await page.getByTestId("firewood-share").fill(String(step.value));
          break;
        case "end_turn":
          await handleDialogs(page, false);
          await page.getByTestId("end-turn").click();
          await expect(page.getByTestId("report").or(page.getByTestId("game-over"))).toBeVisible();
          await handleDialogs(page, step.keepReport === true);
          break;
        case "close_report":
          await page.getByTestId("close-report").click();
          break;
        case "choose":
          await page.getByTestId(`event-option-${String(step.option)}`).click();
          await expect(page.getByTestId("event-result")).toBeVisible();
          break;
        case "close_event":
          await page.getByTestId("close-event").click();
          await expect(page.getByTestId("event-dialog")).toBeHidden();
          break;
        case "debug": {
          const a = String(step.action);
          if (a === "set_turn") await dw(page, "debugSetTurn", step.value);
          else if (a === "set_resource") await dw(page, "debugSetResource", step.key, step.value);
          else if (a === "event") await dw(page, "debugEvent", step.value);
          else if (a === "add_building") await dw(page, "debugAddBuilding", step.value);
          else if (a === "make_literate") await dw(page, "debugMakeLiterate");
          else throw new Error(`Unbekannte Debug-Aktion ${a}`);
          break;
        }
        case "expect": {
          const what = String(step.what);
          const ui = await dw<UiSnapshot>(page, "getUi");
          if (what === "turn") expect(ui.game.turn).toBe(step.value);
          else if (what === "squad_region_state") {
            const sq = ui.game.squads.find((q) => q.id === step.squad);
            const region = ui.game.regions.find((r) => r.id === sq?.location);
            expect(step.value as string[]).toContain(region?.state);
          } else if (what === "report_contains") {
            await expect(page.getByTestId("report")).toContainText(String(step.value));
          } else if (what === "text_visible") {
            await expect(page.getByText(String(step.value), { exact: false }).first()).toBeVisible();
          } else if (what === "option_disabled_unless_literate") {
            const btn = page.getByTestId(`event-option-${String(step.value)}`);
            const literate = await page.evaluate(() => {
              const w = (globalThis as unknown) as { __dw: { getUi: () => { game: { leaders: { alive: boolean; traitIds: string[] }[] } } } };
              return w.__dw.getUi().game.leaders.some((l) => l.alive && l.traitIds.includes("literate"));
            });
            if (literate) await expect(btn).toBeEnabled();
            else await expect(btn).toBeDisabled();
          } else throw new Error(`Unbekannte Erwartung ${what}`);
          break;
        }
        default:
          throw new Error(`Unbekannter Schritt ${step.do}`);
      }
    }
    expect(errors).toEqual([]);
  });
}
