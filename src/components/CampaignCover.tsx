import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpenText,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  Eye,
  Fire,
  MagnifyingGlass,
  MapPin,
  Play,
  Plus,
  Shield,
  Sparkle,
  UsersThree,
} from "@phosphor-icons/react";
import { card, CARD_ART, PLAYABLE_INVESTIGATORS, thumbArt } from "../game/data";
import { chapterNumeral, scenarioFor, SPREADING_FLAMES } from "../game/scenario";
import type { GameState } from "../game/types";
import { AmbientScene } from "./AmbientScene";

const reduced = "(prefers-reduced-motion: reduce)";

export function CampaignCover({
  game,
  context,
  onStart,
  onDaily,
  onResume,
}: {
  game: GameState | null;
  context?: string;
  onStart: () => void;
  onDaily: () => void;
  onResume: () => void;
}) {
  const chapter = scenarioFor(game ?? {});
  const originalCover = chapter === SPREADING_FLAMES;
  const label =
    game?.status === "resolution"
      ? "Open campaign record"
      : game
        ? "Continue investigation"
        : "Begin your investigation";
  return (
    <section className="campaign-cover" aria-labelledby="case-title">
      <AmbientScene scene="midnight" />
      <div
        className="cover-copy"
        style={originalCover ? undefined : { containerType: "inline-size" }}
      >
        <div className="case-caption">
          <span />
          {chapter.campaign} <i /> Chapter {chapterNumeral(game ?? {})}
        </div>
        <h1
          id="case-title"
          style={
            originalCover
              ? undefined
              : {
                  fontSize: chapter.name.length > 20 ? "9cqi" : "12cqi",
                  textWrap: "balance",
                  overflowWrap: "anywhere",
                }
          }
        >
          {originalCover ? (
            <>
              Spreading <span>Flames</span>
            </>
          ) : (
            chapter.name
          )}
        </h1>
        <p>
          {context ??
            "Your friend has vanished from Miskatonic University. Only the smell of smoke remains."}
        </p>
        <div className="case-facts">
          <span>
            <MapPin />
            {!game
              ? "Arkham, 1926"
              : game.status === "resolution"
                ? "Case closed"
                : game.introduction && game.introduction !== "complete"
                  ? "Introduction"
                  : game.status === "mulligan"
                    ? "Opening hands"
                    : `Round ${game.round} · Act ${game.act}`}
          </span>
          <i />
          <span>
            <UsersThree />{" "}
            {game
              ? game.partyOrder.map((id) => card(id).name).join(" · ")
              : "1–3 investigators"}
          </span>
        </div>
        <div className="cover-actions">
          <button
            className="gold-action"
            aria-label={label}
            onClick={game ? onResume : onStart}
          >
            <Play weight="fill" />
            {game ? label : "Begin investigation"}
          </button>
          {game && (
            <button
              className="ghost-action"
              onClick={onStart}
              aria-label="Start a new investigation"
            >
              <Plus />
              New case
            </button>
          )}
          <button
            className={game ? "daily-replay" : "ghost-action"}
            onClick={onDaily}
          >
            <CalendarBlank />
            Daily case
          </button>
        </div>
      </div>
    </section>
  );
}

const classSymbols: Record<string, typeof Fire> = {
  guardian: Shield,
  rogue: Eye,
  seeker: MagnifyingGlass,
  mystic: Sparkle,
  survivor: Fire,
};

function InvestigatorPortrait({ code, sharp, eager }: {
  code: string;
  sharp: boolean;
  eager: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const art = CARD_ART[code];
  if (!art || failed) {
    const parts = card(code).name.replace(/["“”]/g, "").split(/\s+/);
    const initials = parts[0][0] + (parts.length > 1 ? parts.at(-1)![0] : "");
    return (
      <span className="portrait-monogram" aria-hidden="true">
        <span>{initials}</span>
      </span>
    );
  }
  const thumb = thumbArt(art);
  return (
    <img
      src={sharp ? art : thumb}
      onError={(event) => {
        if (thumb && event.currentTarget.getAttribute("src") !== thumb)
          event.currentTarget.src = thumb;
        else setFailed(true);
      }}
      alt=""
      fetchPriority={eager ? "auto" : "low"}
      decoding="async"
    />
  );
}

export function InvestigatorRail({
  onFiles,
  onChoose,
}: {
  onFiles: () => void;
  onChoose: (code: string) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState({ first: 1, last: 5 });
  const [loadedThrough, setLoadedThrough] = useState(5);
  useEffect(() => {
    const el = rail.current!;
    const measure = () => {
      const bounds = el.getBoundingClientRect();
      const cards = Array.from(el.children);
      const visible = cards.filter((child) => {
        const rect = child.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        return center >= bounds.left && center <= bounds.right;
      });
      if (!visible.length) return;
      const first = cards.indexOf(visible[0]) + 1;
      const last = first + visible.length - 1;
      // Keep thumbnails ready for a fast swipe, then sharpen each new spread.
      setLoadedThrough((previous) => Math.max(previous, last));
      setRange((old) =>
        old.first === first && old.last === last ? old : { first, last },
      );
    };
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      resize.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, []);
  const browse = (direction: number) => {
    const el = rail.current!;
    const step =
      (el.children[1] as HTMLElement).offsetLeft -
      (el.children[0] as HTMLElement).offsetLeft;
    const count = Math.max(1, Math.round(el.clientWidth / step));
    el.scrollBy({
      left: step * direction * count,
      behavior:
        matchMedia(reduced).matches ||
        document.documentElement.dataset.motion === "off"
          ? "instant"
          : "smooth",
    });
  };
  return (
    <section className="case-roster" aria-labelledby="roster-heading">
      <div className="roster-heading">
        <h2 id="roster-heading">Investigators</h2>
        <span className="roster-range" aria-live="polite" aria-atomic="true">
          {range.first}–{range.last} / {PLAYABLE_INVESTIGATORS.length}
        </span>
        <span className="engraved-rule" />
        <button className="all-files" onClick={onFiles}>
          View all files
          <ArrowRight />
        </button>
        <button
          aria-label="Previous investigators"
          disabled={range.first === 1}
          onClick={() => browse(-1)}
        >
          <CaretLeft />
        </button>
        <button
          aria-label="Next investigators"
          disabled={range.last === PLAYABLE_INVESTIGATORS.length}
          onClick={() => browse(1)}
        >
          <CaretRight />
        </button>
      </div>
      <div className="portrait-rail" ref={rail}>
        {PLAYABLE_INVESTIGATORS.map((code, i) => {
          const c = card(code);
          const Icon = classSymbols[c.faction_code] || BookOpenText;
          return (
            <button
              className={`night-dossier ${c.faction_code}`}
              key={code}
              aria-label={`Start with ${c.name}, ${c.faction_code}`}
              onClick={() => onChoose(code)}
              onKeyDown={(event) => {
                if (event.altKey || event.ctrlKey || event.metaKey) return;
                const cards = rail.current!.children;
                const next = {
                  ArrowLeft: i - 1,
                  ArrowRight: i + 1,
                  Home: 0,
                  End: cards.length - 1,
                }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                const target = cards[next] as HTMLButtonElement | undefined;
                target?.focus({ preventScroll: true });
                target?.scrollIntoView({
                  block: "nearest",
                  inline: "nearest",
                  behavior: "instant",
                });
              }}
            >
              <InvestigatorPortrait code={code} sharp={i < loadedThrough} eager={i < 5} />
              <span className="portrait-badge">
                <Icon weight="regular" />
              </span>
              <span className="portrait-name">
                <strong>{c.name}</strong>
                <small>{c.faction_code}</small>
              </span>
              <Plus className="portrait-plus" size={21} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
