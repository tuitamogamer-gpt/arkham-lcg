// Run node --import tsx scripts/browser-inventory.mjs for local, full-snapshot
// reports. Unlike an in-app export these include names of unrevealed cards.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { catalog } from "../src/game/catalog.ts";
import { CHAPTERS } from "../src/game/scenario.ts";
import {
  coverageIndex,
  coverageCount,
  coverageCSV,
} from "../src/game/coverage.ts";

const out = "output/import-review";
await mkdir(out, { recursive: true });
const cards = (
  await Promise.all(
    catalog.cardFiles.map(async (path) => {
      if (!/^\/data\/cards-\d+\.json$/.test(path))
        throw Error("Missing local card snapshot");
      return JSON.parse(await readFile("public" + path, "utf8"));
    }),
  )
)
  .flat()
  .sort((a, b) => a.code.localeCompare(b.code));
const index = coverageIndex(cards);
const total = coverageCount(
  index,
  cards.map((c) => c.code),
);
const refs = new Set(CHAPTERS.map((c) => c.code));
for (const filter of ["all", "manual", "matching", "scripted"]) {
  const list =
    filter === "all"
      ? cards
      : cards.filter((c) => index.get(c.code).status === filter);
  await writeFile(out + "/" + filter + ".csv", coverageCSV(list, index));
}
const quote = (value) => '"' + String(value).replaceAll('"', '""') + '"';
const products = catalog.products.map((p) => {
  const { scripted, matching, manual } = coverageCount(index, p.cardCodes);
  const campaigns = p.cardCodes.filter((code) => refs.has(code));
  return [
    p.code,
    p.name,
    p.kind,
    p.cardCodes.length,
    scripted,
    matching,
    manual,
    campaigns.join(" "),
  ]
    .map(quote)
    .join(",");
});
await writeFile(
  out + "/products.csv",
  "\uFEFFproduct,name,kind,cards,scripted,matching,manual,scripted_scenarios\r\n" +
    products.join("\r\n") +
    "\r\n",
);
console.log({
  snapshot: catalog.asOf,
  definitions: index.size,
  products: products.length,
  ...total,
  out,
});
