module Arkham.Homebrew.ScenarioFixes.ErodedFriezeSpec (spec) where

import Arkham.Ability (abilityIndex, abilitySource)
import Arkham.Asset.Cards qualified as Assets
import Arkham.Card.CardDef (IsRevelation (CannotBeCanceledRevelation), cdRevelation)
import Arkham.Classes.HasGame (getGame)
import Arkham.Deck qualified as Deck
import Arkham.Helpers.Card (getVictoryPoints)
import Arkham.Helpers.Message qualified as Helpers
import Arkham.Helpers.Query (getSetAsideCardsMatching)
import Arkham.Helpers.Scenario (getEncounterDeck, getEncounterDiscard, getVictoryDisplay)
import Arkham.Location.CardDefs.TheDrownedCity.ObsidianCanyons qualified as Locations
import Arkham.Matcher hiding (Discarded, RevealLocation, StoryCard)
import Arkham.Message.Lifted qualified as Lifted
import Arkham.Placement
import Arkham.Projection
import Arkham.Queue (queueToRef)
import Arkham.Scenario.Deck (ScenarioEncounterDeckKey (RegularEncounterDeck))
import Arkham.Story.Types (Field (StoryCard))
import Arkham.Timing (Timing)
import Arkham.Token qualified as Token
import Arkham.Treachery.CardDefs.NightOfTheZealot.ChillingCold qualified as Other
import Arkham.Treachery.CardDefs.NightOfTheZealot.StrikingFear qualified as StrikingFear
import Arkham.Treachery.CardDefs.TheDrownedCity.ObsidianCanyons qualified as Treacheries
import Arkham.Treachery.Types (Field (TreacheryCard, TreacheryPlacement, TreacheryResources))
import Arkham.Window qualified as Window
import Control.Monad.State.Strict (put)
import Data.Aeson qualified as Aeson
import TestImport.New

-- 11664 replaces an in-play front's destination. Its printed story reverse
-- instead resolves normally into victory, retaining the physical card id.
spec :: Spec
spec = describe "Eroded Frieze's actual leave-play replacement" do
  it "attaches through the printed uncancelable revelation without prohibiting departure" . gameTest $ \self -> do
    (here, frieze, card) <- drawFrieze self
    field TreacheryPlacement frieze `shouldReturn` AttachedToLocation here.id
    field TreacheryCard frieze `shouldReturn` toCard card
    cdRevelation Treacheries.erodedFrieze `shouldBe` CannotBeCanceledRevelation
    mods <- getModifiers frieze
    mods `shouldNotSatisfy` elem CannotLeavePlay
    assertFinished

  it "sets aside the exact discarded card once without producing a discard receipt" . gameTest $ \self -> do
    (_, frieze, card) <- drawFrieze self
    receipt <- createMessageChecker \case
      Discarded (TreacheryTarget tid) _ _ -> tid == frieze
      _ -> False
    departures <- recordDepartureWindows frieze
    discard frieze
    receipt `refShouldBe` False
    liftIO (readIORef departures) `shouldReturn` [#when, #at, #after]
    assertSetAside frieze card
    assertFinished

  for_ ["remove", "quiet removal", "return", "shuffle", "bottom", "front victory", "physical removal"] \route ->
    it ("replaces " <> route <> " before a different out-of-play zone receives the card") . gameTest $ \self -> do
      (_, frieze, card) <- drawFrieze self
      let target = toTarget frieze
      run $ case route of
        "remove" -> RemoveFromGame target
        "quiet removal" -> QuietlyRemoveFromGame target
        "return" -> ReturnToHand self.id target
        "shuffle" -> ShuffleIntoDeck Deck.EncounterDeck target
        "bottom" -> PutOnBottomOfDeck self.id Deck.EncounterDeck target
        "front victory" -> AddToVictory (Just self.id) target
        _ -> RemoveCard (toCardId card)
      self.hand `shouldSatisfyM` all ((/= toCardId card) . toCardId)
      assertSetAside frieze card
      assertFinished

  it "leaves with its removed host and becomes available outside play" . gameTest $ \self -> do
    (here, frieze, card) <- drawFrieze self
    elsewhere <- testLocation
    run $ PlaceInvestigator self.id (AtLocation elsewhere.id)
    runQueueT $ Lifted.removeLocation here.id
    runMessages
    assertNone $ LocationWithId here.id
    assertSetAside frieze card
    assertFinished

  it "restores a pending removal and ignores a stale repeated removal without duplicating the card" . gameTest $ \self -> do
    (_, frieze, card) <- drawFrieze self
    push $ RemoveTreachery frieze
    roundTripPendingGame
    runMessages
    assertSetAside frieze card
    run $ RemoveTreachery frieze
    assertSetAside frieze card
    assertFinished

  it "does not apply the in-play replacement to a treachery still in limbo" . gameTest $ \_ -> do
    card <- genCard Treacheries.erodedFrieze
    (frieze, message) <- Helpers.createTreacheryAt card Limbo
    run message
    discard frieze
    assertNone $ TreacheryWithId frieze
    getSetAsideCardsMatching (CardWithId $ toCardId card) `shouldReturn` []
    discarded <- getEncounterDiscard RegularEncounterDeck
    count ((== toCardId card) . toCardId) discarded `shouldBe` 1
    assertFinished

  it "does not redirect an unrelated attached treachery" . gameTest $ \self -> do
    (here, frieze, card) <- drawFrieze self
    other <- genCard StrikingFear.frozenInFear
    (tid, message) <- Helpers.createTreacheryAt other (AttachedToLocation here.id)
    run message
    discard tid
    assertAny $ TreacheryWithId frieze
    field TreacheryCard frieze `shouldReturn` toCard card
    getSetAsideCardsMatching (CardWithId $ toCardId other) `shouldReturn` []
    discarded <- getEncounterDiscard RegularEncounterDeck
    count ((== toCardId other) . toCardId) discarded `shouldBe` 1
    assertFinished

  it "discards normally after the actual Orphic Theory ability blanks its printed text" . gameTest $ \self -> do
    (here, frieze, card) <- drawFrieze self
    other <- genCard StrikingFear.frozenInFear
    (otherTreachery, message) <- Helpers.createTreacheryAt other (AttachedToLocation here.id)
    run message
    theory <- self `putAssetIntoPlay` Assets.orphicTheory1
    theory.uses `shouldReturn` singletonMap Token.Secret 4
    duringTurn self do
      [ability] <- filter ((== 1) . abilityIndex) <$> self `getActionsFrom` theory
      self `useAbility` ability
      chooseTarget frieze
      theory.uses `shouldReturn` singletonMap Token.Secret 3
      self.remainingActions `shouldReturn` 3
      mods <- getModifiers frieze
      mods `shouldSatisfy` elem Blank
      otherMods <- getModifiers otherTreachery
      otherMods `shouldNotSatisfy` elem Blank
      discard frieze
      assertNone $ TreacheryWithId frieze
      getSetAsideCardsMatching (CardWithId $ toCardId card) `shouldReturn` []
      discarded <- getEncounterDiscard RegularEncounterDeck
      count ((== toCardId card) . toCardId) discarded `shouldBe` 1

  it "redraws the same set-aside card through Ancient Dome with fresh front resources" . gameTest $ \self -> do
    (_, frieze, card) <- drawFrieze self
    run $ PlaceTokens GameSource (toTarget frieze) Token.Resource 1
    discard frieze
    dome <- testLocationWithDef Locations.ancientDome id
    run $ PlaceInvestigator self.id (AtLocation dome.id)
    run $ RevealLocation (Just self.id) dome.id
    chooseOptionMatching "resolve Ancient Dome's printed draw of Eroded Frieze" \case
      AbilityLabel {ability} -> abilitySource ability == toSource dome && abilityIndex ability == 1
      _ -> False
    redrawn <- selectJust $ TreacheryWithCardId (toCardId card)
    redrawn `shouldNotBe` frieze
    field TreacheryPlacement redrawn `shouldReturn` AttachedToLocation dome.id
    field TreacheryResources redrawn `shouldReturn` 0
    getSetAsideCardsMatching (CardWithId $ toCardId card) `shouldReturn` []
    duringTurn self do
      actions <- self `getActionsFrom` redrawn
      map abilityIndex actions `shouldSatisfy` elem 1

  it "preserves the same physical card through a paid test, saved story choice and victory" . gameTest $ \self -> do
    (_, frieze, card) <- drawFrieze self
    withProp @"combat" 5 self
    setChaosTokens [Zero]
    duringTurn self do
      [action] <- filter ((== 1) . abilityIndex) <$> self `getActionsFrom` frieze
      self `useAbility` action
      roundTripPendingGame
      chooseSkill #combat
      startSkillTest
      applyResults
      self.remainingActions `shouldReturn` 2
      field TreacheryResources frieze `shouldReturn` 1
      roundTripPendingGame
      story <- selectJust $ StoryWithCardId (toCardId card)
      storyCard <- field StoryCard story
      toCardId storyCard `shouldBe` toCardId card
      toCardCode storyCard `shouldBe` "11664b"
      chooseTarget (toCardId card)
      assertNone $ TreacheryWithId frieze
      victory <- getVictoryDisplay
      let matching = filter ((== toCardId card) . toCardId) victory
      map toCardCode matching `shouldBe` ["11664b"]
      traverse getVictoryPoints matching `shouldReturn` [Just 1]
      getSetAsideCardsMatching (CardWithId $ toCardId card) `shouldReturn` []
      assertAbsentFromPiles card
      game <- getGame
      map toCardId (gameRemovedFromPlay game) `shouldNotSatisfy` elem (toCardId card)

  it "leaves the front in play after a failed paid test and deals its printed damage" . gameTest $ \self -> do
    (_, frieze, card) <- drawFrieze self
    withProp @"combat" 1 self
    setChaosTokens [Zero]
    duringTurn self do
      [action] <- filter ((== 1) . abilityIndex) <$> self `getActionsFrom` frieze
      self `useAbility` action
      chooseSkill #combat
      startSkillTest
      applyResults
      applyAllDamage
      self.remainingActions `shouldReturn` 2
      self.damage `shouldReturn` 1
      field TreacheryResources frieze `shouldReturn` 0
      assertAny $ TreacheryWithId frieze
      getSetAsideCardsMatching (CardWithId $ toCardId card) `shouldReturn` []

drawFrieze :: Investigator -> TestAppT (Location, TreacheryId, EncounterCard)
drawFrieze self = do
  here <- testLocation
  self `moveTo` here
  card <- genEncounterCard Treacheries.erodedFrieze
  tailCard <- genEncounterCard Other.cryptChill
  run $ SetEncounterDeck $ Deck [card, tailCard]
  run $ drawEncounterCard self.id GameSource
  frieze <- selectJust $ TreacheryWithCardId (toCardId card)
  pure (here, frieze, card)

assertSetAside :: TreacheryId -> EncounterCard -> TestAppT ()
assertSetAside frieze card = do
  assertNone $ TreacheryWithId frieze
  getSetAsideCardsMatching (CardWithId $ toCardId card) `shouldReturn` [toCard card]
  assertAbsentFromPiles card
  victory <- getVictoryDisplay
  map toCardId victory `shouldNotSatisfy` elem (toCardId card)
  game <- getGame
  map toCardId (gameRemovedFromPlay game) `shouldNotSatisfy` elem (toCardId card)

assertAbsentFromPiles :: EncounterCard -> TestAppT ()
assertAbsentFromPiles card = do
  Deck deck <- getEncounterDeck
  map toCardId deck `shouldNotSatisfy` elem (toCardId card)
  discarded <- getEncounterDiscard RegularEncounterDeck
  map toCardId discarded `shouldNotSatisfy` elem (toCardId card)

assertFinished :: TestAppT ()
assertFinished = do
  env <- get
  pending <- liftIO $ readIORef $ queueToRef $ messageQueueRef env
  pending `shouldBe` []
  gameWindowDepth <$> getGame `shouldReturn` 0

recordDepartureWindows :: TreacheryId -> TestAppT (IORef [Timing])
recordDepartureWindows frieze = do
  ref <- liftIO $ newIORef []
  env <- get
  let previous = testLogger env
  put $ env {testLogger = Just \message -> do
    for_ previous ($ message)
    case message of
      CheckWindows ws -> for_ ws \w -> case Window.windowType w of
        Window.LeavePlay (TreacheryTarget tid) | tid == frieze ->
          liftIO $ modifyIORef' ref (<> [Window.windowTiming w])
        _ -> pure ()
      _ -> pure ()}
  pure ref

roundTripPendingGame :: TestAppT ()
roundTripPendingGame = do
  game <- getGame
  env <- get
  pending <- liftIO $ readIORef $ queueToRef $ messageQueueRef env
  case Aeson.eitherDecode (Aeson.encode (game, pending)) of
    Left err -> expectationFailure err
    Right (restored, restoredPending) -> do
      overTest (const restored)
      liftIO $ atomicWriteIORef (queueToRef $ messageQueueRef env) restoredPending
