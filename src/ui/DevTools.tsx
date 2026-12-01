import { useState } from "react";
import { actions, type UiState } from "../app/store";

/** Dev-Grid-Overlay (A1…H12) für präzise UI-Anweisungen. Nur mit ?dev=1. */
export function DevGrid() {
  const cols = 12;
  const rows = 8;
  return (
    <div className="dev-grid" aria-hidden="true">
      {Array.from({ length: rows * cols }, (_, i) => (
        <span key={i}>{`${String.fromCharCode(65 + Math.floor(i / cols))}${(i % cols) + 1}`}</span>
      ))}
    </div>
  );
}

/** Debug-Panel: Seed, Ressourcen setzen, Runde springen, Ereignis auslösen. Nur mit ?dev=1. */
export function DebugPanel({ ui, onToggleGrid }: { ui: UiState; onToggleGrid: () => void }) {
  const [open, setOpen] = useState(false);
  const s = ui.game;
  if (!s) return null;
  return (
    <div className={`debug ${open ? "open" : ""}`} data-testid="debug-panel">
      <button type="button" className="small" onClick={() => setOpen(!open)}>
        Debug
      </button>
      {open && (
        <div className="debug-body">
          <p>
            Seed <b>{s.seed}</b> · Phase {s.phase} · Runde {s.turn}
          </p>
          <p>
            {(["food", "material", "firewood", "morale"] as const).map((k) => (
              <button key={k} type="button" className="small" onClick={() => actions.debugAdd(k, 20)}>
                +20 {k}
              </button>
            ))}
          </p>
          <p>
            <button type="button" className="small" onClick={() => actions.debugSetTurn(Math.min(23, s.turn + 6))}>
              +6 Runden (ohne Auflösung)
            </button>
            <button type="button" className="small" onClick={() => actions.debugRevealMap()}>
              Karte aufdecken
            </button>
            <button type="button" className="small" onClick={onToggleGrid}>
              Raster
            </button>
          </p>
          <p>
            {Object.keys(ui.data.events).map((id) => (
              <button key={id} type="button" className="small" onClick={() => actions.debugEvent(id)}>
                {ui.data.events[id]?.number}
              </button>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}
