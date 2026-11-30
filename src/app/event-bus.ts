/**
 * Typisierter Event-Bus: einzige Verbindung von der Logik zur UI.
 *
 * Neue Ereignisse werden in GameEvents ergänzt. Die UI abonniert,
 * die Logik (über GameState) sendet.
 */
export interface GameEvents {
  "game:started": { seed: number };
}

type Handler<T> = (payload: T) => void;

export class EventBus<Events extends object> {
  private handlers = new Map<keyof Events, Set<Handler<never>>>();

  /** Abonnieren. Gibt eine Funktion zum Abmelden zurück. */
  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as Handler<never>);
    return () => {
      set.delete(handler as Handler<never>);
    };
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const handler of set) {
      (handler as Handler<Events[K]>)(payload);
    }
  }
}

export const eventBus = new EventBus<GameEvents>();
