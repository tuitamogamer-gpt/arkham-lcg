import { nativeScriptCode } from "./scriptSupport";
import type { Card } from "./types";

export type RuleStatus = "scripted" | "matching" | "manual";
export type Coverage = { status: RuleStatus; script?: string };
export const statusLabel: Record<RuleStatus, string> = {
  scripted: "Scripted",
  matching: "Matching printing",
  manual: "Manual only",
};

/** Only call with the immutable collection records. Script matching compares
 * the complete rules content and never accepts a title or reprint hint alone. */
export function coverageIndex(pool: readonly Card[]) {
  const index = new Map<string, Coverage>();
  for (const c of pool) {
    const script = nativeScriptCode(c);
    index.set(
      c.code,
      script
        ? { status: script === c.code ? "scripted" : "matching", script }
        : { status: "manual" },
    );
  }
  return index;
}

export function coverageCount(
  index: ReadonlyMap<string, Coverage>,
  codes: readonly string[],
) {
  const count = { scripted: 0, matching: 0, manual: 0 };
  for (const code of codes) {
    const row = index.get(code);
    if (row) count[row.status]++;
  }
  return count;
}

// Preserve leading zeroes as text on import. Quote UTF-8 data, guard against
// formula interpretation, and never include rules, story text or hidden faces
// outside the actual filtered results.
function cell(value: string) {
  const text = /^[\s]*[=@+\-]/.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function coverageCSV(
  list: readonly Card[],
  index: ReadonlyMap<string, Coverage>,
) {
  const headings = [
    "card_code",
    "name",
    "pack_code",
    "type",
    "class",
    "level",
    "browser_rules",
    "script_code",
  ];
  const rows = list.map((c) => {
    const entry = index.get(c.code);
    if (!entry) throw Error("Unknown card in the current results.");
    return [
      c.code,
      c.name,
      c.pack_code || "",
      c.type_code,
      c.faction_code || "",
      String(c.xp ?? ""),
      entry.status,
      entry.script || "",
    ]
      .map(cell)
      .join(",");
  });
  return "\uFEFF" + [headings.join(","), ...rows].join("\r\n") + "\r\n";
}
