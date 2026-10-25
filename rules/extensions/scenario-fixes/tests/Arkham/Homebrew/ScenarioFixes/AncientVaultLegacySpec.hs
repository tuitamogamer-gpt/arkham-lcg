module Arkham.Homebrew.ScenarioFixes.AncientVaultLegacySpec (spec) where

import Arkham.Asset.Cards qualified as Assets
import Arkham.Asset.Types (Field (AssetCard))
import Arkham.Card (cdVictoryPoints, toCardDef)
import Arkham.Classes.HasGame (getGame)
import Arkham.Cost (Payment (ActionPayment))
import Arkham.Helpers.Message qualified as Helpers
import Arkham.Helpers.Scenario (getVictoryDisplay)
import Arkham.I18n
import Arkham.Location.Types (shroudL)
import Arkham.Matcher hiding (AssetCard)
import Arkham.Message.Lifted qualified as Lifted
import Arkham.Placement
import Arkham.Projection
import Arkham.Queue (queueToRef)
import Arkham.Scenarios.TheDrownedCity.TheGrandVault.Helpers (scenarioI18n)
import Arkham.Treachery.CardDefs.TheDrownedCity.TheGrandVault qualified as Treacheries
import Arkham.Treachery.Types (Field (TreacheryCard, TreacheryPlacement))
import Data.Aeson qualified as Aeson
import TestImport.New

-- Compatibility fixtures reproduce the message/question shapes emitted by
-- upstream 03a7f1e's AncientVaultO/N handlers. They are not recordings from an
-- installed old runtime. The old action has already been paid; completing its
-- saved effect must not start a new payment under the corrected cost model.
spec :: Spec
spec = describe "saved Ancient Vault effects from the previous native profile" do
  it "resumes O's old action-only receipt before the first effect without a free flip" . gameTest $ \self -> do
    (_, vault) <- vaultFor self Treacheries.ancientVaultO 2
    flashlight <- self `putAssetIntoPlay` Assets.flashlight
    assetCard <- field AssetCard flashlight
    duringTurn self do
      -- An old WhenActivateAbility checkpoint can precede this queued effect.
      -- Its receipt has the paid action but no asset payment: the old runner
      -- had not yet offered the discard choice.
      withProp @"remainingActions" 2 self
      push $ UseCardAbility self.id (TreacherySource vault) 1 [] (ActionPayment 1)
      roundTripPendingGame
      runMessages
      selectCount (StoryIs "11608b") `shouldReturn` 0
      assertAny $ AssetWithId flashlight
      self.remainingActions `shouldReturn` 2
      roundTripPendingGame
      chooseTarget flashlight
      assertNone $ AssetWithId flashlight
      discarded <- self.discard
      map toCardId discarded `shouldBe` [toCardId assetCard]
      selectCount (StoryIs "11608b") `shouldReturn` 1
      self.remainingActions `shouldReturn` 2

  it "resumes N's old action-only receipt before offering the unpaid injury effect" . gameTest $ \self -> do
    (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
    duringTurn self do
      withProp @"remainingActions" 2 self
      push $ UseCardAbility self.id (TreacherySource vault) 1 [] (ActionPayment 1)
      roundTripPendingGame
      runMessages
      selectCount (StoryIs "11609b") `shouldReturn` 0
      self.damage `shouldReturn` 0
      self.horror `shouldReturn` 0
      self.remainingActions `shouldReturn` 2
      roundTripPendingGame
      resolveAmounts self [("$damage", 1), ("$horror", 1)]
      applyAllDamage
      applyAllHorror
      self.damage `shouldReturn` 1
      self.horror `shouldReturn` 1
      selectCount (StoryIs "11609b") `shouldReturn` 1
      self.remainingActions `shouldReturn` 2

  it "resumes O's queued and partially completed asset choice without charging or discarding twice" . gameTest $ \self -> do
    (_, vault) <- vaultFor self Treacheries.ancientVaultO 3
    knife <- self `putAssetIntoPlay` Assets.knife
    flashlight <- self `putAssetIntoPlay` Assets.flashlight
    knifeCard <- field AssetCard knife
    flashlightCard <- field AssetCard flashlight
    vaultCard <- field TreacheryCard vault
    duringTurn self do
      -- The original action cost was one action, before its effect emitted
      -- DoStep. Preserve that historical boundary rather than paying again.
      withProp @"remainingActions" 2 self
      push $ DoStep 3 $ UseCardAbility self.id (TreacherySource vault) 1 [] (ActionPayment 1)
      roundTripPendingGame
      runMessages
      chooseTarget knife
      assertNone $ AssetWithId knife
      assertAny $ AssetWithId flashlight
      selectCount (StoryIs "11608b") `shouldReturn` 0
      self.remainingActions `shouldReturn` 2
      -- This is the second, already visible legacy target choice, with the
      -- first physical asset in discard and only two resource points left.
      roundTripPendingGame
      chooseTarget flashlight
      assertNone $ AssetWithId flashlight
      self.remainingActions `shouldReturn` 2
      discarded <- self.discard
      map toCardId discarded `shouldMatchList` [toCardId knifeCard, toCardId flashlightCard]
      selectCount (StoryIs "11608b") `shouldReturn` 1
      roundTripPendingGame
      chooseTarget (toCardId vaultCard)
      assertNone $ TreacheryWithId vault
      assertPhysicalVictory vaultCard "11608b"
      self.remainingActions `shouldReturn` 2

  for_ [(2, 0), (1, 1), (0, 2)] \(damage, horror) ->
    it ("resumes N's saved amount choice " <> show (damage, horror) <> " once without another action") . gameTest $ \self -> do
      (_, vault) <- vaultFor self Treacheries.ancientVaultN 2
      vaultCard <- field TreacheryCard vault
      duringTurn self do
        withProp @"remainingActions" 2 self
        -- Exact ChooseAmounts structure from the pinned old UseThisAbility
        -- handler. Its answer is ResolveAmounts, not the new CostLabel path.
        runQueueT $ scenarioI18n $ Lifted.chooseAmounts
          self.id
          (ikey' "label.ancientVault.takeDamageAndHorror")
          (TotalAmountTarget 2)
          [("$damage", (0, 2)), ("$horror", (0, 2))]
          (toTarget vault)
        runMessages
        roundTripPendingGame
        resolveAmounts self [("$damage", damage), ("$horror", horror)]
        roundTripPendingGame
        applyAllDamage
        applyAllHorror
        self.damage `shouldReturn` damage
        self.horror `shouldReturn` horror
        self.remainingActions `shouldReturn` 2
        selectCount (StoryIs "11609b") `shouldReturn` 1
        roundTripPendingGame
        chooseTarget (toCardId vaultCard)
        assertNone $ TreacheryWithId vault
        assertPhysicalVictory vaultCard "11609b"
        self.damage `shouldReturn` damage
        self.horror `shouldReturn` horror
        self.remainingActions `shouldReturn` 2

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

assertPhysicalVictory :: Card -> CardCode -> TestAppT ()
assertPhysicalVictory card reverseCode = do
  victory <- getVictoryDisplay
  let physical = filter ((== toCardId card) . toCardId) victory
  map toCardCode physical `shouldBe` [reverseCode]
  map (cdVictoryPoints . toCardDef) physical `shouldBe` [Just 1]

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
