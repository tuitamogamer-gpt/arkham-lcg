import { useEffect, useState, type ReactNode } from "react";
import { enemyDoom, locationDoom } from "../game/doom";
import { parisDoom } from "../game/phantom";
import { pathName } from "../game/whereDoomAwaits";
import {
  firstSide,
  secondSide,
  riseIsAct,
  isHastur,
  stories,
} from "../game/carcosaShores";
import { riseDoom, riseThreshold } from "../game/blackStarsRise";
import { allyBlanked } from "../game/dunwichEncounters";
import { EXPRESS } from "../game/dunwichTrain";
import { atSpace, dimensionPrinting } from "../game/lostBoard";
import { extents } from "../game/catacombBoard";
import { oathEntry } from "../game/unspeakableOath";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CloudRain,
  Coins,
  Eye,
  Fire,
  HandFist,
  Heart,
  LinkSimple,
  LockSimple,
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
  LOCATION_ART,
  plain,
  thumbArt,
} from "../game/data";
import {
  availableConnections,
  effectiveShroud,
  entryClues,
  movementBlocked,
  movementTax,
  engagedWith,
  canAct,
  groupClues,
  eliteProgress,
  testTokenModifier,
  health,
  party,
  partySize,
  quadMoveAvailable,
  enemyFight,
  enemyHealth,
  sanity,
  stats,
  totalDoom,
} from "../game/engine";
import type { GameState } from "../game/types";
import { campusRoute } from "../game/turnGuide";
import { usesKind } from "../game/cards";
import {
  scenarioFor,
  agendaCode,
  actCode,
  ritualAwake,
  mapPosition,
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
  if ((!src || failed) && c.type_code === "location" && back) {
    return (
      <span
        className="unexplored-print"
        data-preview-code={code}
        data-preview-face="back"
      >
        <MapTrifold size={22} weight="duotone" aria-hidden="true" />
        <span>{c.back_name || c.name}</span>
      </span>
    );
  }
  return src && !failed ? (
    <img
      onError={() => setFailed(true)}
      className="table-card-image"
      data-preview-code={code}
      data-preview-face={back ? "back" : "front"}
      src={src}
      decoding="async"
      alt={`${back && c.type_code === "location" ? c.back_name || c.name : c.name}${faces ? (back ? " · unrevealed" : " · revealed") : back ? " · reverse face" : ""}`}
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

import { DEV, devourerAwake } from "../game/devourer";

export function ScenarioTray({
  game: s,
  objective,
  inspect,
}: {
  game: GameState;
  objective: string;
  inspect: (code: string) => void;
}) {
  const scenario = scenarioFor(s);
  const rule = scenario.actClueCost[s.act];
  const boss = s.dim && s.enemies.find((en) => isHastur(en.code));
  // Only investigators present at the library can contribute in Act III.
  const clues = groupClues(s);
  const eligible = rule?.at ? groupClues(s, rule.at) : clues;
  const target = rule
    ? (rule.fixed ?? rule.perInvestigator * partySize(s))
    : null;
  const first = s.rise ? firstSide(s) : undefined;
  const second = s.rise ? secondSide(s) : undefined;
  const shared = totalDoom(s) - s.doom;
  const doom = first ? riseDoom(s, first) + shared : parisDoom(s);
  const otherAgenda = second && !riseIsAct(s, second) ? second : undefined;
  const onEnemies = enemyDoom(s);
  const onLocations = locationDoom(s);
  const limit = agendaDoomLimit(s.agenda, s.scenarioId);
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
          <span>
            AGENDA {s.agenda}
            {first} / {scenario.agendas.length}
          </span>
          <span>THE THREAT</span>
        </div>
        <HoverPreview code={agendaCode(s)}>
          <button
            className="story-card agenda-card physical-card landscape-card"
            data-motion-target="agenda"
            onClick={() => inspect(agendaCode(s))}
            aria-label={`Inspect agenda: ${card(agendaCode(s)).name}`}
          >
            <TableCard code={agendaCode(s)} />
          </button>
        </HoverPreview>
        <div
          className={`story-progress doom-progress ${doom >= limit - 1 ? "doom-alert" : ""}`}
        >
          <TableToken
            kind="doom"
            motionTarget="doom"
            value={doom}
            label={`${doom} doom in play; ${first ? riseDoom(s, first) : s.doom} on the agenda`}
          />
          <span className="story-progress-copy">
            <strong>
              {limit
                ? `${doom} / ${limit}`
                : devourerAwake(s)
                  ? "Final"
                  : "1 damage"}
            </strong>{" "}
            <small>
              {limit ? "doom" : devourerAwake(s) ? "agenda" : "per doom"}
            </small>
          </span>
          <div className="doom-pips" aria-hidden="true">
            {Array.from({ length: limit }, (_, i) => (
              <i key={i} className={i < doom ? "filled" : ""} />
            ))}
          </div>
        </div>
        {s.lights?.agenda && (
          <p className="doom-source-note">
            Light of Aforgomon · direct damage and horror
          </p>
        )}
        {first && !!shared && (
          <p className="doom-source-note">
            {riseDoom(s, first)} on this agenda · {shared} on other cards
          </p>
        )}
        {doom < s.doom && (
          <p className="doom-source-note">
            {s.doom} on the agenda · subtract {shared} elsewhere
          </p>
        )}
        {!first && doom > s.doom && (
          <p className="doom-source-note">
            {s.doom} on agenda · {doom - s.doom - onEnemies - onLocations} on
            player cards
            {onLocations ? ` · ${onLocations} on locations` : ""}
            {onEnemies ? ` · ${onEnemies} on enemies` : ""}
          </p>
        )}
      </div>
      <div className="story-pile">
        <div className="pile-heading">
          <span>
            {second
              ? `${otherAgenda ? "AGENDA" : "ACT"} ${s.act}${second} / 3`
              : devourerAwake(s) || ritualAwake(s)
                ? "SPECIAL AGENDA"
                : `ACT ${s.act} / ${scenario.acts.length}`}
          </span>
          <span>{otherAgenda ? "THE RITUAL" : "YOUR OBJECTIVE"}</span>
        </div>
        <HoverPreview code={actCode(s)}>
          <button
            className="story-card act-card physical-card landscape-card"
            data-motion-target="act"
            onClick={() => inspect(actCode(s))}
            aria-label={`Inspect ${otherAgenda ? "agenda" : "act"}: ${card(actCode(s)).name}`}
            title={objective}
          >
            <TableCard code={actCode(s)} />
          </button>
        </HoverPreview>
        {boss && (
          <button
            type="button"
            className="doom-source-note"
            data-preview-code={boss.code}
            onClick={() => inspect(boss.code)}
          >
            Hastur · {boss.damage}/{enemyHealth(s, boss)} damage · fight{" "}
            {enemyFight(s, boss)} · {boss.exhausted ? "exhausted" : "ready"}
            {s.dim?.secret ? " · secret known" : ""}
          </button>
        )}
        {s.lights?.act && (
          <p className="doom-source-note">
            Light of Aforgomon · direct damage and horror
          </p>
        )}
        {s.underAct && (
          <p className="doom-source-note">
            {eliteProgress(s)} / 6 Elite enemies resolved · {s.underAct.length}{" "}
            leads
          </p>
        )}
        {otherAgenda ? (
          <div
            className={`story-progress doom-progress ${riseDoom(s, otherAgenda) + shared >= riseThreshold(s, otherAgenda) - 1 ? "doom-alert" : ""}`}
          >
            <TableToken
              kind="doom"
              value={riseDoom(s, otherAgenda) + shared}
              label={`${riseDoom(s, otherAgenda)} on this agenda and ${shared} shared doom`}
            />
            <span className="story-progress-copy">
              <strong>
                {riseDoom(s, otherAgenda) + shared} /{" "}
                {riseThreshold(s, otherAgenda)}
              </strong>{" "}
              <small>doom</small>
            </span>
            <span className="story-progress-copy">
              <strong>{clues}</strong> <small>group clues</small>
            </span>
          </div>
        ) : (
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
              <small>
                {rule?.at ? `at ${card(rule.at).name}` : "group clues"}
              </small>
            </span>
            {target !== null && (
              <div
                className="clue-meter"
                role="meter"
                aria-label={
                  rule.at
                    ? `Group clues at ${card(rule.at).name}`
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
        )}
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
  const grid = !list && !opening && s.catacombs ? extents(s) : undefined;
  const free = quadMoveAvailable(s);
  const movePrice = (target: string) => {
    const n = (free ? 0 : 1) + movementTax(s, target);
    const clues = entryClues(s, target) + oathEntry(s, target);
    const actions = n ? `${n} action${n === 1 ? "" : "s"}` : "";
    return (
      [actions, clues && `${clues} clue${clues === 1 ? "" : "s"}`]
        .filter(Boolean)
        .join(" + ") || "Free"
    );
  };
  const routes = !locked ? near.filter((to) => !canAct(s, "move", to)) : [];
  const pos = (code: string): [number, number] =>
    opening ? [50, 50] : mapPosition(s, code, narrow);
  return (
    <section
      className={`location-board campus ${s.scenarioId === "01104" ? "gathering" : ""} ${active.length > 5 || s.museum || s.scenarioId === DEV.scenario ? "many-locations" : ""} act-${s.act} ${opening ? "campus-room" : list ? "campus-list" : "campus-graph"}`}
      aria-label="Location map"
      style={
        grid
          ? { overflow: "auto", minHeight: Math.max(560, grid.rows * 180 + 96) }
          : undefined
      }
    >
      <header className="campus-header">
        <MapPin size={16} weight="duotone" aria-hidden="true" />
        <strong>
          {s.scenarioId === "12133"
            ? "Arkham"
            : s.scenarioId === "12168"
              ? "Arkham Sewers"
              : scenarioFor(s).code === "12105"
                ? "Miskatonic University"
                : scenarioFor(s).name}
        </strong>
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
      <div
        className="map-stage"
        style={grid ? { minWidth: grid.columns * 135 } : undefined}
      >
        {!opening && !list && (
          <svg
            className="map-lines"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {active.flatMap((l) =>
              availableConnections(s, l.code)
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
          const printed = card(l.code);
          const tunnels = [
            "Sewer Tunnels",
            "Arkham Woods",
            "Exhibit Hall",
            "Patient Confinement",
            "Asylum Halls",
          ].includes(printed.name);
          const place =
            s.scenarioId === "02274"
              ? { ...printed, name: pathName(s, l.code) }
              : s.scenarioId === EXPRESS.scenario
                ? {
                    ...printed,
                    name: `${s.locations.indexOf(l) + 1} · ${l.revealed || s.locations.indexOf(l) === 6 ? printed.name : "Train Car"}`,
                  }
                : s.catacombs
                  ? {
                      ...printed,
                      name:
                        (l.revealed || s.catacombs.seen.includes(l.code)
                          ? printed.name
                          : "Catacombs") +
                        " · " +
                        (Object.keys(s.catacombs.grid).indexOf(l.code) + 1),
                    }
                  : atSpace(s) &&
                      active.some(
                        (site) =>
                          site.code !== l.code &&
                          dimensionPrinting(site.code) === printed.code,
                      )
                    ? {
                        ...printed,
                        name:
                          printed.name + " " + (l.code.split(".")[1] || "1"),
                      }
                    : s.scenarioId === "03043" &&
                        !l.revealed &&
                        printed.back_name
                      ? {
                          ...printed,
                          name:
                            printed.back_name +
                            " " +
                            (active
                              .filter(
                                (site) =>
                                  card(site.code).back_name ===
                                  printed.back_name,
                              )
                              .indexOf(l) +
                              1),
                        }
                      : tunnels
                        ? {
                            ...printed,
                            name: l.revealed
                              ? printed.subname!
                              : `${printed.name} ${active.filter((site) => card(site.code).name === printed.name).indexOf(l) + 1}`,
                          }
                        : printed;
          const shroud =
            effectiveShroud(l) + (l.code === "03175" ? s.player.horror : 0);
          const cost = movePrice(l.code);
          const blocked =
            near.includes(l.code) && movementBlocked(s, l.code, free ? 0 : 1);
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
                  moveOnCard
                    ? move(l.code)
                    : l.revealed && inspect(printed.code)
                }
                disabled={!moveOnCard && !l.revealed}
                aria-label={`${moveOnCard ? "Move to" : l.revealed ? "Inspect" : "Unexplored"} ${place.name}`}
                title={moveOnCard ? moveTitle : blocked || place.name}
              >
                <TableCard code={printed.code} back={!l.revealed} />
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
                      style={
                        CARD_ART[p.code]
                          ? { backgroundImage: `url(${CARD_ART[p.code]})` }
                          : undefined
                      }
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
                      className={`enemy-miniature ${enemy.exhausted ? "exhausted" : ""} ${party(s).some((p) => p.status === "active" && engagedWith(enemy, p)) ? "engaged" : ""}`}
                      data-motion-target={`enemy-token-${enemy.id}`}
                      data-preview-code={enemy.code}
                      onClick={() => inspect(enemy.code)}
                      aria-label={`Inspect ${card(enemy.code).name} at ${card(l.code).name}${enemy.doom ? ` · ${enemy.doom} doom` : ""}`}
                    >
                      {CARD_ART[enemy.code] ? (
                        <img src={thumbArt(CARD_ART[enemy.code])} alt="" />
                      ) : (
                        <Skull size={18} aria-hidden="true" />
                      )}
                      <span>
                        {enemy.doom ? (
                          <Skull size={12} weight="fill" />
                        ) : enemy.exhausted ? (
                          "Z"
                        ) : enemy.damage ? (
                          `−${enemy.damage}`
                        ) : (
                          "!"
                        )}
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
                      onClick={() => inspect(printed.code)}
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
                  {!!l.doom && (
                    <span title="Counts toward the current agenda">
                      <Skull size={13} weight="fill" /> {l.doom} doom
                    </span>
                  )}
                  {!!l.spires && (
                    <span data-preview-code="03091" tabIndex={0}>
                      Spires ×{l.spires}
                    </span>
                  )}
                  {s.dim?.spent.includes(l.code) && (
                    <span data-preview-code={stories[l.code]} tabIndex={0}>
                      Story resolved
                    </span>
                  )}
                  {!!l.torments && (
                    <span data-preview-code="03094" tabIndex={0}>
                      Torment ×{l.torments}
                    </span>
                  )}
                  {!!l.ooze && (
                    <span data-preview-code="03101" tabIndex={0}>
                      Ooze +{l.ooze}
                    </span>
                  )}
                  {!!l.horror && (
                    <span title="Horror on this location">
                      <Skull size={13} weight="fill" /> {l.horror} horror
                    </span>
                  )}
                  {l.pit && (
                    <span title="Take 3 damage here at the end of this round">
                      The Pit Below
                    </span>
                  )}
                  {!!l.passengers && (
                    <span
                      title="Helpless Passenger · Parley to rescue"
                      tabIndex={0}
                      data-preview-code={EXPRESS.passenger}
                    >
                      Passenger ×{l.passengers}
                    </span>
                  )}
                  {s.underLocations?.[l.code] && (
                    <span
                      title="A facedown encounter is beneath this location"
                      aria-label="Facedown card"
                    >
                      <Stack size={13} />1
                    </span>
                  )}
                  {l.lockedDoor && (
                    <span
                      title="Locked Door · cannot investigate"
                      aria-label="Locked Door · cannot investigate"
                      tabIndex={0}
                      data-preview-code="01174"
                    >
                      <LockSimple size={12} weight="fill" /> Locked
                    </span>
                  )}
                  {!!l.sordid && (
                    <span
                      title="Sordid and Silent · horror at round end"
                      tabIndex={0}
                      data-preview-code="02089"
                    >
                      Horror ×{l.sordid}
                    </span>
                  )}
                  {!!l.barriers && (
                    <span
                      title="Arcane Barrier · test willpower 4 to enter or leave"
                      tabIndex={0}
                      data-preview-code="02102"
                    >
                      Barrier ×{l.barriers}
                    </span>
                  )}
                  {l.jazz && (
                    <span
                      tabIndex={0}
                      title="Parley with Jazz Mulligan"
                      data-preview-code="02060"
                    >
                      Jazz
                    </span>
                  )}
                  {s.king?.guests
                    .filter((g) => g.at === l.code)
                    .map((g) => (
                      <span
                        key={g.code}
                        tabIndex={0}
                        data-preview-code={g.code}
                        title={card(g.code).name + " · " + g.clues + " clues"}
                      >
                        {card(g.code).name.split(" ")[0]} · {g.clues}
                      </span>
                    ))}
                  {s.echoes?.passage === l.code && (
                    <span data-preview-code="03141">Passageway · −1</span>
                  )}
                  {s.altar?.under[l.code] && (
                    <span title="Clear the clues here to draw the hidden card">
                      Hidden card
                    </span>
                  )}
                  {l.code === "02214" && (
                    <span title="Key to the Chamber">
                      {s.altar?.unlocked ? "Key attached" : "Locked"}
                    </span>
                  )}
                  {l.concoction && (
                    <span
                      tabIndex={0}
                      title="Alchemical Concoction"
                      data-preview-code="02059"
                    >
                      Concoction
                    </span>
                  )}
                  {l.fog && (
                    <span
                      title="Obscuring Fog · +2 shroud"
                      aria-label="Obscuring Fog · +2 shroud"
                      tabIndex={0}
                      data-preview-code="01168"
                    >
                      Fog +2
                    </span>
                  )}
                  {l.arcaneLock && (
                    <span
                      title="Arcane Lock · +1 action to enter or leave"
                      aria-label="Arcane Lock · +1 action to enter or leave"
                      tabIndex={0}
                      data-preview-code="12157"
                    >
                      <LockSimple size={12} weight="fill" />
                      +1
                    </span>
                  )}
                  {!!l.flashFloods && (
                    <span
                      title={`Flash Flood · +${4 * l.flashFloods} shroud this round`}
                      aria-label={`Flash Flood · +${4 * l.flashFloods} shroud this round`}
                      tabIndex={0}
                      data-preview-code="12159"
                    >
                      <CloudRain size={12} weight="fill" />+{4 * l.flashFloods}
                    </span>
                  )}
                  {!l.revealed && !!entryClues(s, l.code) && (
                    <span>{entryClues(s, l.code)} group clues</span>
                  )}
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
                  ) : blocked ? (
                    <span title={blocked}>Needs {cost}</span>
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
                <ArrowRight size={14} /> Move ·{" "}
                {new Set(routes.map(movePrice)).size === 1
                  ? movePrice(routes[0])
                  : "varies by location"}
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
            <div className="eyebrow">
              {scenarioFor(s).name} · {s.difficulty}
            </div>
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
                <TableCard code={scenarioFor(s).reference} back={hard} />
                <div>
                  <h3>
                    {hard ? "Hard / Expert" : "Easy / Standard"} · what the
                    symbols mean
                  </h3>
                  <ul className="bag-reference-rules">
                    {(["skull", "cultist", "tablet", "elder_thing"] as const)
                      .filter((token) => s.bag.includes(token))
                      .map((token) => (
                        <li key={token}>
                          <Token token={token} size={26} />
                          <span>
                            {chaosSymbolRule(
                              hard
                                ? card(scenarioFor(s).reference).back_text
                                : card(scenarioFor(s).reference).text,
                              token,
                            )}
                            {token === "skull" && (
                              <em>
                                {" "}
                                Now {testTokenModifier(s, token, s.player)}.
                              </em>
                            )}
                          </span>
                        </li>
                      ))}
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
                <span className="asset-name">
                  {card(asset.code).name}
                  {allyBlanked(p, asset.code) && " · blank"}
                </span>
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
        {["asset", "event", "skill"].map((type) =>
          p.flags[`languor_${type}`] ? (
            <small key={type} role="status">
              Languor · You cannot play or commit {type} cards this round.
            </small>
          ) : null,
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
                    {code === "01007" && (
                      <small>
                        {Number(p.flags.game_coverUp || 0)}/3 clues ·{" "}
                        {p.flags.game_coverUp
                          ? "1 mental trauma at game end"
                          : "resolved"}
                      </small>
                    )}
                    {code === "01009" && (
                      <small>
                        {Number(p.flags.game_bookHorror || 0)}/3 horror · elder
                        signs fail
                      </small>
                    )}
                    {code === "01011" && (
                      <small>
                        {Number(p.flags.game_hospitalPaid || 0)}/6 resources
                        {Number(p.flags.game_hospitalPaid || 0) < 6
                          ? " · −2 XP"
                          : " · paid"}
                      </small>
                    )}
                    {code === "01164" && (
                      <small>
                        {p.flags.frozenPaid
                          ? "Extra action paid"
                          : "+1 action for first move, fight or evade"}
                      </small>
                    )}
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
