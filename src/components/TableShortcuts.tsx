import { useEffect } from "react";
import { Cards, Crosshair, MapTrifold, Skull } from "@phosphor-icons/react";
import { topDialog } from "./Common";

const zones = [
  { key: "m", icon: MapTrifold, label: "Map", selector: ".location-board" },
  {
    key: "a",
    icon: Crosshair,
    label: "Actions",
    selector: ".objective-ribbon",
  },
  { key: "h", icon: Cards, label: "Hand", selector: ".hand-section" },
  { key: "t", icon: Skull, label: "Threats", selector: ".enemy-zone" },
];

// Navigation only. Never dispatch a game action on a letter key.
export function TableShortcuts({
  count,
  actions,
  threats,
}: {
  count: number;
  actions: number;
  threats: number;
}) {
  const totals: Record<string, number> = { a: actions, h: count, t: threats };
  function jump(selector: string) {
    const target = document.querySelector<HTMLElement>(
      ".game-page " + selector,
    );
    if (!target || topDialog()) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        (e.target as HTMLElement)?.closest(
          "input, textarea, select, [contenteditable=true]",
        )
      )
        return;
      const zone = zones.find((item) => item.key === e.key.toLowerCase());
      if (zone) jump(zone.selector);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <nav className="table-jumps" aria-label="Jump around the table">
      {zones
        .filter(({ key }) => key !== "t" || threats)
        .map(({ key, icon: Icon, label, selector }) => (
          <button
            key={key}
            onClick={() => jump(selector)}
            aria-keyshortcuts={key}
            aria-label={"Jump to " + label.toLowerCase()}
            aria-description={
              key === "m"
                ? undefined
                : key === "a"
                  ? `${actions} actions left`
                  : key === "h"
                    ? `${count} cards in hand`
                    : `${threats} nearby enemies`
            }
          >
            <Icon size={18} />
            {label}
            {key in totals && <span>{totals[key]}</span>}
            <kbd>{key.toUpperCase()}</kbd>
          </button>
        ))}
    </nav>
  );
}
