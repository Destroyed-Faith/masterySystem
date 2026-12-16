/**
 * Diminishing Special-Effect runtime: start-of-turn Tick + Decay.
 *
 * At the start of the affected creature's turn, each diminishing Special
 * resolves its Tick (if any) and then decays by 1 (removed at 0), per the
 * Special Effects Reference:
 *   - Ruin(X)         : take 4 × X damage (ignores Armor; eligible DR still applies)
 *   - Blight(X)       : take X Stress (ignores Stress Armor)
 *   - Regeneration(X) : heal X HP
 *
 * Movement-based ticks (Lacerate, Slow end-of-turn damage) are resolved from
 * movement tracking, not here. Value-based maluses (Corrode, Expose, Slow speed,
 * Soulburn, Weaken, Disoriented, Challenge) are applied in `prepareDerivedData`
 * / roll builders and only decay here. After Ticks, a stored Natural Special
 * Recovery plan (Stone Powers) reduces one or more negative Diminishing
 * Specials. Without a plan the HUD applies one Special by full Mastery Rank.
 * Cleanse Maintenance (Ward / Active Buff) then reduces one eligible Special
 * after Decay.
 *
 * Runs GM-side only so a single client mutates the actor.
 */
import { applyDamage, healDamage } from '../utils/calculations.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
import { getEffectById } from '../utils/special-effects.js';
import { readActorStatusEffects, statusEntryId } from '../system/active-specials.js';
import { writeActorStatusList } from '../system/assign-status.js';
import { distributeCleanseAcrossList, formatCleanseDistribution } from '../system/pool-reduction.js';
import { buildActorMechanicsBreakdown } from '../utils/power-mechanics.js';
import { applyNaturalRecoveryToValue, formatNaturalRecoveryNote, resolveNaturalRecoveryPlan, specialDisplayName, } from './special-application.js';
import { canCurrentUserUpdateDocument, hasActiveGm } from './combat-permissions.js';
import { applyDefensiveMitigation } from './damage-mitigation.js';
/** Printed Ruin Tick damage: 4 × current stack value. Does not alter the stored stack. */
export function ruinTickDamage(stackValue) {
    const x = Math.max(0, Math.floor(Number(stackValue) || 0));
    return x * 4;
}
/**
 * Ongoing Special Tick damage ignores Armor. Eligible percentage Damage Reduction
 * still reduces the remaining pool (same DR step as attack mitigation, armor = 0).
 */
export function mitigateArmorIgnoringTickDamage(rawDamage, damageReductionPct) {
    const raw = Math.max(0, Math.floor(Number(rawDamage) || 0));
    if (raw <= 0)
        return { damage: 0, drPercent: 0 };
    const result = applyDefensiveMitigation({
        rawDamage: raw,
        armorTotal: 0,
        damageReductionPct: Math.max(0, Math.min(100, Math.floor(Number(damageReductionPct) || 0))),
    });
    return { damage: result.mitigatedDamage, drPercent: result.drPercent };
}
/**
 * One client must run Tick+Decay. Prefer the GM; if no active GM is connected,
 * the document owner applies (otherwise Specials never decay).
 */
function mayProcessStatusTick(actor) {
    if (!actor)
        return false;
    const user = globalThis.game?.user;
    if (!user)
        return false;
    if (user.isGM)
        return true;
    if (!hasActiveGm() && canCurrentUserUpdateDocument(actor))
        return true;
    return false;
}
/**
 * Resolve start-of-turn Tick + Decay for one actor's diminishing Specials.
 * Returns a short human summary of what happened (for chat), or ''.
 */
export async function processTurnStartStatusTick(actor) {
    if (!mayProcessStatusTick(actor))
        return '';
    const system = actor.system;
    const list = readActorStatusEffects(actor);
    if (list.length === 0)
        return '';
    let ruinDamage = 0;
    let blightStress = 0;
    let blightHealReduction = 0;
    let regenHeal = 0;
    const notes = [];
    const working = [];
    const masteryRank = getRulesMasteryRank(system);
    for (const entry of list) {
        const id = statusEntryId(entry);
        const effect = id ? getEffectById(id) : undefined;
        // Stunned lasts "until the start of your next turn" — clear it here.
        if (id === 'stunned') {
            notes.push('Stunned ended');
            continue;
        }
        // Root(X): at start of turn, reduce by Mastery Rank (Rules v0.9.8 / agent.md).
        if (id === 'root') {
            const value = Math.max(0, Math.floor(Number(entry.value ?? 0)));
            const reduced = Math.max(0, value - masteryRank);
            if (reduced > 0) {
                working.push({ ...entry, id, value: reduced });
                notes.push(`Root(${value}) → Root(${reduced}) (−${masteryRank} MR)`);
            }
            else if (value > 0) {
                notes.push('Root ended');
            }
            continue;
        }
        // Non-diminishing (timed / until-used / instant) entries are left untouched.
        if (!effect || effect.category !== 'diminishing') {
            working.push(entry);
            continue;
        }
        const value = Math.max(0, Math.floor(Number(entry.value ?? 0)));
        // Tick (before Natural Recovery and Decay).
        if (value > 0) {
            switch (id) {
                case 'ruin': {
                    const tick = ruinTickDamage(value);
                    ruinDamage += tick;
                    notes.push(`Ruin(${value}) → ${tick} damage (4 × ${value})`);
                    break;
                }
                case 'blight':
                    blightStress += value;
                    blightHealReduction += value;
                    notes.push(`Blight(${value}) → ${value} Stress`);
                    break;
                case 'regeneration':
                    regenHeal += value;
                    notes.push(`Regeneration(${value}) → heal ${value}`);
                    break;
                default:
                    break;
            }
        }
        working.push({ ...entry, id, value });
    }
    const recoverPlan = resolveNaturalRecoveryPlan(actor, working.map((e) => ({
        id: statusEntryId(e) || '',
        value: Math.max(0, Math.floor(Number(e.value ?? 0))),
    })), globalThis.game?.combat ?? null, masteryRank);
    for (const step of recoverPlan) {
        let left = step.reduced;
        for (let i = 0; i < working.length && left > 0; i++) {
            if (statusEntryId(working[i]) !== step.id)
                continue;
            const entry = working[i];
            const before = Math.max(0, Math.floor(Number(entry.value ?? 0)));
            const { after, reduced } = applyNaturalRecoveryToValue(before, left);
            left -= reduced;
            if (after > 0)
                working[i] = { ...entry, value: after };
            else {
                working.splice(i, 1);
                i -= 1;
            }
        }
        notes.push(formatNaturalRecoveryNote(step.id, step.before, step.after, step.reduced));
    }
    // NPC Recovery: Special(X) — after Ticks and Natural Special Recovery, before Decay.
    try {
        const { npcRecoveryReductions, announceNpcSpecialTraitOnce } = await import('../rules/npc-special-traits.js');
        const recoveries = npcRecoveryReductions(actor);
        if (recoveries.size) {
            for (const [, rec] of recoveries) {
                let left = rec.amount;
                for (let i = 0; i < working.length && left > 0; i++) {
                    const entry = working[i];
                    const id = statusEntryId(entry);
                    const effect = id ? getEffectById(id) : undefined;
                    const label = specialDisplayName(String(id || '')) ||
                        String(entry.name || effect?.name || '').replace(/\(X\)/, '').trim();
                    if (label.toLowerCase() !== rec.name.toLowerCase())
                        continue;
                    const before = Math.max(0, Math.floor(Number(entry.value ?? 0)));
                    if (before <= 0)
                        continue;
                    const reduced = Math.min(before, left);
                    const after = before - reduced;
                    left -= reduced;
                    if (after > 0)
                        working[i] = { ...entry, value: after };
                    else {
                        working.splice(i, 1);
                        i -= 1;
                    }
                    notes.push(`NPC Recovery: ${label}(${before}) → ${label}(${after}) (−${reduced})`);
                    await announceNpcSpecialTraitOnce({
                        actor,
                        specialName: label,
                        message: `${label} wird von ${rec.amount} abgeschwächt`,
                    });
                }
            }
        }
    }
    catch {
        /* optional */
    }
    const next = [];
    for (const entry of working) {
        const id = statusEntryId(entry);
        const effect = id ? getEffectById(id) : undefined;
        if (!effect || effect.category !== 'diminishing') {
            next.push(entry);
            continue;
        }
        const value = Math.max(0, Math.floor(Number(entry.value ?? 0)));
        if (value <= 0)
            continue;
        const label = specialDisplayName(String(id || '')) || effect.name.replace(/\(X\)/, '').trim();
        const decayed = value - 1;
        if (decayed > 0) {
            next.push({ ...entry, id, value: decayed });
            notes.push(`Decay: ${label}(${value}) → ${label}(${decayed})`);
        }
        else {
            notes.push(`Decay: ${label}(${value}) ended`);
        }
    }
    // Cleanse Maintenance — the Cleanse value may be distributed freely across
    // eligible Specials (rulebook Cleanse(X)). Auto-spends greedily: highest
    // stack first, spilling over until the budget is exhausted.
    try {
        const bd = buildActorMechanicsBreakdown(actor);
        const cleanseX = Math.max(0, Math.floor(Number(bd?.totals?.cleanseMaintenance ?? 0) || 0));
        if (cleanseX > 0) {
            const cleansed = distributeCleanseAcrossList(next, cleanseX);
            if (cleansed.applied) {
                next.length = 0;
                next.push(...cleansed.statusEffects);
                const sourceNames = Array.isArray(bd?.cleanseMaintenance)
                    ? bd.cleanseMaintenance
                        .map((row) => {
                        const name = String(row?.source || '').trim();
                        const v = Math.max(0, Math.floor(Number(row?.value) || 0));
                        return name && v > 0 ? `${name} ${v}` : name;
                    })
                        .filter(Boolean)
                    : [];
                const src = sourceNames.length > 0
                    ? `Passive/Buff Cleanse Maintenance [${sourceNames.join(', ')}]`
                    : 'Cleanse Maintenance';
                notes.push(`${src}: Cleanse(${cleanseX}) → ${formatCleanseDistribution(cleansed)}`);
            }
        }
    }
    catch (err) {
        console.debug?.('Mastery System | Cleanse Maintenance skipped', err);
    }
    const extra = {};
    // Blight(X): all healing received is reduced by X — applies to the
    // Regeneration heal resolved in this same Tick.
    if (regenHeal > 0 && blightHealReduction > 0) {
        const reducedHeal = Math.max(0, regenHeal - blightHealReduction);
        notes.push(`Blight reduces healing: ${regenHeal} → ${reducedHeal}`);
        regenHeal = reducedHeal;
    }
    // Apply HP damage (Ruin ignores Armor; eligible DR still applies)
    // then Regeneration heal to health bars.
    if ((ruinDamage > 0 || regenHeal > 0) && Array.isArray(system?.health?.bars) && system.health.bars.length > 0) {
        const bars = foundry.utils.duplicate(system.health.bars);
        let currentBar = Number(system.health.currentBar ?? 0);
        if (ruinDamage > 0) {
            const sheetDr = Math.max(0, Math.min(100, Math.floor(Number(system?.combat?.damageReductionPct) || 0)));
            const mitigated = mitigateArmorIgnoringTickDamage(ruinDamage, sheetDr);
            if (mitigated.drPercent > 0 && mitigated.damage !== ruinDamage) {
                notes.push(`Tick DR ${mitigated.drPercent}%: ${ruinDamage} → ${mitigated.damage}`);
            }
            currentBar = applyDamage(bars, currentBar, mitigated.damage);
        }
        if (regenHeal > 0) {
            healDamage(bars, Math.min(Math.max(currentBar, 0), bars.length - 1), regenHeal);
        }
        extra['system.health.bars'] = bars;
        extra['system.health.currentBar'] = currentBar;
    }
    // Mechanical Stress retired — Blight notes remain; no stress bar updates.
    try {
        await writeActorStatusList(actor, next, extra);
    }
    catch (err) {
        console.warn('Mastery System | status-tick update failed', actor?.name, err);
        return '';
    }
    if (ruinDamage > 0 || regenHeal > 0) {
        try {
            const { maybeAdvanceNpcBossPhase } = await import('./npc-phase-advance.js');
            await maybeAdvanceNpcBossPhase(actor);
        }
        catch (phaseErr) {
            console.warn('Mastery System | NPC phase advance failed', phaseErr);
        }
        try {
            const { syncNpcDefeatedPresentationAfterHpChange } = await import('./defeated-token.js');
            await syncNpcDefeatedPresentationAfterHpChange(actor);
        }
        catch (downErr) {
            console.warn('Mastery System | defeated token presentation failed', downErr);
        }
    }
    return notes.join(' | ');
}
/**
 * End-of-turn Special resolution for the creature whose turn just ended.
 * Currently: Brace(X) — "at the end of each of your turns, reduce Brace by 1;
 * if Brace reaches 0, it ends."
 */
export async function processTurnEndSpecials(actor) {
    if (!actor)
        return '';
    const list = readActorStatusEffects(actor);
    if (list.length === 0)
        return '';
    const notes = [];
    let changed = false;
    const next = [];
    for (const entry of list) {
        const id = statusEntryId(entry);
        if (id !== 'brace') {
            next.push(entry);
            continue;
        }
        const value = Math.max(0, Math.floor(Number(entry.value ?? 0)));
        const decayed = value - 1;
        changed = true;
        if (decayed > 0) {
            next.push({ ...entry, id, value: decayed });
            notes.push(`Brace(${value}) → Brace(${decayed})`);
        }
        else {
            notes.push('Brace ended');
        }
    }
    if (!changed)
        return '';
    try {
        await writeActorStatusList(actor, next);
    }
    catch (err) {
        console.warn('Mastery System | turn-end special update failed', actor?.name, err);
        return '';
    }
    // Same delimiter as turn-start so announceStatusTick can list items.
    return notes.join(' | ');
}
/**
 * Post a structured chat summary of Tick / Recovery / Decay / Cleanse.
 */
export async function announceStatusTick(actor, summary) {
    if (!summary)
        return;
    try {
        const parts = summary
            .split(/\s*\|\s*/)
            .map((s) => s.trim())
            .filter(Boolean);
        const list = parts.length > 1
            ? `<ul class="mastery-status-tick-list">${parts.map((p) => `<li>${p}</li>`).join('')}</ul>`
            : `<span>${parts[0] ?? summary}</span>`;
        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor }),
            content: `<div class="mastery-status-tick"><strong>${actor?.name ?? 'Creature'}</strong> — Specials (Tick / Recovery / Decay):${list}</div>`,
        });
    }
    catch (err) {
        console.debug?.('Mastery System | status-tick chat skipped', err);
    }
}
//# sourceMappingURL=status-tick.js.map