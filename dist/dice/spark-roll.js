/**
 * Spark Roll (Core v0.9.9.8) — MR × d8, no explosions, no rerolls.
 * Faces 4 and 8 are successes; all others fail.
 */
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';
export const SPARK_SUCCESS_FACES = new Set([4, 8]);
export function isSparkSuccessFace(face) {
    return SPARK_SUCCESS_FACES.has(Math.floor(Number(face) || 0));
}
/** Pure: evaluate a Spark Roll from known faces. */
export function evaluateSparkFaces(faces) {
    const normalized = faces.map((f) => Math.max(1, Math.min(8, Math.floor(Number(f) || 0))));
    let successes = 0;
    for (const f of normalized) {
        if (isSparkSuccessFace(f))
            successes += 1;
    }
    return {
        faces: normalized,
        successes,
        fails: Math.max(0, normalized.length - successes),
    };
}
function rollFlatD8() {
    try {
        const g = globalThis;
        if (typeof g.CONFIG?.Dice?.randomUniform === 'function') {
            return 1 + Math.floor(g.CONFIG.Dice.randomUniform() * 8);
        }
    }
    catch {
        /* fall through */
    }
    return 1 + Math.floor(Math.random() * 8);
}
export function rollSparkFaces(masteryRank) {
    const n = Math.max(1, Math.floor(Number(masteryRank) || 1));
    const faces = [];
    for (let i = 0; i < n; i += 1)
        faces.push(rollFlatD8());
    return faces;
}
function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
export function formatSparkRollChatHtml(opts) {
    const label = opts.label || 'Spark Roll';
    const diceHtml = opts.result.faces
        .map((f) => {
        const ok = isSparkSuccessFace(f);
        return `<span class="spark-die${ok ? ' spark-die--success' : ''}" title="${ok ? 'Success' : 'Fail'}">${f}</span>`;
    })
        .join(' ');
    return `
    <div class="mastery-spark-roll">
      <h4>${escapeHtml(label)}</h4>
      <p><strong>${escapeHtml(opts.actorName)}</strong> · ${opts.result.masteryRank}d8 (no explode, no rerolls)</p>
      <div class="spark-dice">${diceHtml}</div>
      <p>Successes (4/8): <strong>${opts.result.successes}</strong> · Fails: <strong>${opts.result.fails}</strong></p>
    </div>`;
}
/**
 * Roll a Spark Roll for an actor, post a chat card, and return the result.
 */
export async function performSparkRoll(actor, opts) {
    const masteryRank = Math.max(1, Math.floor(Number(getRulesMasteryRank(actor)) || 1));
    const faces = rollSparkFaces(masteryRank);
    const evaluated = evaluateSparkFaces(faces);
    const result = { ...evaluated, masteryRank };
    const ChatMessage = globalThis.ChatMessage;
    const content = formatSparkRollChatHtml({
        actorName: String(actor?.name || 'Character'),
        label: opts?.label,
        result,
    });
    try {
        const data = {
            speaker: ChatMessage?.getSpeaker?.({ actor }) ?? {},
            content,
            flags: {
                'mastery-system': {
                    sparkRoll: {
                        faces: result.faces,
                        successes: result.successes,
                        fails: result.fails,
                        masteryRank,
                    },
                },
            },
        };
        if (opts?.whisperToOwners) {
            const ids = new Set();
            for (const u of globalThis.game?.users ?? []) {
                if (u?.isGM || actor?.testUserPermission?.(u, 'OWNER'))
                    ids.add(String(u.id));
            }
            if (ids.size)
                data.whisper = Array.from(ids);
        }
        await ChatMessage?.create?.(data);
    }
    catch (err) {
        console.warn('Mastery System | Spark Roll chat failed', err);
    }
    return result;
}
//# sourceMappingURL=spark-roll.js.map