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
  Pause,
  Play,
  Plus,
  Shield,
  Sparkle,
  UsersThree,
} from "@phosphor-icons/react";
import { card, CARD_ART, PLAYABLE_INVESTIGATORS, thumbArt } from "../game/data";
import type { GameState } from "../game/types";
import type { MotionPreference } from "./Motion";

const poster = "/art/chronicle/midnight.webp";
const reduced = "(prefers-reduced-motion: reduce)";
function LivingCover({
  enabled,
  obscured,
}: {
  enabled: boolean;
  obscured: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduce, setReduce] = useState(() => matchMedia(reduced).matches);
  useEffect(() => {
    const query = matchMedia(reduced);
    const update = () => setReduce(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const play =
    enabled &&
    !reduce &&
    !failed &&
    !(navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection?.saveData;
  useEffect(() => {
    const node = video.current;
    if (!node || !play) return;
    let visible = true;
    let active = true;
    const sync = () => {
      if (!visible || paused || obscured || document.hidden) node.pause();
      else
        void node.play().catch((err) => {
          if (active && err.name !== "AbortError") setFailed(true);
        });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      active = false;
      observer.disconnect();
      node.pause();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [play, paused, obscured]);
  return (
    <>
      <div className="cover-scene" aria-hidden="true">
        <img fetchPriority="high" alt="" src={poster} />
        {play && (
          <video
            ref={video}
            src="/art/chronicle/midnight.mp4"
            poster={poster}
            muted
            loop
            playsInline
            disablePictureInPicture
            aria-hidden="true"
            onPlaying={() => setReady(true)}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      {play && ready && (
        <button
          className="cover-pause"
          onClick={() => setPaused(!paused)}
          aria-label={
            paused ? "Play background animation" : "Pause background animation"
          }
          title={
            paused ? "Play background animation" : "Pause background animation"
          }
        >
          {paused ? <Play weight="fill" /> : <Pause weight="fill" />}
        </button>
      )}
    </>
  );
}

export function CampaignCover({
  game,
  motion,
  obscured,
  onStart,
  onDaily,
  onResume,
}: {
  game: GameState | null;
  motion: MotionPreference;
  obscured: boolean;
  onStart: () => void;
  onDaily: () => void;
  onResume: () => void;
}) {
  const label =
    game?.status === "resolution"
      ? "Open campaign record"
      : game
        ? "Continue investigation"
        : "Begin your investigation";
  return (
    <section className="campaign-cover" aria-labelledby="case-title">
      <LivingCover enabled={motion === "full"} obscured={obscured} />
      <div className="cover-copy">
        <div className="case-caption">
          <span />
          Brethren of Ash <i /> Chapter I
        </div>
        <h1 id="case-title">
          Spreading <span>Flames</span>
        </h1>
        <p>
          Your friend has vanished from Miskatonic University. Only the smell of
          smoke remains.
        </p>
        <div className="case-facts">
          <span>
            <MapPin /> Arkham, 1926
          </span>
          <i />
          <span>
            <UsersThree />{" "}
            {game
              ? game.partyOrder.map((id) => card(id).name).join(" · ")
              : "1–3 investigators"}
          </span>
          {game && (
            <>
              <i />
              <span>
                {game.status === "resolution"
                  ? "Case closed"
                  : game.status === "mulligan"
                    ? "Opening hands"
                    : "Round " + game.round}
              </span>
            </>
          )}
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
          {game ? (
            <button
              className="ghost-action"
              onClick={onStart}
              aria-label="Start a new investigation"
            >
              <Plus />
              New case
            </button>
          ) : (
            <button className="ghost-action" onClick={onDaily}>
              <CalendarBlank />
              Daily case
            </button>
          )}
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

export function InvestigatorRail({
  onFiles,
  onChoose,
}: {
  onFiles: () => void;
  onChoose: (code: string) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const el = rail.current!;
    const measure = () =>
      setEdges({
        start: el.scrollLeft < 2,
        end: el.scrollWidth - el.scrollLeft - el.clientWidth < 2,
      });
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    el.addEventListener("scroll", measure);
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
        <span className="engraved-rule" />
        <button className="all-files" onClick={onFiles}>
          View all files
          <ArrowRight />
        </button>
        <button
          aria-label="Previous investigators"
          disabled={edges.start}
          onClick={() => browse(-1)}
        >
          <CaretLeft />
        </button>
        <button
          aria-label="Next investigators"
          disabled={edges.end}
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
            >
              <img
                src={i < 5 ? CARD_ART[code] : thumbArt(CARD_ART[code])}
                alt=""
                fetchPriority={i < 5 ? "auto" : "low"}
                decoding="async"
              />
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
