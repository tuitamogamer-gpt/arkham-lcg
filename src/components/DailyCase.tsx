import { useEffect, useState } from "react";
import { ArrowRight, CalendarBlank, Clock } from "@phosphor-icons/react";
import { card, CARD_ART } from "../game/data";
import { dailyCase, type DailyCase } from "../game/daily";
import type { SaveSummary } from "../game/storage";
import { Button, Modal, RulesText, SkillStats } from "./Common";

function progress(slot: SaveSummary) {
  if (slot.status === "mulligan") return "Preparing";
  if (slot.status === "resolution") return "Closed · Round " + slot.round;
  return `Round ${slot.round} · Act ${slot.act}`;
}

export function DailyBriefing({
  onClose,
  onBegin,
  onOpen,
  saves,
}: {
  onClose: () => void;
  onBegin: (day: DailyCase) => void;
  onOpen: (id: string) => void;
  saves: SaveSummary[];
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setTimeout(refresh, 60000 - (now.getTime() % 60000));
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [now]);
  const day = dailyCase(now);
  const remaining = 1440 - now.getUTCHours() * 60 - now.getUTCMinutes();
  const [previous, ...older] = saves.filter(
    (slot) => slot.dailyDate === day.date,
  );
  const c = card(day.investigator);
  return (
    <Modal title="Daily case" onClose={onClose}>
      <section className="daily-brief" key={day.date}>
        <header>
          <div className="case-caption">
            <CalendarBlank size={19} /> Daily case
          </div>
          <h2>Spreading Flames</h2>
          <span>
            <time dateTime={day.date}>
              {now.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
            </time>{" "}
            · Solo · Standard
          </span>
        </header>
        <div className="daily-lead">
          <div className="daily-photo">
            <img src={CARD_ART[c.code]} alt="" />
          </div>
          <div>
            <div className="case-caption">{c.faction_code}</div>
            <h3>{c.name}</h3>
            <SkillStats
              values={[
                c.skill_willpower!,
                c.skill_intellect!,
                c.skill_combat!,
                c.skill_agility!,
              ]}
            />
          </div>
        </div>
        <p>
          Everyone starts with the same investigator and shuffle. Each replay
          keeps its own save.
        </p>
        <details>
          <summary>Investigator ability</summary>
          <p>
            <RulesText text={c.text} />
          </p>
        </details>
        <div className="daily-clock">
          <Clock size={17} aria-hidden="true" />
          Next deal in {Math.floor(remaining / 60)}h {remaining % 60}m ·
          Midnight UTC
        </div>
        {older.length > 0 && (
          <details className="daily-others">
            <summary>Earlier saves today ({older.length})</summary>
            {older.map((slot, i) => (
              <button key={slot.id} onClick={() => onOpen(slot.id)}>
                Save {older.length - i}
                <span>{progress(slot)}</span>
                <ArrowRight size={16} />
              </button>
            ))}
          </details>
        )}
        {previous && (
          <>
            <span className="daily-recent">
              Latest save · {progress(previous)}
            </span>
            <Button arrow onClick={() => onOpen(previous.id)}>
              {previous.status === "resolution"
                ? "Review today’s result"
                : "Resume today’s case"}
            </Button>
          </>
        )}
        <Button
          secondary={!!previous}
          onClick={() => {
            const current = new Date();
            if (day.date !== dailyCase(current).date) setNow(current);
            else onBegin(day);
          }}
          arrow
        >
          {previous ? "Replay in a new slot" : "Start daily case"}
        </Button>
      </section>
    </Modal>
  );
}
