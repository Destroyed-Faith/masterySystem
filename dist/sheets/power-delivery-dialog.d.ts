/**
 * Delivery choice for learned Actives that predate the Delivery field, plus the
 * GM override. Players choose once; afterwards only the GM may change it.
 */
import { type PowerDelivery } from '../utils/power-delivery.js';
export interface PowerDeliveryBadge {
    key: PowerDelivery | 'pending';
    label: string;
    icon: string;
    pending: boolean;
    title: string;
}
/** Sheet context: Delivery badge per Active + the list still waiting for a choice. */
export declare function buildPowerDeliveryContext(actor: any): {
    powerDeliveryById: Record<string, PowerDeliveryBadge>;
    pendingDeliveryPowers: Array<{
        id: string;
        name: string;
    }>;
};
/**
 * Ask for (player) or override (GM) the Delivery of one Active.
 * Returns the stored Delivery, or null when cancelled / not allowed.
 */
export declare function promptPowerDeliveryChoice(actor: any, item: any): Promise<PowerDelivery | null>;
/** Walk every Active that still needs a Delivery (one dialog each). */
export declare function promptPendingPowerDeliveries(actor: any): Promise<number>;
/** Ready-time reminder for players whose characters still have pending Actives. */
export declare function notifyPendingPowerDeliveries(): void;
//# sourceMappingURL=power-delivery-dialog.d.ts.map