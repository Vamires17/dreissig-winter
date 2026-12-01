import { readRawData } from "./node-data";

export interface AnachronismHit {
  file: string;
  path: string;
  term: string;
  text: string;
}

/** Sammelt alle Texte (Strings) aus den Daten mit ihrem JSON-Pfad. */
function collectStrings(value: unknown, path: string, out: { path: string; text: string }[]): void {
  if (typeof value === "string") out.push({ path, text: value });
  else if (Array.isArray(value)) value.forEach((v, i) => collectStrings(v, `${path}[${i}]`, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) collectStrings(v, path ? `${path}.${k}` : k, out);
  }
}

export function findAnachronisms(raw: Record<string, unknown>): AnachronismHit[] {
  const termsFile = raw["setting/anachronism_terms.json"] as { terms: { term: string }[] } | undefined;
  if (!termsFile) throw new Error("data/setting/anachronism_terms.json fehlt");
  const patterns = termsFile.terms.map((t) => ({
    term: t.term,
    re: new RegExp(`(^|[^\\p{L}])${t.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}])`, "iu"),
  }));
  const hits: AnachronismHit[] = [];
  for (const [file, value] of Object.entries(raw)) {
    if (file === "setting/anachronism_terms.json") continue;
    const strings: { path: string; text: string }[] = [];
    collectStrings(value, "", strings);
    for (const s of strings) {
      for (const p of patterns) if (p.re.test(s.text)) hits.push({ file, path: s.path, term: p.term, text: s.text });
    }
  }
  return hits;
}

// Direkter Aufruf: npm run check:anachronisms
if (process.argv[1]?.includes("check-anachronisms")) {
  const hits = findAnachronisms(readRawData());
  if (hits.length === 0) {
    console.log("Anachronismus-Prüfung: keine Treffer ✅");
  } else {
    for (const h of hits) console.log(`✗ data/${h.file} → ${h.path}: „${h.term}“ in „${h.text}“`);
    process.exit(1);
  }
}
