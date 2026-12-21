import { CalendarBlank } from "@phosphor-icons/react";
import { card, CARD_ART, plain } from "../game/data";
import type { DailyCase } from "../game/daily";
import type { SaveSummary } from "../game/storage";
import { Button, Modal, SkillStats } from "./Common";

export function DailyBriefing({
  day,
  onClose,
  onBegin,
  onOpen,
  previous,
}: {
  day: DailyCase;
  onClose: () => void;
  onBegin: () => void;
  onOpen: (id: string) => void;
  previous?: SaveSummary;
}) {
  const c = card(day.investigator);
  return (
    <Modal title="Daily case" onClose={onClose}>
      <section className="daily-brief">
        <header>
          <div className="case-caption">
            <CalendarBlank size={19} /> Daily case
          </div>
          <h2>Spreading Flames</h2>
          <span>{day.date} UTC · Solo · Standard</span>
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
          Everyone starts with the same investigator and shuffle today. Your
          choices change what happens next. A new deal arrives at midnight UTC.
        </p>
        <details>
          <summary>Investigator ability</summary>
          <p>{plain(c.text)}</p>
        </details>
        {previous && (
          <Button arrow onClick={() => onOpen(previous.id)}>
            {previous.status === "resolution"
              ? "Review today’s result"
              : "Resume today’s case"}
          </Button>
        )}
        <Button secondary={!!previous} onClick={onBegin} arrow>
          {previous ? "Replay in a new slot" : "Start daily case"}
        </Button>
      </section>
    </Modal>
  );
}
