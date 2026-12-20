/**
 * Character Memories (Core v0.9.9.8) — Free Raises on trained Profession Checks
 * (including during combat) and on combat Attack/Casting Rolls that allow Raises.
 * Death Moves use state active / faded (legacy lost → faded).
 */

export const MEMORY_BACKGROUND_TITLE = 'Background Story' as const;
export const PENDING_ADVENTURE_MEMORY_FLAG = 'pendingAdventureMemory' as const;
export const MEMORY_RECOVERY_USED_FLAG = 'memoryRecoveryUsed' as const;
export const FLASHBACKS_USED_FLAG = 'flashbacksUsedThisRest' as const;
export const PENDING_DEATH_MOVE_FLAG = 'pendingDeathMove' as const;
export const CHARACTER_DEAD_FLAG = 'characterDead' as const;

/** World setting key: Memories + Death Moves optional module (default on). */
export const MEMORIES_DEATH_MOVES_MODULE_SETTING = 'memoriesDeathMovesModule' as const;

/**
 * Optional module gate (Core v0.9.9.8). Default on when unset / unavailable.
 * When off: no Memory Free Raises; PCs Incapacitate like NPCs (no Death Moves).
 */
export function isMemoriesDeathMovesModuleEnabled(): boolean {
  try {
    const g = (globalThis as any).game;
    if (!g?.settings?.get) return true;
    const v = g.settings.get('mastery-system', MEMORIES_DEATH_MOVES_MODULE_SETTING);
    return v !== false;
  } catch {
    return true;
  }
}

export type MemoryKind = 'background' | 'adventure';
/** Memories only fade; they are never permanently lost (Homebrewery). */
export type MemoryState = 'active' | 'faded';

export interface MemoryRecord {
  id: string;
  kind: MemoryKind;
  title: string;
  text: string;
  used: boolean;
  /** Death Moves / Fractured Self. Default active. */
  state: MemoryState;
}

export function newMemoryId(): string {
  try {
    return (globalThis as any).foundry?.utils?.randomID?.() ?? `mem-${Date.now()}`;
  } catch {
    return `mem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

function normalizeState(raw: unknown): MemoryState {
  const s = String(raw || '').toLowerCase();
  // Legacy `lost` migrates to faded — Memories can always be restored.
  if (s === 'faded' || s === 'lost') return 'faded';
  return 'active';
}

export function createBackgroundMemory(text = ''): MemoryRecord {
  return {
    id: newMemoryId(),
    kind: 'background',
    title: MEMORY_BACKGROUND_TITLE,
    text: String(text || ''),
    used: false,
    state: 'active',
  };
}

const MEMORY_TITLE_MAX_CHARS = 48;

/** Short label for roll dialogs and chat: the first line of the Memory text. */
export function memoryTitleFromText(text: string): string {
  const firstLine = String(text ?? '').split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? '';
  if (!firstLine) return 'Untitled Memory';
  return firstLine.length > MEMORY_TITLE_MAX_CHARS
    ? `${firstLine.slice(0, MEMORY_TITLE_MAX_CHARS - 1).trimEnd()}…`
    : firstLine;
}

export function createAdventureMemory(opts?: {
  title?: string;
  text?: string;
  used?: boolean;
  state?: MemoryState;
}): MemoryRecord {
  return {
    id: newMemoryId(),
    kind: 'adventure',
    title: String(opts?.title || '').trim() || 'Untitled Memory',
    text: String(opts?.text || ''),
    used: opts?.used === true,
    state: normalizeState(opts?.state),
  };
}

export function readMemories(system: any): MemoryRecord[] {
  const raw = system?.memories;
  const list: any[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.values(raw)
      : [];
  const out: MemoryRecord[] = [];
  for (const m of list) {
    if (!m) continue;
    const kind = String(m.kind || '').toLowerCase() === 'adventure' ? 'adventure' : 'background';
    const title =
      kind === 'background'
        ? MEMORY_BACKGROUND_TITLE
        : String(m.title || '').trim() || 'Untitled Memory';
    out.push({
      id: String(m.id || newMemoryId()),
      kind,
      title,
      text: String(m.text ?? ''),
      used: m.used === true,
      state: normalizeState(m.state),
    });
  }
  return out;
}

/** Ensure exactly one Background Story entry. Optionally seed text from notes.background. */
export function ensureCharacterMemories(system: any): {
  memories: MemoryRecord[];
  changed: boolean;
} {
  const rawList: any[] = Array.isArray(system?.memories)
    ? system.memories
    : system?.memories && typeof system.memories === 'object'
      ? Object.values(system.memories)
      : [];
  // Persist migration: legacy `lost` → `faded`.
  const hadLost = rawList.some((m) => String(m?.state || '').toLowerCase() === 'lost');
  const memories = readMemories(system);
  const backgrounds = memories.filter((m) => m.kind === 'background');
  const adventures = memories.filter((m) => m.kind === 'adventure');
  let changed = hadLost;
  let background: MemoryRecord;
  if (backgrounds.length === 0) {
    const seed = String(system?.notes?.background ?? '').trim();
    background = createBackgroundMemory(seed);
    changed = true;
  } else {
    background = { ...backgrounds[0]!, title: MEMORY_BACKGROUND_TITLE };
    if (backgrounds[0]!.title !== MEMORY_BACKGROUND_TITLE) changed = true;
    if (backgrounds.length > 1) changed = true;
    if (!backgrounds[0]!.state) changed = true;
  }
  const next = [background, ...adventures.map((m) => ({ ...m, state: m.state || 'active' }))];
  if (next.length !== memories.length) changed = true;
  return { memories: next, changed };
}

export function getBackgroundMemory(memories: MemoryRecord[]): MemoryRecord | null {
  return memories.find((m) => m.kind === 'background') ?? null;
}

export function getActiveMemories(memories: MemoryRecord[]): MemoryRecord[] {
  return memories.filter((m) => m.state === 'active');
}

/** Active and not yet spent for a Free Raise this rest. */
export function getUnusedMemories(memories: MemoryRecord[]): MemoryRecord[] {
  return memories.filter((m) => m.state === 'active' && !m.used);
}

export function getMissingMemories(memories: MemoryRecord[]): MemoryRecord[] {
  return memories.filter((m) => m.state === 'faded');
}

export function countMissingMemories(memories: MemoryRecord[]): number {
  return getMissingMemories(memories).length;
}

export function setMemoryStates(
  memories: MemoryRecord[],
  ids: string[],
  state: MemoryState,
): MemoryRecord[] {
  const want = new Set(ids.map(String));
  return memories.map((m) => (want.has(m.id) ? { ...m, state } : m));
}

export function actorInActiveCombat(actor: any): boolean {
  const combat = (globalThis as any).game?.combat;
  if (!combat?.active || !actor?.id) return false;
  try {
    return [...(combat.combatants ?? [])].some(
      (c: any) => String(c?.actor?.id ?? c?.actorId ?? '') === String(actor.id),
    );
  } catch {
    return false;
  }
}

/**
 * Memories may grant Free Raises on trained Profession Checks after success
 * (including while the character is in active combat). Failed checks gain none.
 */
export function memoriesEligibleForCheck(opts: {
  actor: any;
  trained: boolean;
}): boolean {
  if (!isMemoriesDeathMovesModuleEnabled()) return false;
  if (!opts.trained) return false;
  if (String(opts.actor?.type || '') !== 'character') return false;
  return true;
}

/**
 * Memories may grant Free Raises on combat Attack / Casting Rolls that allow Raises.
 * Commit before the roll (+0 TN); spent even on a miss. Stacks with Intellect Free Raises.
 */
export function memoriesEligibleForCombatRoll(opts: { actor: any }): boolean {
  if (!isMemoriesDeathMovesModuleEnabled()) return false;
  if (String(opts.actor?.type || '') !== 'character') return false;
  return true;
}

export function markMemoriesUsed(
  memories: MemoryRecord[],
  selectedIds: string[],
): MemoryRecord[] {
  const want = new Set(selectedIds.map(String));
  return memories.map((m) => (want.has(m.id) ? { ...m, used: true } : m));
}

export function clearAllMemoryUsed(memories: MemoryRecord[]): MemoryRecord[] {
  return memories.map((m) => ({ ...m, used: false }));
}

export function formatMemoriesChatLine(
  selected: Array<Pick<MemoryRecord, 'title'>>,
  flavour?: string,
): string {
  if (!selected.length) return '';
  const names = selected.map((m) => m.title).join(', ');
  const n = selected.length;
  const base = `Memories: ${names} (${n} Free Raise${n === 1 ? '' : 's'})`;
  const fl = String(flavour || '').trim();
  return fl ? `${base} — ${fl}` : base;
}

export function hasPendingAdventureMemory(actor: any): boolean {
  try {
    return !!actor?.getFlag?.('mastery-system', PENDING_ADVENTURE_MEMORY_FLAG);
  } catch {
    return false;
  }
}

export async function setPendingAdventureMemory(actor: any, pending: boolean): Promise<void> {
  if (!actor?.setFlag) return;
  if (pending) {
    await actor.setFlag('mastery-system', PENDING_ADVENTURE_MEMORY_FLAG, {
      at: new Date().toISOString(),
    });
  } else {
    await actor.unsetFlag?.('mastery-system', PENDING_ADVENTURE_MEMORY_FLAG);
  }
}

export function flashbackBudget(missing: number, masteryRank: number): number {
  const miss = Math.max(0, Math.floor(Number(missing) || 0));
  const mr = Math.max(1, Math.floor(Number(masteryRank) || 1));
  return Math.min(miss, mr);
}

export function flashbacksUsedThisRest(actor: any): number {
  try {
    return Math.max(0, Math.floor(Number(actor?.getFlag?.('mastery-system', FLASHBACKS_USED_FLAG)) || 0));
  } catch {
    return 0;
  }
}

export function flashbacksRemaining(actor: any, missing: number, masteryRank: number): number {
  return Math.max(0, flashbackBudget(missing, masteryRank) - flashbacksUsedThisRest(actor));
}

export function memoryRecoveryUsedThisRest(actor: any): boolean {
  try {
    return actor?.getFlag?.('mastery-system', MEMORY_RECOVERY_USED_FLAG) === true;
  } catch {
    return false;
  }
}

export async function clearMemoryRestFlags(actor: any): Promise<void> {
  if (!actor?.unsetFlag) return;
  try {
    if (actor.getFlag?.('mastery-system', MEMORY_RECOVERY_USED_FLAG) != null) {
      await actor.unsetFlag('mastery-system', MEMORY_RECOVERY_USED_FLAG);
    }
  } catch {
    /* ignore */
  }
  try {
    if (actor.getFlag?.('mastery-system', FLASHBACKS_USED_FLAG) != null) {
      await actor.unsetFlag('mastery-system', FLASHBACKS_USED_FLAG);
    }
  } catch {
    /* ignore */
  }
}

export function isCharacterDead(actor: any): boolean {
  try {
    return !!actor?.getFlag?.('mastery-system', CHARACTER_DEAD_FLAG);
  } catch {
    return false;
  }
}
