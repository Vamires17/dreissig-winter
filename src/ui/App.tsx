import { useEffect, useState } from "react";
import { eventBus } from "../app/event-bus";
import { gameState, seedFromUrl } from "../app/game-state";

/**
 * Graybox-Startbildschirm (Phase 0).
 * Ab Spec-Schritt 8 folgen Ressourcenleiste, Karte, Panels und Rundenbericht.
 */
export function App() {
  const [seed, setSeed] = useState<number | null>(null);

  useEffect(() => eventBus.on("game:started", (e) => setSeed(e.seed)), []);

  return (
    <main className="start">
      <h1 data-testid="title">Dreißig Winter</h1>
      <p className="subtitle">Frühjahr 1635. Die Pest hat eure Stadt geleert.</p>
      <button
        type="button"
        data-testid="new-game"
        onClick={() => gameState.newGame(seedFromUrl(window.location.search))}
      >
        Neue Partie
      </button>
      {seed !== null && (
        <p data-testid="seed-info" className="seed">
          Partie gestartet · Seed {seed}
        </p>
      )}
      <footer className="note">Prototyp · Graybox · Phase 0</footer>
    </main>
  );
}
