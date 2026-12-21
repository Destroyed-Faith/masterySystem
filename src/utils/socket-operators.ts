/**
 * Foundry v14 update operators are class instances (`new ForcedDeletion()`).
 * A socket message is serialised as plain data, so an operator arrives on the GM
 * client as `{}` — and `actor.update({ path: {} })` merges as a no-op. A deletion
 * relayed from a player therefore silently did nothing (a spent Temp HP pool stayed).
 *
 * Encode operators as a marker before `game.socket.emit` and rebuild them on the
 * receiving client before the update is applied.
 */
import { forcedDeletionValue, getForcedDeletion } from './foundry-v14.js';

export const SOCKET_FORCED_DELETION_MARKER = '__msForcedDeletion';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isForcedDeletion(value: unknown): boolean {
  const Ctor = getForcedDeletion() as (new () => unknown) | null;
  return typeof Ctor === 'function' && value instanceof Ctor;
}

/** Copy of `value` with every ForcedDeletion replaced by a plain marker object. */
export function encodeSocketOperators<T>(value: T): T {
  if (isForcedDeletion(value)) return { [SOCKET_FORCED_DELETION_MARKER]: true } as unknown as T;
  if (Array.isArray(value)) return value.map((v) => encodeSocketOperators(v)) as unknown as T;
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = encodeSocketOperators(v);
    return out as T;
  }
  return value;
}

/** Copy of `value` with every marker turned back into a ForcedDeletion (legacy `-=` form if unavailable). */
export function decodeSocketOperators<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => decodeSocketOperators(v)) as unknown as T;
  if (!isPlainObject(value)) return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    if (isPlainObject(v) && v[SOCKET_FORCED_DELETION_MARKER] === true && Object.keys(v).length === 1) {
      const op = forcedDeletionValue();
      if (op != null) {
        out[k] = op;
      } else {
        const i = k.lastIndexOf('.');
        out[i >= 0 ? `${k.slice(0, i)}.-=${k.slice(i + 1)}` : `-=${k}`] = null;
      }
      continue;
    }
    out[k] = decodeSocketOperators(v);
  }
  return out as T;
}
