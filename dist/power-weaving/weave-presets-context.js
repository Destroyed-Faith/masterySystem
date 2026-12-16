/**
 * Character sheet panel context for weave presets.
 */
import { describeStandardAttackPart, describeWeavePartFromPowerItem, STANDARD_ATTACK_PART_ID, validateWeavePartIds, } from './weave-eligibility.js';
import { readWeavePresets } from './weave-preset-storage.js';
import { isPowerWeavingEnabled } from './weave-settings.js';
import { readPowerWeavingRound } from './weave-round-state.js';
export function buildWeavePresetsPanel(actor) {
    const enabled = isPowerWeavingEnabled();
    const maxParts = 4;
    const live = readPowerWeavingRound(actor);
    const activeMaxParts = live.available ? live.maxParts : 0;
    const used = Math.max(0, live.wovenAttacks - live.charges);
    const activeTierLabel = live.available
        ? `Active Tier ${live.tier}: ${live.optionLabel || `${live.wovenAttacks} × ${live.maxParts}`} · Verwobene Angriffe: ${used} / ${live.wovenAttacks}`
        : 'Pay Power Weaving in Preparation to weave this Round';
    const powerItems = Array.from(actor?.items ?? []).filter((i) => i?.type === 'power');
    const eligibleActives = [];
    const std = describeStandardAttackPart(actor);
    eligibleActives.push({
        id: STANDARD_ATTACK_PART_ID,
        name: 'Standard Attack',
        summary: `${std.delivery} · ${std.rangeKey} · ${std.areaKey} · dmg (weapon / focus)`,
    });
    for (const item of powerItems) {
        const d = describeWeavePartFromPowerItem(item);
        if (!d)
            continue;
        eligibleActives.push({
            id: String(item.id),
            name: String(item.name || 'Power'),
            summary: `${d.delivery} · ${d.rangeKey} · ${d.areaKey}${d.hasDamage ? ' · dmg' : ''}${d.multiRollBlocked ? ' · blocked (Split/Autofire)' : ''}`,
        });
    }
    eligibleActives.sort((a, b) => {
        if (a.id === STANDARD_ATTACK_PART_ID)
            return -1;
        if (b.id === STANDARD_ATTACK_PART_ID)
            return 1;
        return a.name.localeCompare(b.name);
    });
    const nameForId = (id) => {
        if (id === STANDARD_ATTACK_PART_ID)
            return 'Standard Attack';
        const item = powerItems.find((i) => String(i.id) === id);
        return String(item?.name || id);
    };
    const rows = [];
    for (const preset of readWeavePresets(actor)) {
        const validation = validateWeavePartIds(actor, preset.powerItemIds, maxParts);
        const names = preset.powerItemIds.map(nameForId).join(' + ');
        rows.push({
            id: preset.id,
            name: preset.name,
            powerNames: names,
            powerItemIds: [...preset.powerItemIds],
            partCount: preset.powerItemIds.length,
            valid: validation.ok,
            reason: validation.ok ? '' : validation.reason,
        });
    }
    return {
        enabled,
        maxParts,
        activeMaxParts,
        activeTierLabel,
        rows,
        eligibleActives,
    };
}
//# sourceMappingURL=weave-presets-context.js.map