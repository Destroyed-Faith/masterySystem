/**
 * Absorption — closed premium Passive subsystem (Rules v0.9.9.5).
 *
 * No extra HP. Each Health Bar Scarred by eligible hostile damage is one
 * trigger (max 4 per combat) and grants Temporary Colorless Stones equal to
 * the Passive's stone rate. Stones arrive Ready and expire at combat end.
 */
/** Find the Absorption Passive power item on an actor. */
export declare function findAbsorptionItem(actor: any): any | null;
/** v0.9.9.5: Absorption grants no extra HP. */
export declare function absorptionHpPerBar(_actor: any): number;
/** Active Buff: Absorption Stone Increase — printed extra Stones on first trigger/Round. */
export declare function getAbsorptionStoneIncreaseFromActiveBuff(actor: any): number;
/**
 * Grant Absorption stones for Health Bars that just became Scarred.
 * Returns stones granted (0 when the Passive is absent or the 4-trigger cap is full).
 */
export declare function grantAbsorptionForScarredBars(actor: any, newlyScarred: number): Promise<number>;
/** Combat end: clear Scar-trigger tracking and any leftover legacy Absorption flags. */
export declare function clearAbsorptionForCombat(combat: any, actors?: any[]): Promise<void>;
//# sourceMappingURL=absorption.d.ts.map