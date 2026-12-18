/**
 * Delivery choice for learned Actives that predate the Delivery field, plus the
 * GM override. Players choose once; afterwards only the GM may change it.
 */

import {
  POWER_DELIVERY_ICONS,
  POWER_DELIVERY_LABELS,
  allowedDeliveriesForTemplate,
  deliveryChoicesForItem,
  deliveryUpdateData,
  effectivePowerDelivery,
  isPowerDelivery,
  powerNeedsDeliveryChoice,
  type PowerDelivery,
} from '../utils/power-delivery.js';
import {
  canLearnAnotherSpeciallessSpell,
  countSpeciallessSpells,
  powerHasConfiguredSpecial,
} from '../utils/power-catalog.js';
import { getRulesMasteryRank } from '../utils/mastery-rank-sync.js';

const CASTING_ATTRIBUTES = ['intellect', 'resolve', 'influence', 'wits'] as const;

const DELIVERY_HINTS: Record<PowerDelivery, string> = {
  martial: 'Might or Agility k MR vs Evade · weapon damage.',
  spell: 'Casting Attribute k MR vs 4 × used PL + Spell Resistance · Spell Focus damage.',
  trap: 'Thrown onto an empty hex (up to MR m). Triggers automatically, no Raises · weapon or Artifact damage.',
};

function escapeHtml(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function actorPowers(actor: any): any[] {
  const items = actor?.items;
  const list = Array.isArray(items) ? items : Array.from(items?.values?.() ?? items ?? []);
  return list.filter((i: any) => i?.type === 'power');
}

export interface PowerDeliveryBadge {
  key: PowerDelivery | 'pending';
  label: string;
  icon: string;
  pending: boolean;
  title: string;
}

/** Sheet context: Delivery badge per Active + the list still waiting for a choice. */
export function buildPowerDeliveryContext(actor: any): {
  powerDeliveryById: Record<string, PowerDeliveryBadge>;
  pendingDeliveryPowers: Array<{ id: string; name: string }>;
} {
  const powerDeliveryById: Record<string, PowerDeliveryBadge> = {};
  const pendingDeliveryPowers: Array<{ id: string; name: string }> = [];
  const isGM = !!(globalThis as any).game?.user?.isGM;
  for (const item of actorPowers(actor)) {
    const id = String(item.id || '');
    if (!id) continue;
    if (powerNeedsDeliveryChoice(item, actor)) {
      pendingDeliveryPowers.push({ id, name: String(item.name || 'Power') });
      powerDeliveryById[id] = {
        key: 'pending',
        label: 'Delivery wählen',
        icon: 'fa-triangle-exclamation',
        pending: true,
        title: 'Choose Martial, Spell or Trap. Not usable until chosen; fixed afterwards.',
      };
      continue;
    }
    const d = effectivePowerDelivery(item, actor);
    if (!d) continue;
    powerDeliveryById[id] = {
      key: d,
      label: POWER_DELIVERY_LABELS[d],
      icon: POWER_DELIVERY_ICONS[d],
      pending: false,
      title: isGM
        ? `Delivery: ${POWER_DELIVERY_LABELS[d]} (fixed). GM: click to override.`
        : `Delivery: ${POWER_DELIVERY_LABELS[d]} (fixed when learned).`,
    };
  }
  return { powerDeliveryById, pendingDeliveryPowers };
}

/**
 * Ask for (player) or override (GM) the Delivery of one Active.
 * Returns the stored Delivery, or null when cancelled / not allowed.
 */
export async function promptPowerDeliveryChoice(
  actor: any,
  item: any,
): Promise<PowerDelivery | null> {
  const g = (globalThis as any).game;
  const isGM = !!g?.user?.isGM;
  const pending = powerNeedsDeliveryChoice(item, actor);
  if (!pending && !isGM) {
    g?.ui?.notifications?.info?.('This Delivery is fixed. Only the GM can change it.');
    return null;
  }
  const options = pending
    ? deliveryChoicesForItem(item, actorPowers(actor))
    : allowedDeliveriesForTemplate(item?.system?.templateId);
  if (!options.length) return null;
  if (!pending && options.length < 2) {
    g?.ui?.notifications?.info?.(`${item.name}: only ${POWER_DELIVERY_LABELS[options[0]!]} is legal for this Active.`);
    return null;
  }
  const DialogV2 = (globalThis as any).foundry?.applications?.api?.DialogV2;
  if (!DialogV2?.wait) return null;

  const current = effectivePowerDelivery(item, actor);
  const preset = current && options.includes(current) ? current : options[0]!;
  const castNow = String(item?.system?.castingAttribute || 'intellect');
  const radios = options
    .map(
      (d) => `<label class="pd-choice">
        <input type="radio" name="delivery" value="${d}" ${d === preset ? 'checked' : ''} />
        <i class="fas ${POWER_DELIVERY_ICONS[d]}"></i> <strong>${POWER_DELIVERY_LABELS[d]}</strong>
        <span class="pd-hint">${escapeHtml(DELIVERY_HINTS[d])}</span>
      </label>`,
    )
    .join('');
  const castingSelect = options.includes('spell')
    ? `<label class="pd-casting">Casting Attribute (Spell only)
        <select name="castingAttribute">${CASTING_ATTRIBUTES.map(
          (a) => `<option value="${a}" ${a === castNow ? 'selected' : ''}>${a.charAt(0).toUpperCase()}${a.slice(1)}</option>`,
        ).join('')}</select>
      </label>`
    : '';
  const intro = pending
    ? `<p><strong>${escapeHtml(item.name)}</strong> has no Delivery yet. Choose once — it is fixed afterwards.</p>`
    : `<p><strong>GM override</strong> for <strong>${escapeHtml(item.name)}</strong>. Players cannot change a fixed Delivery.</p>`;

  const result = await DialogV2.wait({
    window: { title: `Delivery — ${item.name}`, icon: 'fa-solid fa-route' },
    position: { width: 460 },
    content: `<div class="ms-power-delivery-dialog">${intro}<div class="pd-choices">${radios}</div>${castingSelect}</div>`,
    rejectClose: false,
    buttons: [
      {
        action: 'ok',
        label: pending ? 'Fix Delivery' : 'Override',
        icon: 'fa-solid fa-check',
        default: true,
        callback: (_ev: Event, button: any) => {
          const form = button?.form ?? button?.closest?.('form');
          const val = (name: string) => form?.elements?.namedItem?.(name);
          return {
            delivery: String(val('delivery')?.value || ''),
            castingAttribute: String(val('castingAttribute')?.value || 'intellect'),
          };
        },
      },
      { action: 'cancel', label: 'Cancel', icon: 'fa-solid fa-xmark' },
    ],
  });
  if (!result || typeof result !== 'object') return null;
  const chosen = (result as any).delivery;
  if (!isPowerDelivery(chosen) || !options.includes(chosen)) return null;

  if (chosen === 'spell' && item?.system?.isSpell !== true && !powerHasConfiguredSpecial(item.system ?? {})) {
    const others = actorPowers(actor).filter((p) => p.id !== item.id);
    const mr = getRulesMasteryRank(actor);
    if (!canLearnAnotherSpeciallessSpell(countSpeciallessSpells(others), mr)) {
      g?.ui?.notifications?.error?.(`Spell Powers without a Special are limited to Mastery Rank (${mr}).`);
      return null;
    }
  }

  await item.update(
    deliveryUpdateData(chosen, { castingAttribute: (result as any).castingAttribute }),
  );
  g?.ui?.notifications?.info?.(`${item.name}: Delivery ${POWER_DELIVERY_LABELS[chosen]}.`);
  return chosen;
}

/** Walk every Active that still needs a Delivery (one dialog each). */
export async function promptPendingPowerDeliveries(actor: any): Promise<number> {
  let fixed = 0;
  for (const item of actorPowers(actor)) {
    if (!powerNeedsDeliveryChoice(item, actor)) continue;
    const d = await promptPowerDeliveryChoice(actor, item);
    if (!d) break;
    fixed += 1;
  }
  return fixed;
}

/** Ready-time reminder for players whose characters still have pending Actives. */
export function notifyPendingPowerDeliveries(): void {
  const g = (globalThis as any).game;
  const user = g?.user;
  if (!user || user.isGM) return;
  const actor = user.character;
  if (!actor || actor.type !== 'character') return;
  const pending = actorPowers(actor).filter((p) => powerNeedsDeliveryChoice(p, actor));
  if (!pending.length) return;
  g?.ui?.notifications?.warn?.(
    `${actor.name}: ${pending.length} Active Power(s) need a Delivery (Martial / Spell / Trap). Open the sheet → Powers → "Delivery wählen".`,
    { permanent: true },
  );
}
