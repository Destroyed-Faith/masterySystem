/**
 * Attack Executor
 * Creates melee/ranged attack chat cards with proper flags for the roll handler
 */

import type { RadialCombatOption } from "../token-radial-menu";
import { getAttackAttributeForPowerTreeOrSchool } from "../utils/power-roll-attribute.js";
import { normalizeArtifactAttackAttribute } from "../utils/artifact-node-options.js";
import { resolveEquippedWeaponForAttackType } from "../utils/equipment-modifiers.js";
import { artifactToVirtualWeapon, createVirtualUnarmedWeapon, isVirtualUnarmedWeapon } from "../utils/unarmed-fallback.js";
import {
  evaluateThreatenedRanged,
  evaluateThreatenedSpellcasting,
} from "./threatened-ranged.js";
import { npcMaxRangeM, rangeTextFromMax } from "../utils/range-bands.js";
import {
  formatNpcAttackSpecialsLine,
  getNpcAttackByIndex,
  npcAttackDiceCount,
  npcAttackExplodesOnCrit,
  npcAttackKeepDice,
  npcDamageDiceFormula
} from "../utils/npc-attack-model.js";
import { resolvePowerMechanics } from "../utils/power-mechanics.js";
import { parseD8Count } from "../utils/dice-formula.js";
import {
  mergeWeaponSpecialsIntoSnapshot,
  parkWeaponSpecialsForRaises,
  weaponSpecialEntries,
} from "../utils/weapon-specials.js";
import { RAISE_INCREMENT } from "../utils/constants.js";
import { splitTargetsForPowerLevel } from "./split-attack-targets.js";
import { userMayUpdateChatMessage } from "../chat/chat-message-permission.js";
import { getRulesMasteryRank } from "../utils/mastery-rank-sync.js";
import { castingBaseTnForPowerLevel, mentalFinalTnSurchargeForTemplate } from "./spell-roll-handler.js";
import { artifactLevelToTemplateRank } from "../utils/artifact-spell-pick.js";
import {
  getTargetEvade,
  getTargetSpellResistance,
  spellResistanceAfterPenetration,
} from "./target-defenses.js";
import { ENCOUNTER_SOCKET } from "./combat-permissions.js";
import {
  isDamageTransferPower,
  isDamageTransferTemplateId,
  isSpecialOnlyTemplateId,
  spellFocusDamageApplies,
} from "./damage-transfer.js";
import { totalAvailableSharedFreeRaises } from "./shared-free-raises.js";

export {
  getTargetEvade,
  getTargetSpellResistance,
  spellResistanceAfterPenetration,
} from "./target-defenses.js";
import { listActorSpellFocusSources } from "../utils/artifact-base-values.js";
import {
  buildAvailableRaiseOptions,
  computeRaiseTns,
  formatHitBreakdown,
  loadPowerSnapshotForArtifactOption,
  loadPowerSnapshotForItem,
  snapshotToDamageFormula,
  snapshotToSpecialStrings,
  type PowerSnapshot,
  type RaiseOption,
} from "./raise-resolution.js";

/** Bookkeeping for a single strike of a Split Attack. */
interface SplitContext {
  splitPairId: string;
  /** 1-based strike number. */
  splitIndex: number;
  /** Number of chosen targets (= strikes) for this Power use. */
  splitTotal: number;
  /** This strike's share of the attack pool (recomputed on Strike 1). */
  attributePool: number;
  sharedRaisePlan?: string;
  sharedRaiseSlots?: string;
  sharedRaiseFree?: string;
  sharedRaiseTn?: string;
}

export { splitTargetsForPowerLevel };

/** Maximum different targets for this Split Attack option (NPC rows: 2 unless stated). */
export function splitAttackMaxTargets(option: RadialCombatOption): number {
  const explicit = Math.floor(Number((option as any).splitTargets ?? (option as any).npcSplitTargets) || 0);
  if (explicit >= 2) return Math.min(4, explicit);
  if (option.source === 'npc-attack') return 2;
  const pl = (option as any).artifactPowerTemplateId
    ? Number(artifactLevelToTemplateRank((option as any).artifactRowLevel || 1))
    : Number((option.item?.system as any)?.level ?? (option.item?.system as any)?.rank ?? 0);
  return pl > 0 ? splitTargetsForPowerLevel(pl) : 2;
}

/** Divide one attack pool across N strikes; earlier strikes take the remainder. No MR floor. */
export function divideSplitAttackPoolN(total: number, parts: number): number[] {
  const n = Math.max(0, Math.floor(Number(total) || 0));
  const k = Math.max(1, Math.floor(Number(parts) || 1));
  const base = Math.floor(n / k);
  const extra = n - base * k;
  return Array.from({ length: k }, (_, i) => base + (i < extra ? 1 : 0));
}

/** Split one attack pool across two strikes. */
export function divideSplitAttackPool(total: number): { first: number; second: number } {
  const [first = 0, second = 0] = divideSplitAttackPoolN(total, 2);
  return { first, second };
}

/** Later strikes wait until the previous strike finishes — keyed by splitPairId. */
interface PendingSplitStrikes {
  attackerTokenId: string;
  attackType: 'melee' | 'ranged';
  option: RadialCombatOption;
  /** Every chosen target in strike order (index 0 = Strike 1). */
  targetTokenIds: string[];
  /** Pool per strike, filled when Strike 1 computes the base pool. */
  pools: number[];
  /** Next strike to post (1-based). */
  nextIndex: number;
  sharedRaisePlan?: string;
  sharedRaiseSlots?: string;
  sharedRaiseFree?: string;
  sharedRaiseTn?: string;
}

/** Combatants other than the attacker (deduplicated). */
export function listSplitSecondTargetIds(tokenIds: readonly string[], attackerTokenId: string): string[] {
  const attacker = String(attackerTokenId || '');
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tokenIds) {
    const id = String(raw || '').trim();
    if (!id || id === attacker || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export function rememberSplitSharedRaises(
  pairId: string,
  raises: { plan?: string; slots?: string; free?: string; tn?: string },
): void {
  const pending = pendingSplitStrikes.get(String(pairId || ''));
  if (!pending) return;
  pending.sharedRaisePlan = String(raises.plan ?? '[]');
  pending.sharedRaiseSlots = String(raises.slots ?? '0');
  pending.sharedRaiseFree = String(raises.free ?? '0');
  pending.sharedRaiseTn = String(raises.tn ?? '');
}

/** Next queued strike of a Split Attack (target + pool), or null when none is left. */
export function peekPendingSplit(pairId: string): {
  targetTokenId: string;
  secondPool: number;
  nextIndex: number;
  splitTotal: number;
  sharedRaisePlan?: string;
} | null {
  const pending = pendingSplitStrikes.get(String(pairId || ''));
  if (!pending) return null;
  const i = pending.nextIndex - 1;
  return {
    targetTokenId: pending.targetTokenIds[i] ?? '',
    secondPool: pending.pools[i] ?? 0,
    nextIndex: pending.nextIndex,
    splitTotal: pending.targetTokenIds.length,
    sharedRaisePlan: pending.sharedRaisePlan,
  };
}

type SplitSecondTargetFn = (
  attackerToken: any,
  primaryTargetToken: any,
  option: RadialCombatOption,
  chosenTokenIds?: readonly string[],
) => Promise<string | null>;

let splitSecondTargetResolver: SplitSecondTargetFn | null = null;

/**
 * Tests and the attack card use this to choose additional Split Attack targets.
 * Called once per additional target; return null (or an already chosen id) to stop.
 */
export function setSplitSecondTargetResolver(fn: SplitSecondTargetFn | null): void {
  splitSecondTargetResolver = fn;
}

async function promptSplitAdditionalTarget(
  attackerToken: any,
  chosenTokenIds: readonly string[],
  strikeNumber: number,
  maxTargets: number,
): Promise<string | null> {
  const Dialog = (globalThis as any).Dialog;
  const combatants = (globalThis as any).game?.combat?.combatants;
  const list = typeof combatants?.values === 'function' ? Array.from(combatants.values()) : [];
  const chosen = new Set(chosenTokenIds.map(String));
  const choices = list.filter((c: any) => {
    const id = String(c?.token?.id || '');
    return listSplitSecondTargetIds([id], String(attackerToken?.id || '')).length > 0 && !chosen.has(id);
  });
  if (!Dialog?.wait || choices.length < 1) return null;
  const buttons: Record<string, { label: string; callback: () => string | null }> = {};
  choices.forEach((c: any, i: number) => {
    const id = String(c.token.id);
    buttons[`t${i}`] = { label: String(c.name || c.token.name || id), callback: () => id };
  });
  buttons.done = {
    label: chosen.size <= 1 ? 'No further target' : 'No more targets',
    callback: () => null,
  };
  try {
    const picked = await Dialog.wait({
      title: `Split Attack — target ${strikeNumber} of up to ${maxTargets}`,
      content:
        '<p>Choose a different target for the next strike. The Attack Pool is divided evenly between all chosen targets.</p>',
      buttons,
      default: 't0',
    });
    return picked ? String(picked) : null;
  } catch {
    return null;
  }
}

const pendingSplitStrikes = new Map<string, PendingSplitStrikes>();

/**
 * After a Split Attack strike fully resolves (hit or miss), post the next strike.
 * Safe to call more than once — each queued strike is consumed on first spawn.
 */
export async function spawnNextSplitStrikeIfPending(splitPairId: string | null | undefined): Promise<void> {
  const pairId = String(splitPairId || '').trim();
  if (!pairId) return;
  const pending = pendingSplitStrikes.get(pairId);
  if (!pending) return;
  const index = pending.nextIndex;
  const total = pending.targetTokenIds.length;
  if (index > total) {
    pendingSplitStrikes.delete(pairId);
    return;
  }
  pending.nextIndex = index + 1;
  if (pending.nextIndex > total) pendingSplitStrikes.delete(pairId);

  const targetTokenId = pending.targetTokenIds[index - 1] ?? '';
  const canvasTokens = (globalThis as any).canvas?.tokens;
  const attackerToken =
    canvasTokens?.get?.(pending.attackerTokenId) ||
    canvasTokens?.placeables?.find?.((t: any) => String(t?.id) === pending.attackerTokenId) ||
    null;
  const targetToken =
    canvasTokens?.get?.(targetTokenId) ||
    canvasTokens?.placeables?.find?.((t: any) => String(t?.id) === targetTokenId) ||
    null;
  if (!attackerToken || !targetToken) {
    console.warn(`Mastery System | Split Strike ${index}: tokens missing`, {
      pairId,
      attackerTokenId: pending.attackerTokenId,
      targetTokenId,
    });
    return;
  }

  await createAttackCard(attackerToken, targetToken, pending.option, pending.attackType, {
    splitPairId: pairId,
    splitIndex: index,
    splitTotal: total,
    attributePool: pending.pools[index - 1] ?? 0,
    sharedRaisePlan: pending.sharedRaisePlan,
    sharedRaiseSlots: pending.sharedRaiseSlots,
    sharedRaiseFree: pending.sharedRaiseFree,
    sharedRaiseTn: pending.sharedRaiseTn,
  }, null, null);
}

/** @deprecated Name from the two-strike version — posts the next queued strike. */
export const spawnSplitStrike2IfPending = spawnNextSplitStrikeIfPending;

/** One melee AoE declaration → multiple attack cards; only volleyIndex === 1 spends the attack action on roll. */
export interface MeleeBurstVolleyContext {
  volleyId: string;
  volleyIndex: number;
  volleyTotal: number;
}

/**
 * Instant AoE Attack context (Melee / Ranged AoE Attack, AoE Special Attacks).
 *
 * One shared Attack/Casting roll is compared separately against each creature's
 * Evade (or Final Spell TN for spell AoEs). One shared Power damage roll is applied
 * to every creature hit, with the full printed Special. There is NO Primary Target:
 * the attack card is anchored to one token only as the roll UI carrier (TN preview);
 * on Roll, the carrier and every other affected token are resolved equally via
 * `resolveAoeFromSharedRoll`. Instant AoE never adds Weapon Damage or Spell Focus
 * (Dragon Head Damage Breath is the Bite exception, flagged separately).
 */
export interface AoeMeleeWeaponContext {
  /**
   * Other affected tokens besides the card's roll UI carrier. Prefer
   * `affectedTokenIds` when building new call sites — the carrier is never a
   * Primary Target; every id is resolved equally.
   * @deprecated Name is historical; use with carrier id as a flat affected set.
   */
  secondaryTokenIds: string[];
  /**
   * Printed Power bonus d8 (damageRider). Informational (Crit legality / UI);
   * damage is rolled once through the damage dialog.
   */
  powerBonusDice: number;
}

/** Build Instant AoE card context from a flat affected-token list (no Primary). */
export function aoeContextFromAffectedTokenIds(
  affectedTokenIds: string[],
  powerBonusDice = 0,
): { carrierTokenId: string; aoe: AoeMeleeWeaponContext } | null {
  const ids = [...new Set((affectedTokenIds || []).map(String).filter(Boolean))];
  if (!ids.length) return null;
  return {
    carrierTokenId: ids[0]!,
    aoe: {
      secondaryTokenIds: ids.slice(1),
      powerBonusDice: Math.max(0, Math.floor(Number(powerBonusDice) || 0)),
    },
  };
}

function newSplitPairId(): string {
  try {
    if (typeof foundry !== 'undefined' && (foundry as any).utils?.randomID) {
      return (foundry as any).utils.randomID(16);
    }
  } catch {
    /* fall through */
  }
  return `split-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

/**
 * Detect whether the selected power declares a Split-Attack. The attack /
 * casting pool is split between strikes (accuracy); each successful strike
 * deals full weapon + power damage. See Split Attack Rule.
 */
function detectSplitAttack(option: RadialCombatOption): boolean {
  try {
    if (option.source === 'npc-attack') {
      return !!(option as any).npcSplitAttack;
    }
    if (option.source !== 'power' || !option.item) return false;
    const tid = String((option as any).artifactPowerTemplateId || (option.item.system as any)?.templateId || '');
    if (tid === 'active-melee-weapon-split' || tid === 'active-ranged-weapon-split') {
      return true;
    }
    const mech = resolvePowerMechanics(option.item);
    if (mech?.splitAttack === true) return true;
    const label = `${option.name || ''} ${option.item?.name || ''}`;
    return /\b(?:melee|ranged)\s+split attack\b/i.test(label);
  } catch {
    return false;
  }
}

/**
 * Safely collect items from actor (handles Collection, Array, Map)
 */
function collectActorItems(actor: any): any[] {
  if (!actor || !actor.items) return [];
  
  if (Array.isArray(actor.items)) {
    return actor.items;
  } else if (actor.items instanceof Map) {
    return Array.from(actor.items.values());
  } else if (actor.items.size !== undefined && actor.items.values) {
    // Foundry Collection-like object
    return Array.from(actor.items.values());
  }
  
  return [];
}

function attackCardEsc(text: string): string {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolveWeaponForAttack(
  items: any[],
  attackType: "melee" | "ranged",
  attacker?: any,
): any | null {
  return resolveEquippedWeaponForAttackType(items, attackType, attacker);
}

/**
 * On-hit preview for the raise panel: weapon dice + power dice as a total
 * (e.g. "9d8 total (5d8 weapon + 4d8 power), Sundered(2)"). With no weapon
 * dice (spells, unarmed flat damage) this is the plain power snapshot summary.
 */
function formatOnHitSummary(
  snapshot: PowerSnapshot,
  weaponDice: number | undefined,
  weaponName?: string,
): string {
  return formatHitBreakdown(weaponDice, snapshot.damageDice, {
    specials: snapshot.specials,
    weaponName,
  });
}

/**
 * Get attribute value from actor
 */
export function getAttributeValue(actor: any, attributeName: string): number {
  if (!actor || !actor.system) {
    console.warn('Mastery System | [ATTACK EXECUTOR] getAttributeValue: No actor or system', {
      hasActor: !!actor,
      hasSystem: !!actor?.system,
      attributeName
    });
    return 0;
  }
  const system = actor.system as any;
  const attributes = system.attributes || {};
  const attrKey = attributeName.toLowerCase();
  const attr = attributes[attrKey] || {};
  const value = attr.value ?? attr.stones ?? 0;
  
  // Debug logging
  if (value === 0 || value < 2) {
    console.warn('Mastery System | [ATTACK EXECUTOR] getAttributeValue: Low or zero value detected', {
      attributeName,
      attrKey,
      attr,
      value,
      allAttributes: Object.keys(attributes),
      attributesData: attributes
    });
  }
  
  return value;
}

/**
 * Get mastery rank from actor
 */
export function getMasteryRank(actor: any): number {
  return getRulesMasteryRank(actor);
}

/** True when the wielded weapon (real or artifact-virtual) has the Finesse innate. */
export function weaponHasFinesse(weapon: any | null): boolean {
  if (!weapon) return false;
  const sys = (weapon.system as any) || {};
  const lines: unknown[] = [];
  if (Array.isArray(sys.innateAbilities)) lines.push(...sys.innateAbilities);
  if (Array.isArray(sys.artifactWeapon?.innateAbilities)) {
    lines.push(...sys.artifactWeapon.innateAbilities);
  }
  if (sys.freeTrait) lines.push(sys.freeTrait);
  if (sys.artifactWeapon?.freeTrait) lines.push(sys.artifactWeapon.freeTrait);
  if (lines.some((a) => String(a).toLowerCase().includes("finesse"))) return true;
  const specials: unknown[] = [];
  if (Array.isArray(sys.specials)) specials.push(...sys.specials);
  if (Array.isArray(sys.artifactWeapon?.specials)) specials.push(...sys.artifactWeapon.specials);
  return specials.some((s) => {
    const id = s && typeof s === "object" ? (s as { specialId?: string }).specialId : s;
    return String(id ?? "").toLowerCase().includes("finesse");
  });
}

/**
 * Determine which attribute to use for attack rolls.
 * - Spells: casting attribute on the item / option.
 * - Weapons with Finesse (incl. artifact Free Trait): Agility for To-Hit —
 *   also for weapon-carried attack powers (Melee Single Attack, Targeted Special, …),
 *   where it beats the mastery-tree default (rules: "Attack Roll uses Agility").
 * - Powers: attribute from mastery tree / spell school (`system.tree`) via fixed list; if unknown tree, fall back to `roll.attribute`.
 * - Otherwise: Might for melee, Agility for ranged (weapon or maneuver).
 */
function attackAttributeOverrideFromWeapon(weapon: any | null): string | null {
  if (!weapon) return null;
  const sys = (weapon.system as any) || {};
  return (
    normalizeArtifactAttackAttribute(sys.attackAttribute) ||
    normalizeArtifactAttackAttribute(sys.artifactWeapon?.attackAttribute)
  );
}

function resolveWeaponForAttribute(
  actor: any,
  weapon: any | null,
  option: RadialCombatOption,
  attackType: "melee" | "ranged",
): any | null {
  if (weapon) return weapon;
  if (!actor || option.source === "npc-attack") return null;
  const items = collectActorItems(actor);
  const forcedWeaponItemId = (option as any).forcedWeaponItemId;
  if (forcedWeaponItemId) {
    const forcedItem = items.find((i: any) => i.id === forcedWeaponItemId);
    if (forcedItem?.type === "artifact") return artifactToVirtualWeapon(forcedItem);
    if (forcedItem?.type === "weapon") return forcedItem;
  }
  return resolveWeaponForAttack(items, attackType, actor);
}

export function getAttackAttribute(
  actor: any,
  weapon: any | null,
  option: RadialCombatOption,
  attackType: "melee" | "ranged"
): string {
  if (option.attackAttributeOverride === 'might' || option.attackAttributeOverride === 'agility') {
    return option.attackAttributeOverride;
  }
  const resolvedWeapon = resolveWeaponForAttribute(actor, weapon, option, attackType);
  const attributeOverride = attackAttributeOverrideFromWeapon(resolvedWeapon);
  if (option.storedAttackPool?.attribute) {
    return String(option.storedAttackPool.attribute).toLowerCase();
  }
  if (option.source === "power" && option.item) {
    const powerSystem = (option.item.system as any) || {};
    const artifactIsSpell = option.artifactIsSpell === true;
    // Active-as-Spell: casting attribute on the item beats every other signal.
    if (artifactIsSpell && option.artifactCastingAttribute) {
      return String(option.artifactCastingAttribute).toLowerCase();
    }
    if (powerSystem.isSpell && powerSystem.castingAttribute) {
      return String(powerSystem.castingAttribute).toLowerCase();
    }
    if (attributeOverride) {
      return attributeOverride;
    }
    // Non-spell attack powers are weapon-carried (they roll the equipped
    // weapon's dice), so a Finesse weapon swaps the To-Hit to Agility even
    // when the mastery tree would default to Might.
    if (!artifactIsSpell && powerSystem.isSpell !== true && weaponHasFinesse(resolvedWeapon)) {
      return "agility";
    }
    const fromTreeOrSchool = getAttackAttributeForPowerTreeOrSchool(powerSystem.tree);
    if (fromTreeOrSchool) {
      return fromTreeOrSchool;
    }
    const attr = powerSystem.roll?.attribute || powerSystem.attribute;
    if (attr) {
      return String(attr).toLowerCase();
    }
  }

  if (option.source === "npc-attack") {
    return attackType === "ranged" ? "agility" : "might";
  }

  if (attributeOverride) {
    return attributeOverride;
  }

  if (weaponHasFinesse(resolvedWeapon)) {
    return "agility";
  }

  return attackType === "ranged" ? "agility" : "might";
}

/** Queue strike 2 against a chosen token. One other combatant is a valid choice. */
export async function openSplitPair(
  attackerToken: any,
  targetToken: any,
  option: RadialCombatOption,
  attackType: 'melee' | 'ranged',
): Promise<{ pairId: string; secondTargetId: string; targetTokenIds: string[] }> {
  const pairId = newSplitPairId();
  const attackerId = String(attackerToken?.id || '');
  const targetTokenIds = [String(targetToken?.id || '')];
  const maxTargets = splitAttackMaxTargets(option);
  while (targetTokenIds.length < maxTargets) {
    const picked = splitSecondTargetResolver
      ? await splitSecondTargetResolver(attackerToken, targetToken, option, [...targetTokenIds])
      : await promptSplitAdditionalTarget(attackerToken, targetTokenIds, targetTokenIds.length + 1, maxTargets);
    const id = String(picked || '');
    // A creature may not be targeted more than once by the same Split Attack.
    if (!id || targetTokenIds.includes(id) || !listSplitSecondTargetIds([id], attackerId).length) break;
    targetTokenIds.push(id);
  }
  pendingSplitStrikes.set(pairId, {
    attackerTokenId: attackerId,
    attackType,
    option,
    targetTokenIds,
    pools: [],
    nextIndex: 2,
  });
  return { pairId, secondTargetId: targetTokenIds[1] ?? '', targetTokenIds };
}

/**
 * Create a melee or ranged attack chat card with roll button (Threatened Ranged for qualifying ranged attacks).
 */
export async function createAttackCard(
  attackerToken: any,
  targetToken: any,
  option: RadialCombatOption,
  attackType: "melee" | "ranged",
  split: SplitContext | null = null,
  burstVolley: MeleeBurstVolleyContext | null = null,
  aoeMelee: AoeMeleeWeaponContext | null = null,
): Promise<string | null> {
  // Special-only (ST or Instant AoE): no Weapon / Spell Focus / Damage Pool.
  // Instant Damage AoE keeps martial Weapon or Spell Focus on the shared pool.
  // Weave + Standard Attack Damage: carrier may be a Special-only Active — do not
  // strip equipment Damage for the Standard Attack part.
  {
    const weaveStd =
      (option as any)?.weave?.weaveUsesStandardAttackDamage === true;
    if (!weaveStd) {
      const tid = String(
        (option.item as any)?.system?.templateId ||
          (option as any).artifactPowerTemplateId ||
          '',
      );
      const specialOnly =
        (option as any).specialOnly === true ||
        isSpecialOnlyTemplateId(tid) ||
        (option.item as any)?.system?.levels?.[
          String((option.item as any)?.system?.powerLevel || 1)
        ]?.mechanics?.specialOnly === true;
      if (specialOnly) {
        option = { ...option, specialOnly: true, ignoreWeaponDamage: true };
      }
    } else {
      option = { ...option, specialOnly: false, ignoreWeaponDamage: false };
    }
  }

  // Autofire is handled before createAttackCard (chain targeting → one card
  // with autofireChainTokenIds). Do not treat it as Split-Attack.

  // Split-Attack dispatcher: when a power declares `mechanics.splitAttack`,
  // post Strike 1 only. Strike 2 waits until Strike 1 fully finishes (hit or
  // miss + damage), so the chat stays readable as one-after-another.
  if (!split && !burstVolley && !aoeMelee && detectSplitAttack(option)) {
    const opened = await openSplitPair(attackerToken, targetToken, option, attackType);
    const pairId = opened.pairId;
    await createAttackCard(attackerToken, targetToken, option, attackType, {
      splitPairId: pairId,
      splitIndex: 1,
      splitTotal: opened.targetTokenIds.length,
      attributePool: 0, // recomputed below with the real base pool.
    }, null, null);
    return null;
  }

  // Use token actor (for unlinked tokens) or base actor
  // For unlinked tokens, token.actor is a synthetic actor with delta data
  // For linked tokens, token.actor is the base actor
  const attacker = attackerToken.actor;
  const target = targetToken.actor;
  
  // For unlinked tokens, we might need to merge token delta with base actor data
  // But for now, use the token actor as-is and let the debug logs show what's happening
  const isUnlinked = attackerToken.actorLink === false;
  const baseActorId = attackerToken.actorLink ? null : (attackerToken as any).actorId;
  const baseActor = baseActorId ? (game as any).actors?.get(baseActorId) : null;
  
  // Debug: Log actor information
  if (!attacker || !target) {
    console.error('Mastery System | [ATTACK EXECUTOR] Missing actor data', {
      hasAttacker: !!attacker,
      hasTarget: !!target
    });
    return null;
  }

  // Global Limited charge (1 / Safe Haven) + Dragon Breath once/combat.
  // P0: classify / dialogs / availability first; spend ONLY after Not-a-Target
  // and cancellable Breath attribute choice so aborted declarations keep the charge.
  type PendingArtifactSpend = null | { kind: 'limited' } | { kind: 'breath' };
  let pendingArtifactSpend: PendingArtifactSpend = null;
  try {
    const optionName = String(option.name || '');
    const {
      isLimitedAttackDeclaration,
      isLimitedChargeAvailable,
      isForbiddenLimitedTemplateId,
      isLimitedPowerTemplateId,
    } = await import('./limited-charge.js');
    const templateId = String(
      (option.item as any)?.system?.templateId ||
        (option as any).artifactPowerTemplateId ||
        '',
    );
    const claimsLimited =
      (option as any).limited === true ||
      (option as any).artifactLimited === true ||
      (option.item as any)?.system?.limited === true ||
      isLimitedPowerTemplateId(templateId);
    if (claimsLimited && isForbiddenLimitedTemplateId(templateId)) {
      ui.notifications?.warn('This Power cannot be used as a Limited Attack.');
      return null;
    }
    const isLimitedDecl = isLimitedAttackDeclaration({
      limited: (option as any).limited === true,
      artifactLimited: (option as any).artifactLimited === true,
      templateId,
      item: option.item as any,
    });
    // Moonlight Judgment / Undead Tracer: Limited AoE template.
    const isMoonlightJudgment = isLimitedPowerTemplateId(templateId) && /limited-aoe/i.test(templateId);
    if (isMoonlightJudgment || isLimitedDecl) {
      if ((option as any).limitedChargeSpent === true) {
        // Same declaration recreating a card — do not spend again.
      } else if (!isLimitedChargeAvailable(attacker)) {
        ui.notifications?.warn(
          'Limited Attack: no uses remaining (1 global use per Safe Haven Rest).',
        );
        return null;
      } else {
        pendingArtifactSpend = { kind: 'limited' };
      }
      (option as any).artifactLimited = true;
      (option as any).limited = true;
      if (isMoonlightJudgment) {
        // Instant Spell AoE: no martial weapon; Spell Focus when unlocked (C07).
        (option as any).ignoreWeaponDamage = true;
      }
    } else {
      const afid = String((option as any).artifactFunctionId || '');
      const isBreath =
        afid === 'dragon-breath' ||
        option.dragonHeadBreathMode === 'damage' ||
        option.dragonHeadBreathMode === 'ruin';
      if (isBreath) {
        const { assertDragonBreathAvailable } = await import('./artifact-rest-uses.js');
        const gate = assertDragonBreathAvailable(attacker);
        if (!gate.ok) {
          ui.notifications?.warn('Breath Weapon: no Safe Haven Rest uses remaining.');
          return null;
        }
        const mode =
          option.dragonHeadBreathMode === 'damage' || option.dragonHeadBreathMode === 'ruin'
            ? option.dragonHeadBreathMode
            : null;
        if (!mode) {
          ui.notifications?.warn(
            'Breath Weapon: mode missing (expected dragonHeadBreathMode damage|ruin).',
          );
          return null;
        }
        if (mode === 'ruin') {
          option = { ...option, ignoreWeaponDamage: true, dragonHeadDamageBreath: false };
        } else {
          // Damage Breath: keep Bite on the shared Instant AoE pool.
          option = {
            ...option,
            ignoreWeaponDamage: false,
            dragonHeadDamageBreath: true,
            dragonHeadBreathMode: 'damage',
          };
        }
        pendingArtifactSpend = { kind: 'breath' };
      }
    }
  } catch (err) {
    const { isModuleLoadError } = await import('../utils/module-load-error.js');
    if (isModuleLoadError(err)) {
      console.warn('Mastery System | Artifact use gate module load failed', err);
    } else {
      console.error('Mastery System | Artifact use gate failed', err);
      ui.notifications?.error('Limited / Breath gate failed — attack cancelled.');
      return null;
    }
  }

  try {
    const { notATargetDecision, NOT_A_TARGET_FLAG } = await import('../stones/stone-combat-effects.js');
    const combatNow = (globalThis as any).game?.combat;
    const others = combatNow?.combatants
      ? Array.from(typeof combatNow.combatants.values === 'function' ? combatNow.combatants.values() : combatNow.combatants)
          .filter((c: any) => {
            const id = String(c?.actor?.id || '');
            return id && id !== String(attacker.id) && id !== String(target.id);
          }).length
      : 1;
    const decision = notATargetDecision(
      target.getFlag?.('mastery-system', NOT_A_TARGET_FLAG),
      String(attacker.id || ''),
      others,
      String(combatNow?.id || ''),
      Math.max(1, Math.floor(Number(combatNow?.round) || 1)),
    );
    if (decision.block) {
      if (decision.next) await target.setFlag?.('mastery-system', NOT_A_TARGET_FLAG, decision.next);
      ui.notifications?.warn(decision.reason || 'Not a Target.');
      return null;
    }
  } catch (err) {
    const { isModuleLoadError } = await import('../utils/module-load-error.js');
    if (isModuleLoadError(err)) {
      console.warn('Mastery System | Not a Target module load failed', err);
    } else {
      console.error('Mastery System | Not a Target check failed', err);
      ui.notifications?.error('Not a Target check failed — attack cancelled.');
      return null;
    }
  }

  // Commit Limited / Breath spend only after all abort points above.
  if (pendingArtifactSpend?.kind === 'limited') {
    const { spendLimitedCharge } = await import('./limited-charge.js');
    const spent = await spendLimitedCharge(attacker);
    if (!spent.ok) {
      ui.notifications?.warn('Limited Attack: use could not be spent.');
      return null;
    }
    (option as any).limitedChargeSpent = true;
  } else if (pendingArtifactSpend?.kind === 'breath') {
    const { spendDragonBreathUse } = await import('./artifact-rest-uses.js');
    const spent = await spendDragonBreathUse(attacker);
    if (!spent) {
      ui.notifications?.warn('Breath Weapon: use could not be spent.');
      return null;
    }
  }
  
  // Log actor item summary for diagnostics
  const items = collectActorItems(attacker);
  let weapon = resolveWeaponForAttack(items, attackType, attacker);
  // Forced weapon (e.g. an artifact natural weapon like the Dragon Head Bite):
  // build a weapon-shaped object from the artifact's `artifactWeapon` profile so
  // this attack always uses it regardless of any conventional weapon equipped.
  const forcedWeaponItemId = (option as any).forcedWeaponItemId;
  if (forcedWeaponItemId) {
    const forcedItem = items.find((i: any) => i.id === forcedWeaponItemId);
    if (forcedItem) {
      if (forcedItem.type === 'artifact') {
        // Handles both baked `artifactWeapon` blobs and damage derived live
        // from the base profile (e.g. bound general artifact weapons).
        const vw = artifactToVirtualWeapon(forcedItem);
        if (vw) weapon = vw;
      } else if (forcedItem.type === 'weapon') {
        weapon = forcedItem;
      }
    }
  }
  const isNpcAttack = (option as any).source === "npc-attack";
  const npcAttackRow = isNpcAttack
    ? getNpcAttackByIndex(
        attacker.system,
        (option as any).npcAttackIndex ?? 0,
        (option as any).npcPhaseIndex
      )
    : null;
  const isNpcActor = attacker?.type === 'npc' || attacker?.type === 'summon';
  // A weapon attack on an NPC still hits with the sheet row (index 0), not Might.
  // isNpcAttack stays false so weapon damage is not stripped.
  const sheetAttackRow =
    npcAttackRow ??
    (isNpcActor ? getNpcAttackByIndex(attacker.system, 0, null) : null);
  const poolFromNpc = sheetAttackRow
    ? npcAttackDiceCount(sheetAttackRow)
    : attacker?.type === 'npc'
      ? 6
      : 0;
  const useSheetPool = isNpcActor && (sheetAttackRow != null || attacker?.type === 'npc');

  if (isNpcAttack || option.ignoreWeaponDamage) {
    weapon = null;
  }

  if (!weapon && !isNpcAttack && !option.ignoreWeaponDamage && attackType === 'melee') {
    weapon = createVirtualUnarmedWeapon();
  }

  // Virtual unarmed has no embedded item id — omit weaponId so damage dialog uses fallback.
  let weaponId = weapon && !isVirtualUnarmedWeapon(weapon) ? weapon.id ?? null : null;
  // Determine attack attribute
  const attribute = getAttackAttribute(attacker, weapon, option, attackType);
  let attributeValue =
    option.storedAttackPool && Number(option.storedAttackPool.numDice) > 0
      ? Math.max(0, Math.floor(Number(option.storedAttackPool.numDice)))
      : useSheetPool
        ? poolFromNpc
        : getAttributeValue(attacker, attribute);
  const masteryRank = getMasteryRank(attacker);

  if (split && split.splitIndex > 1) {
    attributeValue = Math.max(0, Math.floor(Number(split.attributePool) || 0));
  } else if (split) {
    const parts = divideSplitAttackPoolN(attributeValue, split.splitTotal);
    attributeValue = parts[0] ?? 0;
    const pending = split.splitPairId ? pendingSplitStrikes.get(split.splitPairId) : undefined;
    if (pending) pending.pools = parts;
  }
  
  // Debug: Log attribute reading
  // Base TN: Evade (weapon / martial) or Casting TN from Power Level (Active-as-Spell attack)
  let targetEvadeFromActor = getTargetEvade(target, attacker);

  // Attacking does not interrupt Invisibility; ordinary Stealth hiding ends.
  const { endOrdinaryStealthOnAttack } = await import('./perception-gate.js');
  await endOrdinaryStealthOnAttack(attacker);

  try {
    const { applySurprisePriorityForAttack } = await import('./surprise.js');
    await applySurprisePriorityForAttack(attacker, target, (globalThis as any).game?.combat);
  } catch (err) {
    console.warn('Mastery System | Surprise Priority check failed', err);
  }

  // Get power info if applicable
  let selectedPowerId: string | null = null;
  let selectedPowerLevel: number | null = null;
  let selectedPowerSpecials: string[] = [];
  let selectedPowerDamage: string | null = null;

  let tnKind: 'evade' | 'casting' = 'evade';
  let castingBaseTn: number | null = null;
  /** Spell or Mental Power Base TN, before Spell Resistance. */
  let spellBaseTnValue: number | null = null;

  // AoE: one roll compared separately against each creature's Evade (martial)
  // or Final Spell TN (spell). The card's display TN is the primary/anchor
  // target; secondaries are checked independently after the roll.

  // Power Weaving: require paid Stone Ability tier; merge specials from all parts.
  // Standalone Standard Attack (SoT p. 186) reuses the same equipment-damage path
  // without requiring Power Weaving.
  let weaveFlags: Record<string, unknown> | null = null;
  try {
    const {
      weaveMetaFromOption,
      weaveFlagsFromMeta,
      isStandaloneStandardAttackOption,
    } = await import('../power-weaving/weave-radial-option.js');
    const { readPowerWeavingRound } = await import('../power-weaving/weave-round-state.js');
    const { hasPowerBeenUsedThisRound } = await import('./action-economy.js');
    const meta = weaveMetaFromOption(option);
    if (meta) {
      const combatForWeave = (globalThis as any).game?.combat ?? null;
      const live = readPowerWeavingRound(attacker, combatForWeave);
      if (!live.available) {
        ui.notifications?.warn(
          'Power Weaving is not active — pay the General Stone Ability in Preparation.',
        );
        return null;
      }
      if (meta.weavePowerItemIds.length > live.maxParts) {
        ui.notifications?.warn(
          `This weave needs ${meta.weavePowerItemIds.length} Powers; Tier ${live.tier} allows ${live.maxParts}.`,
        );
        return null;
      }
      const { STANDARD_ATTACK_PART_ID } = await import('../power-weaving/weave-types.js');
      for (const pid of meta.weavePowerItemIds) {
        if (pid === STANDARD_ATTACK_PART_ID) continue;
        if (combatForWeave && hasPowerBeenUsedThisRound(attacker, combatForWeave, pid)) {
          ui.notifications?.warn('A woven Power was already used this round.');
          return null;
        }
      }
      weaveFlags = weaveFlagsFromMeta(meta) as unknown as Record<string, unknown>;
      selectedPowerSpecials = [
        ...meta.weaveStatusSpecials,
        ...meta.weaveInstantSpecials,
      ];
    } else if (isStandaloneStandardAttackOption(option)) {
      const hint = (option as any).weave || {};
      weaveFlags = {
        weaveUsesStandardAttackDamage: true,
        weaveDelivery: hint.weaveDelivery || 'martial',
        weaveStatusSpecials: [],
        weaveInstantSpecials: [],
      };
    }
  } catch (err) {
    console.warn('Mastery System | weave declaration check failed', err);
  }

  if (option.source === 'power' && option.item) {
    // Prefer stable Power-instance keys (artifact:…:slot:N) over the whole
    // artifact item id so sibling grants stay independently usable.
    const optId = String((option as any).id || '').trim();
    selectedPowerId =
      optId.startsWith('artifact:') || optId.startsWith('artifact-weapon:')
        ? optId
        : option.item.id;
    // Weave options use id `weave:…` — track the primary power for per-round usage.
    if (String(selectedPowerId || '').startsWith('weave:')) {
      selectedPowerId = option.item.id;
    }
    const powerSystem = (option.item.system as any) || {};
    const artifactIsSpell = option.artifactIsSpell === true;
    selectedPowerLevel = option.artifactPowerTemplateId
      ? Number(artifactLevelToTemplateRank(option.artifactRowLevel || 1))
      : (powerSystem.level || null);

    // Extract specials and damage from option.powerData or embedded item system (damage-card fallback).
    if (!weaveFlags) {
      if (option.item.name) {
        const powerData = (option as any).powerData;
        if (powerData) {
          selectedPowerSpecials = powerData.specials || [];
          selectedPowerDamage = powerData.damage || null;
        }
      }
      if (selectedPowerSpecials.length === 0 && Array.isArray(powerSystem.specials)) {
        selectedPowerSpecials = [...powerSystem.specials];
      }
    }
    if (!selectedPowerDamage && powerSystem.roll?.damage != null) {
      selectedPowerDamage = String(powerSystem.roll.damage);
    }
    // Weave damage: Power Damage from the primary damage part, unless Standard Attack.
    const weaveStdDmg = weaveFlags?.weaveUsesStandardAttackDamage === true;
    if (weaveFlags && !weaveStdDmg) {
      try {
        const { loadPowerSnapshotForItem, snapshotToDamageFormula } = await import(
          './raise-resolution.js'
        );
        const loaded = await loadPowerSnapshotForItem(option.item);
        if (loaded.snapshot.damageDice > 0) {
          selectedPowerDamage = snapshotToDamageFormula(loaded.snapshot);
        }
      } catch {
        /* keep item damage */
      }
    }
    if (weaveStdDmg) {
      selectedPowerDamage = '';
      selectedPowerLevel = null;
    }

    const weaveDelivery = String(weaveFlags?.weaveDelivery || '');
    if (weaveStdDmg && weaveDelivery === 'spell') {
      // Standard Spell Attack: Base TN 4, no PL / Power Damage.
      tnKind = 'casting';
      spellBaseTnValue = 4;
      castingBaseTn = spellBaseTnValue + spellResistanceAfterPenetration(target, attacker);
    } else if (powerSystem.isSpell === true || artifactIsSpell) {
      tnKind = 'casting';
      // Spell Base TN = used Power Level × 4. Mind Probe / Mental Control add
      // printed Final TN +4 via mentalFinalTnSurchargeForTemplate.
      const usedPl = Math.max(1, Math.floor(Number(selectedPowerLevel) || 1));
      const templateId = String(powerSystem.templateId ?? '');
      spellBaseTnValue =
        castingBaseTnForPowerLevel(usedPl) + mentalFinalTnSurchargeForTemplate(templateId);
      castingBaseTn = spellBaseTnValue + spellResistanceAfterPenetration(target, attacker);
    }
  } else if (weaveFlags?.weaveUsesStandardAttackDamage === true) {
    // Weave with Standard Attack damage and no carrier power item.
    selectedPowerDamage = '';
    selectedPowerLevel = null;
    selectedPowerSpecials = [
      ...((weaveFlags.weaveStatusSpecials as string[]) || []),
      ...((weaveFlags.weaveInstantSpecials as string[]) || []),
    ];
    if (String(weaveFlags.weaveDelivery || '') === 'spell') {
      tnKind = 'casting';
      spellBaseTnValue = 4;
      castingBaseTn = spellBaseTnValue + spellResistanceAfterPenetration(target, attacker);
    }
  }

  // NPC Spell attacks: prefer printed attack PL when present, else MR stand-in.
  const npcIsSpell =
    isNpcAttack && (!!(option as any).npcIsSpell || !!npcAttackRow?.npcIsSpell);
  const npcCrit =
    isNpcAttack &&
    (npcAttackExplodesOnCrit(option as any) || npcAttackExplodesOnCrit(npcAttackRow));
  if (npcIsSpell) {
    tnKind = 'casting';
    const npcPl = Math.max(
      1,
      Math.floor(
        Number(
          (option as any).npcSpellPowerLevel
            ?? (npcAttackRow as any)?.powerLevel
            ?? (npcAttackRow as any)?.level,
        ) || masteryRank || 1,
      ),
    );
    spellBaseTnValue = castingBaseTnForPowerLevel(npcPl);
    castingBaseTn = spellBaseTnValue + spellResistanceAfterPenetration(target, attacker);
  }

  /** Normal TN for the card's anchor target — unchanged by declared raises. */
  const normalTn =
    tnKind === 'casting' && castingBaseTn != null
      ? castingBaseTn
      : targetEvadeFromActor;
  const baseEvade = normalTn;

  let raiseContext: {
    masteryRank: number;
    isSpell: boolean;
    baseSnapshot: PowerSnapshot;
    raiseOptions: RaiseOption[];
    /** Wielded weapon's d8 count — shown as part of the on-hit total preview. */
    weaponDamageDice?: number;
    /** Display name for the wielded weapon in hit previews. */
    weaponName?: string;
    /** NPC raises do not start free. The GM marks single Raises. */
    waiveRaiseCost?: boolean;
  } | null = null;

  const powerOnHitKeys = new Set<string>();
  if (option.source === 'power' && option.item && !isNpcAttack) {
    try {
      let loaded: { snapshot: PowerSnapshot; isSpell: boolean; levelData: any | null } | null = null;
      if (option.artifactPowerTemplateId) {
        loaded = await loadPowerSnapshotForArtifactOption(option);
      } else if (option.item.type === 'power') {
        loaded = await loadPowerSnapshotForItem(option.item);
      }
      if (loaded) {
        // Weave: merge status/instant specials from all parts into the primary snapshot.
        if (weaveFlags) {
          const meta = (option as any).weave;
          const extra = [
            ...(meta?.weaveStatusSpecials || []),
            ...(meta?.weaveInstantSpecials || []),
          ];
          const existing = new Set(loaded.snapshot.specials.map((s) => s.key));
          for (const raw of extra) {
            const m = String(raw).match(/^([^(]+)(?:\((\d+)\))?$/i);
            if (!m) continue;
            const key = m[1]!.trim().toLowerCase().replace(/\s+/g, '-');
            const rank = m[2] ? parseInt(m[2], 10) : 1;
            if (!key || existing.has(key)) continue;
            loaded.snapshot.specials.push({ key, rank });
            existing.add(key);
          }
        }
        for (const sp of loaded.snapshot.specials) {
          if (sp.key) powerOnHitKeys.add(sp.key);
        }
        selectedPowerSpecials = snapshotToSpecialStrings(loaded.snapshot);
        if (weaveFlags?.weaveUsesStandardAttackDamage === true) {
          selectedPowerDamage = '';
          loaded.snapshot.damageDice = 0;
          // Delivery of the weave (Standard Attack) wins over carrier tagging.
          loaded.isSpell = String(weaveFlags.weaveDelivery || '') === 'spell';
        } else if (!selectedPowerDamage) {
          selectedPowerDamage = snapshotToDamageFormula(loaded.snapshot);
        }
        const opts = buildAvailableRaiseOptions(loaded.snapshot, loaded.isSpell);
        if (opts.length > 0) {
          raiseContext = {
            masteryRank,
            isSpell: loaded.isSpell,
            baseSnapshot: loaded.snapshot,
            raiseOptions: opts,
          };
        } else if (loaded.isSpell) {
          raiseContext = {
            masteryRank,
            isSpell: true,
            baseSnapshot: loaded.snapshot,
            raiseOptions: [],
          };
        }
      } else if (option.artifactRowSpecial) {
        selectedPowerSpecials = String(option.artifactRowSpecial)
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s && s !== '—' && s !== '-');
      }
    } catch (err) {
      console.warn('Mastery System | raise context load failed', err);
    }
  }

  // Weave + Standard Attack with no carrier power item: build Raises from woven Specials.
  if (!raiseContext && weaveFlags?.weaveUsesStandardAttackDamage === true) {
    const specials: { key: string; rank: number }[] = [];
    const seen = new Set<string>();
    for (const raw of [
      ...((weaveFlags.weaveStatusSpecials as string[]) || []),
      ...((weaveFlags.weaveInstantSpecials as string[]) || []),
    ]) {
      const m = String(raw).match(/^([^(]+)(?:\((\d+)\))?$/i);
      if (!m) continue;
      const key = m[1]!.trim().toLowerCase().replace(/\s+/g, '-');
      const rank = m[2] ? parseInt(m[2], 10) : 1;
      if (!key || seen.has(key)) continue;
      specials.push({ key, rank });
      seen.add(key);
      powerOnHitKeys.add(key);
    }
    const isSpellWeave = String(weaveFlags.weaveDelivery || '') === 'spell';
    const snap: PowerSnapshot = {
      damageDice: 0,
      specials,
      rangeM: null,
      aoeRadiusM: null,
      durationSteps: 0,
      hasRange: false,
      hasAoe: false,
      hasDuration: false,
    };
    raiseContext = {
      masteryRank,
      isSpell: isSpellWeave,
      baseSnapshot: snap,
      raiseOptions: buildAvailableRaiseOptions(snap, isSpellWeave),
    };
    if (!selectedPowerSpecials.length) {
      selectedPowerSpecials = [
        ...((weaveFlags.weaveStatusSpecials as string[]) || []),
        ...((weaveFlags.weaveInstantSpecials as string[]) || []),
      ];
    }
  }

  if (!raiseContext && isNpcAttack && npcAttackRow) {
    const rows = Array.isArray(npcAttackRow.specials) ? npcAttackRow.specials : [];
    const specials = rows
      .map((s: any) => ({
        key: String(s?.special || '').trim().toLowerCase(),
        rank: Math.max(0, Math.floor(Number(s?.specialValue) || 0)),
      }))
      .filter((s) => s.key);
    const snap: PowerSnapshot = {
      damageDice: Math.max(0, Math.floor(Number(npcAttackRow.damageDiceCount) || 0)),
      specials,
      rangeM: null,
      aoeRadiusM: null,
      durationSteps: 0,
      hasRange: false,
      hasAoe: false,
      hasDuration: false,
    };
    raiseContext = {
      masteryRank,
      isSpell: npcIsSpell,
      baseSnapshot: snap,
      raiseOptions: buildAvailableRaiseOptions(snap, npcIsSpell),
    };
  }

  if (raiseContext && !raiseContext.isSpell && !option.ignoreWeaponDamage && weapon) {
    raiseContext.baseSnapshot = mergeWeaponSpecialsIntoSnapshot(
      raiseContext.baseSnapshot,
      weaponSpecialEntries(weapon),
    );
    raiseContext.raiseOptions = buildAvailableRaiseOptions(raiseContext.baseSnapshot, false);
  }

  if (!raiseContext && !isNpcAttack && !option.ignoreWeaponDamage && weapon && !isVirtualUnarmedWeapon(weapon)) {
    const entries = weaponSpecialEntries(weapon);
    if (entries.length > 0) {
      const snap: PowerSnapshot = {
        damageDice: 0,
        specials: entries,
        rangeM: null,
        aoeRadiusM: null,
        durationSteps: 0,
        hasRange: false,
        hasAoe: false,
        hasDuration: false,
      };
      raiseContext = {
        masteryRank,
        isSpell: false,
        baseSnapshot: snap,
        raiseOptions: buildAvailableRaiseOptions(snap, false),
      };
    }
  }

  let raiseOptionSource: PowerSnapshot | null = raiseContext?.baseSnapshot ?? null;
  let onceOnlySpecialKeys: string[] = [];
  if (raiseContext && !raiseContext.isSpell && !isNpcAttack) {
    const parked = parkWeaponSpecialsForRaises(raiseContext.baseSnapshot, powerOnHitKeys);
    raiseContext.baseSnapshot = parked.onHit;
    onceOnlySpecialKeys = parked.raiseSource.specials.map((sp) => sp.key);
    raiseOptionSource = {
      ...parked.onHit,
      specials: [...parked.onHit.specials, ...parked.raiseSource.specials],
    };
  }

  // Non-spell attack powers are weapon-carried: the wielded weapon's dice roll
  // on top of the power's bonus dice, so the preview can show the real total.
  if (raiseContext && !raiseContext.isSpell) {
    let weaponDice = option.ignoreWeaponDamage
      ? 0
      : parseD8Count((weapon?.system as any)?.damage);
    if (weapon && !option.ignoreWeaponDamage && weaponDice > 0) {
      try {
        const { twoWeaponFightingBonusDice } = await import('../utils/two-weapon-fighting.js');
        weaponDice += twoWeaponFightingBonusDice(attacker, weapon, {
          attackType: String((option as any).attackType || 'melee'),
          ignoreWeaponDamage: !!option.ignoreWeaponDamage,
          isSpell: false,
        });
      } catch {
        /* preview-only; damage dialog remains authoritative */
      }
    }
    raiseContext.weaponDamageDice = weaponDice;
    if (weapon && !option.ignoreWeaponDamage) {
      raiseContext.weaponName = String(weapon.name || '').trim() || undefined;
    }
    raiseContext.raiseOptions = buildAvailableRaiseOptions(
      raiseOptionSource ?? raiseContext.baseSnapshot,
      false,
      {
        hasWeaponDamage: (raiseContext.weaponDamageDice ?? 0) > 0,
        onceOnlySpecialKeys,
      },
    );
  } else if (
    raiseContext &&
    raiseContext.isSpell &&
    weaveFlags?.weaveUsesStandardAttackDamage === true
  ) {
    // Standard Spell Attack weave: Damage Raises from Spell Focus, not Power Dice.
    const sf = listActorSpellFocusSources(attacker);
    const hasFocus = sf.some((s) => s.dice > 0);
    raiseContext.raiseOptions = buildAvailableRaiseOptions(
      raiseOptionSource ?? raiseContext.baseSnapshot,
      true,
      { hasWeaponDamage: hasFocus },
    );
  }

  // NPCs / Summons never declare Combat Raises — strip the picker and options.
  // Keep basePowerSnapshot for on-hit damage / Specials preview.
  const npcRaisesDisabled = isNpcActor;
  if (raiseContext && npcRaisesDisabled) {
    raiseContext.raiseOptions = [];
    raiseContext.waiveRaiseCost = true;
  }

  const emptyThreat = {
    appliesRule: false,
    threatened: false,
    threateningEnemyTokenIds: [] as string[],
    opportunityEnemyTokenIds: [] as string[],
    rollDisadvantage: false,
    debugReason: undefined as string | undefined,
  };
  const trRanged =
    attackType === 'ranged' ? evaluateThreatenedRanged(attackerToken, option) : emptyThreat;
  // R-03: all spell casting rolls are disadvantaged in enemy melee reach.
  const trSpell =
    tnKind === 'casting' ? evaluateThreatenedSpellcasting(attackerToken) : emptyThreat;
  const tr = {
    appliesRule: trRanged.appliesRule || trSpell.appliesRule,
    threatened: trRanged.threatened || trSpell.threatened,
    threateningEnemyTokenIds: [
      ...new Set([
        ...(trRanged.threateningEnemyTokenIds || []),
        ...(trSpell.threateningEnemyTokenIds || []),
      ]),
    ],
    opportunityEnemyTokenIds: trRanged.opportunityEnemyTokenIds || [],
    rollDisadvantage: !!(trRanged.rollDisadvantage || trSpell.rollDisadvantage),
    debugReason: trSpell.threatened
      ? trSpell.debugReason
      : trRanged.debugReason,
  };

  const optionPaysAction = option.costsAction !== false;
  let costsThisCard = optionPaysAction;
  if (burstVolley) {
    costsThisCard = optionPaysAction && burstVolley.volleyIndex === 1;
  } else if (split) {
    costsThisCard = optionPaysAction && split.splitIndex === 1;
  }

  // Reaction Counterattack: pause the original attack until this card resolves.
  const fromReactionCounterattack =
    !!option.tags?.includes('counterattack') ||
    /^counterattack\b/i.test(String(option.name || ''));

  const flagsObj: any = {
    attackType,
    // Split second strike / melee burst follow-up cards do not consume another action on roll.
    costsAction: costsThisCard,
    ...(fromReactionCounterattack
      ? { fromReactionCounterattack: true, awaitAttackResolution: true }
      : {}),
    attackerId: attacker.id,
    targetId: target.id,
    targetTokenId: targetToken.id,
    attribute: attribute,
    attributeValue: attributeValue,
    masteryRank: masteryRank,
    targetEvade: normalTn,
    baseEvade: normalTn,
    normalTn,
    weaponId: weaponId,
    // Artifact / natural-weapon attacks always roll this weapon's dice —
    // the damage dialog must not swap it for another equipped weapon.
    forcedWeaponItemId: forcedWeaponItemId ?? null,
    selectedPowerId: selectedPowerId,
    selectedPowerLevel: selectedPowerLevel,
    selectedPowerName: option.source === 'power' ? String(option.name || '') : '',
    selectedPowerSpecials: selectedPowerSpecials,
    selectedPowerDamage: selectedPowerDamage || "",
    consumableItemId: option.consumableItemId || null,
    ignoreWeaponDamage: option.ignoreWeaponDamage === true || tnKind === 'casting',
    specialOnly: option.specialOnly === true || undefined,
    ...(weaveFlags || {}),
    selectedPowerTemplateId:
      String((option.item as any)?.system?.templateId || (option as any).artifactPowerTemplateId || '') ||
      undefined,
    dragonHeadDamageBreath: option.dragonHeadDamageBreath === true || undefined,
    damageTransfer:
      isDamageTransferTemplateId((option as any).artifactPowerTemplateId) ||
      (option.source === 'power' &&
        (isDamageTransferPower(option.item) || resolvePowerMechanics(option.item)?.damageTransfer === true)),
    limited:
      (option as any).artifactLimited === true ||
      (option.item as any)?.system?.limited === true ||
      undefined,
    // Split-attack bookkeeping (every strike shares pairId for "Strike i of N"
    // labels). Damage is full per successful strike — only the attack pool is split.
    splitAttack: !!split,
    splitPoolAssigned: !!split,
    splitIndex: split?.splitIndex ?? null,
    splitTotal: split?.splitTotal ?? null,
    splitPairId: split?.splitPairId ?? null,
    meleeBurstVolleyId: burstVolley?.volleyId ?? null,
    meleeBurstVolleyIndex: burstVolley?.volleyIndex ?? null,
    meleeBurstVolleyTotal: burstVolley?.volleyTotal ?? null,
    // Instant AoE flags (aoeMeleeWeapon = legacy name, instantAoe = preferred).
    aoeMeleeWeapon: !!aoeMelee,
    instantAoe: !!aoeMelee,
    aoeMeleeSecondaryTokenIds:
      aoeMelee && aoeMelee.secondaryTokenIds?.length ? aoeMelee.secondaryTokenIds.join(",") : "",
    aoeMeleePowerBonusDice:
      aoeMelee && aoeMelee.powerBonusDice > 0 ? Math.floor(aoeMelee.powerBonusDice) : 0,
    // Autofire ordered chain (includes the card's primary as index 0).
    autofire: Array.isArray((option as any).autofireChainTokenIds)
      && (option as any).autofireChainTokenIds.length > 0,
    autofireChainTokenIds: Array.isArray((option as any).autofireChainTokenIds)
      ? (option as any).autofireChainTokenIds.map((id: any) => String(id)).join(',')
      : '',
    threatenedRanged: tr.threatened,
    /** Rule can apply even when nobody is currently in reach (Phase 2 re-scan). */
    threatenedRangedAppliesRule: tr.appliesRule,
    rollDisadvantage: tr.rollDisadvantage,
    threateningEnemyTokenIds: tr.threateningEnemyTokenIds,
    opportunityEnemyTokenIds: tr.opportunityEnemyTokenIds,
    threatenedRangedDebugReason: tr.debugReason ?? null,
    // NPC ranged: the sheet's Max field is the flat maximum range.
    weaponRange:
      isNpcAttack && attackType === "ranged"
        ? rangeTextFromMax(
            npcMaxRangeM(Math.floor(Number((option as any).rangeMeters ?? option.range) || 0)),
          )
        : undefined,
    useNpcAttackDicePool: useSheetPool,
    npcAttackDicePool: useSheetPool ? attributeValue : undefined,
    // PG statblocks print the Keep per attack ("6d8, Keep 1"); unset ⇒ MR.
    npcAttackKeepDice: useSheetPool ? npcAttackKeepDice(sheetAttackRow, masteryRank) : undefined,
    npcAttackSource: isNpcAttack,
    npcAttackIndex: isNpcAttack ? ((option as any).npcAttackIndex ?? 0) : undefined,
    npcPhaseIndex: isNpcAttack ? ((option as any).npcPhaseIndex ?? null) : undefined,
    npcAttackName: useSheetPool
      ? (sheetAttackRow?.name?.trim() || (isNpcAttack ? option.name : '') || "Waffenangriff")
      : undefined,
    npcAttackOptionId: isNpcAttack
      ? String((option as any).npcAttackUsageKey || option.id || '')
      : undefined,
    npcIsSpell: npcIsSpell || undefined,
    npcCrit: npcCrit || undefined,
    ...(raiseContext
      ? {
          powerIsSpell: raiseContext.isSpell,
          basePowerSnapshot: raiseContext.baseSnapshot,
          raiseOptions: npcRaisesDisabled ? [] : raiseContext.raiseOptions,
          weaponDamageDice: raiseContext.weaponDamageDice ?? 0,
          weaponName: raiseContext.weaponName || '',
          npcRaisesDisabled: npcRaisesDisabled || undefined,
        }
      : npcIsSpell
        ? { powerIsSpell: true }
        : {}),
    ...(npcRaisesDisabled
      ? {
          declaredRaiseSlots: 0,
          freeRaiseSlots: 0,
          raiseTn: normalTn,
          successfulRaiseSlots: 0,
        }
      : {}),
    tnKind,
    ...(castingBaseTn != null ? { castingBaseTn } : {}),
    /** Spell Base TN without this target's SR — used for per-creature Spell AoE checks. */
    ...(tnKind === 'casting' && castingBaseTn != null
      ? {
          spellBaseTn:
            spellBaseTnValue ??
            castingBaseTn - getTargetSpellResistance(target),
          persistentSpellZone: !!(option as any).zoneDurationNote && !/instant/i.test(String((option as any).zoneDurationNote)),
          spellZoneCenterX: (option as any).spellZoneCenterX ?? null,
          spellZoneCenterY: (option as any).spellZoneCenterY ?? null,
          spellZoneRadius: (option as any).aoeRadiusMeters ?? null,
          spellZoneDuration: (option as any).zoneDurationNote ?? null,
          spellZonePowerId: (option as any).powerId ?? (option as any).item?.id ?? null,
          spellZoneTemplateId: (option as any).templateId ?? (option as any).item?.system?.templateId ?? null,
          sourceMasteryRank: masteryRank,
        }
      : {}),
    targetEvadeFromActor: tnKind !== 'evade' ? targetEvadeFromActor : undefined,
    halfEvadeVsInvisible: false,
  };
  
  // Debug log before creating message
  const weaponCandidateFromEquipped = weapon;
  const attackerName = attacker.name || "Unknown";
  const targetName = target.name || "Unknown";
  const baseOptionName = option.name || "Attack";
  const optionName = burstVolley
    ? `${baseOptionName} — Target ${burstVolley.volleyIndex} of ${burstVolley.volleyTotal}`
    : split
      ? `${baseOptionName} — Strike ${split.splitIndex} of ${split.splitTotal}`
      : aoeMelee && aoeMelee.secondaryTokenIds?.length
        ? `${baseOptionName} (AoE)`
        : baseOptionName;
  const headerIcon = attackType === "ranged" ? "fa-bullseye" : "fa-sword";
  // Later Split strikes reuse the shared Raise count, but their TN comes from their own target.
  const splitFollowUp = !!split && split.splitIndex > 1;
  const splitSharedSlots = splitFollowUp ? Math.max(0, Math.floor(Number(split!.sharedRaiseSlots) || 0)) : 0;
  const splitRaiseTn = normalTn + splitSharedSlots * RAISE_INCREMENT;

  const npcSpecialsLine =
    isNpcAttack && npcAttackRow ? formatNpcAttackSpecialsLine(npcAttackRow) : "";
  const npcAttackDetailHtml =
    isNpcAttack && npcAttackRow
      ? `<div class="detail-row"><span class="detail-label">NSC-Pool:</span><span class="detail-value">${attributeValue}d8</span></div>
        <div class="detail-row"><span class="detail-label">Schaden:</span><span class="detail-value">${attackCardEsc(npcDamageDiceFormula(npcAttackRow))}</span></div>
        ${
          npcAttackRow.armor
            ? `<div class="detail-row"><span class="detail-label">Rüstung:</span><span class="detail-value">${attackCardEsc(String(npcAttackRow.armor))}</span></div>`
            : ""
        }
        ${
          npcCrit
            ? `<div class="detail-row"><span class="detail-label">Crit:</span><span class="detail-value">Attack dice explode on 4 and 8</span></div>`
            : ""
        }
        ${
          npcSpecialsLine
            ? `<div class="detail-row"><span class="detail-label">Spezial:</span><span class="detail-value">${attackCardEsc(npcSpecialsLine)}</span></div>`
            : ""
        }`
      : "";

  const oppNames = tr.opportunityEnemyTokenIds
    .map((id: string) => (canvas as any).tokens?.get(id)?.name)
    .filter(Boolean) as string[];
  const threatenedTitle = trSpell.threatened
    ? 'Threatened Spellcasting'
    : 'Threatened Ranged';
  const threatenedHtml =
    tr.threatened
      ? `<div class="mastery-threatened-ranged" style="border-left:4px solid #c0392b;padding:8px;margin:8px 0;background:rgba(192,57,43,0.08);">
          <p><strong>${threatenedTitle}</strong></p>
          <p><strong>Disadvantage:</strong> only <strong>one</strong> die showing 8 may explode; other 8s stay flat. Pool size and Keep are unchanged.</p>
          ${
            trRanged.threatened
              ? `<p>On <strong>declaration</strong> of this attack, enemies who have you in <em>their</em> melee reach may immediately spend a <strong>legal Reaction</strong> (hit/target-triggered reactions do not qualify): <strong>${oppNames.length ? oppNames.join(", ") : "(none in reach)"}</strong></p>`
              : `<p>Caster is inside enemy melee reach — Casting Roll has Disadvantage.</p>`
          }
        </div>`
      : "";

  const aoeIdsAttr =
    aoeMelee && aoeMelee.secondaryTokenIds?.length
      ? attackCardEsc(aoeMelee.secondaryTokenIds.join("|"))
      : "";
  const aoeDiceAttr =
    aoeMelee && aoeMelee.powerBonusDice > 0 ? String(Math.floor(aoeMelee.powerBonusDice)) : "0";
  const aoeMeleeAttr = aoeMelee ? "1" : "0";

  const skipAwaitedHtml = fromReactionCounterattack
    ? `<button type="button" class="ms-skip-awaited-attack-btn" title="Skip this Counterattack and continue the original attack's damage">
        <i class="fas fa-forward"></i> Skip — continue original damage
      </button>
      <p class="ms-awaited-attack-hint" style="opacity:0.9;font-size:0.9em;margin:0.35em 0 0;">
        Original damage is <strong>paused</strong> until you Roll this Counterattack (or Skip).
      </p>`
    : '';

  // Crit UI: separate Roll / Roll with Crit (no checkbox when no charges).
  let critButtonHtml = '';
  try {
    const actionEco = await import('./action-economy.js');
    const { critAppliesToAttackRoll, listAvailableCriticalSources, syncCriticalRoundQuota, combatRoundKey } =
      await import('./critical-resolution.js');
    const spellDamageDice =
      Math.max(0, Math.floor(Number(raiseContext?.baseSnapshot?.damageDice) || 0)) +
      Math.max(0, Math.floor(Number(aoeMelee?.powerBonusDice) || 0));
    const critLegal =
      critAppliesToAttackRoll({
        spell: tnKind === 'casting',
        damageDice: spellDamageDice,
      }) || npcCrit;
    if (critLegal) {
      const economyForStones = actionEco.getActionEconomyActor(attacker) ?? attacker;
      const combatRef = (globalThis as any).game?.combat;
      const rsCrit = actionEco.getRoundState(economyForStones, combatRef);
      const critBank = Math.max(0, Math.floor(Number(rsCrit?.stoneBonuses?.critRaises ?? 0) || 0));
      let buffCriticalX = 0;
      try {
        const { getActiveBuffCriticalTier } = await import('../utils/active-buffs.js');
        buffCriticalX = getActiveBuffCriticalTier(attacker);
      } catch {
        buffCriticalX = 0;
      }
      const syncedQuota = syncCriticalRoundQuota(
        rsCrit.criticalQuota,
        combatRoundKey(combatRef),
        buffCriticalX,
      );
      let passiveCritCharges = 0;
      try {
        const { getPassiveCriticalRemaining, grantPassiveCombatCharges } = await import(
          './passive-combat-charges.js'
        );
        if (combatRef?.id) await grantPassiveCombatCharges(economyForStones, combatRef);
        passiveCritCharges = getPassiveCriticalRemaining(economyForStones, combatRef);
      } catch {
        passiveCritCharges = 0;
      }
      const sources = listAvailableCriticalSources({
        buffQuotaRemaining: syncedQuota.remaining,
        stoneCritCharges: critBank,
        passiveCritCharges,
      });
      if (npcCrit || sources.length > 0) {
        const sourceSelect =
          sources.length > 1
            ? `<select class="crit-source-select" title="Choose Crit source" name="ms-crit-source-select" form="ms-ui-only">${sources
                .map(
                  (s) =>
                    `<option value="${s.source}">${attackCardEsc(s.label)}</option>`,
                )
                .join('')}</select>`
            : sources.length === 1
              ? `<span class="crit-source-hint">${attackCardEsc(sources[0]!.label)}</span>`
              : `<span class="crit-source-hint">NPC Crit</span>`;
        critButtonHtml = `
    <span class="crit-roll-controls">
      ${sourceSelect}
      <button type="button" class="roll-attack-btn roll-attack-btn--crit"
              data-use-crit="1"
              data-attacker-id="${attacker.id}"
              data-target-id="${target.id}"
              data-target-token-id="${targetToken.id}"
              data-attribute="${attribute}"
              data-attribute-value="${attributeValue}"
              data-mastery-rank="${masteryRank}"
              data-normal-tn="${normalTn}"
              data-target-evade="${normalTn}"
              data-base-evade="${normalTn}"
              data-raise-tn="${splitFollowUp ? splitRaiseTn : normalTn}"
              data-raise-slots="${splitFollowUp ? splitSharedSlots : '0'}"
              data-free-raises="${splitFollowUp ? attackCardEsc(split!.sharedRaiseFree || '0') : '0'}"
              data-raise-plan="${splitFollowUp ? attackCardEsc(split!.sharedRaisePlan || '[]') : '[]'}"
              data-aoe-melee="${aoeMeleeAttr}"
              data-aoe-secondary-ids="${aoeIdsAttr}"
              data-aoe-power-dice="${aoeDiceAttr}"
              data-crit-source="${sources[0]?.source || 'npc'}"
              title="Spend one Crit application. Natural 4s and 8s explode.">
        <i class="fas fa-bolt"></i> Roll with Crit
      </button>
    </span>`;
      }
    }
  } catch (err) {
    console.warn('Mastery System | crit button preview failed', err);
  }

  const buttonAttrs = `
            data-attacker-id="${attacker.id}"
            data-target-id="${target.id}"
            data-target-token-id="${targetToken.id}"
            data-attribute="${attribute}"
            data-attribute-value="${attributeValue}"
            data-mastery-rank="${masteryRank}"
            data-normal-tn="${normalTn}"
            data-target-evade="${normalTn}"
            data-base-evade="${normalTn}"
            data-raise-tn="${splitFollowUp ? splitRaiseTn : normalTn}"
            data-raise-slots="${splitFollowUp ? splitSharedSlots : '0'}"
            data-free-raises="${splitFollowUp ? attackCardEsc(split!.sharedRaiseFree || '0') : '0'}"
            data-raise-plan="${splitFollowUp ? attackCardEsc(split!.sharedRaisePlan || '[]') : '[]'}"
            data-aoe-melee="${aoeMeleeAttr}"
            data-aoe-secondary-ids="${aoeIdsAttr}"
            data-aoe-power-dice="${aoeDiceAttr}"
            data-use-crit="0"`;

  const buttonHtml = `
    <button class="roll-attack-btn" ${buttonAttrs}>
      <i class="fas fa-dice-d8"></i> Roll
    </button>
    ${critButtonHtml}
    ${skipAwaitedHtml}
  `;

  const raisePaidOptions = Array.from({ length: 9 }, (_, paid) => {
    const finalTn = normalTn + paid * RAISE_INCREMENT;
    const label =
      paid === 0
        ? 'Keine Raises'
        : `${paid} Raise${paid === 1 ? '' : 's'} — TN ${finalTn}`;
    return `<option value="${paid}">${attackCardEsc(label)}</option>`;
  }).join('');
  let memoryPickerHtml = '';
  try {
    const { memoriesEligibleForCombatRoll, ensureCharacterMemories, getUnusedMemories } =
      await import('../rules/memories.js');
    if (
      raiseContext &&
      !npcRaisesDisabled &&
      memoriesEligibleForCombatRoll({ actor: attacker })
    ) {
      const unused = getUnusedMemories(ensureCharacterMemories(attacker.system).memories);
      if (unused.length) {
        const rows = unused
          .map(
            (m) =>
              `<label class="ms-attack-memory-row" style="display:block;margin:2px 0;">
                <input type="checkbox" class="ms-attack-memory-check" name="ms-attack-memory" value="${attackCardEsc(m.id)}" form="ms-ui-only"/>
                <strong class="ms-attack-memory-title">${attackCardEsc(m.title)}</strong>
              </label>`,
          )
          .join('');
        memoryPickerHtml = `
      <div class="ms-attack-memories-group" data-memory-picker="1">
        <p class="md-sublabel"><strong>Memories</strong> — each grants 1 Free Raise (+0 TN). Stacks with Intellect. Spent even on a miss.</p>
        <div class="ms-attack-memories-list">${rows}</div>
        <label class="ms-attack-memory-flavour-label md-sublabel" style="display:block;margin-top:4px;">
          Optional: one sentence how it drives you
          <input type="text" class="ms-attack-memory-flavour" name="ms-attack-memory-flavour" form="ms-ui-only" maxlength="200" placeholder='e.g. "I think of the burning house."' style="width:100%;"/>
        </label>
        <small class="md-sublabel ms-attack-memories-summary"></small>
      </div>`;
      }
    }
  } catch (memErr) {
    console.warn('Mastery System | attack-card Memory picker skipped', memErr);
  }

  const raisePlanHtml =
    raiseContext && !npcRaisesDisabled
      ? `
    <div class="raise-plan-panel">
      <p class="raise-tn-rule hint">+${RAISE_INCREMENT} TN je Paid Raise. Free Raises erhöhen die TN nicht. Effekte nach dem Treffer zuweisen.</p>
      <div class="raise-count-row">
        <label class="raise-count-label">Paid Raises
          <select class="raise-paid-count" aria-label="Paid Raises" name="ms-raise-paid-count" form="ms-ui-only">${raisePaidOptions}</select>
        </label>
        <label class="raise-count-label raise-free-gm-only" title="Intellect Stone Free Raises (GM may adjust)">
          Free Raises <span class="raise-free-pool-hint md-sublabel"></span>
          <input type="number" class="raise-free-count" min="0" max="8" step="1" value="0"  name="ms-raise-free-count" form="ms-ui-only"/>
        </label>
      </div>
      ${memoryPickerHtml}
      <p class="raise-plan-live md-sublabel">Effekte nach einem Treffer zuweisen.</p>
    </div>`
      : npcRaisesDisabled
        ? `<p class="md-sublabel npc-no-raises-note">NSCs nutzen keine Combat Raises.</p>`
        : '';
  
  const raisesTitle = npcRaisesDisabled
    ? 'NSCs deklarieren keine Combat Raises — Wurf nur gegen Base TN.'
    : tnKind === 'casting'
      ? `Paid Raises im Dropdown wählen (TN steht in der Option). Free Raises: Intellect Stones + Memories. Effekte nach dem Treffer.${
          aoeMelee ? ' AoE: ein Wurf, jede Kreatur gegen ihre eigene Final TN.' : ''
        }`
      : `Paid Raises im Dropdown wählen (Base ${normalTn}). Free Raises: Intellect Stones + Memories. Effekte nach dem Treffer.${
          aoeMelee ? ' AoE: ein Wurf, jede Kreatur gegen ihre eigene Final TN.' : ''
        }`;

  const evadeNote = '';
  
  const keepShown = useSheetPool ? npcAttackKeepDice(sheetAttackRow, masteryRank) : masteryRank;
  const attrLabel = attribute.charAt(0).toUpperCase() + attribute.slice(1);
  const poolLabel = useSheetPool
    ? (sheetAttackRow?.name?.trim() || 'Angriff')
    : attrLabel;
  const wurfLine = `${attributeValue}k${keepShown} (${poolLabel})`;
  const tnLabel =
    tnKind === 'casting'
      ? aoeMelee
        ? 'Anchor TN'
        : 'Casting TN'
      : aoeMelee
        ? 'Anchor Evade'
        : 'Target Evade';
  const tnValue = tnKind === 'casting' && castingBaseTn != null ? castingBaseTn : normalTn;
  const hitLine = raiseContext
    ? formatOnHitSummary(
        raiseContext.baseSnapshot,
        raiseContext.weaponDamageDice,
        raiseContext.weaponName,
      )
    : '';
  // Spell delivery damage (unified Artifact contribution) — Instant Damage AoE
  // Spells include it; Special-only Attacks never do.
  const spellFocusSources =
    tnKind === 'casting' &&
    spellFocusDamageApplies({
      isSpell: true,
      instantAoe: !!aoeMelee,
      aoeMeleeWeapon: !!aoeMelee,
      specialOnly: option.specialOnly === true,
      templateId: option.artifactPowerTemplateId ?? (option as any).templateId,
      selectedPowerTemplateId: option.artifactPowerTemplateId,
    })
      ? listActorSpellFocusSources(attacker)
      : [];
  const spellFocusLine =
    spellFocusSources.length > 0
      ? spellFocusSources.map((s) => `+${s.dice}d8 ${s.name}`).join('; ')
      : '';

  const content = `
    <div class="mastery-attack-card">
      <div class="attack-header">
        <h3><i class="fas ${headerIcon}"></i> ${optionName}</h3>
        <p class="attack-participants"><strong>${attackerName}</strong> → ${
          aoeMelee
            ? `<strong>AoE</strong> (${1 + (aoeMelee.secondaryTokenIds?.length ?? 0)} betroffene Kreatur(en) — ein Wurf vs. ${
                tnKind === 'casting' ? 'Final Spell TN' : 'Evade'
              } je Kreatur, gleicher Schaden)`
            : `<strong>${targetName}</strong>`
        }</p>
      </div>
      ${threatenedHtml}
      <div class="attack-details">
        <div class="detail-row">
          <span class="detail-label">Wurf:</span>
          <span class="detail-value">${wurfLine}</span>
        </div>
        ${
          tr.rollDisadvantage
            ? `<div class="detail-row"><span class="detail-label">Nachteil:</span><span class="detail-value">nur eine 8 explodiert</span></div>`
            : ""
        }
        ${
          tnKind === 'casting'
            ? `<label class="detail-row willing-spell-target-label"><input type="checkbox" class="willing-spell-target"  name="ms-willing-spell-target" form="ms-ui-only"/> Willing target — Spell Resistance 0 (chosen before the Casting Roll)</label>`
            : ''
        }
        <div class="detail-row">
          <span class="detail-label">${tnLabel}:</span>
          <span class="detail-value">${tnValue}${evadeNote}${
            aoeMelee ? ' — jede Kreatur extra' : ''
          }${
            raiseContext
              ? ` · Raises im Dropdown`
              : ''
          }</span>
        </div>
        ${weapon ? `<div class="detail-row"><span class="detail-label">Weapon:</span><span class="detail-value">${attackCardEsc(weapon.name)}</span></div>` : ""}
        ${
          spellFocusLine
            ? `<div class="detail-row"><span class="detail-label">Spell Focus:</span><span class="detail-value">${attackCardEsc(spellFocusLine)}</span></div>`
            : ''
        }
        ${npcAttackDetailHtml}
        ${
          hitLine
            ? `<div class="detail-row"><span class="detail-label">On hit:</span><span class="detail-value raise-cost-display">${attackCardEsc(hitLine)}</span></div>`
            : ''
        }
      </div>
      <div class="attack-controls">
        ${raisePlanHtml ? `<div class="raises-input-group" title="${attackCardEsc(raisesTitle)}">${raisePlanHtml}</div>` : ''}
        ${buttonHtml}
      </div>
    </div>
  `;
  
  // Create chat message
  const speaker = ChatMessage.getSpeaker({
    actor: attacker,
    token: attackerToken.document
  });
  
  try {
    const message = await ChatMessage.create({
      speaker,
      content,
      style: CONST.CHAT_MESSAGE_STYLES.OTHER,
      flags: {
        'mastery-system': flagsObj
      }
    });
    if (tr.threatened) {
      Hooks.call("masterySystem.threatenedRangedDeclared", {
        attackerTokenId: attackerToken.id,
        attackerActorId: attacker.id,
        threateningEnemyTokenIds: tr.threateningEnemyTokenIds,
        opportunityEnemyTokenIds: tr.opportunityEnemyTokenIds,
        targetTokenId: targetToken.id,
        optionId: option.id
      });
      ui.notifications?.info?.(
        `Threatened Ranged: Nachteil auf den Fernangriff. Bedrohende Gegner dürfen sofort eine legale Reaktion nutzen: ${oppNames.join(", ") || "—"}`
      );
      // PG 9725: the Reaction window opens immediately AFTER DECLARATION —
      // before the attack roll, not after the attack resolves.
      try {
        const { runInteractiveReactionWindow } = await import('./reaction-window-chat.js');
        await runInteractiveReactionWindow({
          defender: target as any,
          attacker: attacker as any,
          combat: (game as any).combat ?? null,
          rawDamage: 0,
          attackTotal: null,
          evadeTn: normalTn,
          hit: false,
          phase: 'others',
          opportunityEnemyTokenIds: tr.opportunityEnemyTokenIds,
          silentIfEmpty: true,
        });
      } catch (trErr) {
        console.warn('Mastery System | Threatened Ranged declaration window failed', trErr);
      }
    }

    if (message) {
      const messageId = message.id;
      if (raiseContext && !npcRaisesDisabled) {
        // Wait a bit for the DOM to be ready
        setTimeout(() => {
          const messageElement = $(`.message[data-message-id="${messageId}"]`);
          if (messageElement.length === 0) {
            const altElement = $(`[data-message-id="${messageId}"]`);
            if (altElement.length) {
              setupRaisesHandler(altElement, messageId, normalTn, raiseContext);
            }
          } else {
            setupRaisesHandler(messageElement, messageId, normalTn, raiseContext);
          }
        }, 100);
      }
      return String(messageId);
    }
  } catch (error) {
    console.error("Mastery System | [ATTACK EXECUTOR] Failed to create attack card", error);
    ui.notifications?.error("Failed to create attack card");
  }
  return null;
}

export async function createMeleeAttackCard(
  attackerToken: any,
  targetToken: any,
  option: RadialCombatOption,
  burstVolley: MeleeBurstVolleyContext | null = null,
  aoeMelee: AoeMeleeWeaponContext | null = null,
): Promise<string | null> {
  return createAttackCard(attackerToken, targetToken, option, "melee", null, burstVolley, aoeMelee);
}

export async function createRangedAttackCard(
  attackerToken: any,
  targetToken: any,
  option: RadialCombatOption,
  aoeZone: AoeMeleeWeaponContext | null = null,
): Promise<string | null> {
  return createAttackCard(attackerToken, targetToken, option, "ranged", null, null, aoeZone);
}

/**
 * Pre-roll Raise counts on attack cards (effects allocated after a hit).
 */
type RaiseCountDraft = { paid: number; free: number };

const raisePlanAppliers = new Map<string, (draft: RaiseCountDraft, summary: string) => void>();

export function applyRemoteRaisePlan(payload: {
  messageId?: string;
  draft?: RaiseCountDraft | Array<{ optionId?: string; free?: boolean }>;
  summary?: string;
  paid?: number;
  free?: number;
}): void {
  const id = String(payload?.messageId || '');
  const apply = raisePlanAppliers.get(id);
  const paid = Math.max(0, Math.floor(Number(payload?.paid ?? (payload?.draft as RaiseCountDraft)?.paid) || 0));
  const free = Math.max(0, Math.floor(Number(payload?.free ?? (payload?.draft as RaiseCountDraft)?.free) || 0));
  if (apply) {
    apply({ paid, free }, String(payload.summary || ''));
    return;
  }
  const live = (globalThis as any).document?.querySelector?.(
    `.message[data-message-id="${CSS.escape(id)}"] .raise-plan-live`,
  );
  if (live) live.textContent = String(payload.summary || '');
}

function broadcastRaisePlan(messageId: string, draft: RaiseCountDraft, summary: string): void {
  const gameAny = (globalThis as any).game;
  gameAny?.socket?.emit?.(ENCOUNTER_SOCKET, {
    type: 'raisePlanLive',
    messageId,
    fromUserId: gameAny.user?.id ?? null,
    paid: draft.paid,
    free: draft.free,
    draft,
    summary,
  });
}

let raisePlanHooksRegistered = false;

export function registerRaisePlanChatHooks(): void {
  if (raisePlanHooksRegistered) return;
  raisePlanHooksRegistered = true;
  const HooksAny = (globalThis as any).Hooks;
  if (!HooksAny?.on) return;
  HooksAny.on('renderChatMessageHTML', (message: any, htmlRaw: HTMLElement | any) => {
    try {
      const flags = message?.flags?.['mastery-system'];
      if (flags?.npcRaisesDisabled) return;
      if (!flags?.raiseOptions || !Array.isArray(flags.raiseOptions) || !flags.basePowerSnapshot) return;
      if (!flags.raiseOptions.length) return;
      const jq = (globalThis as any).$;
      if (!jq) return;
      const $root = htmlRaw instanceof HTMLElement ? jq(htmlRaw) : htmlRaw;
      if (!$root?.find) return;
      const panel = $root.find('.raise-plan-panel');
      if (!panel.length) return;
      const host = panel.closest('.message');
      setupRaisesHandler(host.length ? host : $root, String(message.id), Number(flags.normalTn) || 0, {
        masteryRank: Math.max(1, Math.floor(Number(flags.masteryRank) || 1)),
        isSpell: !!flags.powerIsSpell,
        baseSnapshot: flags.basePowerSnapshot,
        raiseOptions: flags.raiseOptions,
        weaponDamageDice: Number(flags.weaponDamageDice) || 0,
        weaponName: String(flags.weaponName || '').trim() || undefined,
      });
    } catch (err) {
      console.warn('Mastery System | raise plan chat hook failed', err);
    }
  });
}

function setupRaisesHandler(
  messageElement: JQuery,
  messageId: string,
  normalTn: number,
  raiseContext: {
    masteryRank: number;
    isSpell: boolean;
    baseSnapshot: PowerSnapshot;
    raiseOptions: RaiseOption[];
    weaponDamageDice?: number;
    weaponName?: string;
  } | null,
): void {
  const panel = messageElement.find('.raise-plan-panel');
  const button = messageElement.find('.roll-attack-btn').first();
  const syncCritSource = () => {
    const selected = String(messageElement.find('.crit-source-select').val() || '');
    if (selected) {
      messageElement.find('.roll-attack-btn--crit').attr('data-crit-source', selected);
    }
  };
  messageElement.find('.crit-source-select').on('change', syncCritSource);
  syncCritSource();

  const gameAny = (globalThis as any).game;
  const msg = gameAny?.messages?.get?.(messageId);
  const msFlags = msg?.getFlag?.('mastery-system') || msg?.flags?.['mastery-system'] || {};
  const persistedPaid = Math.max(0, Math.floor(Number(msFlags.declaredRaiseSlots) || 0));
  const persistedFree = Math.max(0, Math.floor(Number(msFlags.freeRaiseSlots) || 0));
  const persistedTn = Math.max(
    0,
    Math.floor(Number(msFlags.raiseTn) || 0) || normalTn + persistedPaid * RAISE_INCREMENT,
  );

  button.attr('data-normal-tn', String(normalTn));
  button.attr('data-target-evade', String(normalTn));
  button.attr('data-base-evade', String(normalTn));
  // Never wipe persisted Raises on chat re-render (Faith Fracture / HUD refresh).
  if (persistedPaid > 0 || persistedFree > 0 || Number(msFlags.raiseTn) > 0) {
    button.attr('data-raise-tn', String(persistedTn));
    button.attr('data-raise-slots', String(persistedPaid));
    button.attr('data-free-raises', String(persistedFree));
  } else if (!button.attr('data-raise-slots')) {
    button.attr('data-raise-tn', String(normalTn));
    button.attr('data-raise-slots', '0');
    button.attr('data-free-raises', '0');
  }
  if (!button.attr('data-raise-plan')) button.attr('data-raise-plan', '[]');
  messageElement.find('.roll-attack-btn--crit').each((_: number, el: HTMLElement) => {
    const $el = (globalThis as any).$(el);
    $el.attr('data-normal-tn', String(normalTn));
    $el.attr('data-target-evade', String(normalTn));
    $el.attr('data-base-evade', String(normalTn));
  });

  if (!raiseContext || !panel.length) return;
  if (panel.attr('data-raise-bound') === '1') {
    // Already wired — button attrs were refreshed from flags above. Do not
    // overwrite the select (player may still be choosing Raises).
    return;
  }
  panel.attr('data-raise-bound', '1');

  const maxSlots = 8;
  const isGM = !!gameAny?.user?.isGM;
  const freeRaisePool = (): number => {
    try {
      const id = String(button.attr('data-attacker-id') || '');
      const actor = gameAny?.actors?.get?.(id);
      if (!actor) return 0;
      const combat = gameAny?.combat ?? null;
      return totalAvailableSharedFreeRaises(actor, combat);
    } catch {
      return 0;
    }
  };
  let applyingRemote = false;

  // Split Strike 2 / persisted flags / stone Free Raises (auto-filled once).
  const presetPaid = Math.max(
    persistedPaid,
    Math.floor(Number(button.attr('data-raise-slots')) || 0),
  );
  const poolNow = freeRaisePool();
  const freeAlreadySet =
    msFlags.freeRaiseSlots != null ||
    button.attr('data-free-raises-set') === '1' ||
    Math.floor(Number(button.attr('data-free-raises')) || 0) > 0 ||
    persistedFree > 0;
  const presetFree = freeAlreadySet
    ? Math.max(persistedFree, Math.floor(Number(button.attr('data-free-raises')) || 0))
    : poolNow;
  panel.find('.raise-paid-count').val(String(presetPaid));
  panel.find('.raise-free-count').val(String(presetFree));
  panel.find('.raise-free-count').attr('max', String(Math.max(poolNow, presetFree, 8)));
  if (!freeAlreadySet && presetFree > 0) {
    button.attr('data-free-raises-set', '1');
  }
  // Players never edit Intellect Free Raises — Stones auto-fill or GM adjusts.
  // Memory checkboxes remain player-editable (owner / GM).
  if (!isGM) {
    panel.find('.raise-free-count').prop('disabled', true).attr('readonly', 'readonly');
    panel.find('.raise-free-gm-only').attr('title', 'Intellect Free Raises: nur der GM oder Intellect Stones');
  }

  const readMemorySelection = (): { ids: string[]; flavour: string; count: number } => {
    const ids = Array.from(
      panel.find('.ms-attack-memory-check:checked').toArray?.() ??
        panel[0]?.querySelectorAll?.('.ms-attack-memory-check:checked') ??
        [],
    )
      .map((el: any) => String(el?.value || el?.getAttribute?.('value') || '').trim())
      .filter(Boolean);
    const flavour = String(panel.find('.ms-attack-memory-flavour').val() || '').trim();
    return { ids, flavour, count: ids.length };
  };

  const readCounts = (): RaiseCountDraft & { memoryIds: string[]; memoryFlavour: string; memoryFree: number } => {
    const paid = Math.max(0, Math.min(maxSlots, Math.floor(Number(panel.find('.raise-paid-count').val()) || 0)));
    let intellectFree = Math.max(
      0,
      Math.min(maxSlots, Math.floor(Number(panel.find('.raise-free-count').val()) || 0)),
    );
    if (!isGM) {
      // Players cannot change Intellect Free Raises — keep stone auto-fill / persisted intellect portion.
      const memPersist = Math.max(0, Math.floor(Number(msFlags.memoryFreeRaiseSlots) || 0));
      const totalPersist = Math.max(
        persistedFree,
        Math.floor(Number(button.attr('data-free-raises')) || 0),
      );
      intellectFree = Math.max(0, totalPersist - memPersist);
      if (msFlags.intellectFreeRaiseSlots != null) {
        intellectFree = Math.max(0, Math.floor(Number(msFlags.intellectFreeRaiseSlots) || 0));
      }
      panel.find('.raise-free-count').val(String(intellectFree));
    }
    const mem = readMemorySelection();
    const free = Math.min(maxSlots, intellectFree + mem.count);
    return {
      paid,
      free,
      memoryIds: mem.ids,
      memoryFlavour: mem.flavour,
      memoryFree: mem.count,
    };
  };

  const persistCounts = async (
    paid: number,
    free: number,
    finalTn: number,
    memoryIds: string[] = [],
    memoryFlavour = '',
    memoryFree = 0,
  ): Promise<void> => {
    try {
      const m = gameAny?.messages?.get?.(messageId);
      if (!m?.update) return;
      // Every client renders the card. Only the author or GM may write it.
      if (!userMayUpdateChatMessage(m, gameAny?.user)) return;
      const intellectFree = Math.max(0, free - memoryFree);
      const current = m.flags?.['mastery-system'] || {};
      const same =
        Math.floor(Number(current.declaredRaiseSlots) || 0) === paid &&
        Math.floor(Number(current.freeRaiseSlots) || 0) === free &&
        Math.floor(Number(current.memoryFreeRaiseSlots) || 0) === memoryFree &&
        Math.floor(Number(current.intellectFreeRaiseSlots) || 0) === intellectFree &&
        JSON.stringify(current.memoryRaiseIds || []) === JSON.stringify(memoryIds) &&
        String(current.memoryFlavour || '') === memoryFlavour &&
        (Math.floor(Number(current.raiseTn) || 0) || normalTn) === finalTn &&
        (Math.floor(Number(current.normalTn) || 0) || normalTn) === normalTn;
      if (same) return;
      await m.update({
        'flags.mastery-system.declaredRaiseSlots': paid,
        'flags.mastery-system.freeRaiseSlots': free,
        'flags.mastery-system.intellectFreeRaiseSlots': intellectFree,
        'flags.mastery-system.memoryFreeRaiseSlots': memoryFree,
        'flags.mastery-system.memoryRaiseIds': memoryIds,
        'flags.mastery-system.memoryFlavour': memoryFlavour,
        'flags.mastery-system.raiseTn': finalTn,
        'flags.mastery-system.normalTn': normalTn,
      });
    } catch (err) {
      console.warn('Mastery System | persist raise counts failed', err);
    }
  };

  // Clear any legacy Spell pre-roll effect UI (DF 2026-11-04: effects after hit).
  panel.find('.spell-raise-alloc').remove();
  messageElement.find('.roll-attack-btn').prop('disabled', false);

  const updatePreview = (broadcast = false): void => {
    let { paid, free, memoryIds, memoryFlavour, memoryFree } = readCounts();
    const pool = freeRaisePool();
    const intellectFree = Math.max(0, free - memoryFree);
    panel
      .find('.raise-free-pool-hint')
      .text(
        pool > 0 || memoryFree > 0
          ? `(Steine: ${pool}${memoryFree > 0 ? ` · Memories: ${memoryFree}` : ''})`
          : '',
      );
    panel.find('.ms-attack-memories-summary').text(
      memoryFree > 0
        ? `Memories: ${memoryIds.length} Free Raise${memoryIds.length === 1 ? '' : 's'} (titles shown on roll).`
        : '',
    );
    if (isGM && intellectFree > pool && pool >= 0) {
      // GM may still force Intellect Free Raises above the pool for adjudication.
    }
    if (paid + free > maxSlots) {
      // Prefer trimming intellect Free Raises before Memories when over cap.
      const overflow = paid + free - maxSlots;
      const trimIntellect = Math.min(intellectFree, overflow);
      const nextIntellect = intellectFree - trimIntellect;
      panel.find('.raise-free-count').val(String(nextIntellect));
      ({ paid, free, memoryIds, memoryFlavour, memoryFree } = readCounts());
    }
    panel.find('.raise-paid-count').val(String(paid));
    const { finalTn } = computeRaiseTns(normalTn, paid);
    const summary =
      paid + free > 0
        ? `Paid ${paid} · Free ${free}${memoryFree > 0 ? ` (${memoryFree} Memory)` : ''} → Final TN ${finalTn}. Effekte nach dem Treffer.`
        : `Keine Raises — TN ${finalTn}.`;
    // Martial and Spell: declare Paid/Free counts before the roll; allocate effects after a hit.
    panel.find('.raise-plan-live').text(
      free > 0
        ? `Free Raises: ${free} (keine TN-Erhöhung${memoryFree > 0 ? `; ${memoryFree} Memory` : ''}). Effekte nach dem Treffer.`
        : 'Effekte nach einem Treffer zuweisen.',
    );
    messageElement.find('.raise-cost-display').text(
      formatHitBreakdown(raiseContext!.weaponDamageDice, raiseContext!.baseSnapshot.damageDice, {
        raiseDice: 0,
        specials: raiseContext!.baseSnapshot.specials,
        weaponName: raiseContext!.weaponName,
      }),
    );
    messageElement.find('.roll-attack-btn').each((_: number, el: HTMLElement) => {
      const $btn = (globalThis as any).$(el);
      $btn.attr('data-raise-tn', String(finalTn));
      $btn.attr('data-raise-slots', String(paid));
      $btn.attr('data-free-raises', String(free));
      $btn.attr('data-memory-free-raises', String(memoryFree));
      $btn.attr('data-memory-ids', memoryIds.join(','));
      $btn.attr('data-raise-plan', '[]');
      $btn.attr('data-raises', String(paid + free));
      $btn.attr('data-blood-raises', '0');
      $btn.removeAttr('data-raise-cost-waived');
      $btn.removeAttr('data-spell-cost');
      $btn.prop('disabled', false);
    });
    void persistCounts(paid, free, finalTn, memoryIds, memoryFlavour, memoryFree);
    if (broadcast && !applyingRemote) broadcastRaisePlan(messageId, { paid, free }, summary);
  };

  raisePlanAppliers.set(messageId, (draft, _summary) => {
    applyingRemote = true;
    try {
      panel.find('.raise-paid-count').val(String(draft.paid));
      if (isGM) panel.find('.raise-free-count').val(String(draft.free));
      updatePreview(false);
    } finally {
      applyingRemote = false;
    }
  });

  panel
    .find('.raise-paid-count')
    .off('input.masteryRaisePlan change.masteryRaisePlan')
    .on('input.masteryRaisePlan change.masteryRaisePlan', () => updatePreview(true));
  if (isGM) {
    panel
      .find('.raise-free-count')
      .off('input.masteryRaisePlan change.masteryRaisePlan')
      .on('input.masteryRaisePlan change.masteryRaisePlan', () => updatePreview(true));
  }
  panel
    .find('.ms-attack-memory-check, .ms-attack-memory-flavour')
    .off('input.masteryRaisePlan change.masteryRaisePlan')
    .on('input.masteryRaisePlan change.masteryRaisePlan', () => updatePreview(true));

  // Restore previously selected Memories after chat re-render.
  const persistedMemIds = Array.isArray(msFlags.memoryRaiseIds)
    ? msFlags.memoryRaiseIds.map((x: unknown) => String(x || '').trim()).filter(Boolean)
    : String(msFlags.memoryRaiseIds || '')
        .split(',')
        .map((x: string) => x.trim())
        .filter(Boolean);
  if (persistedMemIds.length) {
    const want = new Set(persistedMemIds);
    panel.find('.ms-attack-memory-check').each((_: number, el: HTMLElement) => {
      const $el = (globalThis as any).$(el);
      if (want.has(String($el.val() || ''))) $el.prop('checked', true);
    });
  }
  if (msFlags.memoryFlavour) {
    panel.find('.ms-attack-memory-flavour').val(String(msFlags.memoryFlavour));
  }

  updatePreview(false);
}

