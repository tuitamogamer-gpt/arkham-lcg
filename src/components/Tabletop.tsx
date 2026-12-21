import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Coins,
  Eye,
  Fire,
  HandFist,
  Heart,
  LinkSimple,
  List,
  MagnifyingGlass,
  MapTrifold,
  MapPin,
  Skull,
  Stack,
  StarFour,
} from "@phosphor-icons/react";
import scans from "../../public/data/art-manifest.json";
import {
  card,
  CARD_ART,
  CARD_BACKS,
  chaosSymbolRule,
  CONNECTIONS,
  LOCATION_ART,
  plain,
  thumbArt,
} from "../game/data";
import {
  availableConnections,
  canAct,
  groupClues,
  health,
  party,
  partySize,
  quadMoveAvailable,
  sanity,
  stats,
  totalDoom,
} from "../game/engine";
import type { GameState } from "../game/types";
import { campusRoute } from "../game/turnGuide";
import { usesKind } from "../game/cards";
import {
  SPREADING_FLAMES as SCENARIO,
  agendaDoomLimit,
} from "../game/scenario";
import { CardFace, Modal, SkillStats, Token, HoverPreview } from "./Common";
import {
  INVESTIGATION_ABILITIES,
  investigationAbilityStatus,
} from "./InvestigationAbility";
import "./campus.css";

const nativeArt: Record<string, string> = scans;

export function TableCard({
  code,
  back = false,
}: {
  code: string;
  back?: boolean;
}) {
  const c = card(code);
  const faces = LOCATION_ART[code];
  const src = thumbArt(
    faces
      ? nativeArt[back ? faces.unrevealed : faces.revealed]
      : back
        ? nativeArt[`${code}b`]
        : nativeArt[code] || CARD_ART[code],
  );
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return src && !failed ? (
    <img
      onError={() => setFailed(true)}
      className="table-card-image"
      data-preview-code={code}
      data-preview-face={back ? "back" : "front"}
      src={src}
      decoding="async"
      alt={`${c.name}${faces ? (back ? " · unrevealed" : " · revealed") : back ? " · reverse face" : ""}`}
    />
  ) : (
    <span
      data-preview-code={code}
      data-preview-face={back ? "back" : "front"}
      className={`table-card-fallback ${back ? "unrevealed-face" : ""}`}
    >
      <span>{back ? "UNEXPLORED LOCATION" : c.type_code}</span>
      <StarFour size={32} weight="thin" />
      <strong>{c.name}</strong>
      <small>Hover or inspect to read the card</small>
    </span>
  );
}

export function TableToken({
  kind,
  value,
  label,
  motionTarget,
}: {
  kind: "clue" | "doom" | "resource" | "damage" | "horror";
  value: number;
  label?: string;
  motionTarget?: string;
}) {
  const Icon = {
    clue: MagnifyingGlass,
    doom: Skull,
    resource: Coins,
    damage: Heart,
    horror: Brain,
  }[kind];
  return (
    <span
      className={`table-token token-${kind}`}
      data-motion-target={motionTarget}
      title={label || `${value} ${kind}`}
      aria-label={label || `${value} ${kind}`}
    >
      <Icon size={14} weight="fill" aria-hidden="true" />
      <b key={value} className="token-value">
        {value}
      </b>
    </span>
  );
}

export function ScenarioTray({
  game: s,
  objective,
  inspect,
}: {
  game: GameState;
  objective: string;
  inspect: (code: string) => void;
}) {
  const rule = SCENARIO.actClueCost[s.act];
  // Only investigators present at the library can contribute in Act III.
  const clues = groupClues(s);
  const eligible = rule?.at ? groupClues(s, rule.at) : clues;
  const target = rule ? rule.perInvestigator * partySize(s) : null;
  const doom = totalDoom(s);
  const limit = agendaDoomLimit(s.agenda);
  return (
    <section
      className="story-track scenario-tray"
      aria-label="Agenda and act decks"
    >
      <div className="table-zone-label">
        <BookOpen size={13} /> THE STORY
      </div>
      <div className="story-pile">
        <div className="pile-heading">
          <span>AGENDA {s.agenda} / 3</span>
          <span>THE THREAT</span>
        </div>
        <HoverPreview code={String(12105 + s.agenda)}>
          <button
            className="story-card agenda-card physical-card landscape-card"
            data-motion-target="agenda"
            onClick={() => inspect(String(12105 + s.agenda))}
            aria-label={`Inspect agenda: ${card(String(12105 + s.agenda)).name}`}
          >
            <TableCard code={String(12105 + s.agenda)} />
          </button>
        </HoverPreview>
        <div
          className={`story-progress doom-progress ${doom >= limit - 1 ? "doom-alert" : ""}`}
        >
          <TableToken
            kind="doom"
            motionTarget="doom"
            value={doom}
            label={`${doom} doom in play; ${s.doom} on the agenda`}
          />
          <span className="story-progress-copy">
            <strong>
              {doom} / {limit}
            </strong>{" "}
            <small>doom</small>
          </span>
          <div className="doom-pips" aria-hidden="true">
            {Array.from({ length: limit }, (_, i) => (
              <i key={i} className={i < doom ? "filled" : ""} />
            ))}
          </div>
        </div>
        {doom > s.doom && (
          <p className="doom-source-note">
            {s.doom} on agenda · {doom - s.doom} on player cards
          </p>
        )}
      </div>
      <div className="story-pile">
        <div className="pile-heading">
          <span>ACT {s.act} / 4</span>
          <span>YOUR OBJECTIVE</span>
        </div>
        <HoverPreview code={String(12108 + s.act)}>
          <button
            className="story-card act-card physical-card landscape-card"
            data-motion-target="act"
            onClick={() => inspect(String(12108 + s.act))}
            aria-label={`Inspect act: ${card(String(12108 + s.act)).name}`}
            title={objective}
          >
            <TableCard code={String(12108 + s.act)} />
          </button>
        </HoverPreview>
        <div className="story-progress">
          <TableToken
            kind="clue"
            value={clues}
            label={`${clues} group clues`}
          />
          <span className="story-progress-copy">
            <strong>
              {eligible}
              {target !== null ? ` / ${target}` : ""}
            </strong>{" "}
            <small>{rule?.at ? "at Orne Library" : "group clues"}</small>
          </span>
          {target !== null && (
            <div
              className="clue-meter"
              role="meter"
              aria-label={
                rule.at
                  ? "Group clues at Orne Library"
                  : "Group clues toward the objective"
              }
              aria-valuenow={Math.min(eligible, target)}
              aria-valuemin={0}
              aria-valuemax={target}
            >
              <span
                style={{
                  width: `${Math.min(100, (eligible / target) * 100)}%`,
                }}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function LocationTable({
  game: s,
  locked,
  inspect,
  move,
}: {
  game: GameState;
  locked: boolean;
  inspect: (code: string) => void;
  move: (code: string) => void;
}) {
  const [narrow, setNarrow] = useState(
    () => window.matchMedia("(max-width: 960px)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(max-width: 960px)");
    const update = () => setNarrow(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const [view, setView] = useState<"map" | "list" | null>(null);
  const near = availableConnections(s);
  const roster = party(s);
  const active = s.locations.filter((l) => l.active);
  const opening = active.length === 1;
  const list = !opening && (view ?? (narrow ? "list" : "map")) === "list";
  const free = quadMoveAvailable(s);
  const cost = free ? "Free" : "1 action";
  const routes = !locked ? near.filter((to) => !canAct(s, "move", to)) : [];
  const positions = SCENARIO.map[s.act <= 2 ? "early" : "late"];
  const pos = (code: string): [number, number] => {
    if (active.length === 1) return [50, 50];
    if (narrow && s.act === 2)
      return SCENARIO.map.narrowEarly[code] || [50, 50];
    if (narrow && s.act >= 3) return SCENARIO.map.narrowLate[code] || [50, 50];
    return positions[code] || [50, 50];
  };
  return (
    <section
      className={`location-board campus act-${s.act} ${opening ? "campus-room" : list ? "campus-list" : "campus-graph"}`}
      aria-label="Location map"
    >
      <header className="campus-header">
        <MapPin size={16} weight="duotone" aria-hidden="true" />
        <strong>Miskatonic University</strong>
        {!opening && (
          <>
            <span className="campus-count">
              {active.filter((l) => l.revealed).length} / {active.length}{" "}
              explored
            </span>
            <div
              className="campus-views"
              role="group"
              aria-label="Location view"
            >
              <button
                aria-pressed={!list}
                onClick={() => setView("map")}
                aria-label="Map view"
                title="Map view"
              >
                <MapTrifold size={16} aria-hidden="true" />
                <span>Map</span>
              </button>
              <button
                aria-pressed={list}
                onClick={() => setView("list")}
                aria-label="List view"
                title="List view"
              >
                <List size={16} aria-hidden="true" />
                <span>List</span>
              </button>
            </div>
          </>
        )}
      </header>
      <div className="map-stage">
        {!opening && !list && (
          <svg
            className="map-lines"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {active.flatMap((l) =>
              (CONNECTIONS[l.code] || [])
                .filter(
                  (code) =>
                    code > l.code && active.some((x) => x.code === code),
                )
                .map((code) => (
                  <line
                    key={l.code + code}
                    className={
                      l.code === s.player.location || code === s.player.location
                        ? "nearby"
                        : ""
                    }
                    x1={pos(l.code)[0]}
                    y1={pos(l.code)[1]}
                    x2={pos(code)[0]}
                    y2={pos(code)[1]}
                  />
                )),
            )}
          </svg>
        )}
        {active.map((l) => {
          const here = roster.filter(
            (p) => p.status === "active" && p.location === l.code,
          );
          const enemies = s.enemies.filter((e) => e.location === l.code);
          const canMove = routes.includes(l.code);
          const moveOnCard = canMove && !list;
          const current = l.code === s.player.location;
          const waypoint =
            list && !current && !near.includes(l.code)
              ? campusRoute(s, l.code)[0]
              : null;
          const place = card(l.code);
          const shroud = Math.max(0, (place.shroud || 0) - l.reduction);
          const moveTitle = `Move to ${place.name} · ${cost}`;
          return (
            <div
              key={l.code}
              data-motion-target={`location-${l.code}`}
              aria-label={place.name}
              role="group"
              className={`map-location ${current ? "current" : ""} ${l.revealed ? "revealed" : "unrevealed"} ${l.fire ? "burning" : ""} ${canMove ? "connected" : ""}`}
              style={
                list || opening
                  ? undefined
                  : { left: `${pos(l.code)[0]}%`, top: `${pos(l.code)[1]}%` }
              }
            >
              {current && !list && !opening && (
                <span className="you-marker">
                  <MapPin size={10} weight="fill" /> YOUR LOCATION
                </span>
              )}
              <button
                className="location-card physical-card"
                data-guide-target={moveOnCard ? `move-${l.code}` : undefined}
                onClick={() =>
                  moveOnCard ? move(l.code) : l.revealed && inspect(l.code)
                }
                disabled={!moveOnCard && !l.revealed}
                aria-label={`${moveOnCard ? "Move to" : l.revealed ? "Inspect" : "Unexplored"} ${place.name}`}
                title={moveOnCard ? moveTitle : place.name}
              >
                <TableCard code={l.code} back={!l.revealed} />
                {moveOnCard && (
                  <span className="campus-move-tag">
                    Move <ArrowRight size={13} />
                  </span>
                )}
              </button>
              <div className="campus-tokens">
                <div className="location-counters">
                  {!list && l.revealed && (
                    <TableToken
                      kind="clue"
                      value={l.clues}
                      label={`${l.clues} clues at ${card(l.code).name}`}
                    />
                  )}
                  {l.fire && (
                    <span
                      className="table-fire"
                      title={
                        l.extraFire
                          ? `On fire · ${1 + l.extraFire} copies of Fire!`
                          : "On fire"
                      }
                      aria-label={
                        l.extraFire
                          ? `On fire, ${1 + l.extraFire} copies of Fire!`
                          : "On fire"
                      }
                    >
                      <Fire size={19} weight="fill" />
                      {!!l.extraFire && <b>×{1 + l.extraFire}</b>}
                    </span>
                  )}
                  {l.attached?.map((x) => (
                    <span
                      key={x.id}
                      className={`table-attachment ${x.exhausted ? "spent" : ""}`}
                      data-preview-code={x.code}
                      tabIndex={0}
                      title={`${card(x.code).name}${x.exhausted ? " · exhausted" : ""}`}
                      aria-label={`${card(x.code).name} attached to ${card(l.code).name}${x.exhausted ? ", exhausted" : ""}`}
                    >
                      {card(x.code).name.slice(0, 1)}
                    </span>
                  ))}
                </div>
                <div className="location-pawns">
                  {here.map((p) => (
                    <span
                      key={p.code}
                      data-preview-code={p.code}
                      tabIndex={0}
                      data-motion-target={`pawn-${p.code}`}
                      className={`mini-investigator ${card(p.code).faction_code} ${p.turnEnded ? "spent" : ""}`}
                      title={`${card(p.code).name}${p.turnEnded ? " · turn complete" : ""}`}
                      aria-label={`${card(p.code).name} at ${card(l.code).name}`}
                      style={{ backgroundImage: `url(${CARD_ART[p.code]})` }}
                    >
                      <small>
                        {card(p.code)
                          .name.split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </small>
                    </span>
                  ))}
                </div>
                <div
                  className="location-enemies"
                  aria-label={`Enemies at ${card(l.code).name}`}
                >
                  {enemies.map((enemy) => (
                    <button
                      key={enemy.id}
                      className={`enemy-miniature ${enemy.exhausted ? "exhausted" : ""} ${enemy.engaged ? "engaged" : ""}`}
                      data-motion-target={`enemy-token-${enemy.id}`}
                      data-preview-code={enemy.code}
                      onClick={() => inspect(enemy.code)}
                      aria-label={`Inspect ${card(enemy.code).name} at ${card(l.code).name}`}
                    >
                      <img src={thumbArt(CARD_ART[enemy.code])} alt="" />
                      <span>
                        {enemy.exhausted
                          ? "Z"
                          : enemy.damage
                            ? `−${enemy.damage}`
                            : "!"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="campus-info">
                {opening && <span className="campus-here">Your location</span>}
                <div className="location-caption">
                  <h3>{place.name}</h3>
                  {l.revealed && (
                    <button
                      className="location-inspect"
                      onClick={() => inspect(l.code)}
                      title={`Read ${place.name}`}
                      aria-label={`Read ${place.name}`}
                    >
                      <Eye size={15} />
                      {opening && "Read card"}
                    </button>
                  )}
                </div>
                {opening && l.revealed && place.flavor && (
                  <p className="campus-flavor">{plain(place.flavor)}</p>
                )}
                <div className="location-meta">
                  <span>{l.revealed ? `Shroud ${shroud}` : "Unexplored"}</span>
                  {(opening || list) && l.revealed && (
                    <span>
                      {l.clues} {l.clues === 1 ? "clue" : "clues"}
                    </span>
                  )}
                  {enemies.length > 0 && (
                    <span className="map-enemy-count">
                      <Skull size={11} />
                      {enemies.length}
                    </span>
                  )}
                </div>
              </div>
              {list && (
                <div className="campus-route">
                  {canMove ? (
                    <button
                      data-guide-target={`move-${l.code}`}
                      onClick={() => move(l.code)}
                      aria-label={`Move to ${place.name}`}
                      title={moveTitle}
                    >
                      <span>
                        Move <ArrowRight size={13} />
                      </span>
                      <small>{cost}</small>
                    </button>
                  ) : current ? (
                    <strong>
                      <MapPin size={13} weight="fill" />
                      Here
                    </strong>
                  ) : waypoint ? (
                    <>Via {card(waypoint).name}</>
                  ) : (
                    "Connected"
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!opening && !list && (
        <div className="campus-legend">
          <span>
            {routes.length ? (
              <>
                <ArrowRight size={14} /> Move · {cost}
              </>
            ) : (
              "Connected locations"
            )}
          </span>
          <span>
            <Eye size={15} /> Read card
          </span>
        </div>
      )}
    </section>
  );
}

function CardBack({ encounter = false }: { encounter?: boolean }) {
  const [failed, setFailed] = useState(false);
  const kind = encounter ? "encounter" : "player";
  return (
    <span className={`table-card-back ${kind}-back`} data-preview-back={kind}>
      {!failed ? (
        <img
          src={CARD_BACKS[kind]}
          alt={`${encounter ? "Encounter" : "Player"} card back`}
          onError={() => setFailed(true)}
        />
      ) : (
        <>
          <StarFour size={40} weight="thin" />
          <span className="back-wordmark">ARKHAM HORROR</span>
        </>
      )}
    </span>
  );
}

export function SupplyTray({
  game: s,
  inspect,
}: {
  game: GameState;
  inspect: (code: string) => void;
}) {
  const [view, setView] = useState<"encounter" | "bag" | "victory" | null>(
    null,
  );
  const top = s.encounterDiscard.at(-1);
  const hard = s.difficulty === "hard" || s.difficulty === "expert";
  return (
    <aside className="supply-tray" aria-label="Encounter deck and chaos bag">
      <div className="table-zone-label">
        <Stack size={13} /> THE MYTHOS
      </div>
      <div className="encounter-piles">
        <button
          className="deck-pile"
          data-motion-target="encounter-deck"
          onClick={() => setView("encounter")}
          aria-label="Encounter deck and discard"
        >
          <CardBack encounter />
          <span className="pile-count">{s.encounterDeck.length}</span>
          <span className="deck-caption">Encounter deck</span>
        </button>
        <button
          className={`discard-pile ${top ? "has-cards" : ""}`}
          onClick={() => setView("encounter")}
          aria-label={`Encounter discard · ${s.encounterDiscard.length} cards`}
          data-motion-target="encounter-discard"
        >
          <span className="discard-face">
            {top ? (
              <TableCard code={top} />
            ) : (
              <>
                <Stack size={24} weight="thin" />
                <small>DISCARD</small>
              </>
            )}
          </span>
          <span className="deck-caption">
            Discard · {s.encounterDiscard.length}
          </span>
        </button>
      </div>
      <button
        className="chaos-bag-button"
        onClick={() => setView("bag")}
        aria-label="Inspect chaos bag"
      >
        <span className="bag-illustration">
          <StarFour size={27} weight="thin" />
        </span>
        <span>
          <strong>Chaos bag</strong>
          <small>
            {s.bag.length} tokens · {s.difficulty}
          </small>
        </span>
      </button>
      <button
        className="victory-button"
        data-motion-target="victory-display"
        onClick={() => setView("victory")}
      >
        <StarFour size={13} /> Victory display <b>{s.victory.length}</b>
      </button>
      {view && (
        <Modal
          title={
            view === "bag"
              ? "Chaos bag"
              : view === "victory"
                ? "Victory display"
                : "Encounter deck and discard"
          }
          onClose={() => setView(null)}
          compact
        >
          <div className="modal-intro">
            <div className="eyebrow">Spreading Flames · {s.difficulty}</div>
            <h2>
              {view === "bag"
                ? "The chaos bag"
                : view === "victory"
                  ? "Victory display"
                  : "The encounter deck"}
            </h2>
            <p>
              {view === "bag"
                ? "The bag is public. Draw a token when a skill test asks you to."
                : view === "victory"
                  ? "Cards earned during this scenario."
                  : `${s.encounterDeck.length} cards remain facedown. The discard pile is public.`}
            </p>
          </div>
          {view === "bag" ? (
            <>
              <div className="bag-token-list">
                {s.bag.map((token, i) => (
                  <Token token={token} key={`${token}-${i}`} />
                ))}
              </div>
              <div className="bag-reference">
                <TableCard code="12105" back={hard} />
                <div>
                  <h3>
                    {hard ? "Hard / Expert" : "Easy / Standard"} · what the
                    symbols mean
                  </h3>
                  <ul className="bag-reference-rules">
                    {(["skull", "tablet", "elder_thing"] as const).map(
                      (token) => (
                        <li key={token}>
                          <Token token={token} size={26} />
                          <span>
                            {chaosSymbolRule(
                              hard
                                ? card("12105").back_text
                                : card("12105").text,
                              token,
                            )}
                            {token === "skull" && (
                              <em> Now −{s.act + (hard ? 1 : 0)}.</em>
                            )}
                          </span>
                        </li>
                      ),
                    )}
                    <li>
                      <Token token="auto_fail" size={26} />
                      <span>
                        Automatically fail the test, whatever your skill value.
                      </span>
                    </li>
                    <li>
                      <Token token="elder_sign" size={26} />
                      <span>
                        {card(s.player.code).name}:{" "}
                        {plain(
                          card(s.player.code).text?.split(
                            "[elder_sign] effect: ",
                          )[1],
                        )}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </>
          ) : (
            <div className="public-pile-list">
              {(view === "victory"
                ? s.victory
                : [...s.encounterDiscard].reverse()
              ).map((code, i) => (
                <CardFace
                  key={`${code}-${i}`}
                  c={card(code)}
                  compact
                  onClick={() => inspect(code)}
                />
              ))}
              {(view === "victory"
                ? !s.victory.length
                : !s.encounterDiscard.length) && (
                <p className="empty-pile-note">No cards here yet.</p>
              )}
            </div>
          )}
        </Modal>
      )}
    </aside>
  );
}

export function InvestigatorMat({
  game: s,
  inspect,
  openDeck,
  children,
}: {
  game: GameState;
  inspect: (code: string, assetId?: string) => void;
  openDeck: () => void;
  children?: ReactNode;
}) {
  const p = s.player;
  const top = p.discard.at(-1);
  // Attachments are shown with the card they are attached to: an upgrade
  // under its Firearm, Restrained beside the enemy it holds.
  const assets = p.assets.filter((a) => !a.attachedTo);
  const onEnemies = p.assets.flatMap((a) => {
    const enemy = s.enemies.find((e) => e.id === a.attachedTo);
    return enemy ? [{ attachment: a, enemy }] : [];
  });
  return (
    <section
      className={`investigator-panel investigator-mat ${card(p.code).faction_code}`}
      aria-label={`${card(p.code).name}'s play area`}
    >
      <div className="investigator-identity">
        <div className="mat-heading">
          <span className="table-zone-label">YOUR INVESTIGATOR</span>
          <span>{card(p.code).faction_code}</span>
        </div>
        <HoverPreview code={p.code}>
          <button
            className="investigator-card physical-card landscape-card"
            onClick={() => inspect(p.code)}
            aria-label={`Inspect ${card(p.code).name}`}
          >
            <TableCard code={p.code} />
          </button>
        </HoverPreview>
        <SkillStats
          values={(
            ["willpower", "intellect", "combat", "agility"] as const
          ).map((k) => stats(s, k))}
        />
        <div className="investigator-token-pool">
          <div>
            <TableToken
              kind="damage"
              motionTarget={`damage-${p.code}`}
              value={p.damage}
              label={`${p.damage} damage; ${Math.max(0, health(s) - p.damage)} of ${health(s)} health remaining`}
            />
            <small>
              Damage{" "}
              <b>
                {p.damage}/{health(s)}
              </b>
            </small>
          </div>
          <div>
            <TableToken
              kind="horror"
              motionTarget={`horror-${p.code}`}
              value={p.horror}
              label={`${p.horror} horror; ${Math.max(0, sanity(s) - p.horror)} of ${sanity(s)} sanity remaining`}
            />
            <small>
              Horror{" "}
              <b>
                {p.horror}/{sanity(s)}
              </b>
            </small>
          </div>
          <div>
            <TableToken
              kind="resource"
              motionTarget={`resource-${p.code}`}
              value={p.resources}
              label={`${p.resources} resources`}
            />
            <small>Resources</small>
          </div>
          <div>
            <TableToken
              kind="clue"
              motionTarget={`clue-${p.code}`}
              value={p.clues}
              label={`${p.clues} clues`}
            />
            <small>Clues</small>
          </div>
          {!!p.doom && (
            <div>
              <TableToken
                kind="doom"
                value={p.doom}
                label={`${p.doom} doom on ${card(p.code).name}`}
              />
              <small>Doom</small>
            </div>
          )}
        </div>
      </div>
      <div className="mat-assets">
        <section className="assets-section">
          <div className="zone-heading">
            <h3>
              Assets in play <span>{assets.length}</span>
            </h3>
            <small className="exhaustion-note">
              <ArrowRight size={13} aria-hidden="true" /> Turn sideways when
              exhausted
            </small>
          </div>
          <div className="asset-row">
            {assets.map((asset) => (
              <div
                key={asset.id}
                data-motion-target={`card-${asset.id}`}
                data-preview-asset-id={asset.id}
                className={`table-asset ${asset.exhausted ? "exhausted" : ""}`}
              >
                <HoverPreview code={asset.code}>
                  <CardFace
                    c={card(asset.code)}
                    compact
                    onClick={() => inspect(asset.code, asset.id)}
                  />
                </HoverPreview>
                <div className="asset-counters">
                  {(asset.uses > 0 || usesKind(asset.code) === "ammo") && (
                    <span
                      className="uses-counter"
                      data-motion-target={`uses-${asset.id}`}
                      title={`${asset.uses} ${usesKind(asset.code) || "uses"}`}
                    >
                      <Coins size={10} />
                      {asset.uses} {usesKind(asset.code) || "uses"}
                    </span>
                  )}
                  {asset.sealed && (
                    <span
                      className="uses-counter sealed-token"
                      title={`Sealed token: ${asset.sealed.replaceAll("_", " ")}`}
                    >
                      Sealed <Token token={asset.sealed} size={16} />
                    </span>
                  )}
                  {asset.damage > 0 && (
                    <TableToken kind="damage" value={asset.damage} />
                  )}
                  {asset.horror > 0 && (
                    <TableToken kind="horror" value={asset.horror} />
                  )}
                  {!!asset.doom && (
                    <TableToken
                      kind="doom"
                      value={asset.doom}
                      label={`${asset.doom} doom on ${card(asset.code).name}`}
                    />
                  )}
                </div>
                <span className="asset-name">{card(asset.code).name}</span>
                {INVESTIGATION_ABILITIES[asset.code] && (
                  <button
                    className="asset-ability-trigger"
                    aria-label={`Choose ${card(asset.code).name} ability`}
                    onClick={() => inspect(asset.code, asset.id)}
                  >
                    Investigate · choose ability
                    <small>{investigationAbilityStatus(asset)}</small>
                  </button>
                )}
                {asset.exhausted && (
                  <span className="asset-exhausted-label">EXHAUSTED</span>
                )}
                {p.assets
                  .filter((x) => x.attachedTo === asset.id)
                  .map((x) => (
                    <HoverPreview key={x.id} code={x.code}>
                      <button
                        className={`asset-attachment ${x.exhausted ? "exhausted" : ""}`}
                        data-motion-target={`card-${x.id}`}
                        aria-label={`${card(x.code).name}, attached to ${card(asset.code).name}${x.exhausted ? ", exhausted" : ""}`}
                        onClick={() => inspect(x.code)}
                      >
                        <LinkSimple size={12} aria-hidden="true" />
                        {card(x.code).name}
                        {x.exhausted && <small>Exhausted</small>}
                      </button>
                    </HoverPreview>
                  ))}
              </div>
            ))}
            {!assets.length && (
              <div className="empty-assets">
                <div className="equipment-etching" aria-hidden="true">
                  <span>
                    <StarFour size={23} weight="thin" />
                  </span>
                  <span>
                    <HandFist size={29} weight="thin" />
                  </span>
                  <span>
                    <MagnifyingGlass size={23} weight="thin" />
                  </span>
                </div>
                <div className="equipment-caption">
                  <strong>Ready your equipment</strong>
                  <small>Play an asset from your hand</small>
                </div>
              </div>
            )}
          </div>
        </section>
        {onEnemies.length > 0 && (
          <section
            className="enemy-attachments"
            aria-label="Your cards attached to enemies"
          >
            <div className="table-zone-label">
              <LinkSimple size={12} /> ATTACHED TO ENEMIES
            </div>
            <div>
              {onEnemies.map(({ attachment, enemy }) => (
                <HoverPreview key={attachment.id} code={attachment.code}>
                  <button
                    data-motion-target={`card-${attachment.id}`}
                    onClick={() => inspect(attachment.code)}
                  >
                    <LinkSimple size={13} aria-hidden="true" />
                    {card(attachment.code).name}
                    <small>on {card(enemy.code).name}</small>
                    <Eye size={12} />
                  </button>
                </HoverPreview>
              ))}
            </div>
          </section>
        )}
        {p.threats.length > 0 && (
          <section className="personal-threats" aria-label="Threat area">
            <div className="table-zone-label">
              <Skull size={12} /> IN YOUR THREAT AREA
            </div>
            <div>
              {p.threats.map((code, i) => (
                <HoverPreview key={`${code}-${i}`} code={code}>
                  <button onClick={() => inspect(code)}>
                    <Skull size={13} />
                    {card(code).name}
                    {/* In Harm's Way is discarded at 3 damage; the count is
                        public and decides whether another attack is worth it. */}
                    {code === "60253" && (
                      <small
                        aria-label={`${Number(p.flags.game_web || 0)} of 4 horror on this card`}
                      >
                        {Number(p.flags.game_web || 0)}/4 horror
                      </small>
                    )}
                    {code === "12003" && (
                      <small
                        aria-label={`${Number(p.flags.game_harmsWay || 0)} of 3 damage on this card`}
                      >
                        {Number(p.flags.game_harmsWay || 0)}/3 damage
                      </small>
                    )}
                    <Eye size={12} />
                  </button>
                </HoverPreview>
              ))}
            </div>
          </section>
        )}
        {children}
      </div>
      <div className="player-piles">
        <div className="table-zone-label">YOUR CARDS</div>
        <div className="player-pile-row">
          <button
            className="deck-pile"
            onClick={openDeck}
            data-motion-target={`player-deck-${p.code}`}
            aria-label="Inspect your deck and discard"
          >
            <CardBack />
            <span className="pile-count">{p.deck.length}</span>
            <span className="deck-caption">Draw pile</span>
          </button>
          <button
            className={`discard-pile ${top ? "has-cards" : ""}`}
            onClick={openDeck}
            aria-label={`Your discard · ${p.discard.length} cards`}
            data-motion-target={`player-discard-${p.code}`}
          >
            <span className="discard-face">
              {top ? (
                <TableCard code={top.code} />
              ) : (
                <>
                  <Stack size={21} weight="thin" />
                  <small>DISCARD</small>
                </>
              )}
            </span>
            <span className="deck-caption">Discard · {p.discard.length}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
