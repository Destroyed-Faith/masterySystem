/**
 * Active Power Delivery (Core: "Delivery: Martial, Spell or Trap").
 *
 * The Delivery belongs to the Power: chosen when learned, never changed by the
 * player afterwards. Spell is legal only for Ranged Actives, Trap only for Melee
 * Actives, Martial for every Active. The same Power with another Delivery is a
 * separate Power (separate purchase).
 */
import type { PowerDelivery } from '../types/item.js';
export type { PowerDelivery };
export declare const POWER_DELIVERIES: readonly PowerDelivery[];
export declare const POWER_DELIVERY_LABELS: Record<PowerDelivery, string>;
export declare const POWER_DELIVERY_ICONS: Record<PowerDelivery, string>;
export declare function isPowerDelivery(value: unknown): value is PowerDelivery;
/** Mind Illusion / Mind Probe / Mental Control are always Spells. */
export declare function isMentalActiveTemplateId(templateId: unknown): boolean;
/** Deliveries a catalogue Active may be learned with. Empty for non-Actives. */
export declare function allowedDeliveriesForTemplate(templateId: unknown): PowerDelivery[];
/** Granted by an Echo / Artifact rather than learned: never asks for a Delivery. */
export declare function isGrantedPowerItem(item: any): boolean;
/** Explicitly stored Delivery (no inference). */
export declare function storedPowerDelivery(item: any): PowerDelivery | null;
/**
 * Delivery of an Active power item, inferring legacy data where unambiguous:
 * stored field → `isSpell` → the only legal option → legacy items without a
 * template stay Martial. `null` = the player still has to choose.
 */
export declare function resolvePowerDelivery(item: any): PowerDelivery | null;
/** Player-learned Active on a character that has no Delivery yet. */
export declare function powerNeedsDeliveryChoice(item: any, actor?: any): boolean;
/**
 * Delivery used at the table. NPC / granted Actives without a choice fall back
 * to Martial; a character's pending Active returns `null` (not usable yet).
 */
export declare function effectivePowerDelivery(item: any, actor?: any): PowerDelivery | null;
/** Identity of a learned Power without its Delivery (template + chosen Special). */
export declare function powerBaseKey(input: {
    templateId?: unknown;
    chosenSpecial?: {
        key?: unknown;
    } | null;
}): string;
export interface OwnedDeliverySummary {
    /** Deliveries already fixed on owned copies of this Power. */
    owned: Set<PowerDelivery>;
    /** Copies that still need a Delivery choice. */
    pending: number;
    /** All owned copies (fixed + pending). */
    total: number;
}
/** Which Deliveries of one Power (by base key) an actor already owns. */
export declare function summarizeOwnedDeliveries(powers: Iterable<any>, baseKey: string, opts?: {
    excludeItemId?: string;
}): OwnedDeliverySummary;
/** Deliveries still learnable for this Power (owned ones removed). */
export declare function learnableDeliveries(templateId: unknown, summary: OwnedDeliverySummary): PowerDelivery[];
/** Options for a pending item's choice dialog (siblings' Deliveries removed). */
export declare function deliveryChoicesForItem(item: any, powers: Iterable<any>): PowerDelivery[];
/** Item update that fixes a Delivery (keeps `isSpell` in sync for Spell rules). */
export declare function deliveryUpdateData(delivery: PowerDelivery, opts?: {
    castingAttribute?: string;
}): Record<string, unknown>;
/** Delivery a freshly built catalogue item stores ('' = ask the player). */
export declare function initialDeliveryForNewPower(templateId: unknown, opts: {
    delivery?: PowerDelivery | null;
    isSpell?: boolean;
}): PowerDelivery | '';
//# sourceMappingURL=power-delivery.d.ts.map