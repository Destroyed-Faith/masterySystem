/**
 * GM migration: Elorians / Elorian Stride → Lyrians / Lyrian Stride (SoT naming).
 * Also remaps lingering elves / Elven Stride keys to the Lyrian tree.
 */
import { findEchoArtifactRootInWorld, findEchoArtifactWorldItem, } from '../utils/seed-artifact-library.js';
import { readActorArtifactProgress, serializeActorArtifactProgress, } from '../utils/artifact-actor-rules.js';
const SETTING_NAMESPACE = 'mastery-system';
const LEGACY_STRIDE_KEYS = new Set([
    'elorianStride',
    'elvenStride',
    'elvenStrideFire',
    'elvenStrideEarth',
    'elvenStrideWater',
    'elvenStrideAir',
]);
const TARGET_KEY = 'lyrianStride';
function remapStrideNodeId(nodeId) {
    const raw = String(nodeId || '');
    const m = raw.match(/^(?:elorianStride|elvenStride(?:Fire|Earth|Water|Air)?)-l(\d+)$/);
    if (m)
        return `${TARGET_KEY}-l${m[1]}`;
    if (raw.startsWith('elorianStride-'))
        return raw.replace(/^elorianStride-/, `${TARGET_KEY}-`);
    if (raw.startsWith('elvenStride')) {
        return raw.replace(/^elvenStride(?:Fire|Earth|Water|Air)?-?/, `${TARGET_KEY}-`);
    }
    return raw;
}
function isLegacyStrideItem(item) {
    const key = item?.getFlag?.(SETTING_NAMESPACE, 'echoArtifactKey');
    return item?.type === 'artifact' && LEGACY_STRIDE_KEYS.has(String(key || ''));
}
async function migrateStrideItem(actor, item) {
    const newRoot = findEchoArtifactRootInWorld(TARGET_KEY);
    if (!newRoot)
        return false;
    const oldNodeId = String(item.getFlag(SETTING_NAMESPACE, 'evolutionNodeId') || `${TARGET_KEY}-l1`);
    const newNodeId = remapStrideNodeId(oldNodeId);
    const targetWorld = findEchoArtifactWorldItem(TARGET_KEY, (it) => it.getFlag(SETTING_NAMESPACE, 'nodeId') === newNodeId)
        || newRoot;
    const equip = item.getFlag(SETTING_NAMESPACE, 'equipment');
    const sys = foundry.utils.duplicate(targetWorld.system || {});
    await item.update({
        name: targetWorld.name,
        img: targetWorld.img,
        system: sys,
        'flags.mastery-system.echoArtifactKey': TARGET_KEY,
        'flags.mastery-system.echoBound': true,
        'flags.mastery-system.evolutionRootItemId': newRoot.id,
        'flags.mastery-system.evolutionNodeId': newNodeId,
    });
    if (equip) {
        await item.setFlag(SETTING_NAMESPACE, 'equipment', equip);
    }
    const actorId = actor.id;
    const levels = { ...(newRoot.getFlag(SETTING_NAMESPACE, 'actorLevels') || {}) };
    const prev = readActorArtifactProgress(levels[actorId], newNodeId);
    levels[actorId] = serializeActorArtifactProgress({
        nodeId: newNodeId,
        linked: prev.linked !== false,
    });
    await newRoot.setFlag(SETTING_NAMESPACE, 'actorLevels', levels);
    return true;
}
function resolveLegacyEchoKey(key) {
    const k = String(key || '').toLowerCase();
    if (k === 'elves' || k === 'elorians' || k === 'elorian')
        return 'lyrians';
    return null;
}
/** Migrate Elorian/Elven Stride items and rename Echo key to Lyrians. */
export async function runLyrianEchoMigration(actors) {
    if (!game.user?.isGM)
        return;
    for (const actor of actors) {
        if (!actor)
            continue;
        const echoKey = resolveLegacyEchoKey(actor.system?.echo?.key);
        if (echoKey) {
            await actor.update({ 'system.echo.key': echoKey });
        }
        for (const item of actor.items ?? []) {
            if (!isLegacyStrideItem(item))
                continue;
            try {
                await migrateStrideItem(actor, item);
            }
            catch (err) {
                console.warn('Mastery System | Lyrian Stride item migration failed', actor?.name, item?.name, err);
            }
        }
    }
}
//# sourceMappingURL=lyrian-echo-migration.js.map