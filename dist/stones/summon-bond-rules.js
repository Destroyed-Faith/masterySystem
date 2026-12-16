/**
 * Summons V2 — universal Summon Bond rules (Players Guide / agent.md v0.9.8).
 *
 * Tokens = Bound Stones × 8 (first stone included).
 * One Movement Mode (Walking or Flying only, each 8–16 m). Bond- vs Body-scoped upgrades.
 * No Familiar / Companion / Host chassis. Legacy Swimming/Climbing collapse to Walking.
 */
export const SUMMON_MOVEMENT_MODES = [
    { value: 'walking', label: 'Walking', baseM: 8, maxM: 16 },
    { value: 'flying', label: 'Flying', baseM: 8, maxM: 16 },
];
/** PG "One Movement Mode": every chosen mode begins at 8 m (cap 16 m). */
export function baseMovementM(mode) {
    void normalizeMovementMode(mode);
    return 8;
}
/** Max +2 m purchases until the 16 m cap. */
export function maxMovementPurchases(mode) {
    const base = baseMovementM(mode);
    return Math.max(0, Math.floor((SUMMON_CAPS.maxMovementM - base) / SUMMON_CAPS.movementGainM));
}
/** Normalize; only Walking / Flying. Legacy Swimming / Climbing → Walking. */
export function normalizeMovementMode(mode) {
    const t = String(mode || '').toLowerCase();
    if (t === 'flying' || t === 'fly')
        return 'flying';
    return 'walking';
}
export const SHARED_SENSE_GROUPS = [
    { value: 'sight', label: 'Sight' },
    { value: 'hearing', label: 'Hearing' },
    { value: 'tasteSmell', label: 'Taste / Smell' },
    { value: 'touchPressure', label: 'Touch / Pressure' },
];
export const BASE_SUMMON = {
    hp: 10,
    armor: 0,
    evade: 4,
    attackDice: 2,
    damageDice: 1,
    movementM: 8,
    summonAttacks: 1,
};
export const SUMMON_CAPS = {
    maxMovementM: 16,
    /** Total Summon Attacks per Bond per Round (1 base + Extra Attack purchases). */
    maxSummonAttacks: 3,
    /** Extra Attack purchases (each +1 Attack). 1 + 2 = 3 total. */
    maxExtraAttackPurchases: 2,
    /**
     * Fallback Special(X) max when no owner MR is supplied.
     * Prefer {@link maxSummonSpecialValue} (MR 2–3 → 4, MR 4+ → 8).
     */
    maxSpecialValue: 4,
    /** Normal Bound Stone → Summon Tokens (Players Guide). */
    tokensPerStone: 8,
    extraBodyTokenCost: 2,
    sharedSenseTokenCost: 2,
    skillDiceTokenCost: 1,
    skillDicePerPurchase: 2,
    extraAttackTokenCost: 8,
    /**
     * Special(X) costs 4×X Tokens including the first point (Homebrewery SoT).
     * Unlocking Special Access buys Special(1) for 4 Tokens; each +1 Value costs 4 more.
     */
    specialTokenCostPerPoint: 4,
    /** @deprecated Alias for Special(1) unlock cost — equals specialTokenCostPerPoint. */
    specialAccessTokenCost: 4,
    /** @deprecated Per-+1 cost under 4×X model — equals specialTokenCostPerPoint. */
    specialValueTokenCost: 4,
    hpTokenCost: 1,
    hpGain: 20,
    armorTokenCost: 2,
    armorGain: 4,
    evadeTokenCost: 2,
    evadeGain: 4,
    attackTokenCost: 2,
    attackDiceGain: 2,
    damageTokenCost: 2,
    damageDiceGain: 1,
    movementTokenCost: 1,
    movementGainM: 2,
};
/**
 * One Special max by owner Mastery Rank (Homebrewery SoT):
 * MR 2–3 → Special(4); MR 4–5 → Special(8); MR 6+ → Special(8).
 */
export function maxSummonSpecialValue(ownerMasteryRank) {
    const mr = Math.max(1, Math.floor(Number(ownerMasteryRank) || 1));
    if (mr <= 3)
        return 4;
    return 8;
}
export function summonMrBand(ownerMasteryRank) {
    const mr = Math.max(1, Math.floor(Number(ownerMasteryRank) || 1));
    if (mr <= 3)
        return 0;
    if (mr <= 5)
        return 1;
    return 2;
}
/** Absolute maxima per MR band (Homebrewery Summon Bond table). */
export const SUMMON_BAND_CAPS = {
    hp: [90, 170, 330],
    /** Shared Defense = Armor + (Evade − 4). */
    sharedDefense: [8, 16, 32],
    attackDice: [10, 20, 40],
    damageDice: [10, 16, 40],
    movementM: [16, 16, 16],
};
/** Shared Defense from purchased Armor/Evade (starting Evade 4 is free). */
export function sharedDefenseOf(armor, evade) {
    const a = Math.max(0, Math.floor(Number(armor) || 0));
    const e = Math.max(0, Math.floor(Number(evade) || 0));
    return a + (e - BASE_SUMMON.evade);
}
export function maxSummonHp(ownerMasteryRank) {
    return SUMMON_BAND_CAPS.hp[summonMrBand(ownerMasteryRank)];
}
export function maxSummonSharedDefense(ownerMasteryRank) {
    return SUMMON_BAND_CAPS.sharedDefense[summonMrBand(ownerMasteryRank)];
}
export function maxSummonAttackDice(ownerMasteryRank) {
    return SUMMON_BAND_CAPS.attackDice[summonMrBand(ownerMasteryRank)];
}
export function maxSummonDamageDice(ownerMasteryRank) {
    return SUMMON_BAND_CAPS.damageDice[summonMrBand(ownerMasteryRank)];
}
/** Max Attack purchases (+2d8 each) until the MR-band Attack die cap. */
export function maxAttackPurchasesForMr(ownerMasteryRank) {
    const cap = maxSummonAttackDice(ownerMasteryRank);
    return Math.max(0, Math.floor((cap - BASE_SUMMON.attackDice) / SUMMON_CAPS.attackDiceGain));
}
/** Max Damage purchases (+1d8 each) until the MR-band Damage die cap. */
export function maxDamagePurchasesForMr(ownerMasteryRank) {
    const cap = maxSummonDamageDice(ownerMasteryRank);
    return Math.max(0, Math.floor((cap - BASE_SUMMON.damageDice) / SUMMON_CAPS.damageDiceGain));
}
/** Max HP purchases (+20 each) until the MR-band HP cap. */
export function maxHpPurchasesForMr(ownerMasteryRank) {
    const cap = maxSummonHp(ownerMasteryRank);
    return Math.max(0, Math.floor((cap - BASE_SUMMON.hp) / SUMMON_CAPS.hpGain));
}
/**
 * Eligible Specials for Summon Bond Special Access (Homebrewery SoT — seven only).
 * Push / Pull is one Bond choice; Push vs Pull meter direction is resolved at Bond time.
 */
export const SUMMON_ELIGIBLE_SPECIALS = [
    { id: 'challenge', label: 'Challenge' },
    { id: 'lacerate', label: 'Lacerate' },
    { id: 'slow', label: 'Slow' },
    { id: 'blight', label: 'Blight' },
    { id: 'mark', label: 'Mark' },
    { id: 'corrode', label: 'Corrode' },
    { id: 'push-pull', label: 'Push / Pull' },
];
export const SUMMON_PUSH_PULL_MODES = [
    { id: 'push', label: 'Push' },
    { id: 'pull', label: 'Pull' },
];
export function isSummonEligibleSpecial(id) {
    const key = String(id || '').trim().toLowerCase();
    if (!key)
        return false;
    return SUMMON_ELIGIBLE_SPECIALS.some((s) => s.id === key);
}
export function isSummonPushPullSpecial(id) {
    return String(id || '').trim().toLowerCase() === 'push-pull';
}
export function normalizeSummonPushPullMode(mode) {
    const m = String(mode || '').trim().toLowerCase();
    if (m === 'push' || m === 'pull')
        return m;
    return null;
}
/**
 * Combat/NPC special id for a Bond Special.
 * Push / Pull becomes `push` or `pull` from the Bond direction choice; X remains meters.
 */
export function resolveSummonCombatSpecialKey(specialKey, pushPullMode) {
    const key = String(specialKey || '').trim().toLowerCase();
    if (!key)
        return null;
    if (key === 'push-pull') {
        return normalizeSummonPushPullMode(pushPullMode) ?? null;
    }
    return key;
}
/** Display label for Bond preview / sheets, e.g. Push(4) or Challenge(2). */
export function formatSummonSpecialDisplay(specialKey, specialValue, pushPullMode) {
    const combatKey = resolveSummonCombatSpecialKey(specialKey, pushPullMode);
    if (!combatKey || specialValue <= 0)
        return 'None';
    const label = combatKey === 'push'
        ? 'Push'
        : combatKey === 'pull'
            ? 'Pull'
            : SUMMON_ELIGIBLE_SPECIALS.find((s) => s.id === combatKey)?.label ?? combatKey;
    return `${label}(${specialValue})`;
}
/** Summon Tokens from Bound Stones only (×8 per stone). */
export function summonTokensFromStones(boundStoneCount) {
    const stones = Math.max(0, Math.floor(Number(boundStoneCount) || 0));
    return stones * SUMMON_CAPS.tokensPerStone;
}
/** Max Power Level by owner Mastery Rank. */
export function maxSummonPowerLevel(ownerMasteryRank) {
    const mr = Math.max(1, Math.floor(Number(ownerMasteryRank) || 1));
    if (mr <= 2)
        return 4;
    if (mr === 3)
        return 8;
    if (mr === 4)
        return 12;
    return 16;
}
/** Power Token Cost = ceil(PP / 10). Purchased powers have a minimum of 1 Token. */
export function powerTokenCostFromPp(pp) {
    const n = Math.max(0, Math.floor(Number(pp) || 0));
    if (n <= 0)
        return 0;
    return Math.max(1, Math.ceil(n / 10));
}
/** Standard reference costs when PP is not available. */
export function standardPowerTokenCost(powerType, powerLevel, movementPp) {
    const lvl = Math.max(1, Math.min(16, Math.floor(Number(powerLevel) || 1)));
    switch (powerType) {
        case 'active':
            return 3 * lvl;
        case 'passive':
        case 'reaction':
            return 2 * lvl;
        case 'activeBuff':
            return 3 * lvl + 1;
        case 'movement':
            return powerTokenCostFromPp(movementPp ?? 0);
        default:
            return 0;
    }
}
export function legacyMovementTypeToMode(raw) {
    return normalizeMovementMode(raw);
}
export function classifyBondStatus(opts) {
    if (opts.hardErrors.length)
        return 'invalidUntilFixed';
    if (opts.overBudget)
        return 'overBudget';
    if (opts.needsRedistribution)
        return 'needsRitual';
    return 'valid';
}
export const BOND_STATUS_LABEL = {
    valid: 'Valid',
    needsRitual: 'Needs Ritual',
    overBudget: 'Over Budget',
    invalidUntilFixed: 'Invalid Until Fixed',
};
export function emptyBodySpend() {
    return {
        hpPurchases: 0,
        armorPurchases: 0,
        evadePurchases: 0,
        sharedSenses: [],
        powerTokenCosts: [],
    };
}
/** Hard sanity cap — no purchase field may exceed this even with huge token pools. */
export const MAX_PURCHASE_HARD_CAP = 99;
function floorPurchase(raw) {
    const n = typeof raw === 'number' ? raw : parseInt(String(raw ?? ''), 10);
    if (!Number.isFinite(n) || n < 0)
        return 0;
    return Math.min(MAX_PURCHASE_HARD_CAP, Math.floor(n));
}
export function computeSummonBond(opts) {
    const errors = [];
    const warnings = [];
    const stones = Math.max(0, Math.floor(Number(opts.boundStoneCount) || 0));
    const credit = Math.max(0, Math.floor(Number(opts.skillDiceTokenCredit) || 0));
    const available = summonTokensFromStones(stones) + credit;
    const spend = opts.spend;
    const specialCap = maxSummonSpecialValue(opts.ownerMasteryRank ?? 1);
    let tokensSpent = 0;
    const add = (n) => {
        tokensSpent += n;
    };
    const attackPurchases = floorPurchase(spend.attackPurchases);
    const damagePurchases = floorPurchase(spend.damagePurchases);
    const movementPurchases = floorPurchase(spend.movementPurchases);
    const extraAttackPurchases = floorPurchase(spend.extraAttackPurchases);
    const specialValuePurchases = floorPurchase(spend.specialValuePurchases);
    // Skill Dice purchases are retired. Still counted until migration credits them,
    // so pre-migration Bonds do not silently free Tokens mid-compute.
    const skillDicePurchases = floorPurchase(spend.skillDicePurchases);
    const additionalBodies = floorPurchase(spend.additionalBodies);
    const bondCore = attackPurchases * SUMMON_CAPS.attackTokenCost +
        damagePurchases * SUMMON_CAPS.damageTokenCost +
        movementPurchases * SUMMON_CAPS.movementTokenCost +
        extraAttackPurchases * SUMMON_CAPS.extraAttackTokenCost;
    // Special(X) costs 4×X Tokens (Access unlocks Special(1); Value purchases add +1 each).
    const specialValue = spend.specialAccess ? 1 + specialValuePurchases : 0;
    const specialTokens = specialValue * SUMMON_CAPS.specialTokenCostPerPoint;
    const skillTokens = skillDicePurchases * SUMMON_CAPS.skillDiceTokenCost;
    const extraBodyTokens = additionalBodies * SUMMON_CAPS.extraBodyTokenCost;
    add(bondCore);
    add(specialTokens);
    add(skillTokens);
    add(extraBodyTokens);
    if (skillDicePurchases > 0) {
        warnings.push('Summon Skill Dice purchases are retired. Run the Skill Dice Token credit migration to free those Tokens as unspent credit.');
    }
    const bodyCount = 1 + additionalBodies;
    const bodySpends = [];
    for (let i = 0; i < bodyCount; i++) {
        bodySpends.push(spend.bodies[i] ? { ...spend.bodies[i] } : emptyBodySpend());
    }
    const ownerMr = opts.ownerMasteryRank ?? 1;
    const hpCap = maxSummonHp(ownerMr);
    const sharedDefCap = maxSummonSharedDefense(ownerMr);
    const attackCap = maxSummonAttackDice(ownerMr);
    const damageCap = maxSummonDamageDice(ownerMr);
    const maxHpPurchases = maxHpPurchasesForMr(ownerMr);
    const maxAttackPurchases = maxAttackPurchasesForMr(ownerMr);
    const maxDamagePurchases = maxDamagePurchasesForMr(ownerMr);
    const bodyTokens = [];
    const bodies = bodySpends.map((b, bodyIndex) => {
        const hpP = floorPurchase(b.hpPurchases);
        const arP = floorPurchase(b.armorPurchases);
        const evP = floorPurchase(b.evadePurchases);
        const senses = Array.from(new Set(b.sharedSenses || []));
        // Catalogue Powers are not purchasable for Summons (Homebrewery): ignore legacy costs.
        const powerCosts = (b.powerTokenCosts || []).map((c) => floorPurchase(c));
        const legacyPowerTokens = powerCosts.reduce((s, c) => s + c, 0);
        if (legacyPowerTokens > 0) {
            warnings.push(`Body ${bodyIndex + 1}: catalogue Power Token costs are retired; remove purchased Powers before applying the Bond Ritual.`);
        }
        const bodySpent = hpP * SUMMON_CAPS.hpTokenCost +
            arP * SUMMON_CAPS.armorTokenCost +
            evP * SUMMON_CAPS.evadeTokenCost +
            senses.length * SUMMON_CAPS.sharedSenseTokenCost;
        bodyTokens.push(bodySpent);
        add(bodySpent);
        const hp = BASE_SUMMON.hp + hpP * SUMMON_CAPS.hpGain;
        const armor = BASE_SUMMON.armor + arP * SUMMON_CAPS.armorGain;
        const evade = BASE_SUMMON.evade + evP * SUMMON_CAPS.evadeGain;
        if (hpP > maxHpPurchases || hp > hpCap) {
            errors.push(`Body ${bodyIndex + 1}: HP ${hp} exceeds MR-band cap ${hpCap}.`);
        }
        const sharedDef = sharedDefenseOf(armor, evade);
        if (sharedDef > sharedDefCap) {
            errors.push(`Body ${bodyIndex + 1}: Shared Defense ${sharedDef} (Armor ${armor} + (Evade ${evade} − 4)) exceeds MR-band cap ${sharedDefCap}.`);
        }
        return {
            hp,
            armor,
            evade,
            sharedSenses: senses,
            powerTokensSpent: 0,
        };
    });
    const movementMode = normalizeMovementMode(opts.movementMode);
    const baseMove = baseMovementM(movementMode);
    const maxPurchases = maxMovementPurchases(movementMode);
    if (movementPurchases > maxPurchases) {
        errors.push(`Movement purchases ${movementPurchases} exceed max ${maxPurchases} for ${movementMode} (base ${baseMove} m → cap ${SUMMON_CAPS.maxMovementM} m).`);
    }
    const movementM = baseMove + movementPurchases * SUMMON_CAPS.movementGainM;
    if (movementM > SUMMON_CAPS.maxMovementM) {
        errors.push(`Movement ${movementM} m exceeds cap ${SUMMON_CAPS.maxMovementM} m.`);
    }
    const rawAttackDice = BASE_SUMMON.attackDice + attackPurchases * SUMMON_CAPS.attackDiceGain;
    if (attackPurchases > maxAttackPurchases || rawAttackDice > attackCap) {
        errors.push(`Attack ${rawAttackDice}d8 exceeds MR-band cap ${attackCap}d8.`);
    }
    const rawDamageDice = BASE_SUMMON.damageDice + damagePurchases * SUMMON_CAPS.damageDiceGain;
    if (damagePurchases > maxDamagePurchases || rawDamageDice > damageCap) {
        errors.push(`Damage ${rawDamageDice}d8 exceeds MR-band cap ${damageCap}d8.`);
    }
    if (extraAttackPurchases > SUMMON_CAPS.maxExtraAttackPurchases) {
        errors.push(`Extra Attack purchases ${extraAttackPurchases} exceed max ${SUMMON_CAPS.maxExtraAttackPurchases} (${SUMMON_CAPS.maxSummonAttacks} Summon Attacks total).`);
    }
    const summonAttacks = BASE_SUMMON.summonAttacks + extraAttackPurchases;
    if (summonAttacks > SUMMON_CAPS.maxSummonAttacks) {
        errors.push(`Summon Attacks ${summonAttacks} exceed cap ${SUMMON_CAPS.maxSummonAttacks}.`);
    }
    if (specialValuePurchases > 0 && !spend.specialAccess) {
        errors.push('Special Value requires Special Access.');
    }
    if (specialValue > specialCap) {
        errors.push(`Special value ${specialValue} exceeds Special(${specialCap}).`);
    }
    if (tokensSpent > available) {
        errors.push(`Spent ${tokensSpent} Tokens but only ${available} available.`);
    }
    const byTok = (cost) => Math.floor(Math.max(0, available) / Math.max(1, cost));
    const displayAttack = Math.min(attackPurchases, byTok(SUMMON_CAPS.attackTokenCost), maxAttackPurchases);
    const displayDamage = Math.min(damagePurchases, byTok(SUMMON_CAPS.damageTokenCost), maxDamagePurchases);
    const displaySkill = Math.min(skillDicePurchases, byTok(SUMMON_CAPS.skillDiceTokenCost));
    const tokenHpCap = BASE_SUMMON.hp + byTok(SUMMON_CAPS.hpTokenCost) * SUMMON_CAPS.hpGain;
    return {
        attackDice: Math.min(attackCap, BASE_SUMMON.attackDice + displayAttack * SUMMON_CAPS.attackDiceGain),
        damageDice: Math.min(damageCap, BASE_SUMMON.damageDice + displayDamage * SUMMON_CAPS.damageDiceGain),
        movementM: Math.min(SUMMON_CAPS.maxMovementM, movementM),
        summonAttacks: Math.min(SUMMON_CAPS.maxSummonAttacks, summonAttacks),
        specialValue: Math.min(specialCap, specialValue),
        hasSpecialAccess: !!spend.specialAccess,
        skillDiceTotal: displaySkill * SUMMON_CAPS.skillDicePerPurchase,
        bodyCount,
        bodies: bodies.map((b) => {
            const clampedHp = Math.min(b.hp, tokenHpCap, hpCap);
            let armor = b.armor;
            let evade = b.evade;
            // Soft-clamp preview so Shared Defense never exceeds the MR-band cap.
            while (sharedDefenseOf(armor, evade) > sharedDefCap) {
                if (armor > BASE_SUMMON.armor)
                    armor -= SUMMON_CAPS.armorGain;
                else if (evade > BASE_SUMMON.evade)
                    evade -= SUMMON_CAPS.evadeGain;
                else
                    break;
            }
            return {
                ...b,
                hp: clampedHp,
                armor,
                evade,
            };
        }),
        tokensSpent,
        tokensAvailable: available,
        tokensRemaining: available - tokensSpent,
        bondUpgradeTokens: bondCore + extraBodyTokens,
        skillTokens,
        specialTokens,
        extraBodyTokens,
        bodyTokens,
        errors,
        warnings,
    };
}
/** Default empty spend for a freshly created bond (tokens unspent). */
export function emptyBondSpend(bodyCount = 1) {
    const n = Math.max(1, bodyCount);
    return {
        attackPurchases: 0,
        damagePurchases: 0,
        movementPurchases: 0,
        extraAttackPurchases: 0,
        specialAccess: false,
        specialValuePurchases: 0,
        skillDicePurchases: 0,
        additionalBodies: n - 1,
        bodies: Array.from({ length: n }, () => emptyBodySpend()),
    };
}
//# sourceMappingURL=summon-bond-rules.js.map