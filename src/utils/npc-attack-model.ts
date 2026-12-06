/**
 * NPC attack helpers — d8 pool sizes, phase index, damage formula.
 */

import type { AttackValue, NpcAttackSpecialEntry } from '../types/actor.js';
import { ALL_SPECIAL_EFFECTS, getEffectBaseName } from './special-effects.js';

/** Legacy sheet values (capitalized) → display label */
const LEGACY_NPC_SPECIAL_LABEL: Record<string, string> = {
  Bleed: 'Lacerate',
  Ignite: 'Ruin',
  Freeze: 'Slow',
  Poison: 'Blight',
  Stun: 'Stun',
  Knockdown: 'Knockdown'
};

/** Human-readable name for chat / attack card (catalog id or legacy key). */
export function displayNpcSpecialName(raw: string): string {
  const k = String(raw || '').trim();
  if (!k) return '';
  if (LEGACY_NPC_SPECIAL_LABEL[k]) return LEGACY_NPC_SPECIAL_LABEL[k];
  const low = k.toLowerCase();
  const hit = ALL_SPECIAL_EFFECTS.find((e) => e.id === low);
  if (hit) {
    return getEffectBaseName(hit.name).replace(/\(X\)/gi, '').trim() || hit.id;
  }
  return k;
}

const MAX_D = 99;

/**
 * Form expandObject often turns `specials.0.special` into a numeric-keyed
 * object instead of an array. Coerce both shapes (and legacy singles) to a
 * real array so sheet getData does not wipe the rows.
 */
export function coerceNpcAttackSpecials(raw: unknown): NpcAttackSpecialEntry[] {
  const rows: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.keys(raw as object)
          .filter((k) => /^\d+$/.test(k))
          .sort((a, b) => Number(a) - Number(b))
          .map((k) => (raw as Record<string, unknown>)[k])
      : [];
  return rows
    .filter((s) => s && typeof s === 'object')
    .map((s) => {
      const row = s as Record<string, unknown>;
      const special = String(row.special ?? '').trim();
      const valueRaw = row.specialValue;
      const valueNum = Math.floor(Number(valueRaw));
      const entry: NpcAttackSpecialEntry = { special };
      if (
        valueRaw !== undefined &&
        valueRaw !== null &&
        String(valueRaw).trim() !== '' &&
        Number.isFinite(valueNum)
      ) {
        entry.specialValue = valueNum;
      }
      return entry;
    });
}

/**
 * Specials add/delete are button-driven. Keep list length from `existing` and
 * overlay submitted special / specialValue by index (same race pattern as
 * extra powers).
 */
export function mergeNpcAttackSpecials(existing: unknown, submitted: unknown): NpcAttackSpecialEntry[] {
  const existingPresent = existing != null;
  const ex = coerceNpcAttackSpecials(existing);
  const sub = coerceNpcAttackSpecials(submitted);
  if (!existingPresent) return sub.map((s) => ({ ...s }));
  return ex.map((row, i) => {
    const overlay = sub[i];
    if (!overlay) return { ...row };
    const next: NpcAttackSpecialEntry = { ...row };
    if (overlay.special !== undefined) next.special = overlay.special;
    if (Object.prototype.hasOwnProperty.call(overlay, 'specialValue')) {
      next.specialValue = overlay.specialValue;
    }
    return next;
  });
}

/** Foundry `actor.update` option: this write *is* the specials add/delete/select. */
export const NPC_ATTACK_SPECIALS_UPDATE = 'msNpcAttackSpecials';

/** Merge specials onto one attack / reaction row for form submit. */
export function mergeNpcAttackRowSpecials<T extends Record<string, any>>(
  existingRow: T | null | undefined,
  submittedRow: T,
): T {
  const row: Record<string, any> =
    submittedRow && typeof submittedRow === 'object' ? { ...submittedRow } : {};
  const prev = existingRow && typeof existingRow === 'object' ? existingRow : null;
  row.specials = mergeNpcAttackSpecials(prev?.specials, row.specials);
  return row as T;
}

function mergeSpecialsFromLegacy(attack: AttackValue): NpcAttackSpecialEntry[] {
  const fromArray = coerceNpcAttackSpecials(attack.specials).filter(
    (s) => s.special || s.specialValue != null,
  );
  if (fromArray.length > 0) return fromArray.map((s) => ({ ...s }));
  if (attack.special && String(attack.special).trim()) {
    return [{ special: attack.special, specialValue: attack.specialValue }];
  }
  return [];
}

/** Effective attack row for display / damage (includes merged specials). */
export function normalizeNpcAttackRow(attack: AttackValue): AttackValue {
  const merged = mergeSpecialsFromLegacy(attack);
  return { ...attack, specials: merged.length ? merged : undefined };
}

/**
 * Canonical Melee/Range + AoE resolution for NPC attack rows.
 * AoE is ON only when npcAoeRadiusM ≥ 2 (ignore leftover npcAoeShape).
 */
export type NpcAttackTargeting = {
  isRanged: boolean;
  reachM: number;
  rangedMinM: number;
  rangedMaxM: number;
  rangeM: number;
  hasAoe: boolean;
  aoeRad: number;
  aoeShape: 'none' | 'radius';
  burstMeleeAoE: boolean;
  rangedZone: boolean;
  tags: string[];
};

export function resolveNpcAttackTargeting(atk: AttackValue | null | undefined): NpcAttackTargeting {
  const rangeKind = String(atk?.npcRangeKind || '').toLowerCase();
  const isRanged = rangeKind === 'ranged';
  const metersRaw = Math.floor(Number(atk?.npcRangeMeters));
  // Flat maximum only — short/min bands are gone from the Players Guide.
  const rangedMaxM =
    Number.isFinite(metersRaw) && metersRaw > 0 ? Math.min(48, Math.max(8, metersRaw)) : 24;
  const rangedMinM = 0;
  const aoeRad = Math.max(0, Math.floor(Number(atk?.npcAoeRadiusM) || 0));
  const hasAoe = aoeRad >= 2;
  const burstMeleeAoE = !isRanged && hasAoe;
  const reachM = burstMeleeAoE
    ? 0
    : Number.isFinite(metersRaw) && metersRaw > 0
      ? Math.min(8, Math.max(1, metersRaw))
      : 2;
  const rangedZone = isRanged && hasAoe;
  return {
    isRanged,
    reachM,
    rangedMinM,
    rangedMaxM,
    rangeM: isRanged ? rangedMaxM : reachM,
    hasAoe,
    aoeRad: hasAoe ? aoeRad : 0,
    aoeShape: hasAoe ? 'radius' : 'none',
    burstMeleeAoE,
    rangedZone,
    tags: isRanged ? ['attack', 'npc-attack', 'ranged'] : ['attack', 'npc-attack', 'melee'],
  };
}

/** Apply live sheet targeting onto a radial option (call at click time). */
export function applyNpcAttackTargetingToOption<T extends Record<string, any>>(
  option: T,
  atk: AttackValue | null | undefined,
): T {
  const t = resolveNpcAttackTargeting(atk);
  return {
    ...option,
    range: t.rangeM,
    meleeReachMeters: t.isRanged ? undefined : t.reachM,
    rangeMinMeters: undefined,
    rangeMeters: t.rangeM,
    aoeShape: t.aoeShape,
    aoeRadiusMeters: t.hasAoe ? t.aoeRad : undefined,
    burstMeleeAoE: t.burstMeleeAoE,
    burstMeleeRadiusMeters: t.burstMeleeAoE ? t.aoeRad : undefined,
    aoePlacementProfile: t.rangedZone ? 'hostile-zone' : undefined,
    defaultTargetGroup: t.hasAoe ? 'enemy' : undefined,
    allowManualTargetSelection: t.rangedZone ? true : undefined,
    tags: t.tags,
  };
}

/**
 * Normalize one attack row's targeting fields for persistence.
 * Radius &lt; 2 ⇒ no AoE (`npcAoeShape: 'none'`). Shape is always derived.
 */
export function sanitizeNpcAttackTargetingFields<T extends Record<string, any>>(row: T): T {
  if (!row || typeof row !== 'object') return row;
  const out: Record<string, any> = { ...row };
  if (Object.prototype.hasOwnProperty.call(out, 'specials') || out.special != null) {
    out.specials = coerceNpcAttackSpecials(
      out.specials != null ? out.specials : mergeSpecialsFromLegacy(out as AttackValue),
    );
  }
  const isRanged = String(out.npcRangeKind || '').toLowerCase() === 'ranged';
  out.npcRangeKind = isRanged ? 'ranged' : 'melee';

  const metersRaw = Math.floor(Number(out.npcRangeMeters));
  const rad = Math.floor(Number(out.npcAoeRadiusM));
  const hasAoe = Number.isFinite(rad) && rad >= 2;
  if (hasAoe) {
    out.npcAoeRadiusM = rad;
    out.npcAoeShape = 'radius';
  } else {
    out.npcAoeRadiusM = 0;
    out.npcAoeShape = 'none';
  }

  if (npcAttackExplodesOnCrit(out)) out.npcCrit = true;
  else delete out.npcCrit;

  if (isRanged) {
    const maxM =
      Number.isFinite(metersRaw) && metersRaw >= 8 ? Math.min(48, metersRaw) : 24;
    out.npcRangeMeters = maxM;
    // Legacy Short/min field — ignored; only the flat maximum remains.
    out.npcRangeMinMeters = 0;
  } else {
    // Melee burst is around self — no extra reach band.
    out.npcRangeMeters = hasAoe
      ? 0
      : Number.isFinite(metersRaw) && metersRaw >= 1 && metersRaw <= 8
        ? metersRaw
        : 2;
    out.npcRangeMinMeters = 0;
  }
  return out as T;
}

function sanitizeAttackValuesList(raw: unknown): any[] | unknown {
  if (raw == null) return raw;
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? coerceNpcPhasesArray(raw)
      : null;
  if (!list) return raw;
  return list.map((row) =>
    row && typeof row === 'object' ? sanitizeNpcAttackTargetingFields(row) : row,
  );
}

function asAttackValueRows(raw: unknown): any[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) return raw.filter((row) => row && typeof row === 'object');
  if (typeof raw === 'object') return coerceNpcPhasesArray(raw).filter((row) => row && typeof row === 'object');
  return [];
}

/**
 * Form submit must not change extra-power list length. Add/delete are
 * button-driven; a stale submitOnChange (old form without the new row, or
 * still containing a deleted row) would otherwise look like extras "collapsed".
 *
 * Length always comes from `existing` (including `[]`). Overlay submitted
 * fields onto those rows by index. Callers that *are* the add/delete write
 * should skip this merge (see `msNpcExtraPowers` update option).
 */
export function mergeNpcAttackValueLists(existing: unknown, submitted: unknown): any[] {
  const existingPresent = existing != null;
  const ex = asAttackValueRows(existing);
  const sub = asAttackValueRows(submitted);
  if (!existingPresent) {
    return sub.map((row) => sanitizeNpcAttackTargetingFields({ ...row }));
  }
  return ex.map((row, i) => {
    const overlay = sub[i] && typeof sub[i] === 'object' ? sub[i] : null;
    if (!overlay) return sanitizeNpcAttackTargetingFields({ ...row });
    // Overlay row fields, but do not let specials length shrink when the
    // submit is longer (specials "+"-button write) or when a stale submit
    // omits a just-added empty specials row.
    const { specials: overlaySpecials, ...overlayRest } = overlay as Record<string, unknown>;
    const merged: Record<string, any> = { ...row, ...overlayRest };
    if (Object.prototype.hasOwnProperty.call(overlay, 'specials')) {
      const prevSp = coerceNpcAttackSpecials(row.specials);
      const nextSp = coerceNpcAttackSpecials(overlaySpecials);
      if (nextSp.length > prevSp.length) {
        merged.specials = nextSp.map((s, si) => ({
          ...(prevSp[si] || { special: '' }),
          ...s,
        }));
      } else {
        merged.specials = mergeNpcAttackSpecials(prevSp, nextSp);
      }
    }
    return sanitizeNpcAttackTargetingFields(merged);
  });
}

/** Foundry `actor.update` option: this write *is* the extras add/delete. */
export const NPC_EXTRA_POWERS_UPDATE = 'msNpcExtraPowers';

/** Foundry `actor.update` option: this write *is* the npcReactions add/delete. */
export const NPC_REACTIONS_UPDATE = 'msNpcReactions';

/**
 * Keep extra-power rows when a form submit replaces `system.phases` /
 * `system.attackValues` without the latest button-driven rows.
 */
export function preserveNpcExtraPowersInSystemUpdate(currentSystem: any, updateSystem: any): void {
  if (!updateSystem || typeof updateSystem !== 'object') return;
  const current = currentSystem && typeof currentSystem === 'object' ? currentSystem : {};

  if (Object.prototype.hasOwnProperty.call(updateSystem, 'attackValues')) {
    updateSystem.attackValues = mergeNpcAttackValueLists(
      current.attackValues,
      updateSystem.attackValues,
    );
  }

  if (!Object.prototype.hasOwnProperty.call(updateSystem, 'phases') || updateSystem.phases == null) {
    return;
  }

  const currentPhases = coerceNpcPhasesArray(current.phases);
  const wasArray = Array.isArray(updateSystem.phases);
  const updatePhases = coerceNpcPhasesArray(updateSystem.phases);
  const merged = updatePhases.map((phase: any, i: number) => {
    if (!phase || typeof phase !== 'object') return phase;
    const prev = currentPhases[i] || {};
    return {
      ...phase,
      attackValues: mergeNpcAttackValueLists(prev.attackValues, phase.attackValues),
    };
  });
  updateSystem.phases = wasArray
    ? merged
    : Object.fromEntries(merged.map((phase, i) => [String(i), phase]));
}

/**
 * Keep button-driven specials rows when a form submit expands `specials.0`
 * as an object or races an empty specials list.
 * Does not change attackValues / phases list length (extras add/delete own that).
 */
export function preserveNpcAttackSpecialsInSystemUpdate(
  currentSystem: any,
  updateSystem: any,
  opts?: { skipReactions?: boolean },
): void {
  if (!updateSystem || typeof updateSystem !== 'object') return;
  const current = currentSystem && typeof currentSystem === 'object' ? currentSystem : {};
  const skipReactions = !!opts?.skipReactions;

  if (Object.prototype.hasOwnProperty.call(updateSystem, 'npcBaseAttack') && updateSystem.npcBaseAttack) {
    updateSystem.npcBaseAttack = sanitizeNpcAttackTargetingFields(
      mergeNpcAttackRowSpecials(current.npcBaseAttack, updateSystem.npcBaseAttack),
    );
  }

  if (Object.prototype.hasOwnProperty.call(updateSystem, 'attackValues')) {
    const currentRows = asAttackValueRows(current.attackValues);
    const updateRows = asAttackValueRows(updateSystem.attackValues);
    updateSystem.attackValues = updateRows.map((row: any, i: number) =>
      row && typeof row === 'object'
        ? sanitizeNpcAttackTargetingFields(mergeNpcAttackRowSpecials(currentRows[i], row))
        : row,
    );
  }

  // Prefer actor list length when the form is longer/stale (blocks resurrection).
  // Honor a shorter form list (trash stripped fields / last reaction removed).
  if (!skipReactions && Object.prototype.hasOwnProperty.call(updateSystem, 'npcReactions')) {
    const prevRows = coerceNpcPhasesArray(current.npcReactions);
    const nextRows = coerceNpcPhasesArray(updateSystem.npcReactions);
    if (nextRows.length < prevRows.length) {
      updateSystem.npcReactions = nextRows.map((row: any, i: number) =>
        row && typeof row === 'object' ? mergeNpcAttackRowSpecials(prevRows[i], row) : row,
      );
    } else {
      updateSystem.npcReactions = prevRows.map((row: any, i: number) =>
        row && typeof row === 'object' ? mergeNpcAttackRowSpecials(row, nextRows[i]) : row,
      );
    }
  }

  if (!Object.prototype.hasOwnProperty.call(updateSystem, 'phases') || updateSystem.phases == null) {
    return;
  }

  const currentPhases = coerceNpcPhasesArray(current.phases);
  const wasArray = Array.isArray(updateSystem.phases);
  const updatePhases = coerceNpcPhasesArray(updateSystem.phases);
  const merged = updatePhases.map((phase: any, i: number) => {
    if (!phase || typeof phase !== 'object') return phase;
    const prev = currentPhases[i] || {};
    const next: Record<string, any> = { ...phase };
    if (phase.npcBaseAttack && typeof phase.npcBaseAttack === 'object') {
      next.npcBaseAttack = sanitizeNpcAttackTargetingFields(
        mergeNpcAttackRowSpecials(prev.npcBaseAttack, phase.npcBaseAttack),
      );
    }
    if (phase.attackValues != null) {
      const currentRows = asAttackValueRows(prev.attackValues);
      const updateRows = asAttackValueRows(phase.attackValues);
      next.attackValues = updateRows.map((row: any, ri: number) =>
        row && typeof row === 'object'
          ? sanitizeNpcAttackTargetingFields(mergeNpcAttackRowSpecials(currentRows[ri], row))
          : row,
      );
    }
    if (!skipReactions && phase.npcReactions != null) {
      const prevRows = coerceNpcPhasesArray(prev.npcReactions);
      const nextRows = coerceNpcPhasesArray(phase.npcReactions);
      if (nextRows.length < prevRows.length) {
        next.npcReactions = nextRows.map((row: any, ri: number) =>
          row && typeof row === 'object' ? mergeNpcAttackRowSpecials(prevRows[ri], row) : row,
        );
      } else {
        next.npcReactions = prevRows.map((row: any, ri: number) =>
          row && typeof row === 'object' ? mergeNpcAttackRowSpecials(row, nextRows[ri]) : row,
        );
      }
    }
    return next;
  });
  updateSystem.phases = wasArray
    ? merged
    : Object.fromEntries(merged.map((phase, i) => [String(i), phase]));
}

/**
 * Sanitize all NPC attack targeting on a `system` blob (sheet submit / updates).
 * Coerces object-shaped `phases` to a real array so combat and sheet share one shape.
 */
export function sanitizeNpcSystemAttackTargeting(system: any): any {
  if (!system || typeof system !== 'object') return system;
  const out = { ...system };

  if (out.npcBaseAttack && typeof out.npcBaseAttack === 'object') {
    out.npcBaseAttack = sanitizeNpcAttackTargetingFields(out.npcBaseAttack);
  }
  if (out.attackValues != null) {
    out.attackValues = sanitizeAttackValuesList(out.attackValues);
  }

  const phases = coerceNpcPhasesArray(out.phases);
  if (phases.length > 0 || (out.phases && typeof out.phases === 'object')) {
    out.phases = phases.map((phase: any) => {
      if (!phase || typeof phase !== 'object') return phase;
      const p = { ...phase };
      if (p.npcBaseAttack && typeof p.npcBaseAttack === 'object') {
        p.npcBaseAttack = sanitizeNpcAttackTargetingFields(p.npcBaseAttack);
      }
      if (p.attackValues != null) {
        p.attackValues = sanitizeAttackValuesList(p.attackValues);
      }
      return p;
    });
  }
  return out;
}

/**
 * How many radial copies this power has (sheet dropdown 1–5; default 1).
 * Each copy is one Attack action in the radial menu.
 */
export function npcAttacksPerRoundCap(attack: AttackValue | null | undefined): number {
  const n = Math.floor(Number(attack?.npcAttacksPerRound));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(5, n);
}

/** Stable usage key for an NPC attack row (shared by all radial copies). */
export function npcAttackUsageKey(
  phaseIndex: number | null | undefined,
  attackIndex: number,
): string {
  const phaseKey = phaseIndex == null ? 'root' : String(phaseIndex);
  return `npc-attack-${phaseKey}-${Math.max(0, Math.floor(Number(attackIndex) || 0))}`;
}

/**
 * Sum of Angriffe/Runde (radial copies) across the active attack list.
 * Used as a fallback when no explicit `attackSlots` is stored on the phase / NPC.
 */
export function sumNpcAttackSlotsFromPowers(system: any): number {
  const { attacks } = resolveNpcAttackList(system);
  if (!attacks.length) return Math.max(1, Math.floor(Number(system?.attackSlots) || 1));
  const sum = attacks.reduce((acc, atk) => acc + npcAttacksPerRoundCap(atk), 0);
  return Math.max(1, Math.min(20, sum));
}

/** Clamp NPC ATK budget to the sheet / economy range. */
export function clampNpcAttackSlots(raw: unknown): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(20, n);
}

/**
 * Combat ATK budget for the active phase (or root NPC).
 * Prefers an explicit stored `attackSlots` value so GMs can set attacks
 * freely per phase; falls back to the Angriffe/Runde copy sum for legacy data.
 */
export function resolveNpcAttackSlots(system: any): number {
  const phases = coerceNpcPhasesArray(system?.phases);
  if (phases.length > 0) {
    const pi = Math.max(
      0,
      Math.min(phases.length - 1, Math.floor(Number(system?.npcActivePhaseIndex) || 0)),
    );
    const phase = phases[pi] || {};
    const explicit = Math.floor(Number(phase.attackSlots));
    if (Number.isFinite(explicit) && explicit >= 1) return clampNpcAttackSlots(explicit);
    return sumNpcAttackSlotsFromPowers(system);
  }
  const explicit = Math.floor(Number(system?.attackSlots));
  if (Number.isFinite(explicit) && explicit >= 1) return clampNpcAttackSlots(explicit);
  return sumNpcAttackSlotsFromPowers(system);
}

function npcBaseAttackRow(raw: unknown): AttackValue | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as AttackValue;
  const ac = Math.floor(Number(a.attackDiceCount) || 0);
  const dc = Math.floor(Number(a.damageDiceCount) || 0);
  const legA = String(a.attackDice || '').trim();
  const legD = String(a.damage || '').trim();
  const has =
    ac > 0 ||
    dc > 0 ||
    (legA && parseInt(legA, 10) > 0) ||
    (legD && legD.length > 0) ||
    (Array.isArray(a.specials) && a.specials.length > 0) ||
    (a.special && String(a.special).trim());
  if (!has) return null;
  return normalizeNpcAttackRow(a);
}

function mergeAttackLists(baseRaw: unknown, extras: AttackValue[] | undefined): AttackValue[] {
  const out: AttackValue[] = [];
  const b = npcBaseAttackRow(baseRaw);
  if (b) out.push(b);
  const ex = Array.isArray(extras) ? extras.map((x) => normalizeNpcAttackRow(x)) : [];
  out.push(...ex);
  return out;
}

/**
 * Valid actor update paths for NPC attack targeting writes.
 * Rejects empty segments (`system.phases..attackValues.0`) which Foundry
 * expands into object-shaped phases and wipes power rows.
 */
export function isValidNpcAttackWritePath(path: string): boolean {
  const p = String(path || '').trim();
  if (!p || p.includes('..')) return false;
  return (
    p === 'system.npcBaseAttack' ||
    /^system\.phases\.\d+\.npcBaseAttack$/.test(p) ||
    /^system\.phases\.\d+\.attackValues\.\d+$/.test(p) ||
    /^system\.attackValues\.\d+$/.test(p)
  );
}

/**
 * Foundry often stores `system.phases` as a plain object `{ "0": {...} }` after
 * dotted-path updates. Combat must treat that the same as an array, otherwise
 * it falls back to root `npcBaseAttack` (stale Melee AoE) while the sheet edits
 * phase rows. Non-numeric keys (e.g. `""` from `system.phases..*`) are ignored.
 */
export function coerceNpcPhasesArray(raw: unknown): any[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    return Object.keys(raw as object)
      .filter((k) => /^\d+$/.test(k))
      .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
      .map((k) => (raw as Record<string, unknown>)[k]);
  }
  return [];
}

/**
 * Numeric keys present on an array or object-shaped list (Foundry form expand).
 */
function numericListKeys(raw: unknown): number[] {
  if (Array.isArray(raw)) return raw.map((_, i) => i);
  if (raw && typeof raw === 'object') {
    return Object.keys(raw as object)
      .filter((k) => /^\d+$/.test(k))
      .map((k) => Number(k));
  }
  return [];
}

/**
 * Actor update that replaces `system.phases` and deletes leftover numeric keys.
 * Foundry stores object-shaped phases after form expands; writing a shorter
 * array alone merges and leaves deleted phases behind.
 */
export function buildNpcPhasesReplacePatch(
  previousRaw: unknown,
  nextPhases: any[],
): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    'system.phases': nextPhases.length ? nextPhases : null,
  };
  const prevKeys = numericListKeys(previousRaw);
  const prevMax = prevKeys.length ? Math.max(...prevKeys) : -1;
  for (let i = nextPhases.length; i <= prevMax; i++) {
    patch[`system.phases.-=${i}`] = null;
  }
  return patch;
}

/**
 * Same for attackValues (extras) lists that may be object-shaped.
 * `pathPrefix` is e.g. `system.attackValues` or `system.phases.0.attackValues`.
 */
/**
 * Replace one numeric list by index writes plus `-=N` deletes.
 * Do not also assign the whole array in the same update: Foundry's expand
 * drops the deletion keys and the removed row comes back.
 */
export function buildNpcIndexedListPatch(
  pathPrefix: string,
  previousRaw: unknown,
  nextRows: any[],
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  nextRows.forEach((row, i) => {
    patch[`${pathPrefix}.${i}`] = row;
  });
  const prevKeys = numericListKeys(previousRaw);
  const prevMax = prevKeys.length ? Math.max(...prevKeys) : -1;
  for (let i = nextRows.length; i <= prevMax; i++) {
    patch[`${pathPrefix}.-=${i}`] = null;
  }
  if (nextRows.length === 0 && prevMax < 0) patch[pathPrefix] = [];
  return patch;
}

export function buildNpcAttackValuesReplacePatch(
  pathPrefix: string,
  previousRaw: unknown,
  nextRows: any[],
): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    [pathPrefix]: nextRows,
  };
  const prevKeys = numericListKeys(previousRaw);
  const prevMax = prevKeys.length ? Math.max(...prevKeys) : -1;
  for (let i = nextRows.length; i <= prevMax; i++) {
    patch[`${pathPrefix}.-=${i}`] = null;
  }
  return patch;
}

/** Default single-bar NPC / phase HP block (editable current/max). */
export function defaultNpcHealth(): {
  bars: Array<{ name: string; max: number; current: number; penalty: number }>;
  currentBar: number;
  tempHP: number;
} {
  return {
    bars: [{ name: 'Healthy', max: 30, current: 30, penalty: 0 }],
    currentBar: 0,
    tempHP: 0,
  };
}

function coerceHealthBarsArray(raw: unknown): any[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    return Object.keys(raw as object)
      .filter((k) => /^\d+$/.test(k))
      .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
      .map((k) => (raw as Record<string, unknown>)[k]);
  }
  return [];
}

/**
 * Ensure an NPC (or boss-phase) health blob has at least one usable bar.
 * Repairs empty / object-shaped `bars` left behind after bad sheet submits.
 */
export function ensureNpcHealthState(raw: unknown): {
  bars: Array<{ name: string; max: number; current: number; penalty: number }>;
  currentBar: number;
  tempHP: number;
} {
  const fallback = defaultNpcHealth();
  if (!raw || typeof raw !== 'object') return fallback;
  const src = raw as Record<string, any>;
  const bars = coerceHealthBarsArray(src.bars)
    .filter((bar) => bar && typeof bar === 'object')
    .map((bar: any, index: number) => {
      const max =
        bar.max !== undefined && bar.max !== null && Number.isFinite(Number(bar.max))
          ? Number(bar.max)
          : 30;
      const current =
        bar.current !== undefined && bar.current !== null && Number.isFinite(Number(bar.current))
          ? Number(bar.current)
          : max;
      const penalty =
        bar.penalty !== undefined && bar.penalty !== null && Number.isFinite(Number(bar.penalty))
          ? Number(bar.penalty)
          : 0;
      return {
        name: String(bar.name || `Bar ${index + 1}`),
        max,
        current,
        penalty,
      };
    });
  if (bars.length === 0) return fallback;
  const currentBar = Math.max(
    0,
    Math.min(bars.length - 1, Math.floor(Number(src.currentBar) || 0)),
  );
  const tempHP = Math.max(0, Math.floor(Number(src.tempHP) || 0));
  return { bars, currentBar, tempHP };
}

/** True when health already has at least one bar (array or numeric-key object). */
export function npcHealthHasBars(raw: unknown): boolean {
  return coerceHealthBarsArray((raw as any)?.bars).length > 0;
}

function attackValuesArray(raw: unknown): AttackValue[] {
  if (Array.isArray(raw)) return raw as AttackValue[];
  if (raw && typeof raw === 'object') {
    return Object.keys(raw as object)
      .filter((k) => /^\d+$/.test(k))
      .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
      .map((k) => (raw as Record<string, AttackValue>)[k]);
  }
  return [];
}

export function resolveNpcAttackList(
  system: any
): { attacks: AttackValue[]; phaseIndex: number | null } {
  if (!system) return { attacks: [], phaseIndex: null };
  const phases = coerceNpcPhasesArray(system.phases);
  if (phases.length > 0) {
    const pi = Math.max(
      0,
      Math.min(phases.length - 1, Math.floor(Number(system.npcActivePhaseIndex) || 0)),
    );
    const phase = phases[pi];
    const attacks = mergeAttackLists(phase?.npcBaseAttack, attackValuesArray(phase?.attackValues));
    return { attacks, phaseIndex: pi };
  }
  const attacks = mergeAttackLists(system.npcBaseAttack, attackValuesArray(system.attackValues));
  return { attacks, phaseIndex: null };
}

export function getNpcAttackByIndex(
  system: any,
  attackIndex: number,
  phaseIndex: number | null | undefined
): AttackValue | null {
  if (!system) return null;
  const idx = Math.max(0, Math.floor(Number(attackIndex) || 0));
  const phases = coerceNpcPhasesArray(system.phases);

  if (phases.length > 0) {
    const pi =
      phaseIndex == null || phaseIndex === undefined
        ? Math.max(0, Math.min(phases.length - 1, Math.floor(Number(system.npcActivePhaseIndex) || 0)))
        : Math.max(0, Math.min(phases.length - 1, Math.floor(Number(phaseIndex))));
    const phase = phases[pi];
    const attacks = mergeAttackLists(phase?.npcBaseAttack, attackValuesArray(phase?.attackValues));
    if (idx >= attacks.length) return null;
    return attacks[idx] ?? null;
  }

  const attacks = mergeAttackLists(system.npcBaseAttack, attackValuesArray(system.attackValues));
  if (idx >= attacks.length) return null;
  return attacks[idx] ?? null;
}

/** Overlay authoritative targeting flags (if present) onto an attack row. */
export function mergeNpcAttackTargetingFlag(
  atk: AttackValue | null | undefined,
  actor: any,
  usageKey: string,
): AttackValue | null {
  if (!atk) return null;
  const bag = actor?.getFlag?.('mastery-system', 'npcTargeting') as
    | Record<string, Record<string, unknown>>
    | undefined;
  const flagged = bag && usageKey ? bag[usageKey] : undefined;
  if (!flagged || typeof flagged !== 'object') return atk;
  return { ...atk, ...flagged } as AttackValue;
}

/** Attack roll pool. Explicit count wins. An empty sheet field is 6, the number the input shows — not Might. Explicit 0 stays 0. A missing row is 0. */
export function npcAttackDiceCount(attack: AttackValue | null | undefined): number {
  if (!attack) return 0;
  const raw = attack.attackDiceCount as unknown;
  if (raw === 0 || raw === '0') return 0;
  const n = Math.floor(Number(raw));
  if (Number.isFinite(n) && n > 0) return Math.min(MAX_D, n);
  const s = String(attack.attackDice || '').trim();
  const p = parseInt(s, 10);
  if (Number.isFinite(p) && p > 0) return Math.min(MAX_D, p);
  if (raw == null || raw === '') return 6;
  return 0;
}

/** True when the sheet never stored a count. Explicit 0 is not blank. */
export function npcAttackDiceCountIsBlank(attack: AttackValue | null | undefined): boolean {
  if (!attack) return true;
  const raw = attack.attackDiceCount as unknown;
  if (raw === 0 || raw === '0') return false;
  const n = Number(raw);
  if (Number.isFinite(n) && n > 0) return false;
  const s = String(attack.attackDice || '').trim();
  const p = parseInt(s, 10);
  if (Number.isFinite(p) && p > 0) return false;
  return raw == null || raw === '' || !Number.isFinite(n);
}

/** True when this NPC power's attack dice explode on 4 and 8 (player Crit). */
export function npcAttackExplodesOnCrit(attack: { npcCrit?: unknown } | null | undefined): boolean {
  const v = attack?.npcCrit as unknown;
  return v === true || v === 'true' || v === 'on' || v === 1 || v === '1';
}

/** @deprecated Prefer npcAttackExplodesOnCrit — Crit faces are now 4 and 8. */
export const npcAttackExplodesOn7 = npcAttackExplodesOnCrit;

export interface NpcSheetToHit {
  dice: number;
  keep: number;
  name: string;
  /** Attack pool explodes on 4 and 8. Damage dice do not. */
  crit: boolean;
}

/**
 * To-hit pool for an NPC or summon at click time.
 * The token row wins when it has a stored count (including 0 and 2).
 * A blank token field falls through to the prototype, then to 6 for NPCs —
 * the number the sheet input shows. Summons are not forced to 6 when the
 * row already says 2, and a summon with no row stays on the attribute.
 */
export function resolveNpcSheetToHit(args: {
  actorType: string | null | undefined;
  system: any;
  masteryRank: number;
  attackIndex?: number | null;
  phaseIndex?: number | null;
  prototypeSystem?: any | null;
}): NpcSheetToHit | null {
  const type = String(args.actorType || '');
  if (type !== 'npc' && type !== 'summon') return null;

  const idx =
    args.attackIndex == null ? 0 : Math.max(0, Math.floor(Number(args.attackIndex) || 0));
  const phase = args.phaseIndex == null ? null : args.phaseIndex;
  let row = getNpcAttackByIndex(args.system, idx, phase);
  if (npcAttackDiceCountIsBlank(row) && args.prototypeSystem) {
    const proto = getNpcAttackByIndex(args.prototypeSystem, idx, phase);
    if (proto && !npcAttackDiceCountIsBlank(proto)) row = proto;
  }

  if (!row) {
    if (type !== 'npc') return null;
    return {
      dice: 6,
      keep: Math.max(1, Math.floor(Number(args.masteryRank) || 1)),
      name: '',
      crit: false,
    };
  }

  return {
    dice: npcAttackDiceCount(row),
    keep: npcAttackKeepDice(row, args.masteryRank),
    name: String(row.name || '').trim(),
    crit: npcAttackExplodesOnCrit(row),
  };
}

/**
 * Keep value for one NPC attack row (PG statblocks print e.g. "6d8, Keep 1").
 * Explicit `keepDice` wins; unset rows fall back to the actor's Mastery Rank.
 */
export function npcAttackKeepDice(
  attack: AttackValue | null | undefined,
  actorMasteryRank: number,
): number {
  const explicit = Math.floor(Number(attack?.keepDice) || 0);
  if (explicit > 0) return Math.min(10, explicit);
  return Math.max(1, Math.floor(Number(actorMasteryRank) || 1));
}

/** Damage formula: Nd8 from count (4–16 typical), else legacy damage string */
export function npcDamageDiceFormula(attack: AttackValue | null | undefined): string {
  if (!attack) return '0';
  const n = Math.floor(Number(attack.damageDiceCount) || 0);
  if (n > 0) return `${Math.min(MAX_D, n)}d8`;
  const legacy = String(attack.damage || '').trim();
  return legacy || '0';
}

export function formatNpcSpecialLabel(name: string, value: string | number | undefined | null): string {
  const v = value === undefined || value === null || String(value).trim() === '' ? '' : String(value).trim();
  if (!v) return name.trim();
  return `${name.trim()} (${v})`;
}

/** All specials on one attack (array or legacy single). */
export function formatNpcAttackSpecialsLine(attack: AttackValue | null | undefined): string {
  if (!attack) return '';
  return mergeSpecialsFromLegacy(attack)
    .filter((s) => s.special && String(s.special).trim())
    .map((s) => formatNpcSpecialLabel(displayNpcSpecialName(String(s.special)), s.specialValue))
    .join(', ');
}

/** Compact "Name(12)" for status / effect application (no spaces). */
export function npcSpecialEffectString(
  name: string,
  value: string | number | undefined | null
): string {
  const n = String(name || '').trim();
  if (!n) return '';
  if (value === undefined || value === null || String(value).trim() === '') return n;
  return `${n}(${String(value).trim()})`;
}
