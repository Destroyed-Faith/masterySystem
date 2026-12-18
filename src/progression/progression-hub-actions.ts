/**
 * Shared XP progression helpers for the character sheet and Progression Hub.
 */

import { assertProgressionEditable } from '../sheets/actor-sheet-identity.js';
import { buildArtifactEvolutionCards } from '../artifacts/artifact-evolution-actions.js';
import {
  ARTIFACT_CAPACITY_DEFAULT,
  countBoundArtifacts,
} from '../utils/artifact-actor-rules.js';
import {
  actorHasProgressionArtifacts,
  listUnwiredEmbeddedArtifacts,
} from '../utils/artifact-tree-grant.js';
import { attributeBandCost, powerLevelCost, MAX_ATTRIBUTE } from '../utils/constants.js';
import { getPowerMinLevel as resolvePowerMinLevel } from '../utils/power-xp-refund.js';
import { calculateMaxPowerLevel } from '../utils/calculations.js';
import {
  SKILL_FIELD_LABELS,
  SPECIALIZATION_MAX_RANK,
  ensureStartingProfessionSlots,
  inferProfessionXpInvested,
  professionIdentityKey,
  readSpecializations,
  specializationXpCostFromTo,
  specializationXpCostToReach,
  removeSpecialization,
  specializationRankUpCost,
  upsertSpecialization,
  validateSpecializationList,
  type SpecializationRecord,
} from '../rules/index.js';
import * as stepRule from '../utils/xp-step-rule.js';
import {
  appendXpHistory,
  buildBandedStepEntries,
  currentXpUser,
  type XpHistoryBalances,
  type XpHistoryEntry,
} from '../utils/xp-history.js';

export const ATTRIBUTE_KEYS = [
  'might',
  'agility',
  'vitality',
  'intellect',
  'resolve',
  'influence',
  'wits',
] as const;

export interface XpState {
  available: number;
  regularAvailable: number;
  freeAvailable: number;
  freeEarned: number;
  freeSpent: number;
  totalEarned: number;
  totalSpent: number;
  history: any[];
}

export function getXpState(actor: any): XpState {
  const system = actor.system || {};
  const points = system.points || {};
  const xp = system.xp || {};
  const regularAvailable = points.xp ?? 0;
  const freeAvailable = points.xpFree ?? 0;
  return {
    available: regularAvailable + freeAvailable,
    regularAvailable,
    freeAvailable,
    freeEarned: xp.freeEarned ?? 0,
    freeSpent: xp.freeSpent ?? 0,
    totalEarned: xp.totalEarned ?? 0,
    totalSpent: xp.totalSpent ?? 0,
    history: xp.history ?? [],
  };
}

export function hasFreeXp(actor: any): boolean {
  return getXpState(actor).freeAvailable > 0;
}

export function applyXpCost(
  xpState: Pick<XpState, 'regularAvailable' | 'freeAvailable' | 'freeEarned' | 'freeSpent' | 'totalSpent'>,
  netCost: number,
): { pointsXp: number; pointsXpFree: number; totalSpent: number; freeSpent: number } {
  let regular = xpState.regularAvailable;
  let free = xpState.freeAvailable;
  let totalSpent = xpState.totalSpent;
  let freeSpent = xpState.freeSpent;

  if (netCost > 0) {
    const fromFree = Math.min(free, netCost);
    const fromReg = netCost - fromFree;
    free -= fromFree;
    regular -= fromReg;
    freeSpent += fromFree;
    totalSpent += fromReg;
  } else if (netCost < 0) {
    const refund = -netCost;
    const toFree = Math.max(0, Math.min(refund, xpState.freeEarned - free));
    const toReg = refund - toFree;
    free += toFree;
    regular += toReg;
    freeSpent = Math.max(0, freeSpent - toFree);
    totalSpent = Math.max(0, totalSpent - toReg);
  }

  return {
    pointsXp: regular,
    pointsXpFree: free,
    totalSpent: Math.max(0, totalSpent),
    freeSpent: Math.max(0, freeSpent),
  };
}

export function getAttributeXpBaseline(actor: any, attributeKey: string): number {
  const system = actor.system as any;
  const current = Number(system.attributes?.[attributeKey]?.value ?? 2) || 0;
  const b = system.xp?.attributeBaselines?.[attributeKey];
  if (typeof b === 'number' && !Number.isNaN(b)) return Math.min(b, current);
  return current;
}

export function calculateAttributePendingNetCost(
  actor: any,
  pendingMap: Record<string, number>,
): number {
  let net = 0;
  for (const attr of ATTRIBUTE_KEYS) {
    const pending = pendingMap[attr] || 0;
    if (!pending) continue;
    const current = actor.system.attributes[attr]?.value || 0;
    if (pending > 0) {
      for (let i = 0; i < pending; i++) {
        net += attributeBandCost(current + i + 1);
      }
    } else {
      const baseline = getAttributeXpBaseline(actor, attr);
      const steps = Math.abs(pending);
      for (let i = 0; i < steps; i++) {
        const dropFrom = current - i;
        if (dropFrom <= baseline) break;
        net -= attributeBandCost(dropFrom);
      }
    }
  }
  return net;
}

export function getPowerMinLevel(item: any): number {
  // Delegate to the shared baseline (floored at the category creation rank) so
  // downgrade limits and refunds stay consistent even with corrupt minLevel.
  return resolvePowerMinLevel(item);
}

export function getMaxPurchasablePowerLevel(actor: any): number {
  const mr = Math.max(1, Math.floor(Number((actor.system as any)?.mastery?.rank) || 1));
  return calculateMaxPowerLevel(mr);
}

export function calculatePowerPendingNetCost(
  actor: any,
  pendingMap: Record<string, number>,
): number {
  let net = 0;
  for (const [powerId, pending] of Object.entries(pendingMap)) {
    if (!pending) continue;
    const powerItem = (actor as any).items.get(powerId);
    if (!powerItem) continue;
    const currentLevel = (powerItem.system as any).level ?? 1;
    if (pending > 0) {
      for (let i = 1; i <= pending; i++) {
        net += powerLevelCost(currentLevel + i);
      }
    } else {
      // Levels at or below the creation baseline were never bought with XP.
      const minLevel = getPowerMinLevel(powerItem);
      const steps = Math.abs(pending);
      for (let i = 0; i < steps; i++) {
        const refundLevel = currentLevel - i;
        if (refundLevel <= minLevel) break;
        net -= powerLevelCost(refundLevel);
      }
    }
  }
  return net;
}

export interface ProgressionHubContext {
  xp: XpState;
  masteryRank: number;
  hasFreeXpPhase: boolean;
  artifactCapacity: { bound: number; max: number; full: boolean };
  attributes: Array<{ key: string; label: string; value: number; baseline: number }>;
  /** Specializations — Rank-up uses the Skill XP ladder (cost to reach next Rank). */
  specializations: Array<{
    id: string;
    name: string;
    field: string;
    fieldLabel: string;
    scope: string;
    rank: number;
    cost: number;
    canRankUp: boolean;
    bumpedThisStep: boolean;
  }>;
  /** @deprecated Flat cost retired — each Spec row carries its own `cost`. */
  specializationXpPerRank: number | null;
  powers: Array<{ id: string; name: string; level: number; minLevel: number; maxLevel: number }>;
  artifactCards: ReturnType<typeof buildArtifactEvolutionCards>;
  unwiredArtifacts: Array<{ id: string; name: string }>;
  hasArtifacts: boolean;
}

const ATTR_LABELS: Record<string, string> = {
  might: 'Might',
  agility: 'Agility',
  vitality: 'Vitality',
  intellect: 'Intellect',
  resolve: 'Resolve',
  influence: 'Influence',
  wits: 'Wits',
};

export function buildProgressionHubContext(actor: Actor): ProgressionHubContext {
  const xp = getXpState(actor);
  const masteryRank = (actor.system as any)?.mastery?.rank ?? 2;
  const maxPower = getMaxPurchasablePowerLevel(actor);

  const attributes = ATTRIBUTE_KEYS.map((key) => ({
    key,
    label: ATTR_LABELS[key] || key,
    value: Number((actor.system as any).attributes?.[key]?.value ?? 2) || 2,
    baseline: getAttributeXpBaseline(actor, key),
  }));

  const powers = Array.from((actor as any).items.filter((i: any) => i.type === 'power')).map((p: any) => ({
    id: p.id,
    name: p.name,
    level: (p.system as any).level ?? 1,
    minLevel: getPowerMinLevel(p),
    maxLevel: maxPower,
  }));

  const boundCount = countBoundArtifacts(actor);
  const unwired = listUnwiredEmbeddedArtifacts(actor);

  return {
    xp,
    masteryRank,
    hasFreeXpPhase: hasFreeXp(actor),
    artifactCapacity: {
      bound: boundCount,
      max: ARTIFACT_CAPACITY_DEFAULT,
      full: boundCount >= ARTIFACT_CAPACITY_DEFAULT,
    },
    attributes,
    specializations: readSpecializations((actor as any).system).map((s) => ({
      id: s.id,
      name: s.name,
      field: s.field ?? '',
      fieldLabel: String(s.origin || '').trim() || (s.field ? SKILL_FIELD_LABELS[s.field] : ''),
      scope: s.scope,
      rank: s.rank,
      cost: specializationRankUpCost(s.rank),
      canRankUp: s.rank < SPECIALIZATION_MAX_RANK,
      // Informational only — consecutive Specialization ranks in one step are legal.
      bumpedThisStep: stepRule.isBumped(stepRule.readStep(actor), 'skill', s.id),
    })),
    specializationXpPerRank: null,
    powers: powers.sort((a, b) => a.name.localeCompare(b.name)),
    artifactCards: buildArtifactEvolutionCards(actor),
    unwiredArtifacts: unwired.map((e: any) => ({ id: e.id, name: e.name })),
    hasArtifacts: actorHasProgressionArtifacts(actor),
  };
}

/** Lowest value a GM may set an Attribute to from the sheet (below the creation baseline). */
export const GM_ATTRIBUTE_FLOOR = 1;

export interface ApplyAttributePendingOptions {
  /** False: change the values without spending or refunding XP (GM only). */
  payXp?: boolean;
  /** GM override: allow values below the creation baseline (down to GM_ATTRIBUTE_FLOOR). */
  gmOverride?: boolean;
}

export async function applyAttributePendingChanges(
  actor: Actor,
  pendingMap: Record<string, number>,
  options: ApplyAttributePendingOptions = {},
): Promise<{ ok: boolean; error?: string }> {
  if (!assertProgressionEditable(actor)) {
    return { ok: false, error: 'Progression locked on unlinked token.' };
  }
  const payXp = options.payXp !== false;
  const xpState = getXpState(actor);
  const netCost = payXp ? calculateAttributePendingNetCost(actor, pendingMap) : 0;
  if (netCost > xpState.available) {
    return { ok: false, error: `Not enough XP (need ${netCost}, have ${xpState.available}).` };
  }

  const updates: Record<string, unknown> = {};
  let stepAfter = stepRule.readStep(actor);

  for (const attrKey of ATTRIBUTE_KEYS) {
    const pending = pendingMap[attrKey] || 0;
    if (!pending) continue;
    const currentValue = actor.system.attributes[attrKey]?.value || 0;
    const newValue = currentValue + pending;
    const floor = options.gmOverride ? GM_ATTRIBUTE_FLOOR : getAttributeXpBaseline(actor, attrKey);
    if (newValue < floor || newValue > MAX_ATTRIBUTE) {
      return { ok: false, error: `Invalid attribute change for ${attrKey}.` };
    }
    if (pending > 0) {
      stepAfter = stepRule.recordBump(stepAfter, 'attribute', attrKey);
    } else if (pending < 0) {
      stepAfter = stepRule.undoBump(stepAfter, 'attribute', attrKey);
    }
    updates[`system.attributes.${attrKey}.value`] = newValue;
  }

  updates['system.xp.currentStep.attributes'] = [...stepAfter.attributes];
  updates['system.xp.currentStep.skills'] = [...stepAfter.skills];
  updates['system.xp.currentStep.powers'] = [...stepAfter.powers];
  updates['system.xp.currentStep.artifacts'] = [...stepAfter.artifacts];
  if (!payXp) {
    await actor.update(updates);
    return { ok: true };
  }

  const acct = applyXpCost(xpState, netCost);
  updates['system.points.xp'] = acct.pointsXp;
  updates['system.points.xpFree'] = acct.pointsXpFree;
  updates['system.xp.totalSpent'] = acct.totalSpent;
  updates['system.xp.freeSpent'] = acct.freeSpent;

  const historyEntries = buildBandedStepEntries({
    category: 'attribute',
    pendingMap,
    getCurrent: key => Number((actor.system as any).attributes?.[key]?.value ?? 0) || 0,
    getLabel: key => ATTR_LABELS[key] || key,
    costForTarget: attributeBandCost,
    before: {
      available: xpState.available,
      totalEarned: xpState.totalEarned,
      totalSpent: xpState.totalSpent,
    },
    after: {
      available: acct.pointsXp + acct.pointsXpFree,
      totalEarned: xpState.totalEarned,
      totalSpent: acct.totalSpent,
    },
    user: currentXpUser(),
  });
  if (historyEntries.length) {
    updates['system.xp.history'] = appendXpHistory(actor, historyEntries);
  }

  await actor.update(updates);
  return { ok: true };
}

/**
 * Spend ladder XP to raise one Specialization by one Rank
 * (or learn a new one at Rank 1 via learn). Multiple consecutive ranks in one
 * Upgrade Step are legal when each intermediate rank is paid separately.
 * Costs apply to future advancements only — never refund past ranks.
 */
async function spendSpecializationXp(
  actor: Actor,
  specId: string,
  nextSpecs: SpecializationRecord[],
  note: string,
  fromRank: number,
  toRank: number,
  name: string,
): Promise<{ ok: boolean; error?: string }> {
  const xpState = getXpState(actor);
  const cost = specializationRankUpCost(fromRank);
  if (cost > xpState.available) {
    return { ok: false, error: `Not enough XP (need ${cost}, have ${xpState.available}).` };
  }
  let stepAfter = stepRule.readStep(actor);
  stepAfter = stepRule.recordBump(stepAfter, 'skill', specId);
  const acct = applyXpCost(xpState, cost);
  const stamped = nextSpecs.map((s) => {
    if (s.id !== specId) return s;
    const prior = Math.max(0, Math.floor(Number(s.xpInvested) || 0));
    return { ...s, xpInvested: prior + cost, gmGranted: false };
  });
  const user = currentXpUser();
  const entry: XpHistoryEntry = {
    ts: Date.now(),
    userId: user.userId,
    userName: user.userName,
    kind: 'spend',
    category: 'skill',
    amount: cost,
    note,
    details: { key: specId, name, from: fromRank, to: toRank, cost, specialization: true },
    before: {
      available: xpState.available,
      totalEarned: xpState.totalEarned,
      totalSpent: xpState.totalSpent,
    },
    after: {
      available: acct.pointsXp + acct.pointsXpFree,
      totalEarned: xpState.totalEarned,
      totalSpent: acct.totalSpent,
    },
  };
  await actor.update({
    'system.specializations': stamped,
    'system.points.xp': acct.pointsXp,
    'system.points.xpFree': acct.pointsXpFree,
    'system.xp.totalSpent': acct.totalSpent,
    'system.xp.freeSpent': acct.freeSpent,
    'system.xp.currentStep.attributes': [...stepAfter.attributes],
    'system.xp.currentStep.skills': [...stepAfter.skills],
    'system.xp.currentStep.powers': [...stepAfter.powers],
    'system.xp.currentStep.artifacts': [...stepAfter.artifacts],
    'system.xp.history': appendXpHistory(actor, [entry]),
  });
  return { ok: true };
}

/**
 * Remove a Profession under lifecycle rules and refund only invested XP
 * (never the free Rank-2 starting base).
 */
export async function applySpecializationDeleteWithRefund(
  actor: Actor,
  specId: string,
): Promise<{ ok: boolean; error?: string; refunded?: number; name?: string; mode?: string }> {
  if (!assertProgressionEditable(actor)) {
    return { ok: false, error: 'Progression locked on unlinked token.' };
  }
  const {
    ensureStartingProfessionSlots,
    planProfessionDelete,
  } = await import('../rules/index.js');
  const specs = ensureStartingProfessionSlots(readSpecializations((actor as any).system));
  const creationComplete = (actor as any).system?.creation?.complete !== false;
  const isGM = !!(globalThis as any).game?.user?.isGM;
  const plan = planProfessionDelete(specs, specId, { creationComplete, isGM });
  if (!plan.ok || !plan.spec) {
    return { ok: false, error: plan.error ?? 'Could not delete Profession.' };
  }
  const spec = plan.spec;
  const refund = Math.max(0, Math.floor(Number(plan.refund) || 0));
  const next = removeSpecialization(specs, specId);
  if (refund <= 0) {
    await actor.update({ 'system.specializations': next });
    return { ok: true, refunded: 0, name: spec.name, mode: plan.mode };
  }
  const xpState = getXpState(actor);
  const acct = applyXpCost(xpState, -refund);
  const user = currentXpUser();
  const entry: XpHistoryEntry = {
    ts: Date.now(),
    userId: user.userId,
    userName: user.userName,
    kind: 'adjust',
    category: 'skill',
    amount: refund,
    note: `refund: ${spec.name} Profession removed (Rank ${spec.rank})`,
    details: {
      key: specId,
      name: spec.name,
      from: spec.rank,
      to: 0,
      cost: refund,
      specialization: true,
      refund: true,
      mode: plan.mode,
    },
    before: {
      available: xpState.available,
      totalEarned: xpState.totalEarned,
      totalSpent: xpState.totalSpent,
    },
    after: {
      available: acct.pointsXp + acct.pointsXpFree,
      totalEarned: xpState.totalEarned,
      totalSpent: acct.totalSpent,
    },
  };
  await actor.update({
    'system.specializations': next,
    'system.points.xp': acct.pointsXp,
    'system.points.xpFree': acct.pointsXpFree,
    'system.xp.totalSpent': acct.totalSpent,
    'system.xp.freeSpent': acct.freeSpent,
    'system.xp.history': appendXpHistory(actor, [entry]),
  });
  return { ok: true, refunded: refund, name: spec.name, mode: plan.mode };
}

/** Raise an existing Specialization by one Rank (ladder XP for next Rank). */
export async function applySpecializationRankUp(
  actor: Actor,
  specId: string,
): Promise<{ ok: boolean; error?: string; newRank?: number }> {
  if (!assertProgressionEditable(actor)) {
    return { ok: false, error: 'Progression locked on unlinked token.' };
  }
  const specs = readSpecializations((actor as any).system);
  const spec = specs.find((s) => s.id === specId);
  if (!spec) return { ok: false, error: 'Specialization not found.' };
  if (spec.rank >= SPECIALIZATION_MAX_RANK) {
    return { ok: false, error: `${spec.name} is already at Rank ${SPECIALIZATION_MAX_RANK}.` };
  }
  const to = spec.rank + 1;
  const next = specs.map((s) => (s.id === specId ? { ...s, rank: to } : s));
  const res = await spendSpecializationXp(
    actor,
    specId,
    next,
    `${spec.name} ${spec.rank} → ${to} (Specialization)`,
    spec.rank,
    to,
    spec.name,
  );
  return res.ok ? { ok: true, newRank: to } : res;
}

/** Profession Ranks the GM may set from the sheet (deleting a Profession has its own flow). */
export const GM_PROFESSION_FLOOR = 1;

/** Professions with stamped starting slots, so invested XP can be inferred. */
export function readProfessionsForXp(actor: any): SpecializationRecord[] {
  return ensureStartingProfessionSlots(readSpecializations(actor?.system));
}

/**
 * Lowest Rank reachable by refunding XP-paid Ranks only
 * (free starting Ranks and GM grants never refund).
 */
export function getProfessionPaidFloor(spec: SpecializationRecord): number {
  let rank = Math.max(0, Math.min(SPECIALIZATION_MAX_RANK, Math.floor(Number(spec.rank) || 0)));
  let invested = inferProfessionXpInvested(spec);
  while (rank > GM_PROFESSION_FLOOR) {
    const cost = specializationXpCostToReach(rank);
    if (invested < cost) break;
    invested -= cost;
    rank -= 1;
  }
  return Math.max(GM_PROFESSION_FLOOR, rank);
}

/** Signed XP for moving one Profession from `fromRank` to `toRank` (negative = refund). */
export function professionRankChangeCost(
  spec: SpecializationRecord,
  fromRank: number,
  toRank: number,
): number {
  if (toRank > fromRank) return specializationXpCostFromTo(fromRank, toRank);
  if (toRank < fromRank) {
    const paidFloor = getProfessionPaidFloor(spec);
    const refundFrom = Math.max(toRank, paidFloor);
    return refundFrom < fromRank ? -specializationXpCostFromTo(refundFrom, fromRank) : 0;
  }
  return 0;
}

export function calculateProfessionPendingNetCost(
  actor: any,
  pendingMap: Record<string, number>,
): number {
  let total = 0;
  for (const spec of readProfessionsForXp(actor)) {
    const pending = pendingMap[spec.id] || 0;
    if (!pending) continue;
    total += professionRankChangeCost(spec, spec.rank, spec.rank + pending);
  }
  return total;
}

export interface ApplyProfessionPendingOptions {
  /** False: change Ranks without spending or refunding XP (GM only). */
  payXp?: boolean;
  /** GM override: allow Ranks below the XP-paid floor (down to GM_PROFESSION_FLOOR). */
  gmOverride?: boolean;
}

/** Commit signed pending Profession Rank changes (sheet +/− with Confirm). */
export async function applyProfessionPendingChanges(
  actor: Actor,
  pendingMap: Record<string, number>,
  options: ApplyProfessionPendingOptions = {},
): Promise<{ ok: boolean; error?: string }> {
  if (!assertProgressionEditable(actor)) {
    return { ok: false, error: 'Progression locked on unlinked token.' };
  }
  const payXp = options.payXp !== false;
  const xpState = getXpState(actor);
  const specs = readProfessionsForXp(actor);
  const netCost = payXp ? calculateProfessionPendingNetCost(actor, pendingMap) : 0;
  if (netCost > xpState.available) {
    return { ok: false, error: `Not enough XP (need ${netCost}, have ${xpState.available}).` };
  }

  for (const spec of specs) {
    const pending = pendingMap[spec.id] || 0;
    if (!pending) continue;
    const to = spec.rank + pending;
    const floor = options.gmOverride ? GM_PROFESSION_FLOOR : getProfessionPaidFloor(spec);
    if (to < floor || to > SPECIALIZATION_MAX_RANK) {
      return { ok: false, error: `Invalid Rank change for ${spec.name}.` };
    }
  }

  let stepAfter = stepRule.readStep(actor);
  const changes: Array<{ spec: SpecializationRecord; to: number; cost: number }> = [];
  const next = specs.map((spec) => {
    const pending = pendingMap[spec.id] || 0;
    if (!pending) return spec;
    const to = spec.rank + pending;
    const signed = professionRankChangeCost(spec, spec.rank, to);
    const invested = inferProfessionXpInvested(spec);
    let xpInvested = invested;
    if (payXp) xpInvested = invested + signed;
    else if (to < spec.rank) xpInvested = Math.max(0, invested + signed);
    stepAfter =
      pending > 0
        ? stepRule.recordBump(stepAfter, 'skill', spec.id)
        : stepRule.undoBump(stepAfter, 'skill', spec.id);
    changes.push({ spec, to, cost: payXp ? signed : 0 });
    return {
      ...spec,
      rank: to,
      xpInvested: Math.max(0, xpInvested),
      ...(payXp && pending > 0 ? { gmGranted: false } : {}),
    };
  });
  if (!changes.length) return { ok: true };

  const updates: Record<string, unknown> = {
    'system.specializations': next,
    'system.xp.currentStep.attributes': [...stepAfter.attributes],
    'system.xp.currentStep.skills': [...stepAfter.skills],
    'system.xp.currentStep.powers': [...stepAfter.powers],
    'system.xp.currentStep.artifacts': [...stepAfter.artifacts],
  };
  if (!payXp) {
    await actor.update(updates);
    return { ok: true };
  }

  const acct = applyXpCost(xpState, netCost);
  updates['system.points.xp'] = acct.pointsXp;
  updates['system.points.xpFree'] = acct.pointsXpFree;
  updates['system.xp.totalSpent'] = acct.totalSpent;
  updates['system.xp.freeSpent'] = acct.freeSpent;

  const user = currentXpUser();
  const after = {
    available: acct.pointsXp + acct.pointsXpFree,
    totalEarned: xpState.totalEarned,
    totalSpent: acct.totalSpent,
  };
  const entries: XpHistoryEntry[] = changes
    .filter((c) => c.cost !== 0)
    .map((c) => ({
      ts: Date.now(),
      userId: user.userId,
      userName: user.userName,
      kind: c.cost > 0 ? 'spend' : 'adjust',
      category: 'skill',
      amount: Math.abs(c.cost),
      note:
        c.cost > 0
          ? `${c.spec.name} ${c.spec.rank} → ${c.to} (Profession)`
          : `refund: ${c.spec.name} ${c.spec.rank} → ${c.to} (Profession)`,
      details: {
        key: c.spec.id,
        name: c.spec.name,
        from: c.spec.rank,
        to: c.to,
        cost: Math.abs(c.cost),
        specialization: true,
        ...(c.cost < 0 ? { refund: true } : {}),
      },
      before: {
        available: xpState.available,
        totalEarned: xpState.totalEarned,
        totalSpent: xpState.totalSpent,
      },
      after,
    }));
  if (entries.length) updates['system.xp.history'] = appendXpHistory(actor, entries);

  await actor.update(updates);
  return { ok: true };
}

/** Learn a new Profession at Rank 1 (4 XP). */
export async function applySpecializationLearn(
  actor: Actor,
  input: { name: string; origin?: string; scope: string },
): Promise<{ ok: boolean; error?: string; id?: string }> {
  if (!assertProgressionEditable(actor)) {
    return { ok: false, error: 'Progression locked on unlinked token.' };
  }
  const name = String(input.name || '').trim();
  const origin = String(input.origin || '').trim();
  const scope = String(input.scope || '').trim();
  if (!name) return { ok: false, error: 'Name the Profession.' };
  if (!scope) return { ok: false, error: 'Agree a one-sentence scope.' };
  const specs = readSpecializations((actor as any).system);
  const record: SpecializationRecord = {
    id: professionIdentityKey(name),
    name,
    ...(origin ? { origin } : {}),
    scope,
    rank: 1,
  };
  if (specs.some((s) => s.id === record.id || s.name.trim().toLowerCase() === name.toLowerCase())) {
    return { ok: false, error: `${name} already exists — use Rank-up.` };
  }
  const next = upsertSpecialization(specs, record);
  const check = validateSpecializationList(next);
  if (!check.ok) return { ok: false, error: check.errors.join(' ') };
  const res = await spendSpecializationXp(
    actor,
    record.id,
    next,
    `${name} 0 → 1 (new Profession)`,
    0,
    1,
    name,
  );
  return res.ok ? { ok: true, id: record.id } : res;
}
export async function applyPowerPendingChanges(
  actor: Actor,
  pendingMap: Record<string, number>,
): Promise<{ ok: boolean; error?: string }> {
  if (!assertProgressionEditable(actor)) {
    return { ok: false, error: 'Progression locked on unlinked token.' };
  }
  const xpState = getXpState(actor);
  const netCost = calculatePowerPendingNetCost(actor, pendingMap);
  if (netCost > xpState.available) {
    return { ok: false, error: `Not enough XP (need ${netCost}, have ${xpState.available}).` };
  }

  let stepAfter = stepRule.readStep(actor);
  const itemUpdates: Array<{ id: string; level: number }> = [];

  for (const [powerId, pending] of Object.entries(pendingMap)) {
    if (!pending) continue;
    const item = (actor as any).items.get(powerId);
    if (!item || item.type !== 'power') continue;
    const current = (item.system as any).level ?? 1;
    const minLevel = getPowerMinLevel(item);
    const maxLevel = getMaxPurchasablePowerLevel(actor);
    const target = Math.max(minLevel, Math.min(maxLevel, current + pending));
    if (target === current) continue;
    if (pending > 0) {
      stepAfter = stepRule.recordBump(stepAfter, 'power', powerId);
    } else if (pending < 0) {
      stepAfter = stepRule.undoBump(stepAfter, 'power', powerId);
    }
    itemUpdates.push({ id: powerId, level: target });
  }

  const acct = applyXpCost(xpState, netCost);
  const historyEntries = buildBandedStepEntries({
    category: 'power',
    pendingMap,
    getCurrent: key => {
      const item = (actor as any).items.get(key);
      return Number((item?.system as any)?.level ?? 1) || 1;
    },
    getLabel: key => {
      const item = (actor as any).items.get(key);
      return String(item?.name || key);
    },
    costForTarget: powerLevelCost,
    before: {
      available: xpState.available,
      totalEarned: xpState.totalEarned,
      totalSpent: xpState.totalSpent,
    },
    after: {
      available: acct.pointsXp + acct.pointsXpFree,
      totalEarned: xpState.totalEarned,
      totalSpent: acct.totalSpent,
    },
    user: currentXpUser(),
  });
  const actorUpdates: Record<string, unknown> = {
    'system.points.xp': acct.pointsXp,
    'system.points.xpFree': acct.pointsXpFree,
    'system.xp.totalSpent': acct.totalSpent,
    'system.xp.freeSpent': acct.freeSpent,
    'system.xp.currentStep.attributes': [...stepAfter.attributes],
    'system.xp.currentStep.skills': [...stepAfter.skills],
    'system.xp.currentStep.powers': [...stepAfter.powers],
    'system.xp.currentStep.artifacts': [...stepAfter.artifacts],
  };
  if (historyEntries.length) {
    actorUpdates['system.xp.history'] = appendXpHistory(actor, historyEntries);
  }
  await actor.update(actorUpdates);

  for (const u of itemUpdates) {
    const item = (actor as any).items.get(u.id);
    if (item) await item.update({ 'system.level': u.level });
  }

  return { ok: true };
}
