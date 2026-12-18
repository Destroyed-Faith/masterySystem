/**
 * Player → GM Ritual request. The player declares only their side (Ritual,
 * method, Attribute, Raise count, Speed / Seal mode, optional Profession);
 * the GM sets the Task Level / situational TN and judges the Profession,
 * then hands it back so the player places Stones and rolls.
 * Stored on the actor flag (the player owns the actor — no socket needed).
 */

import { getCoreRitualById } from '../rules/core-rituals.js';

const FLAG_SCOPE = 'mastery-system';
export const RITUAL_REQUEST_FLAG = 'ritualRequest';

export type RitualRequestStatus = 'pending' | 'approved' | 'declined';

export interface RitualRequest {
  id: string;
  ritualId: string;
  userId: string;
  status: RitualRequestStatus;
  approach: string;
  attributeKey: string;
  declaredRaises: number;
  speed: boolean;
  sealOpen: boolean;
  specKey: string;
  specName: string;
  specRank: number;
  professionWhy: string;
  declareTrainingCrit: boolean;
  selectedMemoryIds: string[];
  /** GM answer. */
  taskLevel?: number;
  gmMod?: number;
  professionApproved?: boolean;
  gmNote?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function newId(): string {
  return (globalThis as any).foundry?.utils?.randomID?.() ?? `rr-${Date.now()}`;
}

export function readRitualRequest(actor: any): RitualRequest | null {
  const raw = actor?.getFlag?.(FLAG_SCOPE, RITUAL_REQUEST_FLAG) ?? actor?.flags?.[FLAG_SCOPE]?.[RITUAL_REQUEST_FLAG];
  if (!raw || typeof raw !== 'object' || !raw.id || !raw.ritualId) return null;
  return raw as RitualRequest;
}

export async function submitRitualRequest(
  actor: any,
  draft: Omit<RitualRequest, 'id' | 'userId' | 'status' | 'taskLevel' | 'gmMod' | 'professionApproved' | 'gmNote'>,
): Promise<void> {
  const request: RitualRequest = {
    ...draft,
    id: newId(),
    userId: String((globalThis as any).game?.user?.id ?? ''),
    status: 'pending',
  };
  await actor.setFlag(FLAG_SCOPE, RITUAL_REQUEST_FLAG, request);
}

export async function clearRitualRequest(actor: any): Promise<void> {
  if (!readRitualRequest(actor)) return;
  await actor.unsetFlag(FLAG_SCOPE, RITUAL_REQUEST_FLAG);
}

function isResponsibleGm(): boolean {
  const g = (globalThis as any).game;
  if (!g?.user?.isGM) return false;
  const active = g.users?.activeGM;
  return !active || active.id === g.user.id;
}

function attrLabel(key: string): string {
  return key ? key.charAt(0).toUpperCase() + key.slice(1) : '—';
}

function requestSummaryHtml(actor: any, req: RitualRequest): string {
  const ritual = getCoreRitualById(req.ritualId);
  const rows: Array<[string, string]> = [
    ['Ritual', `${ritual?.name ?? req.ritualId}${req.sealOpen ? ' — open a sealed passage (Raise 4)' : ''}`],
    ['Method', req.approach || '—'],
    ['Attribute', attrLabel(req.attributeKey)],
    ['Declared Raises', `${req.declaredRaises} (+${req.declaredRaises * 4} TN)${req.speed ? ' · 1 of them for Speed' : ''}`],
  ];
  if (req.specName) {
    rows.push([
      'Profession',
      `${req.specName} (Rank ${req.specRank})${req.professionWhy ? ` — ${req.professionWhy}` : ''}`,
    ]);
  }
  if (req.selectedMemoryIds?.length) rows.push(['Memories', `${req.selectedMemoryIds.length} Free Raise(s)`]);
  return `<p><strong>${escapeHtml(actor?.name ?? 'A player')}</strong> wants to perform a Ritual.</p>
    <dl class="rw-request-summary">${rows
      .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`)
      .join('')}</dl>`;
}

const openReviews = new Set<string>();

/** GM pop-up: set Task Level / situational TN, judge the Profession, approve or decline. */
export async function reviewRitualRequest(actor: any): Promise<void> {
  const g = (globalThis as any).game;
  if (!g?.user?.isGM) return;
  const req = readRitualRequest(actor);
  if (!req || req.status !== 'pending' || openReviews.has(req.id)) return;
  const DialogV2 = (globalThis as any).foundry?.applications?.api?.DialogV2;
  if (!DialogV2?.wait) return;
  openReviews.add(req.id);
  try {
    const content = `${requestSummaryHtml(actor, req)}
      <div class="rw-request-gm">
        <label>Task Level (Base TN = 4 × Level, at least 12)
          <input type="number" name="taskLevel" min="1" step="1" value="${Math.max(3, Number(req.taskLevel) || 3)}" />
        </label>
        <label>Situational TN
          <input type="number" name="gmMod" step="4" value="${Math.floor(Number(req.gmMod) || 0)}" />
        </label>
        ${
          req.specName
            ? `<label class="rw-request-check"><input type="checkbox" name="professionApproved" checked />
                Profession fits the method (Profession Advantage / Crit / Memories apply)</label>`
            : ''
        }
        <label>Note to the player (optional)
          <input type="text" name="gmNote" maxlength="200" value="" />
        </label>
      </div>`;
    const read = (button: any) => {
      const form = button?.form ?? button?.closest?.('form');
      const val = (name: string) => form?.elements?.namedItem?.(name);
      return {
        taskLevel: Math.max(1, Math.floor(Number(val('taskLevel')?.value) || 3)),
        gmMod: Math.floor(Number(val('gmMod')?.value) || 0),
        professionApproved: !!val('professionApproved')?.checked,
        gmNote: String(val('gmNote')?.value ?? '').trim(),
      };
    };
    const result = await DialogV2.wait({
      window: { title: `Ritual request — ${actor?.name ?? ''}`, icon: 'fa-solid fa-hands-praying' },
      position: { width: 480 },
      content,
      rejectClose: false,
      buttons: [
        {
          action: 'approve',
          label: 'Approve — player may roll',
          icon: 'fa-solid fa-check',
          default: true,
          callback: (_ev: Event, button: any) => ({ action: 'approve', ...read(button) }),
        },
        {
          action: 'decline',
          label: 'Decline',
          icon: 'fa-solid fa-xmark',
          callback: (_ev: Event, button: any) => ({ action: 'decline', ...read(button) }),
        },
      ],
    });
    if (!result || typeof result !== 'object') return;
    const current = readRitualRequest(actor);
    if (!current || current.id !== req.id || current.status !== 'pending') return;
    await actor.setFlag(FLAG_SCOPE, RITUAL_REQUEST_FLAG, {
      ...current,
      status: result.action === 'approve' ? 'approved' : 'declined',
      taskLevel: result.taskLevel,
      gmMod: result.gmMod,
      professionApproved: !!current.specName && result.professionApproved,
      gmNote: result.gmNote,
    });
  } finally {
    openReviews.delete(req.id);
  }
}

function changedRequest(changes: any): any {
  const flags = changes?.flags?.[FLAG_SCOPE];
  return flags && Object.prototype.hasOwnProperty.call(flags, RITUAL_REQUEST_FLAG) ? flags[RITUAL_REQUEST_FLAG] : undefined;
}

export function registerRitualRequestHooks(): void {
  Hooks.on('updateActor', (actor: any, changes: any) => {
    const req = changedRequest(changes);
    if (!req || typeof req !== 'object') return;
    const g = (globalThis as any).game;
    if (req.status === 'pending' && isResponsibleGm()) {
      void reviewRitualRequest(actor);
    } else if (req.userId && req.userId === g?.user?.id && !g?.user?.isGM) {
      if (req.status === 'approved') ui.notifications?.info('The GM approved your Ritual — place the Stones and roll.');
      if (req.status === 'declined') ui.notifications?.warn('The GM declined your Ritual request.');
    }
  });
}

/** GM login: review requests sent while no GM was connected. */
export async function reviewPendingRitualRequests(): Promise<void> {
  if (!isResponsibleGm()) return;
  for (const actor of (globalThis as any).game?.actors?.contents ?? []) {
    if (readRitualRequest(actor)?.status === 'pending') await reviewRitualRequest(actor);
  }
}
