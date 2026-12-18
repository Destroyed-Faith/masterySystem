/**
 * Trap Delivery rules (Core: Delivery → Traps). Pure helpers, no Foundry access.
 *
 *  - Throw: Attack Action, empty hex up to MR m away.
 *  - At most MR of one owner's Traps lie at once; never two Traps on one hex.
 *  - Any creature entering the hex (own or forced movement) triggers it:
 *    automatic hit, no Raises, values stored at the throw; then it is gone.
 *  - Several Traps along one path trigger in path order.
 *  - Visible to everyone in combat; Traps laid before combat are hidden until
 *    found (Detection Check). All Traps disappear at the end of combat.
 */

import type { PowerSnapshot } from './raise-resolution.js';

export const TRAP_FLAG = 'traps';

export interface TrapRecord {
  id: string;
  sceneId: string;
  /** Grid offset key `i,j` of the trapped hex. */
  key: string;
  /** Hex center (scene pixels). */
  x: number;
  y: number;
  powerItemId: string;
  powerName: string;
  templateId: string;
  powerLevel: number;
  /** AoE radius in meters (= grid steps); null for a single-target Trap. */
  aoeRadiusM: number | null;
  /** Printed Power payload when thrown. */
  snapshot: PowerSnapshot | null;
  damage: string;
  specials: string[];
  /** Weapon / Artifact carried into the Trap when thrown. */
  weaponItemId: string | null;
  weaponName: string;
  hidden: boolean;
  combatId: string | null;
  placedAt: number;
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : v == null ? '' : String(v);
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Validate one stored record (drops malformed entries). */
export function normalizeTrapRecord(raw: any): TrapRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = str(raw.id).trim();
  const sceneId = str(raw.sceneId).trim();
  const key = str(raw.key).trim();
  if (!id || !sceneId || !key) return null;
  const radius = raw.aoeRadiusM == null ? null : num(raw.aoeRadiusM, 0);
  return {
    id,
    sceneId,
    key,
    x: num(raw.x),
    y: num(raw.y),
    powerItemId: str(raw.powerItemId),
    powerName: str(raw.powerName) || 'Trap',
    templateId: str(raw.templateId),
    powerLevel: Math.max(1, Math.floor(num(raw.powerLevel, 1))),
    aoeRadiusM: radius != null && radius > 0 ? radius : null,
    snapshot: raw.snapshot && typeof raw.snapshot === 'object' ? (raw.snapshot as PowerSnapshot) : null,
    damage: str(raw.damage),
    specials: Array.isArray(raw.specials) ? raw.specials.map(str).filter(Boolean) : [],
    weaponItemId: raw.weaponItemId ? str(raw.weaponItemId) : null,
    weaponName: str(raw.weaponName),
    hidden: raw.hidden === true,
    combatId: raw.combatId ? str(raw.combatId) : null,
    placedAt: num(raw.placedAt),
  };
}

export function readTrapRecords(flagValue: unknown): TrapRecord[] {
  if (!Array.isArray(flagValue)) return [];
  return flagValue.map(normalizeTrapRecord).filter((t): t is TrapRecord => !!t);
}

/** Owner's Trap cap: Mastery Rank (at least 1). */
export function trapLimit(masteryRank: number): number {
  return Math.max(1, Math.floor(Number(masteryRank) || 1));
}

/** True when placing one more Trap requires removing one of the owner's. */
export function mustRemoveTrapBeforePlacing(ownTraps: readonly TrapRecord[], masteryRank: number): boolean {
  return ownTraps.length >= trapLimit(masteryRank);
}

/** Hex keys that already hold a Trap on this scene. */
export function trappedKeys(traps: readonly { sceneId: string; key: string }[], sceneId: string): Set<string> {
  const out = new Set<string>();
  for (const t of traps) if (t.sceneId === sceneId) out.add(t.key);
  return out;
}

/** Empty hex for a throw: no creature and no Trap. */
export function isTrapHexFree(
  key: string,
  occupiedKeys: ReadonlySet<string>,
  trapKeys: ReadonlySet<string>,
): boolean {
  return !!key && !occupiedKeys.has(key) && !trapKeys.has(key);
}

/** Hidden Traps are seen only by the GM and the Trap's owner. */
export function trapVisibleTo(trap: Pick<TrapRecord, 'hidden'>, viewer: { isGM: boolean; isOwner: boolean }): boolean {
  return !trap.hidden || viewer.isGM || viewer.isOwner;
}

/** Laid outside of a running combat = battlefield preparation = hidden. */
export function trapStartsHidden(inRunningCombat: boolean): boolean {
  return !inRunningCombat;
}

/**
 * Ordered hex keys a mover passes through, origin hex excluded.
 * `points` are centers (origin, waypoints…, destination); `toKey` maps a point
 * to its grid key; `step` is the sampling distance in pixels.
 */
export function pathHexKeys(
  points: readonly { x: number; y: number }[],
  toKey: (p: { x: number; y: number }) => string | null,
  step: number,
): string[] {
  if (points.length === 0) return [];
  const out: string[] = [];
  const originKey = toKey(points[0]!);
  let last = originKey;
  const stride = Math.max(1, step);
  for (let s = 1; s < points.length; s++) {
    const a = points[s - 1]!;
    const b = points[s]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(len / stride));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const key = toKey({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      if (!key || key === last) continue;
      out.push(key);
      last = key;
    }
  }
  return out;
}

/** Traps hit by a path, in path order (each Trap once). */
export function trapsAlongPath<T extends { key: string; id: string }>(
  pathKeys: readonly string[],
  traps: readonly T[],
): T[] {
  const byKey = new Map<string, T[]>();
  for (const t of traps) {
    const list = byKey.get(t.key) ?? [];
    list.push(t);
    byKey.set(t.key, list);
  }
  const seen = new Set<string>();
  const out: T[] = [];
  for (const key of pathKeys) {
    for (const t of byKey.get(key) ?? []) {
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      out.push(t);
    }
  }
  return out;
}

/** Traps removed when a combat on `sceneId` ends (all of that scene). */
export function trapsSurvivingCombatEnd(traps: readonly TrapRecord[], sceneId: string): TrapRecord[] {
  return traps.filter((t) => t.sceneId !== sceneId);
}
