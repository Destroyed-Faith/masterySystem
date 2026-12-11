/**
 * Reaction trigger eligibility — when a reaction button may appear / stay enabled.
 *
 * Predicates are based on templateId / subfamily / mechanics shape (not free-text
 * trigger strings). Used by the Reaction Window card filters.
 */

import { resolvePowerMechanics } from '../utils/power-mechanics.js';
import { buildActorMechanicsBreakdown } from '../utils/power-mechanics.js';
import { parseArtifactWeaponRangeMeters } from '../utils/artifact-rules.js';
import { resolveEquippedWeaponForAttackType } from '../utils/unarmed-fallback.js';
import { isBasicReactionItem } from './basic-combat.js';
import { isAllyReactionPower, isThreatenedDeclarationLegalReaction } from './defender-reactions.js';
import {
  isReflectionReaction,
  isRiposteReaction,
  reactionMayRepeatThisRound,
} from './reaction-kind.js';
import { getPrimaryTokenForActor } from '../utils/mechanics-adjacency.js';
import { distanceBetweenTokensMeters } from './threatened-ranged.js';
import { currentMeleeReachMeters } from './threat-zone.js';
import { attackReflectionUsesRemaining, canSpendAttackReflectionUse } from './attack-reflection.js';

export { reactionMayRepeatThisRound } from './reaction-kind.js';

/** Shared with the Reaction Window chat card. */
export type ReactionWindowPhase = 'defender' | 'allies' | 'others' | 'opportunity';

export interface ReactionTriggerContext {
  phase: ReactionWindowPhase;
  hit: boolean;
  attackTotal?: number | null;
  evadeTn?: number | null;
  attackType?: 'melee' | 'ranged' | null;
  /** Distance defender ↔ attacker in meters (null if unknown). */
  rangeToAttackerM?: number | null;
  /** Ally's distance to defender (ally role only). */
  allyDistanceM?: number | null;
  hasPassiveDR?: boolean;
  hasPassivePhasing?: boolean;
  /** Fully Parried Martial attack (Parry + Weapon Damage / matching Reflection). */
  hasParryThisHit?: boolean;
  /** Fully Countered Spell. Opens Attack Reflection for Spell Parry only. */
  spellFullyCountered?: boolean;
  /** Which Parry delivery produced the full stop. */
  parryDelivery?: 'martial' | 'spell' | null;
  /** Split, Autofire, or any effect that is not a single direct target. */
  multiTarget?: boolean;
  /** Actual HP was lost from this damage instance (Overload). */
  hpLost?: boolean;
  /** Ongoing/status application surface (Cleanse) — not the attack window. */
  statusSurface?: boolean;
  isAoE?: boolean;
  /** When false, Dive for Cover is hidden even if `isAoE` (e.g. Autofire). */
  allowDiveForCover?: boolean;
  suppressCounterattack?: boolean;
  /** Set when this window is a Threat Zone entry or exit, not an attack. */
  movementThreat?: 'entry' | 'exit' | null;
  /**
   * Whether the reactor can make a Basic Attack that reaches the triggering
   * creature (melee reach or equipped ranged weapon). `null` = unknown
   * (distance/tokens missing) — Counterattack stays available.
   */
  canReachAttackerWithBasicAttack?: boolean | null;
  /** Reactor for per-Combat caps (Attack Reflection). */
  reactor?: Actor | null;
  combat?: Combat | null;
}

export interface ReactionEligibility {
  shown: boolean;
  enabled: boolean;
  reason?: string;
}

function mechanicsOf(item: any): ReturnType<typeof resolvePowerMechanics> {
  if (item?.mechanics && typeof item.mechanics === 'object') {
    return item.mechanics as ReturnType<typeof resolvePowerMechanics>;
  }
  return resolvePowerMechanics(item);
}

function templateIdOf(item: any): string {
  return String(item?.system?.templateId ?? '').toLowerCase();
}

function subfamilyOf(item: any): string {
  return String(item?.system?.subfamily ?? '').toLowerCase();
}

/** A reaction whose only combat effect is an Evade bonus (e.g. Reaction: Evade). */
export function isEvadeOnlyReaction(item: any): boolean {
  if (item?.basicReaction) return false;
  const mech = mechanicsOf(item);
  const ev = Math.max(0, Math.floor(Number(mech?.evade) || 0));
  if (ev <= 0) return false;
  const armor = Math.max(0, Math.floor(Number(mech?.armor) || 0));
  const dr = Math.max(0, Math.floor(Number(mech?.damageReductionPct) || 0));
  if (armor > 0 || dr > 0) return false;
  return true;
}

/** True when the reaction's only / primary defensive effect is Armor (hit/damage). */
export function isArmorAxisReaction(item: any): boolean {
  if (item?.basicReaction === 'guard') return true;
  const tid = templateIdOf(item);
  if (tid === 'reaction-armor' || tid === 'reaction-armor-temp-hp') return true;
  if (tid === 'reaction-ally-armor') return true;
  const mech = mechanicsOf(item);
  const armor = Math.max(0, Math.floor(Number(mech?.armor) || 0));
  const evade = Math.max(0, Math.floor(Number(mech?.evade) || 0));
  const dr = Math.max(0, Math.floor(Number(mech?.damageReductionPct) || 0));
  const temp = String(mech?.tempHP ?? '').trim();
  if (armor > 0 && evade <= 0 && dr <= 0 && !temp) return true;
  return false;
}

/** Damage-buffer reactions that need a hit / incoming damage (Temp HP, Armor+Temp, DR). */
export function isDamageTriggerReaction(item: any): boolean {
  const tid = templateIdOf(item);
  if (
    tid === 'reaction-temp-hp' ||
    tid === 'reaction-armor-temp-hp' ||
    tid === 'reaction-ally-temp-hp' ||
    tid === 'reaction-damage-reduction'
  ) {
    return true;
  }
  const mech = mechanicsOf(item);
  const temp = String(mech?.tempHP ?? '').trim();
  const dr = Math.max(0, Math.floor(Number(mech?.damageReductionPct) || 0));
  const armor = Math.max(0, Math.floor(Number(mech?.armor) || 0));
  const evade = Math.max(0, Math.floor(Number(mech?.evade) || 0));
  if ((temp || dr > 0) && evade <= 0) return true;
  if (armor > 0 && temp) return true;
  return false;
}

export function isCounterDamageReaction(item: any): boolean {
  const tid = templateIdOf(item);
  if (tid.includes('riposte') || tid.includes('reflection') || subfamilyOf(item) === 'parry') {
    return false;
  }
  if (
    tid === 'reaction-counter-damage' ||
    tid === 'reaction-counter-damage-push' ||
    tid === 'reaction-counter-damage-pull'
  ) return true;
  if (subfamilyOf(item) === 'counter') return true;
  const flat = String(mechanicsOf(item)?.damageRider?.flat ?? '');
  return /d8/i.test(flat);
}

export function isSpecialIncreaseReaction(item: any): boolean {
  const tid = templateIdOf(item);
  if (tid === 'reaction-special-increase') return true;
  const mod = mechanicsOf(item)?.modifySpecial as any;
  return mod?.mode === 'increaseExisting' && mod?.type === 'chosen';
}

export function isRepositionReaction(item: any): boolean {
  const tid = templateIdOf(item);
  if (tid === 'reaction-reposition') return true;
  if (tid === 'reaction-repositioning-intercept') return true;
  return (Number(mechanicsOf(item)?.movementBonus) || 0) > 0 && subfamilyOf(item).includes('reposition');
}

export function isGhostSlipReaction(item: any): boolean {
  const tid = templateIdOf(item);
  if (tid === 'reaction-phasing') return true;
  return !!mechanicsOf(item)?.phasing?.reactionSingleHit;
}

export function isCleanseReaction(item: any): boolean {
  const tid = templateIdOf(item);
  if (tid === 'reaction-reactive-cleanse') return true;
  return subfamilyOf(item) === 'cleanse';
}

export function isOverloadReaction(item: any): boolean {
  const tid = templateIdOf(item);
  if (tid === 'reaction-reactive-overload') return true;
  return subfamilyOf(item) === 'absorption';
}

export function isAbsorptionSurgeReaction(item: any): boolean {
  return templateIdOf(item) === 'reaction-absorption-surge';
}

export function isParryFollowUpReaction(item: any): boolean {
  const tid = templateIdOf(item);
  if (tid === 'reaction-riposte' || tid === 'reaction-parry-reflection') return true;
  return subfamilyOf(item) === 'parry';
}

export function isInterposeReaction(item: any): boolean {
  return item?.basicReaction === 'interpose' || String(item?.id || '') === 'basic-reaction-interpose';
}

export function actorHasPassiveDR(actor: any): boolean {
  if (!actor) return false;
  try {
    // A4: prefer already-derived breakdown / sheet DR. Avoid full prepareDerivedData.
    const stored = actor?.system?.derived?.mechanicsBreakdown;
    if (stored?.damageReductionPct?.passive) {
      const passiveStored = stored.damageReductionPct.passive.reduce(
        (s: number, r: any) => s + (r.value || 0),
        0,
      );
      if (passiveStored > 0) return true;
      const storedTotal = Math.max(0, Math.floor(Number(stored.totals?.damageReductionPct) || 0));
      if (storedTotal > 0) return true;
    }
    const sheetDr = Math.max(0, Math.floor(Number(actor.system?.combat?.damageReductionPct) || 0));
    if (sheetDr > 0) return true;
    // Fixtures / unprepared actors: one lightweight collect+aggregate (no prepareDerivedData).
    const bd = buildActorMechanicsBreakdown(actor);
    const passiveBase = bd.damageReductionPct.passive.reduce(
      (s: number, r: any) => s + (r.value || 0),
      0,
    );
    const total = Math.max(0, Math.floor(Number(bd.totals?.damageReductionPct) || 0));
    return passiveBase > 0 || total > 0;
  } catch {
    return false;
  }
}

export function actorHasPassivePhasing(actor: any): boolean {
  if (!actor) return false;
  try {
    const items = actor.items;
    if (!items) return false;
    for (const item of items) {
      if (item?.type !== 'power') continue;
      const sys = item.system as any;
      if (sys?.powerType !== 'passive' && sys?.equipped === false) continue;
      const mech = resolvePowerMechanics(item);
      if (mech?.phasing) return true;
      const tid = String(sys?.templateId ?? '').toLowerCase();
      if (tid.includes('phasing') || tid.includes('ghost-slip')) return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

/** Meters between two actors' primary tokens, or null. */
export function distanceBetweenActorsMeters(a: Actor | null | undefined, b: Actor | null | undefined): number | null {
  if (!a || !b) return null;
  try {
    const ta = getPrimaryTokenForActor(a);
    const tb = getPrimaryTokenForActor(b);
    if (!ta || !tb) return null;
    const d = distanceBetweenTokensMeters(ta, tb);
    return Number.isFinite(d) ? d : null;
  } catch {
    return null;
  }
}

function collectActorItems(actor: any): any[] {
  if (!actor?.items) return [];
  const items = actor.items;
  if (Array.isArray(items)) return items;
  if (items instanceof Map) return Array.from(items.values());
  if (typeof items.values === 'function') return Array.from(items.values());
  if (typeof items[Symbol.iterator] === 'function') return [...items];
  return [];
}

/**
 * True when `actor` can land a Basic Attack on a creature `rangeM` meters away:
 * melee reach (unarmed / Reach weapon / stones), or an equipped ranged weapon
 * whose range covers the gap. Returns `null` when distance is unknown.
 */
export function actorCanReachWithBasicAttack(
  actor: any,
  rangeM: number | null | undefined,
): boolean | null {
  if (rangeM == null || !Number.isFinite(Number(rangeM))) return null;
  const dist = Math.max(0, Number(rangeM));
  const meleeReach = Math.max(0, Number(currentMeleeReachMeters(actor)) || 0);
  if (dist <= meleeReach + 0.05) return true;

  try {
    const items = collectActorItems(actor);
    const ranged = resolveEquippedWeaponForAttackType(items, 'ranged', actor);
    if (!ranged || ranged?.system?.__virtualUnarmed) return false;
    if (String(ranged.system?.weaponType || '').toLowerCase() !== 'ranged') return false;
    const parsed = parseArtifactWeaponRangeMeters(ranged.system?.range);
    // Authored metre value, else the catalog default for a ranged armament.
    const weaponRange = parsed != null && parsed > 0 ? parsed : 24;
    return dist <= weaponRange + 0.05;
  } catch {
    return false;
  }
}

/**
 * Evaluate whether a reaction should appear (and be clickable) for this context.
 */
export function evaluateReactionEligibility(power: any, ctx: ReactionTriggerContext): ReactionEligibility {
  const phase = ctx.phase ?? 'defender';
  const tid = templateIdOf(power);
  const basic = String(power?.basicReaction || '');

  // Retired Basic Guard / Evade and v0.9.9.6-retired catalogue Powers.
  if (basic === 'guard' || basic === 'evade') {
    return { shown: false, enabled: false, reason: 'No Basic Guard or Evade (Core v0.9.9.6)' };
  }
  if (power?.flags?.['mastery-system']?.v0996Retired === true) {
    return { shown: false, enabled: false, reason: 'Retired (v0.9.9.6) — free swap pending GM review' };
  }

  // Wrong surface: Cleanse / Overload never belong on the attack reaction card.
  if (isCleanseReaction(power) && !ctx.statusSurface) {
    return { shown: false, enabled: false, reason: 'Cleanse uses the status / effect surface' };
  }
  if (isOverloadReaction(power) && !ctx.hpLost) {
    return { shown: false, enabled: false, reason: 'Overload triggers after actual HP loss' };
  }
  if (isAbsorptionSurgeReaction(power)) {
    return { shown: false, enabled: false, reason: 'Absorption Surge triggers after an Absorption-triggering Scar' };
  }

  // Parry follow-ups: Weapon Damage is martial melee only. Reflection matches delivery.
  if (isParryFollowUpReaction(power)) {
    if (phase !== 'defender') {
      return { shown: false, enabled: false, reason: 'Parry follow-ups are defender reactions' };
    }
    // R3: same predicates as spend (`isRiposteReaction` / `isReflectionReaction`).
    const riposte = isRiposteReaction(power);
    const reflection = isReflectionReaction(power);
    const martialFull = !!ctx.hasParryThisHit && ctx.parryDelivery !== 'spell' && !ctx.spellFullyCountered;
    const spellFull = !!ctx.spellFullyCountered && ctx.parryDelivery !== 'martial';
    if (riposte && !reflection) {
      if (!martialFull || ctx.attackType === 'ranged' || ctx.isAoE || ctx.multiTarget) {
        return {
          shown: false,
          enabled: false,
          reason: 'Parry + Weapon Damage requires a Fully Parried direct melee Attack',
        };
      }
    } else if (reflection && !riposte) {
      if (ctx.isAoE || ctx.multiTarget) {
        return { shown: false, enabled: false, reason: 'Attack Reflection requires a direct single-target effect' };
      }
      const matching = (martialFull && ctx.parryDelivery !== 'spell') || (spellFull && ctx.parryDelivery === 'spell');
      if (!matching) {
        return {
          shown: false,
          enabled: false,
          reason: 'Attack Reflection requires a matching Fully Parried or Fully Countered delivery',
        };
      }
      const reactor = ctx.reactor ?? null;
      const combat = ctx.combat ?? (((globalThis as any).game?.combat ?? null) as Combat | null);
      if (reactor && !canSpendAttackReflectionUse(reactor, combat)) {
        return {
          shown: false,
          enabled: false,
          reason: 'No Attack Reflection uses remaining this Combat',
        };
      }
    } else if (!martialFull && !spellFull) {
      return { shown: false, enabled: false, reason: 'Requires a Full Parry on this attack' };
    }
  }

  // Repositioning Intercept — out of scope for auto-retarget; hide from window.
  if (tid === 'reaction-repositioning-intercept') {
    return { shown: false, enabled: false, reason: 'Intercept retarget is resolved at the table' };
  }

  // Retired synthetic OA — Rules: no universal Opportunity Attack.
  if (String(power?.id || '') === 'basic-reaction-opportunity-attack') {
    return { shown: false, enabled: false, reason: 'No universal Opportunity Attack' };
  }

  // Phase role filters (coarse).
  if (phase === 'defender') {
    if (isAllyReactionPower(power) || isInterposeReaction(power)) {
      return { shown: false, enabled: false, reason: 'Ally reaction — wait for allies phase' };
    }
  }
  if (phase === 'allies') {
    if (!isAllyReactionPower(power) && !isInterposeReaction(power)) {
      return { shown: false, enabled: false, reason: 'Not an ally reaction' };
    }
  }
  if (ctx.movementThreat) {
    const blob = `${tid} ${subfamilyOf(power)} ${String(power?.system?.trigger || '')} ${String(power?.name || '')}`.toLowerCase();
    const movementLegal = /movement|enter|leave|threat|reposition/.test(blob);
    const retiredUniversal = String(power?.id || '') === 'basic-reaction-opportunity-attack';
    if (!movementLegal || retiredUniversal) {
      return { shown: false, enabled: false, reason: 'Not a Movement Reaction for this Threat Zone' };
    }
  }
  const threatenedWindow = !ctx.movementThreat && (phase === 'others' || phase === 'opportunity');
  if (threatenedWindow) {
    // Threatened Ranged opens at DECLARATION — the reactor was not hit,
    // targeted, or damaged, so hit-trigger reactions are illegal here.
    if (!isThreatenedDeclarationLegalReaction(power)) {
      return {
        shown: false,
        enabled: false,
        reason: 'Threatened Ranged (declaration) — hit/target-triggered reactions are not legal here',
      };
    }
  }

  // Miss: no Armor / damage-buffer / counterattack / counter-damage / Evade.
  // Evade is decided against the finalized attack total — a miss cannot be
  // "un-missed", so showing Evade only clutters the window.
  // Threatened Ranged reactors were not the attack target — miss/hit of the
  // original strike does not gate their offensive reactions vs the shooter.
  if (!ctx.hit && !threatenedWindow) {
    if (basic === 'guard' || isArmorAxisReaction(power) || isDamageTriggerReaction(power)) {
      return { shown: false, enabled: false, reason: 'Attack missed — nothing to absorb' };
    }
    if (isEvadeOnlyReaction(power)) {
      return { shown: false, enabled: false, reason: 'Attack already missed — Evade will not change that' };
    }
    if (basic === 'counterattack') {
      return { shown: false, enabled: false, reason: 'Counterattack requires a hit' };
    }
    if (isCounterDamageReaction(power) || isSpecialIncreaseReaction(power)) {
      return { shown: false, enabled: false, reason: 'Requires a hit within 2 m' };
    }
    if (isGhostSlipReaction(power)) {
      return { shown: false, enabled: false, reason: 'Ghost Slip requires a hit' };
    }
  }

  // Actives v0.9.9.6: no automatic Basic Attack, so the legacy Basic
  // Counterattack / Opportunity Attack (which spawned one) is never offered.
  if (basic === 'counterattack') {
    return { shown: false, enabled: false, reason: 'No Basic Attack (Actives v0.9.9.6)' };
  }

  // Nested counterattack windows.
  if (ctx.suppressCounterattack && basic === 'counterattack') {
    return { shown: false, enabled: false, reason: 'Counterattack already in progress' };
  }

  // Basic Counterattack is a Basic Attack — hide when the reactor cannot reach
  // the triggering creature (no melee reach, no equipped ranged weapon in range).
  if (basic === 'counterattack' && ctx.canReachAttackerWithBasicAttack === false) {
    return {
      shown: false,
      enabled: false,
      reason: 'No Basic Attack reaches the triggering creature (melee reach or ranged weapon)',
    };
  }

  // Dive for Cover — AoE hits only (not Autofire / non-area).
  if (basic === 'dive-for-cover') {
    if (!ctx.isAoE || ctx.allowDiveForCover === false) {
      return { shown: false, enabled: false, reason: 'Dive for Cover requires an AoE hit' };
    }
    if (phase !== 'defender') {
      return { shown: false, enabled: false, reason: 'Dive for Cover is a defender reaction' };
    }
    if (!ctx.hit) {
      return { shown: false, enabled: false, reason: 'Dive for Cover requires a hit' };
    }
  }

  // DR reaction needs Passive / sheet DR.
  if (tid === 'reaction-damage-reduction' || (Number(mechanicsOf(power)?.damageReductionPct) || 0) > 0) {
    if (ctx.hasPassiveDR === false) {
      return { shown: false, enabled: false, reason: 'Needs Passive / sheet Damage Reduction' };
    }
  }

  // Ghost Slip needs Passive Phasing + hit.
  if (isGhostSlipReaction(power)) {
    if (!ctx.hasPassivePhasing) {
      return { shown: false, enabled: false, reason: 'Needs Passive Phasing' };
    }
    if (phase !== 'defender') {
      return { shown: false, enabled: false, reason: 'Ghost Slip is a defender reaction' };
    }
  }

  // Counter damage / special increase: hit + ≤2 m.
  if (isCounterDamageReaction(power) || isSpecialIncreaseReaction(power)) {
    const range = ctx.rangeToAttackerM;
    if (range != null && range > 2.05) {
      return { shown: false, enabled: false, reason: 'Triggering creature must be within 2 m' };
    }
  }

  // Interpose: ally within 2 m.
  if (isInterposeReaction(power)) {
    const d = ctx.allyDistanceM;
    if (d != null && d > 2.05) {
      return { shown: false, enabled: false, reason: 'Interpose requires ally within 2 m' };
    }
    if (phase !== 'allies') {
      return { shown: false, enabled: false, reason: 'Interpose is an ally reaction' };
    }
  }

  // Empty level shells (L1–3 DR/Phasing/etc. with no mechanics).
  const mech = mechanicsOf(power);
  const tidEmpty =
    (tid === 'reaction-damage-reduction' || tid === 'reaction-phasing' || tid === 'reaction-special-increase') &&
    !mech?.armor &&
    !mech?.evade &&
    !mech?.tempHP &&
    !mech?.damageReductionPct &&
    !mech?.damageRider &&
    !mech?.phasing &&
    !mech?.modifySpecial &&
    !mech?.initiativeGain &&
    !mech?.movementBonus;
  if (tidEmpty && !isBasicReactionItem(power)) {
    return { shown: false, enabled: false, reason: 'No effect at this power level' };
  }

  return { shown: true, enabled: true };
}

/** Build a context snapshot for filtering a reaction window card. */
export function buildReactionTriggerContext(params: {
  phase: ReactionWindowPhase;
  hit: boolean;
  attackTotal?: number | null;
  evadeTn?: number | null;
  defender?: Actor | null;
  attacker?: Actor | null;
  allyDistanceM?: number | null;
  suppressCounterattack?: boolean;
  hasParryThisHit?: boolean;
  spellFullyCountered?: boolean;
  parryDelivery?: 'martial' | 'spell' | null;
  multiTarget?: boolean;
  hpLost?: boolean;
  statusSurface?: boolean;
  isAoE?: boolean;
  allowDiveForCover?: boolean;
  attackType?: 'melee' | 'ranged' | null;
  movementThreat?: 'entry' | 'exit' | null;
  reactor?: Actor | null;
  combat?: Combat | null;
}): ReactionTriggerContext {
  const defender = params.defender ?? null;
  const attacker = params.attacker ?? null;
  const rangeToAttackerM = distanceBetweenActorsMeters(defender as any, attacker as any);
  return {
    phase: params.phase,
    hit: !!params.hit,
    attackTotal: params.attackTotal ?? null,
    evadeTn: params.evadeTn ?? null,
    attackType: params.attackType ?? null,
    rangeToAttackerM,
    allyDistanceM: params.allyDistanceM ?? null,
    hasPassiveDR: defender ? actorHasPassiveDR(defender) : undefined,
    hasPassivePhasing: defender ? actorHasPassivePhasing(defender) : undefined,
    hasParryThisHit: !!params.hasParryThisHit,
    spellFullyCountered: !!params.spellFullyCountered,
    parryDelivery: params.parryDelivery ?? null,
    multiTarget: !!params.multiTarget,
    hpLost: !!params.hpLost,
    statusSurface: !!params.statusSurface,
    isAoE: !!params.isAoE,
    allowDiveForCover: params.allowDiveForCover,
    movementThreat: params.movementThreat ?? null,
    suppressCounterattack: !!params.suppressCounterattack,
    canReachAttackerWithBasicAttack: defender
      ? actorCanReachWithBasicAttack(defender, rangeToAttackerM)
      : null,
    reactor: params.reactor ?? defender,
    combat: params.combat ?? (((globalThis as any).game?.combat ?? null) as Combat | null),
  };
}
