/**
 * Pure rules for the two-step v0.9.9 migration dialog:
 * starting package gate, Final +/- spending, and per-slot Stone placement.
 */
import { ATTRIBUTE_ABBREV, ATTRIBUTE_KEYS, buildStoneProgressionSlots, canConvertToPermanentColorless, canPlacePermanentStone, compressedAttributeStepCost, compressedAttributeXpBetween, emptyAssignments, permanentColorlessCount, permanentStonesFromLifetimeXp, readAssignments, } from './v099-rules.js';
import { buildReadyStonePoolUpdates, stonePoolReadyMax, } from '../stones/stone-pool-sync.js';
/** Live check for the Starting column. Exactly two 4s, two 3s, three 2s. */
export function describeStartingPackage(values) {
    const counts = { 2: 0, 3: 0, 4: 0, other: 0 };
    for (const key of ATTRIBUTE_KEYS) {
        const v = Math.floor(Number(values[key]) || 0);
        if (v === 2 || v === 3 || v === 4)
            counts[v] += 1;
        else
            counts.other += 1;
    }
    const valid = counts[4] === 2 && counts[3] === 2 && counts[2] === 3 && counts.other === 0;
    return {
        fours: counts[4],
        threes: counts[3],
        twos: counts[2],
        valid,
        summary: valid
            ? 'Starting package is ready: two 4s, two 3s, three 2s.'
            : `Need two 4s, two 3s and three 2s. Current: ${counts[4]}×4, ${counts[3]}×3, ${counts[2]}×2.`,
    };
}
/** What + and − may do on Final after Starting has been applied. */
export function planFinalAttributes(starting, finalValues, budget) {
    const purse = Math.max(0, Math.floor(Number(budget) || 0));
    const spent = compressedAttributeXpBetween(starting, finalValues);
    const overBudget = !Number.isFinite(spent) || spent > purse;
    const remaining = Number.isFinite(spent) ? purse - spent : purse;
    const rows = ATTRIBUTE_KEYS.map((key) => {
        const floor = Math.max(0, Math.floor(Number(starting[key]) || 0));
        const value = Math.max(floor, Math.floor(Number(finalValues[key]) || 0));
        const increaseCost = value >= 40 ? 0 : compressedAttributeStepCost(value + 1);
        return {
            key,
            value,
            canDecrease: value > floor,
            canIncrease: !overBudget && value < 40 && increaseCost > 0 && remaining >= increaseCost,
            increaseCost,
        };
    });
    return { spent: Number.isFinite(spent) ? spent : 0, remaining, overBudget, rows };
}
/** Unlocked migration slots: two Start boxes, then one box per 20 Lifetime XP. */
export function migrationStoneSlotCount(lifetimeXp) {
    return permanentStonesFromLifetimeXp(lifetimeXp);
}
export function migrationStoneSlotLabel(index) {
    const i = Math.max(0, Math.floor(index));
    if (i < 2)
        return i === 0 ? 'Start' : 'Start';
    return String((i - 1) * 20);
}
export function emptyStoneSlotOrder(lifetimeXp) {
    return Array.from({ length: migrationStoneSlotCount(lifetimeXp) }, () => null);
}
export function isColorlessSlot(choice) {
    const value = choice == null ? '' : String(choice);
    return value === 'colorless' || value.startsWith('colorless#');
}
/**
 * Keep linked Colorless pairs (`colorless#a-b` on two boxes). Legacy single
 * `colorless` markers stay as-is (2:1 accounting still charges two earned Stones).
 */
export function normalizeColorlessSlotOrder(order) {
    return order.map((raw) => (raw == null || raw === '' ? null : String(raw)));
}
/** Count Permanent Colorless Stones in a slot order (one linked pair = one Stone). */
export function countColorlessInOrder(order) {
    const seenPairs = new Set();
    let colorless = 0;
    for (const raw of order) {
        const choice = raw == null ? '' : String(raw);
        if (!isColorlessSlot(choice))
            continue;
        if (choice.startsWith('colorless#')) {
            if (seenPairs.has(choice))
                continue;
            seenPairs.add(choice);
            colorless += 1;
            continue;
        }
        colorless += 1;
    }
    return colorless;
}
export function stoneSlotProgress(order) {
    const normalized = normalizeColorlessSlotOrder(order);
    const assignments = emptyAssignments();
    let filled = 0;
    const openIndexes = [];
    const seenPairs = new Set();
    let colorless = 0;
    normalized.forEach((raw, index) => {
        const choice = raw == null ? '' : String(raw);
        if (!choice) {
            openIndexes.push(index);
            return;
        }
        filled += 1;
        if (isColorlessSlot(choice)) {
            if (choice.startsWith('colorless#')) {
                if (!seenPairs.has(choice)) {
                    seenPairs.add(choice);
                    colorless += 1;
                }
            }
            else {
                colorless += 1;
            }
            return;
        }
        if (ATTRIBUTE_KEYS.includes(choice)) {
            assignments[choice] += 1;
        }
    });
    return { assignments, colorless, filled, openIndexes };
}
/** A finished slot list: every box filled. Colorless is 2:1 and cannot use a starting Stone. */
export function tallyStoneSlotOrder(order) {
    const normalized = normalizeColorlessSlotOrder(order);
    const assignments = emptyAssignments();
    const seenPairs = new Set();
    let colorless = 0;
    for (let index = 0; index < normalized.length; index += 1) {
        const choice = normalized[index] == null ? '' : String(normalized[index]);
        if (!choice) {
            return { ok: false, reason: 'Assign every unlocked Stone first.', assignments, colorless: 0 };
        }
        if (isColorlessSlot(choice)) {
            if (index < 2) {
                return {
                    ok: false,
                    reason: 'The 2 starting Stones stay Attribute Stones.',
                    assignments,
                    colorless: 0,
                };
            }
            if (choice.startsWith('colorless#')) {
                if (!seenPairs.has(choice)) {
                    seenPairs.add(choice);
                    colorless += 1;
                }
                continue;
            }
            colorless += 1;
            continue;
        }
        if (!ATTRIBUTE_KEYS.includes(choice)) {
            return { ok: false, reason: `Unknown Stone target: ${choice}.`, assignments, colorless: 0 };
        }
        assignments[choice] += 1;
    }
    return { ok: true, assignments, colorless };
}
export function stonePlacementOptions(order, storedRank = 1, lifetimeXp, slotIndex) {
    const progress = stoneSlotProgress(order);
    const total = order.length;
    const attributes = ATTRIBUTE_KEYS.filter((key) => canPlacePermanentStone({
        attribute: key,
        assignments: progress.assignments,
        totalPermanent: total,
        storedRank,
        permanentColorless: progress.colorless,
        lifetimeXp,
    }).ok);
    const starting = slotIndex != null && slotIndex < 2;
    const convert = canConvertToPermanentColorless({
        assignments: progress.assignments,
        totalPermanent: total,
        permanentColorless: progress.colorless,
        storedRank,
        lifetimeXp,
    });
    const partnerOpen = progress.openIndexes.some((i) => i !== slotIndex && i >= 2);
    const canColorless = convert.ok && !starting && (slotIndex == null || partnerOpen);
    return {
        attributes,
        colorless: canColorless,
        colorlessReason: starting
            ? 'The 2 starting Stones stay Attribute Stones.'
            : !partnerOpen && slotIndex != null
                ? 'A Permanent Colorless Stone needs two open boxes.'
                : convert.reason || '',
    };
}
/**
 * Fill empty track boxes from `stoneAssignments` / permanent Colorless when the
 * map is ahead of the track. Prevents the first + click from wiping the map
 * (stoneOrderActorUpdate treats the track as authoritative).
 */
export function hydrateStoneSlotOrder(order, assignments, permanentColorless = 0) {
    const next = order.map((entry) => (entry == null || entry === '' ? null : String(entry)));
    const progress = stoneSlotProgress(next);
    const surplus = [];
    for (const key of ATTRIBUTE_KEYS) {
        const want = Math.max(0, Math.floor(Number(assignments[key]) || 0));
        const have = progress.assignments[key] ?? 0;
        for (let i = 0; i < want - have; i += 1)
            surplus.push(key);
    }
    const colorlessWant = Math.max(0, Math.floor(Number(permanentColorless) || 0));
    const colorlessMissing = Math.max(0, colorlessWant - progress.colorless);
    for (let i = 0; i < colorlessMissing; i += 1) {
        const id = `colorless#h${i}`;
        surplus.push(id, id);
    }
    if (!surplus.length)
        return next;
    let si = 0;
    for (let i = 0; i < next.length && si < surplus.length; i += 1) {
        if (next[i] == null)
            next[i] = surplus[si++];
    }
    return next;
}
/** Slot list for an actor. A stored order wins; otherwise the current sheet order. */
export function stoneOrderForActor(system, lifetimeXp) {
    const total = permanentStonesFromLifetimeXp(lifetimeXp);
    const stored = system?.progression?.stoneSlotOrder;
    const assignments = readAssignments(system);
    const colorless = permanentColorlessCount(system);
    if (Array.isArray(stored)) {
        const next = stored.slice(0, total).map((entry) => {
            if (entry == null || entry === '')
                return null;
            return String(entry);
        });
        while (next.length < total)
            next.push(null);
        return hydrateStoneSlotOrder(normalizeColorlessSlotOrder(next), assignments, colorless);
    }
    const span = Math.max(20, Math.ceil(Math.max(0, lifetimeXp) / 20) * 20);
    return buildStoneProgressionSlots(lifetimeXp, assignments, span, colorless)
        .filter((slot) => slot.unlocked)
        .map((slot) => slot.attribute);
}
/** Actor update that keeps assignments, pools and the clicked slot order together. */
export function stoneOrderActorUpdate(system, order) {
    const progress = stoneSlotProgress(order);
    const prev = readAssignments(system);
    const updates = {
        'system.progression.stoneSlotOrder': order.map((entry) => entry ?? null),
    };
    for (const key of ATTRIBUTE_KEYS) {
        const next = progress.assignments[key];
        if (next === prev[key])
            continue;
        const pool = system?.stonePools?.[key] ?? {};
        const current = Math.max(0, Math.floor(Number(pool.current) || 0));
        updates[`system.progression.stoneAssignments.${key}`] = next;
        updates[`system.stonePools.${key}.max`] = next;
        if (next === 0) {
            updates[`system.stonePools.${key}.current`] = 0;
            updates[`system.stonePools.${key}.sustained`] = 0;
            updates[`system.stonePools.${key}.sealed`] = 0;
            updates[`system.stonePools.${key}.burned`] = 0;
        }
        else {
            updates[`system.stonePools.${key}.current`] = Math.max(0, Math.min(next, current + (next - prev[key])));
        }
    }
    const prevColorless = permanentColorlessCount(system);
    if (progress.colorless !== prevColorless) {
        const pool = system?.stonePools?.colorless ?? {};
        const current = Math.max(0, Math.floor(Number(pool.current) || 0));
        updates['system.progression.permanentColorless'] = progress.colorless;
        updates['system.stonePools.colorless.max'] = progress.colorless;
        if (progress.colorless === 0) {
            updates['system.stonePools.colorless.current'] = 0;
            updates['system.stonePools.colorless.sustained'] = 0;
            updates['system.stonePools.colorless.sealed'] = 0;
            updates['system.stonePools.colorless.burned'] = 0;
        }
        else {
            updates['system.stonePools.colorless.current'] = Math.max(0, Math.min(progress.colorless, current + (progress.colorless - prevColorless)));
        }
    }
    return updates;
}
/** Drop one box. A Colorless pair drops both boxes (one Permanent Colorless Stone). */
export function releaseStoneSlot(order, index) {
    const next = order.map((entry) => (entry == null || entry === '' ? null : String(entry)));
    if (index < 0 || index >= next.length)
        return next;
    const chosen = next[index];
    if (chosen && isColorlessSlot(chosen)) {
        for (let i = 0; i < next.length; i += 1) {
            if (next[i] === chosen)
                next[i] = null;
        }
        return next;
    }
    next[index] = null;
    return next;
}
/** Place one Permanent Colorless Stone across two open boxes (2:1). */
export function placeColorlessPair(order, index, otherIndex) {
    const next = order.map((entry) => (entry == null || entry === '' ? null : String(entry)));
    if (index < 2 || otherIndex < 2 || index === otherIndex)
        return null;
    if (index >= next.length || otherIndex >= next.length)
        return null;
    if (next[index] != null || next[otherIndex] != null)
        return null;
    const id = `colorless#${Math.min(index, otherIndex)}-${Math.max(index, otherIndex)}`;
    next[index] = id;
    next[otherIndex] = id;
    return next;
}
/** Every earned box becomes empty again. Lifetime XP is untouched. */
export function releaseAllStoneSlots(order) {
    return order.map(() => null);
}
/**
 * GM unblock: Attribute pools and Permanent Colorless return to Ready.
 * Assignment is unchanged. Exhausted, Sustained, Sealed and Burned are cleared.
 * Caps use the same resolution as Safe Haven (v0.9.9 assignments / stored max),
 * not a possibly stale `pool.max` of 0.
 */
export function unblockStonePoolsUpdate(system) {
    // No Word of Recall hold — GM unblock is an emergency full Ready restore.
    const updates = buildReadyStonePoolUpdates(system, null);
    // Ensure every attribute key is touched even when colorless is absent.
    for (const key of ATTRIBUTE_KEYS) {
        if (updates[`system.stonePools.${key}.max`] != null)
            continue;
        const max = stonePoolReadyMax(system, key, system?.stonePools?.[key] ?? {});
        updates[`system.stonePools.${key}.max`] = max;
        updates[`system.stonePools.${key}.current`] = max;
        updates[`system.stonePools.${key}.sustained`] = 0;
        updates[`system.stonePools.${key}.sealed`] = 0;
        updates[`system.stonePools.${key}.burned`] = 0;
    }
    return updates;
}
export function slotAbbrev(choice) {
    if (!choice)
        return '';
    if (isColorlessSlot(choice))
        return 'CLS';
    return ATTRIBUTE_ABBREV[choice] ?? choice.slice(0, 3).toUpperCase();
}
//# sourceMappingURL=v099-respec-flow.js.map