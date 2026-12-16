/**
 * NPC-only traits against named Specials (Core v0.9.9.8 §18.4):
 * Resistance: Special(X), Immunity: Special, Recovery: Special(X).
 */
const TRAIT_TYPES = new Set(['resistance', 'immunity', 'recovery']);
export function normalizeSpecialName(name) {
    return String(name || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
}
export function readNpcSpecialTraits(system) {
    const raw = system?.npcSpecialTraits;
    const list = Array.isArray(raw)
        ? raw
        : raw && typeof raw === 'object'
            ? Object.values(raw)
            : [];
    const out = [];
    for (const t of list) {
        const type = String(t?.type || '').toLowerCase();
        const special = String(t?.special || '').trim();
        if (!TRAIT_TYPES.has(type) || !special)
            continue;
        const valueRaw = Number(t?.value);
        const value = type === 'immunity'
            ? undefined
            : Number.isFinite(valueRaw)
                ? Math.max(0, Math.floor(valueRaw))
                : 0;
        out.push({
            type,
            special,
            ...(type !== 'immunity' ? { value } : {}),
        });
    }
    return out;
}
export function formatNpcSpecialTraitsLine(traits) {
    if (!traits.length)
        return '';
    return traits
        .map((t) => {
        if (t.type === 'immunity')
            return `Immunity: ${t.special}`;
        const x = Math.max(0, Math.floor(Number(t.value) || 0));
        const label = t.type === 'resistance' ? 'Resistance' : 'Recovery';
        return `${label}: ${t.special}(${x})`;
    })
        .join(' · ');
}
/** Parse sheet textarea lines into trait records. */
export function parseNpcSpecialTraitsText(text) {
    const out = [];
    for (const line of String(text || '').split(/\r?\n|;|·/)) {
        const raw = line.trim();
        if (!raw)
            continue;
        const imm = raw.match(/^Immunity\s*:\s*(.+)$/i);
        if (imm) {
            const special = imm[1].trim();
            if (special)
                out.push({ type: 'immunity', special });
            continue;
        }
        const res = raw.match(/^(Resistance|Recovery)\s*:\s*([^(]+)\((\d+)\)\s*$/i);
        if (res) {
            const type = res[1].toLowerCase() === 'recovery' ? 'recovery' : 'resistance';
            const special = res[2].trim();
            const value = Math.max(0, Math.floor(Number(res[3]) || 0));
            if (special)
                out.push({ type, special, value });
        }
    }
    return out;
}
export function findNpcTraitForSpecial(traits, specialName, type) {
    const want = normalizeSpecialName(specialName);
    return (traits.find((t) => t.type === type && normalizeSpecialName(t.special) === want) ?? null);
}
/** Actor is an NPC (traits never apply to PCs). */
export function actorMayHaveNpcSpecialTraits(actor) {
    return String(actor?.type || '') === 'npc';
}
/**
 * Apply Resistance / Immunity to an incoming numeric Special value.
 * Returns null value when blocked or reduced to ≤ 0.
 */
export function applyNpcTraitToIncomingSpecial(opts) {
    const { actor, specialName } = opts;
    let value = opts.value;
    if (!actorMayHaveNpcSpecialTraits(actor) || value == null) {
        return { value, blockedByImmunity: false, resistanceApplied: 0, traitNote: null };
    }
    const traits = readNpcSpecialTraits(actor.system);
    const immunity = findNpcTraitForSpecial(traits, specialName, 'immunity');
    if (immunity) {
        return {
            value: null,
            blockedByImmunity: true,
            resistanceApplied: 0,
            traitNote: `${specialName} blocked by Immunity`,
        };
    }
    const resistance = findNpcTraitForSpecial(traits, specialName, 'resistance');
    if (!resistance) {
        return { value, blockedByImmunity: false, resistanceApplied: 0, traitNote: null };
    }
    const x = Math.max(0, Math.floor(Number(resistance.value) || 0));
    if (x <= 0) {
        return { value, blockedByImmunity: false, resistanceApplied: 0, traitNote: null };
    }
    const next = value - x;
    return {
        value: next > 0 ? next : null,
        blockedByImmunity: false,
        resistanceApplied: x,
        traitNote: `${specialName} wird von ${x} abgeschwächt`,
    };
}
/** Recovery: Special(X) reduction amounts keyed by normalized special name. */
export function npcRecoveryReductions(actor) {
    const map = new Map();
    if (!actorMayHaveNpcSpecialTraits(actor))
        return map;
    for (const t of readNpcSpecialTraits(actor.system)) {
        if (t.type !== 'recovery')
            continue;
        const amount = Math.max(0, Math.floor(Number(t.value) || 0));
        if (amount <= 0)
            continue;
        const key = normalizeSpecialName(t.special);
        const prev = map.get(key);
        map.set(key, {
            name: t.special,
            amount: (prev?.amount ?? 0) + amount,
        });
    }
    return map;
}
const ANNOUNCED_FLAG = 'npcSpecialTraitAnnounced';
/** Announce a trait the first time it bites in this combat. */
export async function announceNpcSpecialTraitOnce(opts) {
    const { actor, specialName, message } = opts;
    const combat = globalThis.game?.combat;
    const combatId = String(combat?.id || '');
    if (!combatId || !actor)
        return;
    const key = `${combatId}:${normalizeSpecialName(specialName)}`;
    let announced = {};
    try {
        announced = (await actor.getFlag?.('mastery-system', ANNOUNCED_FLAG)) || {};
    }
    catch {
        announced = {};
    }
    if (announced[key])
        return;
    announced = { ...announced, [key]: true };
    try {
        await actor.setFlag?.('mastery-system', ANNOUNCED_FLAG, announced);
    }
    catch {
        /* ignore */
    }
    try {
        await globalThis.ChatMessage?.create?.({
            speaker: globalThis.ChatMessage?.getSpeaker?.({ actor }) ?? {},
            content: `<p><strong>${String(actor.name || 'NPC')}</strong>: ${message}</p>`,
        });
    }
    catch {
        /* ignore */
    }
}
//# sourceMappingURL=npc-special-traits.js.map