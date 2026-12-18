/**
 * Minor Magic Items — store one use of a purchased Active Power in a
 * temporary object (potion, grenade, rune, prepared weapon, charm).
 *
 * Create / replace only during a Safe Haven Rest. Give and Shatter anytime.
 * No Stones. Only the raw Power is stored; the user rolls their own pool and
 * Keep (Martial: with their own weapon). Never prepared as a Trap.
 */

import { collectInventoryBandRects, findFirstFit } from './inventory-grid.js';
import { ZONE_WIDTH_COLS } from './encumbrance.js';
import { findTemplateById, resolvePowerCategoryFromItem } from './power-catalog.js';
import { getPowerDefinitionRank } from './power-definition-rank.js';
import { artifactPowersUnlocked, isArtifactEquippedOnActor } from './artifact-actor-rules.js';
import { resolveFullLevelProgression, visibleAbilityRows } from './artifact-visible-abilities.js';
import { getAttackAttributeForPowerTreeOrSchool } from './power-roll-attribute.js';
import { renderAoe, renderDuration, renderRange, renderSpecials } from './power-rendering.js';
import type { AoeSpec, PowerLevelRow, PowerSpecial, RangeSpec } from '../types/item.js';

export const MINOR_MAGIC_FLAG = 'minorMagic';
export const MINOR_MAGIC_LEDGER_FLAG = 'minorMagicLedger';
export const MINOR_MAGIC_REST_FLAG = 'minorMagicRest';

export const MINOR_MAGIC_FORMS = [
  'potion',
  'grenade',
  'rune',
  'weapon',
  'charm',
] as const;

export type MinorMagicForm = (typeof MINOR_MAGIC_FORMS)[number];

/** True for a PC assigned to a player — not GM-only character sheets or NPCs. */
export function isPlayerCharacterActor(actor: any): boolean {
  if (!actor || String(actor.type || '') !== 'character') return false;
  if (actor.hasPlayerOwner === true) return true;
  const actorId = String(actor.id || '').trim();
  if (!actorId) return false;
  const users = (globalThis as any).game?.users;
  const list = users && typeof users[Symbol.iterator] === 'function' ? Array.from(users) : [];
  return list.some((u: any) => {
    if (u?.isGM) return false;
    const assigned = u?.character;
    const assignedId = String(assigned?.id || assigned || '').trim();
    return assignedId === actorId;
  });
}

export const MINOR_MAGIC_FORM_LABELS: Record<string, string> = {
  potion: 'Potion',
  grenade: 'Grenade',
  rune: 'Rune',
  weapon: 'Prepared Weapon',
  charm: 'Charm',
  /** Legacy items made before Traps were removed from Minor Magic. */
  trap: 'Charm',
};

export function minorMagicFormLabel(form: string | null | undefined): string {
  return MINOR_MAGIC_FORM_LABELS[String(form || '')] ?? 'Item';
}

const FORM_ICONS: Record<MinorMagicForm, string> = {
  potion: 'systems/mastery-system/assets/icons/items/gear/Glass Bottle.png',
  grenade: 'systems/mastery-system/assets/icons/items/gear/Glass Bottle.png',
  rune: 'icons/svg/aura.svg',
  weapon: 'systems/mastery-system/assets/icons/items/weapons/shortsword.png',
  charm: 'icons/svg/aura.svg',
};

export interface MinorMagicAttackPool {
  attribute: string;
  numDice: number;
  keepDice: number;
}

export interface MinorMagicSnapshot {
  powerId: string;
  powerName: string;
  templateId: string;
  templateName: string;
  powerLevel: number;
  definitionRank: number;
  category: 'active';
  actionCost: string;
  isSpell: boolean;
  castingAttribute: string;
  /** Martial or Spell (a Trap-delivery Power resolves as Martial from an item). */
  delivery?: 'martial' | 'spell';
  /** Power tree / school — picks the user's Martial attack Attribute. */
  tree?: string;
  /** Legacy (pre-rework) items only: the creator's pool. Never read for rolls. */
  attackPool?: MinorMagicAttackPool;
  damage: string;
  healing: string;
  range: string;
  aoe: string;
  aoeShape: string;
  targets: number | null;
  duration: string;
  specials: string;
  effect: string;
  chosenSpecialKey: string;
}

export interface MinorMagicItemFlag {
  creatorId: string;
  creatorName: string;
  /** Stable id that survives being given to another character. */
  instanceId?: string;
  form: MinorMagicForm;
  released?: boolean;
  snapshot: MinorMagicSnapshot;
}

export interface MinorMagicLedger {
  itemIds: string[];
  /** Display names for given-away items (keyed by instance id). */
  labels?: Record<string, string>;
  /** Who currently carries each charge (instance id → actor id). */
  holders?: Record<string, string>;
}

/** Delete option: the item is moving to another actor, not being spent. */
export const MINOR_MAGIC_TRANSFER_DELETE = 'masterySystemMinorMagicTransfer';

export function emptyMinorMagicLedger(): MinorMagicLedger {
  return { itemIds: [], labels: {}, holders: {} };
}

export function normalizeMinorMagicLedger(raw: unknown): MinorMagicLedger {
  const src = raw && typeof raw === 'object' ? (raw as Partial<MinorMagicLedger>) : {};
  const itemIds: string[] = [];
  const seen = new Set<string>();
  const fromList = Array.isArray(src.itemIds) ? src.itemIds : [];
  const fromLegacy = src && typeof (src as { items?: unknown }).items === 'object'
    ? Object.keys((src as { items: Record<string, unknown> }).items)
    : [];
  for (const id of [...fromList, ...fromLegacy]) {
    const key = String(id || '').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    itemIds.push(key);
  }
  const labels: Record<string, string> = {};
  if (src.labels && typeof src.labels === 'object') {
    for (const [key, value] of Object.entries(src.labels)) {
      const id = String(key || '').trim();
      const name = String(value || '').trim();
      if (id && name) labels[id] = name;
    }
  }
  const holders: Record<string, string> = {};
  if (src.holders && typeof src.holders === 'object') {
    for (const [key, value] of Object.entries(src.holders)) {
      const id = String(key || '').trim();
      const actorId = String(value || '').trim();
      if (id && actorId) holders[id] = actorId;
    }
  }
  return { itemIds, labels, holders };
}

export function ledgerKeyForMinorMagic(
  flag: Pick<MinorMagicItemFlag, 'instanceId'> | null | undefined,
  itemId?: string,
): string {
  return String(flag?.instanceId || itemId || '').trim();
}

export function newMinorMagicInstanceId(fallback?: string): string {
  const utils = (globalThis as any).foundry?.utils;
  if (typeof utils?.randomID === 'function') return String(utils.randomID());
  return String(fallback || `mm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
}

export function prepareMinorMagicFlagForTransfer(
  flag: MinorMagicItemFlag,
  sourceItemId: string,
): MinorMagicItemFlag {
  return {
    ...flag,
    instanceId: ledgerKeyForMinorMagic(flag, sourceItemId) || newMinorMagicInstanceId(sourceItemId),
    released: false,
  };
}

export function shouldReleaseMinorMagicOnDelete(
  flag: MinorMagicItemFlag | null | undefined,
  options?: Record<string, unknown> | null,
): boolean {
  if (!flag || flag.released) return false;
  if (options?.[MINOR_MAGIC_TRANSFER_DELETE] === true) return false;
  return true;
}

export function countHeldMinorMagicItems(ledger: MinorMagicLedger): number {
  return ledger.itemIds.length;
}

export function applyCreateToLedger(
  ledger: MinorMagicLedger,
  itemId: string,
  label?: string,
  holderActorId?: string,
): MinorMagicLedger {
  const id = String(itemId || '').trim();
  const labels = { ...(ledger.labels || {}) };
  const holders = { ...(ledger.holders || {}) };
  if (label && id) labels[id] = label;
  if (holderActorId && id) holders[id] = String(holderActorId);
  if (!id || ledger.itemIds.includes(id)) return { itemIds: [...ledger.itemIds], labels, holders };
  return { itemIds: [...ledger.itemIds, id], labels, holders };
}

export function applyHolderToLedger(
  ledger: MinorMagicLedger,
  itemId: string,
  holderActorId: string,
): MinorMagicLedger {
  const id = String(itemId || '').trim();
  const holder = String(holderActorId || '').trim();
  if (!id || !holder || !ledger.itemIds.includes(id)) {
    return { itemIds: [...ledger.itemIds], labels: { ...(ledger.labels || {}) }, holders: { ...(ledger.holders || {}) } };
  }
  return {
    itemIds: [...ledger.itemIds],
    labels: { ...(ledger.labels || {}) },
    holders: { ...(ledger.holders || {}), [id]: holder },
  };
}

export function applyReleaseToLedger(
  ledger: MinorMagicLedger,
  itemId: string,
): MinorMagicLedger | null {
  const id = String(itemId || '').trim();
  if (!id || !ledger.itemIds.includes(id)) return null;
  const labels = { ...(ledger.labels || {}) };
  const holders = { ...(ledger.holders || {}) };
  delete labels[id];
  delete holders[id];
  return { itemIds: ledger.itemIds.filter((existing) => existing !== id), labels, holders };
}

export function canManageMinorMagic(actor: any): boolean {
  return actor?.getFlag?.('mastery-system', MINOR_MAGIC_REST_FLAG) === true;
}

export async function beginMinorMagicRest(actor: {
  setFlag?: (scope: string, key: string, value: unknown) => Promise<unknown>;
}): Promise<void> {
  await actor.setFlag?.('mastery-system', MINOR_MAGIC_REST_FLAG, true);
}

export async function endMinorMagicRest(actor: {
  getFlag?: (scope: string, key: string) => unknown;
  unsetFlag?: (scope: string, key: string) => Promise<unknown>;
}): Promise<void> {
  if (actor.getFlag?.('mastery-system', MINOR_MAGIC_REST_FLAG) !== true) return;
  await actor.unsetFlag?.('mastery-system', MINOR_MAGIC_REST_FLAG);
}

export async function endMinorMagicRestForCombat(combat: { combatants?: Iterable<any> }): Promise<void> {
  const seen = new Set<string>();
  for (const combatant of combat?.combatants ?? []) {
    const actor = combatant?.actor;
    const id = String(actor?.id || '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    await endMinorMagicRest(actor);
  }
}

export function isMinorMagicForm(value: string): value is MinorMagicForm {
  return (MINOR_MAGIC_FORMS as readonly string[]).includes(value);
}

export function defaultMinorMagicName(form: MinorMagicForm, powerName: string): string {
  const power = String(powerName || 'Power').trim() || 'Power';
  switch (form) {
    case 'potion':
      return `Potion of ${power}`;
    case 'grenade':
      return `Grenade of ${power}`;
    case 'rune':
      return `Rune of ${power}`;
    case 'weapon':
      return `Prepared ${power}`;
    case 'charm':
      return `Charm of ${power}`;
  }
}

export function iconForMinorMagicForm(form: MinorMagicForm): string {
  return FORM_ICONS[form] ?? FORM_ICONS.charm;
}

export function actorMasteryRank(actor: { system?: { mastery?: { rank?: unknown } } }): number {
  return Math.max(1, Math.floor(Number(actor?.system?.mastery?.rank) || 1));
}

export function minorMagicLimit(actor: { system?: { mastery?: { rank?: unknown } } }): number {
  return actorMasteryRank(actor);
}

/** Item/Artifact-granted Actives stored in Minor Magic never exceed this Power Level. */
export const MINOR_MAGIC_MAX_POWER_LEVEL = 10;
/** Artifact Level 4–6 band — the PL10 profile. Higher artifact levels cap here. */
export const MINOR_MAGIC_MAX_ARTIFACT_LEVEL = 6;

export function artifactLevelForMinorMagicCap(currentLevel: number): number {
  const l = Math.max(1, Math.min(10, Math.floor(Number(currentLevel) || 1)));
  return Math.min(l, MINOR_MAGIC_MAX_ARTIFACT_LEVEL);
}

/** Artifact L1–3 → PL 4, L4–6 → PL 10, L7+ → PL 16. */
export function powerLevelForArtifactLevel(level: number): number {
  const l = Math.max(1, Math.min(10, Math.floor(Number(level) || 1)));
  if (l <= 3) return 4;
  if (l <= 6) return 10;
  return 16;
}

export function capPowerLevelForMinorMagic(
  level: number,
  opts?: { fromArtifact?: boolean; artifactLevel?: number },
): number {
  if (opts?.fromArtifact) {
    const artLevel = artifactLevelForMinorMagicCap(opts.artifactLevel ?? level);
    return powerLevelForArtifactLevel(artLevel);
  }
  return Math.min(MINOR_MAGIC_MAX_POWER_LEVEL, Math.max(1, Math.floor(Number(level) || 1)));
}

function readSourceFlag(item: {
  system?: Record<string, unknown>;
  getFlag?: (scope: string, key: string) => unknown;
}): string {
  const sys = item.system || {};
  const fromSys = String(sys.source || sys.grantedBy || '').toLowerCase();
  if (fromSys) return fromSys;
  try {
    return String(item.getFlag?.('mastery-system', 'source') || '').toLowerCase();
  } catch {
    return '';
  }
}

function isArtifactSourcedPower(item: {
  system?: Record<string, unknown>;
  getFlag?: (scope: string, key: string) => unknown;
}): boolean {
  const sys = item.system || {};
  if (sys.fromArtifact === true) return true;
  return readSourceFlag(item) === 'artifact';
}

function isItemOrArtifactGrantedPower(item: {
  system?: Record<string, unknown>;
  getFlag?: (scope: string, key: string) => unknown;
}): boolean {
  if (isArtifactSourcedPower(item)) return true;
  const source = readSourceFlag(item);
  return source === 'item' || source === 'artifact';
}

function isBlockedSourcePower(item: {
  system?: Record<string, unknown>;
  getFlag?: (scope: string, key: string) => unknown;
}): boolean {
  const sys = item.system || {};
  /* Character-owned Actives and equipped Item/Artifact Actives are eligible.
   * Powers belonging only to another creature are not. Artifact Functions are
   * never stored — they are not Active Powers. */
  if (isItemOrArtifactGrantedPower(item)) return false;
  if (sys.granted === true || sys.temporary === true) return true;
  const source = readSourceFlag(item);
  if (['granted', 'buff', 'temporary', 'summon'].includes(source)) return true;
  try {
    const flag = item.getFlag?.('mastery-system', 'granted') ?? item.getFlag?.('mastery-system', 'temporary');
    if (flag === true) return true;
  } catch {
    /* ignore */
  }
  return false;
}

/**
 * PG "Creating Minor Magic Items": the stored Active Power must have an
 * Instant duration — no persistent zones, barriers, constructs, images, or
 * other ongoing effects.
 */
export function isInstantDurationPower(item: { system?: any }): boolean {
  const row = readLevelRow(item);
  const kind = row?.duration?.kind;
  if (kind) return kind === 'instant';
  const raw = String(item.system?.duration || '').trim().toLowerCase();
  if (!raw || raw === '—' || raw === '-' || raw === 'instant') return true;
  return false;
}

export function isEligibleMinorMagicPower(item: {
  type?: string;
  system?: Record<string, unknown>;
  getFlag?: (scope: string, key: string) => unknown;
}): boolean {
  if (item?.type !== 'power') return false;
  if (resolvePowerCategoryFromItem(item as { system?: { category?: any; powerType?: string } }) !== 'active') {
    return false;
  }
  if (isBlockedSourcePower(item)) return false;
  if (!isInstantDurationPower(item as { system?: any })) return false;
  return true;
}

function isActiveProgressionRowType(rowType: string): boolean {
  const t = String(rowType || '').trim().toLowerCase();
  if (!t) return false;
  if (t.includes('reaction') || t.includes('movement')) return false;
  if (t.includes('active buff') || t.includes('active-buff') || (t.includes('buff') && !t.includes('debuff'))) {
    return false;
  }
  if (t.includes('stone') || t.includes('support') || t.includes('passive') || t.includes('ultimate')) {
    return false;
  }
  if (
    t.startsWith('active') ||
    t.includes('aoe') ||
    t.includes('attack') ||
    t.includes('zone') ||
    t.includes('barrier') ||
    t.includes('damage') ||
    t === 'melee' ||
    t === 'ranged' ||
    t.startsWith('melee ') ||
    t.startsWith('ranged ')
  ) {
    return true;
  }
  return false;
}

function synthesizeMinorMagicPowerFromRow(
  artifact: { id?: string; name?: string },
  row: {
    level?: number;
    name?: string;
    type?: string;
    effect?: string;
    range?: string;
    duration?: string;
    powerTemplateId?: string;
    templateId?: string;
    chosenSpecialKey?: string;
  },
  cappedArtifactLevel: number,
): any {
  const templateId = String(row.powerTemplateId || row.templateId || '');
  const template = templateId ? findTemplateById(templateId) : undefined;
  const pl = powerLevelForArtifactLevel(cappedArtifactLevel);
  const levels = template?.levels ?? {
    [String(pl)]: {
      duration: { kind: 'instant' },
      effect: { text: String(row.effect || '') },
    },
  };
  return {
    id: `artifact:${artifact.id || 'item'}:${row.level || cappedArtifactLevel}:${row.name || 'active'}`,
    type: 'power',
    name: String(row.name || artifact.name || 'Artifact Active'),
    system: {
      category: 'active',
      powerType: 'active',
      fromArtifact: true,
      artifactRowLevel: Number(row.level) || cappedArtifactLevel,
      artifactLevel: cappedArtifactLevel,
      rank: pl,
      level: pl,
      templateId,
      templateName: template?.templateName || row.name || '',
      chosenSpecial: row.chosenSpecialKey ? { key: row.chosenSpecialKey } : undefined,
      duration: String(row.duration || 'Instant'),
      levels,
    },
  };
}

function listArtifactGrantedMinorMagicActives(actor: any): any[] {
  const items = actor?.items ? Array.from(actor.items as Iterable<any>) : [];
  const out: any[] = [];
  for (const item of items) {
    if (item?.type !== 'artifact') continue;
    if (!isArtifactEquippedOnActor(item)) continue;
    if (!artifactPowersUnlocked(actor, item)) continue;
    const sys = item.system || {};
    const currentLevel = Math.max(1, Number(sys.currentLevel ?? sys.level ?? 1) || 1);
    const capLevel = artifactLevelForMinorMagicCap(currentLevel);
    const rows = visibleAbilityRows(
      resolveFullLevelProgression(sys.levelProgression, sys.progressionPicks),
      capLevel,
    );
    for (const row of rows) {
      if (!isActiveProgressionRowType(String(row.type || ''))) continue;
      const synth = synthesizeMinorMagicPowerFromRow(item, row, capLevel);
      if (isEligibleMinorMagicPower(synth)) out.push(synth);
    }
  }
  return out;
}

export function listEligibleMinorMagicPowers(actor: any): any[] {
  const items = actor?.items ? Array.from(actor.items as Iterable<any>) : [];
  const owned = items.filter((it) => it?.type === 'power' && isEligibleMinorMagicPower(it));
  const seen = new Set(owned.map((p) => String(p.id)));
  const merged = [...owned];
  for (const granted of listArtifactGrantedMinorMagicActives(actor)) {
    const id = String(granted.id || '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    merged.push(granted);
  }
  return merged.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
}

export function resolveMinorMagicPower(actor: any, powerId: string): any | null {
  const id = String(powerId || '').trim();
  if (!id) return null;
  return listEligibleMinorMagicPowers(actor).find((p) => String(p.id) === id) ?? null;
}

export function readMinorMagicFlag(item: {
  getFlag?: (scope: string, key: string) => unknown;
  flags?: Record<string, Record<string, unknown>>;
}): MinorMagicItemFlag | null {
  const raw =
    item.getFlag?.('mastery-system', MINOR_MAGIC_FLAG) ??
    item.flags?.['mastery-system']?.[MINOR_MAGIC_FLAG];
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<MinorMagicItemFlag>;
  if (!data.snapshot || !data.form || !data.creatorId) return null;
  return data as MinorMagicItemFlag;
}

export function listMinorMagicItemsOnActor(actor: { items?: Iterable<any> }): any[] {
  const items = actor?.items ? Array.from(actor.items as Iterable<any>) : [];
  return items.filter((it) => !!readMinorMagicFlag(it));
}

function readLevelRowAt(power: { system?: any }, rankInput: number): PowerLevelRow | null {
  const sys = power.system || {};
  const levels = sys.levels;
  if (!levels || typeof levels !== 'object') return null;
  const defRank = getPowerDefinitionRank(rankInput, levels);
  const row = Array.isArray(levels)
    ? levels.find((r: { level?: number }) => Number(r?.level) === defRank)
    : levels[String(defRank)] ?? levels[String(rankInput)];
  return row && typeof row === 'object' ? (row as PowerLevelRow) : null;
}

function readLevelRow(power: { system?: any }): PowerLevelRow | null {
  const sys = power.system || {};
  return readLevelRowAt(power, Math.max(1, Math.floor(Number(sys.rank ?? sys.level ?? 1) || 1)));
}

/**
 * The user's own pool for a stored Power: Casting Attribute for a Spell,
 * otherwise the Martial attack Attribute of the Power's tree; Keep = the
 * user's Mastery Rank. Nothing about the creator is read.
 */
export function userAttackPoolForSnapshot(
  user: { system?: any },
  snapshot: Pick<MinorMagicSnapshot, 'isSpell' | 'castingAttribute' | 'tree'>,
): MinorMagicAttackPool {
  let attribute = 'might';
  if (snapshot.isSpell && snapshot.castingAttribute) {
    attribute = String(snapshot.castingAttribute).toLowerCase();
  } else {
    const fromTree = getAttackAttributeForPowerTreeOrSchool(snapshot.tree);
    if (fromTree) attribute = fromTree;
  }
  const numDice = Math.max(0, Math.floor(Number(user.system?.attributes?.[attribute]?.value) || 0));
  const keepDice = actorMasteryRank(user);
  return { attribute, numDice, keepDice };
}

function snapshotDamage(sys: any, row: PowerLevelRow | null): string {
  const dice = row?.effect?.dice;
  if (typeof dice === 'string' && dice.trim()) return dice.trim();
  const rider = row?.mechanics?.damageRider?.flat;
  if (typeof rider === 'string' && rider.trim()) return rider.replace(/^\+/, '').trim();
  const legacy = sys?.roll?.damage;
  if (typeof legacy === 'string' && legacy.trim()) return legacy.trim();
  return '—';
}

function snapshotHealing(sys: any, row: PowerLevelRow | null): string {
  const heal = row?.mechanics?.healing?.flat;
  if (typeof heal === 'string' && heal.trim()) return heal.trim();
  const legacy = sys?.roll?.healing;
  if (typeof legacy === 'string' && legacy.trim()) return legacy.trim();
  return '—';
}

function snapshotAoeShape(row: PowerLevelRow | null, sys: any): string {
  const shape = row?.aoe?.shape;
  if (shape) return String(shape);
  const raw = String(sys?.aoe || '').toLowerCase();
  if (!raw || raw === '—' || raw === 'none' || raw === 'single') return 'single';
  return 'other';
}

export function snapshotPowerForMinorMagic(
  actor: { id?: string; name?: string; system?: any },
  power: { id?: string; name?: string; system?: any },
): MinorMagicSnapshot {
  const sys = power.system || {};
  const fromArtifact = isItemOrArtifactGrantedPower(power);
  const rawRank = Math.max(1, Math.floor(Number(sys.rank ?? sys.level ?? 1) || 1));
  const artifactLevel = Number(sys.artifactLevel ?? sys.artifactRowLevel ?? 0) || rawRank;
  const powerLevel = capPowerLevelForMinorMagic(rawRank, { fromArtifact, artifactLevel });
  const row = readLevelRowAt(power, powerLevel);
  const definitionRank = getPowerDefinitionRank(powerLevel, sys.levels);
  const specials = (row?.specials || []) as PowerSpecial[];
  const actionCost = String(sys.newCost?.action ?? sys.cost?.action ?? 'attack');
  const aoe = row?.aoe ?? null;
  const targets =
    typeof aoe?.targets === 'number'
      ? aoe.targets
      : aoe?.shape === 'single' || !aoe || aoe.shape === 'none'
        ? 1
        : null;

  return {
    powerId: String(power.id || ''),
    powerName: String(power.name || 'Power'),
    templateId: String(sys.templateId || ''),
    templateName: String(sys.templateName || power.name || ''),
    powerLevel,
    definitionRank,
    category: 'active',
    actionCost,
    isSpell: sys.isSpell === true,
    castingAttribute: String(sys.castingAttribute || ''),
    delivery: sys.isSpell === true ? 'spell' : 'martial',
    tree: String(sys.tree || ''),
    damage: snapshotDamage(sys, row),
    healing: snapshotHealing(sys, row),
    range: row ? renderRange(row.range as RangeSpec | null) : String(sys.range || '—'),
    aoe: row ? renderAoe(row.aoe as AoeSpec | null) : String(sys.aoe || '—'),
    aoeShape: snapshotAoeShape(row, sys),
    targets,
    duration: row ? renderDuration(row.duration) : String(sys.duration || '—'),
    specials: specials.length
      ? renderSpecials(specials)
      : Array.isArray(sys.specials)
        ? sys.specials.join(', ')
        : '—',
    effect: String(row?.effect?.text || sys.effect || ''),
    chosenSpecialKey: String(sys.chosenSpecial?.key || ''),
  };
}

export function formatAttackPool(pool: MinorMagicAttackPool): string {
  const attr = pool.attribute ? pool.attribute.charAt(0).toUpperCase() + pool.attribute.slice(1) : '—';
  return `${pool.numDice}k${pool.keepDice} (${attr})`;
}

export function snapshotIsSpell(snapshot: Pick<MinorMagicSnapshot, 'isSpell' | 'delivery'>): boolean {
  return snapshot.delivery ? snapshot.delivery === 'spell' : snapshot.isSpell === true;
}

export function snapshotSummaryLines(snapshot: MinorMagicSnapshot): string[] {
  const spell = snapshotIsSpell(snapshot);
  const lines = [
    `${snapshot.powerName} · Rank ${snapshot.powerLevel}`,
    `Action: Attack Action of the user`,
    spell
      ? `Spell: user's own Casting Pool + Keep · Spell Base TN 4 × ${snapshot.powerLevel} + Spell Resistance`
      : `Martial: user's own Attack Pool + Keep and weapon`,
    spell
      ? `Damage: ${snapshot.damage}`
      : `Damage: ${snapshot.damage} + user's Weapon Damage Dice`,
  ];
  if (snapshot.healing && snapshot.healing !== '—') lines.push(`Healing: ${snapshot.healing}`);
  lines.push(`Range: ${snapshot.range}`);
  lines.push(`Area: ${snapshot.aoe === '—' ? 'Single Target' : snapshot.aoe}`);
  if (snapshot.specials && snapshot.specials !== '—') lines.push(`Specials: ${snapshot.specials}`);
  return lines;
}

function inventoryRectsForBand(actor: { items?: Iterable<any> }, band: string) {
  const items = actor?.items ? Array.from(actor.items as Iterable<any>) : [];
  return collectInventoryBandRects(items, band, { cols: ZONE_WIDTH_COLS, rows: 9 });
}

export function findInventorySlotForMinorMagic(actor: { items?: Iterable<any> }): {
  band: 'not' | 'enc' | 'heavy';
  x: number;
  y: number;
} | null {
  for (const band of ['not', 'enc', 'heavy'] as const) {
    const pos = findFirstFit(inventoryRectsForBand(actor, band), 1, 1, ZONE_WIDTH_COLS, 9);
    if (pos) return { band, x: pos.x, y: pos.y };
  }
  return null;
}

export function getActorMinorMagicLedger(actor: {
  getFlag?: (scope: string, key: string) => unknown;
}): MinorMagicLedger {
  return normalizeMinorMagicLedger(actor.getFlag?.('mastery-system', MINOR_MAGIC_LEDGER_FLAG));
}

export async function setActorMinorMagicLedger(
  actor: {
    id?: string;
    setFlag?: (scope: string, key: string, value: unknown) => Promise<unknown>;
    update?: (data: Record<string, unknown>) => Promise<unknown>;
  },
  ledger: MinorMagicLedger,
): Promise<void> {
  const { canCurrentUserUpdateDocument } = await import('../combat/combat-permissions.js');
  if (canCurrentUserUpdateDocument(actor)) {
    if (typeof actor.setFlag === 'function') {
      await actor.setFlag('mastery-system', MINOR_MAGIC_LEDGER_FLAG, ledger);
      return;
    }
    await actor.update?.({ [`flags.mastery-system.${MINOR_MAGIC_LEDGER_FLAG}`]: ledger });
    return;
  }
  const { updateActorViaGm } = await import('../combat/gm-relay.js');
  await updateActorViaGm(actor, {
    [`flags.mastery-system.${MINOR_MAGIC_LEDGER_FLAG}`]: ledger,
  });
}

export const MINOR_MAGIC_REST_REQUIRED =
  'Create or replace Minor Magic Items only during a Safe Haven Rest.';

function canCreateMinorMagic(actor: any, power: any, form: MinorMagicForm): string | null {
  if (!canManageMinorMagic(actor)) return MINOR_MAGIC_REST_REQUIRED;
  if (!isEligibleMinorMagicPower(power)) {
    return 'Only one of your own Active Powers (including equipped Item/Artifact Actives) with an Instant duration can be stored — no Artifact Functions, Buffs, Passives, Reactions, Movement Powers, or ongoing effects.';
  }
  if (!isMinorMagicForm(form)) return 'Choose a form for the item.';
  const ledger = getActorMinorMagicLedger(actor);
  if (countHeldMinorMagicItems(ledger) >= minorMagicLimit(actor)) {
    return `You may maintain ${minorMagicLimit(actor)} Minor Magic Item(s) (Mastery Rank). Empty places fill only during a Safe Haven Rest.`;
  }
  if (!findInventorySlotForMinorMagic(actor)) {
    return 'No space in inventory for a 1×1 item.';
  }
  return null;
}

export function validateCreateMinorMagic(
  actor: any,
  power: any,
  form: MinorMagicForm,
): string | null {
  return canCreateMinorMagic(actor, power, form);
}

function itemDescription(form: MinorMagicForm, snapshot: MinorMagicSnapshot): string {
  const formLabel = minorMagicFormLabel(form);
  return [
    `Minor Magic Item (${formLabel}). Stores one use of ${snapshot.powerName}.`,
    ...snapshotSummaryLines(snapshot),
    'The form is flavor only. A grenade does not become an Area Power. Only the raw Power is stored — the user rolls their own pool and Keep. Cannot be prepared as a Trap.',
  ].join('\n');
}

export async function createMinorMagicItem(
  actor: any,
  opts: { powerId: string; form: MinorMagicForm; name?: string },
): Promise<{ ok: true; item: any } | { ok: false; error: string }> {
  const power = resolveMinorMagicPower(actor, opts.powerId);
  if (!power) return { ok: false, error: 'Choose an Active Power to store.' };
  const err = canCreateMinorMagic(actor, power, opts.form);
  if (err) return { ok: false, error: err };

  const slot = findInventorySlotForMinorMagic(actor);
  if (!slot) return { ok: false, error: 'No space in inventory for a 1×1 item.' };

  const snapshot = snapshotPowerForMinorMagic(actor, power);
  const name = String(opts.name || '').trim() || defaultMinorMagicName(opts.form, snapshot.powerName);
  const instanceId = newMinorMagicInstanceId();
  const flag: MinorMagicItemFlag = {
    creatorId: String(actor.id || ''),
    creatorName: String(actor.name || ''),
    instanceId,
    form: opts.form,
    snapshot,
  };

  const [created] = await actor.createEmbeddedDocuments('Item', [
    {
      name,
      type: 'gear',
      img: iconForMinorMagicForm(opts.form),
      system: {
        description: itemDescription(opts.form, snapshot),
        inventorySize: '1x1',
        quantity: 1,
        equipped: false,
        weight: 0,
        specials: [],
        baseDamage: '',
        consumable: true,
      },
      flags: {
        'mastery-system': {
          [MINOR_MAGIC_FLAG]: flag,
          equipment: {
            container: 'inventory',
            band: slot.band,
            grid: { x: slot.x, y: slot.y },
          },
        },
      },
    },
  ]);

  if (!created?.id) return { ok: false, error: 'Could not create the item.' };

  const ledger = applyCreateToLedger(
    getActorMinorMagicLedger(actor),
    instanceId,
    name,
    String(actor.id || ''),
  );
  await setActorMinorMagicLedger(actor, ledger);

  return { ok: true, item: created };
}

async function releaseOnCreator(creator: any, ledgerKey: string): Promise<boolean> {
  const next = applyReleaseToLedger(getActorMinorMagicLedger(creator), ledgerKey);
  if (!next) return false;
  await setActorMinorMagicLedger(creator, next);
  return true;
}

export function isMinorMagicCreatedBy(
  flag: Pick<MinorMagicItemFlag, 'creatorId'> | null | undefined,
  actorId?: string,
): boolean {
  const creator = String(flag?.creatorId || '').trim();
  const id = String(actorId || '').trim();
  return !!creator && !!id && creator === id;
}

export function canGiveBackMinorMagic(actor: { id?: string }, item: any): boolean {
  const flag = readMinorMagicFlag(item);
  if (!flag) return false;
  return !isMinorMagicCreatedBy(flag, actor?.id);
}

export function listMinorMagicGiveTargets(excludeActorId?: string): any[] {
  const skip = String(excludeActorId || '').trim();
  const actors = (globalThis as any).game?.actors;
  const list = actors && typeof actors[Symbol.iterator] === 'function' ? Array.from(actors) : [];
  return list.filter((a: any) => {
    if (!a || String(a.id || '') === skip) return false;
    return isPlayerCharacterActor(a);
  });
}

export async function resolveMinorMagicCreator(
  flag: MinorMagicItemFlag,
  fallback?: any,
): Promise<any> {
  if (fallback?.id && String(fallback.id) === flag.creatorId) return fallback;
  const fromWorld = (globalThis as any).game?.actors?.get?.(flag.creatorId);
  return fromWorld || fallback || null;
}

async function noteMinorMagicHolder(
  flag: MinorMagicItemFlag,
  itemId: string | undefined,
  holderActorId: string,
): Promise<void> {
  const creator = await resolveMinorMagicCreator(flag);
  if (!creator) return;
  const key = ledgerKeyForMinorMagic(flag, itemId);
  if (!key) return;
  const next = applyHolderToLedger(
    getActorMinorMagicLedger(creator),
    key,
    String(holderActorId || ''),
  );
  await setActorMinorMagicLedger(creator, next);
}

export function resolveActorName(actorId?: string): string {
  const id = String(actorId || '').trim();
  if (!id) return '';
  const actor = (globalThis as any).game?.actors?.get?.(id);
  return String(actor?.name || '').trim();
}

/** Find a live Minor Magic Item by stable instance id across world actors. */
export function findMinorMagicItemByLedgerKey(
  ledgerKey: string,
): { actor: any; item: any } | null {
  const key = String(ledgerKey || '').trim();
  if (!key) return null;
  const actors = (globalThis as any).game?.actors;
  const list: any[] =
    actors && typeof actors[Symbol.iterator] === 'function' ? Array.from(actors) : [];
  for (const actor of list) {
    for (const item of listMinorMagicItemsOnActor(actor)) {
      const flag = readMinorMagicFlag(item);
      if (ledgerKeyForMinorMagic(flag, item.id) === key) {
        return { actor, item };
      }
    }
  }
  return null;
}

export async function giveMinorMagicItemToActor(
  sourceActor: any,
  item: any,
  targetActor: any,
): Promise<{ ok: true; item: any } | { ok: false; error: string }> {
  const flag = readMinorMagicFlag(item);
  if (!item || !flag) return { ok: false, error: 'Not a Minor Magic Item.' };
  if (!targetActor) return { ok: false, error: 'Choose who receives the item.' };
  if (sourceActor?.id && String(sourceActor.id) === String(targetActor.id)) {
    return { ok: false, error: 'That character already has this item.' };
  }
  const slot = findInventorySlotForMinorMagic(targetActor);
  if (!slot) {
    return {
      ok: false,
      error: `${String(targetActor.name || 'That character')} has no inventory space for a 1×1 item.`,
    };
  }
  const instanceKey = ledgerKeyForMinorMagic(flag, item.id);
  const { transferConsumableToActor } = await import('./consumable-slots.js');
  const moved = await transferConsumableToActor(targetActor, item);
  if (!moved) {
    return {
      ok: false,
      error: `Could not give ${item.name} to ${targetActor.name}. A GM must be connected so players can hand items to each other.`,
    };
  }
  try {
    const { canCurrentUserUpdateDocument } = await import('../combat/combat-permissions.js');
    const equipment = {
      container: 'inventory',
      band: slot.band,
      grid: { x: slot.x, y: slot.y },
    };
    if (canCurrentUserUpdateDocument(moved)) {
      await moved.update?.({ 'flags.mastery-system.equipment': equipment });
    } else {
      const { requestGmUpdateEmbeddedItem } = await import('../combat/gm-relay.js');
      await requestGmUpdateEmbeddedItem({
        actorId: String(targetActor.id || ''),
        itemId: String(moved.id || ''),
        update: { 'flags.mastery-system.equipment': equipment },
      });
    }
  } catch {
    /* item is on the other sheet even if the grid stamp fails */
  }
  await noteMinorMagicHolder(flag, instanceKey || moved.id, String(targetActor.id || ''));
  return { ok: true, item: moved };
}

export async function returnMinorMagicItemToCreator(
  holder: any,
  item: any,
): Promise<{ ok: true; item: any; creator: any } | { ok: false; error: string }> {
  const flag = readMinorMagicFlag(item);
  if (!flag) return { ok: false, error: 'Not a Minor Magic Item.' };
  if (isMinorMagicCreatedBy(flag, holder?.id)) {
    return { ok: false, error: 'This item is already with its creator.' };
  }
  const creator = await resolveMinorMagicCreator(flag);
  if (!creator || String(creator.id || '') === String(holder?.id || '')) {
    return { ok: false, error: 'The creator is not available.' };
  }
  const given = await giveMinorMagicItemToActor(holder, item, creator);
  if (!given.ok) return given;
  return { ok: true, item: given.item, creator };
}

export async function releaseMinorMagicItem(
  actor: any,
  item: any,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const flag = readMinorMagicFlag(item);
  if (!flag) return { ok: false, error: 'Not a Minor Magic Item.' };
  if (flag.released) return { ok: true };
  const creator = await resolveMinorMagicCreator(flag, actor);
  await releaseOnCreator(creator, ledgerKeyForMinorMagic(flag, item.id));
  try {
    await item.update?.({ 'flags.mastery-system.minorMagic.released': true });
  } catch {
    /* item may already be deleting */
  }
  return { ok: true };
}

export async function consumeMinorMagicItem(
  actor: any,
  item: any,
  _mode: 'use' | 'dismiss' = 'use',
): Promise<{ ok: true; flag: MinorMagicItemFlag } | { ok: false; error: string }> {
  const flag = readMinorMagicFlag(item);
  if (!flag) return { ok: false, error: 'Not a Minor Magic Item.' };
  const released = await releaseMinorMagicItem(actor, item);
  if (!released.ok) return released;
  if (item.id && actor.items?.get?.(item.id)) {
    await actor.deleteEmbeddedDocuments('Item', [item.id]);
  }
  return { ok: true, flag };
}

export function buildMinorMagicChatHtml(
  itemName: string,
  flag: MinorMagicItemFlag,
  mode: 'use' | 'dismiss',
): string {
  const formLabel = minorMagicFormLabel(flag.form);
  const lines = snapshotSummaryLines(flag.snapshot)
    .map((line) => `<li>${line}</li>`)
    .join('');
  if (mode === 'dismiss') {
    return `<div class="minor-magic-chat"><h4>Dismissed ${itemName}</h4><p>The ${formLabel} loses its magic and no longer counts against the creator’s limit. An empty place can only be filled during a Safe Haven Rest.</p></div>`;
  }
  return `
    <div class="minor-magic-chat">
      <h4>Used ${itemName}</h4>
      <p>${formLabel} — stored ${flag.snapshot.powerName} (creator: ${flag.creatorName || 'unknown'}).</p>
      <ul>${lines}</ul>
      <p><em>The item is spent and no longer counts against the creator’s limit. An empty place can only be filled during a Safe Haven Rest.</em></p>
    </div>
  `;
}

/** True when the stored Power resolves via an attack roll. */
function snapshotRequiresAttack(snapshot: MinorMagicSnapshot): boolean {
  const dmg = String(snapshot.damage || '').trim();
  const specials = String(snapshot.specials || '').trim();
  return (!!dmg && dmg !== '—') || (!!specials && specials !== '—');
}

/**
 * Out-of-combat use (PG "Using Minor Magic Items"): the user rolls their own
 * Attack / Casting Pool with their own Keep — never an automatic hit. In
 * combat the radial attack pipeline resolves the item instead.
 */
export async function resolveMinorMagicSnapshot(
  actor: any,
  itemName: string,
  flag: MinorMagicItemFlag,
): Promise<void> {
  const g = globalThis as any;
  const RollCls = g.Roll;
  const ChatMessage = g.ChatMessage;
  if (!RollCls || !ChatMessage?.create) return;

  const snapshot = flag.snapshot;
  const spell = snapshotIsSpell(snapshot);
  const rolls: any[] = [];
  const parts: string[] = [];

  if (snapshotRequiresAttack(snapshot)) {
    const pool = userAttackPoolForSnapshot(actor, snapshot);
    if (pool.numDice > 0) {
      const keep = Math.max(1, Math.min(pool.keepDice, pool.numDice));
      const attackRoll = new RollCls(`${pool.numDice}d8kh${keep}`);
      await attackRoll.evaluate();
      rolls.push(attackRoll);
      const tn = spell
        ? `Spell Base TN ${4 * snapshot.powerLevel} + Spell Resistance`
        : `the target's Evade`;
      parts.push(
        `<p><strong>${spell ? 'Cast' : 'Attack'}:</strong> ${formatAttackPool(pool)} → <strong>${attackRoll.total}</strong> ` +
          `(your own pool; compare vs ${tn} — no auto-hit).</p>`,
      );
    }
  }

  const dmg = String(snapshot.damage || '').trim();
  if (dmg && dmg !== '—' && /\dd8/i.test(dmg)) {
    const dmgRoll = new RollCls(dmg.replace(/^\+/, ''));
    await dmgRoll.evaluate();
    rolls.push(dmgRoll);
    parts.push(
      `<p><strong>Power Damage (on hit):</strong> ${dmg} → <strong>${dmgRoll.total}</strong>` +
        `${spell ? '' : ' — add your Weapon Damage Dice and Weapon Specials'}.</p>`,
    );
  }
  const heal = String(snapshot.healing || '').trim();
  if (heal && heal !== '—' && /\dd8/i.test(heal)) {
    const healRoll = new RollCls(heal.replace(/^\+/, ''));
    await healRoll.evaluate();
    rolls.push(healRoll);
    parts.push(`<p><strong>Healing:</strong> ${heal} → <strong>${healRoll.total}</strong></p>`);
  }
  if (snapshot.specials && snapshot.specials !== '—') {
    parts.push(`<p><strong>Specials (on hit):</strong> ${snapshot.specials}</p>`);
  }
  if (parts.length === 0) {
    parts.push(`<p>${snapshot.effect || 'The stored effect resolves as written.'}</p>`);
  }

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker?.({ actor }) ?? {},
    rolls,
    content: `
      <div class="minor-magic-chat">
        <h4>Resolving: ${itemName}</h4>
        ${parts.join('')}
      </div>
    `,
  });
}

/**
 * Spend the item. `resolve: false` when the combat attack pipeline already
 * rolled it (radial consumable attack).
 */
export async function useMinorMagicItem(
  actor: any,
  item: any,
  opts?: { resolve?: boolean },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const itemName = String(item.name || 'Minor Magic Item');
  const result = await consumeMinorMagicItem(actor, item, 'use');
  if (!result.ok) return result;
  const ChatMessage = (globalThis as any).ChatMessage;
  if (ChatMessage?.create) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker?.({ actor }) ?? {},
      content: buildMinorMagicChatHtml(itemName, result.flag, 'use'),
    });
  }
  if (opts?.resolve !== false) {
    try {
      await resolveMinorMagicSnapshot(actor, itemName, result.flag);
    } catch (err) {
      console.warn('Mastery System | Minor Magic resolution failed', err);
    }
  }
  return { ok: true };
}

async function deleteMinorMagicItemDocument(holder: any, item: any): Promise<boolean> {
  if (!holder?.deleteEmbeddedDocuments || !item?.id) return false;
  const { canCurrentUserUpdateDocument } = await import('../combat/combat-permissions.js');
  if (canCurrentUserUpdateDocument(holder)) {
    await holder.deleteEmbeddedDocuments('Item', [item.id]);
    return true;
  }
  const { requestGmDeleteEmbeddedItem } = await import('../combat/gm-relay.js');
  return requestGmDeleteEmbeddedItem({
    actorId: String(holder.id || ''),
    itemId: String(item.id || ''),
  });
}

export async function dismissMinorMagicItem(
  actor: any,
  item: any,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const flag = readMinorMagicFlag(item);
  if (!flag) return { ok: false, error: 'Not a Minor Magic Item.' };
  if (!isMinorMagicCreatedBy(flag, actor?.id)) {
    return { ok: false, error: 'Only the creator can shatter this Minor Magic Item.' };
  }
  // Creator may shatter even when someone else holds it (remote dismiss).
  if (item.parent && String(item.parent.id || '') !== String(actor.id || '')) {
    const itemName = String(item.name || 'Minor Magic Item');
    const deleted = await deleteMinorMagicItemDocument(item.parent, item);
    if (!deleted) {
      return {
        ok: false,
        error: 'Could not shatter that item. A GM must be connected.',
      };
    }
    await releaseOnCreator(actor, ledgerKeyForMinorMagic(flag, item.id));
    const ChatMessage = (globalThis as any).ChatMessage;
    if (ChatMessage?.create) {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker?.({ actor }) ?? {},
        content: buildMinorMagicChatHtml(itemName, flag, 'dismiss'),
      });
    }
    return { ok: true };
  }
  const result = await consumeMinorMagicItem(actor, item, 'dismiss');
  if (!result.ok) return result;
  const ChatMessage = (globalThis as any).ChatMessage;
  if (ChatMessage?.create) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker?.({ actor }) ?? {},
      content: buildMinorMagicChatHtml(item.name, result.flag, 'dismiss'),
    });
  }
  return { ok: true };
}

/** Shatter a charge by ledger key — works for items you carry or gave away. */
export async function dismissMinorMagicByLedgerKey(
  creator: any,
  ledgerKey: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = String(ledgerKey || '').trim();
  if (!creator || !key) return { ok: false, error: 'Nothing to dismiss.' };
  const local = listMinorMagicItemsOnActor(creator).find((it) => {
    const flag = readMinorMagicFlag(it);
    return ledgerKeyForMinorMagic(flag, it.id) === key;
  });
  if (local) return dismissMinorMagicItem(creator, local);

  const found = findMinorMagicItemByLedgerKey(key);
  if (found) {
    const flag = readMinorMagicFlag(found.item);
    if (!flag || !isMinorMagicCreatedBy(flag, creator?.id)) {
      return { ok: false, error: 'Only the creator can shatter this Minor Magic Item.' };
    }
    return dismissMinorMagicItem(creator, found.item);
  }

  // Holder not visible locally — still free the creator slot and ask GM to delete if known.
  const ledger = getActorMinorMagicLedger(creator);
  if (!ledger.itemIds.includes(key)) {
    return { ok: false, error: 'That Minor Magic Item is no longer on your limit.' };
  }
  const holderId = String(ledger.holders?.[key] || '').trim();
  if (holderId && holderId !== String(creator.id || '')) {
    const { requestGmDeleteMinorMagicByKey } = await import('../combat/gm-relay.js');
    const deleted = await requestGmDeleteMinorMagicByKey({
      creatorId: String(creator.id || ''),
      ledgerKey: key,
      holderActorId: holderId,
    });
    if (!deleted) {
      return {
        ok: false,
        error: 'Could not shatter that item. A GM must be connected.',
      };
    }
  }
  await releaseOnCreator(creator, key);
  const ChatMessage = (globalThis as any).ChatMessage;
  const label = ledger.labels?.[key] || 'Minor Magic Item';
  if (ChatMessage?.create) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker?.({ actor: creator }) ?? {},
      content: `<div class="minor-magic-chat"><h4>Dismissed: ${label}</h4><p>The charge shattered and no longer counts against your Minor Magic limit.</p></div>`,
    });
  }
  return { ok: true };
}

export async function onMinorMagicItemDeleted(
  item: any,
  options?: Record<string, unknown> | null,
): Promise<void> {
  const flag = readMinorMagicFlag(item);
  if (!flag || !shouldReleaseMinorMagicOnDelete(flag, options)) return;
  const parent = item.parent;
  const creator = await resolveMinorMagicCreator(flag, parent);
  if (!creator) return;
  await releaseOnCreator(creator, ledgerKeyForMinorMagic(flag, item.id));
}

export function minorMagicSheetView(actor: any): {
  limit: number;
  held: number;
  remaining: number;
  givenAway: number;
  canManage: boolean;
  items: Array<{
    id: string;
    name: string;
    formLabel: string;
    powerName: string;
    summary: string;
    actionCost: string;
    givenAway?: boolean;
    received?: boolean;
    canGive?: boolean;
    canGiveBack?: boolean;
    canDismiss?: boolean;
    creatorName?: string;
    holderName?: string;
    locationLabel?: string;
  }>;
} {
  const ledger = getActorMinorMagicLedger(actor);
  const limit = minorMagicLimit(actor);
  const held = countHeldMinorMagicItems(ledger);
  const canManage = canManageMinorMagic(actor);
  const selfId = String(actor?.id || '');
  const localKeys = new Set<string>();
  const items = listMinorMagicItemsOnActor(actor).map((it) => {
    const flag = readMinorMagicFlag(it)!;
    const key = ledgerKeyForMinorMagic(flag, it.id);
    localKeys.add(key);
    const mine = isMinorMagicCreatedBy(flag, actor?.id);
    return {
      id: it.id,
      name: it.name,
      formLabel: minorMagicFormLabel(flag.form),
      powerName: flag.snapshot.powerName,
      summary: snapshotSummaryLines(flag.snapshot).slice(0, 3).join(' · '),
      actionCost: flag.snapshot.actionCost,
      givenAway: false,
      received: !mine,
      canGive: true,
      canGiveBack: !mine,
      canDismiss: mine,
      creatorName: flag.creatorName || '',
      holderName: String(actor?.name || ''),
      locationLabel: mine
        ? 'With you — 1 charge. Shatter anytime to free the slot.'
        : `From ${flag.creatorName || 'creator'} — Give Back so they can hand it out again.`,
    };
  });
  for (const key of ledger.itemIds) {
    if (localKeys.has(key)) continue;
    const holderId = String(ledger.holders?.[key] || '').trim();
    const holderName =
      resolveActorName(holderId) ||
      (holderId && holderId !== selfId ? 'another character' : '');
    const where = holderName
      ? `With ${holderName}`
      : 'With another character';
    items.push({
      id: key,
      name: ledger.labels?.[key] || 'Minor Magic Item',
      formLabel: 'Given away',
      powerName: '',
      summary: `${where} — still counts as 1 of your ${limit} charges until they use it or you shatter it.`,
      actionCost: '',
      givenAway: true,
      received: false,
      canGive: false,
      canGiveBack: false,
      canDismiss: true,
      creatorName: '',
      holderName,
      locationLabel: `${where}. Shatter anytime to destroy it and free your slot.`,
    });
  }
  return {
    limit,
    held,
    remaining: Math.max(0, limit - held),
    givenAway: Math.max(0, held - localKeys.size),
    canManage,
    items,
  };
}
