/**
 * Heavy Specials: Ruin and Lacerate.
 *
 * Printed values are stored as written. Ruin and Lacerate deal that stored
 * value directly. Raises, Special Amplification, Special Boost and Artifact
 * Special Investment add their printed bonus unchanged.
 *
 * Every point of reduction or Vulnerability counts double against Ruin and
 * five times against Lacerate: Natural Special Recovery, Cleanse, Special
 * Negation (including Boss negation and the Negation Pool), and Vulnerability.
 * There is no Diminishing Decay.
 */

export const RUIN_HEAVY_MULTIPLIER = 2;
export const LACERATE_HEAVY_MULTIPLIER = 5;

export function normalizeHeavySpecialId(idOrName: string | null | undefined): string {
  return String(idOrName || '')
    .trim()
    .toLowerCase()
    .replace(/\(.*$/, '')
    .replace(/[^a-z0-9]+/g, '');
}

export function heavySpecialMultiplier(idOrName: string | null | undefined): number {
  const key = normalizeHeavySpecialId(idOrName);
  if (key === 'ruin') return RUIN_HEAVY_MULTIPLIER;
  if (key === 'lacerate') return LACERATE_HEAVY_MULTIPLIER;
  return 1;
}

export function isHeavySpecial(idOrName: string | null | undefined): boolean {
  return heavySpecialMultiplier(idOrName) > 1;
}

/** Stored points removed by `points` of Recovery, Cleanse, Negation, or Vulnerability. */
export function heavyStoredDelta(idOrName: string | null | undefined, points: number): number {
  const n = Math.max(0, Math.floor(Number(points) || 0));
  return n * heavySpecialMultiplier(idOrName);
}

/** Recovery / Cleanse / Negation points consumed by a stored reduction. */
export function heavySpecialPointsUsed(idOrName: string | null | undefined, storedReduced: number): number {
  const reduced = Math.max(0, Math.floor(Number(storedReduced) || 0));
  const mult = heavySpecialMultiplier(idOrName);
  if (reduced <= 0) return 0;
  return Math.ceil(reduced / mult);
}

/** Points of Recovery / Cleanse / Negation needed to clear a stored stack. */
export function heavyPointsToClear(idOrName: string | null | undefined, stored: number): number {
  const value = Math.max(0, Math.floor(Number(stored) || 0));
  const mult = heavySpecialMultiplier(idOrName);
  if (value <= 0) return 0;
  return Math.ceil(value / mult);
}

/** Natural Special Recovery points at the start of a Turn: 2 × Mastery Rank. */
export function naturalRecoveryPoints(masteryRank: number): number {
  return Math.max(0, Math.floor(Number(masteryRank) || 0)) * 2;
}

/** @deprecated Decay is removed. Kept so old imports fail loudly in tests that still expect decay. */
export function heavyDecayAmount(_idOrName: string | null | undefined): number {
  return 0;
}

/** Power Point cost uses the pre-heavy rank: printed Ruin / 2, printed Lacerate / 5. */
export function heavyCostRank(idOrName: string | null | undefined, stored: number): number {
  const value = Math.max(0, Number(stored) || 0);
  const mult = heavySpecialMultiplier(idOrName);
  if (mult <= 1) return value;
  return value / mult;
}

export function ruinDamageFromStored(stored: number): number {
  return Math.max(0, Math.floor(Number(stored) || 0));
}

export function lacerateMovementDamage(stored: number): number {
  return Math.max(0, Math.floor(Number(stored) || 0));
}

/** Summon Bond listed Special value. Lacerate is stored at 5 × the listed value. */
export function summonStoredSpecialValue(
  specialKey: string | null | undefined,
  listedValue: number,
): number {
  const listed = Math.max(0, Math.floor(Number(listedValue) || 0));
  if (normalizeHeavySpecialId(specialKey) === 'lacerate') return listed * LACERATE_HEAVY_MULTIPLIER;
  return listed;
}

export function formatHeavySpecialLabel(label: string): string {
  const raw = String(label || '').trim();
  if (!raw) return raw;
  const name = raw.replace(/\(\d+\)\s*$/, '').trim();
  if (!isHeavySpecial(name) && !isHeavySpecial(raw)) return raw;
  if (/\bHeavy\b/i.test(raw)) return raw;
  return `${raw} Heavy`;
}

/**
 * Multiply one stored Ruin or Lacerate number. Used by the one-time world
 * migration. Callers must guard with the migration flag so this never runs twice.
 */
export function multiplyLegacyHeavyValue(idOrName: string | null | undefined, value: number): number {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  return n * heavySpecialMultiplier(idOrName);
}

const HEAVY_LABEL_RE = /\b(Ruin|Lacerate)\((\d+)\)/gi;

/** Rewrite printed Ruin(N) / Lacerate(N) in item text to the stored heavy values. */
export function multiplyLegacyHeavyLabels(text: string): string {
  return String(text ?? '').replace(HEAVY_LABEL_RE, (_m, name: string, raw: string) => {
    const next = multiplyLegacyHeavyValue(name, Number(raw));
    return `${name}(${next})`;
  });
}
