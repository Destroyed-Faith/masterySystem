/**
 * Rules-based Special application shared by damage resolution, NPC reactions,
 * and the GM effect service (later: Region Behaviors).
 */
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
import { getEffect, getEffectById } from '../utils/special-effects.js';
import { buildActorMechanicsBreakdown } from '../utils/power-mechanics.js';
import { getRoundState } from './action-economy.js';
/**
 * Ward total on the defender: Passive `wardIncoming` plus the Stone
 * Special Negation. `tempWard` and `incomingSpecialReduction` store the
 * same grant, so the higher one counts once.
 */
export function getIncomingWardTotal(target) {
    if (!target)
        return 0;
    let ward = 0;
    try {
        const combat = globalThis.game?.combat ?? null;
        const sb = getRoundState(target, combat)?.stoneBonuses;
        const stoneWard = Math.max(Math.max(0, Math.floor(Number(sb?.tempWard ?? 0) || 0)), Math.max(0, Math.floor(Number(sb?.incomingSpecialReduction ?? 0) || 0)));
        ward += stoneWard;
    }
    catch {
        /* no combat state — stones contribute 0 */
    }
    try {
        const bd = target.system?.derived?.mechanicsBreakdown;
        ward += Math.max(0, Math.floor(Number(bd?.totals?.wardIncoming ?? 0) || 0));
    }
    catch {
        /* derived data unavailable */
    }
    if (ward <= 0) {
        try {
            const live = buildActorMechanicsBreakdown(target)?.totals?.wardIncoming;
            ward += Math.max(0, Math.floor(Number(live) || 0));
        }
        catch {
            /* optional */
        }
    }
    return ward;
}
/**
 * Ward — reduces every eligible hostile Special(X). `value: null` means fully
 * blocked. Positive effects (e.g. Regeneration) pass through unchanged.
 */
export function applyWardToIncomingSpecial(target, effectId, effectName, effectValue) {
    if (effectValue == null)
        return { value: effectValue, ward: 0, before: effectValue };
    const id = String(effectId || effectName || '').toLowerCase();
    if (id === 'regeneration' || id.includes('regeneration')) {
        return { value: effectValue, ward: 0, before: effectValue };
    }
    const effect = effectId ? getEffectById(effectId) : undefined;
    if (effect?.polarity === 'positive') {
        return { value: effectValue, ward: 0, before: effectValue };
    }
    const ward = getIncomingWardTotal(target);
    if (ward <= 0)
        return { value: effectValue, ward: 0, before: effectValue };
    const next = effectValue - ward;
    return { value: next > 0 ? next : null, ward, before: effectValue };
}
/**
 * Apply status effects from specials to a target actor.
 * Challenge uses challenger-bound merge rules (sourceUuid + stack/replace).
 * Instant Specials are skipped (they never persist as statuses).
 */
export async function applySpecialStringsToTarget(target, specialsUsed, attacker, options) {
    const limitNotes = [];
    if (!target || !specialsUsed?.length)
        return limitNotes;
    try {
        const { readActorStatusEffects, hasActiveSpecial } = await import('../system/active-specials.js');
        let list = readActorStatusEffects(target, options?.tokenHint).map((e) => ({ ...e }));
        const { mergeChallengeEntry } = await import('../system/pool-reduction.js');
        const sourceName = String(attacker?.name ?? 'combat');
        const sourceUuid = attacker
            ? String(attacker.uuid ?? attacker.id ?? '') || null
            : null;
        let ruinStacksAdded = 0;
        for (const specialName of specialsUsed) {
            const parseName = String(specialName || '')
                .replace(/\s*\[Passive:[^\]]*\]\s*$/i, '')
                .trim();
            const match = parseName.match(/^([^(]+)(?:\((\d+)\))?$/);
            if (!match)
                continue;
            const effectName = match[1].trim();
            const effectValue = match[2] ? parseInt(match[2], 10) : null;
            let effectDef = getEffect(effectName);
            // K8.g: prefer catalog id when the token is already an id; display-name
            // getEffect remains the missing-ID bridge (pre-K9 / chat text payloads).
            try {
                const { compareIdentityDecision } = await import('../utils/identity-shadow.js');
                const decidedId = compareIdentityDecision('specials.resolveByName', () => effectDef?.id || null, () => {
                    const asId = getEffect(effectName);
                    return asId?.id && asId.id === effectName.toLowerCase().replace(/\s+/g, '-')
                        ? asId.id
                        : { kind: 'unresolved', reason: 'special-key-required', name: effectName };
                }, { name: effectName }, { prefer: 'identity' });
                if (typeof decidedId === 'string' && decidedId) {
                    effectDef = getEffect(decidedId) || effectDef;
                }
            }
            catch {
                /* identity must never throw out of specials */
            }
            const effectId = effectDef?.id;
            if (effectDef?.category === 'instant')
                continue;
            if (effectId === 'prone') {
                if (hasActiveSpecial(target, 'immovable')) {
                    limitNotes.push(`${target.name} is Immovable — Prone has no effect.`);
                    continue;
                }
                const { growthFormBlocksProne } = await import('./growth-form.js');
                if (growthFormBlocksProne(target, attacker)) {
                    limitNotes.push(`${target.name} Growth Form — Prone has no effect.`);
                    continue;
                }
            }
            if (effectId === 'cleanse') {
                const x = Math.max(0, Math.floor(Number(effectValue) || 0));
                const passiveTag = /\[Passive:\s*([^\]]+)\]/i.exec(specialName);
                const passiveLabel = passiveTag?.[1]?.trim() || '';
                const cleansePrefix = passiveLabel ? `Passive Cleanse (${passiveLabel})` : 'Cleanse';
                if (x > 0) {
                    const { distributeCleanseAcrossList, formatCleanseDistribution } = await import('../system/pool-reduction.js');
                    const cleansed = distributeCleanseAcrossList(list, x);
                    if (cleansed.applied) {
                        list = cleansed.statusEffects;
                        limitNotes.push(`${cleansePrefix}(${x}) → ${formatCleanseDistribution(cleansed)}`);
                    }
                    else {
                        limitNotes.push(`${cleansePrefix}(${x}) — no eligible Special to reduce`);
                    }
                }
                continue;
            }
            const isChallenge = effectId === 'challenge' || effectName.toLowerCase() === 'challenge';
            if (isChallenge && options?.requireChallengeSource && !sourceUuid) {
                limitNotes.push(`Challenge requires a source challenger — not applied to ${target.name}.`);
                continue;
            }
            let wardedValue = effectValue;
            if (effectValue != null) {
                const wardResult = applyWardToIncomingSpecial(target, effectId, effectName, effectValue);
                if (wardResult.ward > 0 && wardResult.before != null) {
                    if (wardResult.value === null) {
                        limitNotes.push(`Ward −${wardResult.ward}: ${effectName}(${wardResult.before}) fully blocked`);
                        continue;
                    }
                    if (wardResult.value < wardResult.before) {
                        limitNotes.push(`Ward −${wardResult.ward}: ${effectName}(${wardResult.before}) → ${effectName}(${wardResult.value})`);
                    }
                }
                if (wardResult.value === null)
                    continue;
                wardedValue = wardResult.value;
            }
            // NPC Resistance / Immunity (with Special Negation; after delivery bonuses).
            {
                const { applyNpcTraitToIncomingSpecial, announceNpcSpecialTraitOnce, } = await import('../rules/npc-special-traits.js');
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
                    limitNotes.push(wardedValue == null
                        ? `Resistance −${traitResult.resistanceApplied}: ${effectName}(${before}) fully blocked`
                        : `Resistance −${traitResult.resistanceApplied}: ${effectName}(${before}) → ${effectName}(${wardedValue})`);
                    await announceNpcSpecialTraitOnce({
                        actor: target,
                        specialName: effectName,
                        message: traitResult.traitNote,
                    });
                    if (wardedValue == null)
                        continue;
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
            const existingEffect = list.find((e) => (effectId && e.id === effectId) || e.name === effectName);
            if (existingEffect) {
                if (wardedValue !== null) {
                    existingEffect.value = (existingEffect.value || 0) + wardedValue;
                }
                if (effectId && !existingEffect.id)
                    existingEffect.id = effectId;
            }
            else {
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
        let ruinImmediate = null;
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
                await maybeOfferReactiveCleanseChat(target, specialsUsed, globalThis.game?.combat ?? null);
            }
            catch (cleanseErr) {
                console.debug?.('Mastery System | Reactive Cleanse prompt skipped', cleanseErr);
            }
        }
    }
    catch (error) {
        console.error('Mastery System | [APPLY SPECIAL EFFECTS] Error applying status effects', error);
    }
    return limitNotes;
}
/** Alias kept for damage-dialog call sites. */
export const applyStatusEffectsToTarget = applySpecialStringsToTarget;
//# sourceMappingURL=apply-special-effects.js.map