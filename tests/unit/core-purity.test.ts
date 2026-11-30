import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Wächter für die harte Regel aus CLAUDE.md:
 * src/core/ bleibt reines TypeScript ohne Browser, React oder Math.random.
 */
const CORE_DIR = join(import.meta.dirname, "../../src/core");

const FORBIDDEN: { pattern: RegExp; reason: string }[] = [
  { pattern: /Math\.random\s*\(/, reason: "Math.random – nur Rng aus src/core/rng.ts verwenden" },
  { pattern: /from\s+["']react(-dom)?["']/, reason: "React-Import in core/" },
  { pattern: /from\s+["'][./]*\.\.\/(ui|app|dev)\//, reason: "Import aus ui/, app/ oder dev/" },
  { pattern: /\b(window|document|localStorage|navigator)\./, reason: "Browser-API in core/" },
];

function listTsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return listTsFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("src/core bleibt rein", () => {
  const files = listTsFiles(CORE_DIR);

  it("enthält mindestens eine Datei", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("enthält keine verbotenen Muster", () => {
    const violations: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8")
        // Kommentare ignorieren, damit Hinweise wie „kein Math.random“ erlaubt sind
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      for (const { pattern, reason } of FORBIDDEN) {
        if (pattern.test(source)) {
          violations.push(`${relative(CORE_DIR, file)}: ${reason}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
