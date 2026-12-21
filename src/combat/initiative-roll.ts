/**
 * Initiative Rolling System
 * Determined ONCE at combat start:
 * - Risky (default): Mastery Rank d8 (keep all, 8s explode)
 * - Controlled: fixed max(Agility Pool, Wits Pool), no MR multiplier
 * Then apply flat Initiative modifiers once (equipment, Passives, Wits scaling,
 * Stone Boost, manual). Score persists until spent (Initiative Exchange →
 * Colorless Stones) or another rule changes it.
 */

export type InitiativeMethod = 'risky' | 'controlled';

import { attributeScalingEnabled } from '../utils/calculations.js';
import { masteryRoll } from '../dice/roll-handler.js';
import { getRoundState } from './action-economy.js';
import { getEquippedEquipmentInitiativeModifier } from '../utils/equipment-modifiers.js';
import { readManualAdjustments } from '../utils/manual-adjustments.js';
import {
  formatNpcInitiativeSigned,
  getNpcInitiativeModifier,
} from '../utils/npc-initiative.js';
import { requestSetCombatantInitiative } from './gm-relay.js';
import { readSurpriseOrderIds } from './surprise-order.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';

/** Controlled Initiative is available from Mastery Rank 3. */
export const CONTROLLED_INITIATIVE_MIN_MR = 3;

function getMasteryRank(actor: any): number {
  return getRulesMasteryRank(actor);
}

export function controlledInitiativeAvailable(masteryRank: number): boolean {
  return Math.max(0, Math.floor(Number(masteryRank) || 0)) >= CONTROLLED_INITIATIVE_MIN_MR;
}

/**
 * Initiative roll breakdown (pre–Initiative Exchange).
 */
export interface InitiativeRollBreakdown {
  /** Risky: sum of Mastery Rank d8. Controlled: fixed Agility/Wits max (before mods). */
  diceTotal: number;
  /** Base + flat modifiers — the score Initiative Exchange converts from. */
  totalInitiative: number;
  /** Flat modifier from equipped armor, shield, and weapon (e.g. Heavy). */
  equipmentInitiativeModifier: number;
  masteryRank: number;
  /** Method used for this determination. */
  method: InitiativeMethod;
  /** Present after a local roll; omitted when the shop opens over the socket. */
  rollResult?: any;
}

/** Controlled base: higher of Agility Pool and Wits Pool (no MR multiplier). */
export function controlledInitiativeBase(actor: any): number {
  const agi = Math.max(0, Math.floor(Number(actor?.system?.attributes?.agility?.value) || 0));
  const wits = Math.max(0, Math.floor(Number(actor?.system?.attributes?.wits?.value) || 0));
  return Math.max(agi, wits);
}

export function normalizeInitiativeMethod(raw: unknown): InitiativeMethod {
  return String(raw || '').toLowerCase() === 'controlled' ? 'controlled' : 'risky';
}

export const INITIATIVE_ROLLED_FLAG = 'initiativeRolledFor';
const initiativeRollInFlight = new Set<string>();

/** True when this combatant already kept an initiative total for this combat round. */
export function initiativeRollAlreadyRecorded(
  flag: { combatId?: string; round?: number; total?: number } | null | undefined,
  combatId: string | null | undefined,
  round: number,
): boolean {
  if (!flag || !combatId) return false;
  if (String(flag.combatId) !== String(combatId)) return false;
  if (Number(flag.round) !== Number(round)) return false;
  return Number.isFinite(Number(flag.total));
}

/**
 * Player characters roll from the Initiative line in Stone Powers, not when
 * the dialog opens. A stored total for this combat counts as already rolled,
 * even on a later round. Foundry's seeded 0 does not.
 */
export function pcNeedsManualInitiativeRoll(input: {
  actorType?: string;
  surprised?: boolean;
  combatId?: string | null;
  recordedCombatId?: string | null;
  recordedTotal?: number | null;
  initiative?: number | null;
  combatantHasRecordedValue?: boolean;
}): boolean {
  if (input.actorType !== 'character') return false;
  if (input.surprised) return false;
  if (!input.combatId) return false;
  if (
    input.recordedCombatId &&
    String(input.recordedCombatId) === String(input.combatId) &&
    Number.isFinite(Number(input.recordedTotal))
  ) {
    return false;
  }
  if (input.initiative == null) return true;
  if (Number(input.initiative) === 0 && !input.combatantHasRecordedValue) return true;
  return false;
}

export function formatSignedInitiativeModifier(n: number): string {
  const v = Math.floor(Number(n) || 0);
  return v > 0 ? `+${v}` : String(v);
}

export function formatInitiativeDiceRollLine(
  diceTotal: number,
  method: InitiativeMethod = 'risky',
): string {
  const n = Math.floor(Number(diceTotal) || 0);
  if (method === 'controlled') return `Controlled Initiative base was ${n}.`;
  return `Initiative Dice Roll was ${n}.`;
}

export function formatInitiativeArmorPenaltyLine(equipmentModifier: number): string {
  return `Armor Penalty ${formatSignedInitiativeModifier(equipmentModifier)}.`;
}

/** English toast / fallback after the player has rolled. */
export function formatInitiativeExchangeSummary(input: {
  diceTotal: number | null;
  initiative: number;
}): string {
  const initiative = Math.floor(Number(input.initiative) || 0);
  const dice = input.diceTotal == null ? null : Math.floor(Number(input.diceTotal));
  if (dice != null && dice !== initiative) {
    return `${formatInitiativeDiceRollLine(dice)} Initiative is now ${initiative}.`;
  }
  return formatInitiativeDiceRollLine(dice ?? initiative);
}

/** Drop the stored roll so the Initiative button shows again. Does not roll. */
export async function releasePcInitiativeRoll(actor: any, combatant: any): Promise<void> {
  const actors = [actor, combatant?.actor].filter(Boolean);
  const seen = new Set<string>();
  for (const candidate of actors) {
    const id = String(candidate?.id ?? '');
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);
    try {
      await candidate.unsetFlag?.('mastery-system', INITIATIVE_ROLLED_FLAG);
    } catch {
      /* best-effort */
    }
  }
  if (!combatant) return;
  try {
    await combatant.update?.({ initiative: null });
  } catch {
    /* best-effort */
  }
  try {
    await combatant.unsetFlag?.('mastery-system', 'msInitiativeValue');
  } catch {
    /* best-effort */
  }
  try {
    await combatant.unsetFlag?.('mastery-system', 'pendingInitiativeShop');
  } catch {
    /* best-effort */
  }
}

async function writeCombatantInitiative(
  combatant: any,
  initiative: number,
  flags: Record<string, unknown>,
): Promise<void> {
  const game = (globalThis as any).game;
  const canWrite =
    !!game?.user?.isGM ||
    (typeof combatant?.canUserModify === 'function' && combatant.canUserModify(game?.user, 'update'));
  if (canWrite) {
    await combatant.update({ initiative });
    for (const [key, value] of Object.entries(flags)) {
      if (value == null) await combatant.unsetFlag?.('mastery-system', key);
      else await combatant.setFlag?.('mastery-system', key, value);
    }
    return;
  }
  await requestSetCombatantInitiative(combatant, initiative, flags);
}

/**
 * Determine initiative for one combatant (Risky roll or Controlled fixed base)
 * plus flat modifiers. No Skill Points are spent.
 */
export async function rollInitiativeForCombatant(
  combatant: Combatant,
  opts?: { method?: InitiativeMethod },
): Promise<InitiativeRollBreakdown> {
  const actor = combatant.actor;
  let method = normalizeInitiativeMethod(opts?.method);
  if (!actor) {
    console.error('Mastery System | Cannot roll initiative: combatant has no actor');
    return {
      diceTotal: 0,
      totalInitiative: 0,
      equipmentInitiativeModifier: 0,
      masteryRank: 2,
      method: 'risky',
      rollResult: null
    };
  }
  const requestedControlled = method === 'controlled';
  if (requestedControlled && !controlledInitiativeAvailable(getMasteryRank(actor))) {
    method = 'risky';
    (globalThis as any).ui?.notifications?.warn?.(
      `Controlled Initiative requires Mastery Rank ${CONTROLLED_INITIATIVE_MIN_MR}+. Rolling Risky instead.`,
    );
  }

  const gameAny = (globalThis as any).game;
  const combat = gameAny?.combat;
  const combatId = combat?.id ? String(combat.id) : '';
  const round = Math.max(1, Number(combat?.round) || 1);
  const flightKey = String((combatant as { id?: string }).id || (actor as { id?: string }).id || '');
  const prior = (actor as any).getFlag?.('mastery-system', INITIATIVE_ROLLED_FLAG) as
    | {
        combatId?: string;
        round?: number;
        total?: number;
        diceTotal?: number;
        masteryRank?: number;
        method?: InitiativeMethod;
      }
    | null
    | undefined;
  if (initiativeRollAlreadyRecorded(prior, combatId, round)) {
    const kept = Number(prior?.total);
    if ((combatant.initiative == null || combatant.initiative === undefined) && Number.isFinite(kept)) {
      await writeCombatantInitiative(combatant, kept, {
        msInitiativeValue: kept,
        msInitialInitiativeScore: kept,
      });
    }
    return {
      diceTotal: Number(prior?.diceTotal) || 0,
      totalInitiative: Number.isFinite(kept) ? kept : 0,
      equipmentInitiativeModifier: 0,
      masteryRank: Number(prior?.masteryRank) || getMasteryRank(actor),
      method: normalizeInitiativeMethod(prior?.method),
      rollResult: null,
    };
  }
  if (flightKey && initiativeRollInFlight.has(flightKey)) {
    return {
      diceTotal: 0,
      totalInitiative: 0,
      equipmentInitiativeModifier: 0,
      masteryRank: getMasteryRank(actor),
      method,
      rollResult: null,
    };
  }
  if (flightKey) initiativeRollInFlight.add(flightKey);
  try {

  const masteryRank = getMasteryRank(actor);
  const equipmentInitiativeModifier = getEquippedEquipmentInitiativeModifier(actor);
  const equipFlavor =
    equipmentInitiativeModifier !== 0
      ? ` · Equipment ${equipmentInitiativeModifier >= 0 ? '+' : ''}${equipmentInitiativeModifier} (armor/shield/weapon)`
      : '';

  // NPC / Summon sheet Ini (−10…+10) — flat on the Initiative base.
  const isNpcLike = actor.type === 'npc' || actor.type === 'summon';
  const npcInitiativeModifier = isNpcLike ? getNpcInitiativeModifier(actor) : 0;
  const npcIniFlavor =
    npcInitiativeModifier !== 0
      ? ` · Sheet Ini ${formatNpcInitiativeSigned(npcInitiativeModifier)}`
      : '';

  // Players Guide attribute scaling (~5969–5973): +floor(Wits/8) initiative.
  // Read from the actor's pre-derived `system.scaling.witsInitiativeBonus` so
  // any rank-up / mid-encounter Wits change is reflected immediately.
  const witsInitBonus = attributeScalingEnabled()
    ? Math.max(
        0,
        Math.floor(Number((actor as any)?.system?.scaling?.witsInitiativeBonus ?? 0) || 0),
      )
    : 0;
  const witsFlavor = witsInitBonus > 0 ? ` · Wits scaling +${witsInitBonus}` : '';

  // Manual Adjustments — character-sheet-authored flat + bonus d8 applied on
  // top of the Initiative base. Controlled ignores bonus dice (no roll).
  const manualAdj = actor.type === 'character' ? readManualAdjustments(actor) : null;
  const manualInitiativeFlat = manualAdj?.combat.initiative ?? 0;
  const passiveInitiativeBonus = Math.max(
    0,
    Math.floor(Number((actor.system as any)?.combat?.initiativeFromMechanics ?? 0) || 0),
  );
  const passiveInitFlavor =
    passiveInitiativeBonus > 0 ? ` · Passive Initiative +${passiveInitiativeBonus}` : '';
  const manualInitiativeDice = Math.max(0, manualAdj?.rolls?.any?.dice ?? 0);
  const initiativeNumDice = Math.max(1, masteryRank + manualInitiativeDice);
  const manualFlavorParts: string[] = [];
  if (method === 'risky' && manualInitiativeDice > 0) {
    manualFlavorParts.push(`+${manualInitiativeDice}d8 Manual Bonus`);
  }
  if (manualInitiativeFlat !== 0) {
    manualFlavorParts.push(
      `${manualInitiativeFlat > 0 ? '+' : ''}${manualInitiativeFlat} Manual Bonus (init)`,
    );
  }
  const manualFlavor = manualFlavorParts.length ? ` · ${manualFlavorParts.join(' · ')}` : '';

  let diceTotal = 0;
  let rollResult: any = null;
  if (method === 'controlled') {
    diceTotal = controlledInitiativeBase(actor);
    const controlledFlavor = `Controlled Initiative (max Agility/Wits = ${diceTotal})${equipFlavor}${witsFlavor}${passiveInitFlavor}${manualFlavor}${npcIniFlavor}`;
    try {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="mastery-initiative-controlled"><strong>${actor.name}</strong>: ${controlledFlavor}</div>`,
        whisper: [],
      } as any);
    } catch {
      /* chat is best-effort */
    }
  } else {
    rollResult = await masteryRoll({
      numDice: initiativeNumDice,
      keepDice: initiativeNumDice,
      skill: 0,
      label: 'Initiative Roll',
      flavor: `${actor.name} · Risky${equipFlavor}${witsFlavor}${passiveInitFlavor}${manualFlavor}${npcIniFlavor}`,
      actorId: actor.id
    });
    diceTotal = rollResult.total;
  }

  const isPc = actor.type === 'character';

  // Wits "Initiative Boost" stone power chosen BEFORE this roll (stone phase
  // precedes the initiative phase): fold it into the score here. The boost is
  // temporary ("this round") — record it so the round-advance pipeline can
  // revert it. A reroll replaces the score, so the flag is replaced (not added).
  let stoneInitiativeBonus = 0;
  try {
    const roundState = getRoundState(actor, (game as any).combat);
    stoneInitiativeBonus = Math.max(
      0,
      Math.floor(Number(roundState?.stoneBonuses?.initiativeBonus ?? 0) || 0),
    );
  } catch {
    /* no round state outside combat */
  }

  // Core: apply bonuses/penalties once, minimum 0.
  const totalInitiative = Math.max(
    0,
    diceTotal +
      equipmentInitiativeModifier +
      manualInitiativeFlat +
      passiveInitiativeBonus +
      witsInitBonus +
      stoneInitiativeBonus +
      npcInitiativeModifier,
  );
  const initiativeFlags: Record<string, unknown> = {
    msInitiativeValue: totalInitiative,
    // Combat-max score for round restore (Exchange / fine-tune never raise this).
    msInitialInitiativeScore: totalInitiative,
    msInitiativeBoostThisRound: stoneInitiativeBonus,
    msInitiativeMethod: method,
    pendingInitiativeShop: isPc
      ? {
          diceTotal,
          totalInitiative,
          equipmentInitiativeModifier,
          masteryRank,
          method,
        }
      : null,
  };
  if (!isPc) initiativeFlags.npcInitiativeRolled = true;
  await writeCombatantInitiative(combatant, totalInitiative, initiativeFlags);
  try {
    await (actor as any).setFlag?.('mastery-system', INITIATIVE_ROLLED_FLAG, {
      combatId,
      round,
      total: totalInitiative,
      diceTotal,
      masteryRank,
      method,
    });
  } catch {
    /* actor flag is best-effort; the in-flight lock still stops this client */
  }
  return {
    diceTotal,
    totalInitiative,
    equipmentInitiativeModifier,
    masteryRank,
    method,
    rollResult
  };
  } finally {
    if (flightKey) initiativeRollInFlight.delete(flightKey);
  }
}

/** True when an NPC still needs a real initiative roll (Foundry often seeds 0). */
export function needsNpcInitiativeRoll(combatant: Combatant, force = false): boolean {
  const t = combatant.actor?.type;
  if (t !== 'npc' && t !== 'summon' && t !== 'divine') return false;
  if (force) return true;
  if (combatant.getFlag?.('mastery-system', 'npcInitiativeRolled')) return false;
  const ini = combatant.initiative;
  return ini == null || Number(ini) === 0;
}

/** Roll initiative for NPCs / summons / divine only. PCs roll on their own client. */
export async function rollNpcInitiativeOnly(combat: Combat, opts: { force?: boolean } = {}): Promise<number> {
  if (!game.user?.isGM) return 0;
  let rolled = 0;
  for (const combatant of combat.combatants) {
    if (!combatant.actor) continue;
    if (!needsNpcInitiativeRoll(combatant, opts.force === true)) continue;
    await rollInitiativeForCombatant(combatant);
    try {
      await combatant.setFlag('mastery-system', 'npcInitiativeRolled', true);
    } catch {
      /* best-effort */
    }
    rolled += 1;
    await new Promise((r) => setTimeout(r, 200));
  }
  return rolled;
}

/**
 * After Stone Powers / Initiative Exchange: leftover NPCs roll, then sort.
 * PCs roll inside the Stone Powers dialog.
 */
export async function executeInitiativePhase(combat: Combat): Promise<void> {
  if (!game.user?.isGM) return;
  await rollNpcInitiativeOnly(combat);

  // Combatants with null initiative are omitted from `combat.turns`. Pin leftovers.
  for (const c of combat.combatants) {
    if (c.actor?.type === 'character') continue;
    if (c.initiative === null || c.initiative === undefined) {
      await c.update({ initiative: 0 });
    }
  }
  for (const c of combat.combatants) {
    await ensureInitiativeTieBreak(c);
  }
  try {
    const { applySurpriseOrderToCombat } = await import('./surprise-order.js');
    const surprise = await applySurpriseOrderToCombat(combat);
    if (!surprise.ok) {
      console.warn('Mastery System | Surprise order after initiative phase', surprise.error);
    }
  } catch (err) {
    console.warn('Mastery System | Surprise order apply failed', err);
  }
  if (typeof (combat as any).setupTurns === 'function') {
    await (combat as any).setupTurns();
  }
  await syncCombatTurnToHighestInitiativeFirst(combat);
}

function initiativeAttrValue(combatant: any, key: 'agility' | 'wits' | 'intellect' | 'resolve'): number {
  return Math.floor(Number(combatant?.actor?.system?.attributes?.[key]?.value) || 0);
}

function masteryRankOf(combatant: any): number {
  const system = combatant?.actor?.system;
  return Math.max(0, Math.floor(Number(system?.mastery?.rank ?? system?.masteryRank) || 0));
}

/** Stable d8 from the first sort. Missing flags sort as 0 until `ensureInitiativeTieBreak` stores one. */
export function tieBreakD8(combatant: any): number {
  const raw = combatant?.getFlag?.('mastery-system', 'initiativeTieD8');
  const n = Math.floor(Number(raw) || 0);
  return n >= 1 && n <= 8 ? n : 0;
}

export async function ensureInitiativeTieBreak(combatant: any): Promise<number> {
  const existing = tieBreakD8(combatant);
  if (existing) return existing;
  const rolled = 1 + Math.floor(Math.random() * 8);
  await combatant?.setFlag?.('mastery-system', 'initiativeTieD8', rolled);
  return rolled;
}

/**
 * Sort compare: lower result acts first.
 * Higher initiative first. Ties: Mastery Rank, then Agility pool, then a stored d8.
 */
export function compareInitiativeCombatants(a: any, b: any): number {
  const aDefeated = !!a?.defeated;
  const bDefeated = !!b?.defeated;
  if (aDefeated !== bDefeated) return aDefeated ? 1 : -1;

  {
    const combat = a?.combat ?? a?.parent ?? b?.combat ?? b?.parent;
    if (combat) {
      const round = Math.max(1, Math.floor(Number(combat?.round) || 1));
      if (round <= 1) {
        const order = readSurpriseOrderIds(combat);
        if (order.length) {
          const iaOrd = order.indexOf(String(a?.id ?? ''));
          const ibOrd = order.indexOf(String(b?.id ?? ''));
          if (iaOrd >= 0 && ibOrd >= 0 && iaOrd !== ibOrd) return iaOrd - ibOrd;
          if (iaOrd >= 0 && ibOrd < 0) return -1;
          if (ibOrd >= 0 && iaOrd < 0) return 1;
        }
      }
    }
  }

  const ia = Number.isFinite(Number(a?.initiative)) ? Number(a.initiative) : Number.NEGATIVE_INFINITY;
  const ib = Number.isFinite(Number(b?.initiative)) ? Number(b.initiative) : Number.NEGATIVE_INFINITY;
  if (ia !== ib) return ib - ia;

  const aRank = masteryRankOf(a);
  const bRank = masteryRankOf(b);
  if (aRank !== bRank) return bRank - aRank;

  const aAgi = initiativeAttrValue(a, 'agility');
  const bAgi = initiativeAttrValue(b, 'agility');
  if (aAgi !== bAgi) return bAgi - aAgi;

  const aDie = tieBreakD8(a);
  const bDie = tieBreakD8(b);
  if (aDie !== bDie) return bDie - aDie;

  const aid = String(a?.id ?? '');
  const bid = String(b?.id ?? '');
  if (aid === bid) return 0;
  return aid < bid ? -1 : 1;
}

/** Remaining shop score after purchases. May be negative — do not clamp to 0. */
export function remainingInitiativeAfterShop(pool: number, cost: number): number {
  const raw = Number(pool);
  const p = Number.isFinite(raw) ? Math.floor(raw) : 0;
  const c = Math.max(0, Math.floor(Number(cost) || 0));
  return p - c;
}

function listInitiativeCombatants(combat: Combat): any[] {
  if (Array.isArray(combat.turns) && combat.turns.length) return [...combat.turns];
  const bag = combat.combatants as { values?: () => Iterable<any> } | Iterable<any> | undefined;
  if (!bag) return [];
  if (typeof (bag as { values?: () => Iterable<any> }).values === 'function') {
    return Array.from((bag as { values: () => Iterable<any> }).values());
  }
  return Array.from(bag as Iterable<any>);
}

/**
 * Index of the combatant who should act first (same rules as combat sort).
 */
export function findTurnIndexHighestInitiativeFirst(combat: Combat): number {
  const turns = listInitiativeCombatants(combat);
  if (!turns.length) return Math.max(0, Number(combat.turn) || 0);

  let bestIdx = 0;
  for (let i = 1; i < turns.length; i++) {
    if (compareInitiativeCombatants(turns[bestIdx], turns[i]) > 0) bestIdx = i;
  }
  return bestIdx;
}

/** Foundry turn order uses the same Mastery tie-break as the first-actor sync. */
export function initializeInitiativeOrder(): void {
  const CombatClass = (globalThis as any).CONFIG?.Combat?.documentClass;
  if (CombatClass?.prototype) {
    CombatClass.prototype._sortCombatants = function sortMasteryCombatants(a: any, b: any): number {
      return compareInitiativeCombatants(a, b);
    };
  }

  // Foundry startCombat always seeds turn: 0. Put the highest Ini there before the update lands.
  Hooks.on('combatStart', (combat: Combat, updateData?: { turn?: number }) => {
    if (!updateData || typeof updateData !== 'object') return;
    updateData.turn = findTurnIndexHighestInitiativeFirst(combat);
  });
}

/** After `setupTurns()`, ensure `combat.turn` points at highest-initiative combatant (Mastery first-actor rule). */
export async function syncCombatTurnToHighestInitiativeFirst(combat: Combat): Promise<void> {
  try {
    const { MASTERY_SKIP_TURN_BONUS_CLEAR } = await import('./combat-update-options.js');
    const turns = listInitiativeCombatants(combat);
    const desired = findTurnIndexHighestInitiativeFirst(combat);
    const currentId = (combat as any).combatant?.id ?? turns[Number(combat.turn) || 0]?.id;
    const desiredId = turns[desired]?.id;
    if (desired === combat.turn && currentId === desiredId) return;
    // Administrative turn jump — must not wipe Martial Damage / Evade / etc.
    // bought during Stone Powers for combatants who have not acted yet.
    await combat.update(
      { turn: desired },
      { [MASTERY_SKIP_TURN_BONUS_CLEAR]: true },
    );
  } catch (e) {
    console.warn('Mastery System | syncCombatTurnToHighestInitiativeFirst failed', e);
  }
}

/** @deprecated Prefer executeInitiativePhase; kept for compatibility. */
export async function rollInitiativeForAllCombatants(combat: Combat): Promise<void> {
  await executeInitiativePhase(combat);
}

/**
 * Tracker / sheet rescue: open Stone Powers (Initiative Exchange lives there now).
 */
export async function openInitiativeShopForTrackerRescue(
  combatant: Combatant,
  combat: Combat
): Promise<boolean> {
  const actor = combatant.actor;
  if (!actor) return false;
  const { StonePowersDialog } = await import('../stones/stone-powers-dialog.js');
  return StonePowersDialog.showForActor(actor, combatant, { explicit: true });
}
