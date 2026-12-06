/**
 * Spark Roll (Core v0.9.9.8) — MR × d8, no explosions, no rerolls.
 * Faces 4 and 8 are successes; all others fail.
 */

import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';

export const SPARK_SUCCESS_FACES = new Set([4, 8]);

export interface SparkRollResult {
  faces: number[];
  successes: number;
  fails: number;
  masteryRank: number;
}

export function isSparkSuccessFace(face: number): boolean {
  return SPARK_SUCCESS_FACES.has(Math.floor(Number(face) || 0));
}

/** Pure: evaluate a Spark Roll from known faces. */
export function evaluateSparkFaces(faces: number[]): Omit<SparkRollResult, 'masteryRank'> {
  const normalized = faces.map((f) => Math.max(1, Math.min(8, Math.floor(Number(f) || 0))));
  let successes = 0;
  for (const f of normalized) {
    if (isSparkSuccessFace(f)) successes += 1;
  }
  return {
    faces: normalized,
    successes,
    fails: Math.max(0, normalized.length - successes),
  };
}

function rollFlatD8(): number {
  try {
    const g = (globalThis as any);
    if (typeof g.CONFIG?.Dice?.randomUniform === 'function') {
      return 1 + Math.floor(g.CONFIG.Dice.randomUniform() * 8);
    }
  } catch {
    /* fall through */
  }
  return 1 + Math.floor(Math.random() * 8);
}

export function rollSparkFaces(masteryRank: number): number[] {
  const n = Math.max(1, Math.floor(Number(masteryRank) || 1));
  const faces: number[] = [];
  for (let i = 0; i < n; i += 1) faces.push(rollFlatD8());
  return faces;
}

function escapeHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatSparkRollChatHtml(opts: {
  actorName: string;
  label?: string;
  result: SparkRollResult;
}): string {
  const label = opts.label || 'Spark Roll';
  const diceHtml = opts.result.faces
    .map((f) => {
      const ok = isSparkSuccessFace(f);
      return `<span class="spark-die${ok ? ' spark-die--success' : ''}" title="${
        ok ? 'Success' : 'Fail'
      }">${f}</span>`;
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
export async function performSparkRoll(
  actor: any,
  opts?: { label?: string; whisperToOwners?: boolean },
): Promise<SparkRollResult> {
  const masteryRank = Math.max(1, Math.floor(Number(getRulesMasteryRank(actor)) || 1));
  const faces = rollSparkFaces(masteryRank);
  const evaluated = evaluateSparkFaces(faces);
  const result: SparkRollResult = { ...evaluated, masteryRank };

  const ChatMessage = (globalThis as any).ChatMessage;
  const content = formatSparkRollChatHtml({
    actorName: String(actor?.name || 'Character'),
    label: opts?.label,
    result,
  });
  try {
    const data: Record<string, unknown> = {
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
      const ids = new Set<string>();
      for (const u of (globalThis as any).game?.users ?? []) {
        if (u?.isGM || actor?.testUserPermission?.(u, 'OWNER')) ids.add(String(u.id));
      }
      if (ids.size) data.whisper = Array.from(ids);
    }
    await ChatMessage?.create?.(data);
  } catch (err) {
    console.warn('Mastery System | Spark Roll chat failed', err);
  }
  return result;
}
