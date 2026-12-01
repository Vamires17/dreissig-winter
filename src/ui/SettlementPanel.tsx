import { actions, type UiState } from "../app/store";
import { productionPreview } from "../core/economy/economy";
import { canBuild } from "../core/game";
import { availableWorkers, buildingCount, idleWorkers, workerSlots } from "../core/helpers";
import { fmt } from "./format";
import { Tip } from "./Tip";

export function SettlementPanel({ ui }: { ui: UiState }) {
  const { data, game: s } = ui;
  if (!s) return null;
  const slots = workerSlots(data, s);
  const p = productionPreview(data, s);
  const e = data.rules.economy;
  const locked = s.phase !== "planning";
  const rows = [
    { job: "field" as const, label: "Feld", slots: slots.field, tip: `Je Feldarbeiter ${e.output.foodPerFieldWorker} Nahrung pro Runde, mal Jahreszeit und Moral. Im Winter kein Ertrag.`, out: `${fmt(p.food, true)} Nahrung` },
    { job: "wood" as const, label: "Holz", slots: slots.wood, tip: `Je Holzarbeiter ${e.output.woodPerWoodWorker} Holz pro Runde, aufgeteilt in Material und Brennholz.`, out: `${fmt(p.material, true)} Mat. · ${fmt(p.firewood, true)} Brennh.` },
    { job: "build" as const, label: "Bau", slots: Infinity, tip: "Bauarbeiter bringen den aktuellen Bau voran. Mehr Bauarbeiter = schneller fertig.", out: s.construction ? `${fmt(p.buildPoints, true)} Baufortschritt` : "kein Bau" },
  ];
  const idle = idleWorkers(s);

  return (
    <section className="panel" data-testid="settlement-panel">
      <h2>
        Arbeit{" "}
        <Tip tip="Nur Leute im Lager können arbeiten. Wer in einem Trupp unterwegs ist, fehlt hier.">
          <small>({availableWorkers(s)} im Lager)</small>
        </Tip>
      </h2>
      <table className="jobs">
        <tbody>
          {rows.map((r) => (
            <tr key={r.job}>
              <td>
                <Tip tip={r.tip}>{r.label}</Tip>
              </td>
              <td className="stepper">
                <button type="button" disabled={locked || s.jobs[r.job] <= 0} onClick={() => actions.setJob(r.job, s.jobs[r.job] - 1)} data-testid={`job-${r.job}-minus`} aria-label={`${r.label} weniger`}>
                  −
                </button>
                <span data-testid={`job-${r.job}`}>{s.jobs[r.job]}</span>
                <button type="button" disabled={locked || idle <= 0 || s.jobs[r.job] >= r.slots} onClick={() => actions.setJob(r.job, s.jobs[r.job] + 1)} data-testid={`job-${r.job}-plus`} aria-label={`${r.label} mehr`}>
                  +
                </button>
                <button type="button" className="small" disabled={locked || idle <= 0 || s.jobs[r.job] >= r.slots} onClick={() => actions.setJob(r.job, s.jobs[r.job] + idle)} title="Alle Untätigen zuweisen">
                  max
                </button>
              </td>
              <td className="muted">{r.slots === Infinity ? "" : `/ ${r.slots}`}</td>
              <td className="out">{r.out}</td>
            </tr>
          ))}
          <tr>
            <td>
              <Tip tip={`Untätige arbeiten nicht, heben aber die Moral ein wenig (+${data.rules.morale.perIdleWorker} je Person, höchstens +${data.rules.morale.maxIdleBonus}).`}>Untätig</Tip>
            </td>
            <td className="stepper">
              <span data-testid="job-idle">{idle}</span>
            </td>
            <td />
            <td />
          </tr>
        </tbody>
      </table>
      <label className="share">
        <Tip tip="Welcher Anteil der Holzarbeit wird zu Brennholz? Vor dem Winter erhöhen!">Brennholz-Anteil</Tip>
        <input
          type="range"
          min={0}
          max={1}
          step={0.1}
          value={s.firewoodShare}
          disabled={locked}
          onChange={(ev) => actions.setFirewoodShare(Number(ev.target.value))}
          data-testid="firewood-share"
        />
        <span>{Math.round(s.firewoodShare * 100)} %</span>
      </label>

      <h2>Bauen</h2>
      {s.construction && (
        <div className="construction" data-testid="construction">
          <b>{data.buildings[s.construction.buildingId]?.displayName}</b>: {fmt(s.construction.progress)} / {s.construction.required}
          <progress value={s.construction.progress} max={s.construction.required} />
          {p.buildPoints <= 0 && <span className="warn-text">Niemand baut!</span>}
          <button type="button" className="small" disabled={locked} onClick={() => actions.cancelBuild()}>
            Abbrechen
          </button>
        </div>
      )}
      <ul className="buildings">
        {Object.values(data.buildings)
          .filter((b) => b.buildable)
          .sort((a, b) => a.materialCost - b.materialCost || a.displayName.localeCompare(b.displayName))
          .map((b) => {
            const count = buildingCount(s, b.id);
            const err = canBuild(data, s, b.id);
            return (
              <li key={b.id} className={count > 0 ? "built" : ""}>
                <Tip
                  tip={
                    <>
                      {b.description}
                      <br />
                      Kosten: {b.materialCost} Material · Bauzeit: {b.buildTurns} Runden mit {data.rules.economy.standardBuildCrew} Bauarbeitern
                    </>
                  }
                >
                  <span className="b-name">
                    {b.displayName}
                    {count > 0 && <span className="b-count"> ✓{b.maxCount > 1 ? ` ×${count}` : ""}</span>}
                  </span>
                </Tip>
                <span className="muted">{b.materialCost} Mat.</span>
                <button type="button" className="small" disabled={locked || !!err} title={err ?? "Bau beginnen"} onClick={() => actions.build(b.id)} data-testid={`build-${b.id}`}>
                  Bauen
                </button>
              </li>
            );
          })}
      </ul>
    </section>
  );
}
