import { CaretDown } from "@phosphor-icons/react/CaretDown";
import { Eye } from "@phosphor-icons/react/Eye";
import { card, STARTER_DECKS } from "../game/data";
import {
  collectorCandidates,
  collectorDefaults,
  collectorSlot,
  type CollectorPicks,
} from "../game/collector";

function label(code: string, pool: readonly string[]) {
  const c = card(code);
  const repetition = pool.some(
    (other) => other !== code && card(other).name === c.name,
  );
  return `${c.name}${repetition ? " · " + code : ""}`;
}

export function CollectorSetup({
  investigators,
  picks,
  onChange,
  inspect,
}: {
  investigators: string[];
  picks: CollectorPicks;
  onChange: (picks: CollectorPicks) => void;
  inspect: (code: string) => void;
}) {
  const selected = investigators.filter((code) => picks[code]);
  return (
    <details className="collector-setup">
      <summary>
        <span>Collector · campaign reward</span>
        {!!selected.length && <small>{selected.length} selected</small>}
        <CaretDown size={14} />
      </summary>
      <p>
        Start with Collector in play and add five level 0 cards. One asset
        outside your classes may be a Relic or Charm. You can also save that
        slot for a later purchase up to level 3.
      </p>
      {investigators.map((id) => {
        const chosen = picks[id];
        const name = card(id).name;
        return (
          <section key={id} aria-label={`Collector for ${name}`}>
            <label className="core-weakness-option">
              <input
                type="checkbox"
                checked={!!chosen}
                onChange={({ target }) => {
                  const next = { ...picks };
                  if (target.checked) next[id] = collectorDefaults(id);
                  else delete next[id];
                  onChange(next);
                }}
              />
              {name}
            </label>
            {chosen?.map((code, index) => {
              const remaining = chosen.filter((_, i) => i !== index);
              const options = collectorCandidates(id, [
                ...STARTER_DECKS[id],
                ...remaining,
              ]).sort((a, b) => card(a).name.localeCompare(card(b).name));
              const groups = [
                [
                  "Class and neutral cards",
                  options.filter((c) => !collectorSlot(id, c)),
                ],
                [
                  "Other classes · Relics and Charms",
                  options.filter((c) => collectorSlot(id, c)),
                ],
              ] as const;
              return (
                <div key={index}>
                  <select
                    aria-label={`${name} · Collector card ${index + 1}`}
                    value={code}
                    onChange={({ target }) => {
                      const updated = [...chosen];
                      updated[index] = target.value;
                      onChange({ ...picks, [id]: updated });
                    }}
                  >
                    {groups.map(
                      ([heading, pool]) =>
                        pool.length > 0 && (
                          <optgroup key={heading} label={heading}>
                            {pool.map((c) => (
                              <option key={c} value={c}>
                                {label(c, options)}
                              </option>
                            ))}
                          </optgroup>
                        ),
                    )}
                  </select>
                  <button
                    aria-label={`Read ${card(code).name}`}
                    onClick={() => inspect(code)}
                  >
                    <Eye size={17} />
                  </button>
                </div>
              );
            })}
            {chosen && (
              <small>
                {chosen.some((c) => collectorSlot(id, c))
                  ? "Other class slot in use"
                  : "Other class slot available"}
                {" · "}35 cards plus required cards and Collector
              </small>
            )}
          </section>
        );
      })}
    </details>
  );
}
