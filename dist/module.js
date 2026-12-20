import { MasteryActor } from './documents/actor.js';
import { MasteryItem } from './documents/item.js';
import { registerMasteryCombatDocument } from './documents/combat.js';
import { MasteryCharacterSheet } from './sheets/character-sheet.js';
import { MasteryNpcSheet } from './sheets/npc-sheet.js';
import { MasterySummonSheet } from './sheets/summon-sheet.js';
import { MasteryItemSheet } from './sheets/item-sheet.js';
import { ArtifactSheetV2 } from './sheets/artifact-sheet-v2.js';
// Combat hooks are imported dynamically to avoid build errors if dist/combat doesn't exist yet
// import { initializeCombatHooks } from '../dist/combat/initiative.js';
import { calculateStones } from './utils/calculations.js';
import { renderSpecials, resolvePowerSheetLevelDisplay } from './utils/power-rendering.js';
import { NPC_EXTRA_POWERS_UPDATE, NPC_ATTACK_SPECIALS_UPDATE, NPC_REACTIONS_UPDATE, preserveNpcExtraPowersInSystemUpdate, preserveNpcAttackSpecialsInSystemUpdate, } from './utils/npc-attack-model.js';
import { initializeTokenActionSelector } from './token-action-selector.js';
import { registerStatusHud } from './system/status-hud.js';
import { refreshRadialMenuActionLabelsIfOpenForActor } from './token-radial-menu.js';
import { initializeTurnIndicator } from './turn-indicator.js';
import { initializeBloodPoolHooks } from './utils/blood-pool.js';
import { initializeInitiativeOrder } from './combat/initiative-roll.js';
import { canViewerSeeEndTurn, userMayEndCurrentTurn } from './combat/end-turn.js';
import { resolveCurrentCombatantId } from './ui/combat-carousel-helpers.js';
import { actorHasSurprise, effectCarriesSurprise, pinSurprisedInitiative, statusListHasSurprise } from './combat/surprise.js';
import { handleRadialMenuOpened, handleRadialMenuClosed } from './radial-menu/rendering.js';
import { registerAttackRollClickHandler } from './chat/attack-roll-handler.js';
import { registerDamageCardChatHooks } from './dice/damage-dialog.js';
import { registerRaisePlanChatHooks } from './combat/attack-executor.js';
// Import combat-related modules statically
import { PassiveSelectionDialog } from './sheets/passive-selection-dialog.js';
import { showTowerWizardDialog } from './creation/tower-wizard/tower-wizard-dialog.js';
import { showEncounterForgeDialog } from './creation/encounter-forge/encounter-forge-dialog.js';
import { showCharacterImportDialog } from './import/character-import-dialog.js';
import { downloadMasteryCharacterJson, exportMasteryCharacterJson, } from './import/character-export.js';
import { importMasteryCharacter, importMasteryCharacterFromJson, validateCharacterImportDocument, validateCharacterImportJson, parseCharacterImportJson, } from './import/character-import.js';
import { CHARACTER_IMPORT_SCHEMA_VERSION } from './import/character-import-types.js';
import { CombatCarouselApp } from './ui/combat-carousel.js';
import { registerCombatCarouselRenameHooks } from './ui/combat-carousel-rename.js';
import { installTooltipPassthrough } from './ui/tooltip-passthrough.js';
import { registerFormFieldStampHooks, rootFromHookHtml, stampUnnamedFormFields } from './ui/stamp-form-fields.js';
import { installFadedUiUnlock, installStuckOverlayCleanup, } from './ui/foundry-chrome.js';
import { StartEncounterDialog } from './ui/start-encounter-dialog.js';
import { initializeStoneHooks } from './stones/stone-hooks.js';
import { applyPassiveTriggerToCombat, applyPassiveTrigger, applyBuffTriggersOnActivate, clearTempHPSourcesForBuffEffect, clearTempHPSourcesForCombat, } from './combat/passive-triggers.js';
import { clearPhasingForCombat, removeAugmentCharges, registerPhasingSettings, } from './combat/phasing.js';
import { registerStressBreakdownSettings } from './combat/stress-breakdown.js';
import { registerMisfortuneTokenSettings } from './system/misfortune-tokens.js';
import { registerUnluckSettings } from './system/unluck.js';
import { registerActiveChallengeSettings } from './rules/active-challenge.js';
import { registerKnownNpcSettings } from './system/known-npcs.js';
import { initializeKnownNpcsBar } from './ui/known-npcs-bar.js';
import { registerMinorExpressionsBarSettings } from './system/minor-expressions-bar.js';
import { initializeMinorExpressionsBar } from './ui/minor-expressions-bar.js';
import { registerHealingBarSettings } from './system/healing-bar.js';
import { initializeHealingBar } from './ui/healing-bar.js';
import { registerGmEffectsBarSettings } from './system/gm-effects-bar.js';
import { initializeGmEffectsBar } from './ui/gm-effects-bar.js';
import { registerApplySpecialRegionBehavior } from './regions/apply-special-behavior.js';
import { registerRulesJournalHooks } from './rules-journals/rules-index.js';
import { initializeSpecialTokenArea, registerSpecialTokenAreaSettings } from './ui/special-token-area.js';
import { registerCarouselClientSettings } from './ui/combat-carousel-settings.js';
import { registerPowerWeavingSettings } from './power-weaving/weave-settings.js';
import { initializeEncounterStart, beginEncounter, launchLiveCombat } from './combat/encounter-start.js';
import { buildEncounterSetupStatus, forceEncounterDialog, forceEncounterDialogForAll, } from './combat/encounter-setup-status.js';
import { registerEncounterSocket } from './combat/encounter-socket.js';
import { canCurrentUserUpdateDocument, isDesignatedActorWriter } from './combat/combat-permissions.js';
import { findShutdownCombat } from './combat/combat-shutdown.js';
import { initializeSceneControls, initializeTokenHUDButton } from './ui/scene-controls-mastery.js';
import { initializeLightingSceneControls } from './vision/lighting-scene-controls.js';
import { installVisionRangeCap, registerSceneLightingHooks } from './vision/scene-lighting-foundry.js';
import { applyPlayerVisionToCreateData, planTokenCreateSightUpdate, runPlayerVisionDefaultsMigration, } from './vision/token-vision-defaults.js';
import { initializeSceneEditor } from './scene-editor/register.js';
import { initializeHitBlockerProbe } from './debug/hit-blocker-probe.js';
import { initializeStonePowersFlow } from './combat/stone-powers-flow.js';
import { arePlayerStonesReadyForRound, initializeStoneRoundGate, isStonePowersDone, } from './combat/stone-round-gate.js';
import { registerDivineClashSettings } from './divine-clash/divine-clash-settings.js';
import { registerEpicMasteryRollSettings } from './epic-roll/epic-mastery-roll-settings.js';
import { initializeEpicMasteryRoll } from './epic-roll/register-epic-mastery-roll.js';
import { initializeQuickD8Bar } from './ui/quick-d8-bar.js';
import { initializeTyhraCalendar } from './calendar/tyhra-calendar-hooks.js';
import { initializeProseMirrorFontColor } from './editor/prosemirror-font-color.js';
import { registerImageUrlShareHooks } from './ui/image-url-share.js';
import { requestEpicMasteryRoll } from './epic-roll/epic-mastery-roll-config-dialog.js';
import { getActiveEpicMasteryRollSession } from './epic-roll/epic-mastery-roll-session.js';
import { initializeDivineClashHooks } from './divine-clash/divine-clash-hooks.js';
import { registerTokenAutoRotateHooks } from './combat/token-auto-rotate.js';
import { initializeArtifactAwakening } from './artifacts/artifact-awakening.js';
import { seedGeneralItemsStorage } from './utils/seed-general-items.js';
import { seedArtifactLibrary, forceRefreshEchoArtifactLibrary } from './utils/seed-artifact-library.js';
import { getEchoArtifactIcon, getItemIcon, getItemIconHintFromCreateData, getItemIconHintFromItem, normalizeWeaponNameKey, } from './utils/item-icons.js';
import { actorHasPostCreationSnapshot, resetActorProgressToPostCreation } from './utils/xp-post-creation.js';
import { openXpHistoryDialog } from './utils/xp-history.js';
import { confirmAndApplySafeHavenRestToAllCharacters } from './utils/safe-haven-rest.js';
import { getPowerDefinitionRank } from './utils/power-definition-rank.js';
import { applyMasteryStatusEffects } from './system/status-effects.js';
import { registerTemplatesCutoverSetting, runTemplatesCutover } from './migrations/templates-cutover.js';
import { registerXpCurrentStepCutoverSetting, runXpCurrentStepCutover, } from './migrations/xp-currentstep-cutover.js';
import { registerArtifactSpecBackfillSetting, runArtifactSpecBackfill, } from './migrations/artifact-spec-backfill.js';
import { registerEchoArtifactTreeMigrationSetting, runEchoArtifactTreeMigration, } from './migrations/echo-artifact-tree-migration.js';
import { registerEchoArtifactDedupeMigrationSetting, runEchoArtifactDedupeMigration, } from './migrations/echo-artifact-dedupe-migration.js';
import { registerV099SchemaSetting, runV099CoreMigration } from './progression/v099-migration.js';
import { buildValueTableHtml } from './progression/build-value.js';
import { DF_CORE_RULES_VERSION, nextLifetimeXp } from './progression/v099-rules.js';
import { runElorianStrideMigration } from './migrations/elorian-stride-migration.js';
import { runLyrianEchoMigration } from './migrations/lyrian-echo-migration.js';
import { registerV0996WorldMigrationSetting } from './migrations/v0996-world-migration.js';
import { runEchoStoneSupportResyncMigration } from './migrations/echo-stone-support-resync.js';
import { runTitanScarsAffinityMigration } from './migrations/titan-scars-affinity-migration.js';
import { runSpecialEffectRenameMigration } from './migrations/special-effect-rename-migration.js';
import { registerRulesV2AlignmentMigrationSetting, runRulesV2AlignmentMigration, } from './migrations/rules-v2-alignment-migration.js';
import { registerSpeed8mMigrationSetting, runSpeed8mMigration, } from './migrations/speed-8m-migration.js';
import { registerSummonV2MigrationSetting, runSummonV2Migration, } from './migrations/summon-v2-migration.js';
import { runSummonSkillDiceRefundMigration } from './migrations/summon-skill-dice-refund-migration.js';
import { registerPaperdollSlotCanonicalSetting, runPaperdollSlotCanonical, } from './migrations/paperdoll-slot-canonical.js';
import { registerArtifactEchoLinkMigrationSetting, runArtifactEchoLinkMigration, } from './migrations/artifact-echo-link-migration.js';
import { registerAbCriticalMilestonesMigrationSetting, runAbCriticalMilestonesMigration, } from './migrations/ab-critical-milestones-migration.js';
import { registerPowerTemplateResyncMigrationSetting, runPowerTemplateResyncMigration, } from './migrations/power-template-resync-migration.js';
import { registerArtifactEchoActivationMigrationSetting, runArtifactEchoActivationMigration, } from './migrations/artifact-echo-activation-migration.js';
import { registerArtifactDefaultActiveMigrationSetting, runArtifactDefaultActiveMigration, } from './migrations/artifact-default-active-migration.js';
// Dice roller functions are imported in sheets where needed
// Register Handlebars helpers immediately (before init hook)
// This ensures they are available when templates are first rendered
registerHandlebarsHelpersImmediate();
/**
 * Register all world/client settings as early as possible in `init` so
 * migrations in `ready` still work when a later init step throws.
 */
function registerAllMasteryInitSettings() {
    registerV099SchemaSetting();
    registerSystemSettings();
    registerDivineClashSettings();
    registerEpicMasteryRollSettings();
    registerPhasingSettings();
    registerTemplatesCutoverSetting();
    registerXpCurrentStepCutoverSetting();
    registerArtifactSpecBackfillSetting();
    registerArtifactEchoLinkMigrationSetting();
    registerArtifactEchoActivationMigrationSetting();
    registerArtifactDefaultActiveMigrationSetting();
    registerEchoArtifactTreeMigrationSetting();
    registerEchoArtifactDedupeMigrationSetting();
    registerPaperdollSlotCanonicalSetting();
    registerAbCriticalMilestonesMigrationSetting();
    registerPowerTemplateResyncMigrationSetting();
    registerV0996WorldMigrationSetting();
    registerRulesV2AlignmentMigrationSetting();
    registerSpeed8mMigrationSetting();
    registerSummonV2MigrationSetting();
    registerStressBreakdownSettings();
    registerMisfortuneTokenSettings();
    registerUnluckSettings();
    registerActiveChallengeSettings();
    registerKnownNpcSettings();
    registerMinorExpressionsBarSettings();
    registerHealingBarSettings();
    registerGmEffectsBarSettings();
    registerSpecialTokenAreaSettings();
    registerCarouselClientSettings();
    registerPowerWeavingSettings();
}
/**
 * Initialize the Mastery System
 * This hook is called once when Foundry first starts up
 */
Hooks.once('init', async function () {
    registerFormFieldStampHooks();
    const sysVer = typeof game !== 'undefined' && game.system?.version
        ? String(game.system.version)
        : '?.?.?';
    const versionInner = `  Version: ${sysVer}`.slice(0, 57).padEnd(57);
    registerAllMasteryInitSettings();
    registerRulesJournalHooks();
    // Register custom Document classes
    CONFIG.Actor.documentClass = MasteryActor;
    CONFIG.Item.documentClass = MasteryItem;
    registerMasteryCombatDocument();
    // Register custom sheet application classes before optional init steps that
    // may throw on v14 (status effects, legacy shims, etc.).
    const coreActorSheet = foundry.appv1?.sheets?.ActorSheet;
    if (coreActorSheet) {
        try {
            foundry.documents.collections.Actors.unregisterSheet('core', coreActorSheet);
        }
        catch (err) {
            console.warn('Mastery System | Could not unregister core ActorSheet', err);
        }
    }
    foundry.documents.collections.Actors.registerSheet('mastery-system', MasteryCharacterSheet, {
        types: ['character'],
        makeDefault: true,
        label: 'Character Sheet'
    });
    // Register NPC sheet
    foundry.documents.collections.Actors.registerSheet('mastery-system', MasteryNpcSheet, {
        types: ['npc'],
        makeDefault: true,
        label: 'Mastery NPC Sheet'
    });
    foundry.documents.collections.Actors.registerSheet('mastery-system', MasterySummonSheet, {
        types: ['summon'],
        makeDefault: true,
        label: 'Summon Sheet'
    });
    const coreItemSheet = foundry.appv1?.sheets?.ItemSheet;
    if (coreItemSheet) {
        try {
            foundry.documents.collections.Items.unregisterSheet('core', coreItemSheet);
        }
        catch (err) {
            console.warn('Mastery System | Could not unregister core ItemSheet', err);
        }
    }
    // Re-register cleanly so older builds that registered MasteryItemSheet for *all*
    // item types (incl. artifact) no longer offer the legacy artifact-sheet.hbs.
    try {
        foundry.documents.collections.Items.unregisterSheet('mastery-system', MasteryItemSheet);
    }
    catch (err) {
        console.warn('Mastery System | Could not unregister prior MasteryItemSheet registration', err);
    }
    try {
        foundry.documents.collections.Items.unregisterSheet('mastery-system', ArtifactSheetV2);
    }
    catch (err) {
        console.warn('Mastery System | Could not unregister prior ArtifactSheetV2 registration', err);
    }
    foundry.documents.collections.Items.registerSheet('mastery-system', MasteryItemSheet, {
        types: ['power', 'echo', 'schtick', 'condition', 'weapon', 'armor', 'shield', 'gear'],
        makeDefault: true,
        label: 'Item Sheet'
    });
    foundry.documents.collections.Items.registerSheet('mastery-system', ArtifactSheetV2, {
        types: ['artifact'],
        makeDefault: true,
        label: 'Artifact Sheet'
    });
    // Replace Foundry's default status-effects list with the Mastery-System
    // specials catalog so the token HUD radial shows only system conditions.
    try {
        applyMasteryStatusEffects();
    }
    catch (err) {
        console.warn('Mastery System | Could not apply mastery status effects', err);
    }
    exposeMasterySystemApi();
    // Setup XP Management inline in settings
    setupXpManagementInline();
    // Handlebars helpers are already registered in registerHandlebarsHelpersImmediate()
    // Verify critical helpers are available
    if (!Handlebars.helpers.length) {
        console.warn('Mastery System | length helper not found, re-registering...');
        Handlebars.registerHelper('length', function (value) {
            if (value === null || value === undefined)
                return 0;
            if (Array.isArray(value))
                return value.length;
            if (typeof value === 'string')
                return value.length;
            if (typeof value === 'object')
                return Object.keys(value).length;
            return 0;
        });
    }
    // Register CONFIG constants
    registerConfigConstants();
    // Initialize scene controls
    initializeSceneControls();
    // Scene lighting (Daylight / Dim / Night / Darkness) — GM control + Watch-driven AUTO.
    initializeLightingSceneControls();
    registerSceneLightingHooks();
    installVisionRangeCap();
    initializeTokenHUDButton();
    initializeSceneEditor();
    initializeHitBlockerProbe();
    initializeKnownNpcsBar();
    initializeMinorExpressionsBar();
    initializeHealingBar();
    initializeGmEffectsBar();
    initializeSpecialTokenArea();
    try {
        if (registerApplySpecialRegionBehavior()) {
            console.info('Mastery System | registered Region Behavior "applySpecial"');
        }
    }
    catch (err) {
        console.warn('Mastery System | Apply Specials Region Behavior registration failed', err);
    }
    // GM-only "Encounter erzeugen" button in the Actors directory header.
    Hooks.on('renderActorDirectory', (_app, html) => {
        if (!game.user?.isGM)
            return;
        const root = html instanceof HTMLElement ? html : html?.[0] ?? null;
        if (!root)
            return;
        const host = root.querySelector('.directory-header .header-actions') ||
            root.querySelector('.directory-header .action-buttons') ||
            root.querySelector('.directory-header') ||
            root.querySelector('.header-actions');
        if (!host)
            return;
        if (!root.querySelector('.eg-open-encounter-generator')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'eg-open-encounter-generator';
            btn.innerHTML = '<i class="fas fa-dragon"></i> Encounter';
            btn.title = 'Encounter Forge';
            btn.addEventListener('click', (ev) => {
                ev.preventDefault();
                showEncounterForgeDialog();
            });
            host.appendChild(btn);
        }
        if (!root.querySelector('.ms-open-character-import')) {
            const importBtn = document.createElement('button');
            importBtn.type = 'button';
            importBtn.className = 'ms-open-character-import';
            importBtn.innerHTML = '<i class="fas fa-file-import"></i> Import Character';
            importBtn.title = 'Homepage character JSON importieren';
            importBtn.addEventListener('click', (ev) => {
                ev.preventDefault();
                showCharacterImportDialog();
            });
            host.appendChild(importBtn);
        }
    });
    // Initialize stone powers flow system
    initializeStonePowersFlow();
    initializeStoneRoundGate();
    void import('./combat/combat-undo.js').then(({ registerCombatUndoHooks }) => registerCombatUndoHooks());
    // Initialize Divine Clash hooks
    initializeDivineClashHooks();
    registerTokenAutoRotateHooks();
    // Initialize Artifact Awakening system
    initializeArtifactAwakening();
    // Initialize combat hooks
    // Register combatStart hook directly here
    Hooks.on('combatStart', async (combat) => {
        try {
            const { ensureEncounterSetupStarted } = await import('./combat/encounter-start.js');
            await ensureEncounterSetupStarted(combat);
            CombatCarouselApp.open();
            if (game.user?.isGM) {
                const { syncCombatTurnToHighestInitiativeFirst } = await import('./combat/initiative-roll.js');
                if (typeof combat.setupTurns === 'function') {
                    await combat.setupTurns();
                }
                await syncCombatTurnToHighestInitiativeFirst(combat);
            }
            const { resumePlayerEncounterSetup } = await import('./combat/player-encounter-setup.js');
            void resumePlayerEncounterSetup(combat);
        }
        catch (error) {
            console.error('Mastery System | Error in combat start sequence', error);
        }
    });
    /** Close carousel UI and body class — use on combatEnd and deleteCombat (Foundry may emit only one). */
    const closeMasteryCombatCarouselUI = () => {
        try {
            CombatCarouselApp.close();
        }
        catch (e) {
            console.warn('Mastery System | Carousel close failed', e);
        }
        try {
            document.body.classList.remove('mastery-carousel-open');
        }
        catch {
            /* ignore */
        }
    };
    // Close carousel when combat ends (normal end)
    Hooks.on('combatEnd', () => {
        closeMasteryCombatCarouselUI();
    });
    // Encounter deleted from sidebar etc. — combatEnd may not fire
    Hooks.on('deleteCombat', () => {
        closeMasteryCombatCarouselUI();
    });
    // Recovery: carousel left open when no active encounter (reload, scene swap, etc.)
    // — and the reverse: after a page reload during a running encounter,
    // combatStart won't re-fire, so reopen the carousel from the combat state.
    Hooks.on('canvasReady', () => {
        try {
            const combat = game.combat;
            if (!combat && CombatCarouselApp.instance) {
                closeMasteryCombatCarouselUI();
            }
            else if (combat?.started || combat?.flags?.['mastery-system']?.encounterSetup?.started) {
                const carousel = CombatCarouselApp.instance;
                if (!carousel || !carousel.rendered) {
                    CombatCarouselApp.open();
                }
            }
        }
        catch {
            /* ignore */
        }
    });
    // Update carousel when combat changes (Stone Powers bei Rundenwechsel: stone-hooks Pipeline)
    Hooks.on('updateCombat', async (combat) => {
        const carousel = CombatCarouselApp.instance;
        if (carousel && carousel.rendered) {
            carousel.render({ force: false });
        }
    });
    /**
     * Update initiative display in combat tracker for a specific combatant
     * @param combatant - The combatant to update
     * @param $html - Optional jQuery object of the combat tracker HTML (for use in renderCombatTracker hook)
     */
    function updateInitiativeDisplayInTracker(combatant, $html) {
        if (!combatant || !combatant.id)
            return;
        // Get current initiative value - use fresh from combat.combatants
        const combat = game.combat;
        if (!combat)
            return;
        const freshCombatant = combat.combatants.get(combatant.id);
        if (!freshCombatant)
            return;
        // Try to get initiative from msInitiativeValue flag first (set by Initiative Shop)
        // Fall back to combatant.initiative if flag is not set
        const flagValue = freshCombatant.getFlag('mastery-system', 'msInitiativeValue');
        const initiativeValue = (flagValue !== null && flagValue !== undefined) ? flagValue : (freshCombatant.initiative ?? 0);
        // Find the combatant element - use provided HTML or find in tracker
        let $combatant;
        if ($html) {
            // Use provided HTML (from renderCombatTracker hook)
            $combatant = $html.find(`[data-combatant-id="${combatant.id}"]`);
        }
        else {
            // Find the combat tracker app
            const combatTrackerApp = ui.combat;
            if (!combatTrackerApp || !combatTrackerApp.element)
                return;
            const $tracker = $(combatTrackerApp.element);
            $combatant = $tracker.find(`[data-combatant-id="${combatant.id}"]`);
        }
        if ($combatant.length === 0)
            return;
        const $tokenName = $combatant.find('.token-name');
        if ($tokenName.length === 0)
            return;
        // Remove existing initiative display / stone-ready mark
        $tokenName.find('.ms-initiative-value, .ms-stone-ready-mark').remove();
        // PC stone-assignment ready mark next to Initiative (✓ done / ✗ still open).
        const actor = freshCombatant.actor;
        if (actor?.type === 'character') {
            const round = Math.max(1, Number(combat.round) || 1);
            const done = isStonePowersDone(combat, String(freshCombatant.id), round);
            const mark = $(`<span class="ms-stone-ready-mark${done ? ' is-ready' : ' is-pending'}" title="${done ? 'Stone assignment confirmed' : 'Stone assignment still open'}">${done ? '✓' : '✗'}</span>`);
            $tokenName.prepend(mark);
        }
        // Add updated initiative value
        const $initiativeSpan = $('<span class="ms-initiative-value">[' + initiativeValue + ']</span>');
        $tokenName.prepend($initiativeSpan);
    }
    // Update carousel when combatants change
    Hooks.on('createCombatant', (combatant) => {
        const carousel = CombatCarouselApp.instance;
        if (carousel && carousel.rendered) {
            carousel.render({ force: false });
        }
        const actor = combatant?.actor;
        if (actor && actorHasSurprise(actor)) {
            const parent = combatant.parent ?? combatant.combat;
            void pinSurprisedInitiative(actor, parent);
        }
    });
    Hooks.on('updateCombatant', (_combat, combatant) => {
        // Update carousel
        const carousel = CombatCarouselApp.instance;
        if (carousel && carousel.rendered) {
            carousel.render({ force: false });
        }
        // Update initiative display in combat tracker
        updateInitiativeDisplayInTracker(combatant);
    });
    Hooks.on('deleteCombatant', () => {
        const carousel = CombatCarouselApp.instance;
        if (carousel && carousel.rendered) {
            carousel.render({ force: false });
        }
    });
    // Update carousel when canvas is ready (tokens might have changed)
    Hooks.on('canvasReady', () => {
        const carousel = CombatCarouselApp.instance;
        if (carousel && carousel.rendered) {
            carousel.render({ force: false });
        }
    });
    registerCombatCarouselRenameHooks();
    // Opt-in console diagnostics (quiet by default).
    try {
        const g = game;
        void import('./utils/npc-targeting-debug.js').then((m) => {
            g.masteryNpcTargetingDebug = m.setNpcTargetingDebug;
        });
        void import('./combat/threatened-ranged.js').then((m) => {
            g.masteryThreatenedRangedDebug = m.setThreatenedRangedDebug;
        });
    }
    catch {
        /* ignore */
    }
    function bindStartEncounterClick() {
        const w = window;
        if (w._msStartEncounterClickBound)
            return;
        w._msStartEncounterClickBound = true;
        document.addEventListener('click', (ev) => {
            const target = ev.target;
            if (!target?.closest?.('.ms-start-encounter-btn'))
                return;
            ev.preventDefault();
            ev.stopPropagation();
            void StartEncounterDialog.open();
        }, true);
    }
    bindStartEncounterClick();
    function bindShutdownCombatClick() {
        const w = window;
        if (w._msShutdownCombatClickBound)
            return;
        w._msShutdownCombatClickBound = true;
        document.addEventListener('click', (ev) => {
            const target = ev.target;
            if (!target?.closest?.('.ms-shutdown-combat-btn'))
                return;
            ev.preventDefault();
            ev.stopPropagation();
            void (async () => {
                const { shutDownCombat } = await import('./combat/combat-shutdown.js');
                await shutDownCombat();
            })();
        }, true);
    }
    bindShutdownCombatClick();
    function bindEndTurnClick() {
        const w = window;
        if (w._msEndTurnClickBound)
            return;
        w._msEndTurnClickBound = true;
        document.addEventListener('click', (ev) => {
            const target = ev.target;
            const btn = target?.closest?.('.js-end-turn, .ms-end-turn-btn, .js-next-turn, [data-action="msEndTurn"], [data-action="nextTurn"]');
            if (!btn)
                return;
            if (btn.closest?.('[data-action="nextRound"], .js-next-round'))
                return;
            ev.preventDefault();
            ev.stopPropagation();
            ev.stopImmediatePropagation();
            void (async () => {
                const { requestEndTurn } = await import('./combat/end-turn.js');
                await requestEndTurn();
            })();
        }, true);
    }
    bindEndTurnClick();
    // Hide initiative roll button (d20) and add passive selection button in combat tracker
    // Also add End Turn button for current combatant
    Hooks.on('renderCombatTracker', (_app, html) => {
        stampUnnamedFormFields(rootFromHookHtml(html));
        // Convert html to jQuery if needed (Foundry v13 compatibility)
        let $html;
        try {
            if (html && typeof html === 'object') {
                // Check if it's already a jQuery object
                if (html.jquery !== undefined && html.find !== undefined) {
                    $html = html;
                }
                else if (html instanceof HTMLElement || html instanceof DocumentFragment) {
                    $html = $(html);
                }
                else if (html.length !== undefined && html[0] instanceof HTMLElement) {
                    // Might be a jQuery-like object
                    $html = $(html);
                }
                else {
                    // Try to wrap it
                    $html = $(html);
                }
            }
            else {
                $html = $(html);
            }
        }
        catch (e) {
            console.error('Mastery System | Error converting html to jQuery in renderCombatTracker:', e);
            return;
        }
        // Hide all initiative roll buttons
        $html.find('button[data-action="rollInitiative"]').css('display', 'none');
        // DF 2026: Pursuit Track meter retired — no GM Pursuit button. Flee uses combat/flee.ts.
        $html.find('.ms-pursuit-open').remove();
        const trackerCombat = game.combat;
        const trackerPreparing = !!(trackerCombat &&
            !trackerCombat.started &&
            trackerCombat.flags?.['mastery-system']?.encounterSetup?.started);
        const foundryStartLabel = trackerPreparing
            ? game.i18n?.localize('MASTERY.encounterSetup.startCombat') || 'Start Combat'
            : game.i18n?.localize('MASTERY.startEncounter.start') || 'Prepare Combat';
        $html.find('[data-action="startCombat"]').attr({
            'data-tooltip': foundryStartLabel,
            'aria-label': foundryStartLabel,
            title: foundryStartLabel,
        });
        $html.find('.ms-start-encounter-bar').remove();
        const startLabel = game.i18n?.localize('MASTERY.startEncounter.start') || 'Start Encounter';
        const startHint = game.i18n?.localize('MASTERY.startEncounter.trackerHint') || 'Pick PCs and NPCs on the scene';
        // Escape hatch for a wedged encounter: always offered to a GM as long as any
        // combat exists, no matter what state the carousel or the setup flow is in.
        const shutdownLabel = game.i18n?.localize('MASTERY.combatShutdown.button') || 'Shut Down Combat';
        const shutdownHint = game.i18n?.localize('MASTERY.combatShutdown.hint') ||
            'End the fight right now and refill stone pools.';
        const shutdownBtn = game.user?.isGM && findShutdownCombat()
            ? `<button type="button" class="ms-shutdown-combat-btn" title="${shutdownHint}"><i class="fas fa-power-off"></i> ${shutdownLabel}</button>`
            : '';
        const startBar = $(`<div class="ms-start-encounter-bar"><button type="button" class="ms-start-encounter-btn" title="${startHint}">${startLabel}</button>${shutdownBtn}</div>`);
        const encountersNav = $html.find('nav.encounters');
        const encounterControlsHost = $html.find('.encounter-controls');
        if (encountersNav.length)
            encountersNav.before(startBar);
        else if (encounterControlsHost.length)
            encounterControlsHost.before(startBar);
        else
            $html.prepend(startBar);
        bindStartEncounterClick();
        // Add buttons to each combatant row for passive and initiative dialogs
        $html.find('.combatant').each((_index, combatantElement) => {
            const $combatant = $(combatantElement);
            const combatantId = $combatant.data('combatant-id') || $combatant.attr('data-combatant-id');
            if (!combatantId) {
                console.warn('Mastery System | [COMBAT TRACKER DEBUG] Combatant element has no ID', combatantElement);
                return;
            }
            // Find the token-initiative div
            const $initiativeDiv = $combatant.find('.token-initiative');
            if ($initiativeDiv.length === 0) {
                console.warn('Mastery System | [COMBAT TRACKER DEBUG] token-initiative div not found for combatant', combatantId);
                return;
            }
            // Remove existing buttons to prevent duplicates
            $initiativeDiv.find('.ms-passive-btn, .ms-initiative-btn, .ms-end-turn-btn, .ms-delay-turn-btn, .ms-stone-powers-btn').remove();
            // Get combatant data
            const combat = game.combat;
            if (!combat)
                return;
            const combatant = combat.combatants.get(combatantId);
            if (!combatant)
                return;
            // Get initiative value and display it before the name
            // Use the shared function to ensure consistency
            // Pass $html so the function can find the combatant in the rendered HTML
            updateInitiativeDisplayInTracker(combatant, $html);
            // Check if this is the current combatant
            const isCurrent = resolveCurrentCombatantId(combat) === combatantId &&
                !!combat.started &&
                arePlayerStonesReadyForRound(combat);
            // Add End Turn button for current combatant only after every PC set stones.
            // Players never see it on NPCs — they cannot use it and it only confuses.
            if (isCurrent && canViewerSeeEndTurn(combatant.actor, game.user)) {
                const endTurnBtn = $('<button type="button" class="combatant-control ms-end-turn-btn" data-action="msEndTurn" data-combatant-id="' + combatantId + '" data-tooltip="Next entry in the Initiative tracker (advance one turn)." aria-label="Next Turn" title="Next Turn"><i class="fa-solid fa-forward"></i></button>');
                const delayBtn = $('<button type="button" class="combatant-control ms-delay-turn-btn" data-action="delayTurn" data-combatant-id="' + combatantId + '" data-tooltip="Delay Initiative — act right after the next entry." aria-label="Delay Initiative" title="Delay Initiative"><i class="fa-solid fa-hourglass-half"></i></button>');
                $initiativeDiv.append(delayBtn);
                $initiativeDiv.append(endTurnBtn);
                endTurnBtn.off('click.ms-end-turn').on('click.ms-end-turn', async (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    const { requestEndTurn } = await import('./combat/end-turn.js');
                    await requestEndTurn();
                });
                delayBtn.off('click.ms-delay-turn').on('click.ms-delay-turn', async (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    const { requestDelayTurn } = await import('./combat/end-turn.js');
                    await requestDelayTurn();
                });
            }
            const msFlagsRow = combat.flags?.['mastery-system'] || {};
            const encSetup = msFlagsRow.encounterSetup;
            const actorIdForPassives = combatant.actor?.id;
            const passivesLocked = actorIdForPassives && encSetup?.passives?.[actorIdForPassives]?.locked === true;
            const setupStatus = combatant.actor?.type === 'character' ? buildEncounterSetupStatus(combatant, combat) : null;
            const forceHint = game.user?.isGM
                ? ` — ${game.i18n?.localize('MASTERY.encounterSetup.openForPlayer') || 'open for the player'}`
                : '';
            const passiveTooltip = (setupStatus?.passivesDone || passivesLocked
                ? 'View Passives (locked)'
                : 'Choose / confirm Passives') + forceHint;
            const passiveBtn = $('<button type="button" class="combatant-control ms-passive-btn' +
                (setupStatus?.passivesDone ? ' is-setup-done' : '') +
                '" data-action="selectPassives" data-combatant-id="' +
                combatantId +
                '" data-tooltip="' +
                passiveTooltip +
                '" aria-label="Passives" title="' +
                passiveTooltip +
                '"><i class="fa-solid fa-shield"></i></button>');
            $initiativeDiv.append(passiveBtn);
            // Add Stone Powers button (only for characters)
            const actor = combatant.actor;
            if (actor && actor.type === 'character') {
                const stoneTooltip = (setupStatus?.stonesDone ? '✓ Stone Powers' : 'Stone Powers') + forceHint;
                const stonePowersBtn = $('<button type="button" class="combatant-control ms-stone-powers-btn' +
                    (setupStatus?.stonesDone ? ' is-setup-done' : '') +
                    '" data-action="openStonePowers" data-combatant-id="' +
                    combatantId +
                    '" data-tooltip="' +
                    stoneTooltip +
                    '" aria-label="Stone Powers" title="' +
                    stoneTooltip +
                    '"><i class="fa-solid fa-gem"></i></button>');
                $initiativeDiv.append(stonePowersBtn);
                stonePowersBtn.off('click.ms-stone-powers').on('click.ms-stone-powers', async (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    if (!actor) {
                        ui.notifications?.error('Actor not found');
                        return;
                    }
                    try {
                        if (game.user?.isGM) {
                            await forceEncounterDialog('stones', combatant);
                            return;
                        }
                        const { StonePowersDialog } = await import('./stones/stone-powers-dialog.js');
                        await StonePowersDialog.showForActor(actor, combatant, { explicit: true });
                    }
                    catch (error) {
                        console.error('Mastery System | Error showing stone powers dialog', error);
                        ui.notifications?.error('Failed to open stone powers dialog');
                    }
                });
            }
            // Add click handlers
            passiveBtn.off('click.ms-passive').on('click.ms-passive', async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const combat = game.combat;
                if (!combat) {
                    ui.notifications?.warn('No active combat encounter');
                    return;
                }
                const combatant = combat.combatants.get(combatantId);
                if (!combatant) {
                    console.error('Mastery System | [COMBAT TRACKER DEBUG] Combatant not found', { combatantId });
                    ui.notifications?.error('Combatant not found');
                    return;
                }
                try {
                    if (game.user?.isGM && combatant.actor?.type === 'character') {
                        await forceEncounterDialog('passives', combatant);
                        return;
                    }
                    const { canEditEncounterPassives } = await import('./powers/passives.js');
                    await PassiveSelectionDialog.showForCombatant(combatant, !canEditEncounterPassives(combat, combatant.actor));
                }
                catch (error) {
                    console.error('Mastery System | [COMBAT TRACKER DEBUG] Error showing passive dialog', error);
                    ui.notifications?.error('Failed to open passive selection dialog');
                }
            });
        });
        const unlockPlayerTurnAdvance = ($root) => {
            if (!userMayEndCurrentTurn(game.user, game.combat))
                return;
            $root.find('[data-action="nextTurn"], [data-action="endTurn"], .ms-end-turn-btn').each((_i, el) => {
                const btn = el;
                btn.disabled = false;
                btn.removeAttribute('disabled');
                btn.classList.remove('disabled');
                btn.setAttribute('aria-disabled', 'false');
            });
        };
        unlockPlayerTurnAdvance($html);
        requestAnimationFrame(() => unlockPlayerTurnAdvance($html));
        // Add "Begin Encounter" and "Select Passives" buttons to encounter controls
        const encounterControls = $html.find('.encounter-controls');
        if (encounterControls.length > 0) {
            // Remove any existing buttons to prevent duplicates
            encounterControls.find('.ms-begin-encounter-btn, .ms-start-live-combat-btn, .ms-passive-selection-btn, .ms-force-all-setup').remove();
            // Add button to the left control buttons area
            const leftControls = encounterControls.find('.control-buttons.left');
            if (leftControls.length > 0) {
                const combat = game.combat;
                // Add "Begin Encounter" button (GM only)
                if (combat && game.user?.isGM) {
                    // Check if encounter setup has started
                    const flags = combat.flags['mastery-system'] || {};
                    const setup = flags.encounterSetup;
                    const isStarted = setup?.started === true || combat.round > 0;
                    const prepareLabel = game.i18n?.localize('MASTERY.startEncounter.start') || 'Prepare Combat';
                    const beginBtn = $(`<button type="button" class="inline-control combat-control icon fa-solid fa-list-check ms-begin-encounter-btn" data-action="beginEncounter" data-tooltip="${prepareLabel}" aria-label="${prepareLabel}"></button>`);
                    if (isStarted) {
                        beginBtn.prop('disabled', true).addClass('disabled');
                        beginBtn.attr('data-tooltip', game.i18n?.localize('MASTERY.startEncounter.already') || 'Already in preparation');
                    }
                    leftControls.prepend(beginBtn);
                    if (setup?.started === true && !combat.started) {
                        const startLiveLabel = game.i18n?.localize('MASTERY.encounterSetup.startCombat') || 'Start Combat';
                        const startLiveBtn = $(`<button type="button" class="inline-control combat-control icon fa-solid fa-play ms-start-live-combat-btn" data-action="startLiveCombat" data-tooltip="${startLiveLabel}" aria-label="${startLiveLabel}"></button>`);
                        beginBtn.after(startLiveBtn);
                        startLiveBtn.off('click.ms-start-live').on('click.ms-start-live', async (ev) => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            const live = game.combat;
                            if (!live)
                                return;
                            try {
                                await launchLiveCombat(live);
                            }
                            catch (error) {
                                console.error('Mastery System | Error starting live combat', error);
                                ui.notifications?.error('Start Combat failed');
                            }
                        });
                    }
                    // Add click handler
                    beginBtn.off('click.ms-begin').on('click.ms-begin', async (ev) => {
                        ev.preventDefault();
                        ev.stopPropagation();
                        const combat = game.combat;
                        if (!combat) {
                            ui.notifications?.warn('No active combat encounter');
                            return;
                        }
                        // Check if already started
                        const flags = combat.flags['mastery-system'] || {};
                        const setup = flags.encounterSetup;
                        if (setup?.started === true || combat.round > 0) {
                            ui.notifications?.warn(game.i18n?.localize('MASTERY.startEncounter.already') || 'Schon in Vorbereitung');
                            return;
                        }
                        try {
                            await beginEncounter(combat);
                        }
                        catch (error) {
                            console.error('Mastery System | Error beginning encounter', error);
                            ui.notifications?.error('Failed to begin encounter');
                        }
                    });
                }
                if (game.user?.isGM) {
                    const forceKinds = [
                        { kind: 'passives', icon: 'fa-shield', tipKey: 'MASTERY.encounterSetup.forceAllPassives' },
                        { kind: 'stones', icon: 'fa-gem', tipKey: 'MASTERY.encounterSetup.forceAllStones' },
                    ];
                    for (const spec of forceKinds) {
                        const tip = game.i18n?.localize(spec.tipKey) || spec.tipKey;
                        const forceBtn = $(`<button type="button" class="inline-control combat-control icon fa-solid ${spec.icon} ms-force-all-setup" data-kind="${spec.kind}" data-tooltip="${tip}" aria-label="${tip}"></button>`);
                        leftControls.append(forceBtn);
                        forceBtn.off('click.ms-force-all').on('click.ms-force-all', async (ev) => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            await forceEncounterDialogForAll(spec.kind);
                        });
                    }
                }
                // Add "Select Passives" button (legacy, for manual use)
                const passiveBtn = $('<button type="button" class="inline-control combat-control icon fa-solid fa-shield ms-passive-selection-btn" data-action="selectPassives" data-tooltip="Select Passives" aria-label="Select Passives"></button>');
                leftControls.append(passiveBtn);
                // Add click handler
                passiveBtn.off('click.ms-passive').on('click.ms-passive', async (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    const combat = game.combat;
                    if (!combat) {
                        ui.notifications?.warn('No active combat encounter');
                        return;
                    }
                    try {
                        await PassiveSelectionDialog.showForCombat(combat);
                    }
                    catch (error) {
                        console.error('Mastery System | [PASSIVE DIALOG DEBUG] Error showing passive selection dialog', error);
                        ui.notifications?.error('Failed to open passive selection dialog');
                    }
                });
            }
        }
    });
    // Cleanup: Remove any stray passive-selection-overlay and initiative-shop-dialog elements from body
    Hooks.on('renderApplication', (app) => {
        // If any application is rendered, check for stray overlay elements
        // This ensures cleanup even if the dialog wasn't closed properly
        if (app.id !== 'mastery-passive-selection') {
            $('body > .passive-selection-overlay').remove();
        }
        if (app.id !== 'mastery-initiative-shop') {
            $('body > .initiative-shop-dialog').remove();
        }
    });
    // Initialize passive combat-trigger framework (temp HP from passives,
    // combat-start one-shots, turn-start refresh pools). Registered BEFORE
    // stone hooks so the trigger effects are in place when stone-power flows
    // read actor state later in the same event tick.
    Hooks.on('combatStart', async (combat) => {
        if (!game.user?.isGM)
            return;
        try {
            await applyPassiveTriggerToCombat('combatStart', combat);
        }
        catch (err) {
            console.error('Mastery System | passive-triggers combatStart failed', err);
        }
    });
    // R-05 §8: prepared Resolve Healing expires at the end of its Round (Stones stay spent).
    Hooks.on('updateCombat', async (combat, changes, options) => {
        if (changes?.round === undefined || !game.user?.isGM)
            return;
        if (options?.masteryCombatUndo === true)
            return;
        try {
            const { expireStaleResolveHealingPending } = await import('./stones/stone-resolution-ui.js');
            await expireStaleResolveHealingPending(combat);
        }
        catch (err) {
            console.error('Mastery System | pending Resolve Healing expiry failed', err);
        }
    });
    // Batch 6.1: Active Buff Prep stays open after stone confirm; closes when turns advance,
    // re-opens when a new Round begins.
    Hooks.on('updateCombat', async (combat, changes, options) => {
        if (!game.user?.isGM)
            return;
        if (options?.masteryCombatUndo === true)
            return;
        try {
            const { openActiveBuffPreparationForRound, closeActiveBuffPreparationForRound, } = await import('./combat/active-buff-lifecycle.js');
            if (changes?.round !== undefined) {
                await openActiveBuffPreparationForRound(combat);
                return;
            }
            if (changes?.turn !== undefined) {
                await closeActiveBuffPreparationForRound(combat);
            }
        }
        catch (err) {
            console.warn('Mastery System | Active Buff Prep window sync failed', err);
        }
    });
    Hooks.on('updateCombat', async (combat, changes, options) => {
        const { isCombatUndoUpdate, MASTERY_DEFER_TURN } = await import('./combat/combat-update-options.js');
        const { changesTouchDeferOrder } = await import('./combat/turn-defer.js');
        // Defer order lives in flags: Foundry does not re-sort on flag writes, and a
        // stale order makes `combat.turn` point at a different combatant per client.
        if (changesTouchDeferOrder(changes) && typeof combat.setupTurns === 'function') {
            combat.setupTurns();
            ui.combat?.render?.(false);
        }
        if (isCombatUndoUpdate(options))
            return;
        const deferStep = options?.[MASTERY_DEFER_TURN] === true;
        if (changes?.round !== undefined && game.user?.isGM) {
            const round = Math.max(1, Math.floor(Number(combat.round) || 1));
            if (round >= 2) {
                try {
                    const { clearSurpriseOrderState, clearActorSurprisePriorityFlags } = await import('./combat/surprise-order.js');
                    await clearSurpriseOrderState(combat);
                    await clearActorSurprisePriorityFlags(combat);
                }
                catch (err) {
                    console.warn('Mastery System | Surprise Round-2 clear failed', err);
                }
                try {
                    const { clearDeferStateForNewRound } = await import('./combat/turn-defer.js');
                    await clearDeferStateForNewRound(combat);
                }
                catch (err) {
                    console.warn('Mastery System | Defer Round clear failed', err);
                }
            }
        }
        if (changes?.turn === undefined)
            return;
        // End-of-turn resolution for the creature whose turn just ended (Slow, Brace).
        // A deferred Turn has not ended — it resolves when the combatant really acts.
        try {
            const prevId = deferStep ? null : combat?.previous?.combatantId;
            const endingActor = prevId ? combat?.combatants?.get?.(prevId)?.actor : null;
            if (endingActor && canCurrentUserUpdateDocument(endingActor)) {
                // Round wrap: the new Round clears the defer bookkeeping, do not re-add to it.
                if (prevId && game.user?.isGM && changes?.round === undefined) {
                    try {
                        const { markTurnCompleted } = await import('./combat/turn-defer.js');
                        await markTurnCompleted(combat, String(prevId));
                    }
                    catch {
                        /* optional */
                    }
                }
                const { processTurnEndMovement } = await import('./combat/movement-tracker.js');
                await processTurnEndMovement(endingActor);
                const { processTurnEndSpecials, announceStatusTick } = await import('./combat/status-tick.js');
                const endSummary = await processTurnEndSpecials(endingActor);
                await announceStatusTick(endingActor, endSummary);
                const { pulseActiveBuffAuras } = await import('./combat/aura-pulse.js');
                await pulseActiveBuffAuras(endingActor);
                // DF 2026: Death Checks retired (Incapacitated is not automatic death).
                // `combat/death-check.ts` is retained but no longer invoked here.
                // Absorption uses the Scar path only (Ready stones next Prep); no HP-accumulator expiry.
            }
        }
        catch (err) {
            console.error('Mastery System | turn-end movement resolution failed', err);
        }
        const currentCombatant = combat?.combatant;
        const turnActor = currentCombatant?.actor;
        if (!turnActor || !canCurrentUserUpdateDocument(turnActor))
            return;
        const combatantId = String(currentCombatant?.id ?? '');
        try {
            const { shouldRunTurnStartEffects, markTurnStarted } = await import('./combat/turn-defer.js');
            if (!shouldRunTurnStartEffects(combat, combatantId)) {
                return;
            }
            if (game.user?.isGM && combatantId) {
                await markTurnStarted(combat, combatantId);
            }
        }
        catch (err) {
            console.warn('Mastery System | turn-start defer gate failed', err);
        }
        try {
            await applyPassiveTrigger(turnActor, 'turnStartSelf', combat);
        }
        catch (err) {
            console.error('Mastery System | passive-triggers turnStartSelf failed', err);
        }
        try {
            const { processTurnStartStatusTick, announceStatusTick } = await import('./combat/status-tick.js');
            const summary = await processTurnStartStatusTick(turnActor);
            await announceStatusTick(turnActor, summary);
        }
        catch (err) {
            console.error('Mastery System | status-tick turnStart failed', err);
        }
        // Z03 maintenance runs from stone-hooks immediately after resetTurnState
        // (Attack Actions refreshed). Z06 C: after ticks / Natural Recovery / Decay —
        // apply zones the target occupies if this Round has not yet applied.
        try {
            const { applyPersistentZonesAtTargetTurnStart } = await import('./combat/persistent-zone-runtime.js');
            await applyPersistentZonesAtTargetTurnStart(turnActor, combat);
        }
        catch (err) {
            console.error('Mastery System | Persistent Zone turn-start apply failed', err);
        }
        // Z05 Special Auras: after ticks / recovery / decay / zones — once per Aura×target×Round.
        try {
            const { applySpecialAurasAtTargetTurnStart } = await import('./combat/special-aura-runtime.js');
            await applySpecialAurasAtTargetTurnStart(turnActor, combat);
        }
        catch (err) {
            console.error('Mastery System | Special Aura turn-start apply failed', err);
        }
        try {
            const { resetMovementForTurn } = await import('./combat/movement-tracker.js');
            await resetMovementForTurn(turnActor);
        }
        catch (err) {
            console.error('Mastery System | movement reset failed', err);
        }
    });
    Hooks.on('preUpdateToken', async (tokenDoc, changes) => {
        if (changes?.x === undefined && changes?.y === undefined)
            return;
        try {
            const { applyMovementCapToTokenChange } = await import('./combat/movement-allowance.js');
            applyMovementCapToTokenChange(tokenDoc, changes);
        }
        catch (err) {
            console.error('Mastery System | Movement Reduction cap failed', err);
        }
        try {
            const { resolveThreatZoneOnTokenChange } = await import('./combat/threat-zone.js');
            const tokens = tokenDoc?.parent?.tokens?.contents ?? tokenDoc?.parent?.tokens ?? [];
            const list = typeof tokens?.values === 'function' ? Array.from(tokens.values()) : Array.isArray(tokens) ? tokens : [];
            await resolveThreatZoneOnTokenChange(tokenDoc, changes, 'before-update', list);
        }
        catch (err) {
            console.error('Mastery System | Threat Zone exit failed', err);
        }
    });
    Hooks.on('updateToken', async (tokenDoc, changes) => {
        try {
            const { handleTokenMovement } = await import('./combat/movement-tracker.js');
            await handleTokenMovement(tokenDoc, changes);
        }
        catch (err) {
            console.error('Mastery System | token movement tracking failed', err);
        }
        if (changes?.x === undefined && changes?.y === undefined)
            return;
        try {
            const { resolveThreatZoneOnTokenChange } = await import('./combat/threat-zone.js');
            const tokens = tokenDoc?.parent?.tokens?.contents ?? tokenDoc?.parent?.tokens ?? [];
            const list = typeof tokens?.values === 'function' ? Array.from(tokens.values()) : Array.isArray(tokens) ? tokens : [];
            await resolveThreatZoneOnTokenChange(tokenDoc, changes, 'after-update', list);
        }
        catch (err) {
            console.error('Mastery System | Threat Zone entry failed', err);
        }
    });
    Hooks.on('combatEnd', async (combat) => {
        if (!game.user?.isGM)
            return;
        try {
            const { endAllPersistentZones } = await import('./combat/persistent-zone-runtime.js');
            for (const c of Array.from(combat?.combatants ?? [])) {
                const actor = c?.actor;
                if (actor)
                    await endAllPersistentZones(actor);
            }
        }
        catch (err) {
            console.error('Mastery System | Persistent Zone combatEnd cleanup failed', err);
        }
        try {
            // Combat is over: any prepared Healing is stale (null round compare clears everything).
            const { expireStaleResolveHealingPending } = await import('./stones/stone-resolution-ui.js');
            await expireStaleResolveHealingPending({ id: null, combatants: combat?.combatants });
        }
        catch (err) {
            console.error('Mastery System | combatEnd pending Resolve Healing cleanup failed', err);
        }
        try {
            await clearTempHPSourcesForCombat(combat);
        }
        catch (err) {
            console.error('Mastery System | passive-triggers combatEnd cleanup failed', err);
        }
        try {
            await clearPhasingForCombat(combat);
        }
        catch (err) {
            console.error('Mastery System | phasing combatEnd cleanup failed', err);
        }
        try {
            const { clearBloodRaiseHpFlagForCombat } = await import('./combat/spell-roll-handler.js');
            await clearBloodRaiseHpFlagForCombat(combat);
        }
        catch (err) {
            console.error('Mastery System | spell-roll-handler combatEnd cleanup failed', err);
        }
    });
    Hooks.on('deleteCombat', async (combat) => {
        try {
            await clearTempHPSourcesForCombat(combat);
        }
        catch (err) {
            console.error('Mastery System | passive-triggers deleteCombat cleanup failed', err);
        }
        try {
            await clearPhasingForCombat(combat);
        }
        catch (err) {
            console.error('Mastery System | phasing deleteCombat cleanup failed', err);
        }
        try {
            const { clearBloodRaiseHpFlagForCombat } = await import('./combat/spell-roll-handler.js');
            await clearBloodRaiseHpFlagForCombat(combat);
        }
        catch (err) {
            console.error('Mastery System | spell-roll-handler deleteCombat cleanup failed', err);
        }
        try {
            const { clearArtifactCombatUsesForCombat } = await import('./combat/artifact-rest-uses.js');
            await clearArtifactCombatUsesForCombat(combat);
        }
        catch (err) {
            console.error('Mastery System | artifact combat-use clear failed', err);
        }
    });
    // Active-buff activation mid-combat: the continuous modifiers (armor/evade)
    // are picked up automatically via prepareDerivedData, but trigger-based
    // effects (triggers.combatStart.tempHP / triggers.turnStartSelf.tempHP) need
    // an explicit dispatch when the effect appears, otherwise a buff cast on
    // round 3 never materialises its Temp HP pool until the next turn/combat.
    Hooks.on('createActiveEffect', async (effect) => {
        try {
            if (effectCarriesSurprise(effect)) {
                await pinSurprisedInitiative(effect.parent);
            }
        }
        catch (err) {
            console.error('Mastery System | surprise createActiveEffect failed', err);
        }
        try {
            const { adoptEffectStatus } = await import('./system/assign-status.js');
            await adoptEffectStatus(effect?.parent, effect, true);
        }
        catch (err) {
            console.error('Mastery System | status adopt failed', err);
        }
        try {
            const flags = effect?.flags?.['mastery-system'];
            if (!flags || flags.activeBuff !== true)
                return;
            const actor = effect.parent;
            if (!actor || !isDesignatedActorWriter(actor))
                return;
            await applyBuffTriggersOnActivate(actor, effect, game.combat ?? null);
        }
        catch (err) {
            console.error('Mastery System | passive-triggers createActiveEffect failed', err);
        }
    });
    Hooks.on('deleteActiveEffect', async (effect) => {
        try {
            const { adoptEffectStatus } = await import('./system/assign-status.js');
            await adoptEffectStatus(effect?.parent, effect, false);
        }
        catch (err) {
            console.error('Mastery System | status clear failed', err);
        }
        try {
            const flags = effect?.flags?.['mastery-system'];
            if (!flags || flags.activeBuff !== true)
                return;
            const actor = effect.parent;
            if (!actor)
                return;
            const effectId = String(effect.id ?? effect._id ?? '').trim();
            if (!effectId)
                return;
            if (isDesignatedActorWriter(actor))
                await clearTempHPSourcesForBuffEffect(actor, effectId);
            // Phasing augments (Ghost Mantle) vanish with the buff they rode on.
            await removeAugmentCharges(actor, effectId);
            // Growth Form (Titan Scars): restore the token's original size.
            if (flags.growthForm === true) {
                const { restoreGrowthFromEffect } = await import('./utils/artifact-active-buffs.js');
                await restoreGrowthFromEffect(effect);
            }
        }
        catch (err) {
            console.error('Mastery System | passive-triggers deleteActiveEffect cleanup failed', err);
        }
    });
    // Initialize stone system hooks (turn state, regen, restore)
    initializeStoneHooks();
    // Initialize encounter start system
    initializeEncounterStart();
    registerEncounterSocket();
    initializeEpicMasteryRoll();
    initializeQuickD8Bar();
    initializeTyhraCalendar();
    initializeProseMirrorFontColor();
    registerImageUrlShareHooks();
    // Initialize token action selector
    initializeTokenActionSelector();
    try {
        const { initializeTokenMovementHistoryPolicy } = await import('./ui/token-movement-history.js');
        initializeTokenMovementHistoryPolicy();
    }
    catch (err) {
        console.warn('Mastery System | token movement history policy failed', err);
    }
    registerStatusHud();
    // Keep radial inner labels (Move / Atk / … counts) in sync when round state changes elsewhere (e.g. chat roll)
    Hooks.on('masterySystem.roundStateUpdated', ({ actorId }) => {
        const actor = game.actors?.get(actorId);
        if (actor)
            void refreshRadialMenuActionLabelsIfOpenForActor(actor);
        // Dash/Disengage lock base Attack — refresh A x/y on the carousel immediately.
        try {
            const carousel = CombatCarouselApp.instance;
            if (carousel?.rendered)
                carousel.render({ force: false });
        }
        catch {
            /* ignore */
        }
    });
    // Same as above: custom hook can miss some flag sync paths; document updates always reach the client.
    Hooks.on('updateActor', (actor, changed) => {
        if (changed.flags?.['mastery-system'] !== undefined) {
            void refreshRadialMenuActionLabelsIfOpenForActor(actor);
        }
        const statusTouched = (changed?.system && Object.prototype.hasOwnProperty.call(changed.system, 'statusEffects')) ||
            changed?.flags?.['mastery-system']?.statusJson !== undefined ||
            changed?.flags?.['mastery-system']?.statusEffects !== undefined ||
            changed?.['flags.mastery-system.statusJson'] !== undefined ||
            changed?.['flags.mastery-system.statusEffects'] !== undefined;
        if (statusListHasSurprise(changed?.system?.statusEffects) || (statusTouched && actorHasSurprise(actor))) {
            void pinSurprisedInitiative(actor);
        }
        if (statusTouched) {
            void import('./system/assign-status.js').then(({ syncTokenStatusIcons }) => syncTokenStatusIcons(actor));
        }
        if (changed.system?.mastery?.rank !== undefined) {
            void import('./utils/consumable-slots.js').then(async ({ syncConsumableSlotsToMasteryRank, rankChangeNotification }) => {
                const names = await syncConsumableSlotsToMasteryRank(actor);
                if (names.length) {
                    ui.notifications?.info(rankChangeNotification(names));
                }
                void refreshRadialMenuActionLabelsIfOpenForActor(actor);
                const sheet = actor.sheet;
                if (sheet?.rendered)
                    sheet.render(false);
            });
        }
    });
    const consumableRefreshTimers = new Map();
    const refreshConsumableSurfaces = (item) => {
        const actor = item?.parent;
        if (!actor || actor.documentName !== 'Actor')
            return;
        const key = String(actor.uuid ?? actor.id);
        const pending = consumableRefreshTimers.get(key);
        if (pending)
            clearTimeout(pending);
        consumableRefreshTimers.set(key, setTimeout(() => {
            consumableRefreshTimers.delete(key);
            void refreshRadialMenuActionLabelsIfOpenForActor(actor);
            const sheet = actor.sheet;
            if (sheet?.rendered)
                sheet.render(false);
        }, 150));
    };
    Hooks.on('updateItem', (item, changed) => {
        if (changed.flags?.['mastery-system']?.equipment !== undefined || changed.system?.consumable !== undefined) {
            refreshConsumableSurfaces(item);
        }
        const msFlags = changed.flags?.['mastery-system'];
        if (msFlags && Object.keys(msFlags).some((k) => k.includes('weaponUnloaded'))) {
            refreshConsumableSurfaces(item);
            void import('./ui/combat-carousel.js').then(({ CombatCarouselApp }) => CombatCarouselApp.refresh());
        }
    });
    Hooks.on('createItem', (item) => {
        if (item?.system?.consumable === true || item?.getFlag?.('mastery-system', 'minorMagic')) {
            refreshConsumableSurfaces(item);
        }
        // Primal Vestment auto-grants Primal Rage (2 Points) Disadvantage.
        if (item?.type === 'artifact' && item?.parent?.documentName === 'Actor') {
            void import('./utils/primal-rage.js').then(({ ensurePrimalRageDisadvantage }) => {
                void ensurePrimalRageDisadvantage(item.parent);
            });
        }
    });
    Hooks.on('deleteItem', (item) => {
        if (item?.system?.consumable === true || item?.flags?.['mastery-system']?.minorMagic) {
            refreshConsumableSurfaces(item);
        }
        const parent = item?.parent;
        if (parent?.documentName === 'Actor') {
            void import('./utils/weapon-sets.js').then(({ pruneDeletedWeaponSetRefs }) => {
                void pruneDeletedWeaponSetRefs(parent);
            });
            // Ghost Passive slots after deleting Armor/etc. block combat picks — clear them.
            if (item?.type === 'power') {
                void import('./powers/passives.js').then(({ isPassivePowerItem, pruneStalePassiveSlots }) => {
                    try {
                        if (isPassivePowerItem(item))
                            void pruneStalePassiveSlots(parent);
                    }
                    catch {
                        void pruneStalePassiveSlots(parent);
                    }
                });
            }
        }
    });
    Hooks.on('updateToken', (tokenDoc, changed) => {
        const ms = changed.actorData?.flags?.['mastery-system'] ?? changed.flags?.['mastery-system'];
        if (ms === undefined)
            return;
        const token = canvas.tokens?.get(tokenDoc.id);
        if (token?.actor)
            void refreshRadialMenuActionLabelsIfOpenForActor(token.actor);
    });
    // Initialize turn indicator (blue ring around active combatant)
    initializeTurnIndicator();
    initializeBloodPoolHooks();
    initializeInitiativeOrder();
    // Register radial menu hooks for hover preview suppression
    Hooks.on('masterySystem.radialMenuOpened', handleRadialMenuOpened);
    Hooks.on('masterySystem.radialMenuClosed', handleRadialMenuClosed);
    // Preload Handlebars templates
    await preloadTemplates();
    // Public API for homepage / external tools
    const mod = game.modules?.get('mastery-system');
    if (mod) {
        mod.api = {
            ...(mod.api ?? {}),
            CHARACTER_IMPORT_SCHEMA_VERSION,
            parseCharacterImport: parseCharacterImportJson,
            validateCharacterImport: validateCharacterImportDocument,
            validateCharacterImportJson,
            importCharacter: importMasteryCharacter,
            importCharacterFromJson: importMasteryCharacterFromJson,
            showCharacterImportDialog,
            exportCharacterJson: exportMasteryCharacterJson,
            downloadCharacterJson: downloadMasteryCharacterJson,
            exportMasteryCharacterJson,
            showDf2026MigrationReview: async (opts) => {
                const { showDf2026MigrationReview } = await import('./migrations/df-2026-migration-review-dialog.js');
                return showDf2026MigrationReview(opts ?? {});
            },
            showProfessionMappingReview: async (actor) => {
                const { showProfessionMappingReview } = await import('./migrations/profession-mapping-review-dialog.js');
                return showProfessionMappingReview(actor);
            },
            requestEpicMasteryRoll,
            getActiveEpicMasteryRollSession,
        };
    }
});
/**
 * Register Handlebars helpers immediately (before init)
 * This ensures helpers are available when templates are first rendered
 */
function registerHandlebarsHelpersImmediate() {
    // Default/fallback helper: {{default value fallback}}
    Handlebars.registerHelper('default', function (value, fallback) {
        return value !== undefined && value !== null ? value : fallback;
    });
    // Calculate stones from an attribute value: {{calculateStones value}}
    Handlebars.registerHelper('calculateStones', function (value) {
        const num = Number(value) || 0;
        return calculateStones(num);
    });
    // Repeat block n times: {{#times n}}...{{/times}}
    Handlebars.registerHelper('times', function (count, block) {
        const n = Number(count) || 0;
        let accum = '';
        for (let i = 0; i < n; i++) {
            accum += block.fn(i);
        }
        return accum;
    });
    // Simple arithmetic helpers
    Handlebars.registerHelper('add', function (a, b) {
        return (Number(a) || 0) + (Number(b) || 0);
    });
    Handlebars.registerHelper('subtract', function (a, b) {
        return (Number(a) || 0) - (Number(b) || 0);
    });
    // Helper to create arrays
    Handlebars.registerHelper('array', function (...args) {
        args.pop(); // Remove Handlebars options object
        return args;
    });
    // Helper for greater than comparison
    Handlebars.registerHelper('gt', function (a, b) {
        return (Number(a) || 0) > (Number(b) || 0);
    });
    // Helper for greater than or equal comparison
    Handlebars.registerHelper('gte', function (a, b) {
        return (Number(a) || 0) >= (Number(b) || 0);
    });
    // Helper for less than or equal comparison
    Handlebars.registerHelper('lte', function (a, b) {
        return (Number(a) || 0) <= (Number(b) || 0);
    });
    // Helper for less than comparison
    Handlebars.registerHelper('lt', function (a, b) {
        return (Number(a) || 0) < (Number(b) || 0);
    });
    // Helper for incrementing (for 1-based indexing)
    Handlebars.registerHelper('inc', function (value) {
        return parseInt(String(value)) + 1;
    });
    /** Coerce to string (e.g. level index for levels["5"] lookup). */
    Handlebars.registerHelper('str', function (value) {
        return String(value ?? '');
    });
    // Render inline Markdown emphasis (**bold** / *italic*) as HTML. Power effect
    // text is authored with Markdown (matching the rules .md tables); without this
    // the sheet would print the literal `**` asterisks. HTML-escapes first, so it
    // is safe to emit with a normal `{{mdInline ...}}` stache.
    Handlebars.registerHelper('mdInline', function (value) {
        const escaped = String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        const html = escaped
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
        return new Handlebars.SafeString(html);
    });
    Handlebars.registerHelper('isNil', function (value) {
        return value == null;
    });
    // Helper for creating a range array: {{#each (range 1 8)}}...{{/each}}
    Handlebars.registerHelper('range', function (start, end) {
        const startNum = Number(start) || 1;
        const endNum = Number(end) || 8;
        const result = [];
        for (let i = startNum; i <= endNum; i++) {
            result.push(i);
        }
        return result;
    });
    /** Concatenate strings for form paths: {{concat "system.phases." phaseIndex ".npcBaseAttack"}} */
    Handlebars.registerHelper('concat', function (...args) {
        // Last arg is Handlebars options hash
        return args.slice(0, -1).map((a) => (a == null ? '' : String(a))).join('');
    });
    // Helper for multiplication
    Handlebars.registerHelper('multiply', function (a, b) {
        return a * b;
    });
    // Helper for division
    Handlebars.registerHelper('divide', function (a, b) {
        if (b === 0)
            return 0;
        return a / b;
    });
    // Helper to check if user is GM
    Handlebars.registerHelper('userIsGM', function () {
        return game.user?.isGM ?? false;
    });
    // Helper for equality comparison
    Handlebars.registerHelper('eq', function (a, b) {
        return a === b;
    });
    /** Loose numeric equality for select values (DOM strings vs stored numbers). */
    Handlebars.registerHelper('eqNum', function (a, b) {
        if (a === b)
            return true;
        const na = Number(a);
        const nb = Number(b);
        return Number.isFinite(na) && Number.isFinite(nb) && na === nb;
    });
    // Helper for equality comparison (block helper): {{#ifEquals a b}}...{{/ifEquals}}
    Handlebars.registerHelper('ifEquals', function (a, b, options) {
        if (a === b) {
            return options.fn(this);
        }
        return options.inverse ? options.inverse(this) : '';
    });
    // Helper for not equal comparison
    Handlebars.registerHelper('ne', function (a, b) {
        return a !== b;
    });
    // Logical AND helper
    Handlebars.registerHelper('and', function (...args) {
        // Remove the last argument (options object)
        const values = args.slice(0, -1);
        return values.every((v) => v);
    });
    // Helper to check if value is an array
    Handlebars.registerHelper('isArray', function (value) {
        return Array.isArray(value);
    });
    // Helper to capitalize first letter
    Handlebars.registerHelper('capitalize', function (str) {
        if (!str)
            return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    });
    // Helper to reduce array (sum)
    Handlebars.registerHelper('reduce', function (array, initial, property) {
        if (!Array.isArray(array))
            return initial;
        return array.reduce((sum, item) => sum + (item[property] || 0), initial);
    });
    // Helper to lookup value in object
    Handlebars.registerHelper('lookup', function (obj, key) {
        return obj && obj[key];
    });
    // Helper to check if array contains value
    Handlebars.registerHelper('contains', function (array, value) {
        if (!Array.isArray(array))
            return false;
        return array.includes(value);
    });
    // Helper to get type of value
    Handlebars.registerHelper('typeof', function (value) {
        return typeof value;
    });
    // Helper to determine power category (Melee/Melee AoE/Range/Range AoE)
    Handlebars.registerHelper('powerCategory', function (range, aoe) {
        const rangeStr = (range || '').toString().trim().toLowerCase();
        const aoeStr = (aoe || '').toString().trim();
        // Check if it's ranged (has range value and not melee)
        const hasRange = rangeStr !== '' && rangeStr !== '0m' && rangeStr !== '0' && !rangeStr.includes('melee') && !rangeStr.includes('touch');
        // Check if it has AoE
        const hasAoe = aoeStr !== '' && aoeStr !== '—' && aoeStr !== '-' && aoeStr !== 'none';
        if (hasRange && hasAoe)
            return 'Range AoE';
        if (hasRange)
            return 'Range';
        if (hasAoe)
            return 'Melee AoE';
        return 'Melee';
    });
    // Helper to format power type display
    Handlebars.registerHelper('powerTypeDisplay', function (powerType) {
        if (!powerType)
            return 'Active';
        const typeMap = {
            'active': 'Active',
            'active-buff': 'Active Buff',
            'buff': 'Active Buff',
            'utility': 'Utility',
            'passive': 'Passive',
            'reaction': 'Reaction',
            'movement': 'Movement'
        };
        return typeMap[powerType.toLowerCase()] || 'Active';
    });
    // Helper to format damage display
    Handlebars.registerHelper('powerDamage', function (damage) {
        if (!damage || damage.trim() === '')
            return '—';
        return damage;
    });
    // Helper to format specials display — Ruin(3), Root(2), not a bare "ruin"
    Handlebars.registerHelper('powerSpecials', function (specials, chosenKey) {
        const key = typeof chosenKey === 'string' ? chosenKey : undefined;
        return renderSpecials(specials, key);
    });
    /** Compact specials for the power's current Level (not stale L1 root specials). */
    Handlebars.registerHelper('powerSpecialsAtLevel', function (system, levelOverride) {
        const override = levelOverride != null && levelOverride !== system && Number.isFinite(Number(levelOverride))
            ? Number(levelOverride)
            : undefined;
        return resolvePowerSheetLevelDisplay(system, override).specialsLabel;
    });
    /** Compact effect text for the power's current Level. */
    Handlebars.registerHelper('powerEffectAtLevel', function (system, levelOverride) {
        const override = levelOverride != null && levelOverride !== system && Number.isFinite(Number(levelOverride))
            ? Number(levelOverride)
            : undefined;
        return resolvePowerSheetLevelDisplay(system, override).effect;
    });
    // Helper to render RangeSpec
    Handlebars.registerHelper('renderRange', function (range) {
        if (!range || typeof range !== 'object')
            return '—';
        if (range.kind === 'self')
            return 'Self';
        if (range.kind === 'touch')
            return 'Touch';
        if (range.kind === 'distance') {
            if (range.m !== undefined) {
                return `${range.m}m${range.note ? ` (${range.note})` : ''}`;
            }
            return 'Distance';
        }
        return 'N/A';
    });
    // Helper to render AoeSpec
    Handlebars.registerHelper('renderAoe', function (aoe) {
        if (!aoe || typeof aoe !== 'object')
            return '—';
        if (aoe.shape === 'none' || aoe.shape === 'single')
            return '—';
        const radiusM = aoe.radiusM !== undefined ? aoe.radiusM : aoe.m;
        const lengthM = aoe.lengthM !== undefined ? aoe.lengthM : aoe.m;
        if (aoe.shape === 'line') {
            if (lengthM !== undefined) {
                return `Line ${lengthM}m${aoe.widthM ? ` × ${aoe.widthM}m` : ''}`;
            }
            return 'Line';
        }
        if (aoe.shape === 'radius') {
            if (radiusM !== undefined) {
                return `Radius ${radiusM}m`;
            }
            return 'Radius';
        }
        if (aoe.shape === 'cone') {
            if (lengthM !== undefined) {
                return `Cone ${lengthM}m${aoe.angleDeg ? ` (${aoe.angleDeg}°)` : ''}`;
            }
            return 'Cone';
        }
        if (aoe.shape === 'burst') {
            if (radiusM !== undefined) {
                return `Burst ${radiusM}m`;
            }
            return 'Burst';
        }
        if (aoe.shape === 'weapon')
            return 'Weapon';
        if (aoe.shape === 'aura') {
            if (radiusM !== undefined) {
                return `Aura ${radiusM}m`;
            }
            return 'Aura';
        }
        return aoe.note || '—';
    });
    // Helper to render DurationSpec
    Handlebars.registerHelper('renderDuration', function (duration) {
        if (!duration || typeof duration !== 'object')
            return 'N/A';
        if (duration.kind === 'instant')
            return 'Instant';
        if (duration.kind === 'rounds') {
            if (duration.rounds !== undefined) {
                return `${duration.rounds} Round${duration.rounds !== 1 ? 's' : ''}${duration.note ? ` (${duration.note})` : ''}`;
            }
            return 'Rounds';
        }
        if (duration.kind === 'masteryRankRounds')
            return 'MR Rounds';
        if (duration.kind === 'untilNextTurn')
            return 'Until Next Turn';
        return duration.note || 'N/A';
    });
    // Helper to check if power uses new structure
    Handlebars.registerHelper('isNewPowerStructure', function (power) {
        return power && typeof power === 'object' && power.levels && typeof power.levels === 'object' && !Array.isArray(power.levels);
    });
    /** Rank row (1–4) used for definition lookup from actor power level */
    Handlebars.registerHelper('powerDefinitionRank', function (system) {
        return getPowerDefinitionRank(system?.level, system?.levels);
    });
    /** Whether this table row matches the effective definition rank for the actor's power level */
    Handlebars.registerHelper('selectedPowerTableRow', function (rowKey, system) {
        const r = getPowerDefinitionRank(system?.level, system?.levels);
        return Number(rowKey) === r;
    });
    // Helper to get array/string length
    // This must be registered before templates are compiled
    Handlebars.registerHelper('length', function (value) {
        if (value === null || value === undefined)
            return 0;
        if (Array.isArray(value)) {
            return value.length;
        }
        if (typeof value === 'string') {
            return value.length;
        }
        if (typeof value === 'object') {
            return Object.keys(value).length;
        }
        return 0;
    });
    // Helper to check if value is an object (not array, not null)
    Handlebars.registerHelper('isObject', function (value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    });
    // Verify helper is registered
    if (!Handlebars.helpers.length) {
        console.error('Mastery System | Failed to register length helper!');
    }
    else {
    }
}
/**
 * Register additional Handlebars helpers that need to be available after init
 * @deprecated - Helpers are now registered in registerHandlebarsHelpersImmediate
 */
// @ts-ignore - unused function kept for potential future use
function registerAdditionalHandlebarsHelpers() {
    // Helper to get array/string length (if not already registered)
    if (!Handlebars.helpers.length) {
        Handlebars.registerHelper('length', function (value) {
            if (Array.isArray(value)) {
                return value.length;
            }
            if (typeof value === 'string') {
                return value.length;
            }
            if (value && typeof value === 'object') {
                return Object.keys(value).length;
            }
            return 0;
        });
    }
}
/**
 * Apply theme class to document.body
 */
function applyThemeClass(theme) {
    // Remove all existing theme classes
    document.body.classList.remove('ms-theme-rulebook', 'ms-theme-ember', 'ms-theme-ashen', 'ms-theme-bloodmoon');
    // Add new theme class
    if (theme) {
        document.body.classList.add(`ms-theme-${theme}`);
    }
}
/**
 * Register system settings
 */
/** GM/macro helpers — registered on init so console macros work as soon as the world loads. */
function exposeMasterySystemApi() {
    game.masterySystem = Object.assign(game.masterySystem || {}, {
        refreshEchoArtifacts: forceRefreshEchoArtifactLibrary,
        openTowerWizard: showTowerWizardDialog,
        openEncounterGenerator: showEncounterForgeDialog,
        runFearCheck: async (actor, tn) => {
            const { runFearCheck } = await import('./combat/fear.js');
            return runFearCheck(actor, tn);
        },
        promptGmFearCheck: async (actor) => {
            const { promptGmFearCheck } = await import('./combat/fear.js');
            return promptGmFearCheck(actor);
        },
        // Force-rebuild every template-backed Power's baked level table from the
        // current catalog templates (use after editing/auditing power templates).
        resyncPowers: () => runPowerTemplateResyncMigration({ force: true, notify: true }),
        /** Actives v0.9.9.6: open the GM migration review (dry-run report; Apply after confirmation). */
        activesV0996Review: async () => {
            const { openActivesV0996Review } = await import('./migrations/actives-v0996-review-dialog.js');
            return openActivesV0996Review();
        },
        /** Rules v0.9.9.6 world migration: restore one actor from its backups. */
        v0996WorldRollback: async (actor) => {
            const { rollbackV0996WorldActor } = await import('./migrations/v0996-world-migration.js');
            return rollbackV0996WorldActor(actor);
        },
        /** Rules v0.9.9.6 world migration: read-only plan of what is still pending. */
        v0996WorldReport: async () => {
            const { buildV0996WorldReport } = await import('./migrations/v0996-world-migration.js');
            return buildV0996WorldReport();
        },
        /** Actives v0.9.9.6: read-only report object (for macros / verification). */
        activesV0996Report: async () => {
            const { buildActivesV0996Report } = await import('./migrations/actives-v0996-migration.js');
            return buildActivesV0996Report();
        },
        /** Actives v0.9.9.6: restore one actor from its item backups (state returns to pending). */
        activesV0996Rollback: async (actor) => {
            const { rollbackActorV0996 } = await import('./migrations/actives-v0996-migration.js');
            return rollbackActorV0996(actor);
        },
        /** Spark Roll (MR d8, successes on 4/8). */
        sparkRoll: async (actorId, label) => {
            const actor = game.actors?.get?.(actorId);
            if (!actor)
                return null;
            const { performSparkRoll } = await import('./dice/spark-roll.js');
            return performSparkRoll(actor, { label });
        },
        sparkReturn: async (actorId) => {
            const { isMemoriesDeathMovesModuleEnabled } = await import('./rules/memories.js');
            if (!isMemoriesDeathMovesModuleEnabled()) {
                return { ok: false, error: 'Memories and Death Moves module is disabled.' };
            }
            const actor = game.actors?.get?.(actorId);
            if (!actor)
                return { ok: false, error: 'Actor not found.' };
            const { sparkReturnCreateActor } = await import('./combat/spark-return.js');
            return sparkReturnCreateActor(actor);
        },
        allowMemoryRecovery: async (actorId) => {
            const { isMemoriesDeathMovesModuleEnabled } = await import('./rules/memories.js');
            if (!isMemoriesDeathMovesModuleEnabled()) {
                return { ok: false, error: 'Memories and Death Moves module is disabled.' };
            }
            const actor = game.actors?.get?.(actorId);
            if (!actor)
                return { ok: false, error: 'Actor not found.' };
            const { allowMemoryRecovery } = await import('./combat/spark-return.js');
            return allowMemoryRecovery(actor);
        },
        /** Adventure complete: grant one pending Adventure Memory slot to each PC id. */
        adventureCompleteGrantMemory: async (actorIds) => {
            const { isMemoriesDeathMovesModuleEnabled, setPendingAdventureMemory } = await import('./rules/memories.js');
            if (!isMemoriesDeathMovesModuleEnabled()) {
                return { granted: 0, skipped: (actorIds || []).length, disabled: true };
            }
            let granted = 0;
            let skipped = 0;
            for (const id of actorIds || []) {
                const actor = game.actors?.get?.(id);
                if (!actor || actor.type !== 'character') {
                    skipped += 1;
                    continue;
                }
                await setPendingAdventureMemory(actor, true);
                granted += 1;
            }
            return { granted, skipped };
        },
        /** Memories + safe Perception XP (v0.9.9.8 / 06b): dry-run for all PCs. */
        memoriesPerceptionXpDryRun: async () => {
            const mod = await import('./migrations/memories-perception-xp-migration.js');
            const actors = mod.collectWorldCharactersForMemoriesMigration();
            return mod.planMemoriesPerceptionXpMigration(actors, { dryRun: true });
        },
        /** Memories + safe Perception XP (v0.9.9.8 / 06b): apply for all PCs. */
        memoriesPerceptionXpApply: async () => {
            const mod = await import('./migrations/memories-perception-xp-migration.js');
            const actors = mod.collectWorldCharactersForMemoriesMigration();
            return mod.applyMemoriesPerceptionXpMigration(actors);
        },
        /** Perception → Detection (v0.9.9.8): dry-run plan for all world actors. */
        perceptionDetectionDryRun: async () => {
            const { collectWorldActorsForPerceptionMigration, planPerceptionDetectionMigration, formatPerceptionDetectionReport, } = await import('./migrations/perception-detection-migration.js');
            const actors = collectWorldActorsForPerceptionMigration();
            const plan = planPerceptionDetectionMigration(actors, { dryRun: true });
            return { plan, report: formatPerceptionDetectionReport(plan) };
        },
        /** Perception → Detection (v0.9.9.8): apply after backup. Idempotent per actor. */
        perceptionDetectionApply: async () => {
            const { collectWorldActorsForPerceptionMigration, applyPerceptionDetectionMigration, formatPerceptionDetectionReport, } = await import('./migrations/perception-detection-migration.js');
            const actors = collectWorldActorsForPerceptionMigration();
            const plan = await applyPerceptionDetectionMigration(actors);
            return { plan, report: formatPerceptionDetectionReport(plan) };
        },
        /** Legacy cleanup 2026: open the GM migration review (dry-run report; Apply after confirmation). */
        legacyCleanupReview: async () => {
            const { openLegacyCleanupReview } = await import('./migrations/legacy-cleanup-2026-review-dialog.js');
            return openLegacyCleanupReview();
        },
        /** Legacy cleanup 2026: read-only report object (for macros / verification). */
        legacyCleanupReport: async () => {
            const { buildLegacyCleanupReport } = await import('./migrations/legacy-cleanup-2026-migration.js');
            return buildLegacyCleanupReport();
        },
        /** Legacy cleanup 2026: restore one actor and its items from the backups (state returns to pending). */
        legacyCleanupRollback: async (actor) => {
            const { rollbackActorLegacyCleanup } = await import('./migrations/legacy-cleanup-2026-migration.js');
            return rollbackActorLegacyCleanup(actor);
        },
        /** Declare All-Out Attack for the current Round (−4 Armor or −2 Evade). */
        declareAllOutAttack: async (actor, penalty) => {
            const { declareAllOutAttack } = await import('./combat/tactical-options.js');
            return declareAllOutAttack(actor, game.combat ?? null, penalty);
        },
        /**
         * Transfer the regular base Attack Action (Prep grant; recipient spends on their Turn).
         * Range/perception are skipped only for a GM; players go through the GM relay checks.
         */
        transferAttackAction: async (donor, recipient) => {
            const { grantRegularAttackActionTransfer } = await import('./combat/tactical-options.js');
            return grantRegularAttackActionTransfer(donor, recipient, game.combat ?? null, {
                skipRangeCheck: true,
            });
        },
        /** Donor assigns `amount` of its Intellect Free Raises to an ally for this Round. */
        allocateFreeRaises: async (donor, recipient, amount) => {
            const { requestFreeRaiseAllocation } = await import('./combat/teamwork-transactions.js');
            return requestFreeRaiseAllocation(donor, recipient, amount, game.combat ?? null);
        },
        /** Legacy cleanup 2026: GM decision for a Skill conflict (Free XP refund; 0 = archive only). */
        legacyCleanupResolveSkills: async (actor, decision) => {
            const { resolveLegacySkillConflict } = await import('./migrations/legacy-cleanup-2026-migration.js');
            return resolveLegacySkillConflict(actor, decision);
        },
        /** Artifact alignment (seed bump + world library refresh). Default dry-run. */
        runArtifactAlignmentMigration: async (opts) => {
            const { runArtifactAlignmentMigration } = await import('./migrations/artifact-alignment-2026-10-25.js');
            return runArtifactAlignmentMigration(opts);
        },
        /**
         * R-20 read-only artifact library diagnostic (seedVersions / overwrite risk).
         * Console: await game.masterySystem.diagnoseArtifactLibrary()
         */
        diagnoseArtifactLibrary: async (opts) => {
            const { diagnoseArtifactLibrary } = await import('./utils/r20-artifact-library-diagnostic.js');
            return diagnoseArtifactLibrary(opts);
        },
        /** A1 identity shadow diagnostic — off by default. F12: game.masterySystem.setIdentityShadowEnabled(true) */
        setIdentityShadowEnabled: async (value) => {
            const { setIdentityShadowEnabled } = await import('./utils/identity-shadow.js');
            setIdentityShadowEnabled(!!value);
            try {
                await game.settings?.set?.('mastery-system', 'identityShadowCompare', !!value);
            }
            catch {
                /* settings may be unavailable early */
            }
        },
        isIdentityShadowEnabled: async () => {
            const { isIdentityShadowEnabled } = await import('./utils/identity-shadow.js');
            return isIdentityShadowEnabled();
        },
        exportIdentityShadowReport: async (opts) => {
            const { exportIdentityShadowReport } = await import('./utils/identity-shadow.js');
            return exportIdentityShadowReport(opts);
        },
    });
}
function registerSystemSettings() {
    // Example setting: auto-calculate derived values
    game.settings.register('mastery-system', 'autoCalculate', {
        name: 'Auto-Calculate Derived Values',
        hint: 'Automatically calculate Stones, Health Bars, and other derived values',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true
    });
    game.settings.register('mastery-system', 'allowProfessionRespecBeta', {
        name: 'Allow Profession Respec (Beta)',
        hint: 'When enabled, players may replace an uninvested Rank 2 starting Profession in place (no XP). GMs can always do this. Starting Professions with invested XP stay locked. Perception is never changed.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: false,
    });
    game.settings.register('mastery-system', 'memoriesDeathMovesModule', {
        name: 'MASTERY.settings.memoriesDeathMovesModule.name',
        hint: 'MASTERY.settings.memoriesDeathMovesModule.hint',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true,
    });
    // Safety gate (K0–K9 audit P1): when held, GM-ready will not refresh stale
    // seedVersion trees or push system overwrites to actor-owned artifacts.
    // Manual "Refresh Artifact Library" still works (force: true). Default ON.
    game.settings.register('mastery-system', 'holdArtifactLibraryAutoRefresh', {
        name: 'Hold Artifact Library Auto-Refresh',
        hint: 'When enabled (default), the GM ready hook will NOT rewrite world Echo/General Artifact trees that are behind the system seedVersion, and will NOT push system overwrites to actor-owned copies. Clear only after R-20 diagnostic + world backup. Run diagnostic from F12: await game.masterySystem.diagnoseArtifactLibrary(). Incomplete trees are still repaired. Manual "Refresh Artifact Library" always bypasses this hold.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true,
    });
    // A1: identity shadow-compare is off by default (production). Opt in for diagnostics.
    game.settings.register('mastery-system', 'identityShadowCompare', {
        name: 'Identity Shadow Compare (diagnostic)',
        hint: 'When enabled, every identity routing decision also evaluates the legacy text path, logs mismatches to the session shadow log, and prints [identity-shadow] console.info. Off by default after K9. Toggle from F12: await game.masterySystem.setIdentityShadowEnabled(true)',
        scope: 'world',
        config: true,
        type: Boolean,
        default: false,
        onChange: async (value) => {
            try {
                const { setIdentityShadowEnabled } = await import('./utils/identity-shadow.js');
                setIdentityShadowEnabled(!!value);
            }
            catch (err) {
                console.warn('Mastery System | identityShadowCompare onChange failed', err);
            }
        },
    });
    try {
        const on = !!game.settings.get('mastery-system', 'identityShadowCompare');
        void import('./utils/identity-shadow.js').then(({ setIdentityShadowEnabled }) => {
            setIdentityShadowEnabled(on);
        });
    }
    catch {
        /* settings get may throw before ready */
    }
    // GM "button": toggling this on force-refreshes the Echo Artifact library
    // (rebuilds every seeded tree from the current generator and pushes the
    // refresh to embedded actor copies), then resets itself to off.
    game.settings.register('mastery-system', 'refreshEchoArtifacts', {
        name: 'Refresh Artifact Library',
        hint: 'Enable and Save to rebuild all Echo Artifact and General Artifact trees in the world from the latest data (icons, base values, abilities). Also repairs incomplete trees (e.g. 1/10 nodes) and creates any missing General Artifacts. Bypasses the Auto-Refresh Hold. Resets automatically. Backup the world first.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: false,
        onChange: async (value) => {
            if (!value)
                return;
            try {
                if (game.user?.isGM)
                    await forceRefreshEchoArtifactLibrary();
            }
            finally {
                await game.settings.set('mastery-system', 'refreshEchoArtifacts', false);
            }
        },
    });
    // The three attribute bonuses that still hit the table. Off by default:
    // Might/8 melee damage, Wits/8 initiative, Resolve/8 stress armor.
    // Stone pools are a separate economy and stay on.
    game.settings.register('mastery-system', 'attributeScaling', {
        name: 'Attributsboni',
        hint: 'An: Might/8 gibt festen Nahkampfschaden (2×), Wits/8 Initiative, Resolve/8 Stress-Rüstung. Aus: keiner dieser drei Boni. Stones bleiben. Standard ist aus.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: false,
    });
    // Mastery Rank - Global default
    game.settings.register('mastery-system', 'defaultMasteryRank', {
        name: 'Default Mastery Rank',
        hint: 'Start-MR für neue Charaktere ohne gespeicherten Rank. Pro Charakter setzt der GM den MR am Bogen (Dropdown). Kein Auto-Rank-Up aus Stones.',
        scope: 'world',
        config: true,
        type: Number,
        default: 2,
        range: {
            min: 1,
            max: 20,
            step: 1
        }
    });
    // Mastery Rank per player (stored as object with player IDs as keys)
    game.settings.register('mastery-system', 'playerMasteryRanks', {
        name: 'Player Mastery Ranks',
        hint: 'Mastery Rank per player (overrides global default)',
        scope: 'world',
        config: false,
        type: Object,
        default: {}
    });
    // Combat Carousel Settings
    game.settings.register('mastery-system', 'carouselResource1Path', {
        name: 'Carousel Resource 1 Path',
        hint: 'Path to first tracked resource (e.g., tracked.hp)',
        scope: 'world',
        config: true,
        type: String,
        default: 'tracked.hp'
    });
    game.settings.register('mastery-system', 'carouselResource1Label', {
        name: 'Carousel Resource 1 Label',
        hint: 'Display label for first resource',
        scope: 'world',
        config: true,
        type: String,
        default: 'HP'
    });
    game.settings.register('mastery-system', 'carouselResource2Path', {
        name: 'Carousel Resource 2 Path',
        hint: 'Path to second tracked resource (e.g., tracked.stress)',
        scope: 'world',
        config: true,
        type: String,
        default: 'tracked.stress'
    });
    game.settings.register('mastery-system', 'carouselResource2Label', {
        name: 'Carousel Resource 2 Label',
        hint: 'Display label for second resource',
        scope: 'world',
        config: true,
        type: String,
        default: 'Stress'
    });
    // Character XP Management (inline in settings)
    game.settings.register('mastery-system', 'characterXpManagement', {
        name: 'Character XP Management',
        hint: 'Manage Attribute XP and Mastery XP for all player characters',
        scope: 'world',
        config: true,
        type: Object,
        default: {},
        restricted: true
    });
    // Default scene background image
    game.settings.register('mastery-system', 'defaultSceneImage', {
        name: 'Default Scene Background Image',
        hint: 'Default background image path for new scenes (leave empty to use Foundry default)',
        scope: 'world',
        config: true,
        type: String,
        default: 'systems/mastery-system/assets/banner.jpg',
        filePicker: 'image'
    });
    // UI Theme setting
    game.settings.register('mastery-system', 'uiTheme', {
        name: 'UI Theme',
        hint: 'Choose the visual theme for Mastery System dialogs and UI',
        scope: 'world',
        config: true,
        type: String,
        choices: {
            'rulebook': 'Rulebook',
            'ember': 'Ember',
            'ashen': 'Ashen',
            'bloodmoon': 'Bloodmoon'
        },
        default: 'rulebook',
        onChange: (value) => {
            applyThemeClass(value);
        }
    });
}
/**
 * Setup XP Management inline in settings
 */
function setupXpManagementInline() {
    // Hook into settings rendering to add custom UI
    Hooks.on('renderSettingsConfig', (app, html, _data) => {
        // In Foundry v13, html might be an HTMLElement, jQuery, or a different structure
        // Convert to jQuery if needed
        let $html;
        try {
            if (html && typeof html === 'object') {
                // Check if it's already a jQuery object
                if (html.jquery !== undefined && html.find !== undefined) {
                    $html = html;
                }
                else if (html instanceof HTMLElement || html instanceof DocumentFragment) {
                    $html = $(html);
                }
                else if (html.length !== undefined && html[0] instanceof HTMLElement) {
                    // Might be a jQuery-like object
                    $html = $(html);
                }
                else {
                    // Try to wrap it
                    $html = $(html);
                }
            }
            else {
                $html = $(html);
            }
        }
        catch (e) {
            console.error('Mastery System | Error converting html to jQuery:', e);
            return;
        }
        // Find the Character XP Management setting
        const xpSetting = $html.find('[name="mastery-system.characterXpManagement"]').closest('.form-group');
        if (xpSetting.length === 0) {
            return;
        }
        // Replace the default input with our custom UI
        const settingInput = xpSetting.find('input, select, textarea');
        const customContainer = $('<div class="mastery-xp-management-inline"></div>');
        // Get all player characters
        const characters = game.actors?.filter((actor) => actor.type === 'character') || [];
        // Build the UI
        const i18n = game.i18n;
        const freeHint = i18n.localize('MASTERY.xp.freeHint');
        const freeLabel = i18n.localize('MASTERY.xp.freeLabel');
        let htmlContent = '<div class="xp-management-header"><h3><i class="fas fa-coins"></i> Character XP Management</h3>';
        htmlContent += `<p class="hint"><strong>${freeLabel}:</strong> ${freeHint}</p></div>`;
        htmlContent += '<div class="bulk-grant-section"><h4>Bonus-XP an alle</h4>';
        htmlContent += '<div class="bulk-grant-controls">';
        htmlContent += `<div class="bulk-grant-group"><label title="${freeHint}">${freeLabel}:</label>`;
        htmlContent += `<input type="number" class="bulk-free-xp-amount" min="0" value="0" title="${freeHint}"  name="ms-bulk-free-xp-amount" form="ms-ui-only"/>`;
        htmlContent += `<button type="button" class="bulk-grant-free-btn" title="${freeHint}"><i class="fas fa-star"></i> Bonus-XP an alle</button>`;
        htmlContent += `<p class="bulk-grant-help" title="${freeHint}">${freeHint}</p></div>`;
        htmlContent += '</div></div>';
        htmlContent += '<div class="bulk-grant-section party-rest-section"><h4>Safe Haven Rest</h4>';
        htmlContent += '<p class="hint">Same rest as the character-sheet button, for every player character at once.</p>';
        htmlContent += '<button type="button" class="party-safe-haven-btn"><i class="fas fa-bed"></i> Safe Haven Rest — All Characters</button>';
        htmlContent += '</div>';
        if (game.user?.isGM)
            htmlContent += buildValueTableHtml(characters);
        customContainer.html(htmlContent);
        const applyXpTarget = () => {
            const raw = String(customContainer.find('.xp-target-input').val() ?? '').trim();
            const goal = raw === '' ? 0 : Math.floor(Number(raw));
            const hasTarget = Number.isFinite(goal) && goal > 0;
            customContainer.find('tr[data-after-spend]').each((_, rowEl) => {
                const row = $(rowEl);
                const after = Math.floor(Number(row.attr('data-after-spend')) || 0);
                const need = hasTarget ? Math.max(0, goal - after) : 0;
                row.find('.xp-to-target').text(hasTarget ? String(need) : '—');
                row.find('.free-xp-amount-input').val(hasTarget ? need : 0);
            });
        };
        customContainer.find('.xp-target-input').on('input', applyXpTarget);
        customContainer.find('.xp-target-input').on('keydown', (event) => {
            if (event.key === 'Enter')
                event.preventDefault();
        });
        // Replace the input
        settingInput.hide();
        settingInput.after(customContainer);
        // Helper function to get XP state
        const getXpState = (actor) => {
            const system = actor.system || {};
            const points = system.points || {};
            const xp = system.xp || {};
            return {
                available: points.xp ?? 0,
                freeAvailable: points.xpFree ?? 0,
                freeEarned: xp.freeEarned ?? 0,
                totalEarned: xp.totalEarned ?? 0,
                totalSpent: xp.totalSpent ?? 0,
                history: xp.history ?? []
            };
        };
        // Helper function to push XP history
        const pushXpHistory = (actor, entry) => {
            const system = actor.system || {};
            if (!system.xp) {
                system.xp = { totalEarned: 0, totalSpent: 0, history: [] };
            }
            if (!system.xp.history) {
                system.xp.history = [];
            }
            system.xp.history.push(entry);
            if (system.xp.history.length > 200) {
                system.xp.history = system.xp.history.slice(-200);
            }
        };
        // Grant XP button
        customContainer.find('.grant-xp-btn').on('click', async (event) => {
            const button = $(event.currentTarget);
            const characterId = button.data('character-id');
            const amount = parseInt(button.siblings('.xp-amount-input').val()) || 0;
            if (amount <= 0) {
                ui.notifications?.warn('Please enter a valid amount greater than 0.');
                return;
            }
            const actor = game.actors?.get(characterId);
            if (!actor) {
                ui.notifications?.error('Character not found.');
                return;
            }
            const xpState = getXpState(actor);
            const beforeState = {
                available: xpState.available,
                totalEarned: xpState.totalEarned,
                totalSpent: xpState.totalSpent,
            };
            const updates = {
                'system.points.xp': xpState.available + amount,
                'system.xp.totalEarned': xpState.totalEarned + amount
            };
            const life = nextLifetimeXp(actor.system, amount);
            if (life != null)
                updates['system.progression.lifetimeXp'] = life;
            if (!actor.system.xp) {
                updates['system.xp.totalSpent'] = 0;
                updates['system.xp.history'] = [];
            }
            await actor.update(updates);
            // Add history entry
            const user = game.user;
            const historyEntry = {
                ts: Date.now(),
                userId: user?.id || '',
                userName: user?.name || 'System',
                kind: 'grant',
                category: 'xp',
                amount: amount,
                before: beforeState,
                after: {
                    available: xpState.available + amount,
                    totalEarned: xpState.totalEarned + amount,
                    totalSpent: xpState.totalSpent,
                }
            };
            pushXpHistory(actor, historyEntry);
            await actor.update({ 'system.xp.history': actor.system.xp.history });
            ui.notifications?.info(`Granted ${amount} regular XP to ${actor.name}.`);
            // Re-render settings to update display
            app.render();
        });
        // Grant Free XP button (no once-per-step limit on the character sheet)
        customContainer.find('.grant-free-xp-btn').on('click', async (event) => {
            const button = $(event.currentTarget);
            const characterId = button.data('character-id');
            const amount = parseInt(button.siblings('.free-xp-amount-input').val()) || 0;
            if (amount <= 0) {
                ui.notifications?.warn('Please enter a valid amount greater than 0.');
                return;
            }
            const actor = game.actors?.get(characterId);
            if (!actor) {
                ui.notifications?.error('Character not found.');
                return;
            }
            const xpState = getXpState(actor);
            const beforeState = {
                available: xpState.available,
                totalEarned: xpState.totalEarned,
                totalSpent: xpState.totalSpent,
            };
            const updates = {
                'system.points.xpFree': xpState.freeAvailable + amount,
                'system.xp.freeEarned': xpState.freeEarned + amount,
            };
            const life = nextLifetimeXp(actor.system, amount);
            if (life != null)
                updates['system.progression.lifetimeXp'] = life;
            if (!actor.system.xp) {
                updates['system.xp.totalSpent'] = 0;
                updates['system.xp.history'] = [];
            }
            await actor.update(updates);
            const user = game.user;
            const historyEntry = {
                ts: Date.now(),
                userId: user?.id || '',
                userName: user?.name || 'System',
                kind: 'grant',
                category: 'xp',
                amount: amount,
                note: 'free',
                before: beforeState,
                after: beforeState,
            };
            pushXpHistory(actor, historyEntry);
            await actor.update({ 'system.xp.history': actor.system.xp.history });
            ui.notifications?.info(`Granted ${amount} Free XP to ${actor.name} (frei verteilbar).`);
            app.render();
        });
        // Deduct (take back) unspent regular XP.
        customContainer.find('.deduct-xp-btn').on('click', async (event) => {
            const button = $(event.currentTarget);
            if (!game.user?.isGM) {
                ui.notifications?.warn('Nur der GM kann XP zurücknehmen.');
                return;
            }
            const characterId = button.data('character-id');
            const requested = parseInt(button.siblings('.xp-amount-input').val()) || 0;
            if (requested <= 0) {
                ui.notifications?.warn('Bitte einen Betrag größer als 0 eingeben.');
                return;
            }
            const actor = game.actors?.get(characterId);
            if (!actor) {
                ui.notifications?.error('Character not found.');
                return;
            }
            const xpState = getXpState(actor);
            const removable = Math.max(0, xpState.available);
            if (removable <= 0) {
                ui.notifications?.warn(`${actor.name} hat keine freien regulären XP zum Zurücknehmen.`);
                return;
            }
            const amount = Math.min(requested, removable);
            const beforeState = {
                available: xpState.available,
                totalEarned: xpState.totalEarned,
                totalSpent: xpState.totalSpent,
            };
            await actor.update({
                'system.points.xp': xpState.available - amount,
                'system.xp.totalEarned': Math.max(0, xpState.totalEarned - amount),
            });
            const user = game.user;
            pushXpHistory(actor, {
                ts: Date.now(),
                userId: user?.id || '',
                userName: user?.name || 'GM',
                kind: 'adjust',
                category: 'xp',
                amount: -amount,
                note: 'GM: reguläre XP zurückgenommen (nicht ausgegeben).',
                before: beforeState,
                after: {
                    available: xpState.available - amount,
                    totalEarned: Math.max(0, xpState.totalEarned - amount),
                    totalSpent: xpState.totalSpent,
                },
            });
            await actor.update({ 'system.xp.history': actor.system.xp.history });
            const note = amount < requested ? ` (auf ${amount} begrenzt — nur unausgegebene XP)` : '';
            ui.notifications?.info(`${actor.name}: ${amount} reguläre XP zurückgenommen${note}.`);
            app.render();
        });
        // Deduct (take back) unspent Free XP.
        customContainer.find('.deduct-free-xp-btn').on('click', async (event) => {
            const button = $(event.currentTarget);
            if (!game.user?.isGM) {
                ui.notifications?.warn('Nur der GM kann XP zurücknehmen.');
                return;
            }
            const characterId = button.data('character-id');
            const requested = parseInt(button.siblings('.free-xp-amount-input').val()) || 0;
            if (requested <= 0) {
                ui.notifications?.warn('Bitte einen Betrag größer als 0 eingeben.');
                return;
            }
            const actor = game.actors?.get(characterId);
            if (!actor) {
                ui.notifications?.error('Character not found.');
                return;
            }
            const xpState = getXpState(actor);
            const removable = Math.max(0, xpState.freeAvailable);
            if (removable <= 0) {
                ui.notifications?.warn(`${actor.name} hat keine freien Free XP zum Zurücknehmen.`);
                return;
            }
            const amount = Math.min(requested, removable);
            const beforeState = {
                available: xpState.available,
                totalEarned: xpState.totalEarned,
                totalSpent: xpState.totalSpent,
            };
            await actor.update({
                'system.points.xpFree': xpState.freeAvailable - amount,
                'system.xp.freeEarned': Math.max(0, xpState.freeEarned - amount),
            });
            const user = game.user;
            pushXpHistory(actor, {
                ts: Date.now(),
                userId: user?.id || '',
                userName: user?.name || 'GM',
                kind: 'adjust',
                category: 'xp',
                amount: -amount,
                note: 'GM: Free XP zurückgenommen (nicht ausgegeben).',
                before: beforeState,
                after: beforeState,
            });
            await actor.update({ 'system.xp.history': actor.system.xp.history });
            const note = amount < requested ? ` (auf ${amount} begrenzt — nur unausgegebene XP)` : '';
            ui.notifications?.info(`${actor.name}: ${amount} Free XP zurückgenommen${note}.`);
            app.render();
        });
        // Bulk grant
        customContainer.find('.bulk-grant-btn').on('click', async (event) => {
            const amount = parseInt(customContainer.find('.bulk-xp-amount').val()) || 0;
            if (amount <= 0) {
                ui.notifications?.warn('Please enter a valid amount greater than 0.');
                return;
            }
            const characters = game.actors?.filter((actor) => actor.type === 'character') || [];
            let updated = 0;
            const user = game.user;
            for (const actor of characters) {
                const xpState = getXpState(actor);
                const beforeState = {
                    available: xpState.available,
                    totalEarned: xpState.totalEarned,
                    totalSpent: xpState.totalSpent,
                };
                const updates = {
                    'system.points.xp': xpState.available + amount,
                    'system.xp.totalEarned': xpState.totalEarned + amount
                };
                const life = nextLifetimeXp(actor.system, amount);
                if (life != null)
                    updates['system.progression.lifetimeXp'] = life;
                if (!actor.system.xp) {
                    updates['system.xp.totalSpent'] = 0;
                    updates['system.xp.history'] = [];
                }
                await actor.update(updates);
                // Add history entry
                const historyEntry = {
                    ts: Date.now(),
                    userId: user?.id || '',
                    userName: user?.name || 'System',
                    kind: 'grant',
                    category: 'xp',
                    amount: amount,
                    before: beforeState,
                    after: {
                        available: xpState.available + amount,
                        totalEarned: xpState.totalEarned + amount,
                        totalSpent: xpState.totalSpent,
                    }
                };
                pushXpHistory(actor, historyEntry);
                await actor.update({ 'system.xp.history': actor.system.xp.history });
                updated++;
            }
            ui.notifications?.info(`Granted ${amount} regular XP to ${updated} characters.`);
            // Re-render settings to update display
            app.render();
        });
        customContainer.find('.bulk-grant-free-btn').on('click', async (event) => {
            const amount = parseInt(customContainer.find('.bulk-free-xp-amount').val()) || 0;
            if (amount <= 0) {
                ui.notifications?.warn('Please enter a valid amount greater than 0.');
                return;
            }
            const characters = game.actors?.filter((actor) => actor.type === 'character') || [];
            let updated = 0;
            const user = game.user;
            for (const actor of characters) {
                const xpState = getXpState(actor);
                const beforeState = {
                    available: xpState.available,
                    totalEarned: xpState.totalEarned,
                    totalSpent: xpState.totalSpent,
                };
                const updates = {
                    'system.points.xpFree': xpState.freeAvailable + amount,
                    'system.xp.freeEarned': xpState.freeEarned + amount,
                };
                const life = nextLifetimeXp(actor.system, amount);
                if (life != null)
                    updates['system.progression.lifetimeXp'] = life;
                if (!actor.system.xp) {
                    updates['system.xp.totalSpent'] = 0;
                    updates['system.xp.history'] = [];
                }
                await actor.update(updates);
                const historyEntry = {
                    ts: Date.now(),
                    userId: user?.id || '',
                    userName: user?.name || 'System',
                    kind: 'grant',
                    category: 'xp',
                    amount: amount,
                    note: 'free',
                    before: beforeState,
                    after: beforeState,
                };
                pushXpHistory(actor, historyEntry);
                await actor.update({ 'system.xp.history': actor.system.xp.history });
                updated++;
            }
            ui.notifications?.info(`Granted ${amount} Free XP to ${updated} characters (frei verteilbar).`);
            app.render();
        });
        customContainer.find('.party-safe-haven-btn').on('click', async () => {
            await confirmAndApplySafeHavenRestToAllCharacters();
        });
        // History button
        customContainer.find('.history-xp-btn').on('click', async (event) => {
            const button = $(event.currentTarget);
            const characterId = button.data('character-id');
            const actor = game.actors?.get(characterId);
            if (!actor) {
                ui.notifications?.error('Character not found.');
                return;
            }
            openXpHistoryDialog(actor, { onCleared: () => app.render() });
        });
        customContainer.find('.reset-progress-xp-btn').on('click', async (event) => {
            const button = $(event.currentTarget);
            if (button.prop('disabled'))
                return;
            if (!game.user?.isGM)
                return;
            const characterId = button.data('character-id');
            const actor = game.actors?.get(characterId);
            if (!actor) {
                ui.notifications?.error('Character not found.');
                return;
            }
            if (!actorHasPostCreationSnapshot(actor)) {
                ui.notifications?.warn('No post-creation snapshot for this actor. Complete character creation on the current system version.');
                return;
            }
            const totalEarned = actor.system?.xp?.totalEarned ?? 0;
            const user = game.user;
            new Dialog({
                title: `Reset progression: ${actor.name}`,
                content: `<p class="xp-reset-confirm">Restore <strong>attributes</strong>, <strong>skills</strong>, <strong>power levels</strong>, and <strong>skill session spend</strong> to the stored post-creation state. All <strong>${totalEarned}</strong> earned XP will be available again. A <strong>GM reset</strong> entry is appended to XP history.</p>`,
                buttons: {
                    reset: {
                        icon: '<i class="fas fa-undo"></i>',
                        label: 'Reset progression',
                        callback: async () => {
                            const res = await resetActorProgressToPostCreation(actor, {
                                gmUserId: user?.id || '',
                                gmUserName: user?.name || 'GM'
                            });
                            if (!res.ok) {
                                ui.notifications?.error(res.error || 'Reset failed.');
                                return;
                            }
                            ui.notifications?.info(`Progression reset to post-creation for ${actor.name}.`);
                            app.render();
                        }
                    },
                    cancel: {
                        label: 'Cancel',
                        callback: () => { }
                    }
                },
                default: 'cancel'
            }).render(true);
        });
    });
}
/**
 * Preload Handlebars templates
 */
async function preloadTemplates() {
    const templatePaths = [
        // Actor sheets (only load existing templates)
        'systems/mastery-system/templates/actor/character-sheet.hbs',
        'systems/mastery-system/templates/actor/partials/actor-identity-banner.hbs',
        'systems/mastery-system/templates/actor/partials/combat-senses-config.hbs',
        'systems/mastery-system/templates/actor/partials/npc-attack-targeting.hbs',
        'systems/mastery-system/templates/actor/partials/npc-combat-ini.hbs',
        'systems/mastery-system/templates/actor/partials/npc-reactions.hbs',
        'systems/mastery-system/templates/actor/character-print.hbs',
        'systems/mastery-system/templates/actor/character-print-compact.hbs',
        'systems/mastery-system/templates/actor/npc-print.hbs',
        'systems/mastery-system/templates/actor/npc-print-compact.hbs',
        'systems/mastery-system/templates/actor/npc-sheet.hbs',
        'systems/mastery-system/templates/actor/summon-sheet.hbs',
        // Item sheets (only load existing templates)
        'systems/mastery-system/templates/item/power-sheet.hbs',
        // Dice dialogs
        'systems/mastery-system/templates/dice/damage-dialog.hbs',
        // Character creation wizard
        'systems/mastery-system/templates/dialogs/disadvantage-config.hbs',
        // Progression / artifact dialogs
        'systems/mastery-system/templates/artifacts/artifact-evolution-dialog.hbs',
        'systems/mastery-system/templates/artifacts/progression-hub-dialog.hbs',
        // Homepage character import
        'systems/mastery-system/templates/import/character-import-dialog.hbs',
        'systems/mastery-system/templates/dialogs/ritual-workshop.hbs',
        'systems/mastery-system/templates/dialogs/minor-magic.hbs',
        'systems/mastery-system/templates/dialogs/stone-audit.hbs',
        'systems/mastery-system/templates/dialogs/summon-natural-task.hbs',
        'systems/mastery-system/templates/dialogs/summon-bond.hbs',
        'systems/mastery-system/templates/ui/unluck-gm-dialog.hbs',
        'systems/mastery-system/templates/ui/known-npcs-bar.hbs',
        'systems/mastery-system/templates/ui/known-npcs-gm-dialog.hbs',
        'systems/mastery-system/templates/ui/minor-expressions-bar.hbs',
        'systems/mastery-system/templates/ui/healing-bar.hbs',
        'systems/mastery-system/templates/ui/gm-effects-bar.hbs',
        'systems/mastery-system/templates/ui/combat-carousel.hbs',
    ];
    try {
        await foundry.applications.handlebars.loadTemplates(templatePaths);
    }
    catch (error) {
        console.warn('Mastery System | Some templates could not be loaded:', error);
    }
}
/**
 * Register CONFIG constants
 */
function registerConfigConstants() {
    if (!CONFIG.MASTERY) {
        CONFIG.MASTERY = {};
    }
    CONFIG.MASTERY.creation = {
        schticksAllowed: 2,
        attributeDistribution: [4, 4, 3, 3, 2, 2, 2],
        maxAttributeAtCreation: 4,
        /** @deprecated Legacy fixed-skill creation cap. */
        maxSkillAtCreation: 4,
        startingSpecializationCount: 4,
        startingSpecializationRank: 2,
        startingSpecializationCreationPoints: 0,
        // Players Guide ~5158–5164: only the maximum (8) is canonical; the
        // minimum defaults to 0 so a character may take no disadvantages.
        minDisadvantagePoints: 0,
        maxDisadvantagePoints: 8
    };
}
/**
 * Character Creation Hooks
 */
/**
 * Normalize health.bars from object to array format
 * This ensures health bars are always stored as arrays, not objects
 */
function normalizeHealthBars(health) {
    if (!health || !health.bars) {
        return health;
    }
    const bars = health.bars;
    // If bars is an object (not an array), convert to array
    if (!Array.isArray(bars) && typeof bars === 'object') {
        const barsArray = Object.keys(bars)
            .sort((a, b) => parseInt(a) - parseInt(b))
            .map(key => bars[key]);
        health.bars = barsArray;
    }
    // Ensure each bar has required fields
    // Only set defaults if the value is missing (undefined/null), not if it's 0
    if (Array.isArray(health.bars)) {
        health.bars = health.bars.map((bar, index) => ({
            name: bar.name || `Bar ${index + 1}`,
            max: (bar.max !== undefined && bar.max !== null) ? bar.max : 30,
            current: (bar.current !== undefined && bar.current !== null) ? bar.current : ((bar.max !== undefined && bar.max !== null) ? bar.max : 30),
            penalty: (bar.penalty !== undefined && bar.penalty !== null) ? bar.penalty : 0
        }));
    }
    return health;
}
/**
 * Hook to normalize health.bars before actor updates
 * Ensures health.bars is always stored as an array, not an object
 */
Hooks.on('preUpdateActor', (actor, updateData, options, _userId) => {
    if (actor.type === 'npc' || actor.type === 'summon') {
        // Normalize main health bars
        if (updateData.system?.health?.bars) {
            updateData.system.health = normalizeHealthBars(updateData.system.health);
        }
        // Normalize phase health bars
        if (updateData.system?.phases && Array.isArray(updateData.system.phases)) {
            updateData.system.phases = updateData.system.phases.map((phase) => {
                if (phase.health?.bars) {
                    phase.health = normalizeHealthBars(phase.health);
                }
                return phase;
            });
        }
        // Form submitOnChange replaces `system.phases` as a whole. A click on
        // "+ Power" can race a stale submit that omits the new extra — keep the
        // actor's extras unless this write *is* the add/delete.
        // Also skip when this write *is* a specials add/delete: extras preserve
        // deep-merges attack rows and would truncate newly appended specials
        // back to the pre-click length via mergeNpcAttackSpecials.
        if (updateData.system &&
            !options?.[NPC_EXTRA_POWERS_UPDATE] &&
            !options?.[NPC_ATTACK_SPECIALS_UPDATE]) {
            preserveNpcExtraPowersInSystemUpdate(actor.system, updateData.system);
        }
        // Same race for attack specials (form expands specials.0 as an object /
        // stale submit clears a just-added row). Skip when the write *is* add/delete/select.
        // Reaction list add/delete uses NPC_REACTIONS_UPDATE so length is not clamped
        // back to the pre-click actor rows.
        if (updateData.system && !options?.[NPC_ATTACK_SPECIALS_UPDATE]) {
            preserveNpcAttackSpecialsInSystemUpdate(actor.system, updateData.system, {
                skipReactions: !!options?.[NPC_REACTIONS_UPDATE],
            });
        }
    }
});
Hooks.on('preCreateItem', (item, data, _options, _userId) => {
    const isDefaultImg = !data.img || data.img === 'icons/svg/item-bag.svg' || data.img === 'icons/svg/mystery-man.svg';
    if (isDefaultImg) {
        const icon = getItemIcon(data.name || '', item.type || data.type || '', getItemIconHintFromCreateData(data));
        if (icon) {
            item.updateSource({ img: icon });
        }
    }
});
Hooks.on('preCreateToken', (tokenDoc, data) => {
    try {
        const actorType = String(tokenDoc?.actor?.type ?? '');
        const sightUpdate = planTokenCreateSightUpdate(actorType, tokenDoc?.toObject?.() ?? data);
        if (sightUpdate)
            tokenDoc.updateSource?.(sightUpdate);
    }
    catch (err) {
        console.warn('Mastery System | token vision defaults on create failed', err);
    }
});
Hooks.on('preCreateActor', async (actor, data, _options, _userId) => {
    // Set creationComplete=false for new character actors
    if (actor.type === 'character') {
        if (!data.system) {
            data.system = {};
        }
        // Initialize schticks if not present
        if (!data.system.schticks) {
            data.system.schticks = { ranks: [] };
        }
        if (!data.system.creation) {
            data.system.creation = {};
        }
        data.system.creation.complete = false;
        if (!data.system.progression)
            data.system.progression = {};
        const priorFlags = data.flags?.['mastery-system'] || {};
        const explicitLife = data.system.progression.lifetimeXp;
        const lifetimeUnknown = priorFlags.needsV099LifetimeXp === true && typeof explicitLife !== 'number';
        data.system.progression.rulesVersion = DF_CORE_RULES_VERSION;
        data.system.progression.v099Prepared = true;
        data.system.progression.v099Stones = true;
        if (!lifetimeUnknown) {
            data.system.progression.lifetimeXp = Math.max(0, Math.floor(Number(explicitLife) || 0));
        }
        data.system.progression.earnedAttributeXp = Math.max(0, Math.floor(Number(data.system.progression.earnedAttributeXp) || 0));
        data.system.progression.stoneAssignments = data.system.progression.stoneAssignments || {
            might: 0, agility: 0, vitality: 0, intellect: 0, resolve: 0, influence: 0, wits: 0,
        };
        data.flags = data.flags || {};
        data.flags['mastery-system'] = data.flags['mastery-system'] || {};
        data.flags['mastery-system'].schemaVersion = '0.9.9.0';
        data.flags['mastery-system'].v099CorePrepared = true;
        data.flags['mastery-system'].needsV099Respec = false;
        data.flags['mastery-system'].needsV099LifetimeXp = lifetimeUnknown;
        // Rendering baseline for player tokens: Vision on, 60 m, 360°, Basic Vision.
        applyPlayerVisionToCreateData('character', data);
        try {
            actor.updateSource?.({
                'prototypeToken.sight': data.prototypeToken.sight,
                'flags.mastery-system.visionInitialized': true,
            });
        }
        catch (err) {
            console.warn('Mastery System | prototype vision defaults failed', err);
        }
    }
    // Initialize health bars (6 levels for characters, 1 for NPCs)
    if (actor.type === 'npc' || actor.type === 'character') {
        if (!data.system) {
            data.system = {};
        }
        // Initialize health bars
        if (!data.system.health) {
            if (actor.type === 'character') {
                // Characters: 6 levels (Healthy → Bruised → Injured → Wounded →
                // Broken → Incapacitated). Bars 0–4 = Vitality × 4; Incapacitated = 1.
                const vitality = data.system.attributes?.vitality?.value || 2;
                const maxHP = vitality * 4;
                data.system.health = {
                    bars: [
                        { name: 'Healthy', max: maxHP, current: maxHP, penalty: 0 },
                        { name: 'Bruised', max: maxHP, current: maxHP, penalty: -1 },
                        { name: 'Injured', max: maxHP, current: maxHP, penalty: -2 },
                        { name: 'Wounded', max: maxHP, current: maxHP, penalty: -4 },
                        { name: 'Broken', max: maxHP, current: maxHP, penalty: -5 },
                        { name: 'Incapacitated', max: 1, current: 1, penalty: -6 }
                    ],
                    currentBar: 0,
                    tempHP: 0
                };
            }
            else {
                // NPCs: 1 bar
                data.system.health = {
                    bars: [
                        { name: 'Healthy', max: 30, current: 30, penalty: 0 }
                    ],
                    currentBar: 0,
                    tempHP: 0
                };
            }
        }
        else {
            // Ensure health bars exist
            if (!data.system.health.bars || data.system.health.bars.length === 0) {
                if (actor.type === 'character') {
                    const vitality = data.system.attributes?.vitality?.value || 2;
                    const maxHP = vitality * 4;
                    data.system.health.bars = [
                        { name: 'Healthy', max: maxHP, current: maxHP, penalty: 0 },
                        { name: 'Bruised', max: maxHP, current: maxHP, penalty: -1 },
                        { name: 'Injured', max: maxHP, current: maxHP, penalty: -2 },
                        { name: 'Wounded', max: maxHP, current: maxHP, penalty: -4 },
                        { name: 'Broken', max: maxHP, current: maxHP, penalty: -5 },
                        { name: 'Incapacitated', max: 1, current: 1, penalty: -6 }
                    ];
                }
                else {
                    data.system.health.bars = [
                        { name: 'Healthy', max: 30, current: 30, penalty: 0 }
                    ];
                }
            }
            else if (actor.type === 'character') {
                // Ensure the six-level track for characters. The authoritative
                // migration runs in actor.ts prepareBaseData; here we just seed a
                // sane shape so preCreate data is never malformed.
                const vitality = data.system.attributes?.vitality?.value || 2;
                const maxHP = vitality * 4;
                const allBarNames = ['Healthy', 'Bruised', 'Injured', 'Wounded', 'Broken', 'Incapacitated'];
                const penalties = [0, -1, -2, -4, -5, -6];
                // Limit to 6 bars maximum.
                if (data.system.health.bars.length > 6) {
                    data.system.health.bars = data.system.health.bars.slice(0, 6);
                }
                // Add missing bars if less than 6.
                for (let i = data.system.health.bars.length; i < 6; i++) {
                    const isIncap = i === 5;
                    data.system.health.bars.push({
                        name: allBarNames[i],
                        max: isIncap ? 1 : maxHP,
                        current: isIncap ? 1 : maxHP,
                        penalty: penalties[i]
                    });
                }
                // Update max HP for all bars if vitality changed.
                for (let i = 0; i < data.system.health.bars.length; i++) {
                    const bar = data.system.health.bars[i];
                    const isIncap = i === 5 || bar.name === 'Incapacitated';
                    const targetMax = isIncap ? 1 : maxHP;
                    const ratio = bar.max > 0 ? bar.current / bar.max : 1;
                    bar.name = allBarNames[i] ?? bar.name;
                    bar.max = targetMax;
                    bar.current = Math.min(Math.floor(targetMax * ratio), targetMax);
                    bar.penalty = penalties[i];
                }
            }
            if (data.system.health.currentBar === undefined) {
                data.system.health.currentBar = 0;
            }
            if (data.system.health.tempHP === undefined) {
                data.system.health.tempHP = 0;
            }
        }
        // Legacy stress data: migrate only when present (mechanical Stress retired).
        if (actor.type === 'character' && data.system.stress) {
            {
                // Migrate old format if needed
                if (!data.system.stress.bars || data.system.stress.bars.length === 0) {
                    const resolve = data.system.attributes?.resolve?.value || 2;
                    const intellect = data.system.attributes?.intellect?.value || 2;
                    const maxStress = 2 * (resolve + intellect);
                    const oldCurrent = data.system.stress.current || 0;
                    data.system.stress.bars = [
                        { name: 'Healthy', max: maxStress, current: maxStress, penalty: 0 },
                        { name: 'Stressed', max: maxStress, current: maxStress, penalty: 0 },
                        { name: 'Not Well', max: maxStress, current: maxStress, penalty: 0 },
                        { name: 'Breaking', max: maxStress, current: maxStress, penalty: 0 }
                    ];
                    data.system.stress.currentBar = 0;
                    // Distribute old stress
                    if (oldCurrent > 0) {
                        let remaining = oldCurrent;
                        for (let i = 0; i < data.system.stress.bars.length && remaining > 0; i++) {
                            if (remaining >= data.system.stress.bars[i].max) {
                                data.system.stress.bars[i].current = 0;
                                remaining -= data.system.stress.bars[i].max;
                                data.system.stress.currentBar = i + 1;
                            }
                            else {
                                data.system.stress.bars[i].current = data.system.stress.bars[i].max - remaining;
                                remaining = 0;
                            }
                        }
                    }
                }
                else if (data.system.stress.bars.length < 4) {
                    // Add missing bars (4 bars total)
                    const resolve = data.system.attributes?.resolve?.value || 2;
                    const intellect = data.system.attributes?.intellect?.value || 2;
                    const maxStress = 2 * (resolve + intellect);
                    const allBarNames = ['Healthy', 'Stressed', 'Not Well', 'Breaking'];
                    for (let i = data.system.stress.bars.length; i < 4; i++) {
                        data.system.stress.bars.push({
                            name: allBarNames[i],
                            max: maxStress,
                            current: maxStress,
                            penalty: 0
                        });
                    }
                }
                else if (data.system.stress.bars.length > 4) {
                    // Remove extra bars (keep only first 4)
                    data.system.stress.bars = data.system.stress.bars.slice(0, 4);
                    if (data.system.stress.currentBar >= 4) {
                        data.system.stress.currentBar = 3;
                    }
                }
                if (data.system.stress.currentBar === undefined) {
                    data.system.stress.currentBar = 0;
                }
            }
        }
        // Initialize statusEffects array
        if (!data.system.statusEffects) {
            data.system.statusEffects = [];
        }
        // Initialize stonePools for characters
        if (actor.type === 'character') {
            if (!data.system.stonePools) {
                data.system.stonePools = {};
            }
            // Initialize pools for all attributes (will be calculated properly in prepareBaseData)
            const attributeKeys = ['might', 'agility', 'vitality', 'intellect', 'resolve', 'influence'];
            for (const attrKey of attributeKeys) {
                if (!data.system.stonePools[attrKey]) {
                    const attrValue = data.system.attributes?.[attrKey]?.value || 0;
                    const maxStones = Math.floor(attrValue / 8);
                    data.system.stonePools[attrKey] = {
                        current: maxStones,
                        max: maxStones,
                        sustained: 0
                    };
                }
            }
        }
    }
});
// Characters without an equipped weapon are implicitly unarmed (virtual profile in
// `unarmed-fallback.ts`) — no embedded "Unarmed" item is created.
/**
 * Migration hook - set creationComplete=true for existing characters without the flag
 * Also migrate old stone system to new per-attribute stone pools
 */
Hooks.once('ready', async function () {
    installTooltipPassthrough();
    installFadedUiUnlock();
    installStuckOverlayCleanup();
    // Re-apply if Foundry recreates `game.tooltip` after canvas boot.
    Hooks.on('canvasReady', () => {
        installTooltipPassthrough();
        installFadedUiUnlock();
    });
    // Get all character actors
    const characters = game.actors?.filter((a) => a.type === 'character') || [];
    let migratedCreation = 0;
    let migratedStones = 0;
    for (const actor of characters) {
        const system = actor.system;
        // Migration 1: creation.complete flag
        if (system?.creation?.complete === undefined || system?.creation?.complete === null) {
            await actor.update({ 'system.creation.complete': true });
            migratedCreation++;
        }
        // Migration 2: Old stone system -> new stonePools
        // Check if old system exists (system.stones.current/maximum) but new system doesn't (system.stonePools)
        const hasOldStones = system?.stones && (system.stones.current !== undefined ||
            system.stones.maximum !== undefined ||
            system.stones.total !== undefined);
        const hasNewStonePools = system?.stonePools &&
            Object.keys(system.stonePools).length > 0 &&
            system.stonePools.might !== undefined;
        if (hasOldStones && !hasNewStonePools) {
            // Get old stone values
            const oldCurrent = system.stones?.current ?? 0;
            const oldMaximum = system.stones?.maximum ?? system.stones?.total ?? 0;
            // Initialize new stonePools structure
            const attributeKeys = ['might', 'agility', 'vitality', 'intellect', 'resolve', 'influence'];
            const updates = {};
            // Calculate max for each pool based on attributes
            for (const attrKey of attributeKeys) {
                const attrValue = system.attributes?.[attrKey]?.value || 0;
                const maxStones = Math.floor(attrValue / 8);
                // Initialize pool
                if (!system.stonePools) {
                    updates['system.stonePools'] = {};
                }
                updates[`system.stonePools.${attrKey}`] = {
                    current: 0,
                    max: maxStones,
                    sustained: 0
                };
            }
            // Distribute old current stones evenly across all pools
            // Strategy: Distribute proportionally based on max capacity, but at least 1 per pool if possible
            const totalMax = attributeKeys.reduce((sum, key) => {
                const attrValue = system.attributes?.[key]?.value || 0;
                return sum + Math.floor(attrValue / 8);
            }, 0);
            if (totalMax > 0 && oldCurrent > 0) {
                let remaining = oldCurrent;
                for (const attrKey of attributeKeys) {
                    const attrValue = system.attributes?.[attrKey]?.value || 0;
                    const maxStones = Math.floor(attrValue / 8);
                    // Proportional distribution
                    const proportion = totalMax > 0 ? maxStones / totalMax : 0;
                    const allocated = Math.floor(oldCurrent * proportion);
                    // Ensure we don't exceed max for this pool
                    const finalCurrent = Math.min(maxStones, allocated);
                    updates[`system.stonePools.${attrKey}.current`] = finalCurrent;
                    remaining -= finalCurrent;
                }
                // Distribute any remainder to pools that have capacity
                if (remaining > 0) {
                    for (const attrKey of attributeKeys) {
                        if (remaining <= 0)
                            break;
                        const pool = updates[`system.stonePools.${attrKey}`];
                        if (pool.current < pool.max) {
                            const add = Math.min(remaining, pool.max - pool.current);
                            pool.current += add;
                            remaining -= add;
                        }
                    }
                }
            }
            // Apply updates
            await actor.update(updates);
            migratedStones++;
        }
    }
    // Migration: Update item icons from Foundry default SVGs to custom PNGs
    const FOUNDRY_DEFAULT_ICONS = new Set([
        'icons/svg/item-bag.svg',
        'icons/svg/sword.svg',
        'icons/svg/bow.svg',
        'icons/svg/armor.svg',
        'icons/svg/shield.svg',
        'icons/svg/mystery-man.svg',
        'icons/svg/aura.svg',
        'icons/svg/chest.svg',
        'icons/svg/lightning.svg',
        'icons/svg/acid.svg',
        'icons/svg/sound.svg',
        'icons/svg/upgrade.svg',
    ]);
    let migratedIcons = 0;
    const allWorldItems = Array.from(game.items || []);
    /** Old filenames used spaces / mixed case; renamed to LightArmor.png, HeavyArmor.png, etc. */
    const fixLegacyArmorIcon = async (item) => {
        if (item.type !== 'armor')
            return false;
        const cur = String(item.img || '').replace(/\\/g, '/');
        if (!cur.includes('/assets/icons/items/armor/'))
            return false;
        let normalized = cur;
        try {
            normalized = decodeURIComponent(cur.replace(/\+/g, ' '));
        }
        catch {
            normalized = cur;
        }
        if (!/\/(Light Armor|Armor Medium|Heavy armor|Heavy Armor)\.png(\?|$)/i.test(normalized))
            return false;
        const icon = getItemIcon(item.name, 'armor', item.system);
        if (!icon || cur === icon)
            return false;
        await item.update({ img: icon });
        return true;
    };
    const fixLegacyShieldIcon = async (item) => {
        if (item.type !== 'shield')
            return false;
        const cur = String(item.img || '').replace(/\\/g, '/');
        if (!cur.includes('/assets/icons/items/shields/'))
            return false;
        let normalized = cur;
        try {
            normalized = decodeURIComponent(cur.replace(/\+/g, ' '));
        }
        catch {
            normalized = cur;
        }
        if (!/\/(Medium Shield|tower shield|Tower Shield)\.png(\?|$)/i.test(normalized))
            return false;
        const icon = getItemIcon(item.name, 'shield', item.system);
        if (!icon || cur === icon)
            return false;
        await item.update({ img: icon });
        return true;
    };
    const NAMED_WEAPON_ICON_REFRESH = new Set(['rapier', 'short sword', 'spear']);
    const fixRapierShortSwordSpearIcon = async (item) => {
        if (item.type !== 'weapon')
            return false;
        const nk = normalizeWeaponNameKey(item.name || '');
        if (!NAMED_WEAPON_ICON_REFRESH.has(nk))
            return false;
        const icon = getItemIcon(item.name, 'weapon');
        if (!icon)
            return false;
        const cur = String(item.img || '').replace(/\\/g, '/');
        const exp = icon.replace(/\\/g, '/');
        if (cur === exp)
            return false;
        await item.update({ img: icon });
        return true;
    };
    const fixEchoArtifactIcon = async (item) => {
        if (item.type !== 'artifact')
            return false;
        const echoKey = String(item.getFlag?.('mastery-system', 'echoArtifactKey') || '').trim();
        if (!echoKey)
            return false;
        const icon = getEchoArtifactIcon(echoKey);
        if (!icon)
            return false;
        const cur = String(item.img || '').replace(/\\/g, '/');
        const exp = icon.replace(/\\/g, '/');
        if (cur === exp)
            return false;
        await item.update({ img: icon });
        return true;
    };
    for (const item of allWorldItems) {
        if (FOUNDRY_DEFAULT_ICONS.has(item.img)) {
            const icon = getItemIcon(item.name, item.type, getItemIconHintFromItem(item));
            if (icon && icon !== item.img) {
                await item.update({ img: icon });
                migratedIcons++;
            }
        }
        if (await fixLegacyArmorIcon(item))
            migratedIcons++;
        if (await fixLegacyShieldIcon(item))
            migratedIcons++;
        if (await fixRapierShortSwordSpearIcon(item))
            migratedIcons++;
        if (await fixEchoArtifactIcon(item))
            migratedIcons++;
    }
    for (const actor of game.actors || []) {
        for (const item of actor.items || []) {
            if (FOUNDRY_DEFAULT_ICONS.has(item.img)) {
                const icon = getItemIcon(item.name, item.type, getItemIconHintFromItem(item));
                if (icon && icon !== item.img) {
                    await item.update({ img: icon });
                    migratedIcons++;
                }
            }
            if (await fixLegacyArmorIcon(item))
                migratedIcons++;
            if (await fixLegacyShieldIcon(item))
                migratedIcons++;
            if (await fixRapierShortSwordSpearIcon(item))
                migratedIcons++;
            if (await fixEchoArtifactIcon(item))
                migratedIcons++;
        }
    }
    if (migratedIcons > 0) {
        ui.notifications?.info(`Updated ${migratedIcons} item icons.`);
    }
});
Hooks.once('setup', async function () {
    try {
        const { registerTrapRuntime } = await import('./combat/trap-runtime.js');
        registerTrapRuntime();
    }
    catch (err) {
        console.error('Mastery System | Trap runtime registration failed', err);
    }
});
Hooks.once('ready', async function () {
    try {
        const { registerTrapRuntime, refreshTrapLayer } = await import('./combat/trap-runtime.js');
        registerTrapRuntime();
        refreshTrapLayer();
    }
    catch (err) {
        console.error('Mastery System | Trap runtime ready failed', err);
    }
    try {
        const { notifyPendingPowerDeliveries } = await import('./sheets/power-delivery-dialog.js');
        notifyPendingPowerDeliveries();
    }
    catch (err) {
        console.warn('Mastery System | pending Delivery notice failed', err);
    }
});
Hooks.once('ready', async function () {
    try {
        const { syncConsumableSlotsToMasteryRank } = await import('./utils/consumable-slots.js');
        const characters = game.actors?.filter((a) => a.type === 'character') || [];
        for (const actor of characters) {
            await syncConsumableSlotsToMasteryRank(actor);
        }
    }
    catch (err) {
        console.warn('Mastery System | consumable slot rank sync on ready failed', err);
    }
});
Hooks.once('ready', async function () {
    try {
        const { ensureWeaponSets } = await import('./utils/weapon-sets.js');
        const characters = game.actors?.filter((a) => a.type === 'character') || [];
        for (const actor of characters) {
            await ensureWeaponSets(actor);
        }
    }
    catch (err) {
        console.warn('Mastery System | weapon set init on ready failed', err);
    }
});
// Unlinked token actors keep their own item copies + weaponSets. Reconcile on
// place so a new token does not open combat as Unarmed while Set I still
// points at a two-handed Artifact in inventory.
Hooks.on('createToken', async (tokenDoc) => {
    try {
        if (tokenDoc?.actorLink)
            return; // linked tokens share the world actor
        const actor = tokenDoc?.actor;
        if (!actor?.isToken || actor.type !== 'character')
            return;
        const { ensureWeaponSets } = await import('./utils/weapon-sets.js');
        await ensureWeaponSets(actor);
    }
    catch (err) {
        console.warn('Mastery System | weapon set reconcile on createToken failed', err);
    }
});
Hooks.once('ready', async function () {
    try {
        const { maybeAutoRollUnluckOnReady } = await import('./ui/unluck-gm-dialog.js');
        await maybeAutoRollUnluckOnReady();
    }
    catch (err) {
        console.warn('Mastery System | Unluck auto-roll on ready failed', err);
    }
});
/**
 * Ready hook - called when Foundry is fully loaded and ready
 */
Hooks.once('ready', async function () {
    registerEncounterSocket();
    // Before the GM-only migrations below: a slow or failing step must not leave
    // players' Profession Check proposals without a GM listener.
    try {
        const { registerSkillCheckRequestHandlers } = await import('./chat/skill-check-request.js');
        registerSkillCheckRequestHandlers();
    }
    catch (err) {
        console.error('Mastery System | Profession Check handlers failed to register', err);
    }
    // Log system version prominently
    const system = game.system;
    try {
        applyMasteryStatusEffects();
    }
    catch (err) {
        console.warn('Mastery System | Status effects apply on ready failed', err);
    }
    // Token-corner status icons keep the img from when the effect was applied.
    // Refresh them so effect-token art replaces old SVGs, including the scene
    // that is already open when this ready hook runs.
    const refreshPlacedTokenStatusIcons = () => {
        void import('./system/assign-status.js').then(({ syncTokenStatusIcons }) => {
            const tokens = canvas?.tokens?.placeables ?? [];
            for (const token of tokens) {
                if (token?.actor)
                    void syncTokenStatusIcons(token.actor);
            }
        });
    };
    Hooks.on('canvasReady', refreshPlacedTokenStatusIcons);
    refreshPlacedTokenStatusIcons();
    // Seed General Items Storage once per world load (GM only)
    if (game.user?.isGM) {
        // Drop legacy sheet selections so defaults apply after sheet registration changes.
        try {
            const legacyActorSheets = new Set(['ActorSheet', 'foundry.appv1.sheets.ActorSheet']);
            const characters = game.actors?.filter((a) => a.type === 'character') || [];
            for (const actor of characters) {
                const sheetClass = String(actor.getFlag?.('core', 'sheetClass') || '');
                if (sheetClass && legacyActorSheets.has(sheetClass)) {
                    await actor.unsetFlag('core', 'sheetClass');
                }
            }
            const legacyArtifactItemSheets = new Set([
                'ItemSheet',
                'foundry.appv1.sheets.ItemSheet',
                'MasteryItemSheet',
            ]);
            const resetArtifactSheet = async (item) => {
                const sheetClass = String(item.getFlag?.('core', 'sheetClass') || '');
                if (sheetClass && legacyArtifactItemSheets.has(sheetClass)) {
                    await item.unsetFlag('core', 'sheetClass');
                }
            };
            for (const item of game.items?.filter((i) => i.type === 'artifact') || []) {
                await resetArtifactSheet(item);
            }
            for (const actor of game.actors || []) {
                for (const item of actor.items?.filter((i) => i.type === 'artifact') || []) {
                    await resetArtifactSheet(item);
                }
            }
        }
        catch (err) {
            console.warn('Mastery System | Could not migrate legacy sheet selection', err);
        }
        try {
            const createdItems = await seedGeneralItemsStorage();
        }
        catch (error) {
            console.warn('Mastery System | Failed to seed General Items Storage on ready', error);
        }
        // Seed the Echo Artifact library (folder + 10-level Builder-Tree per Echo
        // Artifact). Idempotent — existing trees and their actorLevels are kept.
        try {
            const createdArtifacts = await seedArtifactLibrary();
        }
        catch (error) {
            console.warn('Mastery System | Failed to seed Echo Artifact library on ready', error);
        }
    }
    exposeMasterySystemApi();
    // One-shot Trees → Templates power cutover (GM-only, guarded by world setting).
    try {
        await runTemplatesCutover();
    }
    catch (error) {
        console.warn('Mastery System | Templates cutover failed', error);
    }
    // One-shot new-spec XP Upgrade-Step cutover (GM-only, guarded by world setting).
    try {
        await runXpCurrentStepCutover();
    }
    catch (error) {
        console.warn('Mastery System | XP Upgrade-Step cutover failed', error);
    }
    // One-shot Artifact spec backfill (GM-only, guarded by world setting).
    try {
        await runArtifactSpecBackfill();
    }
    catch (error) {
        console.warn('Mastery System | Artifact spec backfill failed', error);
    }
    try {
        await runArtifactEchoLinkMigration();
    }
    catch (error) {
        console.warn('Mastery System | Echo artifact link reset migration failed', error);
    }
    try {
        await runArtifactEchoActivationMigration();
    }
    catch (error) {
        console.warn('Mastery System | Echo artifact activation migration failed', error);
    }
    try {
        await runArtifactDefaultActiveMigration();
    }
    catch (error) {
        console.warn('Mastery System | Artifact default-active migration failed', error);
    }
    // One-shot Echo Artifact → Builder-Tree migration (GM-only, guarded). Runs
    // after the library is seeded above so legacy single-item grants can be
    // re-linked to the new 10-level trees.
    try {
        await runEchoArtifactTreeMigration();
    }
    catch (error) {
        console.warn('Mastery System | Echo Artifact tree migration failed', error);
    }
    try {
        await runEchoArtifactDedupeMigration();
    }
    catch (error) {
        console.warn('Mastery System | Echo artifact dedupe migration failed', error);
    }
    try {
        await runAbCriticalMilestonesMigration();
    }
    catch (error) {
        console.warn('Mastery System | Active Buff Critical milestones migration failed', error);
    }
    // One-shot resync of Active / Active-Buff power items to the audited
    // Actives.md / Active Buffs.md templates (damage anchors, special curves,
    // healing, ranges, radii). Fixes characters whose powers were baked before
    // the audit shipped.
    // Actives v0.9.9.6: dry-run report first (reads only); the resync keeps the
    // stored values of changed templates until the GM applies the migration.
    try {
        const { runActivesV0996DryRunOnReady } = await import('./migrations/actives-v0996-migration.js');
        await runActivesV0996DryRunOnReady();
    }
    catch (error) {
        console.warn('Mastery System | Actives v0.9.9.6 dry-run failed', error);
    }
    // Legacy cleanup 2026: dry-run report (reads only); Apply needs v0.9.9.6 first.
    try {
        const { runLegacyCleanupDryRunOnReady } = await import('./migrations/legacy-cleanup-2026-migration.js');
        await runLegacyCleanupDryRunOnReady();
    }
    catch (error) {
        console.warn('Mastery System | legacy cleanup dry-run failed', error);
    }
    // Rules v0.9.9.6 world migration: once, before the resync, with a GM chat report.
    try {
        const { runV0996WorldMigrationOnReady } = await import('./migrations/v0996-world-migration.js');
        await runV0996WorldMigrationOnReady();
    }
    catch (error) {
        console.warn('Mastery System | v0.9.9.6 world migration failed', error);
    }
    try {
        await runPowerTemplateResyncMigration();
    }
    catch (error) {
        console.warn('Mastery System | Power template resync migration failed', error);
    }
    // Gate-free resync of embedded Echo-Artifact Stone Power Support data to
    // the v0.9.9 four-Rank model (Kept from Sight / Elorian Focus stages and
    // support text). Idempotent: only writes items whose data differs.
    try {
        await runEchoStoneSupportResyncMigration();
    }
    catch (error) {
        console.warn('Mastery System | Echo stone-support resync failed', error);
    }
    try {
        const { registerRitualRequestHooks, reviewPendingRitualRequests } = await import('./stones/ritual-request.js');
        registerRitualRequestHooks();
        void reviewPendingRitualRequests();
    }
    catch (error) {
        console.warn('Mastery System | Ritual request hooks failed', error);
    }
    try {
        const { runBurnedStonesMigration } = await import('./migrations/burned-stones-migration.js');
        await runBurnedStonesMigration();
    }
    catch (error) {
        console.warn('Mastery System | Burned → Sealed migration failed', error);
    }
    // One-shot Paperdoll Slot canonicalization (GM-only, guarded by world setting).
    // Maps legacy slot keys (helmet/chest/boot/necklace/ring1/ring2/cloak/glove/belt/leggings)
    // onto the canonical 7-slot vocabulary (mainhand/offhand/body/head/feet/amulet/ring).
    try {
        await runPaperdollSlotCanonical();
    }
    catch (error) {
        console.warn('Mastery System | Paperdoll slot canonicalization failed', error);
    }
    // Re-initialize Artifact Awakening as fallback (in case init hook failed)
    // Check if hook is registered
    const hooks = Hooks._hooks?.renderItemDirectory || [];
    const hasArtifactHook = hooks.some((hook) => hook.fn?.toString().includes('Mastery System | renderItemDirectory Hook TRIGGERED'));
    if (!hasArtifactHook) {
        console.warn('Mastery System | Artifact Awakening hook not found, re-initializing...');
        try {
            initializeArtifactAwakening();
            // Trigger the hook manually if Item Directory is already open
            setTimeout(() => {
                const itemDir = ui.items;
                if (itemDir && itemDir.rendered) {
                    const html = $(itemDir.element || itemDir._element || '.sidebar-tab[data-tab="items"]');
                    if (html.length > 0) {
                        Hooks.callAll('renderItemDirectory', itemDir, html, {});
                    }
                }
            }, 500);
        }
        catch (error) {
            console.error('❌ Mastery System | Error re-initializing Artifact Awakening:', error);
        }
    }
    else {
        // Even if hook is registered, trigger it if Item Directory is already open
        setTimeout(() => {
            const itemDir = ui.items;
            if (itemDir && itemDir.rendered) {
                const html = $(itemDir.element || itemDir._element || '.sidebar-tab[data-tab="items"]');
                if (html.length > 0) {
                    Hooks.callAll('renderItemDirectory', itemDir, html, {});
                }
            }
        }, 500);
    }
    // Register attack roll click handler
    registerAttackRollClickHandler();
    registerDamageCardChatHooks();
    registerRaisePlanChatHooks();
    const { registerHealChatHandlers } = await import('./combat/heal-resolution.js');
    registerHealChatHandlers();
    const { registerResolveHealingChatHandlers } = await import('./stones/stone-resolution-ui.js');
    registerResolveHealingChatHandlers();
    const { registerCleanseChatHandlers } = await import('./combat/cleanse-resolution.js');
    registerCleanseChatHandlers();
    const { registerPerceptionCombatHooks } = await import('./combat/perception-combat-hooks.js');
    registerPerceptionCombatHooks();
    const { registerInvisibilityTokenEffectToggle } = await import('./combat/invisibility-presentation.js');
    registerInvisibilityTokenEffectToggle();
    const { registerIdentityPreflightHooks } = await import('./utils/identity-preflight-hooks.js');
    registerIdentityPreflightHooks();
    const { registerAidReactionClickHandler } = await import('./chat/aid-reaction-handler.js');
    registerAidReactionClickHandler();
    const { registerWeaponSwapChatHandler } = await import('./chat/weapon-swap-card.js');
    registerWeaponSwapChatHandler();
    const { registerContestCardClickHandler } = await import('./contests/contest-card.js');
    registerContestCardClickHandler();
    const { registerWordOfRecallChatHandler } = await import('./stones/word-of-recall-mark.js');
    registerWordOfRecallChatHandler();
    const { registerFaithFractureRerollHandlers } = await import('./chat/faith-fracture-reroll.js');
    registerFaithFractureRerollHandlers();
    const { registerShowChatMessageLast } = await import('./chat/show-message-last.js');
    registerShowChatMessageLast();
    const { registerSkillRaiseAllocationHandlers } = await import('./chat/skill-raise-allocation.js');
    registerSkillRaiseAllocationHandlers();
    const { registerReactionWindowChatHandlers } = await import('./combat/reaction-window-chat.js');
    registerReactionWindowChatHandlers();
    const { registerReactionFollowupChatHandlers } = await import('./combat/reaction-followups.js');
    registerReactionFollowupChatHandlers();
    // Mechanical Stress breakdown retired — chat handlers not registered.
    const { registerWorldArtifactFlagSyncSocket } = await import('./utils/world-artifact-flag-sync.js');
    registerWorldArtifactFlagSyncSocket();
    const migrationActors = game.actors?.filter((a) => a.type === 'character' || a.type === 'npc') || [];
    // Migration: remove legacy auto-seeded "Unarmed" weapon items (virtual unarmed replaces them).
    if (game.user?.isGM) {
        const { isLegacyUnarmedItem } = await import('./utils/unarmed-fallback.js');
        let removed = 0;
        for (const actor of migrationActors) {
            try {
                const legacyIds = Array.from(actor.items || [])
                    .filter((item) => isLegacyUnarmedItem(item))
                    .map((item) => item.id)
                    .filter(Boolean);
                if (legacyIds.length > 0) {
                    await actor.deleteEmbeddedDocuments('Item', legacyIds, { masterySystemForceDelete: true });
                    removed += legacyIds.length;
                }
            }
            catch (error) {
                console.warn(`Mastery System | Could not strip legacy Unarmed from ${actor.name}:`, error);
            }
        }
    }
    // Migration: legacy Elven/Elorian Stride and Elves/Elorians → Lyrian Stride / Lyrians.
    try {
        await runLyrianEchoMigration(migrationActors);
    }
    catch (error) {
        console.warn('Mastery System | Lyrian Echo migration failed', error);
        try {
            await runElorianStrideMigration(migrationActors);
        }
        catch (fallbackError) {
            console.warn('Mastery System | Legacy stride migration failed', fallbackError);
        }
    }
    // Migration: legacy single-key Titan Scars → Attribute-affinity echo artifact trees.
    try {
        await runTitanScarsAffinityMigration(migrationActors);
    }
    catch (error) {
        console.warn('Mastery System | Titan Scars affinity migration failed', error);
    }
    // Migration: reconcile legacy Special-Effect ids/names (Bleeding->Lacerate,
    // Ignite->Ruin, Freeze->Slow, Poisoned->Blight, Shock->Disoriented,
    // Disrupt->Challenge, Blinded->Disoriented; Dread/Frightened deleted).
    try {
        await runSpecialEffectRenameMigration(migrationActors);
    }
    catch (error) {
        console.warn('Mastery System | Special-Effect rename migration failed', error);
    }
    // Migration: R-05 — ordinary HP heal powers → Scarred-Bar Restoration / Passive Regeneration;
    // retired healing buffs/passives are flagged so they cannot activate. Idempotent.
    try {
        const { runR05HealingMigration } = await import('./migrations/r05-healing-migration.js');
        await runR05HealingMigration(migrationActors);
    }
    catch (error) {
        console.warn('Mastery System | R-05 healing migration failed', error);
    }
    // Migration: Rules v2 — strip Saving Throws, saveSpell→spellAttack, retire
    // Active Buff Special Application auras, clear removed Special statuses.
    try {
        await runRulesV2AlignmentMigration(migrationActors);
    }
    catch (error) {
        console.warn('Mastery System | Rules v2 alignment migration failed', error);
    }
    // Migration: v0.9.9 compressed Attributes — preserve Attribute XP, flag respec.
    try {
        await runV099CoreMigration(migrationActors);
    }
    catch (error) {
        console.warn('Mastery System | v0.9.9 core migration failed', error);
    }
    // Migration: DF 2026-10-23 rules schema — archive legacy Skills/Expressions/Cards,
    // enable universal Rituals; does not invent Specialization Ranks.
    try {
        const { runDf2026RulesMigration } = await import('./migrations/df-2026-rules-migration.js');
        const summaries = await runDf2026RulesMigration(migrationActors);
        const changed = summaries.filter((s) => s.changed).length;
        if (changed > 0) {
            console.log(`Mastery System | DF 2026 rules migration: ${changed} character(s) updated.`);
        }
        // GM follow-up: review Spec suggestions / unmapped Expressions / Imprint trims.
        if (game.user?.isGM && summaries.some((s) => s.changed && s.warnings.length > 0)) {
            try {
                const { showDf2026MigrationReview } = await import('./migrations/df-2026-migration-review-dialog.js');
                await showDf2026MigrationReview({ summaries });
            }
            catch (reviewError) {
                console.warn('Mastery System | DF 2026 migration review failed to open', reviewError);
            }
        }
    }
    catch (error) {
        console.warn('Mastery System | DF 2026 rules migration failed', error);
    }
    // Player prototype tokens: initialize missing Foundry vision (60 m / 360° / Basic);
    // deliberately customized sight stays. NPC tokens are never touched.
    try {
        const normalized = await runPlayerVisionDefaultsMigration(migrationActors);
        if (normalized > 0) {
            console.log(`Mastery System | Player token vision initialized on ${normalized} character(s).`);
        }
    }
    catch (error) {
        console.warn('Mastery System | player vision defaults migration failed', error);
    }
    // Migration: base Speed 6 → 8 (Rules v0.9.8).
    try {
        await runSpeed8mMigration(migrationActors);
    }
    catch (error) {
        console.warn('Mastery System | speed-8m migration failed', error);
    }
    // Migration: familiars → Summons V2 summonBonds.
    try {
        await runSummonV2Migration(migrationActors);
    }
    catch (error) {
        console.warn('Mastery System | summon-v2 migration failed', error);
    }
    // Migration: retire Summon Skill Dice → unspent Token credit (idempotent).
    try {
        const skillDiceRefund = await runSummonSkillDiceRefundMigration(migrationActors);
        if (skillDiceRefund.credited > 0 || skillDiceRefund.review.length) {
            console.info(`Mastery System | Summon Skill Dice refund: credited ${skillDiceRefund.credited} Token(s) across ${skillDiceRefund.scanned} actor(s)`, skillDiceRefund.review);
        }
    }
    catch (error) {
        console.warn('Mastery System | Summon Skill Dice refund migration failed', error);
    }
    // Migration: Backfill inventory sizes for existing items (GM only)
    if (game.user?.isGM) {
        try {
            const { getDefaultInventorySizeForItemData } = await import('./utils/seed-general-items.js');
            let updated = 0;
            const worldItems = Array.from(game.items || []);
            for (const item of worldItems) {
                const currentSize = item.system?.inventorySize;
                if (currentSize)
                    continue;
                const size = getDefaultInventorySizeForItemData(item);
                if (!size)
                    continue;
                await item.update({ 'system.inventorySize': size });
                updated++;
            }
            for (const actor of migrationActors) {
                const actorItems = Array.from(actor.items || []);
                for (const item of actorItems) {
                    const currentSize = item.system?.inventorySize;
                    if (currentSize)
                        continue;
                    const size = getDefaultInventorySizeForItemData(item);
                    if (!size)
                        continue;
                    await item.update({ 'system.inventorySize': size });
                    updated++;
                }
            }
            const WEAPON_SIZE_BY_NAME = {
                rapier: '1x3',
                spear: '1x4'
            };
            let sizeFixes = 0;
            const applyWeaponSizeFix = async (item) => {
                if (item.type !== 'weapon')
                    return;
                const nk = normalizeWeaponNameKey(item.name || '');
                const want = WEAPON_SIZE_BY_NAME[nk];
                if (!want || item.system?.inventorySize === want)
                    return;
                await item.update({ 'system.inventorySize': want });
                sizeFixes++;
            };
            for (const item of worldItems) {
                await applyWeaponSizeFix(item);
            }
            for (const actor of migrationActors) {
                for (const item of Array.from(actor.items || [])) {
                    await applyWeaponSizeFix(item);
                }
            }
            const { getWeapon } = await import('./utils/weapons.js');
            const { splitWeaponSpecialList } = await import('./utils/weapon-specials.js');
            let gearToWeaponMigrations = 0;
            const migrateCatalogWeaponFromGear = async (item) => {
                if (item.type !== 'gear')
                    return;
                const def = getWeapon(item.name || '');
                if (!def)
                    return;
                const ranged = (def.innateAbilities || []).some((a) => a.toLowerCase().includes('ranged'));
                const specials = def.special && def.special !== '—' ? splitWeaponSpecialList([def.special]) : [];
                const merged = foundry.utils.mergeObject(foundry.utils.deepClone(item.system || {}), {
                    weaponType: ranged ? 'ranged' : 'melee',
                    damage: def.weaponDamage,
                    range: ranged ? '10m' : '0m',
                    hands: def.hands,
                    innateAbilities: def.innateAbilities || [],
                    specials,
                    equipSlots: def.requiresAmmunition
                        ? ['mainhand', 'offhand']
                        : def.hands === 2
                            ? ['mainhand']
                            : ['mainhand', 'offhand'],
                    ...(def.requiresAmmunition
                        ? { requiresAmmunition: true, ammunitionType: def.ammunitionType }
                        : {}),
                });
                if (!merged.inventorySize) {
                    merged.inventorySize =
                        getDefaultInventorySizeForItemData({ type: 'weapon', name: def.name, system: merged }) || '1x3';
                }
                try {
                    await item.update({ type: 'weapon', system: merged });
                    gearToWeaponMigrations++;
                }
                catch (err) {
                    console.warn('Mastery System | Gear→weapon migration failed for', item.name, err);
                }
            };
            for (const item of worldItems) {
                await migrateCatalogWeaponFromGear(item);
            }
            for (const actor of migrationActors) {
                for (const item of Array.from(actor.items || [])) {
                    await migrateCatalogWeaponFromGear(item);
                }
            }
            if (gearToWeaponMigrations > 0) {
                ui.notifications?.info(`Mastery System: ${gearToWeaponMigrations} item(s) set to type Weapon (Players Guide names).`);
            }
        }
        catch (error) {
            console.warn('Mastery System | Inventory size migration failed:', error);
        }
    }
    // Migration: default system.equipSlots for legacy weapon / armor / shield / artifact (empty/missing only)
    if (game.user?.isGM) {
        try {
            const { inferDefaultEquipSlotsForType, inferArtifactEquipSlots } = await import('./utils/equip-slots.js');
            let equipMigrated = 0;
            const inferSlots = (item) => {
                if (item.type === 'artifact')
                    return inferArtifactEquipSlots(item.system);
                return inferDefaultEquipSlotsForType(item);
            };
            const needsBackfill = (item) => {
                if (!['weapon', 'armor', 'shield', 'artifact'].includes(item.type))
                    return false;
                const raw = item.system?.equipSlots;
                if (Array.isArray(raw) && raw.length > 0)
                    return false;
                return !!inferSlots(item);
            };
            const worldItems = Array.from(game.items || []);
            for (const item of worldItems) {
                if (!needsBackfill(item))
                    continue;
                const def = inferSlots(item);
                if (!def)
                    continue;
                await item.update({ 'system.equipSlots': def });
                equipMigrated++;
            }
            for (const actor of migrationActors) {
                const actorItems = Array.from(actor.items || []);
                for (const item of actorItems) {
                    if (!needsBackfill(item))
                        continue;
                    const def = inferSlots(item);
                    if (!def)
                        continue;
                    await item.update({ 'system.equipSlots': def });
                    equipMigrated++;
                }
            }
        }
        catch (error) {
            console.warn('Mastery System | equipSlots migration failed:', error);
        }
    }
    // Optional: Try to backfill armor/shield items from system.combat.armorName/shieldName
    // This is optional and only runs if utils/equipment.ts exists
    try {
        const equipmentModule = await import('./utils/equipment.js');
        if (equipmentModule.getAllArmor && equipmentModule.getAllShields) {
            let backfilled = 0;
            for (const actor of migrationActors) {
                try {
                    const system = actor.system;
                    const combat = system?.combat || {};
                    const items = actor.items || [];
                    // Check for armor
                    if (combat.armorName && !items.some((item) => item.type === 'armor')) {
                        const allArmor = equipmentModule.getAllArmor();
                        const matchingArmor = allArmor.find((a) => a.name === combat.armorName);
                        if (matchingArmor) {
                            const armorItem = {
                                name: matchingArmor.name,
                                type: 'armor',
                                system: {
                                    type: matchingArmor.type || 'light',
                                    armorValue: matchingArmor.armorValue || 0,
                                    evadeModifier: matchingArmor.evadeModifier || 0,
                                    skillPenalty: matchingArmor.skillPenalty || '',
                                    equipped: true,
                                    description: matchingArmor.description || ''
                                }
                            };
                            await actor.createEmbeddedDocuments('Item', [armorItem]);
                            backfilled++;
                        }
                        else {
                            console.warn(`Mastery System | Could not find armor definition for "${combat.armorName}" (actor: ${actor.name})`);
                        }
                    }
                    // Check for shield
                    if (combat.shieldName && !items.some((item) => item.type === 'shield')) {
                        const allShields = equipmentModule.getAllShields();
                        const matchingShield = allShields.find((s) => s.name === combat.shieldName);
                        if (matchingShield) {
                            const shieldItem = {
                                name: matchingShield.name,
                                type: 'shield',
                                system: {
                                    type: matchingShield.type || 'light',
                                    shieldValue: matchingShield.shieldValue || 0,
                                    evadeBonus: matchingShield.evadeBonus || 0,
                                    skillPenalty: matchingShield.skillPenalty || '',
                                    equipped: true,
                                    description: matchingShield.description || ''
                                }
                            };
                            await actor.createEmbeddedDocuments('Item', [shieldItem]);
                            backfilled++;
                        }
                        else {
                            console.warn(`Mastery System | Could not find shield definition for "${combat.shieldName}" (actor: ${actor.name})`);
                        }
                    }
                }
                catch (error) {
                    console.warn(`Mastery System | Could not backfill equipment for ${actor.name}:`, error);
                }
            }
        }
    }
    catch (error) {
        // utils/equipment.ts doesn't exist or doesn't export the needed functions - that's okay
    }
    // Migration: Fix stone pool current values for existing actors
    const characterActors = game.actors?.filter((a) => a.type === 'character') || [];
    let stonePoolsFixed = 0;
    const { resolvedStonePoolMax } = await import('./progression/v099-rules.js');
    for (const actor of characterActors) {
        try {
            const system = actor.system;
            const stonePools = system?.stonePools || {};
            const attributes = system?.attributes || {};
            const attributeKeys = ['might', 'agility', 'vitality', 'intellect', 'resolve', 'influence'];
            const updates = {};
            let needsUpdate = false;
            for (const attrKey of attributeKeys) {
                const pool = stonePools[attrKey];
                if (!pool)
                    continue;
                const attrValue = attributes[attrKey]?.value || 0;
                const maxStones = resolvedStonePoolMax(system, attrKey, attrValue);
                const sustained = pool.sustained ?? 0;
                const sealed = Math.max(0, Number(pool.sealed) || 0);
                const effectiveMax = Math.max(0, maxStones - sustained - sealed);
                // Only fix if max > 0 (actor has stones)
                if (maxStones > 0) {
                    // Fix if current is undefined/null OR if current is 0 and actor is not in active combat
                    const isInCombat = game.combat?.active && game.combat.combatants.some((c) => c.actor?.id === actor.id);
                    const shouldFix = pool.current === undefined ||
                        pool.current === null ||
                        (pool.current === 0 && !isInCombat);
                    if (shouldFix) {
                        updates[`system.stonePools.${attrKey}.current`] = effectiveMax;
                        updates[`system.stonePools.${attrKey}.max`] = maxStones;
                        needsUpdate = true;
                    }
                }
            }
            if (needsUpdate) {
                await actor.update(updates);
                stonePoolsFixed++;
            }
        }
        catch (error) {
            console.warn(`Mastery System | Could not migrate stone pools for ${actor.name}:`, error);
        }
    }
});
/**
 * Set default scene background image when creating new scenes
 */
Hooks.on('preCreateScene', (_scene, data, _options, _userId) => {
    // Only set default if no background image is provided
    if (!data.img && (!data.background || !data.background.src)) {
        const defaultImage = game.settings.get('mastery-system', 'defaultSceneImage');
        if (defaultImage && defaultImage.trim() !== '') {
            // Set the background image - Foundry uses 'img' field for scene background
            data.img = defaultImage;
        }
    }
});
/**
 * Handle attack roll button clicks in chat
 * Use event delegation on the chat log container to catch all button clicks
 */
/**
 * Equip Exclusivity Hook
 * Ensures only one weapon/armor/shield can be equipped at a time
 */
Hooks.on('preUpdateItem', async (item, changes, _options, _userId) => {
    // Only process if this is the updating user
    if (_userId !== game.user?.id) {
        return;
    }
    // Only process if item is embedded in an actor and equipped is being set to true
    if (!item.parent || item.parent.documentName !== 'Actor') {
        return;
    }
    const itemType = item.type;
    if (!['weapon', 'armor', 'shield'].includes(itemType)) {
        return;
    }
    if (changes.system?.equipped !== true) {
        return;
    }
    const actor = item.parent;
    const items = actor.items || [];
    // Find all other items of the same type that are equipped
    const otherEquippedItems = items.filter((otherItem) => {
        return otherItem.id !== item.id &&
            otherItem.type === itemType &&
            otherItem.system?.equipped === true;
    });
    if (otherEquippedItems.length > 0) {
        // Unequip all other items of the same type
        const updates = otherEquippedItems.map((otherItem) => ({
            _id: otherItem.id,
            'system.equipped': false
        }));
        await actor.updateEmbeddedDocuments('Item', updates);
    }
});
/**
 * Echo-bound artifacts are intrinsic to the character (Elven Stride, Wyrm /
 * Serpent Scales, Dragon Claws, Dragon Head, frames, ...). They are auto-equipped
 * at creation and must never be deleted by the player. Programmatic flows that
 * legitimately remove them (full reset, echo re-selection, tree migration) pass
 * `{ masterySystemForceDelete: true }` to bypass this guard.
 */
Hooks.on('deleteItem', (item, options) => {
    try {
        const flag = item?.getFlag?.('mastery-system', 'minorMagic') ?? item?.flags?.['mastery-system']?.minorMagic;
        if (!flag || flag.released)
            return;
        void import('./utils/minor-magic-items.js').then(({ onMinorMagicItemDeleted }) => {
            void onMinorMagicItemDeleted(item, options);
        });
    }
    catch {
        /* ignore */
    }
});
Hooks.on('preDeleteItem', (item, options, _userId) => {
    if (options?.masterySystemForceDelete === true)
        return true;
    if (!item?.parent || item.parent.documentName !== 'Actor')
        return true;
    if (item.type !== 'artifact')
        return true;
    const locked = item.getFlag?.('mastery-system', 'echoLocked') === true ||
        item.getFlag?.('mastery-system', 'echoBound') === true ||
        String(item.system?.binding || '') === 'echo';
    if (!locked)
        return true;
    ui?.notifications?.warn(`${item.name} is an Echo-bound artifact and cannot be removed. Use "Reset Character" to start over.`);
    return false;
});
//# sourceMappingURL=module.js.map