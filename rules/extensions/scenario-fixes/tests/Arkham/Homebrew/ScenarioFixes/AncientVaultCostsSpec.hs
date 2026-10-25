module Arkham.Homebrew.ScenarioFixes.AncientVaultCostsSpec (spec) where

import Arkham.Ability (Ability, Cost (..), abilityIndex, abilitySource)
import Arkham.Calculation (GameCalculation (..))
import Arkham.Question (GameTokenType)
import Arkham.Asset.Cards qualified as Assets
import Arkham.Classes.HasGame (getGame)
import Arkham.GameEnv (getCard)
import Arkham.Event.Cards qualified as Events
import Arkham.Deck qualified as Deck
import Arkham.Helpers.Cost (cancelCombinedInjuryCostPaymentFrom)
import Arkham.Helpers.Message qualified as Helpers
import Arkham.Helpers.Scenario (getVictoryDisplay, getEncounterDeck, getEncounterDiscard)
import Arkham.Helpers.Query (getSetAsideCardsMatching)
import Arkham.Scenario.Deck (ScenarioEncounterDeckKey (RegularEncounterDeck))
import Arkham.Investigator.Cards qualified as Investigators
import Arkham.Investigator.Runner.Damage qualified as Damage
import Arkham.Location.Types (Field (LocationShroud), shroudL)
import Arkham.Matcher
import Arkham.Placement
import Arkham.Projection
import Arkham.Queue (queueToRef)
import Arkham.Treachery.CardDefs.TheDrownedCity.TheGrandVault qualified as Treacheries
import Arkham.Treachery.Types (Field (TreacheryCard, TreacheryPlacement))
import Control.Lens (universe)
import Data.Aeson qualified as Aeson
import TestImport.New

-- Exercise the printed costs through the real paid action. Merely resolving a
-- UseThisAbility message would bypass affordability, payment and cancellation.
spec :: Spec
spec = do
  describe "Ancient Vault O's printed asset cost" do
    it "does not offer an unaffordable action or spend actions" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultO 3
      knife <- self `putAssetIntoPlay` Assets.knife
      duringTurn self do
        vaultActions self vault `shouldReturn` []
        self.remainingActions `shouldReturn` 3
        assertAny $ AssetWithId knife
        assertNoGlyph "11608b"

    it "does not count a teammate's assets" . gameTest $ \self -> do
      (location, vault) <- vaultFor self Treacheries.ancientVaultO 3
      other <- addInvestigator Investigators.rolandBanks
      other `moveTo` location
      _ <- other `putAssetIntoPlay` Assets.beatCop
      duringTurn self $ vaultActions self vault `shouldReturn` []

    it "does not count controlled assets outside the payer's play area" . gameTest $ \self -> do
      (location, vault) <- vaultFor self Treacheries.ancientVaultO 3
      asset <- self `putAssetIntoPlay` Assets.beatCop
      run $ PlaceAsset asset (AtLocation location.id)
      duringTurn self $ vaultActions self vault `shouldReturn` []

    it "does not count an asset that cannot be discarded" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultO 3
      asset <- self `putAssetIntoPlay` Assets.beatCop
      run =<< gameModifier GameSource asset CannotLeavePlay
      duringTurn self $ vaultActions self vault `shouldReturn` []

    it "does not count a zero-cost asset toward a positive shroud" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultO 1
      _ <- self `putAssetIntoPlay` Assets.leatherCoat
      duringTurn self $ vaultActions self vault `shouldReturn` []

    it "can pay zero without any assets" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultO 0
      receipt <- createMessageChecker \case
        UseCardAbility _ (TreacherySource tid) 1 _ payment -> tid == vault && DiscardPayment [] `elem` universe payment
        _ -> False
      duringTurn self do
        activateVault self vault
        liftIO (readIORef receipt) `shouldReturn` True
        self.remainingActions `shouldReturn` 2
        assertGlyph "11608b"

    it "pays the printed asset cost before showing the glyph" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultO 3
      asset <- self `putAssetIntoPlay` Assets.beatCop
      duringTurn self do
        activateVault self vault
        assertNoGlyph "11608b"
        chooseTarget asset
        assertNone $ AssetWithId asset
        asDefs self.discard `shouldReturn` [Assets.beatCop]
        self.remainingActions `shouldReturn` 2
        assertGlyph "11608b"

    it "requires several physical assets when no individual asset is enough" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultO 3
      knife <- self `putAssetIntoPlay` Assets.knife
      flashlight <- self `putAssetIntoPlay` Assets.flashlight
      duringTurn self do
        activateVault self vault
        chooseTarget knife
        assertNoGlyph "11608b"
        assertNone $ AssetWithId knife
        chooseTarget flashlight
        asDefs self.discard `shouldMatchListM` [Assets.knife, Assets.flashlight]
        assertGlyph "11608b"
        self.remainingActions `shouldReturn` 2

    it "lets the payer stop once the threshold is paid and keep the other asset" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultO 2
      flashlight <- self `putAssetIntoPlay` Assets.flashlight
      knife <- self `putAssetIntoPlay` Assets.knife
      duringTurn self do
        activateVault self vault
        chooseTarget flashlight
        assertNoGlyph "11608b"
        finishAssetPayment
        assertGlyph "11608b"
        assertAny $ AssetWithId knife
        asDefs self.discard `shouldReturn` [Assets.flashlight]

    it "allows choosing assets above the minimum total" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultO 2
      flashlight <- self `putAssetIntoPlay` Assets.flashlight
      knife <- self `putAssetIntoPlay` Assets.knife
      duringTurn self do
        activateVault self vault
        chooseTarget flashlight
        chooseTarget knife
        asDefs self.discard `shouldMatchListM` [Assets.knife, Assets.flashlight]
        assertGlyph "11608b"

    it "restores both the initial and partially paid choices without duplicate costs" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultO 3
      knife <- self `putAssetIntoPlay` Assets.knife
      flashlight <- self `putAssetIntoPlay` Assets.flashlight
      duringTurn self do
        activateVault self vault
        roundTripPendingGame
        chooseTarget knife
        roundTripPendingGame
        assertNoGlyph "11608b"
        chooseTarget flashlight
        self.remainingActions `shouldReturn` 2
        asDefs self.discard `shouldMatchListM` [Assets.knife, Assets.flashlight]
        assertGlyph "11608b"

    it "uses the current modified shroud rather than a hardcoded threshold" . gameTest $ \self -> do
      (location, vault) <- vaultFor self Treacheries.ancientVaultO 3
      _ <- self `putAssetIntoPlay` Assets.flashlight
      duringTurn self do
        vaultActions self vault `shouldReturn` []
        run =<< gameModifier GameSource location (ShroudModifier (-1))
        length <$> vaultActions self vault `shouldReturn` 1

  describe "Ancient Vault N's combined injury cost" do
    it "pays zero and flips without an injury choice" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultN 0
      receipt <- createMessageChecker \case
        UseCardAbility _ (TreacherySource tid) 1 _ payment -> tid == vault
          && DamagePayment 0 `elem` universe payment && HorrorPayment 0 `elem` universe payment
        _ -> False
      duringTurn self do
        activateVault self vault
        liftIO (readIORef receipt) `shouldReturn` True
        self.damage `shouldReturn` 0
        self.horror `shouldReturn` 0
        self.remainingActions `shouldReturn` 2
        assertGlyph "11609b"

    for_ [(0, 2), (1, 1), (2, 0)] \(damage, horror) ->
      it ("pays the selected damage/horror split " <> show (damage, horror) <> " before flipping") . gameTest $ \self -> do
        (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
        duringTurn self do
          activateVault self vault
          assertNoGlyph "11609b"
          chooseInjury damage horror
          applyAllDamage
          applyAllHorror
          self.damage `shouldReturn` damage
          self.horror `shouldReturn` horror
          self.remainingActions `shouldReturn` 2
          assertGlyph "11609b"

    it "allows injury costs to be assigned to a controlled asset" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
      ally <- self `putAssetIntoPlay` Assets.beatCop
      duringTurn self do
        activateVault self vault
        chooseInjury 1 1
        assignAssetInjury ally DamageToken
        assignAssetInjury ally HorrorToken
        ally.damage `shouldReturn` 1
        ally.horror `shouldReturn` 1
        self.damage `shouldReturn` 0
        self.horror `shouldReturn` 0
        assertGlyph "11609b"

    it "retains the all-horror payment when damage is prohibited" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
      run =<< gameModifier GameSource self CannotBeDamaged
      duringTurn self do
        activateVault self vault
        -- There is just one affordable split, so the cost runner selects it.
        applyAllHorror
        self.damage `shouldReturn` 0
        self.horror `shouldReturn` 2
        assertGlyph "11609b"

    it "does not offer the action when every nonzero split would be prevented" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
      run =<< gameModifier GameSource self CannotBeDamaged
      run =<< gameModifier GameSource self (WillCancelHorror 1)
      duringTurn self do
        vaultActions self vault `shouldReturn` []
        self.remainingActions `shouldReturn` 3
        assertNoGlyph "11609b"

    it "does not cancel an all-horror cost for a negative modifier on absent damage" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
      run =<< gameModifier GameSource self (DamageTaken (-1))
      duringTurn self do
        activateVault self vault
        chooseInjury 0 2
        applyAllHorror
        self.damage `shouldReturn` 0
        self.horror `shouldReturn` 2
        assertGlyph "11609b"

    it "restores the split and injury assignment without paying twice" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
      duringTurn self do
        activateVault self vault
        roundTripPendingGame
        chooseInjury 1 1
        roundTripPendingGame
        applyAllDamage
        applyAllHorror
        self.damage `shouldReturn` 1
        self.horror `shouldReturn` 1
        self.remainingActions `shouldReturn` 2
        assertGlyph "11609b"

    it "does not flip when real Deny Existence cancels the damage payment" . gameTest $ \self -> do
      (location, vault) <- vaultFor self Treacheries.ancientVaultN 2
      deny <- genMyCard self Events.denyExistence
      withProp @"hand" [deny] self
      duringTurn self do
        activateVault self vault
        chooseInjury 2 0
        roundTripPendingGame
        chooseTarget deny
        self.damage `shouldReturn` 0
        self.horror `shouldReturn` 0
        self.remainingActions `shouldReturn` 2
        asDefs self.discard `shouldReturn` [Events.denyExistence]
        assertNoGlyph "11609b"
        field TreacheryPlacement vault `shouldReturn` AttachedToLocation location.id

    for_ [(2, 0), (0, 2)] \(damage, horror) ->
      it ("does not flip when Delay the Inevitable prevents " <> show (damage, horror)) . gameTest $ \self -> do
        (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
        delay <- genMyCard self Events.delayTheInevitable
        withProp @"hand" [delay] self
        withProp @"resources" 5 self
        duringTurn self do
          self `playCard` delay
          eid <- selectJust $ EventWithCardId (toCardId delay)
          activateVault self vault
          chooseInjury damage horror
          roundTripPendingGame
          chooseOptionMatching "use the real Delay the Inevitable reaction" \case
            AbilityLabel {ability} -> abilitySource ability == EventSource eid && abilityIndex ability == 1
            _ -> False
          self.damage `shouldReturn` 0
          self.horror `shouldReturn` 0
          self.remainingActions `shouldReturn` 2
          self.resources `shouldReturn` 3
          asDefs self.discard `shouldReturn` [Events.delayTheInevitable]
          assertNoGlyph "11609b"

    it "does not flip when Perseverance cancels assigned lethal damage" . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
      perseverance <- genMyCard self Events.perseverance
      withProp @"hand" [perseverance] self
      withProp @"resources" 5 self
      withProp @"health" 2 self
      duringTurn self do
        activateVault self vault
        chooseInjury 2 0
        applyAllDamage
        roundTripPendingGame
        chooseTarget perseverance
        resolveAmounts self [("Damage", 2)]
        self.damage `shouldReturn` 0
        self.remainingActions `shouldReturn` 2
        asDefs self.discard `shouldReturn` [Events.perseverance]
        assertNoGlyph "11609b"

    for_ ["zero", "unpaid horror component", "other investigator", "ordinary source"] \negative ->
      it ("does not cancel the pending combined cost for " <> negative) . gameTest $ \self -> do
        (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
        other <- addInvestigator Investigators.rolandBanks
        deny <- genMyCard self Events.denyExistence
        withProp @"hand" [deny] self
        duringTurn self do
          activateVault self vault
          chooseInjury 2 0
          -- Hold the actual payment at its normal optional event window. Call
          -- the real handler without advancing that still-unanswered window.
          env <- get
          let queue = queueToRef $ messageQueueRef env
          before <- liftIO $ readIORef queue
          case negative of
            "zero" -> void $ runQueueT $ Damage.handleCancelDamage (toAttrs self) self.id 0
            "unpaid horror component" -> void $ runQueueT $ Damage.handleCancelHorror (toAttrs self) self.id 1
            "other investigator" -> void $ runQueueT $ Damage.handleCancelDamage (toAttrs other) other.id 1
            _ -> runQueueT $ cancelCombinedInjuryCostPaymentFrom self.id GameSource
          liftIO (readIORef queue) `shouldReturn` before
          assertNoGlyph "11609b"
          -- Complete the genuine outstanding choice, avoiding an abandoned test
          -- queue or a fabricated successful payment.
          chooseTarget deny
          self.remainingActions `shouldReturn` 2
          assertNoGlyph "11609b"

  describe "Vault cost persistence and physical reverse" do
    for_ [(Treacheries.ancientVaultO, "11608b"), (Treacheries.ancientVaultN, "11609b")] \(definition, reverseCode) ->
      it ("keeps the original physical card through the saved story and victory for " <> show reverseCode) . gameTest $ \self -> do
        (_, vault) <- vaultFor self definition 0
        card <- field TreacheryCard vault
        duringTurn self do
          activateVault self vault
          assertGlyph reverseCode
          roundTripPendingGame
          registered <- getCard (toCardId card)
          toCardCode registered `shouldBe` reverseCode
          cdVictoryPoints (toCardDef registered) `shouldBe` Just 1
          restored <- getGame
          map toCardCode (filter ((== toCardId card) . toCardId) $ toList $ gameCards restored) `shouldBe` [reverseCode]
          chooseTarget (toCardId card)
          assertNone $ TreacheryWithId vault
          victory <- getVictoryDisplay
          let matching = filter ((== toCardId card) . toCardId) victory
          map toCardCode matching `shouldBe` [reverseCode]
          map (cdVictoryPoints . toCardDef) matching `shouldBe` [Just 1]
          getSetAsideCardsMatching (CardWithId $ toCardId card) `shouldReturn` []
          Deck deck <- getEncounterDeck
          map toCardId deck `shouldNotSatisfy` elem (toCardId card)
          discarded <- getEncounterDiscard RegularEncounterDeck
          map toCardId discarded `shouldNotSatisfy` elem (toCardId card)
          removed <- gameRemovedFromPlay <$> getGame
          map toCardId removed `shouldNotSatisfy` elem (toCardId card)
          self.remainingActions `shouldReturn` 2

    it "serializes the exact new cost wire shapes and decodes them losslessly" . gameTest $ \self -> do
      (location, vault) <- vaultFor self Treacheries.ancientVaultN 2
      let calc = LocationMaybeFieldCalculation location.id LocationShroud
          source = AbilitySource (TreacherySource vault) 1
          cost = DamageAndHorrorCost source (toTarget self) 1 1
      Aeson.toJSON calc `shouldBe` Aeson.object
        [ "tag" Aeson..= ("LocationMaybeFieldCalculation" :: Text)
        , "contents" Aeson..= [Aeson.toJSON location.id, Aeson.toJSON ("LocationShroud" :: Text)]
        ]
      Aeson.toJSON cost `shouldBe` Aeson.object
        [ "tag" Aeson..= ("DamageAndHorrorCost" :: Text)
        , "contents" Aeson..= [Aeson.toJSON source, Aeson.toJSON (toTarget self), Aeson.toJSON (1 :: Int), Aeson.toJSON (1 :: Int)]
        ]
      for_ [cost, CalculatedDamageAndHorrorCost source calc, CalculatedDiscardAssetCombinedCost calc, DiscardAssetCombinedCost 3] \value ->
        Aeson.fromJSON (Aeson.toJSON value) `shouldBe` Aeson.Success value

vaultFor :: Investigator -> CardDef -> Int -> TestAppT (Location, TreacheryId)
vaultFor self definition shroud = do
  location <- testLocationWith (shroudL ?~ Static shroud)
  self `moveTo` location
  card <- genCard definition
  (tid, message) <- Helpers.createTreacheryAt card Limbo
  run message
  run $ Revelation self.id (TreacherySource tid)
  field TreacheryPlacement tid `shouldReturn` AttachedToLocation location.id
  pure (location, tid)

vaultActions :: Investigator -> TreacheryId -> TestAppT [Ability]
vaultActions self vault = filter ((== 1) . abilityIndex) <$> self `getActionsFrom` vault

activateVault :: Investigator -> TreacheryId -> TestAppT ()
activateVault self vault = do
  [ability] <- vaultActions self vault
  self `useAbility` ability

finishAssetPayment :: TestAppT ()
finishAssetPayment = chooseOptionMatching "finish paying the printed asset total" \case
  Label "$done" [] -> True
  _ -> False

chooseInjury :: Int -> Int -> TestAppT ()
chooseInjury damage horror = chooseOptionMatching "choose the printed combined injury cost" \case
  CostLabel (DamageAndHorrorCost _ _ d h) _ -> d == damage && h == horror
  _ -> False

assignAssetInjury :: AssetId -> GameTokenType -> TestAppT ()
assignAssetInjury aid token = chooseOptionAcrossQuestions "assign the paid injury to the controlled asset" \case
  ComponentLabel (AssetComponent aid' token') _ -> aid == aid' && token == token'
  _ -> False

assertGlyph :: CardCode -> TestAppT ()
assertGlyph code = selectCount (StoryIs code) `shouldReturn` 1

assertNoGlyph :: CardCode -> TestAppT ()
assertNoGlyph code = selectCount (StoryIs code) `shouldReturn` 0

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
