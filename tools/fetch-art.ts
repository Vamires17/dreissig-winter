import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Lädt die Illustrationen (assets/art-manifest.json) und entpackt sie nach public/assets/art.
 * Aufruf: npm run fetch:art
 */
const root = join(import.meta.dirname, "..");
const manifest = JSON.parse(readFileSync(join(root, "assets", "art-manifest.json"), "utf8")) as {
  archive: string;
  target: string;
  files: Record<string, string[]>;
};

const res = await fetch(manifest.archive);
if (!res.ok) throw new Error(`Download fehlgeschlagen: HTTP ${res.status}`);
const tmp = join(tmpdir(), "dreissig-winter-art.tar.gz");
writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
const target = join(root, manifest.target);
mkdirSync(target, { recursive: true });
execFileSync("tar", ["-xzf", tmp, "-C", target], { stdio: "inherit" });

const missing: string[] = [];
for (const [folder, names] of Object.entries(manifest.files)) {
  for (const n of names) {
    const p = join(target, "art", folder, `${n}.webp`);
    if (!existsSync(p)) missing.push(p);
  }
}
if (missing.length) {
  console.error("Fehlende Bilder:\n" + missing.join("\n"));
  process.exit(1);
}
console.log(`Illustrationen bereit in ${join(manifest.target, "art")} ✅`);
