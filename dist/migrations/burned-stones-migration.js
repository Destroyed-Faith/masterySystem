/**
 * Burned is no longer a Stone state (Regelwerk 7: Ready / Exhausted / Sealed).
 * Leftover `stonePools.<pool>.burned` counts become Sealed — both returned on
 * Safe Haven Rest — and the field is removed. Idempotent; GM only.
 */
const POOL_KEYS = ['might', 'agility', 'vitality', 'intellect', 'resolve', 'influence', 'wits', 'colorless'];
/** Dotted-path updates folding Burned into Sealed; empty when nothing is stored. */
export function burnedToSealedUpdates(system) {
    const pools = system?.stonePools;
    const updates = {};
    if (!pools || typeof pools !== 'object')
        return updates;
    for (const key of POOL_KEYS) {
        const pool = pools[key];
        if (!pool || typeof pool !== 'object' || !Object.prototype.hasOwnProperty.call(pool, 'burned'))
            continue;
        const burned = Math.max(0, Math.floor(Number(pool.burned) || 0));
        if (burned > 0) {
            const sealed = Math.max(0, Math.floor(Number(pool.sealed) || 0));
            updates[`system.stonePools.${key}.sealed`] = sealed + burned;
        }
        updates[`system.stonePools.${key}.-=burned`] = null;
    }
    return updates;
}
export async function runBurnedStonesMigration() {
    const g = globalThis.game;
    if (!g?.user?.isGM)
        return 0;
    const targets = [...(g.actors?.contents ?? [])];
    for (const scene of g.scenes?.contents ?? []) {
        for (const token of scene.tokens?.contents ?? []) {
            if (!token.actorLink && token.actor)
                targets.push(token.actor);
        }
    }
    let migrated = 0;
    for (const actor of targets) {
        const updates = burnedToSealedUpdates(actor?._source?.system ?? actor?.system);
        if (!Object.keys(updates).length)
            continue;
        try {
            await actor.update(updates, { render: false });
            migrated += 1;
        }
        catch (err) {
            console.warn('Mastery System | Burned → Sealed migration failed for', actor?.name, err);
        }
    }
    if (migrated)
        console.log(`Mastery System | Burned → Sealed: ${migrated} actor(s) migrated`);
    return migrated;
}
//# sourceMappingURL=burned-stones-migration.js.map