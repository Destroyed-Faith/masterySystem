/**
 * Controlled spend helpers for the Summon Bond Ritual UI.
 * Purchase counts are never taken from free-text number fields.
 */

import {
  BASE_SUMMON,
  MAX_PURCHASE_HARD_CAP,
  SUMMON_CAPS,
  computeSummonBond,
  emptyBodySpend,
  emptyBondSpend,
  maxAttackPurchasesForMr,
  maxDamagePurchasesForMr,
  maxHpPurchasesForMr,
  maxMovementPurchases,
  maxSummonSharedDefense,
  maxSummonSpecialValue,
  normalizeMovementMode,
  sharedDefenseOf,
  type SummonBondUpgradeSpend,
  type SummonBodyUpgradeSpend,
  type SummonMovementMode,
} from './summon-bond-rules.js';

export type BondSpendField =
  | 'attackPurchases'
  | 'damagePurchases'
  | 'movementPurchases'
  | 'extraAttackPurchases'
  | 'skillDicePurchases'
  | 'additionalBodies'
  | 'specialValuePurchases';

export type BodySpendField = 'hpPurchases' | 'armorPurchases' | 'evadePurchases';

export type SpendClampContext = {
  boundStoneCount: number;
  /** Retired Skill Dice Token credit — counts toward remaining upgrade budget. */
  skillDiceTokenCredit?: number;
  movementMode: SummonMovementMode | string;
  /** Retired Summon Skill fields; any content makes the spend illegal until migrated. */
  selectedSkills?: string[];
  ownerMasteryRank?: number;
  skillDiceAlloc?: Record<string, number>;
};

const BOND_FIELD_COST: Record<BondSpendField, number> = {
  attackPurchases: SUMMON_CAPS.attackTokenCost,
  damagePurchases: SUMMON_CAPS.damageTokenCost,
  movementPurchases: SUMMON_CAPS.movementTokenCost,
  extraAttackPurchases: SUMMON_CAPS.extraAttackTokenCost,
  skillDicePurchases: SUMMON_CAPS.skillDiceTokenCost,
  additionalBodies: SUMMON_CAPS.extraBodyTokenCost,
  specialValuePurchases: SUMMON_CAPS.specialTokenCostPerPoint,
};

const BODY_FIELD_COST: Record<BodySpendField, number> = {
  hpPurchases: SUMMON_CAPS.hpTokenCost,
  armorPurchases: SUMMON_CAPS.armorTokenCost,
  evadePurchases: SUMMON_CAPS.evadeTokenCost,
};

/** parseInt-safe: NaN, negative, Infinity, and non-numeric values become 0. */
export function safePurchaseInt(raw: unknown, max = MAX_PURCHASE_HARD_CAP): number {
  let n: number;
  if (typeof raw === 'number') {
    n = raw;
  } else if (typeof raw === 'string') {
    const t = raw.trim();
    if (t === '') return 0;
    n = parseInt(t, 10);
  } else if (raw == null || raw === false) {
    return 0;
  } else {
    n = parseInt(String(raw), 10);
  }
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.floor(n));
}

export function isAbsurdPurchaseRaw(raw: unknown, max = MAX_PURCHASE_HARD_CAP): boolean {
  if (raw == null || raw === '') return false;
  if (typeof raw === 'number') {
    return !Number.isFinite(raw) || raw < 0 || raw > max;
  }
  if (typeof raw === 'string') {
    const t = raw.trim();
    if (t === '') return false;
    const n = parseInt(t, 10);
    return !Number.isFinite(n) || n < 0 || n > max;
  }
  const n = Number(raw);
  return !Number.isFinite(n) || n < 0 || n > max;
}

export function cloneSpend(spend: SummonBondUpgradeSpend): SummonBondUpgradeSpend {
  return {
    attackPurchases: spend.attackPurchases,
    damagePurchases: spend.damagePurchases,
    movementPurchases: spend.movementPurchases,
    extraAttackPurchases: spend.extraAttackPurchases,
    specialAccess: !!spend.specialAccess,
    specialValuePurchases: spend.specialValuePurchases,
    skillDicePurchases: spend.skillDicePurchases,
    additionalBodies: spend.additionalBodies,
    bodies: (spend.bodies || []).map((b) => ({
      hpPurchases: b.hpPurchases,
      armorPurchases: b.armorPurchases,
      evadePurchases: b.evadePurchases,
      sharedSenses: [...(b.sharedSenses || [])],
      powerTokenCosts: [...(b.powerTokenCosts || [])],
    })),
  };
}

export function sanitizeSpendNumbers(spend: SummonBondUpgradeSpend): SummonBondUpgradeSpend {
  const next = cloneSpend(spend);
  next.attackPurchases = safePurchaseInt(spend.attackPurchases);
  next.damagePurchases = safePurchaseInt(spend.damagePurchases);
  next.movementPurchases = safePurchaseInt(spend.movementPurchases);
  next.extraAttackPurchases = safePurchaseInt(spend.extraAttackPurchases);
  next.specialValuePurchases = safePurchaseInt(spend.specialValuePurchases);
  next.skillDicePurchases = safePurchaseInt(spend.skillDicePurchases);
  next.additionalBodies = safePurchaseInt(spend.additionalBodies);
  next.specialAccess = !!spend.specialAccess;
  const bodyCount = 1 + next.additionalBodies;
  const bodies: SummonBodyUpgradeSpend[] = [];
  for (let i = 0; i < bodyCount; i++) {
    const b = spend.bodies?.[i] ?? emptyBodySpend();
    bodies.push({
      hpPurchases: safePurchaseInt(b.hpPurchases),
      armorPurchases: safePurchaseInt(b.armorPurchases),
      evadePurchases: safePurchaseInt(b.evadePurchases),
      sharedSenses: [...(b.sharedSenses || [])],
      powerTokenCosts: (b.powerTokenCosts || []).map((c) => safePurchaseInt(c)),
    });
  }
  next.bodies = bodies;
  return next;
}

export function maxAffordablePurchases(remainingTokens: number, costPer: number, hardCap: number): number {
  if (costPer <= 0) return 0;
  return Math.min(hardCap, Math.floor(Math.max(0, remainingTokens) / costPer));
}

export function ruleMaxForBondField(field: BondSpendField, ctx: SpendClampContext): number {
  const mode = normalizeMovementMode(ctx.movementMode);
  const mr = ctx.ownerMasteryRank ?? 1;
  switch (field) {
    case 'movementPurchases':
      return maxMovementPurchases(mode);
    case 'extraAttackPurchases':
      return SUMMON_CAPS.maxExtraAttackPurchases;
    case 'specialValuePurchases':
      return Math.max(0, maxSummonSpecialValue(mr) - 1);
    case 'attackPurchases':
      return maxAttackPurchasesForMr(mr);
    case 'damagePurchases':
      return maxDamagePurchasesForMr(mr);
    case 'skillDicePurchases':
    case 'additionalBodies':
      return MAX_PURCHASE_HARD_CAP;
    default:
      return MAX_PURCHASE_HARD_CAP;
  }
}

export function ruleMaxForBodyField(field: BodySpendField, ctx: SpendClampContext): number {
  if (field === 'hpPurchases') return maxHpPurchasesForMr(ctx.ownerMasteryRank ?? 1);
  // Armor / Evade share Shared Defense; hard purchase count is not the binding limit.
  return MAX_PURCHASE_HARD_CAP;
}

/** Preview Shared Defense after one more Armor or Evade purchase on a body. */
function sharedDefenseAfterBodyStep(
  spend: SummonBondUpgradeSpend,
  bodyIndex: number,
  field: BodySpendField,
  nextPurchases: number,
): number {
  const body = spend.bodies[bodyIndex] ?? emptyBodySpend();
  const arP = field === 'armorPurchases' ? nextPurchases : safePurchaseInt(body.armorPurchases);
  const evP = field === 'evadePurchases' ? nextPurchases : safePurchaseInt(body.evadePurchases);
  const armor = BASE_SUMMON.armor + arP * SUMMON_CAPS.armorGain;
  const evade = BASE_SUMMON.evade + evP * SUMMON_CAPS.evadeGain;
  return sharedDefenseOf(armor, evade);
}

function tokensRemainingFor(spend: SummonBondUpgradeSpend, ctx: SpendClampContext): number {
  return computeSummonBond({
    boundStoneCount: ctx.boundStoneCount,
    skillDiceTokenCredit: Math.max(0, Math.floor(Number(ctx.skillDiceTokenCredit) || 0)),
    movementMode: normalizeMovementMode(ctx.movementMode),
    spend: sanitizeSpendNumbers(spend),
    ownerMasteryRank: ctx.ownerMasteryRank,
  }).tokensRemaining;
}

export function applyBondFieldDelta(
  spend: SummonBondUpgradeSpend,
  field: BondSpendField,
  delta: number,
  ctx: SpendClampContext,
): SummonBondUpgradeSpend | null {
  if (delta !== 1 && delta !== -1) return null;
  const next = sanitizeSpendNumbers(spend);
  const cur = safePurchaseInt(next[field]);
  const nextVal = cur + delta;
  if (nextVal < 0) return null;
  if (field === 'specialValuePurchases' && !next.specialAccess) return null;
  const ruleMax = ruleMaxForBondField(field, ctx);
  if (nextVal > ruleMax) return null;
  // Summon Skill Dice purchases are retired — never allow new buys.
  if (field === 'skillDicePurchases' && delta > 0) return null;
  next[field] = nextVal;
  if (field === 'additionalBodies') {
    const bodyCount = 1 + nextVal;
    while (next.bodies.length < bodyCount) next.bodies.push(emptyBodySpend());
    next.bodies = next.bodies.slice(0, bodyCount);
  }
  if (tokensRemainingFor(next, ctx) < 0) return null;
  return next;
}

export function applyBodyFieldDelta(
  spend: SummonBondUpgradeSpend,
  bodyIndex: number,
  field: BodySpendField,
  delta: number,
  ctx: SpendClampContext,
): SummonBondUpgradeSpend | null {
  if (delta !== 1 && delta !== -1) return null;
  const next = sanitizeSpendNumbers(spend);
  const body = next.bodies[bodyIndex];
  if (!body) return null;
  const cur = safePurchaseInt(body[field]);
  const nextVal = cur + delta;
  if (nextVal < 0) return null;
  if (nextVal > ruleMaxForBodyField(field, ctx)) return null;
  if (delta > 0 && (field === 'armorPurchases' || field === 'evadePurchases')) {
    const sd = sharedDefenseAfterBodyStep(next, bodyIndex, field, nextVal);
    if (sd > maxSummonSharedDefense(ctx.ownerMasteryRank ?? 1)) return null;
  }
  body[field] = nextVal;
  if (tokensRemainingFor(next, ctx) < 0) return null;
  return next;
}

export type IllegalSpendReport = {
  illegal: boolean;
  reasons: string[];
  absurd: boolean;
  overBudget: boolean;
};

function collectPurchaseRaws(spend: SummonBondUpgradeSpend): unknown[] {
  const raws: unknown[] = [
    spend.attackPurchases,
    spend.damagePurchases,
    spend.movementPurchases,
    spend.extraAttackPurchases,
    spend.specialValuePurchases,
    spend.skillDicePurchases,
    spend.additionalBodies,
  ];
  for (const b of spend.bodies || []) {
    raws.push(b.hpPurchases, b.armorPurchases, b.evadePurchases);
    for (const c of b.powerTokenCosts || []) raws.push(c);
  }
  return raws;
}

export function inspectBondSpend(
  spend: SummonBondUpgradeSpend,
  ctx: SpendClampContext,
): IllegalSpendReport {
  const reasons: string[] = [];
  let absurd = false;
  for (const raw of collectPurchaseRaws(spend)) {
    if (isAbsurdPurchaseRaw(raw)) {
      absurd = true;
      break;
    }
  }
  if (absurd) {
    reasons.push('Illegal purchase values detected. Reset illegal purchases before applying the Bond Ritual.');
  }

  const sanitized = sanitizeSpendNumbers(spend);
  const mode = normalizeMovementMode(ctx.movementMode);
  const mr = ctx.ownerMasteryRank ?? 1;
  if (sanitized.movementPurchases > maxMovementPurchases(mode)) {
    reasons.push(
      `Movement purchases ${sanitized.movementPurchases} exceed max ${maxMovementPurchases(mode)} for ${mode}.`,
    );
  }
  if (sanitized.attackPurchases > maxAttackPurchasesForMr(mr)) {
    reasons.push(
      `Attack purchases ${sanitized.attackPurchases} exceed MR-band max ${maxAttackPurchasesForMr(mr)}.`,
    );
  }
  if (sanitized.damagePurchases > maxDamagePurchasesForMr(mr)) {
    reasons.push(
      `Damage purchases ${sanitized.damagePurchases} exceed MR-band max ${maxDamagePurchasesForMr(mr)}.`,
    );
  }
  if (sanitized.extraAttackPurchases > SUMMON_CAPS.maxExtraAttackPurchases) {
    reasons.push(
      `Extra Attack purchases ${sanitized.extraAttackPurchases} exceed max ${SUMMON_CAPS.maxExtraAttackPurchases}.`,
    );
  }
  if (sanitized.specialValuePurchases > 0 && !sanitized.specialAccess) {
    reasons.push('Special Value requires Special Access.');
  }
  const specialCap = maxSummonSpecialValue(mr);
  if (sanitized.specialValuePurchases > specialCap - 1) {
    reasons.push(`Special Value purchases exceed max ${specialCap - 1} (Special(${specialCap})).`);
  }
  const hpMax = maxHpPurchasesForMr(mr);
  const sdCap = maxSummonSharedDefense(mr);
  for (let i = 0; i < sanitized.bodies.length; i++) {
    const b = sanitized.bodies[i];
    if (b.hpPurchases > hpMax) {
      reasons.push(`Body ${i + 1}: HP purchases ${b.hpPurchases} exceed MR-band max ${hpMax}.`);
    }
    const armor = BASE_SUMMON.armor + b.armorPurchases * SUMMON_CAPS.armorGain;
    const evade = BASE_SUMMON.evade + b.evadePurchases * SUMMON_CAPS.evadeGain;
    const sd = sharedDefenseOf(armor, evade);
    if (sd > sdCap) {
      reasons.push(
        `Body ${i + 1}: Shared Defense ${sd} exceeds MR-band cap ${sdCap}.`,
      );
    }
    if ((b.powerTokenCosts || []).some((c) => safePurchaseInt(c) > 0)) {
      reasons.push(
        `Body ${i + 1}: catalogue Powers are not purchasable for Summons; clear powerTokenCosts.`,
      );
    }
  }

  if (
    sanitized.skillDicePurchases > 0 ||
    (ctx.selectedSkills ?? []).length > 0 ||
    Object.keys(ctx.skillDiceAlloc ?? {}).length > 0
  ) {
    reasons.push('Summon Skills and Skill Dice are retired; natural tasks use the owner\'s Professions.');
  }

  const computed = computeSummonBond({
    boundStoneCount: ctx.boundStoneCount,
    skillDiceTokenCredit: Math.max(0, Math.floor(Number(ctx.skillDiceTokenCredit) || 0)),
    movementMode: mode,
    spend: sanitized,
    ownerMasteryRank: ctx.ownerMasteryRank,
  });
  const overBudget = computed.tokensRemaining < 0;
  if (overBudget) {
    reasons.push(`Spent ${computed.tokensSpent} Tokens but only ${computed.tokensAvailable} available.`);
  }

  return {
    illegal: reasons.length > 0,
    reasons: [...new Set(reasons)],
    absurd,
    overBudget,
  };
}

/** Reset numeric purchases to 0. Keeps Special Access flag and first-body identity data. */
export function resetIllegalPurchases(spend: SummonBondUpgradeSpend): SummonBondUpgradeSpend {
  const first = spend.bodies?.[0];
  const reset = emptyBondSpend(1);
  reset.specialAccess = !!spend.specialAccess;
  reset.bodies = [
    {
      hpPurchases: 0,
      armorPurchases: 0,
      evadePurchases: 0,
      sharedSenses: first ? [...(first.sharedSenses || [])] : [],
      powerTokenCosts: first ? [...(first.powerTokenCosts || [])] : [],
    },
  ];
  return reset;
}

export type StepperView = {
  field: string;
  value: number;
  cost: number;
  effect: string;
  canMinus: boolean;
  canPlus: boolean;
  bodyIndex?: number;
};

export function bondStepperView(
  spend: SummonBondUpgradeSpend,
  field: BondSpendField,
  ctx: SpendClampContext,
  effect: string,
): StepperView {
  const sanitized = sanitizeSpendNumbers(spend);
  const value = safePurchaseInt(sanitized[field]);
  return {
    field,
    value,
    cost: BOND_FIELD_COST[field],
    effect,
    canMinus: applyBondFieldDelta(sanitized, field, -1, ctx) != null,
    canPlus: applyBondFieldDelta(sanitized, field, 1, ctx) != null,
  };
}

export function bodyStepperView(
  spend: SummonBondUpgradeSpend,
  bodyIndex: number,
  field: BodySpendField,
  ctx: SpendClampContext,
  effect: string,
): StepperView {
  const sanitized = sanitizeSpendNumbers(spend);
  const value = safePurchaseInt(sanitized.bodies[bodyIndex]?.[field] ?? 0);
  return {
    field,
    value,
    cost: BODY_FIELD_COST[field],
    effect,
    canMinus: applyBodyFieldDelta(sanitized, bodyIndex, field, -1, ctx) != null,
    canPlus: applyBodyFieldDelta(sanitized, bodyIndex, field, 1, ctx) != null,
    bodyIndex,
  };
}

