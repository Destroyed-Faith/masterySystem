/**
 * Summons V2 — universal Summon Bond rules (Players Guide / agent.md v0.9.8).
 *
 * Tokens = Bound Stones × 8 (first stone included).
 * One Movement Mode (Walking or Flying only, each 8–16 m). Bond- vs Body-scoped upgrades.
 * No Familiar / Companion / Host chassis. Legacy Swimming/Climbing collapse to Walking.
 */
export type SummonMovementMode = 'walking' | 'flying';
export type SharedSenseGroup = 'sight' | 'hearing' | 'tasteSmell' | 'touchPressure';
export declare const SUMMON_MOVEMENT_MODES: {
    value: SummonMovementMode;
    label: string;
    baseM: number;
    maxM: number;
}[];
/** PG "One Movement Mode": every chosen mode begins at 8 m (cap 16 m). */
export declare function baseMovementM(mode: SummonMovementMode | string): number;
/** Max +2 m purchases until the 16 m cap. */
export declare function maxMovementPurchases(mode: SummonMovementMode | string): number;
/** Normalize; only Walking / Flying. Legacy Swimming / Climbing → Walking. */
export declare function normalizeMovementMode(mode: string | undefined): SummonMovementMode;
export declare const SHARED_SENSE_GROUPS: {
    value: SharedSenseGroup;
    label: string;
}[];
export declare const BASE_SUMMON: {
    readonly hp: 10;
    readonly armor: 0;
    readonly evade: 4;
    readonly attackDice: 2;
    readonly damageDice: 1;
    readonly movementM: 8;
    readonly summonAttacks: 1;
};
export declare const SUMMON_CAPS: {
    readonly maxMovementM: 16;
    /** Total Summon Attacks per Bond per Round (1 base + Extra Attack purchases). */
    readonly maxSummonAttacks: 3;
    /** Extra Attack purchases (each +1 Attack). 1 + 2 = 3 total. */
    readonly maxExtraAttackPurchases: 2;
    /**
     * Fallback Special(X) max when no owner MR is supplied.
     * Prefer {@link maxSummonSpecialValue} (MR 2–3 → 4, MR 4+ → 8).
     */
    readonly maxSpecialValue: 4;
    /** Normal Bound Stone → Summon Tokens (Players Guide). */
    readonly tokensPerStone: 8;
    readonly extraBodyTokenCost: 2;
    readonly sharedSenseTokenCost: 2;
    readonly skillDiceTokenCost: 1;
    readonly skillDicePerPurchase: 2;
    readonly extraAttackTokenCost: 8;
    /**
     * Special(X) costs 4×X Tokens including the first point (Homebrewery SoT).
     * Unlocking Special Access buys Special(1) for 4 Tokens; each +1 Value costs 4 more.
     */
    readonly specialTokenCostPerPoint: 4;
    /** @deprecated Alias for Special(1) unlock cost — equals specialTokenCostPerPoint. */
    readonly specialAccessTokenCost: 4;
    /** @deprecated Per-+1 cost under 4×X model — equals specialTokenCostPerPoint. */
    readonly specialValueTokenCost: 4;
    readonly hpTokenCost: 1;
    readonly hpGain: 20;
    readonly armorTokenCost: 2;
    readonly armorGain: 4;
    readonly evadeTokenCost: 2;
    readonly evadeGain: 4;
    readonly attackTokenCost: 2;
    readonly attackDiceGain: 2;
    readonly damageTokenCost: 2;
    readonly damageDiceGain: 1;
    readonly movementTokenCost: 1;
    readonly movementGainM: 2;
};
/**
 * One Special max by owner Mastery Rank (Homebrewery SoT):
 * MR 2–3 → Special(4); MR 4–5 → Special(8); MR 6+ → Special(8).
 */
export declare function maxSummonSpecialValue(ownerMasteryRank: number): number;
/**
 * Summon upgrade MR bands (Homebrewery Maximum columns):
 * MR ≤3 → MR 2 column; MR 4–5 → MR 4; MR ≥6 → MR 6.
 */
export type SummonMrBand = 0 | 1 | 2;
export declare function summonMrBand(ownerMasteryRank: number): SummonMrBand;
/** Absolute maxima per MR band (Homebrewery Summon Bond table). */
export declare const SUMMON_BAND_CAPS: {
    readonly hp: readonly [90, 170, 330];
    /** Shared Defense = Armor + (Evade − 4). */
    readonly sharedDefense: readonly [8, 16, 32];
    readonly attackDice: readonly [10, 20, 40];
    readonly damageDice: readonly [10, 16, 40];
    readonly movementM: readonly [16, 16, 16];
};
/** Shared Defense from purchased Armor/Evade (starting Evade 4 is free). */
export declare function sharedDefenseOf(armor: number, evade: number): number;
export declare function maxSummonHp(ownerMasteryRank: number): number;
export declare function maxSummonSharedDefense(ownerMasteryRank: number): number;
export declare function maxSummonAttackDice(ownerMasteryRank: number): number;
export declare function maxSummonDamageDice(ownerMasteryRank: number): number;
/** Max Attack purchases (+2d8 each) until the MR-band Attack die cap. */
export declare function maxAttackPurchasesForMr(ownerMasteryRank: number): number;
/** Max Damage purchases (+1d8 each) until the MR-band Damage die cap. */
export declare function maxDamagePurchasesForMr(ownerMasteryRank: number): number;
/** Max HP purchases (+20 each) until the MR-band HP cap. */
export declare function maxHpPurchasesForMr(ownerMasteryRank: number): number;
/**
 * Eligible Specials for Summon Bond Special Access (Homebrewery SoT — seven only).
 * Push / Pull is one Bond choice; Push vs Pull meter direction is resolved at Bond time.
 */
export declare const SUMMON_ELIGIBLE_SPECIALS: {
    id: string;
    label: string;
}[];
/** Bond-time direction for the Push / Pull Special (X = meters). */
export type SummonPushPullMode = 'push' | 'pull';
export declare const SUMMON_PUSH_PULL_MODES: {
    id: SummonPushPullMode;
    label: string;
}[];
export declare function isSummonEligibleSpecial(id: string | null | undefined): boolean;
export declare function isSummonPushPullSpecial(id: string | null | undefined): boolean;
export declare function normalizeSummonPushPullMode(mode: string | null | undefined): SummonPushPullMode | null;
/**
 * Combat/NPC special id for a Bond Special.
 * Push / Pull becomes `push` or `pull` from the Bond direction choice; X remains meters.
 */
export declare function resolveSummonCombatSpecialKey(specialKey: string | null | undefined, pushPullMode?: string | null): string | null;
/** Display label for Bond preview / sheets, e.g. Push(4) or Challenge(2). */
export declare function formatSummonSpecialDisplay(specialKey: string | null | undefined, specialValue: number, pushPullMode?: string | null): string;
export type SummonBodyUpgradeSpend = {
    hpPurchases: number;
    armorPurchases: number;
    evadePurchases: number;
    sharedSenses: SharedSenseGroup[];
    /** Canonical powers: token cost already computed. */
    powerTokenCosts: number[];
};
export type SummonBondUpgradeSpend = {
    attackPurchases: number;
    damagePurchases: number;
    movementPurchases: number;
    extraAttackPurchases: number;
    specialAccess: boolean;
    specialValuePurchases: number;
    skillDicePurchases: number;
    /** Number of additional bodies beyond the first (each costs 2 tokens for the body slot). */
    additionalBodies: number;
    bodies: SummonBodyUpgradeSpend[];
};
/** Summon Tokens from Bound Stones only (×8 per stone). */
export declare function summonTokensFromStones(boundStoneCount: number): number;
/** Max Power Level by owner Mastery Rank. */
export declare function maxSummonPowerLevel(ownerMasteryRank: number): number;
/** Power Token Cost = ceil(PP / 10). Purchased powers have a minimum of 1 Token. */
export declare function powerTokenCostFromPp(pp: number): number;
/** Standard reference costs when PP is not available. */
export declare function standardPowerTokenCost(powerType: 'active' | 'passive' | 'reaction' | 'activeBuff' | 'movement', powerLevel: number, movementPp?: number): number;
export declare function legacyMovementTypeToMode(raw: string | undefined): SummonMovementMode;
export type ComputedSummonBody = {
    hp: number;
    armor: number;
    evade: number;
    sharedSenses: SharedSenseGroup[];
    powerTokensSpent: number;
};
export type ComputedSummonBond = {
    attackDice: number;
    damageDice: number;
    movementM: number;
    summonAttacks: number;
    specialValue: number;
    hasSpecialAccess: boolean;
    skillDiceTotal: number;
    bodyCount: number;
    bodies: ComputedSummonBody[];
    tokensSpent: number;
    tokensAvailable: number;
    tokensRemaining: number;
    bondUpgradeTokens: number;
    skillTokens: number;
    specialTokens: number;
    extraBodyTokens: number;
    bodyTokens: number[];
    errors: string[];
    warnings: string[];
};
export type BondValidityStatus = 'valid' | 'needsRitual' | 'overBudget' | 'invalidUntilFixed';
export declare function classifyBondStatus(opts: {
    hardErrors: string[];
    overBudget: boolean;
    needsRedistribution: boolean;
}): BondValidityStatus;
export declare const BOND_STATUS_LABEL: Record<BondValidityStatus, string>;
export declare function emptyBodySpend(): SummonBodyUpgradeSpend;
/** Hard sanity cap — no purchase field may exceed this even with huge token pools. */
export declare const MAX_PURCHASE_HARD_CAP = 99;
export declare function computeSummonBond(opts: {
    boundStoneCount: number;
    /**
     * Unspent Token credit from retired Summon Skill Dice purchases.
     */
    skillDiceTokenCredit?: number;
    movementMode: SummonMovementMode;
    spend: SummonBondUpgradeSpend;
    /** Owner Mastery Rank — drives Special(X) cap (4 / 8 / 8). */
    ownerMasteryRank?: number;
}): ComputedSummonBond;
/** Default empty spend for a freshly created bond (tokens unspent). */
export declare function emptyBondSpend(bodyCount?: number): SummonBondUpgradeSpend;
//# sourceMappingURL=summon-bond-rules.d.ts.map