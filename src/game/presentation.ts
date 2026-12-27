import { card, code } from "./data";
import { actCode, agendaCode, scenarioFor } from "./scenario";
import { riseDeck, riseIsAct } from "./carcosaShores";
import { isHidden } from "./carcosaEncounters";
import { totalDoom } from "./doom";
import { recordDiscoveries } from "./knowledge";
import type {
  Action,
  Effect,
  EventChange,
  GameState,
  VisibleEvent,
} from "./types";

// Pacing preference. "detailed" pauses on every recorded event, "smart" only
// on notable and critical ones, "fast" only on critical ones. Every event is
// recorded in the history regardless of the tempo.
export type Tempo = "detailed" | "smart" | "fast";
let tempo: Tempo = "detailed";
export function setTempo(value: Tempo) {
  tempo = value;
}
export function currentTempo() {
  return tempo;
}
export type Importance = "minor" | "notable" | "critical";
export function eventImportance(
  e: Pick<VisibleEvent, "title" | "story" | "encounter" | "changes" | "card">,
): Importance {
  if (
    e.story ||
    e.title === "Scenario resolution" ||
    e.title === "The agenda advances" ||
    e.title === "The story advances" ||
    /^(Investigator defeated|Deck exhausted|Investigator resigns)/.test(
      e.title,
    ) ||
    e.changes.some((c) => c.after === "defeated" || c.after === "resigned")
  )
    return "critical";
  if (e.encounter?.stage === "revealed") return "critical";
  if (/^(Enemy attack|Attack of opportunity|Retaliation)$/.test(e.title))
    return "critical";
  if (e.encounter?.stage === "resolving")
    return e.card && card(e.card)?.type_code === "enemy" ? "notable" : "minor";
  if (
    /^(Damage and horror resolved|Cards drawn and horror resolved|Fire damage|Fire spreads|Fire burns the enemies|Hunter moves|Doom placed|Investigator defeated)$/.test(
      e.title,
    ) ||
    /^Mythos · Round/.test(e.title)
  )
    return "notable";
  if (
    e.title === "Enemy damaged" &&
    e.changes.some((c) =>
      ["Victory display", "Encounter discard", "Leaves play"].includes(c.after),
    )
  )
    return "notable";
  return "minor";
}
export function pausesAt(importance: Importance) {
  return (
    tempo === "detailed" ||
    importance === "critical" ||
    (tempo === "smart" && importance === "notable")
  );
}

// Only public information belongs in the chronicle. Never store future draw order.
export function visibleSnapshot(s: GameState) {
  return structuredClone({
    round: s.round,
    phase: s.phase,
    act: s.act,
    agenda: s.agenda,
    doom: totalDoom(s),
    rise: s.rise,
    status: s.status,
    actor: s.player.code,
    party: [s.player, ...s.companions].map((p) => ({
      code: p.code,
      location: p.location,
      resources: p.resources,
      clues: p.clues,
      damage: p.damage,
      horror: p.horror,
      doom: p.doom || 0,
      actions: p.actions,
      status: p.status,
      turnEnded: p.turnEnded,
      hand: p.hand,
      discard: p.discard,
      assets: p.assets.map((a) => ({ ...a, doom: a.doom || 0 })),
      threats: p.threats,
      xp: p.xp,
      physicalTrauma: p.physicalTrauma,
      mentalTrauma: p.mentalTrauma,
    })),
    enemies: s.enemies,
    locations: s.locations,
    logId: s.log.at(-1)?.id || 0,
    limbo: s.limbo || [],
    encounterDiscard: s.encounterDiscard,
    victory: s.victory,
  });
}
export type VisibleSnapshot = ReturnType<typeof visibleSnapshot>;
const name = (c: string) => card(c)?.name || c;
const change = (
  label: string,
  before: unknown,
  after: unknown,
): EventChange => ({ label, before: String(before), after: String(after) });
export function visibleChanges(
  before: VisibleSnapshot,
  s: GameState,
): EventChange[] {
  const after = visibleSnapshot(s),
    changes: EventChange[] = [];
  for (const [field, label] of [
    ["round", "Round"],
    ["act", "Act"],
    ["agenda", "Agenda"],
    ["doom", "Doom"],
  ] as const)
    if (
      before[field] !== after[field] &&
      !(s.rise && ["act", "agenda", "doom"].includes(field))
    )
      changes.push(change(label, before[field], after[field]));
  if (before.rise && s.rise) {
    for (const [key, label] of [
      ["a", "Tide · stage"],
      ["c", "Ritual · stage"],
      ["tide", "Tide · doom"],
      ["ritual", "Ritual · doom"],
    ] as const)
      if (before.rise[key] !== s.rise[key])
        changes.push(change(label, before.rise[key], s.rise[key]));
    const oldShared = before.doom - before.rise.tide - before.rise.ritual;
    const shared = after.doom - s.rise.tide - s.rise.ritual;
    if (oldShared !== shared)
      changes.push(change("Shared doom", oldShared, shared));
  }
  if (before.phase !== after.phase)
    changes.push(change("Phase", before.phase, after.phase));
  for (const p of after.party) {
    const prev = before.party.find((v) => v.code === p.code)!;
    for (const [field, label] of [
      ["resources", "Resources"],
      ["clues", "Clues"],
      ["damage", "Damage"],
      ["horror", "Horror"],
      ["doom", "Doom"],
      ["actions", "Actions"],
      ["xp", "Experience"],
      ["physicalTrauma", "Physical trauma"],
      ["mentalTrauma", "Mental trauma"],
    ] as const)
      if (prev[field] !== p[field])
        changes.push(
          change(`${name(p.code)} · ${label}`, prev[field], p[field]),
        );
    if (prev.location !== p.location)
      changes.push(change(name(p.code), name(prev.location), name(p.location)));
    if (prev.status !== p.status)
      changes.push(change(name(p.code), prev.status, p.status));
    if (!prev.turnEnded && p.turnEnded)
      changes.push(change(`${name(p.code)} · Turn`, "In progress", "Finished"));
    for (const c of p.hand.filter((c) => !prev.hand.some((v) => v.id === c.id)))
      changes.push(
        change(
          `${name(p.code)} · ${isHidden(c.code) ? "Hidden card" : name(c.code)}`,
          prev.discard.some((v) => v.id === c.id) ? "Discard pile" : "—",
          "In hand",
        ),
      );
    for (const c of prev.hand.filter((c) => !p.hand.some((v) => v.id === c.id)))
      changes.push(
        change(
          `${name(p.code)} · ${isHidden(c.code) ? "Hidden card" : name(c.code)}`,
          "In hand",
          p.assets.some((a) => a.id === c.id)
            ? "In play"
            : p.discard.some((v) => v.id === c.id)
              ? "Discarded"
              : s.limbo?.some((v) => v.id === c.id)
                ? "Resolving (limbo)"
                : "Leaves hand",
        ),
      );
    for (const c of p.threats.filter((c) => !prev.threats.includes(c)))
      changes.push(
        change(`${name(p.code)} · ${name(c)}`, "—", "In threat area"),
      );
    for (const c of prev.threats.filter((c) => !p.threats.includes(c)))
      changes.push(
        change(`${name(p.code)} · ${name(c)}`, "In threat area", "Removed"),
      );
    for (const a of p.assets) {
      const old = prev.assets.find((v) => v.id === a.id);
      if (!old) {
        if (!prev.hand.some((c) => c.id === a.id))
          changes.push(
            change(`${name(p.code)} · ${name(a.code)}`, "—", "In play"),
          );
        continue;
      }
      for (const [field, label] of [
        ["damage", "Damage"],
        ["horror", "Horror"],
        ["uses", "Uses"],
        ["doom", "Doom"],
      ] as const)
        if (old[field] !== a[field])
          changes.push(
            change(
              `${name(p.code)} · ${name(a.code)} · ${label}`,
              old[field],
              a[field],
            ),
          );
      if (old.exhausted !== a.exhausted)
        changes.push(
          change(
            `${name(p.code)} · ${name(a.code)}`,
            old.exhausted ? "Exhausted" : "Ready",
            a.exhausted ? "Exhausted" : "Ready",
          ),
        );
    }
    for (const a of prev.assets.filter(
      (a) => !p.assets.some((v) => v.id === a.id),
    ))
      changes.push(
        change(`${name(p.code)} · ${name(a.code)}`, "In play", "Leaves play"),
      );
  }
  for (const c of before.limbo)
    if (
      !after.limbo.some((x) => x.id === c.id) &&
      after.party.some((p) => p.discard.some((x) => x.id === c.id))
    )
      changes.push(
        change(
          `${name(c.owner)} · ${name(c.code)}`,
          "Resolving (limbo)",
          "Discarded",
        ),
      );
  for (const l of after.locations) {
    // A Dim Carcosa story replaces a location with another printing in
    // the same map slot. Its attachments and the occupants stay there.
    const old =
      before.locations.find((v) => v.code === l.code) ??
      (s.dim ? before.locations[after.locations.indexOf(l)] : undefined);
    if (!old) {
      if (l.active)
        changes.push(change(name(l.code), "Set aside", "On the map"));
      continue;
    }
    if (old.code !== l.code)
      changes.push(change(name(l.code), "Story resolved", "Another copy"));
    if (!old.active && l.active)
      changes.push(change(name(l.code), "Set aside", "On the map"));
    if (old.active && !l.active)
      changes.push(change(name(l.code), "On the map", "Removed"));
    if (!old.revealed && l.revealed)
      changes.push(change(name(l.code), "Unrevealed", "Revealed"));
    if (old.clues !== l.clues && l.active)
      changes.push(change(`${name(l.code)} · Clues`, old.clues, l.clues));
    for (const [key, label] of [
      ["lockedDoor", "Locked Door"],
      ["fog", "Obscuring Fog"],
    ] as const)
      if (!!old[key] !== !!l[key])
        changes.push(
          change(
            `${name(l.code)} · ${label}`,
            old[key] ? "Attached" : "None",
            l[key] ? "Attached" : "Discarded",
          ),
        );
    if (!!old.arcaneLock !== !!l.arcaneLock)
      changes.push(
        change(
          `${name(l.code)} · Arcane Lock`,
          old.arcaneLock ? "Attached" : "None",
          l.arcaneLock ? "Attached" : "Discarded",
        ),
      );
    if (old.flashFloods !== l.flashFloods)
      changes.push(
        change(
          `${name(l.code)} · Flash Flood shroud`,
          4 * (old.flashFloods || 0),
          4 * (l.flashFloods || 0),
        ),
      );
    if (old.reduction !== l.reduction && l.active)
      changes.push(
        change(
          `${name(l.code)} · Shroud reduction`,
          old.reduction,
          l.reduction,
        ),
      );
    const copies = (v: { fire: boolean; extraFire?: number }) =>
      v.fire ? 1 + (v.extraFire || 0) : 0;
    if (old.fire !== l.fire)
      changes.push(
        change(
          name(l.code),
          old.fire ? "On fire" : "No fire",
          l.fire ? "On fire" : "No fire",
        ),
      );
    else if (copies(old) !== copies(l))
      changes.push(
        change(`${name(l.code)} · copies of Fire!`, copies(old), copies(l)),
      );
  }
  for (const en of after.enemies) {
    const old = before.enemies.find((v) => v.id === en.id);
    if (!old) {
      changes.push(change(name(en.code), "Not in play", name(en.location)));
      continue;
    }
    if (old.location !== en.location)
      changes.push(
        change(name(en.code), name(old.location), name(en.location)),
      );
    if (old.damage !== en.damage)
      changes.push(change(`${name(en.code)} · Damage`, old.damage, en.damage));
    if ((old.doom || 0) !== (en.doom || 0))
      changes.push(
        change(`${name(en.code)} · Doom`, old.doom || 0, en.doom || 0),
      );
    if ((old.clues || 0) !== (en.clues || 0))
      changes.push(
        change(`${name(en.code)} · Clues`, old.clues || 0, en.clues || 0),
      );
    if (old.exhausted !== en.exhausted)
      changes.push(
        change(
          name(en.code),
          old.exhausted ? "Exhausted" : "Ready",
          en.exhausted ? "Exhausted" : "Ready",
        ),
      );
    if (old.engagedWith !== en.engagedWith || old.engaged !== en.engaged)
      changes.push(
        change(
          `${name(en.code)} · Engagement`,
          old.engagedWith ? name(old.engagedWith) : "None",
          en.engagedWith ? name(en.engagedWith) : "None",
        ),
      );
  }
  for (const en of before.enemies.filter(
    (en) => !after.enemies.some((v) => v.id === en.id),
  ))
    changes.push(
      change(
        name(en.code),
        "In play",
        s.victory.includes(en.code)
          ? "Victory display"
          : s.encounterDiscard.includes(en.code)
            ? "Encounter discard"
            : "Leaves play",
      ),
    );
  for (const c of new Set(after.encounterDiscard)) {
    const added =
      after.encounterDiscard.filter((x) => x === c).length -
      before.encounterDiscard.filter((x) => x === c).length;
    if (added > 0)
      changes.push(
        change(
          name(c),
          "Resolving / in play",
          `Encounter discard${added > 1 ? ` ×${added}` : ""}`,
        ),
      );
  }
  return changes;
}
function sourceCard(
  before: VisibleSnapshot,
  s: GameState,
  e: Effect,
): string | undefined {
  if (e.code && card(e.code)) return e.code;
  if (["fire", "attachFire", "fireEnemies"].includes(e.kind)) return code(129);
  if (e.kind === "doom")
    return agendaCode(s, Math.min(scenarioFor(s).agendas.length, s.agenda));
  if (e.kind === "playerDoom") return code(66);
  if (before.act !== s.act) return actCode(s);
  const id =
    e.id ||
    e.source ||
    (e.kind === "perform" && e.title === "play" ? e.target : undefined);
  if (id && card(id)) return id;
  const all = [...before.party, ...visibleSnapshot(s).party].flatMap((p) => [
    ...p.hand,
    ...p.assets,
  ]);
  return (
    all.find((c) => c.id === id)?.code ||
    [...before.enemies, ...s.enemies].find((c) => c.id === id)?.code
  );
}
export function rememberEvent(
  s: GameState,
  event: Omit<VisibleEvent, "id" | "round" | "phase" | "actor">,
  pause = true,
  actor = s.player.code,
) {
  const entry: VisibleEvent = {
    ...event,
    id: ++s.eventSerial,
    round: s.round,
    phase: s.phase,
    actor,
  };
  // Keep the current player's full reveal, but no link to their Hidden
  // treachery in the public chronicle until it has been discarded.
  s.eventHistory.push(
    entry.card &&
      isHidden(entry.card) &&
      !s.encounterDiscard.includes(entry.card)
      ? {
          ...entry,
          card: undefined,
          description: name(actor) + " draws a Hidden card.",
        }
      : entry,
  );
  recordDiscoveries(s);
  if (s.eventHistory.length > 500) s.eventHistory.shift();
  if (pause && pausesAt(eventImportance(entry))) s.event = entry;
}
export function presentEffect(
  s: GameState,
  before: VisibleSnapshot,
  e: Effect,
) {
  const changes = visibleChanges(before, s);
  const notes = s.log.filter((l) => l.id > before.logId);
  if (!changes.length && !notes.length && e.kind !== "endEncounter") return;
  const titles: Record<string, string> = {
    nextTurn: "Investigator handoff",
    investigationEnd: "Investigation phase complete",
    enemyPhase: "Enemy phase",
    upkeep: "Upkeep phase",
    readyCards: "Cards ready",
    endResolution: "Encounter deck reshuffled",
    resumeWindow:
      s.test?.stage === "revealed"
        ? "Chaos token revealed"
        : "Fast ability resolved",
    roundEnd: "End of round",
    newRound: `Round ${s.round} begins`,
    startMythos: `Mythos · Round ${s.round}`,
    investigation: "Investigation phase",
    encounter: "Encounter revealed",
    drawSearchedEnemy: "Encounter revealed",
    drawCultist: "Encounter revealed",
    zealot: e.code ? name(e.code) : "Encounter effect",
    revelation: "Revelation resolves",
    endEncounter: "Encounter complete",
    drawOne: e.title || "Card drawn",
    drawBatch: e.title || "Card drawn",
    drawnCard: "Drawn card resolves",
    endTest: "Skill test complete",
    finishLimbo: "Event complete",
    exhaustEnemy: "Enemy exhausts",
    defeat: e.title || "Investigator defeated",
    attack:
      e.source === "enemy"
        ? "Enemy attack"
        : e.source === "retaliate"
          ? "Retaliation"
          : e.source === "opportunity"
            ? "Attack of opportunity"
            : "Enemy attack",
    enemyMove: e.source === code(163) ? "Aerial Pursuit" : "Hunter moves",
    gangster: "Rogue Gangster",
    downpourLoss: "Downpour",
    raiseSuspicions: "Raising Suspicions",
    unlock: "Arcane Lock removed",
    enterPaid: "Investigator moves",
    engagement: "Enemy engagement",
    assignEngagement: "Enemy engagement",
    damage: "Damage assignment",
    applyDamage: e.data?.drawCards
      ? "Cards drawn and horror resolved"
      : "Damage and horror resolved",
    fireDamage: "Fire damage",
    fireLocation: "Fire damage",
    enemyDamage: "Enemy damaged",
    fireEnemies: "Fire burns the enemies",
    fire: "Fire spreads",
    attachFire: "Fire spreads",
    doom: before.agenda !== s.agenda ? "The agenda advances" : "Doom placed",
    lurkerDoom: "Doom placed on The Nameless Lurker",
    lurkerSpawn: "The Nameless Lurker appears",
    cultistDoom: "Doom placed on an enemy",
    decayDoom: "Unnatural Decay",
    heraldHeal: "Herald of Flame heals enemies",
    languor: "Languor",
    nameCardType: (e.code && name(e.code)) || "Choose a card type",
    exhaustMassive: "Massive enemies exhaust",
    amnesia: "Amnesia",
    playerDoom: "Doom placed",
    advanceAct: "The story advances",
    rise: "Black Stars Rise",
    dim: e.code && card(e.code) ? card(e.code).name : "Dim Carcosa",
    carcosaEncounter:
      e.code && card(e.code) ? card(e.code).name : "Encounter effect",
    carcosaRogue:
      e.source === "pockets"
        ? "Pickpocketing"
        : e.source === "narrow"
          ? "Narrow Escape"
          : e.source === "charge"
            ? "Suggestion"
            : "Cheat Death",
    discover: "Clues discovered",
    gain: "Resources gained",
    heal: "Healing resolved",
    healCard: "Healing resolved",
    equip: "Asset enters play",
    discard: "Card discarded",
    discardAsset: "Asset leaves play",
    recover: "Card recovered",
    payEvent: "Event played",
    exhaust: "Asset exhausted",
    supply: "Supply spent",
    finish: "Scenario resolution",
    payGroup: "Group clues spent",
    masks: e.code && card(e.code) ? card(e.code).name : "The Midnight Masks",
    graveyardTest: "Graveyard · test willpower",
    survivor: e.code && card(e.code) ? card(e.code).name : "Survivor",
    abandoned: "Abandoned and Alone",
    house: e.code && card(e.code) ? card(e.code).name : "Clover Club",
    houseReveal: "Reveal a chaos token",
    contributeClue: "Clue contributed",
    removeThreat: "Threat discarded",
    move: "Investigator moves",
    returnAsset: "Item returned to hand",
    giveArmitage: "Armitage joins an investigator",
    dexter: "A magician’s trick",
    dexterSign: "Dexter’s elder sign",
    payAndEquip: "Asset enters play",
    nextTrick: "For my next trick…",
    trickPlay: "For my next trick…",
    twin45: "Second shot",
    twinShot: "Second shot",
    flameSkull: "Cosmic Flame · skull",
    sightCultist: "Second Sight · cultist",
    cloak: "Cloak of Resonance",
    jim: "Jim Culver",
    charmMove: "Lucky Charm",
    breakingPoint: "Breaking Point",
    cosmosClue: "Will of the Cosmos",
    threatToDeck: "Shuffled into the deck",
    revealEncounter: "Revelation resolves",
    discardCanceled: "Revelation cancelled",
    tommyBegin: "Tommy Muldoon",
    healTarget: "Healing resolved",
    extraAction: "André Patel",
    ringBoost: "Extravagant Ring",
    unaware: "Unaware",
    dues: "Pay Your Dues",
    engageEnemy: "Enemy engaged",
    webHorror: "Unbroken Web",
    scrollEnd: "Scroll of the Pharaohs",
    searchDraw: "Card drawn",
    replenish: "Secret replenished",
    psychoOrder: "Psychoanalysis",
    looseCannon: "Loose Cannon",
    addAmmo: "Tommy’s elder sign",
    restrain: "Enemy restrained",
    bountyShare: "Bounty paid",
    vestFind: "Protective Vest",
    takeSearch: "Card found",
    attach: "Upgrade attached",
    fitnessMove: "Physical Fitness",
    marie: "Marie Lambeau",
    marieDiscard: "Marie Lambeau",
    dollUse: "Sacrificial Doll",
    meldTablet: "Shadowmeld · tablet",
    replenishCharge: "Charge replenished",
    torrentSpend: "Torrent of Power",
    mirrorPut: "Mirror Form",
    favorPlay: "Favor of Baalshandor",
    infuse: "Infuse Life",
    lifeHeal: "Consume Life",
    spiritualCharm: "Spiritual Charm",
    healDamage: "Damage healed",
    trapUse: "Trap sprung",
    discardAttachment: "Card discarded",
    elusive: "Elusive enemy",
    elusiveMove: "Elusive enemy slips away",
    drinkerHeal: "Blood Drinker heals",
    retestStart: "Test attempted again",
    brink: "On the Brink",
    stalkDraw: "Stalk Prey",
    knifeGain: "Pocketknife",
    cancelAttack: "Attack cancelled",
    fleshCancel: "Flesh Ward",
    relentlessKeep: "Relentless",
    randallPlay: "Randall Cho",
    obsessive: "Obsessive",
    encyBoost: "Encyclopedia",
    returnCommitted: "Card returned to hand",
    daringBoost: "Daring Maneuver",
    copycatCommit: "Copycat",
    chuckPlay: "Event cost paid",
    sharpshooter: "Firearm attack",
    reckless: "Reckless",
    readyAsset: "Asset readied",
    jacKeep: "Jacqueline Fine",
    darkFuture: "Dark Future",
    astralToken: "Astral Travel",
    gazeToken: "Hypnotic Gaze",
    fatesToken: "Parallel Fates",
    raTokens: "Voice of Ra",
    stellaAction: "Stella Clark",
    grannyShift: "Granny Orne",
    toEncounterTop: "Dumb Luck",
    testOfWill: "A Test of Will",
  };
  const actionTitles: Record<string, string> = {
    resource: "Resource gained",
    masksDraw: "Draw a Cultist",
    masksLocation: "District ability",
    strayCat: "Stray Cat · automatic evasion",
    houseAlly: "Clover Club Lounge",
    houseDrink: "Clover Club Bar",
    houseGamble: "Clover Club Cardroom",
    houseVIP: "Skin Game",
    houseParley: "Parley with the guest",
    housePeter: "Peter Clover · evade",
    move: "Investigator moves",
    play: "Card played",
    resign: "Investigator resigns",
    clueDamage: "Clues power the attack",
    rest: "Rest and recovery",
    wrench: "Wrench provokes an attack",
    engage: "Enemy engaged",
    jumpsuit: "Jumpsuit discarded",
    charm: "Lucky Charm",
    necronomicon: "The Necronomicon",
    isabelle: "Isabelle’s resolve",
    tommy: "Firearm drawn",
    psychology: "Experimental Psychology",
    fame: "Fame",
    grapevine: "The Grapevine",
    scroll: "Scroll of the Pharaohs",
    occultRecords: "Occult Records",
    ironSights: "Iron Sights",
    customGrip: "Custom Grip",
    grandmere: "Grand-Mère’s Charm",
    initiate: "Arcane Initiate",
    skids: "Skids · extra action",
    debts: "Hospital Debts",
    forbiddenKnowledge: "Forbidden Knowledge",
    catBurglar: "Cat Burglar",
    scrying: "Scrying",
    bookShadows: "Book of Shadows",
    bowl: "Offering Bowl",
    guinee: "Called to Guinée",
    loner: "Loner",
    relentless: "Relentless",
    encyclopedia: "Encyclopedia",
    feedMind: "Feed the Mind",
    forbiddenTome: "Forbidden Tome",
    lonnie: "Lonnie Ritter",
    courage: "Liquid Courage",
    elokossClue: "Place a clue on Elokoss",
    raven: "Mysterious Raven",
  };
  let title =
    titles[e.kind] ||
    (e.kind === "perform" ? actionTitles[e.title || ""] : undefined) ||
    "Card effect resolved";
  const side =
    s.rise && before.rise
      ? (["a", "c"] as const).find((key) => s.rise![key] !== before.rise![key])
      : undefined;
  if (side)
    title = riseIsAct(s, side) ? "The story advances" : "The agenda advances";
  else if (before.act !== s.act) title = "The story advances";
  if (before.status !== s.status && s.status === "resolution")
    title = "Scenario resolution";
  const c = side ? riseDeck(s, side) : sourceCard(before, s, e);
  let description = notes.map((n) => n.text).join(" ");
  if (e.kind === "attack" && c) {
    const amount = [
      card(c).enemy_damage ? `${card(c).enemy_damage} damage` : "",
      card(c).enemy_horror ? `${card(c).enemy_horror} horror` : "",
    ]
      .filter(Boolean)
      .join(" and ");
    if (e.source === "opportunity")
      description +=
        " This is an attack of opportunity, triggered by the action you took while engaged.";
    description += ` Resolve ${amount || "the attack"} before the next event.`;
  }
  const encounterReveal =
    e.kind === "encounter" ||
    e.kind === "drawSearchedEnemy" ||
    e.kind === "drawCultist";
  if (encounterReveal)
    description = `${name(s.player.code)} reveals ${name(e.code!)}. Read the card, then resolve its revelation. Its effects have not resolved yet.`;
  if (!description)
    description = `${name(s.player.code)} · ${title.toLowerCase()}. Review the changes below.`;
  const story: VisibleEvent["story"] = side
    ? {
        kind: riseIsAct(s, side) ? "act" : "agenda",
        previous: riseDeck(s, side, before.rise![side]),
        current: riseDeck(s, side),
      }
    : before.act !== s.act
      ? {
          kind: "act",
          previous: actCode(s, before.act),
          current: actCode(s),
        }
      : before.agenda !== s.agenda
        ? {
            kind: "agenda",
            previous: agendaCode(s, before.agenda),
            current: agendaCode(s),
          }
        : undefined;
  const encounterStage = encounterReveal
    ? "revealed"
    : e.kind === "revelation"
      ? "resolving"
      : e.kind === "endEncounter"
        ? "resolved"
        : undefined;
  let destination =
    "Resolve the card, then place it in the encounter discard pile.";
  const lastReveal = [...s.eventHistory]
    .reverse()
    .find((x) => x.encounter?.stage === "revealed");
  const encounterTrail = lastReveal
    ? s.eventHistory.filter((x) => x.id >= lastReveal.id && x.card === c)
    : [];
  const encounterChanges = [
    ...encounterTrail.flatMap((x) => x.changes),
    ...changes,
  ];
  const wasDiscarded =
    c &&
    encounterChanges.some(
      (x) => x.label === name(c) && x.after.startsWith("Encounter discard"),
    );
  if (c && isHidden(c)) {
    destination =
      encounterReveal || s.player.hand.some((x) => x.code === c)
        ? name(s.player.code) + " · Hidden in hand"
        : "Encounter discard pile";
  } else if (c && ["03091", "03094"].includes(c)) {
    destination = wasDiscarded
      ? "Encounter discard pile"
      : "Attached to " + name(s.player.location);
  } else if (c === "03101") {
    destination = "All locations until the end of this round";
  } else if (c && card(c).type_code === "enemy") {
    const enemy =
      !encounterReveal && [...s.enemies].reverse().find((en) => en.code === c);
    destination = enemy
      ? `${name(enemy.location)}${
          enemy.engagedWith
            ? ` · engaged with ${name(enemy.engagedWith)}`
            : card(c).text?.includes("Massive.")
              ? " · Massive"
              : " · not engaged"
        }`
      : "Spawns at the location specified by the card; otherwise, at your location.";
  } else if (c && ["01164", "01165", "01182"].includes(c)) {
    destination =
      encounterReveal || s.player.threats.includes(c)
        ? `${name(s.player.code)} · threat area`
        : "Encounter discard pile";
  } else if (c === "01168" || c === "01174") {
    const attached = encounterChanges.find(
      (x) => x.label.endsWith(name(c)) && x.after === "Attached",
    );
    destination =
      attached?.label ||
      (wasDiscarded
        ? "Encounter discard pile"
        : c === "01168"
          ? "Attaches to your location."
          : "Attaches to a location with the most clues and no Locked Door.");
  } else if (c === code(125) || c === code(193)) {
    destination = encounterReveal
      ? "Your threat area · stays in play. An extra copy is discarded."
      : wasDiscarded
        ? "Encounter discard pile · another copy is already in your threat area."
        : s.player.threats.includes(c)
          ? `${name(s.player.code)} · threat area`
          : "Encounter discard pile";
  } else if (c === code(129)) {
    const attached =
      !encounterReveal && encounterChanges.find((x) => x.after === "On fire");
    destination =
      !encounterReveal && wasDiscarded
        ? "Encounter discard pile · every active location already has Fire!."
        : attached
          ? `${attached.label} · attached Fire!`
          : "Attaches to the nearest location without Fire!";
  } else if (c === code(157) || c === code(159)) {
    destination = encounterReveal
      ? "Attaches to your location."
      : wasDiscarded
        ? "Encounter discard pile"
        : `${name(s.player.location)} · attached ${name(c)}`;
  } else if (encounterStage === "resolved")
    destination = "Encounter discard pile";
  rememberEvent(
    s,
    {
      title,
      description,
      card: c,
      motion: {
        kind: e.kind === "perform" ? e.title || e.kind : e.kind,
        source: e.id || e.source,
        target: e.target,
      },
      story,
      encounter: encounterStage
        ? { stage: encounterStage, destination }
        : undefined,
      changes,
      tone: notes.some((n) => n.tone === "bad")
        ? "bad"
        : notes.some((n) => n.tone === "story")
          ? "story"
          : notes.some((n) => n.tone === "good")
            ? "good"
            : "neutral",
      continueLabel: encounterReveal
        ? "Resolve revelation"
        : e.kind === "attack"
          ? "Resolve attack"
          : s.window
            ? "Continue to Fast window"
            : s.test
              ? "Continue to skill test"
              : s.decision
                ? "Continue to choice"
                : s.queue.length
                  ? "Continue to next event"
                  : s.status === "resolution"
                    ? "View scenario resolution"
                    : "Return to investigation",
    },
    true,
    e.actor === "scenario" ||
      [
        "investigationEnd",
        "enemyPhase",
        "upkeep",
        "roundEnd",
        "newRound",
        "investigation",
        "fireEnemies",
        "fireLocation",
      ].includes(e.kind)
      ? "scenario"
      : s.player.code,
  );
}
export function presentAction(
  s: GameState,
  before: VisibleSnapshot,
  action: Action,
  previousSerial: number,
) {
  if (action.type === "continue" || action.type === "clearError" || s.error)
    return;
  const changes = visibleChanges(before, s);
  // The first effect shares the action's payment and commitment changes.
  if (s.event && s.event.id > previousSerial) {
    s.event.changes = changes;
    const stored = s.eventHistory.find((e) => e.id === s.event!.id);
    if (stored) stored.changes = changes;
    return;
  }
  const fresh = s.eventHistory.filter((e) => e.id > previousSerial);
  if (fresh.length) {
    // Events that resolved without pausing already itemize their own changes.
    // Attach only the action's own payment to the first of them.
    const seen = new Set(fresh.flatMap((e) => e.changes.map((c) => c.label)));
    const extra = changes.filter((c) => !seen.has(c.label));
    if (extra.length) fresh[0].changes = [...extra, ...fresh[0].changes];
    return;
  }
  const notes = s.log.filter((l) => l.id > before.logId);
  if (!changes.length && !notes.length && action.type !== "switchInvestigator")
    return;
  const title =
    action.type === "reveal" ||
    (action.type === "passWindow" && s.test?.stage === "revealed")
      ? "Chaos token revealed"
      : action.type === "resolve"
        ? "Skill test resolved"
        : action.type === "switchInvestigator"
          ? "Investigator selected"
          : action.type === "mulligan"
            ? "Opening hand ready"
            : action.type === "boost"
              ? "Skill boosted"
              : action.type === "choose"
                ? "Choice resolved"
                : action.type === "act"
                  ? `Action · ${action.kind}`
                  : action.type === "endTurn"
                    ? "Investigator turn complete"
                    : action.type === "fast"
                      ? "Fast ability resolved"
                      : "Card played";
  rememberEvent(
    s,
    {
      title,
      description:
        notes.map((n) => n.text).join(" ") ||
        `${name(s.player.code)} · ${title.toLowerCase()}.`,
      motion: { kind: action.type === "act" ? action.kind : action.type },
      tone: "neutral",
      changes,
      continueLabel: s.window
        ? "Continue to Fast window"
        : s.test
          ? "Continue to skill test"
          : s.decision
            ? "Continue to choice"
            : "Return to investigation",
    },
    !s.test &&
      !s.decision &&
      s.status !== "mulligan" &&
      !["mulligan", "switchInvestigator", "commit", "reveal", "boost"].includes(
        action.type,
      ),
  );
}
