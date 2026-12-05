/**
 * Pfade zu den Illustrationen (public/assets/art). Die Dateien lädt `npm run fetch:art`
 * aus assets/art-manifest.json herunter. Fehlt ein Bild, blendet die UI es aus.
 */
const base = import.meta.env.BASE_URL;

export const art = {
  region: (typeId: string) => `${base}assets/art/regions/${typeId}.webp`,
  leader: (archetypeId: string) => `${base}assets/art/leaders/${archetypeId}.webp`,
  combat: (outcome: string) => `${base}assets/art/combat/${outcome}.webp`,
};

/** onError-Handler: Bild verstecken, wenn die Datei fehlt. */
export function hideOnError(e: { currentTarget: HTMLElement | SVGElement }): void {
  e.currentTarget.style.display = "none";
}
