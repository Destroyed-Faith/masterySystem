/**
 * Rules-based Special application shared by damage resolution, NPC reactions,
 * and the GM effect service (later: Region Behaviors).
 */

import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
import { getEffect, getEffectById } from '../utils/special-effects.js';
import { buildActorMechanicsBreakdown } from '../utils/power-mechanics.js';
import { getRoundState } from './action-economy.js';
import { heavyStoredDelta, normalizeHeavySpecialId } from './heavy-specials.js';

/**
 * Ward total on the defender: Passive `wardIncoming` plus the Stone
 * Special Negation. `tempWard` and `incomingSpecialReduction` store the
 * same grant, so the higher one counts once.
 */
export function getIncomingWardTotal(target: Actor | null | undefined): number {
  if (!target) return 0;
  let ward = 0;
  try {
    const combat = (globalThis as any).game?.combat ?? null;
    const sb = getRoundState(target as any, combat)?.stoneBonuses;
    const stoneWard = Math.max(
      Math.max(0, Math.floor(Number(sb?.tempWard ?? 0) || 0)),
      Math.max(0, Math.floor(Number(sb?.incomingSpecialReduction ?? 0) || 0)),
    );
    ward += stoneWard;
  } catch {
    /* no combat state — stones contribute 0 */
  }
  try {
    const bd = (target as any).system?.derived?.mechanicsBreakdown;
    ward += Math.max(0, Math.floor(Number(bd?.totals?.wardIncoming ?? 0) || 0));
  } catch {
    /* derived data unavailable */
  }
  if (ward <= 0) {
    try {
      const live = buildActorMechanicsBreakdown(target)?.totals?.wardIncoming;
      ward += Math.max(0, Math.floor(Number(live) || 0));
    } catch {
      /* optional */
    }
  }
  return ward;
}

/**
 * Ward — reduces every eligible hostile Special(X). `value: null` means fully
 * blocked. Positive effects (e.g. Regeneration) pass through unchanged.
 */
export function applyWardToIncomingSpecial(
  target: Actor,
  effectId: string | undefined,
  effectName: string,
  effectValue: number | null,
): { value: number | null; ward: number; before: number | null } {
  if (effectValue == null) return { value: effectValue, ward: 0, before: effectValue };
  const id = String(effectId || effectName || '').toLowerCase();
  if (id === 'regeneration' || id.includes('regeneration')) {
    return { value: effectValue, ward: 0, before: effectValue };
  }
  const effect = effectId ? getEffectById(effectId) : undefined;
  if (effect?.polarity === 'positive') {
    return { value: effectValue, ward: 0, before: effectValue };
  }
  const ward = getIncomingWardTotal(target);
  if (ward <= 0) return { value: effectValue, ward: 0, before: effectValue };
  const next = effectValue - heavyStoredDelta(effectId || effectName, ward);
  return { value: next > 0 ? next : null, ward, before: effectValue };
}

/** Vulnerability points for the chosen Special, before Special Negation. */
export function vulnerabilityBonusForSpecial(
  target: Actor | null | undefined,
  effectId: string | undefined,
  effectName: string,
): number {
  const list = (target as any)?.system?.disadvantages;
  if (!Array.isArray(list)) return 0;
  const want = normalizeHeavySpecialId(effectId || effectName);
  if (!want) return 0;
  for (const entry of list) {
    if (String(entry?.id || entry?.disadvantageId || '').toLowerCase() !== 'vulnerability') continue;
    const details = entry?.details ?? entry ?? {};
    const chosen = normalizeHeavySpecialId(details.vulnerability ?? entry?.vulnerability ?? '');
    if (!chosen || chosen !== want) continue;
    const points = Math.max(0, Math.min(3, Math.floor(Number(details.rank ?? entry?.rank ?? entry?.points) || 0)));
    if (points <= 0) continue;
    return heavyStoredDelta(want, points);
  }
  return 0;
}

export interface ApplySpecialStringsOptions {
  /** Skip Reactive Cleanse chat (e.g. bulk GM apply). */
  skipReactiveCleanse?: boolean;
  /** Optional token hint for status reads on unlinked actors. */
  tokenHint?: unknown;
  /**
   * When true, require a source actor for Challenge; reject with a note if missing.
   * Combat damage always has an attacker; GM tools should set this.
   */
  requireChallengeSource?: boolean;
  /** Defer token icon sync / sheet render (region apply during movement). */
  deferVisuals?: boolean;
  /** Store Ruin stacks without the immediate damage (state corrections only). */
  skipRuinImmediateDamage?: boolean;
}

/**
 * Apply status effects from specials to a target actor.
 * Challenge uses challenger-bound merge rules (sourceUuid + stack/replace).
 * Instant Specials are skipped (they never persist as statuses).
 */
export async function applySpecialStringsToTarget(
  target: Actor,
  specialsUsed: string[],
  attacker?: Actor | null,
  options?: ApplySpecialStringsOptions,
): Promise<string[]> {
  const limitNotes: string[] = [];
  if (!target || !specialsUsed?.length) return limitNotes;
  try {
    const { readActorStatusEffects, hasActiveSpecial } = await import('../system/active-specials.js');
    let list: any[] = readActorStatusEffects(target, options?.tokenHint).map((e) => ({ ...e }));
    const { mergeChallengeEntry } = await import('../system/pool-reduction.js');
    const sourceName = String((attacker as any)?.name ?? 'combat');
    const sourceUuid = attacker
      ? String((attacker as any).uuid ?? (attacker as any).id ?? '') || null
      : null;
    let ruinStacksAdded = 0;
    for (const specialName of specialsUsed) {
      const parseName = String(specialName || '')
        .replace(/\s*\[Passive:[^\]]*\]\s*$/i, '')
        .trim();
      const match = parseName.match(/^([^(]+)(?:\((\d+)\))?(?:\s+Heavy)?$/i);
      if (!match) continue;

      const effectName = match[1].trim();
      const effectValue = match[2] ? parseInt(match[2], 10) : null;
      let effectDef = getEffect(effectName);
      // K8.g: prefer catalog id when the token is already an id; display-name
      // getEffect remains the missing-ID bridge (pre-K9 / chat text payloads).
      try {
        const { compareIdentityDecision } = await import('../utils/identity-shadow.js');
        const decidedId = compareIdentityDecision(
          'specials.resolveByName',
          () => effectDef?.id || null,
          () => {
            const asId = getEffect(effectName);
            return asId?.id && asId.id === effectName.toLowerCase().replace(/\s+/g, '-')
              ? asId.id
              : { kind: 'unresolved', reason: 'special-key-required', name: effectName };
          },
          { name: effectName },
          { prefer: 'identity' },
        );
        if (typeof decidedId === 'string' && decidedId) {
          effectDef = getEffect(decidedId) || effectDef;
        }
      } catch {
        /* identity must never throw out of specials */
      }
      const effectId = effectDef?.id;

      if (effectDef?.category === 'instant') continue;

      if (effectId === 'prone') {
        if (hasActiveSpecial(target, 'immovable')) {
          limitNotes.push(`${(target as any).name} is Immovable — Prone has no effect.`);
          continue;
        }
        const { growthFormBlocksProne } = await import('./growth-form.js');
        if (growthFormBlocksProne(target, attacker)) {
          limitNotes.push(`${(target as any).name} Growth Form — Prone has no effect.`);
          continue;
        }
      }

      if (effectId === 'cleanse') {
        const x = Math.max(0, Math.floor(Number(effectValue) || 0));
        const passiveTag = /\[Passive:\s*([^\]]+)\]/i.exec(specialName);
        const passiveLabel = passiveTag?.[1]?.trim() || '';
        const cleansePrefix = passiveLabel ? `Passive Cleanse (${passiveLabel})` : 'Cleanse';
        if (x > 0) {
          const { distributeCleanseAcrossList, formatCleanseDistribution } =
            await import('../system/pool-reduction.js');
          let cleanseX = x;
          try {
            const { cleanseBonusFromMending } = await import('./restoration-limit.js');
            if (attacker) cleanseX += cleanseBonusFromMending(attacker);
          } catch {
            /* optional */
          }
          const cleansed = distributeCleanseAcrossList(list, cleanseX);
          if (cleansed.applied) {
            list = cleansed.statusEffects;
            limitNotes.push(`${cleansePrefix}(${x}) → ${formatCleanseDistribution(cleansed)}`);
          } else {
            limitNotes.push(`${cleansePrefix}(${x}) — no eligible Special to reduce`);
          }
        }
        continue;
      }

      const isChallenge = effectId === 'challenge' || effectName.toLowerCase() === 'challenge';
      if (isChallenge && options?.requireChallengeSource && !sourceUuid) {
        limitNotes.push(`Challenge requires a source challenger — not applied to ${(target as any).name}.`);
        continue;
      }

      let wardedValue = effectValue;
      if (effectValue != null) {
        const vuln = vulnerabilityBonusForSpecial(target, effectId, effectName);
        const incoming = effectValue + vuln;
        if (vuln > 0) {
          limitNotes.push(
            `Vulnerability +${vuln}: ${effectName}(${effectValue}) → ${effectName}(${incoming})`,
          );
        }
        const wardResult = applyWardToIncomingSpecial(target, effectId, effectName, incoming);
        if (wardResult.ward > 0 && wardResult.before != null) {
          if (wardResult.value === null) {
            limitNotes.push(
              `Ward −${wardResult.ward}: ${effectName}(${wardResult.before}) fully blocked`,
            );
            continue;
          }
          if (wardResult.value < wardResult.before) {
            limitNotes.push(
              `Ward −${wardResult.ward}: ${effectName}(${wardResult.before}) → ${effectName}(${wardResult.value})`,
            );
          }
        }
        if (wardResult.value === null) continue;
        wardedValue = wardResult.value;
      }

      if (wardedValue != null) {
        try {
          const { applyBossNegationToValue, spendBossNegationPool, readBossNegationMode, chooseBossNegationPoolSpend } =
            await import('./boss-special-negation.js');
          const sameActor =
            attacker &&
            String((attacker as any).id || '') === String((target as any).id || '');
          const hostile = effectDef?.polarity !== 'positive';
          let poolSpend: number | undefined;
          if (!sameActor && hostile && readBossNegationMode(target) === 'pool') {
            poolSpend = await chooseBossNegationPoolSpend(target, effectName, wardedValue, effectId);
          }
          const boss = sameActor || !hostile
            ? { value: wardedValue, negated: 0, fullyNegated: false, mode: 'off' as const }
            : applyBossNegationToValue(target as any, wardedValue, poolSpend, effectId);
          if (boss.negated > 0) {
            if (boss.mode === 'pool') await spendBossNegationPool(target as any, boss.negated);
            if (boss.fullyNegated) {
              limitNotes.push(
                `Boss Special Negation −${boss.negated}: ${effectName}(${wardedValue}) fully negated`,
              );
              continue;
            }
            limitNotes.push(
              `Boss Special Negation −${boss.negated}: ${effectName}(${wardedValue}) → ${effectName}(${boss.value})`,
            );
            wardedValue = boss.value ?? 0;
          }
        } catch {
          /* boss negation optional */
        }
      }

      // NPC Resistance / Immunity (with Special Negation; after delivery bonuses).
      {
        const {
          applyNpcTraitToIncomingSpecial,
          announceNpcSpecialTraitOnce,
        } = await import('../rules/npc-special-traits.js');
        const traitResult = applyNpcTraitToIncomingSpecial({
          actor: target,
          specialName: effectName,
          value: wardedValue,
        });
        if (traitResult.blockedByImmunity) {
          limitNotes.push(`Immunity: ${effectName} — not applied`);
          if (traitResult.traitNote) {
            await announceNpcSpecialTraitOnce({
              actor: target,
              specialName: effectName,
              message: traitResult.traitNote,
            });
          }
          continue;
        }
        if (traitResult.resistanceApplied > 0 && traitResult.traitNote) {
          const before = wardedValue;
          wardedValue = traitResult.value;
          limitNotes.push(
            wardedValue == null
              ? `Resistance −${traitResult.resistanceApplied}: ${effectName}(${before}) fully blocked`
              : `Resistance −${traitResult.resistanceApplied}: ${effectName}(${before}) → ${effectName}(${wardedValue})`,
          );
          await announceNpcSpecialTraitOnce({
            actor: target,
            specialName: effectName,
            message: traitResult.traitNote,
          });
          if (wardedValue == null) continue;
        }
      }

      if (effectId === 'root' && wardedValue !== null && wardedValue > 0 && wardedValue < 2) {
        limitNotes.push('Root(1) is below the minimum applied value of Root(2) — not applied.');
        continue;
      }

      if (isChallenge && wardedValue !== null && wardedValue > 0) {
        list = mergeChallengeEntry(list, wardedValue, sourceName, sourceUuid);
        continue;
      }

      if (effectId === 'ruin' && wardedValue !== null && wardedValue > 0) {
        ruinStacksAdded += wardedValue;
      }

      const existingEffect = list.find(
        (e: any) => (effectId && e.id === effectId) || e.name === effectName,
      );
      if (existingEffect) {
        if (wardedValue !== null) {
          existingEffect.value = (existingEffect.value || 0) + wardedValue;
        }
        if (effectId && !existingEffect.id) existingEffect.id = effectId;
      } else {
        const srcRank = attacker ? getRulesMasteryRank(attacker) : null;
        list.push({
          id: effectId,
          name: effectName,
          value: wardedValue,
          source: sourceName,
          ...(sourceUuid ? { sourceUuid } : {}),
          ...(srcRank ? { sourceMasteryRank: srcRank } : {}),
          timestamp: Date.now(),
        });
      }
    }

    let ruinImmediate: import('./ruin-immediate.js').RuinImmediateResult | null = null;
    if (ruinStacksAdded > 0 && !options?.skipRuinImmediateDamage) {
      const { buildRuinImmediateDamage } = await import('./ruin-immediate.js');
      ruinImmediate = await buildRuinImmediateDamage(target, ruinStacksAdded);
    }

    const { writeActorStatusList } = await import('../system/assign-status.js');
    await writeActorStatusList(target, list, ruinImmediate?.patch ?? {}, {
      deferVisuals: !!options?.deferVisuals,
    });

    if (ruinImmediate?.note) {
      const { announceRuinImmediateDamage, afterRuinImmediateDamage } = await import('./ruin-immediate.js');
      await announceRuinImmediateDamage(target, ruinImmediate);
      await afterRuinImmediateDamage(target, ruinImmediate);
    }

    if (!options?.skipReactiveCleanse) {
      try {
        const { maybeOfferReactiveCleanseChat } = await import('./reaction-followups.js');
        await maybeOfferReactiveCleanseChat(
          target,
          specialsUsed,
          (globalThis as any).game?.combat ?? null,
        );
      } catch (cleanseErr) {
        console.debug?.('Mastery System | Reactive Cleanse prompt skipped', cleanseErr);
      }
    }
  } catch (error) {
    console.error('Mastery System | [APPLY SPECIAL EFFECTS] Error applying status effects', error);
  }
  return limitNotes;
}

/** Alias kept for damage-dialog call sites. */
export const applyStatusEffectsToTarget = applySpecialStringsToTarget;
