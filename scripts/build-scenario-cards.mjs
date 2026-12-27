// Extract only the selected scenario sets from the supplied catalog snapshot.
// No contact with a remote source is necessary to regenerate this file.
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const SCENARIO_SETS = {
  core: [
    "torch",
    "arkham",
    "cultists",
    "tentacles",
    "rats",
    "ghouls",
    "striking_fear",
    "ancient_evils",
    "chilling_cold",
    "pentagram",
    "nightgaunts",
    "locked_doors",
    "agents_of_hastur",
    "agents_of_yog",
    "agents_of_shub",
    "agents_of_cthulhu",
  ],
};

export function scenarioCards(cards) {
  const selected = cards.filter((c) =>
    SCENARIO_SETS[c.pack_code]?.includes(c.encounter_code),
  );
  for (const [pack, sets] of Object.entries(SCENARIO_SETS))
    for (const set of sets)
      if (
        !selected.some((c) => c.pack_code === pack && c.encounter_code === set)
      )
        throw new Error(`Missing set ${pack}/${set}`);
  if (new Set(selected.map((c) => c.code)).size !== selected.length)
    throw new Error("Duplicate scenario definitions.");
  return selected.sort((a, b) => a.code.localeCompare(b.code));
}

export async function buildScenarioCards(dir = "public/data") {
  const read = async (path) =>
    JSON.parse(await readFile(resolve(dir, path.split("/").at(-1)), "utf8"));
  const manifest = await read("catalog.json");
  const all = (await Promise.all(manifest.cardFiles.map(read))).flat();
  const selected = scenarioCards(all);
  const original = all
    .filter((c) => c.pack_code === "core" && !c.encounter_code)
    .sort((a, b) => a.code.localeCompare(b.code));
  if (original.length !== 104)
    throw new Error("Unexpected original Core count.");
  const dunwich = all
    .filter((c) =>
      ["dwl", "tmm", "tece", "bota", "uau", "wda", "litas"].includes(
        c.pack_code,
      ),
    )
    .sort((a, b) => a.code.localeCompare(b.code));
  if (
    dunwich.length !== 333 ||
    !dunwich.every((c, i) => c.code === String(i + 2001).padStart(5, "0"))
  )
    throw new Error("Incomplete Dunwich Legacy card run.");
  const carcosa = all
    .filter((c) =>
      ["ptc", "eotp", "tuo", "apot", "tpm", "bsr", "dca"].includes(c.pack_code),
    )
    .sort((a, b) => a.code.localeCompare(b.code));
  if (
    carcosa.length !== 383 ||
    !carcosa.every((c) => /^03\d{3}[a-z]?$/.test(c.code)) ||
    new Set(carcosa.map((c) => c.code)).size !== carcosa.length
  )
    throw new Error("Incomplete Path to Carcosa card run.");
  // Three Revised Core upgrades have no identical script in the earlier sets.
  const revised = all
    .filter((c) => ["01686", "01689", "01692"].includes(c.code))
    .sort((a, b) => a.code.localeCompare(b.code));
  if (revised.length !== 3) throw Error("Incomplete Revised Core upgrades.");
  await writeFile(
    resolve(dir, "revised-upgrades.json"),
    JSON.stringify(revised, null, 2) + "\n",
  );
  await writeFile(
    resolve(dir, "carcosa.json"),
    JSON.stringify(carcosa, null, 2) + "\n",
  );
  await writeFile(
    resolve(dir, "dunwich.json"),
    JSON.stringify(dunwich, null, 2) + "\n",
  );
  await writeFile(
    resolve(dir, "original-core.json"),
    JSON.stringify(original, null, 2) + "\n",
  );
  await writeFile(
    resolve(dir, "scenario-cards.json"),
    JSON.stringify(selected, null, 2) + "\n",
  );
  return selected.length;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(`Selected ${await buildScenarioCards()} scenario definitions.`);
