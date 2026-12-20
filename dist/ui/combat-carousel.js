import { getActionEconomyActor, getAvailableAttackActions, getAvailableMovementActions, getReactionActionsSummary, getRoundState, gmRefundCombatAction, } from '../combat/action-economy.js';
import { canViewerSeeEndTurn, requestEndTurn, userMayEndCurrentTurn } from '../combat/end-turn.js';
import { arePlayerStonesReadyForRound, encounterStartBlockers, isEncounterPreparing, isStonePowersDone, pendingStonePlayerNames, warnIfPlayerStonesPending, } from '../combat/stone-round-gate.js';
import { effectiveInvisibilityBonusForActor } from '../combat/invisibility-profile.js';
import { formatTempHPSources } from '../combat/passive-triggers.js';
import { equippedLoadWeapons, isWeaponUnloaded } from '../utils/weapon-properties.js';
import { readActorStatusEffects } from '../system/active-specials.js';
import { MASTERY_STATUS_EFFECTS } from '../system/status-effects.js';
import { specialTokenIcon } from './special-token-assets.js';
import { buildCarouselHpSegments, hideCarouselHpNumbers, hideCarouselNpcHpBars, showCarouselSideHp, } from './combat-carousel-hp.js';
import { carouselSideClass, findNextCombatantId, buildCarouselDefenseStatTooltips, overlayCarouselDefenseStrip, readNpcBlockDrPctFromCombat, resolveCombatantDisplayName, resolveCurrentCombatantId, } from './combat-carousel-helpers.js';
import { applyCarouselCompactClass, applyCarouselUserSize, CAROUSEL_MIN_HEIGHT, CAROUSEL_MIN_WIDTH, CAROUSEL_Z_INDEX, clampCarouselHeight, clampCarouselWidth, clearCarouselTopOffset, isCompactCarouselViewport, syncCarouselTopOffset, writeCarouselUserSize, } from './combat-carousel-layout.js';
import { buildCarouselTooltip, readCarouselClientPrefs, resolveCarouselCompact, writeCarouselClientPrefs, } from './combat-carousel-settings.js';
import { handleChosenCombatOption } from '../token-action-selector.js';
import { applyCarouselVitalsEdit } from './carousel-vitals-edit.js';
import { isStandardAttackPreferred } from '../utils/radial-maneuver-prefs.js';
import { actorHasEquippedSpellFocus } from '../power-weaving/weave-eligibility.js';
import { resolveLiveActor } from '../system/status-target.js';
import { isCombatantSurprised, toggleSurprisedCombatant } from '../combat/surprise-order.js';
import { forceEncounterDialog, forceEncounterDialogForAll, } from '../combat/encounter-setup-status.js';
import { canPlayerDelayOwnInitiative } from '../combat/initiative-delay.js';
import { peekCombatUndo } from '../combat/combat-undo.js';
import { canCurrentUserUpdateDocument, hasActiveGm } from '../combat/combat-permissions.js';
import { peekSelfFacingDefenseMechanics } from '../utils/power-mechanics.js';
import { protectiveAuraDelta } from '../combat/protective-aura-runtime.js';
import { getPhasingCharges } from '../combat/phasing.js';
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
// Type workaround for Mixin
const BaseCarousel = HandlebarsApplicationMixin(ApplicationV2);
function combatantDisposition(combatant, token, actor) {
    const raw = token?.document?.disposition ??
        token?.disposition ??
        combatant?.token?.disposition ??
        actor?.prototypeToken?.disposition ??
        0;
    return Number(raw);
}
export class CombatCarouselApp extends BaseCarousel {
    static _instance = null;
    /** Prevents double `nextTurn` / `previousTurn` from rapid clicks on carousel controls. */
    static _turnNavigationBusy = false;
    /** GM Effect Management Mode — client-only, never selects canvas Tokens. */
    static _manageEffectsMode = false;
    static _selectedCombatantIds = new Set();
    hookEntries = [];
    static DEFAULT_OPTIONS = {
        id: 'mastery-combat-carousel',
        classes: ['mastery-system', 'combat-carousel'],
        position: { width: 'auto' }, // Use CSS for full width instead of "100%"
        window: {
            title: 'Combat Carousel',
            frame: false, // No window frame (ApplicationV2 equivalent of popOut: false)
            positioned: false, // Let CSS handle positioning
            resizable: false,
            minimizable: false
        },
        actions: {
            msEndTurn: function (event) {
                event.preventDefault();
                event.stopPropagation();
                void requestEndTurn();
            },
        },
    };
    static PARTS = {
        content: { template: 'systems/mastery-system/templates/ui/combat-carousel.hbs' }
    };
    /**
     * Open the carousel (singleton pattern)
     */
    static open() {
        // Check for existing instance
        const existingApp = foundry.applications.instances.get('mastery-combat-carousel');
        if (existingApp) {
            if (!existingApp.rendered) {
                existingApp.render({ force: true, focus: false });
            }
            return;
        }
        if (!CombatCarouselApp._instance) {
            CombatCarouselApp._instance = new CombatCarouselApp();
        }
        CombatCarouselApp._instance.render({ force: true, focus: false });
    }
    /**
     * Close the carousel
     */
    static close() {
        if (CombatCarouselApp._instance) {
            CombatCarouselApp._instance.close();
            CombatCarouselApp._instance = null;
        }
        CombatCarouselApp._manageEffectsMode = false;
        CombatCarouselApp._selectedCombatantIds.clear();
        void import('./gm-effects-bar.js').then((m) => m.GmEffectsBar.closeInstance()).catch(() => undefined);
    }
    /**
     * Get the singleton instance
     */
    static get instance() {
        return CombatCarouselApp._instance;
    }
    /**
     * Refresh the carousel (re-render with current combat state)
     */
    static refresh() {
        const instance = CombatCarouselApp.instance;
        if (instance && instance.rendered) {
            instance.render({ force: true });
        }
        void import('./gm-effects-bar.js').then((m) => m.GmEffectsBar.refresh()).catch(() => undefined);
    }
    static isManageEffectsMode() {
        return !!(game.user?.isGM && CombatCarouselApp._manageEffectsMode);
    }
    static selectedEffectCount() {
        return CombatCarouselApp._selectedCombatantIds.size;
    }
    static selectedEffectRefs() {
        const combat = game.combats?.active;
        if (!combat)
            return [];
        const refs = [];
        for (const id of CombatCarouselApp._selectedCombatantIds) {
            const c = combat.combatants?.get?.(id);
            if (!c)
                continue;
            refs.push({
                combatantId: String(c.id),
                actorId: String(c.actorId ?? c.actor?.id ?? ''),
                tokenId: String(c.tokenId ?? c.token?.id ?? ''),
                name: String(c.name ?? c.actor?.name ?? ''),
                disposition: Number((c.token?.document ?? c.token)?.disposition ?? c.actor?.token?.disposition ?? 0),
            });
        }
        return refs;
    }
    static setManageEffectsMode(on) {
        if (!game.user?.isGM)
            return;
        CombatCarouselApp._manageEffectsMode = !!on;
        if (!CombatCarouselApp._manageEffectsMode) {
            CombatCarouselApp._selectedCombatantIds.clear();
        }
        CombatCarouselApp.refresh();
    }
    static selectAllForEffects() {
        const combat = game.combats?.active;
        CombatCarouselApp._selectedCombatantIds.clear();
        const turns = Array.isArray(combat?.turns) ? combat.turns : Array.from(combat?.combatants ?? []);
        for (const c of turns) {
            if (c?.id)
                CombatCarouselApp._selectedCombatantIds.add(String(c.id));
        }
        CombatCarouselApp.refresh();
    }
    static clearEffectSelection() {
        CombatCarouselApp._selectedCombatantIds.clear();
        CombatCarouselApp.refresh();
    }
    static selectSideForEffects(side) {
        const combat = game.combats?.active;
        CombatCarouselApp._selectedCombatantIds.clear();
        const turns = Array.isArray(combat?.turns) ? combat.turns : Array.from(combat?.combatants ?? []);
        for (const c of turns) {
            if (!c?.id)
                continue;
            const d = Math.floor(Number((c.token?.document ?? c.token)?.disposition ?? c.actor?.token?.disposition ?? 0) || 0);
            const match = side === 'friendly' ? d >= 1 : side === 'hostile' ? d <= -1 : side === 'neutral' ? d === 0 : true;
            if (match)
                CombatCarouselApp._selectedCombatantIds.add(String(c.id));
        }
        CombatCarouselApp.refresh();
    }
    async _prepareContext(_options) {
        const combat = game.combats?.active;
        if (!combat) {
            return { active: false, compact: isCompactCarouselViewport() };
        }
        // Build combatants array — use Foundry's `combat.turns` order as-is so portrait order
        // matches `combat.turn` / `nextTurn`. Re-sorting here broke alignment with the tracker.
        const combatants = [];
        const rawTurnsArray = Array.isArray(combat.turns) ? combat.turns : [];
        let turns = [...rawTurnsArray];
        let turnsSource = turns.length > 0
            ? 'combat.turns (Foundry order, carousel uses as-is)'
            : 'fallback (empty combat.turns): sorted combatants by ini desc, id tiebreak';
        if (turns.length === 0 && combat.combatants) {
            turns = Array.from(combat.combatants.values()).sort((a, b) => {
                const aInit = a.initiative ?? 0;
                const bInit = b.initiative ?? 0;
                if (aInit === bInit)
                    return String(a.id ?? '').localeCompare(String(b.id ?? ''));
                return bInit - aInit;
            });
        }
        const currentCombatantId = resolveCurrentCombatantId(combat);
        const isGM = game.user?.isGM || false;
        const prefs = readCarouselClientPrefs();
        const preparing = isEncounterPreparing(combat);
        const roundForStones = Math.max(1, Number(combat.round) || 1);
        for (const combatant of turns) {
            const actor = combatant.actor;
            if (!actor)
                continue;
            // Dead NPCs leave combat; if one is still marked defeated, hide the card.
            // Player characters always stay visible even when defeated / at 0 HP.
            if (combatant.defeated && String(actor.type || '') !== 'character')
                continue;
            const tokenId = combatant.tokenId || combatant.token?.id;
            const token = tokenId ? canvas.tokens?.get(tokenId) : null;
            // Active Specials / conditions from `system.statusEffects` — ONLY entries
            // that are actually present (value > 0, or valueless conditions like
            // Prone). Buffs/passives are intentionally NOT mirrored here (they used
            // to duplicate the combat strip and confused players). Hover shows
            // "Name (X)" so the table sees each combatant's Specials at a glance.
            const statusIcons = [];
            try {
                const tokenDoc = combatant.token?.document ?? combatant.token ?? token?.document ?? token;
                const effectList = readActorStatusEffects(actor, tokenDoc);
                let sawInvisible = false;
                for (const entry of effectList) {
                    const rawId = String(entry?.id ?? '').trim().toLowerCase();
                    const rawName = String(entry?.name ?? '').replace(/\(x\)/gi, '').trim();
                    if (!rawId && !rawName)
                        continue;
                    const value = entry?.value == null ? null : Math.floor(Number(entry.value) || 0);
                    if (value !== null && value <= 0)
                        continue;
                    const reg = MASTERY_STATUS_EFFECTS.find((e) => e.id === rawId) ??
                        MASTERY_STATUS_EFFECTS.find((e) => e.name.toLowerCase() === rawName.toLowerCase());
                    const label = reg?.name ?? rawName ?? rawId;
                    const tokenIcon = specialTokenIcon(rawId) ?? (reg ? specialTokenIcon(reg.id) : null);
                    if (rawId === 'invisible')
                        sawInvisible = true;
                    statusIcons.push({
                        icon: tokenIcon ?? reg?.img ?? 'systems/mastery-system/assets/icons/status/hazard.svg',
                        name: label,
                        tooltip: rawId === 'invisible' && value !== null
                            ? `Invisible (+${value} Invisibility Bonus)`
                            : value !== null
                                ? `${label} (${value})`
                                : label,
                        kind: rawId === 'invisible' ? 'invisibility' : 'special',
                        cssClass: tokenIcon
                            ? 'status-icon status-effect-token'
                            : rawId === 'invisible'
                                ? 'status-icon is-invisible'
                                : undefined,
                    });
                }
                // Fallback if presentation status not yet synced but power is live.
                if (!sawInvisible) {
                    const bonus = effectiveInvisibilityBonusForActor(actor);
                    if (bonus > 0) {
                        statusIcons.unshift({
                            icon: 'systems/mastery-system/assets/icons/status/invisible.svg',
                            name: 'Invisible',
                            tooltip: `Invisible (+${bonus} Invisibility Bonus)`,
                            kind: 'invisibility',
                            cssClass: 'status-icon is-invisible',
                        });
                    }
                }
                for (const weapon of equippedLoadWeapons(actor)) {
                    if (!isWeaponUnloaded(weapon))
                        continue;
                    statusIcons.push({
                        icon: weapon.img || 'systems/mastery-system/assets/icons/items/weapons/Bolts.png',
                        name: 'Unloaded',
                        tooltip: `${weapon.name}: Unloaded — Reload (1 Attack Action) or Quick Load (Movement)`,
                        kind: 'unloaded',
                        cssClass: 'status-icon is-unloaded',
                    });
                }
            }
            catch (err) {
                console.warn('Mastery System | [CAROUSEL] Failed to build status icons:', err);
            }
            // Build the segmented HP bar: one segment per health-bar (wound level).
            // Dynamically includes extra bars from passives/equipment. Each segment
            // carries a `severity` index (0=healthy-green, 1=yellow, 2=orange, 3=red,
            // 4+=dark-red) derived from its position so extra bars degrade further.
            // Scarred (empty) bars get an X so players see they cannot heal there
            // until Remove Scar opens the bar again.
            let hpSegments = [];
            let hpTotalCurrent = 0;
            let hpTotalMax = 0;
            let hpScarredCount = 0;
            // Temp HP (e.g. Vitality "Temporary HP" stone power) — shown as a separate
            // badge on the banner so players can see their cushion before damage lands.
            const tempHP = Math.max(0, Math.floor(Number(actor.system?.health?.tempHP ?? 0) || 0));
            try {
                hpSegments = buildCarouselHpSegments(actor.system?.health?.bars);
                for (const seg of hpSegments) {
                    hpTotalCurrent += seg.current;
                    hpTotalMax += seg.max;
                    if (seg.scarred)
                        hpScarredCount += 1;
                }
            }
            catch (err) {
                console.warn('Mastery System | [CAROUSEL] Failed to build HP segments:', err);
            }
            // Use actor portrait, not token image
            const portraitImg = actor.img || actor.prototypeToken?.texture?.src || combatant.img;
            // At-a-glance combat totals (current effective values, including Active Buffs).
            let combatStrip = null;
            try {
                // A4: do not call full prepareDerivedData per combatant. Overlay
                // self-facing conditionExpr (adjacency / movement) via a lightweight
                // mechanics peek so the strip stays fresh after token moves.
                // Replace only the mechanics-derived DR portion; keep NPC block / manual / stone.
                // Active Buff Armor/Evade come from the live peek (sheet totals omit them).
                const c = actor.system?.combat ?? {};
                let stripArmor = Math.floor(Number(c.armorTotal ?? 0) || 0);
                let stripEvade = Math.floor(Number(c.evadeTotal ?? 0) || 0);
                let drPct = Math.max(0, Math.min(100, Math.floor(Number(c.damageReductionPct ?? 0) || 0)));
                let armorBuff = Math.max(0, Math.floor(Number(c.armorFromActiveBuffs) || 0));
                let evadeBuff = Math.floor(Number(c.evadeFromActiveBuffs) || 0);
                let armorPassiveLive = Math.max(0, Math.floor(Number(c.armorFromMechanics) || 0));
                let evadePassiveLive = Math.floor(Number(c.evadeFromMechanics) || 0);
                try {
                    const peek = peekSelfFacingDefenseMechanics(actor);
                    peek.armorBuff += protectiveAuraDelta(actor, 'armor', peek.armorBuff);
                    peek.evadeBuff += protectiveAuraDelta(actor, 'evade', peek.evadeBuff);
                    armorBuff = peek.armorBuff;
                    evadeBuff = peek.evadeBuff;
                    armorPassiveLive = peek.armorPassive;
                    evadePassiveLive = peek.evadePassive;
                    const storedMechDr = Math.max(0, Math.floor(Number(actor.system?.derived?.mechanicsBreakdown?.totals?.damageReductionPct) ||
                        0));
                    const overlaid = overlayCarouselDefenseStrip({
                        actorType: String(actor.type || ''),
                        armorTotal: stripArmor,
                        evadeTotal: stripEvade,
                        damageReductionPct: drPct,
                        armorFromMechanics: Math.max(0, Math.floor(Number(c.armorFromMechanics) || 0)),
                        evadeFromMechanics: Math.floor(Number(c.evadeFromMechanics) || 0),
                        damageReductionFromMechanics: storedMechDr,
                        npcBlockDrPct: readNpcBlockDrPctFromCombat(c),
                        manualDrPct: Math.floor(Number(actor.system?.manual?.combat?.damageReductionPct) || 0),
                        stoneDrBonusPct: Math.max(0, Math.floor(Number(c.stoneDrBonusPct) || 0)),
                        peek,
                    });
                    stripArmor = overlaid.armor;
                    stripEvade = overlaid.evade;
                    drPct = overlaid.drPct;
                }
                catch {
                    // Peek failed — still fold stored Active Buff bonuses into the strip.
                    stripArmor += armorBuff;
                    stripEvade += evadeBuff;
                }
                const economyForPhasing = (getActionEconomyActor(actor) ?? actor);
                const phasing = getPhasingCharges(economyForPhasing);
                const showPhasing = phasing.max > 0 || phasing.current > 0;
                const tips = buildCarouselDefenseStatTooltips({
                    armorTotal: stripArmor,
                    evadeTotal: stripEvade,
                    drPct,
                    armorRows: c.armorBreakdownRows || [],
                    evadeRows: c.evadeBreakdownRows || [],
                    drRows: c.damageReductionRows || [],
                    armorPassiveLive,
                    evadePassiveLive,
                    armorBuff,
                    evadeBuff,
                    showPhasing,
                    phasingCurrent: phasing.current,
                    phasingMax: phasing.max,
                });
                combatStrip = {
                    armor: stripArmor,
                    evade: stripEvade,
                    showDr: drPct > 0,
                    drPct,
                    showPhasing,
                    phasingCurrent: phasing.current,
                    phasingMax: phasing.max,
                    stripTooltip: tips.stripTooltip,
                    armorTooltip: tips.armorTooltip,
                    evadeTooltip: tips.evadeTooltip,
                    drTooltip: tips.drTooltip,
                    phasingTooltip: tips.phasingTooltip,
                };
            }
            catch {
                combatStrip = null;
            }
            const economyActor = (getActionEconomyActor(actor) ?? actor);
            const reactSum = getReactionActionsSummary(economyActor, combat);
            const attackRemaining = getAvailableAttackActions(economyActor, combat);
            const movementRemaining = getAvailableMovementActions(economyActor, combat);
            const roundState = getRoundState(economyActor, combat);
            const attackUsedRaw = Math.max(0, Math.floor(Number(roundState.attackActions?.used) || 0));
            // Dash/Disengage/Parry lock the base Attack without incrementing `used` —
            // count that lock so the carousel shows the Action as gone (e.g. A 0/1).
            const attackLocked = roundState.baseAttackLocked ? 1 : 0;
            const attackUsed = attackUsedRaw + attackLocked;
            const movementUsed = Math.max(0, Math.floor(Number(roundState.movementActions?.used) || 0));
            const attackTotal = Math.max(attackRemaining + attackUsed, Math.floor(Number(roundState.attackActions?.total) || 0));
            const movementTotal = Math.max(movementRemaining + movementUsed, Math.floor(Number(roundState.movementActions?.total) || 0));
            const disposition = combatantDisposition(combatant, token, actor);
            const ownsActor = typeof actor.testUserPermission === 'function' &&
                !!game.user &&
                actor.testUserPermission(game.user, 'OWNER');
            // Side Health rail: GM only (PCs + NPCs). Players never see NPC bars.
            const hideNpcHp = hideCarouselNpcHpBars(actor.type, isGM);
            const showSideHp = showCarouselSideHp(actor.type, isGM);
            if (!showSideHp) {
                hpSegments = [];
                if (hideNpcHp || actor.type !== 'character') {
                    hpTotalCurrent = 0;
                    hpTotalMax = 0;
                    hpScarredCount = 0;
                }
            }
            const hideHpNumbers = hideNpcHp ||
                (!isGM && !ownsActor && hideCarouselHpNumbers(actor.type, disposition));
            const visibleStatusIcons = prefs.showStatusIcons
                ? statusIcons.filter((item) => item && item.icon)
                : [];
            const displayName = resolveCombatantDisplayName(combatant, token, actor);
            const tip = buildCarouselTooltip({
                mode: prefs.tooltipMode,
                name: displayName,
                initiative: combatant.initiative ?? 0,
                statusTooltips: visibleStatusIcons.map((s) => String(s.tooltip || s.name || '')).filter(Boolean),
                hideVitals: hideHpNumbers,
                armor: combatStrip?.armor,
                evade: combatStrip?.evade,
                drPct: combatStrip?.drPct,
                attackRemaining,
                attackTotal,
                movementRemaining,
                movementTotal,
                reactionRemaining: reactSum.remaining,
                reactionTotal: reactSum.total,
                tempHP,
                hpScarredCount,
            });
            const standardAttacks = ownsActor && actor.type === 'character' && isStandardAttackPreferred(actor)
                ? (() => {
                    const out = [
                        {
                            id: `standard-attack:martial:${actor.id}`,
                            name: 'Standard Attack',
                            short: 'Atk',
                            icon: 'fa-hand-fist',
                        },
                    ];
                    if (actorHasEquippedSpellFocus(actor)) {
                        out.push({
                            id: `standard-attack:spell:${actor.id}`,
                            name: 'Standard Spell Attack',
                            short: 'Spell',
                            icon: 'fa-wand-magic-sparkles',
                        });
                    }
                    return out;
                })()
                : [];
            const isPc = actor.type === 'character';
            const stonesDoneForRound = isPc && (preparing || !!combat.started)
                ? isStonePowersDone(combat, String(combatant.id), roundForStones)
                : false;
            const stonePending = isPc && (preparing || !!combat.started) && !stonesDoneForRound;
            // Players take back their own PC's spent Actions; the GM any combatant's.
            const canRefundOwn = isGM || (isPc && canCurrentUserUpdateDocument(getActionEconomyActor(actor) ?? actor));
            combatants.push({
                id: combatant.id,
                name: displayName,
                img: portraitImg,
                initiative: combatant.initiative ?? 0,
                isEffectSelected: CombatCarouselApp._selectedCombatantIds.has(String(combatant.id)),
                isSurprised: Math.max(1, Number(combat.round) || 1) === 1 &&
                    isCombatantSurprised(combat, String(combatant.id)),
                canEditInitiative: isGM || canPlayerDelayOwnInitiative(combat, combatant, game.user),
                stoneReady: isPc && stonesDoneForRound,
                stonePending,
                reactionRemaining: reactSum.remaining,
                reactionTotal: reactSum.total,
                attackRemaining,
                attackTotal,
                movementRemaining,
                movementTotal,
                canRefundAttack: canRefundOwn && attackUsed > 0,
                canRefundMovement: canRefundOwn && movementUsed > 0,
                canRefundReaction: canRefundOwn && reactSum.used > 0,
                showGmActionRefund: canRefundOwn && !isEncounterPreparing(combat),
                isCurrent: !isEncounterPreparing(combat) &&
                    arePlayerStonesReadyForRound(combat) &&
                    String(combatant.id) === String(currentCombatantId),
                isNext: false,
                showEndTurn: !isEncounterPreparing(combat) &&
                    arePlayerStonesReadyForRound(combat) &&
                    String(combatant.id) === String(currentCombatantId) &&
                    canViewerSeeEndTurn(actor, game.user),
                hidden: combatant.hidden || false,
                defeated: combatant.defeated || false,
                disposition,
                dispositionClass: prefs.showDisposition ? carouselSideClass(actor.type) : '',
                statusIcons: visibleStatusIcons,
                hpTotalCurrent,
                hpTotalMax,
                hpScarredCount,
                tempHP,
                tempHPTitle: tempHP > 0 ? `Temporary HP: ${formatTempHPSources(actor) || tempHP}` : '',
                hpSegments,
                showSideHp: showSideHp && hpSegments.length > 0,
                hideHpNumbers,
                combatStrip: prefs.showCombatStrip ? combatStrip : null,
                richTooltip: tip,
                hasToken: !!token,
                tokenId: tokenId,
                standardAttacks,
                canEditVitals: isGM,
                actorId: String(actor.id || ''),
            });
        }
        const turnsActive = !isEncounterPreparing(combat) && arePlayerStonesReadyForRound(combat);
        const nextCombatantId = prefs.showNextMark
            ? findNextCombatantId(combatants, currentCombatantId, turnsActive)
            : null;
        for (const row of combatants) {
            row.isNext = String(row.id) === String(nextCombatantId);
        }
        const stonesReady = arePlayerStonesReadyForRound(combat);
        const startBlockers = preparing ? encounterStartBlockers(combat) : [];
        const startBlockedTpl = game.i18n?.localize('MASTERY.encounterSetup.startBlocked') || 'Still open: {list}';
        const round = Math.max(1, Number(combat.round) || 1);
        const fill = (key, fallback) => (game.i18n?.localize(key) || fallback).replace('{n}', String(round));
        // Between rounds the carousel used to go silent for the GM: turn controls are
        // held back until every PC set stones, and the prepare bar is long gone. The
        // top bar now stays put — it names the round, says who is missing, and keeps
        // the round start and the shutdown within reach, so the GM never has to walk
        // over to the encounter sidebar.
        const roundGateOpen = !preparing && !!combat.started && !stonesReady;
        const pendingList = roundGateOpen ? pendingStonePlayerNames(combat, round).join(', ') : '';
        const topBar = {
            show: preparing || roundGateOpen || isGM,
            isRoundGate: roundGateOpen,
            label: preparing
                ? game.i18n?.localize('MASTERY.encounterSetup.preparing') || 'Preparation'
                : roundGateOpen
                    ? fill('MASTERY.encounterSetup.roundWaiting', 'Round {n} — stones still open') +
                        (pendingList ? ` — ${pendingList}` : '')
                    : fill('MASTERY.encounterSetup.roundLine', 'Round {n}'),
            showPrepareButtons: preparing && isGM,
            showStartRound: roundGateOpen && isGM,
            startRoundLabel: fill('MASTERY.encounterSetup.startRound', 'Start Round {n}'),
            showShutdown: isGM,
        };
        const nextCombatant = combatants.find((c) => c.isNext) ?? null;
        const manageEffectsMode = isGM && CombatCarouselApp._manageEffectsMode;
        const selectedCount = CombatCarouselApp._selectedCombatantIds.size;
        return {
            active: true,
            compact: resolveCarouselCompact(prefs, isCompactCarouselViewport()),
            prefs,
            combatants,
            nextCombatant: nextCombatant
                ? { id: nextCombatant.id, name: nextCombatant.name, img: nextCombatant.img, hasToken: nextCombatant.hasToken }
                : null,
            controlsAllowed: isGM,
            manageEffectsMode,
            selectedCount,
            showEffectToolbar: manageEffectsMode && selectedCount > 0,
            isRound1: Math.max(1, Number(combat.round) || 1) === 1,
            showPlayerEndTurn: !isGM && userMayEndCurrentTurn(game.user, combat),
            showCombatUndo: !preparing && !!combat.started && (isGM || hasActiveGm()),
            undoTitle: (() => {
                if (!isGM)
                    return 'Undo your last step (End Turn / Initiative delay)';
                const top = peekCombatUndo(String(combat.id), game.user);
                return top ? `Undo: ${top.label}` : 'Undo — nothing to undo yet';
            })(),
            currentRound: combat.round || 1,
            currentTurn: combat.turn || 0,
            preparing,
            stonesReady,
            topBar,
            canStartLive: preparing && startBlockers.length === 0,
            startBlockedReason: startBlockers.length
                ? startBlockedTpl.replace('{list}', startBlockers.join(', '))
                : game.i18n?.localize('MASTERY.encounterSetup.startCombat') || 'Start Combat',
        };
    }
    async _onRender(_context, _options) {
        super._onRender?.(_context, _options);
        const root = this.element;
        // Add body class when carousel is rendered
        document.body.classList.add('mastery-carousel-open');
        this.pinBehindSheets();
        this.applyCompactLayout();
        this.bindCompactViewportWatch();
        this.bindResizeHandle(root);
        if (this.hookEntries.length === 0) {
            this.registerUpdateHooks();
        }
        // Name click — Stone Powers (Passives live in that dialog).
        root.querySelectorAll('.js-open-stone-powers').forEach((nameEl) => {
            nameEl.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const portrait = nameEl.closest('.carousel-portrait');
                const combatantId = portrait?.dataset.combatantId;
                if (!combatantId)
                    return;
                const combat = game.combats?.active;
                const combatant = combat?.combatants?.get(combatantId);
                const actor = combatant?.actor;
                if (!combatant || !actor || actor.type !== 'character')
                    return;
                try {
                    if (game.user?.isGM) {
                        await forceEncounterDialog('stones', combatant);
                        return;
                    }
                    // Players: only their own character.
                    if (!actor.isOwner) {
                        ui.notifications?.warn('Stone Powers: you can only open your own character.');
                        return;
                    }
                    const { StonePowersDialog } = await import('../stones/stone-powers-dialog.js');
                    await StonePowersDialog.showForActor(actor, combatant, { explicit: true });
                }
                catch (err) {
                    console.error('Mastery System | Carousel: Stone Powers open failed', err);
                    ui.notifications?.error('Stone Powers could not be opened — see the console.');
                }
            };
            nameEl.ondblclick = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
            };
        });
        const panToCombatant = (combatantId) => {
            const combat = game.combats?.active;
            if (!combat)
                return;
            const combatant = combat.combatants.get(combatantId);
            if (!combatant)
                return;
            const tokenId = combatant.tokenId || combatant.token?.id;
            const token = tokenId ? canvas.tokens?.get(tokenId) : null;
            if (!token)
                return;
            token.control({ releaseOthers: true });
            canvas.animatePan({
                x: token.center.x,
                y: token.center.y,
                scale: canvas.stage.scale.x,
            });
        };
        root.querySelectorAll('.js-pan-next').forEach((btn) => {
            btn.onclick = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const id = btn.dataset.combatantId;
                if (id)
                    panToCombatant(id);
            };
        });
        root.querySelectorAll('.js-save-combat').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (!game.user?.isGM)
                    return;
                const { exportActiveCombatSnapshot } = await import('../combat/combat-snapshot.js');
                await exportActiveCombatSnapshot();
            };
        });
        root.querySelectorAll('.js-load-combat').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (!game.user?.isGM)
                    return;
                const { promptImportCombatSnapshot } = await import('../combat/combat-snapshot.js');
                await promptImportCombatSnapshot();
            };
        });
        root.querySelectorAll('.js-carousel-settings').forEach((btn) => {
            btn.onclick = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                void this.openCarouselSettingsDialog();
            };
        });
        root.querySelectorAll('.js-manage-effects').forEach((btn) => {
            btn.onclick = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (!game.user?.isGM)
                    return;
                CombatCarouselApp.setManageEffectsMode(!CombatCarouselApp._manageEffectsMode);
            };
        });
        root.querySelectorAll('.js-combat-undo').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (btn.disabled)
                    return;
                btn.disabled = true;
                try {
                    const { requestCombatUndo } = await import('../combat/gm-relay.js');
                    const result = await requestCombatUndo();
                    ui.notifications?.[result.ok ? 'info' : 'warn']?.(result.message);
                }
                finally {
                    btn.disabled = false;
                    CombatCarouselApp.refresh();
                }
            };
        });
        root.querySelectorAll('.js-edit-initiative').forEach((el) => {
            const open = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (game.user?.isGM) {
                    void this.openInitiativeEditDialog();
                    return;
                }
                const combatantId = el.closest('[data-combatant-id]')?.dataset.combatantId || '';
                void this.openPlayerInitiativeDelayDialog(combatantId);
            };
            el.onclick = open;
            el.onkeydown = (ev) => {
                if (ev.key === 'Enter' || ev.key === ' ')
                    open(ev);
            };
        });
        root.querySelectorAll('.js-edit-temp-hp').forEach((el) => {
            el.onclick = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (!game.user?.isGM)
                    return;
                const actorId = el.dataset.actorId || '';
                const combatantEl = el.closest('.carousel-combatant');
                const combatantId = combatantEl?.dataset.combatantId || '';
                const combatant = game.combats?.active?.combatants?.get(combatantId);
                const tokenId = combatant?.tokenId || combatant?.token?.id;
                const actor = resolveLiveActor(actorId, tokenId) ?? combatant?.actor;
                if (!actor)
                    return;
                const cur = Math.max(0, Math.floor(Number(el.dataset.temp) || 0));
                void this.openVitalsEditDialog({
                    actor,
                    title: `Temp HP — ${actor.name}`,
                    pool: 'health',
                    tempHP: cur,
                });
            };
        });
        root.querySelectorAll('.js-edit-hp-bar').forEach((el) => {
            el.onclick = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (!game.user?.isGM)
                    return;
                const actorId = el.dataset.actorId || '';
                const combatantEl = el.closest('.carousel-combatant');
                const combatantId = combatantEl?.dataset.combatantId || '';
                const combatant = game.combats?.active?.combatants?.get(combatantId);
                const tokenId = combatant?.tokenId || combatant?.token?.id;
                const actor = resolveLiveActor(actorId, tokenId) ?? combatant?.actor;
                if (!actor)
                    return;
                const barIndex = Math.max(0, Math.floor(Number(el.dataset.barIndex) || 0));
                const current = Math.max(0, Math.floor(Number(el.dataset.current) || 0));
                const max = Math.max(0, Math.floor(Number(el.dataset.max) || 0));
                const scarred = el.dataset.scarred === '1';
                void this.openVitalsEditDialog({
                    actor,
                    title: `Health bar — ${actor.name}`,
                    pool: 'health',
                    barIndex,
                    current,
                    max,
                    scarred,
                });
            };
        });
        root.querySelectorAll('.js-standard-attack').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (btn.disabled)
                    return;
                const wrap = btn.closest('.ms-carousel-standard-attacks');
                const combatantId = wrap?.dataset.combatantId;
                const optionId = btn.dataset.optionId;
                if (!combatantId || !optionId)
                    return;
                const combat = game.combats?.active;
                const combatant = combat?.combatants?.get(combatantId);
                const actor = combatant?.actor;
                const tokenId = combatant?.tokenId || combatant?.token?.id;
                const token = tokenId ? canvas.tokens?.get(tokenId) : null;
                if (!actor || !token) {
                    ui.notifications?.warn?.('Token not found for this attack.');
                    return;
                }
                if (!isStandardAttackPreferred(actor)) {
                    ui.notifications?.warn?.('Standard Attack is hidden — enable it under Token-Radial: Standard-Manöver.');
                    return;
                }
                const { buildStandardAttackRadialOptions } = await import('../power-weaving/weave-radial-option.js');
                const option = buildStandardAttackRadialOptions(actor).find((o) => o.id === optionId);
                if (!option) {
                    ui.notifications?.warn?.('That Standard Attack is not available right now.');
                    return;
                }
                await handleChosenCombatOption(token, option);
                CombatCarouselApp.refresh();
            };
        });
        const openSheetForCombatant = async (combatantId) => {
            if (!combatantId)
                return;
            const combat = game.combats?.active;
            const combatant = combat?.combatants?.get(combatantId);
            const actor = combatant?.actor;
            if (!actor?.sheet)
                return;
            if (!game.user?.isGM && !actor.isOwner && !actor.testUserPermission?.(game.user, 'OBSERVER')) {
                ui.notifications?.warn('You do not have permission to view this character sheet.');
                return;
            }
            try {
                await actor.sheet.render(true);
            }
            catch (err) {
                console.error('Mastery System | Carousel: sheet open failed', err);
            }
        };
        // Portrait image click - open actor sheet; rest of the card - pan to token;
        // double-click anywhere - open actor sheet
        root.querySelectorAll('.carousel-portrait').forEach((portrait) => {
            const tip = portrait.querySelector('.ms-carousel-rich-tip');
            if (tip) {
                portrait.onmouseenter = () => {
                    tip.hidden = false;
                };
                portrait.onmouseleave = () => {
                    tip.hidden = true;
                };
            }
            portrait.onclick = async (ev) => {
                const hit = ev.target;
                if (hit?.closest?.('.js-end-turn, .portrait-end-turn, button, .js-open-stone-powers, .js-pan-next, .js-carousel-settings, .ms-carousel-rich-tip, .ms-hp-segment, .ms-hp-temp')) {
                    return;
                }
                const combatantId = portrait.dataset.combatantId;
                if (CombatCarouselApp._manageEffectsMode && game.user?.isGM && combatantId) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    if (CombatCarouselApp._selectedCombatantIds.has(combatantId)) {
                        CombatCarouselApp._selectedCombatantIds.delete(combatantId);
                    }
                    else {
                        CombatCarouselApp._selectedCombatantIds.add(combatantId);
                    }
                    CombatCarouselApp.refresh();
                    return;
                }
                if (hit?.closest?.('.portrait-image')) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    await openSheetForCombatant(combatantId);
                    return;
                }
                if (combatantId)
                    panToCombatant(combatantId);
            };
            portrait.ondblclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const hit = ev.target;
                if (hit?.closest?.('.js-end-turn, .portrait-end-turn, button, .portrait-image'))
                    return;
                await openSheetForCombatant(portrait.dataset.combatantId);
            };
        });
        // Combat controls - Previous Turn
        root.querySelectorAll('.js-prev-turn').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                if (!game.user?.isGM)
                    return;
                if (CombatCarouselApp._turnNavigationBusy)
                    return;
                const combat = game.combats?.active;
                if (!combat)
                    return;
                CombatCarouselApp._turnNavigationBusy = true;
                try {
                    await combat.previousTurn();
                }
                finally {
                    CombatCarouselApp._turnNavigationBusy = false;
                }
            };
        });
        // Combat controls - Next Turn
        root.querySelectorAll('.js-next-turn').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (CombatCarouselApp._turnNavigationBusy)
                    return;
                const combat = game.combats?.active;
                if (!combat)
                    return;
                if (warnIfPlayerStonesPending(combat))
                    return;
                CombatCarouselApp._turnNavigationBusy = true;
                try {
                    if (game.user?.isGM)
                        await combat.nextTurn();
                    else
                        await requestEndTurn();
                }
                finally {
                    CombatCarouselApp._turnNavigationBusy = false;
                }
            };
        });
        // Combat controls - Next Round
        root.querySelectorAll('.js-next-round').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                if (!game.user?.isGM)
                    return;
                const combat = game.combats?.active;
                if (combat) {
                    if (warnIfPlayerStonesPending(combat))
                        return;
                    await combat.nextRound();
                }
            };
        });
        root.querySelectorAll('.js-roll-npc-ini').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                if (!game.user?.isGM)
                    return;
                const combat = game.combats?.active;
                if (!combat)
                    return;
                const { rollNpcInitiativeOnly } = await import('../combat/initiative-roll.js');
                const n = await rollNpcInitiativeOnly(combat, { force: true });
                CombatCarouselApp.refresh();
                ui.notifications?.info((game.i18n?.localize('MASTERY.encounterSetup.npcIniRolled') || 'NPC initiative rolled ({n}).').replace('{n}', String(n)));
            };
        });
        root.querySelectorAll('.js-start-live-combat').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                const combat = game.combats?.active;
                if (!combat)
                    return;
                const { launchLiveCombat } = await import('../combat/encounter-start.js');
                await launchLiveCombat(combat);
            };
        });
        root.querySelectorAll('.js-shutdown-combat').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                const { shutDownCombat } = await import('../combat/combat-shutdown.js');
                await shutDownCombat();
            };
        });
        root.querySelectorAll('.js-start-round').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                const combat = game.combats?.active;
                if (!combat)
                    return;
                const { promptPendingStoneAssignments } = await import('../combat/stone-powers-flow.js');
                await promptPendingStoneAssignments(combat);
            };
        });
        // Combat controls - End Combat (same path as the tracker shutdown button)
        root.querySelectorAll('.js-end-combat').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                const { shutDownCombat } = await import('../combat/combat-shutdown.js');
                await shutDownCombat();
            };
        });
        // Portrait controls - Toggle Defeated
        root.querySelectorAll('.js-toggle-defeated').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const portrait = btn.closest('.carousel-portrait');
                if (!portrait)
                    return;
                const combatantId = portrait.dataset.combatantId;
                if (!combatantId)
                    return;
                const combat = game.combats?.active;
                if (!combat)
                    return;
                const combatant = combat.combatants.get(combatantId);
                if (!combatant)
                    return;
                // Only GM or owner can toggle defeated
                const actor = combatant.actor;
                if (!game.user?.isGM && !actor?.isOwner)
                    return;
                const { applyDefeatedPresentation } = await import('../combat/defeated-token.js');
                await applyDefeatedPresentation({
                    actor: combatant.actor,
                    tokenId: String(combatant.tokenId || combatant.token?.id || ''),
                    defeated: !combatant.defeated,
                });
            };
        });
        // Recovery: refund one spent Attack / Movement / Reaction this round
        // (GM any combatant, players their own PC).
        root.querySelectorAll('.js-refund-action').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (btn.disabled)
                    return;
                const portrait = btn.closest('.carousel-portrait');
                const combatantId = portrait?.dataset.combatantId;
                const kind = (btn.dataset.kind || '');
                if (!combatantId || !['attack', 'movement', 'reaction'].includes(kind))
                    return;
                const combat = game.combats?.active;
                const combatant = combat?.combatants?.get(combatantId);
                const actor = combatant?.actor;
                if (!combat || !actor)
                    return;
                if (!game.user?.isGM && !canCurrentUserUpdateDocument(getActionEconomyActor(actor) ?? actor))
                    return;
                const ok = await gmRefundCombatAction(actor, combat, kind);
                const name = resolveCombatantDisplayName(combatant, undefined, actor) || 'combatant';
                if (!ok) {
                    ui.notifications?.warn(game.i18n?.localize('MASTERY.carousel.refundNone') ||
                        `Nothing to refund for ${name} (${kind}).`);
                    return;
                }
                const label = kind === 'attack'
                    ? game.i18n?.localize('MASTERY.carousel.attackActions') || 'Attack'
                    : kind === 'movement'
                        ? game.i18n?.localize('MASTERY.carousel.movementActions') || 'Movement'
                        : game.i18n?.localize('MASTERY.carousel.reactionActions') || 'Reaction';
                ui.notifications?.info((game.i18n?.localize('MASTERY.carousel.refundDone') || 'Refunded 1 {kind} to {name}.')
                    .replace('{kind}', String(label))
                    .replace('{name}', name));
                await this.render({ force: true });
            };
        });
        // Portrait controls - Toggle Hidden
        root.querySelectorAll('.js-toggle-hidden').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const portrait = btn.closest('.carousel-portrait');
                if (!portrait)
                    return;
                const combatantId = portrait.dataset.combatantId;
                if (!combatantId)
                    return;
                const combat = game.combats?.active;
                if (!combat)
                    return;
                const combatant = combat.combatants.get(combatantId);
                if (!combatant)
                    return;
                // Only GM can toggle hidden
                if (!game.user?.isGM)
                    return;
                await combatant.update({ hidden: !combatant.hidden });
            };
        });
        // GM: restore Powers marked used this round (retry after a botched use).
        root.querySelectorAll('.js-refund-powers').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (!game.user?.isGM)
                    return;
                const portrait = btn.closest('.carousel-portrait');
                const combatantId = portrait?.dataset.combatantId;
                if (!combatantId)
                    return;
                const combat = game.combats?.active;
                const combatant = combat?.combatants?.get(combatantId);
                const actor = combatant?.actor;
                if (!combat || !actor)
                    return;
                const { openGmRefundPowersDialog } = await import('./gm-refund-powers-dialog.js');
                await openGmRefundPowersDialog(actor, combat);
                await this.render({ force: true });
            };
        });
        // GM: Round-1 Surprise — combatant acts last; initiative score unchanged.
        root.querySelectorAll('.js-toggle-surprise').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (!game.user?.isGM)
                    return;
                const portrait = btn.closest('.carousel-portrait');
                const combatantId = portrait?.dataset.combatantId;
                if (!combatantId)
                    return;
                const combat = game.combats?.active;
                if (!combat)
                    return;
                if (Math.max(1, Number(combat.round) || 1) > 1) {
                    ui.notifications?.warn?.('Surprise only applies in Round 1.');
                    return;
                }
                const result = await toggleSurprisedCombatant(combat, combatantId);
                if (!result.ok) {
                    ui.notifications?.warn?.(result.error || 'Surprise toggle failed.');
                    return;
                }
                try {
                    const { syncCombatTurnToHighestInitiativeFirst } = await import('../combat/initiative-roll.js');
                    await syncCombatTurnToHighestInitiativeFirst(combat);
                }
                catch {
                    /* ignore */
                }
                CombatCarouselApp.refresh();
            };
        });
        // GM: remove combatant from combat + carousel (token stays on the scene).
        root.querySelectorAll('.js-remove-combatant').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (!game.user?.isGM)
                    return;
                const portrait = btn.closest('.carousel-portrait');
                const combatantId = portrait?.dataset.combatantId;
                if (!combatantId)
                    return;
                const combat = game.combats?.active;
                const combatant = combat?.combatants?.get(combatantId);
                if (!combat || !combatant)
                    return;
                const name = resolveCombatantDisplayName(combatant) || 'combatant';
                const escName = typeof foundry?.utils?.escapeHTML === 'function'
                    ? foundry.utils.escapeHTML(name)
                    : name.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
                const ok = await Dialog.confirm({
                    title: game.i18n?.localize('MASTERY.carousel.removeCombatant') || 'Remove from combat',
                    content: `<p>${(game.i18n?.localize('MASTERY.carousel.removeConfirm') ||
                        'Remove <strong>{name}</strong> from combat? The token stays on the scene — you can add them back later.').replace('{name}', escName)}</p>`,
                    yes: () => true,
                    no: () => false,
                    defaultYes: false,
                });
                if (!ok)
                    return;
                try {
                    await combat.deleteEmbeddedDocuments('Combatant', [combatantId]);
                    ui.notifications?.info((game.i18n?.localize('MASTERY.carousel.removeDone') ||
                        '{name} removed from combat.').replace('{name}', name));
                }
                catch (err) {
                    console.error('Mastery System | remove combatant failed', err);
                    ui.notifications?.error(game.i18n?.localize('MASTERY.carousel.removeFailed') ||
                        'Could not remove combatant — see the console.');
                }
            };
        });
        // GM: add scene tokens that are not yet in this combat.
        root.querySelectorAll('.js-add-combatants').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (!game.user?.isGM)
                    return;
                await this.#promptAddCombatants();
            };
        });
        // Portrait controls - Ping
        root.querySelectorAll('.js-ping').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const portrait = btn.closest('.carousel-portrait');
                if (!portrait)
                    return;
                const combatantId = portrait.dataset.combatantId;
                if (!combatantId)
                    return;
                const combat = game.combats?.active;
                if (!combat)
                    return;
                const combatant = combat.combatants.get(combatantId);
                if (!combatant)
                    return;
                const tokenId = combatant.tokenId || combatant.token?.id;
                const token = tokenId ? canvas.tokens?.get(tokenId) : null;
                if (token) {
                    canvas.ping(token.center);
                }
            };
        });
        root.querySelectorAll('.js-force-setup').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const combatantId = btn.dataset.combatantId;
                const kind = btn.dataset.kind;
                if (!combatantId || !kind)
                    return;
                const combat = game.combats?.active;
                const combatant = combat?.combatants.get(combatantId);
                if (!combatant)
                    return;
                await forceEncounterDialog(kind, combatant);
            };
        });
        root.querySelectorAll('.js-force-all-setup').forEach((btn) => {
            btn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const kind = btn.dataset.kind;
                if (!kind)
                    return;
                await forceEncounterDialogForAll(kind);
            };
        });
        // End Turn button — sibling of the portrait, same path as the Next chevron
        root.querySelectorAll('.js-end-turn').forEach((btn) => {
            const button = btn;
            button.disabled = false;
            button.removeAttribute('disabled');
            button.ondblclick = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                ev.stopImmediatePropagation();
            };
            button.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                ev.stopImmediatePropagation();
                await requestEndTurn();
            };
        });
    }
    /** GM picker: add scene tokens that are not yet in the active combat. */
    async #promptAddCombatants() {
        if (!game.user?.isGM)
            return;
        const combat = game.combats?.active;
        if (!combat) {
            ui.notifications?.warn(game.i18n?.localize('MASTERY.carousel.noCombat') || 'No active combat.');
            return;
        }
        const { listTokensNotInCombat, addTokensToCombat } = await import('../combat/start-encounter.js');
        const candidates = listTokensNotInCombat(combat);
        if (!candidates.length) {
            ui.notifications?.info(game.i18n?.localize('MASTERY.carousel.addEmpty') ||
                'Every PC/NPC token on this scene is already in combat.');
            return;
        }
        const esc = (s) => typeof foundry?.utils?.escapeHTML === 'function'
            ? foundry.utils.escapeHTML(s)
            : s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
        const rows = candidates
            .map((t) => `<label class="ms-carousel-add-row" style="display:flex;align-items:center;gap:0.45rem;margin:0.25rem 0;">` +
            `<input type="checkbox" name="tokenId" value="${esc(t.tokenId)}" />` +
            `<img src="${esc(t.img)}" alt="" width="28" height="28" style="object-fit:cover;border-radius:50%;" />` +
            `<span>${esc(t.name)}</span>` +
            `<span style="opacity:0.65;font-size:0.8em;margin-left:auto;">${t.isCharacter
                ? esc(game.i18n?.localize('MASTERY.startEncounter.pc') || 'PC')
                : esc(game.i18n?.localize('MASTERY.startEncounter.npc') || 'NPC')}</span></label>`)
            .join('');
        const selected = await new Promise((resolve) => {
            new Dialog({
                title: game.i18n?.localize('MASTERY.carousel.addCombatants') || 'Add to combat',
                content: `<p>${game.i18n?.localize('MASTERY.carousel.addLead') || 'Check tokens to add to this combat (and the carousel).'}</p>` +
                    `<form class="ms-carousel-add-form" style="max-height:22rem;overflow:auto;">${rows}</form>`,
                buttons: {
                    add: {
                        icon: '<i class="fas fa-user-plus"></i>',
                        label: game.i18n?.localize('MASTERY.carousel.addAction') || 'Add',
                        callback: (html) => {
                            const root = html instanceof HTMLElement ? html : html[0];
                            const ids = Array.from(root?.querySelectorAll?.('input[name="tokenId"]:checked') ?? []).map((el) => String(el.value || ''));
                            resolve(ids.filter(Boolean));
                        },
                    },
                    cancel: {
                        icon: '<i class="fas fa-times"></i>',
                        label: game.i18n?.localize('MASTERY.startEncounter.cancel') || 'Cancel',
                        callback: () => resolve(null),
                    },
                },
                default: 'add',
                close: () => resolve(null),
            }).render(true);
        });
        if (!selected?.length)
            return;
        try {
            const n = await addTokensToCombat(combat, selected);
            ui.notifications?.info((game.i18n?.localize('MASTERY.carousel.addDone') ||
                'Added {n} combatant(s).').replace('{n}', String(n)));
            await this.render({ force: true });
        }
        catch (err) {
            console.error('Mastery System | add combatants failed', err);
            ui.notifications?.error(game.i18n?.localize('MASTERY.carousel.addFailed') ||
                'Could not add combatants — see the console.');
        }
    }
    async _onClose(_options) {
        // Remove hooks
        this.unregisterUpdateHooks();
        this.unbindCompactViewportWatch();
        this.unbindResizeHandle();
        // Remove body class when carousel is closed
        document.body.classList.remove('mastery-carousel-open');
        document.body.classList.remove('mastery-carousel-compact');
        document.body.classList.remove('mastery-carousel-resizing');
        clearCarouselTopOffset();
        return super._onClose(_options);
    }
    compactViewportHandler = null;
    resizeDrag = null;
    /** Host element that owns delegated resize listeners (survives inner re-renders). */
    resizeRoot = null;
    /** Defer live refreshes while resizing / pressing carousel controls. */
    interactionBusy = false;
    pendingRefreshAfterInteraction = false;
    /** Stay under actor sheets so the close button remains clickable. */
    bringToFront() {
        this.pinBehindSheets();
        return this;
    }
    pinBehindSheets() {
        const el = this.element;
        if (!el)
            return;
        el.style.zIndex = String(CAROUSEL_Z_INDEX);
    }
    applyCompactLayout() {
        // Don't stomp user drag mid-flight (compact class + size apply rewrites vars).
        if (this.resizeDrag)
            return;
        applyCarouselCompactClass(this.element, isCompactCarouselViewport());
        this.pinBehindSheets();
    }
    onResizePointerMove = (ev) => {
        const drag = this.resizeDrag;
        const root = this.resizeRoot ?? this.element;
        if (!drag || !root || ev.pointerId !== drag.pointerId)
            return;
        ev.preventDefault();
        const maxW = Math.max(CAROUSEL_MIN_WIDTH, Math.floor(window.innerWidth * 0.96));
        const maxH = Math.max(CAROUSEL_MIN_HEIGHT, Math.floor(window.innerHeight * 0.7));
        const width = clampCarouselWidth(drag.startW + (ev.clientX - drag.startX), maxW);
        const height = clampCarouselHeight(drag.startH + (ev.clientY - drag.startY), maxH);
        applyCarouselUserSize(root, { width, height });
    };
    onResizePointerUp = (ev) => {
        const drag = this.resizeDrag;
        if (!drag || ev.pointerId !== drag.pointerId)
            return;
        this.finishResizeDrag(ev.pointerId);
    };
    finishResizeDrag(pointerId) {
        const root = this.resizeRoot ?? this.element;
        this.resizeDrag = null;
        this.interactionBusy = false;
        document.body.classList.remove('mastery-carousel-resizing');
        window.removeEventListener('pointermove', this.onResizePointerMove, true);
        window.removeEventListener('pointerup', this.onResizePointerUp, true);
        window.removeEventListener('pointercancel', this.onResizePointerUp, true);
        if (pointerId != null) {
            try {
                const handle = root?.querySelector?.('.js-carousel-resize');
                handle?.releasePointerCapture?.(pointerId);
            }
            catch {
                /* ignore */
            }
        }
        if (root) {
            const width = Number.parseInt(root.style.getPropertyValue('--ms-carousel-user-width'), 10);
            const height = Number.parseInt(root.style.getPropertyValue('--ms-carousel-user-height'), 10);
            writeCarouselUserSize({
                width: Number.isFinite(width) ? width : null,
                height: Number.isFinite(height) ? height : null,
            });
            syncCarouselTopOffset(root);
        }
        if (this.pendingRefreshAfterInteraction) {
            this.pendingRefreshAfterInteraction = false;
            this.debouncedRefresh();
        }
    }
    onResizePointerDown = (ev) => {
        const root = this.resizeRoot;
        if (!root || ev.button !== 0)
            return;
        const handle = ev.target?.closest?.('.js-carousel-resize');
        if (!handle || !root.contains(handle))
            return;
        ev.preventDefault();
        ev.stopPropagation();
        // Kill Foundry tooltip so it cannot sit under the cursor during drag.
        try {
            globalThis.game?.tooltip?.deactivate?.();
        }
        catch {
            /* ignore */
        }
        const inner = root.querySelector('.mastery-carousel');
        const startW = Number.parseInt(root.style.getPropertyValue('--ms-carousel-user-width'), 10) ||
            root.offsetWidth ||
            Math.floor(window.innerWidth * 0.5);
        const startH = Number.parseInt(root.style.getPropertyValue('--ms-carousel-user-height'), 10) ||
            inner?.offsetHeight ||
            root.offsetHeight;
        this.resizeDrag = {
            pointerId: ev.pointerId,
            startX: ev.clientX,
            startY: ev.clientY,
            startW,
            startH,
        };
        this.interactionBusy = true;
        try {
            // Capture on window-level listeners; handle may be replaced by a refresh.
            handle.setPointerCapture?.(ev.pointerId);
        }
        catch {
            /* ignore */
        }
        document.body.classList.add('mastery-carousel-resizing');
        window.addEventListener('pointermove', this.onResizePointerMove, true);
        window.addEventListener('pointerup', this.onResizePointerUp, true);
        window.addEventListener('pointercancel', this.onResizePointerUp, true);
    };
    onResizeDblClick = (ev) => {
        const root = this.resizeRoot;
        if (!root)
            return;
        const handle = ev.target?.closest?.('.js-carousel-resize');
        if (!handle || !root.contains(handle))
            return;
        ev.preventDefault();
        ev.stopPropagation();
        if (this.resizeDrag)
            this.finishResizeDrag(this.resizeDrag.pointerId);
        writeCarouselUserSize({ width: null, height: null });
        applyCarouselUserSize(root, { width: null, height: null });
    };
    onCarouselInteractivePointerDown = (ev) => {
        const t = ev.target;
        if (!t?.closest?.('.js-next-turn, .js-end-turn, .portrait-end-turn, .js-prev-turn, .js-next-round, .carousel-control-btn, .js-carousel-resize')) {
            return;
        }
        this.interactionBusy = true;
        try {
            globalThis.game?.tooltip?.deactivate?.();
        }
        catch {
            /* ignore */
        }
    };
    onCarouselInteractivePointerUp = () => {
        if (this.resizeDrag)
            return;
        if (!this.interactionBusy)
            return;
        this.interactionBusy = false;
        if (this.pendingRefreshAfterInteraction) {
            this.pendingRefreshAfterInteraction = false;
            this.debouncedRefresh();
        }
    };
    /**
     * Resize + interaction guards: delegated from the Application root so a
     * mid-drag / mid-hover `render()` does not drop the listeners.
     */
    bindResizeHandle(root) {
        if (!root)
            return;
        if (this.resizeRoot && this.resizeRoot !== root) {
            this.unbindResizeHandle();
        }
        if (this.resizeRoot === root)
            return;
        this.resizeRoot = root;
        root.addEventListener('pointerdown', this.onResizePointerDown, true);
        root.addEventListener('dblclick', this.onResizeDblClick, true);
        root.addEventListener('pointerdown', this.onCarouselInteractivePointerDown, true);
        window.addEventListener('pointerup', this.onCarouselInteractivePointerUp, true);
        window.addEventListener('pointercancel', this.onCarouselInteractivePointerUp, true);
    }
    unbindResizeHandle() {
        if (this.resizeDrag)
            this.finishResizeDrag(this.resizeDrag.pointerId);
        const root = this.resizeRoot;
        if (root) {
            root.removeEventListener('pointerdown', this.onResizePointerDown, true);
            root.removeEventListener('dblclick', this.onResizeDblClick, true);
            root.removeEventListener('pointerdown', this.onCarouselInteractivePointerDown, true);
        }
        window.removeEventListener('pointerup', this.onCarouselInteractivePointerUp, true);
        window.removeEventListener('pointercancel', this.onCarouselInteractivePointerUp, true);
        this.resizeRoot = null;
    }
    bindCompactViewportWatch() {
        if (this.compactViewportHandler)
            return;
        this.compactViewportHandler = () => this.applyCompactLayout();
        window.addEventListener('resize', this.compactViewportHandler);
        window.visualViewport?.addEventListener('resize', this.compactViewportHandler);
    }
    unbindCompactViewportWatch() {
        if (!this.compactViewportHandler)
            return;
        window.removeEventListener('resize', this.compactViewportHandler);
        window.visualViewport?.removeEventListener('resize', this.compactViewportHandler);
        this.compactViewportHandler = null;
    }
    /**
     * Register hooks for live HP / vitals updates
     */
    registerUpdateHooks() {
        // Unregister any existing hooks first
        this.unregisterUpdateHooks();
        const reg = (event, id) => this.hookEntries.push({ event, id });
        // Hook: Update actor (for linked tokens)
        reg('updateActor', Hooks.on('updateActor', (actor, updateData) => {
            const actorId = actor?.id || actor?._id;
            if (!actorId || !this.isRelevantActor(actorId))
                return;
            const hasRelevantChange = this.hasRelevantChange(updateData, 'actor');
            if (hasRelevantChange) {
                this.debouncedRefresh();
            }
        }));
        // Hook: Update token (for unlinked tokens + any token move for adjacency-based passives)
        reg('updateToken', Hooks.on('updateToken', (tokenDoc, updateData) => {
            const posChanged = updateData &&
                (updateData.x !== undefined ||
                    updateData.y !== undefined ||
                    updateData.elevation !== undefined);
            if (posChanged && game.combats?.active?.started) {
                this.debouncedRefresh();
                return;
            }
            if (!this.isRelevantToken(tokenDoc.id))
                return;
            const hasRelevantChange = this.hasRelevantChange(updateData, 'token');
            if (hasRelevantChange) {
                this.debouncedRefresh();
            }
        }));
        // ActiveEffects do not always bubble into `updateActor.system` — refresh strip when buffs change.
        const onEffectChange = (effect) => {
            try {
                const parent = effect?.parent;
                const aid = parent?.id;
                if (aid && parent?.documentName === 'Actor' && this.isRelevantActor(aid)) {
                    this.debouncedRefresh();
                }
            }
            catch {
                /* ignore */
            }
        };
        reg('createActiveEffect', Hooks.on('createActiveEffect', onEffectChange));
        reg('updateActiveEffect', Hooks.on('updateActiveEffect', onEffectChange));
        reg('deleteActiveEffect', Hooks.on('deleteActiveEffect', onEffectChange));
    }
    async openVitalsEditDialog(opts) {
        const isTemp = opts.tempHP != null;
        const content = isTemp
            ? `<form class="ms-carousel-vitals-form"><label>Temp HP <input type="number" name="value" value="${opts.tempHP}" min="0" step="1"/></label></form>`
            : `<form class="ms-carousel-vitals-form">
          <p style="margin:0 0 0.4rem;">Current / max: <strong>${opts.current ?? 0}</strong> / ${opts.max ?? 0}</p>
          <label>Set current <input type="number" name="value" value="${opts.current ?? 0}" min="0" max="${opts.max ?? 0}" step="1"/></label>
          ${opts.scarred
                ? '<label style="display:block;margin-top:0.4rem;"><input type="checkbox" name="clearScar" checked/> Clear scar (fill this bar)</label>'
                : ''}
        </form>`;
        await new Promise((resolve) => {
            new Dialog({
                title: opts.title,
                content,
                buttons: {
                    save: {
                        label: 'Apply',
                        callback: async (html) => {
                            const root = html?.[0] ?? html;
                            const form = root?.querySelector?.('form');
                            if (!form)
                                return;
                            const value = Math.floor(Number(new FormData(form).get('value')) || 0);
                            const clearScar = !!form.querySelector('[name="clearScar"]')?.checked;
                            const res = await applyCarouselVitalsEdit(opts.actor, {
                                pool: opts.pool,
                                barIndex: opts.barIndex,
                                tempHP: isTemp ? value : undefined,
                                fillBar: !isTemp && clearScar,
                                current: !isTemp && !clearScar ? value : undefined,
                            });
                            if (!res.ok) {
                                ui.notifications?.warn?.(res.error || 'Could not update vitals.');
                                return;
                            }
                            CombatCarouselApp.refresh();
                        },
                    },
                    cancel: { label: 'Cancel' },
                },
                default: 'save',
                close: () => resolve(),
            }).render(true);
        });
    }
    /** GM: edit all combatant initiatives, then reorder the Foundry turn list + carousel. */
    async openInitiativeEditDialog() {
        if (!game.user?.isGM)
            return;
        const combat = game.combats?.active;
        if (!combat) {
            ui.notifications?.warn?.(game.i18n?.localize('MASTERY.carousel.noCombat') || 'No active combat.');
            return;
        }
        const loc = (key, fallback) => {
            const full = `MASTERY.carousel.${key}`;
            const t = game.i18n?.localize?.(full);
            return t && t !== full ? t : fallback;
        };
        const turns = Array.isArray(combat.turns)
            ? [...combat.turns]
            : Array.from(combat.combatants?.values?.() ?? []);
        const escapeHtml = (s) => String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        const rows = turns
            .filter((c) => c?.actor)
            .map((c) => {
            const id = String(c.id || '');
            const name = String(c.name || c.actor?.name || 'Combatant');
            const ini = Math.floor(Number(c.initiative ?? 0) || 0);
            return { id, name, ini };
        });
        if (!rows.length)
            return;
        const rowHtml = rows
            .map((r) => `<div class="ms-carousel-ini-row" data-combatant-id="${escapeHtml(r.id)}">
          <span class="ms-carousel-ini-name" title="${escapeHtml(r.name)}">${escapeHtml(r.name)}</span>
          <div class="ms-carousel-ini-controls">
            <button type="button" class="js-ini-minus" title="−1" aria-label="−1">−</button>
            <span class="ms-carousel-ini-value" data-value="${r.ini}">${r.ini}</span>
            <button type="button" class="js-ini-plus" title="+1" aria-label="+1">+</button>
          </div>
        </div>`)
            .join('');
        const content = `<p class="notes" style="margin:0 0 0.4rem;">${loc('editInitiativeLead', 'Adjust each combatant\'s initiative with + / −, then OK to reorder the carousel.')}</p>
      <div class="ms-carousel-ini-edit">${rowHtml}</div>`;
        await new Promise((resolve) => {
            new Dialog({
                title: loc('editInitiativeTitle', 'Edit Initiative'),
                content,
                buttons: {
                    ok: {
                        icon: '<i class="fas fa-check"></i>',
                        label: loc('editInitiativeOk', 'OK'),
                        callback: async (html) => {
                            const rootEl = html?.[0] ?? (html instanceof HTMLElement ? html : null);
                            if (!rootEl)
                                return;
                            const updates = [];
                            rootEl.querySelectorAll('.ms-carousel-ini-row').forEach((row) => {
                                const id = String(row.dataset.combatantId || '');
                                const valEl = row.querySelector('.ms-carousel-ini-value');
                                const initiative = Math.floor(Number(valEl?.dataset.value ?? valEl?.textContent) || 0);
                                if (id)
                                    updates.push({ id, initiative });
                            });
                            try {
                                for (const u of updates) {
                                    const combatant = combat.combatants?.get?.(u.id);
                                    if (!combatant?.update)
                                        continue;
                                    await combatant.update({ initiative: u.initiative });
                                    try {
                                        await combatant.setFlag?.('mastery-system', 'msInitiativeValue', u.initiative);
                                    }
                                    catch {
                                        /* flag optional */
                                    }
                                }
                                if (typeof combat.setupTurns === 'function') {
                                    await combat.setupTurns();
                                }
                                // Keep Foundry's current turn index on the same combatant when possible.
                                try {
                                    const currentId = resolveCurrentCombatantId(combat);
                                    if (currentId && typeof combat.update === 'function') {
                                        const newTurns = Array.isArray(combat.turns)
                                            ? combat.turns
                                            : [];
                                        const idx = newTurns.findIndex((c) => String(c?.id) === currentId);
                                        if (idx >= 0 && Number(combat.turn) !== idx) {
                                            await combat.update({ turn: idx });
                                        }
                                    }
                                }
                                catch {
                                    /* best-effort */
                                }
                                CombatCarouselApp.refresh();
                                ui.notifications?.info?.(loc('editInitiativeDone', 'Initiative updated — carousel reordered.'));
                            }
                            catch (err) {
                                console.error('Mastery System | carousel initiative edit failed', err);
                                ui.notifications?.error?.(loc('editInitiativeFailed', 'Could not update initiative — see the console.'));
                            }
                        },
                    },
                    cancel: {
                        label: loc('editInitiativeCancel', 'Cancel'),
                    },
                },
                default: 'ok',
                render: (html) => {
                    const rootEl = html?.[0] ?? (html instanceof HTMLElement ? html : null);
                    if (!rootEl)
                        return;
                    const adjust = (btn, delta) => {
                        const row = btn.closest('.ms-carousel-ini-row');
                        const valEl = row?.querySelector('.ms-carousel-ini-value');
                        if (!valEl)
                            return;
                        const next = Math.floor(Number(valEl.dataset.value ?? valEl.textContent) || 0) + delta;
                        valEl.dataset.value = String(next);
                        valEl.textContent = String(next);
                    };
                    rootEl.querySelectorAll('.js-ini-plus').forEach((btn) => {
                        btn.onclick = (ev) => {
                            ev.preventDefault();
                            adjust(btn, 1);
                        };
                    });
                    rootEl.querySelectorAll('.js-ini-minus').forEach((btn) => {
                        btn.onclick = (ev) => {
                            ev.preventDefault();
                            adjust(btn, -1);
                        };
                    });
                },
                close: () => resolve(),
            }).render(true);
        });
    }
    /**
     * Player: delay own initiative before Turn — dialog lists PC initiatives only;
     * only the caller's row is adjustable.
     */
    async openPlayerInitiativeDelayDialog(combatantId) {
        const combat = game.combats?.active;
        const user = game.user;
        if (!combat || !user || user.isGM)
            return;
        const combatant = combat.combatants?.get?.(combatantId);
        if (!canPlayerDelayOwnInitiative(combat, combatant, user)) {
            ui.notifications?.warn?.(game.i18n?.localize('MASTERY.carousel.delayInitiativeBlocked') ||
                'Initiative delay only before your Turn, and only before any Attack or Movement Action.');
            return;
        }
        const loc = (key, fallback) => {
            const full = `MASTERY.carousel.${key}`;
            const t = game.i18n?.localize?.(full);
            return t && t !== full ? t : fallback;
        };
        const escapeHtml = (s) => String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        const turns = Array.isArray(combat.turns)
            ? [...combat.turns]
            : Array.from(combat.combatants?.values?.() ?? []);
        const rows = turns
            .filter((c) => c?.actor && String(c.actor.type || '') === 'character')
            .map((c) => {
            const id = String(c.id || '');
            const name = String(c.name || c.actor?.name || 'Combatant');
            const ini = Math.floor(Number(c.initiative ?? 0) || 0);
            const editable = id === String(combatantId);
            return { id, name, ini, editable };
        });
        if (!rows.length)
            return;
        const rowHtml = rows
            .map((r) => {
            if (r.editable) {
                return `<div class="ms-carousel-ini-row is-own" data-combatant-id="${escapeHtml(r.id)}">
          <span class="ms-carousel-ini-name" title="${escapeHtml(r.name)}">${escapeHtml(r.name)}</span>
          <div class="ms-carousel-ini-controls">
            <button type="button" class="js-ini-minus" title="−1" aria-label="−1">−</button>
            <span class="ms-carousel-ini-value" data-value="${r.ini}">${r.ini}</span>
            <button type="button" class="js-ini-plus" title="+1" aria-label="+1">+</button>
          </div>
        </div>`;
            }
            return `<div class="ms-carousel-ini-row is-readonly" data-combatant-id="${escapeHtml(r.id)}">
          <span class="ms-carousel-ini-name" title="${escapeHtml(r.name)}">${escapeHtml(r.name)}</span>
          <div class="ms-carousel-ini-controls">
            <span class="ms-carousel-ini-value is-readonly">${r.ini}</span>
          </div>
        </div>`;
        })
            .join('');
        const content = `<p class="notes" style="margin:0 0 0.4rem;">${loc('delayInitiativeLead', 'Player initiatives only. Lower yours to act later this Round — only before your Turn, and before any Attack or Movement.')}</p>
      <div class="ms-carousel-ini-edit">${rowHtml}</div>`;
        await new Promise((resolve) => {
            new Dialog({
                title: loc('delayInitiativeTitle', 'Delay Initiative'),
                content,
                buttons: {
                    ok: {
                        icon: '<i class="fas fa-check"></i>',
                        label: loc('editInitiativeOk', 'OK'),
                        callback: async (html) => {
                            const rootEl = html?.[0] ?? (html instanceof HTMLElement ? html : null);
                            if (!rootEl)
                                return;
                            // Re-check eligibility at confirm time.
                            const live = combat.combatants?.get?.(combatantId);
                            if (!canPlayerDelayOwnInitiative(combat, live, user)) {
                                ui.notifications?.warn?.(loc('delayInitiativeBlocked', 'Initiative delay only before your Turn, and only before any Attack or Movement Action.'));
                                return;
                            }
                            const ownRow = rootEl.querySelector(`.ms-carousel-ini-row[data-combatant-id="${CSS.escape(combatantId)}"] .ms-carousel-ini-value`);
                            const initiative = Math.floor(Number(ownRow?.dataset.value ?? ownRow?.textContent) || 0);
                            try {
                                const { requestSetCombatantInitiative } = await import('../combat/gm-relay.js');
                                const ok = await requestSetCombatantInitiative(live, initiative, {
                                    msInitiativeValue: initiative,
                                });
                                if (!ok) {
                                    ui.notifications?.error?.(loc('editInitiativeFailed', 'Could not update initiative — see the console.'));
                                    return;
                                }
                                CombatCarouselApp.refresh();
                                ui.notifications?.info?.(loc('delayInitiativeDone', 'Initiative delayed — carousel reordered.'));
                            }
                            catch (err) {
                                console.error('Mastery System | player initiative delay failed', err);
                                ui.notifications?.error?.(loc('editInitiativeFailed', 'Could not update initiative — see the console.'));
                            }
                        },
                    },
                    cancel: {
                        label: loc('editInitiativeCancel', 'Cancel'),
                    },
                },
                default: 'ok',
                render: (html) => {
                    const rootEl = html?.[0] ?? (html instanceof HTMLElement ? html : null);
                    if (!rootEl)
                        return;
                    const adjust = (btn, delta) => {
                        const row = btn.closest('.ms-carousel-ini-row');
                        if (!row?.classList.contains('is-own'))
                            return;
                        const valEl = row.querySelector('.ms-carousel-ini-value');
                        if (!valEl)
                            return;
                        const next = Math.floor(Number(valEl.dataset.value ?? valEl.textContent) || 0) + delta;
                        valEl.dataset.value = String(next);
                        valEl.textContent = String(next);
                    };
                    rootEl.querySelectorAll('.js-ini-plus').forEach((btn) => {
                        btn.onclick = (ev) => {
                            ev.preventDefault();
                            adjust(btn, 1);
                        };
                    });
                    rootEl.querySelectorAll('.js-ini-minus').forEach((btn) => {
                        btn.onclick = (ev) => {
                            ev.preventDefault();
                            adjust(btn, -1);
                        };
                    });
                },
                close: () => resolve(),
            }).render(true);
        });
    }
    /** Client-side carousel display preferences. */
    async openCarouselSettingsDialog() {
        const prefs = readCarouselClientPrefs();
        const content = `
      <form class="ms-carousel-settings-form" style="display:flex;flex-direction:column;gap:0.55rem;">
        <label>Compact mode
          <select name="compactMode">
            <option value="auto"${prefs.compactMode === 'auto' ? ' selected' : ''}>Auto</option>
            <option value="force"${prefs.compactMode === 'force' ? ' selected' : ''}>Force compact</option>
            <option value="off"${prefs.compactMode === 'off' ? ' selected' : ''}>Always full</option>
          </select>
        </label>
        <label><input type="checkbox" name="showCombatStrip"${prefs.showCombatStrip ? ' checked' : ''}/> Combat strip (A / E / DR)</label>
        <label><input type="checkbox" name="showStatusIcons"${prefs.showStatusIcons ? ' checked' : ''}/> Status effect coins</label>
        <label><input type="checkbox" name="showNextMark"${prefs.showNextMark ? ' checked' : ''}/> Next-turn mark</label>
        <label><input type="checkbox" name="showDisposition"${prefs.showDisposition ? ' checked' : ''}/> PC blue / NPC red borders</label>
        <label>Tooltips
          <select name="tooltipMode">
            <option value="full"${prefs.tooltipMode === 'full' ? ' selected' : ''}>Full</option>
            <option value="short"${prefs.tooltipMode === 'short' ? ' selected' : ''}>Short</option>
            <option value="off"${prefs.tooltipMode === 'off' ? ' selected' : ''}>Off</option>
          </select>
        </label>
      </form>`;
        await new Promise((resolve) => {
            new Dialog({
                title: 'Combat Carousel',
                content,
                buttons: {
                    save: {
                        label: 'Save',
                        callback: async (html) => {
                            const root = html?.[0] ?? html;
                            const form = root?.querySelector?.('form');
                            if (!form)
                                return;
                            const fd = new FormData(form);
                            const next = {
                                compactMode: String(fd.get('compactMode') || 'auto'),
                                tooltipMode: String(fd.get('tooltipMode') || 'full'),
                                showCombatStrip: !!form.querySelector('[name="showCombatStrip"]')?.checked,
                                showStatusIcons: !!form.querySelector('[name="showStatusIcons"]')?.checked,
                                showNextMark: !!form.querySelector('[name="showNextMark"]')?.checked,
                                showDisposition: !!form.querySelector('[name="showDisposition"]')?.checked,
                            };
                            await writeCarouselClientPrefs(next);
                            CombatCarouselApp.refresh();
                        },
                    },
                    cancel: { label: 'Cancel' },
                },
                default: 'save',
                close: () => resolve(),
            }).render(true);
        });
    }
    /**
     * Unregister update hooks
     */
    unregisterUpdateHooks() {
        for (const { event, id } of this.hookEntries) {
            Hooks.off(event, id);
        }
        this.hookEntries = [];
    }
    /**
     * Check if an actor is relevant to any combatant in the carousel
     */
    isRelevantActor(actorId) {
        const combat = game.combat;
        if (!combat)
            return false;
        for (const combatant of combat.combatants) {
            if (combatant.actor?.id === actorId) {
                return true;
            }
        }
        return false;
    }
    /**
     * Check if a token is relevant to any combatant in the carousel
     */
    isRelevantToken(tokenId) {
        const combat = game.combat;
        if (!combat)
            return false;
        for (const combatant of combat.combatants) {
            const combatantTokenId = combatant.tokenId || combatant.token?.id;
            if (combatantTokenId === tokenId) {
                return true;
            }
        }
        return false;
    }
    /**
     * Check if update data contains relevant HP / vitals changes
     */
    hasRelevantChange(updateData, source) {
        if (!updateData)
            return false;
        // For simplicity, always refresh if system data changed
        // (optimization: could check specific paths like system.tracked.hp, system.tracked.stress, system.health)
        if (source === 'actor') {
            return (updateData.system !== undefined ||
                updateData.flags?.['mastery-system'] !== undefined ||
                updateData['flags.mastery-system.statusJson'] !== undefined ||
                updateData['flags.mastery-system.statusEffects'] !== undefined);
        }
        const delta = updateData.delta ?? updateData.actorData ?? {};
        return (updateData.system !== undefined ||
            updateData.flags !== undefined ||
            delta.system !== undefined ||
            delta.flags !== undefined ||
            updateData['flags.mastery-system.statusJson'] !== undefined ||
            updateData['flags.mastery-system.statusEffects'] !== undefined);
    }
    /**
     * Debounced refresh to avoid excessive re-renders.
     * Skips while resizing / pressing Next Turn so DOM swap cannot eat the click.
     */
    refreshTimeout = null;
    debouncedRefresh() {
        if (this.resizeDrag || this.interactionBusy || document.body.classList.contains('mastery-carousel-resizing')) {
            this.pendingRefreshAfterInteraction = true;
            return;
        }
        if (this.refreshTimeout !== null) {
            clearTimeout(this.refreshTimeout);
        }
        this.refreshTimeout = window.setTimeout(() => {
            if (this.resizeDrag || this.interactionBusy) {
                this.pendingRefreshAfterInteraction = true;
                this.refreshTimeout = null;
                return;
            }
            if (this.rendered) {
                CombatCarouselApp.refresh();
            }
            this.refreshTimeout = null;
        }, 150);
    }
}
//# sourceMappingURL=combat-carousel.js.map