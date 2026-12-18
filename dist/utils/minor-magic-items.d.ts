/**
 * Minor Magic Items — store one use of a purchased Active Power in a
 * temporary object (potion, grenade, rune, prepared weapon, charm).
 *
 * Create / replace only during a Safe Haven Rest. Give and Shatter anytime.
 * No Stones. Only the raw Power is stored; the user rolls their own pool and
 * Keep (Martial: with their own weapon). Never prepared as a Trap.
 */
export declare const MINOR_MAGIC_FLAG = "minorMagic";
export declare const MINOR_MAGIC_LEDGER_FLAG = "minorMagicLedger";
export declare const MINOR_MAGIC_REST_FLAG = "minorMagicRest";
export declare const MINOR_MAGIC_FORMS: readonly ["potion", "grenade", "rune", "weapon", "charm"];
export type MinorMagicForm = (typeof MINOR_MAGIC_FORMS)[number];
/** True for a PC assigned to a player — not GM-only character sheets or NPCs. */
export declare function isPlayerCharacterActor(actor: any): boolean;
export declare const MINOR_MAGIC_FORM_LABELS: Record<string, string>;
export declare function minorMagicFormLabel(form: string | null | undefined): string;
export interface MinorMagicAttackPool {
    attribute: string;
    numDice: number;
    keepDice: number;
}
export interface MinorMagicSnapshot {
    powerId: string;
    powerName: string;
    templateId: string;
    templateName: string;
    powerLevel: number;
    definitionRank: number;
    category: 'active';
    actionCost: string;
    isSpell: boolean;
    castingAttribute: string;
    /** Martial or Spell (a Trap-delivery Power resolves as Martial from an item). */
    delivery?: 'martial' | 'spell';
    /** Power tree / school — picks the user's Martial attack Attribute. */
    tree?: string;
    /** Legacy (pre-rework) items only: the creator's pool. Never read for rolls. */
    attackPool?: MinorMagicAttackPool;
    damage: string;
    healing: string;
    range: string;
    aoe: string;
    aoeShape: string;
    targets: number | null;
    duration: string;
    specials: string;
    effect: string;
    chosenSpecialKey: string;
}
export interface MinorMagicItemFlag {
    creatorId: string;
    creatorName: string;
    /** Stable id that survives being given to another character. */
    instanceId?: string;
    form: MinorMagicForm;
    released?: boolean;
    snapshot: MinorMagicSnapshot;
}
export interface MinorMagicLedger {
    itemIds: string[];
    /** Display names for given-away items (keyed by instance id). */
    labels?: Record<string, string>;
    /** Who currently carries each charge (instance id → actor id). */
    holders?: Record<string, string>;
}
/** Delete option: the item is moving to another actor, not being spent. */
export declare const MINOR_MAGIC_TRANSFER_DELETE = "masterySystemMinorMagicTransfer";
export declare function emptyMinorMagicLedger(): MinorMagicLedger;
export declare function normalizeMinorMagicLedger(raw: unknown): MinorMagicLedger;
export declare function ledgerKeyForMinorMagic(flag: Pick<MinorMagicItemFlag, 'instanceId'> | null | undefined, itemId?: string): string;
export declare function newMinorMagicInstanceId(fallback?: string): string;
export declare function prepareMinorMagicFlagForTransfer(flag: MinorMagicItemFlag, sourceItemId: string): MinorMagicItemFlag;
export declare function shouldReleaseMinorMagicOnDelete(flag: MinorMagicItemFlag | null | undefined, options?: Record<string, unknown> | null): boolean;
export declare function countHeldMinorMagicItems(ledger: MinorMagicLedger): number;
export declare function applyCreateToLedger(ledger: MinorMagicLedger, itemId: string, label?: string, holderActorId?: string): MinorMagicLedger;
export declare function applyHolderToLedger(ledger: MinorMagicLedger, itemId: string, holderActorId: string): MinorMagicLedger;
export declare function applyReleaseToLedger(ledger: MinorMagicLedger, itemId: string): MinorMagicLedger | null;
export declare function canManageMinorMagic(actor: any): boolean;
export declare function beginMinorMagicRest(actor: {
    setFlag?: (scope: string, key: string, value: unknown) => Promise<unknown>;
}): Promise<void>;
export declare function endMinorMagicRest(actor: {
    getFlag?: (scope: string, key: string) => unknown;
    unsetFlag?: (scope: string, key: string) => Promise<unknown>;
}): Promise<void>;
export declare function endMinorMagicRestForCombat(combat: {
    combatants?: Iterable<any>;
}): Promise<void>;
export declare function isMinorMagicForm(value: string): value is MinorMagicForm;
export declare function defaultMinorMagicName(form: MinorMagicForm, powerName: string): string;
export declare function iconForMinorMagicForm(form: MinorMagicForm): string;
export declare function actorMasteryRank(actor: {
    system?: {
        mastery?: {
            rank?: unknown;
        };
    };
}): number;
export declare function minorMagicLimit(actor: {
    system?: {
        mastery?: {
            rank?: unknown;
        };
    };
}): number;
/** Item/Artifact-granted Actives stored in Minor Magic never exceed this Power Level. */
export declare const MINOR_MAGIC_MAX_POWER_LEVEL = 10;
/** Artifact Level 4–6 band — the PL10 profile. Higher artifact levels cap here. */
export declare const MINOR_MAGIC_MAX_ARTIFACT_LEVEL = 6;
export declare function artifactLevelForMinorMagicCap(currentLevel: number): number;
/** Artifact L1–3 → PL 4, L4–6 → PL 10, L7+ → PL 16. */
export declare function powerLevelForArtifactLevel(level: number): number;
export declare function capPowerLevelForMinorMagic(level: number, opts?: {
    fromArtifact?: boolean;
    artifactLevel?: number;
}): number;
/**
 * PG "Creating Minor Magic Items": the stored Active Power must have an
 * Instant duration — no persistent zones, barriers, constructs, images, or
 * other ongoing effects.
 */
export declare function isInstantDurationPower(item: {
    system?: any;
}): boolean;
export declare function isEligibleMinorMagicPower(item: {
    type?: string;
    system?: Record<string, unknown>;
    getFlag?: (scope: string, key: string) => unknown;
}): boolean;
export declare function listEligibleMinorMagicPowers(actor: any): any[];
export declare function resolveMinorMagicPower(actor: any, powerId: string): any | null;
export declare function readMinorMagicFlag(item: {
    getFlag?: (scope: string, key: string) => unknown;
    flags?: Record<string, Record<string, unknown>>;
}): MinorMagicItemFlag | null;
export declare function listMinorMagicItemsOnActor(actor: {
    items?: Iterable<any>;
}): any[];
/**
 * The user's own pool for a stored Power: Casting Attribute for a Spell,
 * otherwise the Martial attack Attribute of the Power's tree; Keep = the
 * user's Mastery Rank. Nothing about the creator is read.
 */
export declare function userAttackPoolForSnapshot(user: {
    system?: any;
}, snapshot: Pick<MinorMagicSnapshot, 'isSpell' | 'castingAttribute' | 'tree'>): MinorMagicAttackPool;
export declare function snapshotPowerForMinorMagic(actor: {
    id?: string;
    name?: string;
    system?: any;
}, power: {
    id?: string;
    name?: string;
    system?: any;
}): MinorMagicSnapshot;
export declare function formatAttackPool(pool: MinorMagicAttackPool): string;
export declare function snapshotIsSpell(snapshot: Pick<MinorMagicSnapshot, 'isSpell' | 'delivery'>): boolean;
export declare function snapshotSummaryLines(snapshot: MinorMagicSnapshot): string[];
export declare function findInventorySlotForMinorMagic(actor: {
    items?: Iterable<any>;
}): {
    band: 'not' | 'enc' | 'heavy';
    x: number;
    y: number;
} | null;
export declare function getActorMinorMagicLedger(actor: {
    getFlag?: (scope: string, key: string) => unknown;
}): MinorMagicLedger;
export declare function setActorMinorMagicLedger(actor: {
    id?: string;
    setFlag?: (scope: string, key: string, value: unknown) => Promise<unknown>;
    update?: (data: Record<string, unknown>) => Promise<unknown>;
}, ledger: MinorMagicLedger): Promise<void>;
export declare const MINOR_MAGIC_REST_REQUIRED = "Create or replace Minor Magic Items only during a Safe Haven Rest.";
export declare function validateCreateMinorMagic(actor: any, power: any, form: MinorMagicForm): string | null;
export declare function createMinorMagicItem(actor: any, opts: {
    powerId: string;
    form: MinorMagicForm;
    name?: string;
}): Promise<{
    ok: true;
    item: any;
} | {
    ok: false;
    error: string;
}>;
export declare function isMinorMagicCreatedBy(flag: Pick<MinorMagicItemFlag, 'creatorId'> | null | undefined, actorId?: string): boolean;
export declare function canGiveBackMinorMagic(actor: {
    id?: string;
}, item: any): boolean;
export declare function listMinorMagicGiveTargets(excludeActorId?: string): any[];
export declare function resolveMinorMagicCreator(flag: MinorMagicItemFlag, fallback?: any): Promise<any>;
export declare function resolveActorName(actorId?: string): string;
/** Find a live Minor Magic Item by stable instance id across world actors. */
export declare function findMinorMagicItemByLedgerKey(ledgerKey: string): {
    actor: any;
    item: any;
} | null;
export declare function giveMinorMagicItemToActor(sourceActor: any, item: any, targetActor: any): Promise<{
    ok: true;
    item: any;
} | {
    ok: false;
    error: string;
}>;
export declare function returnMinorMagicItemToCreator(holder: any, item: any): Promise<{
    ok: true;
    item: any;
    creator: any;
} | {
    ok: false;
    error: string;
}>;
export declare function releaseMinorMagicItem(actor: any, item: any): Promise<{
    ok: true;
} | {
    ok: false;
    error: string;
}>;
export declare function consumeMinorMagicItem(actor: any, item: any, _mode?: 'use' | 'dismiss'): Promise<{
    ok: true;
    flag: MinorMagicItemFlag;
} | {
    ok: false;
    error: string;
}>;
export declare function buildMinorMagicChatHtml(itemName: string, flag: MinorMagicItemFlag, mode: 'use' | 'dismiss'): string;
/**
 * Out-of-combat use (PG "Using Minor Magic Items"): the user rolls their own
 * Attack / Casting Pool with their own Keep — never an automatic hit. In
 * combat the radial attack pipeline resolves the item instead.
 */
export declare function resolveMinorMagicSnapshot(actor: any, itemName: string, flag: MinorMagicItemFlag): Promise<void>;
/**
 * Spend the item. `resolve: false` when the combat attack pipeline already
 * rolled it (radial consumable attack).
 */
export declare function useMinorMagicItem(actor: any, item: any, opts?: {
    resolve?: boolean;
}): Promise<{
    ok: true;
} | {
    ok: false;
    error: string;
}>;
export declare function dismissMinorMagicItem(actor: any, item: any): Promise<{
    ok: true;
} | {
    ok: false;
    error: string;
}>;
/** Shatter a charge by ledger key — works for items you carry or gave away. */
export declare function dismissMinorMagicByLedgerKey(creator: any, ledgerKey: string): Promise<{
    ok: true;
} | {
    ok: false;
    error: string;
}>;
export declare function onMinorMagicItemDeleted(item: any, options?: Record<string, unknown> | null): Promise<void>;
export declare function minorMagicSheetView(actor: any): {
    limit: number;
    held: number;
    remaining: number;
    givenAway: number;
    canManage: boolean;
    items: Array<{
        id: string;
        name: string;
        formLabel: string;
        powerName: string;
        summary: string;
        actionCost: string;
        givenAway?: boolean;
        received?: boolean;
        canGive?: boolean;
        canGiveBack?: boolean;
        canDismiss?: boolean;
        creatorName?: string;
        holderName?: string;
        locationLabel?: string;
    }>;
};
//# sourceMappingURL=minor-magic-items.d.ts.map