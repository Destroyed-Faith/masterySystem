/**
 * Encounter Start Flow
 *
 * Prepare Combat: mark setup started, show the carousel, notify players.
 * Player clients walk Passives → Stones. The fight does not start yet.
 * Start Combat (GM): sort by initiative and call Foundry startCombat.
 */

import { CombatCarouselApp } from '../ui/combat-carousel.js';
import { syncCombatTurnToHighestInitiativeFirst } from './initiative-roll.js';
import {
  ENCOUNTER_SOCKET,
  canCurrentUserUpdateCombat,
  canCurrentUserUpdateDocument,
  emitEncounterSocketToPlayerOwners,
  getSimulatePlayerEncounterId,
  resolveLiveCombat,
  setSimulatePlayerEncounter,
} from './combat-permissions.js';
import { findCombatantByActorId, persistCombatantSetupStep } from './encounter-setup-flags.js';
import {
  encounterStartBlockers,
  isLaunchingLiveCombat,
  setLaunchingLiveCombat,
} from './stone-round-gate.js';

interface EncounterSetupState {
  started: boolean;
  combatId: string;
  passives: Record<string, { locked: boolean; data: any }>;
  initiativeConfirmed: Record<string, boolean>;
  carouselShown: boolean;
}

/**
 * Get encounter setup state from combat flags
 */
export function getEncounterSetup(combat: Combat): EncounterSetupState {
  const flags = combat.flags['mastery-system'] || {};
  const setup = flags.encounterSetup as EncounterSetupState | undefined;
  
  if (!setup || setup.combatId !== combat.id) {
    // Initialize new setup state
    return {
      started: false,
      combatId: combat.id,
      passives: {},
      initiativeConfirmed: {},
      carouselShown: false
    };
  }
  
  return setup;
}

/**
 * Update encounter setup state in combat flags
 */
async function updateEncounterSetup(combat: Combat, updates: Partial<EncounterSetupState>): Promise<void> {
  const live = resolveLiveCombat(combat);
  if (!live || !canCurrentUserUpdateCombat(live)) return;
  const current = getEncounterSetup(live);
  const updated = { ...current, ...updates };
  await live.setFlag('mastery-system', 'encounterSetup', updated);
}

/**
 * Handle passive selection completion for a combatant
 */
export async function handlePassiveSelectionComplete(combat: Combat, actorId: string, data: any): Promise<void> {
  const live = resolveLiveCombat(combat);
  if (!live) return;
  const combatant = findCombatantByActorId(live, actorId);
  await persistCombatantSetupStep(combatant, live, { passivesLocked: true, passivesGmOpen: false });
  // Stone Powers calls this on every open in Round 1: nothing to send when the
  // passives are already locked with the same data.
  const prevEntry = getEncounterSetup(live).passives?.[actorId];
  if (prevEntry?.locked && JSON.stringify(prevEntry.data ?? {}) === JSON.stringify(data || {})) return;
  if (!canCurrentUserUpdateCombat(live)) {
    game.socket?.emit(ENCOUNTER_SOCKET, {
      type: 'passiveSelectionComplete',
      combatId: combat.id,
      actorId,
      data,
    });
    return;
  }
  const setup = getEncounterSetup(live);
  setup.passives[actorId] = {
    locked: true,
    data: data || {},
  };
  await updateEncounterSetup(live, { passives: setup.passives });
}

/**
 * Handle initiative shop confirmation for a combatant
 */
export async function handleInitiativeConfirmed(combat: Combat, combatantId: string, finalInitiative: number): Promise<void> {
  const setup = getEncounterSetup(combat);
  setup.initiativeConfirmed[combatantId] = true;
  const liveForFlag = resolveLiveCombat(combat);
  const combatant = liveForFlag?.combatants.get(combatantId);
  await persistCombatantSetupStep(combatant, liveForFlag, { initiativeConfirmed: true });

  if (!canCurrentUserUpdateCombat(liveForFlag)) {
    game.socket?.emit(ENCOUNTER_SOCKET, {
      type: 'initiativeConfirmed',
      combatId: combat.id,
      combatantId,
      finalInitiative,
    });
    return;
  }

  const live = resolveLiveCombat(combat);
  if (!live) return;
  await updateEncounterSetup(live, { initiativeConfirmed: setup.initiativeConfirmed });
  combat = live;
  // Check if all PCs have confirmed (only GM can start combat)
  if (game.user?.isGM) {
    const allPCs = Array.from(combat.combatants).filter((c: any) => c.actor?.type === 'character');
    const allConfirmed = allPCs.length > 0 && allPCs.every((pc: any) => setup.initiativeConfirmed[pc.id]);
    
    if (allConfirmed) {
      game.socket?.emit(ENCOUNTER_SOCKET, {
        type: 'msRefreshCarousel',
        combatId: combat.id
      });
      CombatCarouselApp.refresh();
      ui.notifications?.info(
        game.i18n?.localize('MASTERY.encounterSetup.shopAllDone') ||
          'All players confirmed initiative. Check NPC initiative, then start combat.',
      );
    }
  }
}

export {
  encounterStartBlockers,
  isEncounterPreparing,
  isLaunchingLiveCombat,
} from './stone-round-gate.js';

/** GM: roll leftover NPC initiative, sort, then actually start the fight. */
export async function launchLiveCombat(combat: Combat): Promise<boolean> {
  if (!game.user?.isGM) {
    ui.notifications?.warn(game.i18n?.localize('MASTERY.encounterSetup.gmOnly') || 'Only the GM can start combat.');
    return false;
  }
  const live = resolveLiveCombat(combat);
  if (!live) return false;
  combat = live;
  if (combat.started) {
    ui.notifications?.warn(game.i18n?.localize('MASTERY.encounterSetup.alreadyLive') || 'Combat is already running.');
    return false;
  }
  const blockers = encounterStartBlockers(combat);
  if (blockers.length) {
    ui.notifications?.warn(
      (game.i18n?.localize('MASTERY.encounterSetup.startBlocked') || 'Still open: {list}').replace(
        '{list}',
        blockers.join(', '),
      ),
    );
    return false;
  }

  setLaunchingLiveCombat(true);
  try {
    if (typeof (combat as any).setupTurns === 'function') {
      await (combat as any).setupTurns();
    }

    await combat.startCombat();

    const after = resolveLiveCombat(combat) ?? combat;
    if (typeof (after as any).setupTurns === 'function') {
      await (after as any).setupTurns();
    }
    await syncCombatTurnToHighestInitiativeFirst(after);
  } finally {
    setLaunchingLiveCombat(false);
  }

  CombatCarouselApp.refresh();
  ui.notifications?.info(
    game.i18n?.localize('MASTERY.encounterSetup.combatStarted') ||
      'Combat started. Highest initiative acts first.',
  );
  return true;
}

/** Native Foundry Start Combat during prepare is redirected or blocked. */

export async function ensureEncounterSetupStarted(combat: Combat): Promise<void> {
  const live = resolveLiveCombat(combat);
  if (!live) return;
  const setup = getEncounterSetup(live);
  if (setup.started) return;
  if (!canCurrentUserUpdateCombat(live)) return;
  await updateEncounterSetup(live, { started: true });
}

/** Every Load weapon of every combatant starts the combat loaded (GM writes). */
export async function reloadLoadWeaponsForCombat(combat: Combat | null | undefined): Promise<void> {
  if (!combat) return;
  const { reloadAllLoadWeapons } = await import('../utils/weapon-properties.js');
  const actors = new Set<any>(
    Array.from((combat as any).combatants ?? [])
      .map((c: any) => c?.actor)
      .filter(Boolean),
  );
  await Promise.all(
    Array.from(actors).map(async (actor: any) => {
      try {
        await reloadAllLoadWeapons(actor);
      } catch (err) {
        console.warn('Mastery System | Load weapon reload failed', actor?.name, err);
      }
    }),
  );
}

/**
 * Begin encounter: mark started, show carousel, tell player owners to set up.
 * Passives / Stones auto-open only on the owning player. The GM opens them
 * from the character buttons when they need to step in.
 * NPCs do not roll initiative here — only via „Initiative würfeln“.
 */
export async function beginEncounter(combat: Combat): Promise<void> {
  const canWrite = !!(game.user?.isGM || canCurrentUserUpdateDocument(combat));
  if (!canWrite && !getSimulatePlayerEncounterId()) {
    ui.notifications?.warn(game.i18n?.localize('MASTERY.startEncounter.needGm') || 'Only the GM can prepare combat.');
    return;
  }

  const setup = getEncounterSetup(combat);
  if (setup.started || combat.round > 0) {
    ui.notifications?.warn(game.i18n?.localize('MASTERY.startEncounter.already') || 'Already in preparation');
    return;
  }

  await updateEncounterSetup(combat, { started: true });

  // Show the carousel first: everything below is cleanup the players do not wait
  // on visually, and it used to keep the screen empty for several seconds.
  const currentSetup = getEncounterSetup(combat);
  if (!currentSetup.carouselShown) {
    CombatCarouselApp.open();
    game.socket?.emit(ENCOUNTER_SOCKET, {
      type: 'msShowCarousel',
      combatId: combat.id
    });
  }

  if (game.user?.isGM) {
    try {
      const { clearStaleStoneStateBeforeEncounter } = await import('./combat-end-cleanup.js');
      await clearStaleStoneStateBeforeEncounter(combat);
    } catch (err) {
      console.warn('Mastery System | Could not clear stale stone state before encounter', err);
    }
    try {
      const { resetPerceptionForCombatEnd } = await import('./perception-combat-hooks.js');
      await resetPerceptionForCombatEnd(combat);
    } catch (err) {
      console.warn('Mastery System | Could not clear stale perception state before encounter', err);
    }
    try {
      await reloadLoadWeaponsForCombat(combat);
    } catch (err) {
      console.warn('Mastery System | Load weapon reload before encounter failed', err);
    }
    try {
      const { refillStonePoolsFromAttributes } = await import('./action-economy.js');
      // Explicit encounter start: the one place a full Round-1 refill is intended.
      const pcs = new Set<any>(
        Array.from(combat.combatants)
          .map((combatant: any) => combatant.actor)
          .filter((actor: any) => actor && actor.type === 'character' && canCurrentUserUpdateDocument(actor)),
      );
      await Promise.all(Array.from(pcs).map((actor: any) => refillStonePoolsFromAttributes(actor, { force: true })));
    } catch (err) {
      console.warn('Mastery System | Round-1 stone refill before encounter failed', err);
    }
  }

  if (!currentSetup.carouselShown) {
    await updateEncounterSetup(combat, { carouselShown: true });
  }

  for (const combatant of combat.combatants) {
    const actor = combatant.actor;
    if (!actor || actor.type !== 'character') continue;
    emitEncounterSocketToPlayerOwners(actor, {
      type: 'openPassiveSelection',
      combatId: combat.id,
      combatantId: combatant.id,
      actorId: actor.id,
    });
  }

  const { resumePlayerEncounterSetup } = await import('./player-encounter-setup.js');
  void resumePlayerEncounterSetup(combat);
  ui.notifications?.info(
    game.i18n?.localize('MASTERY.encounterSetup.prepareStarted') ||
      'Preparation started. Players pick Passives and Stones. Then use Start Combat.',
  );
}

/**
 * Debounce helper for carousel refresh
 */
let carouselRefreshTimeout: number | null = null;

function refreshOpenCharacterSheets(combat: Combat): void {
  for (const combatant of combat.combatants) {
    const actor = combatant.actor as { type?: string; sheet?: { rendered?: boolean; render?: (force?: boolean) => unknown } } | undefined;
    if (!actor || actor.type !== 'character') continue;
    const sheet = actor.sheet;
    if (sheet?.rendered) {
      try {
        void sheet.render?.(false);
      } catch {
        /* best-effort live setup status */
      }
    }
  }
}

function debouncedCarouselRefresh(delay: number = 150): void {
  if (carouselRefreshTimeout !== null) {
    clearTimeout(carouselRefreshTimeout);
  }
  
  carouselRefreshTimeout = window.setTimeout(() => {
    const combat = game.combat;
    if (!combat) return;
    
    const flags = combat.flags['mastery-system'] || {};
    const setup = flags.encounterSetup;
    
    // Only refresh if encounter setup has started and carousel is open
    if (setup?.started && CombatCarouselApp.instance && (CombatCarouselApp.instance as any).rendered) {
      CombatCarouselApp.refresh();
    }
    
    carouselRefreshTimeout = null;
  }, delay);
}

/**
 * Foundry "Enter Combat" only adds combatants. Start the Mastery setup
 * (carousel, passives, stones) as soon as the first combatant lands.
 */
let beginEncounterDebounce: number | null = null;

function scheduleBeginEncounterFromFoundry(combat: Combat | null | undefined): void {
  if (!combat || !game.user?.isGM || combat.started) return;
  const setup = getEncounterSetup(combat);
  if (setup.started) return;
  if (beginEncounterDebounce !== null) {
    window.clearTimeout(beginEncounterDebounce);
  }
  beginEncounterDebounce = window.setTimeout(() => {
    beginEncounterDebounce = null;
    const live = resolveLiveCombat(combat) ?? game.combat;
    if (!live || live.started) return;
    if (getEncounterSetup(live).started) return;
    if (!Array.from(live.combatants ?? []).length) return;
    void beginEncounter(live);
  }, 200);
}

/**
 * Initialize encounter start system
 */
export function initializeEncounterStart(): void {
  // Safety net for combats that skip Mastery preparation: Round 1 starts loaded.
  Hooks.on('combatStart', (combat: Combat) => {
    void (async () => {
      const { isResponsibleGm } = await import('./gm-relay.js');
      if (!isResponsibleGm()) return;
      await reloadLoadWeaponsForCombat(combat);
    })().catch((err) => console.warn('Mastery System | Load weapon reload at combat start failed', err));
  });

  Hooks.on('createCombatant', (combatant: Combatant) => {
    const parent = (combatant as { parent?: Combat; combat?: Combat }).parent
      ?? (combatant as { combat?: Combat }).combat
      ?? game.combat;
    scheduleBeginEncounterFromFoundry(parent ?? null);
  });

  Hooks.on('preUpdateCombat', (combat: Combat, changes: any, _options: any, userId: string) => {
    if (userId !== game.user?.id) return;
    if (isLaunchingLiveCombat()) return;
    if (changes?.round === undefined) return;
    const nextRound = Number(changes.round);
    if (!(combat.round === 0 && nextRound > 0)) return;
    const setup = getEncounterSetup(combat);
    if (!setup.started) {
      void beginEncounter(combat);
    } else {
      void launchLiveCombat(combat);
    }
    return false;
  });

  // Hook: Update carousel when combat changes (debounced)
  Hooks.on('updateCombat', (combat: Combat, changes: any) => {
    const flags = combat.flags['mastery-system'] || {};
    const setup = flags.encounterSetup;
    
    // Only refresh if encounter setup has started
    if (setup?.started) {
      debouncedCarouselRefresh(150);
    }
    const ms = changes?.flags?.['mastery-system'];
    if (ms?.encounterSetup || ms?.stonePowersState) {
      refreshOpenCharacterSheets(combat);
    }
    if (setup?.started || ms?.encounterSetup) {
      void import('./player-encounter-setup.js').then(({ resumePlayerEncounterSetup }) => {
        void resumePlayerEncounterSetup(combat);
      });
    }
  });

  // Hook: Update carousel when combatant changes (debounced)
  Hooks.on('updateCombatant', (_combatant: Combatant, changes: any, _options: any, _userId: string) => {
    const combat = game.combat;
    if (!combat) return;
    
    const flags = combat.flags['mastery-system'] || {};
    const setup = flags.encounterSetup;
    
    // Only refresh if encounter setup has started
    if (setup?.started) {
      debouncedCarouselRefresh(150);
    }
    if (changes?.flags?.['mastery-system']) {
      refreshOpenCharacterSheets(combat);
    }
  });

  // Cleanup on combat end
  Hooks.on('deleteCombat', () => {
    // Clear any pending refresh
    if (carouselRefreshTimeout !== null) {
      clearTimeout(carouselRefreshTimeout);
      carouselRefreshTimeout = null;
    }
    setSimulatePlayerEncounter(null);
    void import('./player-encounter-setup.js').then(({ clearPlayerEncounterSetupSession }) => {
      clearPlayerEncounterSetupSession();
    });
  });

  Hooks.on('canvasReady', () => {
    void import('./player-encounter-setup.js').then(({ resumePlayerEncounterSetup }) => {
      void resumePlayerEncounterSetup();
    });
  });

  const pushPendingSetupToUser = (user: { id?: string; isGM?: boolean } | null | undefined): void => {
    if (!user?.id || user.isGM || !game.user?.isGM) return;
    const live = game.combat;
    if (!live) return;
    const setup = getEncounterSetup(live);
    if (!setup.started && !(live as { started?: boolean }).started) return;
    for (const combatant of live.combatants) {
      const actor = combatant.actor;
      if (!actor || actor.type !== 'character') continue;
      if (
        typeof (actor as any).testUserPermission !== 'function' ||
        !(actor as any).testUserPermission(user, 'OWNER')
      ) {
        continue;
      }
      game.socket?.emit(ENCOUNTER_SOCKET, {
        type: 'openPassiveSelection',
        combatId: live.id,
        combatantId: combatant.id,
        actorId: actor.id,
        userId: user.id,
      });
    }
  };

  Hooks.on('userConnected', (user: { id?: string; isGM?: boolean }) => {
    pushPendingSetupToUser(user);
  });
  Hooks.on('updateUser', (user: { id?: string; isGM?: boolean }, changes: { active?: boolean }) => {
    if (changes?.active === true) pushPendingSetupToUser(user);
  });

  void import('./player-encounter-setup.js').then(({ resumePlayerEncounterSetup }) => {
    void resumePlayerEncounterSetup();
    window.setTimeout(() => {
      void resumePlayerEncounterSetup();
    }, 400);
  });
}
