/**
 * Persist weave presets on actor.system.weavePresets.
 */
function newId() {
    try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            return crypto.randomUUID();
        }
    }
    catch {
        /* ignore */
    }
    return `weave-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}
export function normalizeWeavePreset(raw) {
    if (!raw || typeof raw !== 'object')
        return null;
    const o = raw;
    const id = String(o.id || '').trim() || newId();
    const name = String(o.name || '').trim();
    const powerItemIds = Array.isArray(o.powerItemIds)
        ? o.powerItemIds.map((x) => String(x || '').trim()).filter(Boolean)
        : [];
    if (!name || powerItemIds.length < 2)
        return null;
    return { id, name, powerItemIds };
}
export function readWeavePresets(actor) {
    const raw = actor?.system?.weavePresets;
    if (!Array.isArray(raw))
        return [];
    const out = [];
    const seen = new Set();
    for (const entry of raw) {
        const p = normalizeWeavePreset(entry);
        if (!p || seen.has(p.id))
            continue;
        seen.add(p.id);
        out.push(p);
    }
    return out;
}
export async function writeWeavePresets(actor, presets) {
    const cleaned = presets
        .map((p) => normalizeWeavePreset(p))
        .filter((p) => !!p);
    await actor.update({ 'system.weavePresets': cleaned });
}
export async function upsertWeavePreset(actor, preset) {
    const list = readWeavePresets(actor);
    const id = String(preset.id || '').trim() || newId();
    const next = {
        id,
        name: String(preset.name || '').trim() || 'Weave',
        powerItemIds: preset.powerItemIds.map((x) => String(x).trim()).filter(Boolean),
    };
    const idx = list.findIndex((p) => p.id === id);
    if (idx >= 0)
        list[idx] = next;
    else
        list.push(next);
    await writeWeavePresets(actor, list);
    return next;
}
export async function deleteWeavePreset(actor, presetId) {
    const id = String(presetId || '').trim();
    if (!id)
        return;
    const list = readWeavePresets(actor).filter((p) => p.id !== id);
    await writeWeavePresets(actor, list);
}
export function getWeavePreset(actor, presetId) {
    const id = String(presetId || '').trim();
    if (!id)
        return null;
    return readWeavePresets(actor).find((p) => p.id === id) ?? null;
}
//# sourceMappingURL=weave-preset-storage.js.map