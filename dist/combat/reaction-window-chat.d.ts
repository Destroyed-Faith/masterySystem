/**
 * Interactive Reaction Window — chat card with per-actor buttons.
 *
 * Phases:
 *  1. `defender` — direct target, right after the attack Roll (before damage).
 *  2. `allies` — nearby allies with Ally Armor/Evade/TempHP / Interpose (before damage).
 *  3. `others` — after the original attack fully resolves: Threatened Ranged OAs.
 *  4. `opportunity` — legacy/standalone OA-only window (same post-resolve rules).
 *
 * Each actor may spend exactly one Reaction per event. After a reaction is used
 * or declined, that actor drops off the card until nobody remains.
 * Post-attack OAs launch without pausing the summary (parallel OK).
 */
import { type DefenderReactionMitigation } from './defender-reactions.js';
import { type ReactionWindowPhase } from './reaction-eligibility.js';
export type { ReactionWindowPhase } from './reaction-eligibility.js';
export interface ReactionWindowState {
    eventId: string;
    phase: ReactionWindowPhase;
    attackerId: string;
    defenderId: string;
    defenderTokenId?: string | null;
    attackTotal: number | null;
    evadeTn: number | null;
    rawDamage: number;
    hit: boolean;
    /** Actor ids that already spent a reaction on this event (shared across phases). */
    spentActorIds: string[];
    /** Log of used reactions for the card. */
    used: Array<{
        actorId: string;
        actorName: string;
        powerId: string;
        powerName: string;
    }>;
    /** Accumulated defender mitigation (ally pre-damage spends merge here). */
    mitigation: DefenderReactionMitigation;
    resolved: boolean;
    /** Message id of the preceding damage chat (hit path), for optional updates. */
    damageMessageId?: string | null;
    /** Threatened Ranged OA token ids (enemies who may strike the shooter). */
    opportunityEnemyTokenIds?: string[];
    /** Nested reaction-counterattack windows: hide Counterattack to avoid deep pauses. */
    suppressCounterattack?: boolean;
    /** Full Parry this attack — shows Parry + Weapon Damage / Attack Reflection. */
    hasParryThisHit?: boolean;
    spellFullyCountered?: boolean;
    parryDelivery?: 'martial' | 'spell' | null;
    multiTarget?: boolean;
    /** Printed Spell damage dice to reflect. Weapon damage is not used for Spells. */
    spellPowerDamageDice?: number;
    attackType?: 'melee' | 'ranged' | null;
    isAoE?: boolean;
    /** When false, hide Dive for Cover (e.g. Autofire). Default: allowed on AoE. */
    allowDiveForCover?: boolean;
    /** Threat Zone boundary this card was opened for. */
    movementThreat?: 'entry' | 'exit' | null;
    /**
     * True when this chat card was replaced by a newer copy posted below
     * (post-attack summary repost). Not a real close — waiters must not resolve.
     */
    superseded?: boolean;
    /** GM pressed “Reactions abgeschlossen” — event is done, no more cards. */
    gmClosed?: boolean;
    /** Message id of the newer copy that replaced this card. */
    supersededBy?: string | null;
}
/**
 * Several reactors share one card and each spend can wait on dialogs, so a
 * write must keep what others stored since `base` was read.
 */
export declare function mergeReactionWindowState(latest: ReactionWindowState, base: ReactionWindowState, next: ReactionWindowState): ReactionWindowState;
/** Result of a reaction phase (mitigation + who already spent). */
export interface ReactionPhaseResult {
    mitigation: DefenderReactionMitigation;
    eventId: string;
    spentActorIds: string[];
    used: Array<{
        actorId: string;
        actorName: string;
        powerId: string;
        powerName: string;
    }>;
}
/**
 * Hover text for a Reaction Window button: effect/description, not the name again.
 * Evade-only “would prevent the hit” is appended when relevant.
 */
export declare function reactionPowerHoverTip(power: any, evadeOk: boolean | null): string;
/**
 * Post an interactive Reaction Window for one phase and wait until it is closed.
 *
 * - `defender`: call after the attack Roll (before damage dialog).
 * - `others` / `opportunity`: call after the attack fully resolves; each
 *   Use/Decline reposts a fresh summary at the bottom of chat.
 */
export declare function runInteractiveReactionWindow(params: {
    defender: Actor;
    attacker: Actor;
    combat: Combat | null;
    rawDamage: number;
    attackTotal?: number | null;
    evadeTn?: number | null;
    hit: boolean;
    damageMessageId?: string | null;
    /** Defaults to `defender` for backward compatibility. */
    phase?: ReactionWindowPhase;
    /** Carry over from a prior phase of the same attack event. */
    eventId?: string;
    spentActorIds?: string[];
    used?: ReactionWindowState['used'];
    priorMitigation?: DefenderReactionMitigation;
    /**
     * When true and nobody can act, skip posting a chat card.
     * Default for empty defender/ally windows: also silent — grayed-only Evade /
     * "no eligible powers" cards are noise when nothing useful can be spent.
     */
    silentIfEmpty?: boolean;
    /** Threatened Ranged: token ids that may spend a Reaction vs the shooter. */
    opportunityEnemyTokenIds?: string[] | null;
    /** Hide Counterattack buttons (nested reaction-counterattack resolution). */
    suppressCounterattack?: boolean;
    /** Full Parry this attack — enables Parry + Weapon Damage / Attack Reflection. */
    hasParryThisHit?: boolean;
    spellFullyCountered?: boolean;
    parryDelivery?: 'martial' | 'spell' | null;
    multiTarget?: boolean;
    spellPowerDamageDice?: number;
    attackType?: 'melee' | 'ranged' | null;
    isAoE?: boolean;
    /** When false, hide Dive for Cover even on AoE (e.g. Autofire). */
    allowDiveForCover?: boolean;
    /** Threat Zone entry (after arrival) or exit (before departure). */
    movementThreat?: 'entry' | 'exit' | null;
}): Promise<ReactionPhaseResult>;
export declare function registerReactionWindowChatHandlers(): void;
//# sourceMappingURL=reaction-window-chat.d.ts.map