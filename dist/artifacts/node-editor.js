/**
 * Node Editor Dialog
 * Edit a single artifact node's data (kind + type-specific profile).
 */
import { ARTIFACT_GEAR_SLOT_OPTIONS, getArtifactSpecialSelectOptions, getArtifactTreeWeaponDamagePresets, getArtifactWeaponInnateOptions, ARTIFACT_FREE_TRAIT_OPTIONS, ARTIFACT_ATTACK_ATTRIBUTE_OPTIONS, normalizeArtifactAttackAttribute, } from '../utils/artifact-node-options.js';
import { isMartialDamageTemplateId, martialDeliveryCatalogOptions, martialDeliveryPickId, parseMartialDeliveryPickId, parseMartialDamageTemplateId, resolvePickFromUi, } from '../utils/artifact-power-pick.js';
import { ARTIFACT_SLOT_KEYS, ARTIFACT_SLOT_LABELS, BASE_PROFILE_LABELS, BASE_PROFILES_BY_SLOT, BASE_VALUE_HARD_CAP, BASE_VALUE_LIMIT_BY_SLOT, BASE_VALUE_TYPE_LABELS, bodyArtifactArmorEvadeXorError, bodyArtifactEvadePathAllowedError, BASE_VALUE_SLOT_UNLOCK_LEVEL, isBaseValueSlotUnlocked, isBaseValueTypeAllowedForSlot, weaponBasicsForProfile, ARTIFACT_RANK_KEYS, ARTIFACT_RANK_LABELS, artifactSkipsFunctionBudgetFromSystem, countArtifactProgressionFunctions, describeArtifactFunctionBudget, getSlotPowerAccessHint, isPassiveReinforcementPowerTemplate, isPowerProgressionPickAllowedOnSlot, normalizeArtifactRank, validateArtifactFunctionBudget, } from '../utils/artifact-rules.js';
import { syncArtifactInheritedFromParent } from '../utils/artifact-folder-sync.js';
import { pushWorldArtifactNodeToEmbeddedActors } from '../utils/artifact-embedded-sync.js';
import { deriveLevelProgressionFromPicks } from './progression-compiler.js';
import { resolveFullLevelProgression } from '../utils/artifact-visible-abilities.js';
import { ACTIVE_TEMPLATES, ACTIVE_BUFF_TEMPLATES, REACTION_TEMPLATES, MOVEMENT_TEMPLATES, PASSIVE_TEMPLATES, getTemplate as getPowerTemplate, } from '../utils/powers/index.js';
import { inferArtifactEquipSlots } from '../utils/equip-slots.js';
import { buildArtifactNodeIdMap, findRootItem, getAncestorChainRootFirst, getLockedWeaponBasics, getTreeDepth, isLineageRootItem, mergeInnatesFromAncestors, mergeSpecialRefsFromAncestors, specialRefKey } from '../utils/artifact-tree-lineage.js';
import { getEffectById, parseEffectStrings } from '../utils/special-effects.js';
import { STONE_POWERS_BY_ATTRIBUTE } from '../stones/stone-powers.js';
import { artifactArmorBonusForLevel, artifactArmorEvadeForLevel, artifactBodyArmorMayGrowEvade, deriveBaseValueDisplay, normalizeArtifactArmorWeight, scaleWeaponSpecialForBaseValueSlot, isScalingWeaponSpecial, } from '../utils/artifact-base-derive.js';
import { getArmorDefinitionForType } from '../utils/equipment.js';
import { catalogSpecialTierForTemplate, catalogTemplateRequiresSpecial, listCatalogSpecialOptions, } from '../utils/artifact-catalog-pick.js';
import { artifactPickCanBeSpell, uiTemplateIdCanBeSpell } from '../utils/artifact-spell-pick.js';
import { getArtifactBaseTypeGroups, resolveArtifactBaseType, } from '../utils/artifact-base-type-catalog.js';
import { getFilePickerClass } from '../utils/foundry-v14.js';
// Use V1 Application for reliable template rendering in v13
const BaseDialog = foundry?.appv1?.Application || Application;
const TREE_DAMAGE_PRESETS = getArtifactTreeWeaponDamagePresets();
const TREE_PRESET_VALUES = new Set(TREE_DAMAGE_PRESETS.map((p) => p.value));
/** GM node editor: all attributes + full stone-power lists (not runtime slot-gated). */
const GM_STONE_FN_ATTRIBUTE_KEYS = [
    'might',
    'agility',
    'vitality',
    'intellect',
    'resolve',
    'influence',
    'wits',
];
const STONE_FN_ATTR_LABELS = {
    might: 'Might',
    agility: 'Agility',
    vitality: 'Vitality',
    intellect: 'Intellect',
    resolve: 'Resolve',
    influence: 'Influence',
    wits: 'Wits',
};
/**
 * Catalog Power templates the GM can assign to a progression pick, grouped by
 * category. Martial Single Target / AoE Special delivery forms live in the Active list
 * (`martial:melee-single`, etc.) with a Special picker — no separate mode.
 */
const POWER_PICK_MODE_OPTIONS = [
    { value: 'active', label: 'Active' },
    { value: 'activeBuff', label: 'Active Buff' },
    { value: 'reaction', label: 'Reaction' },
    { value: 'movement', label: 'Movement' },
    { value: 'passive', label: 'Passive' },
];
function tplOpts(list) {
    return list
        .map((t) => ({ id: t.templateId, name: t.templateName }))
        .sort((a, b) => a.name.localeCompare(b.name));
}
function buildPowerCatalogOptions() {
    const actives = [
        ...martialDeliveryCatalogOptions(),
        ...tplOpts(ACTIVE_TEMPLATES.filter((t) => !isMartialDamageTemplateId(t.templateId))),
    ].sort((a, b) => a.name.localeCompare(b.name));
    return {
        active: actives,
        activeBuff: tplOpts(ACTIVE_BUFF_TEMPLATES),
        reaction: tplOpts(REACTION_TEMPLATES),
        movement: tplOpts(MOVEMENT_TEMPLATES),
        passive: tplOpts(PASSIVE_TEMPLATES),
    };
}
/** Power-mode + selected template/name for an existing pick (render helper). */
function resolvePowerPickMode(pick) {
    const tid = String(pick.powerTemplateId || '').trim();
    if (pick.delivery) {
        return {
            powerMode: 'active',
            templateId: martialDeliveryPickId(pick.delivery),
            displayName: pick.displayName || '',
        };
    }
    const parsedMartial = tid ? parseMartialDamageTemplateId(tid) : undefined;
    if (parsedMartial) {
        return {
            powerMode: 'active',
            templateId: martialDeliveryPickId(parsedMartial.delivery),
            displayName: pick.displayName || '',
        };
    }
    if (tid) {
        const tpl = getPowerTemplate(tid);
        const cat = String(tpl?.category || 'active');
        return { powerMode: cat, templateId: tid, displayName: pick.displayName || '' };
    }
    return { powerMode: 'active', templateId: '', displayName: pick.displayName || '' };
}
/**
 * Read a Power pick from a progression-pick row. Active catalog entries include
 * martial delivery forms (`martial:ranged-aoe`, …) plus regular templates.
 * An optional flavor display name (`node-pick-name`) is carried along so the GM
 * can rename a power (e.g. "Breath Weapon") without touching its mechanics.
 */
function readPowerPickFieldsFromRow($row) {
    const displayName = String($row.find('.node-pick-name').val() || '').trim() || undefined;
    const templateId = String($row.find('.node-pick-template').val() || '').trim();
    if (!templateId)
        return null;
    const martialDelivery = parseMartialDeliveryPickId(templateId);
    let resolved = null;
    if (martialDelivery) {
        const specialKey = String($row.find('.node-pick-catalog-special').val() || '').trim();
        if (!specialKey)
            return null;
        try {
            resolved = { ...resolvePickFromUi(martialDelivery, specialKey), displayName };
        }
        catch {
            return null;
        }
    }
    else if (catalogTemplateRequiresSpecial(templateId)) {
        const specialKey = String($row.find('.node-pick-catalog-special').val() || '').trim();
        if (!specialKey)
            return null;
        const tier = catalogSpecialTierForTemplate(templateId);
        if (!tier)
            return null;
        resolved = {
            powerTemplateId: templateId,
            displayName,
            chosenSpecial: { key: specialKey, tier },
        };
    }
    else {
        resolved = { powerTemplateId: templateId, displayName };
    }
    const spellFields = readSpellFieldsFromRow($row, resolved);
    return { ...resolved, ...spellFields };
}
function readSpellFieldsFromRow($row, pick) {
    const uiTemplateId = String($row.find('.node-pick-template').val() || '').trim();
    if (!artifactPickCanBeSpell(pick, uiTemplateId)) {
        return { isSpell: false };
    }
    const isSpell = $row.find('.node-pick-is-spell').prop('checked') === true;
    if (!isSpell)
        return { isSpell: false };
    return {
        isSpell: true,
        castingAttribute: String($row.find('.node-pick-casting-attr').val() || 'intellect') ||
            'intellect',
        spellResolution: String($row.find('.node-pick-spell-resolution').val() || 'spellAttack') ||
            'spellAttack',
    };
}
function syncSpellPanel($row) {
    const kind = String($row.find('.node-pick-kind').val() || 'none');
    const mode = String($row.find('.node-pick-power-mode').val() || '');
    const $wrap = $row.find('.node-pick-spell-wrap');
    const $fields = $row.find('.node-pick-spell-fields');
    if (kind !== 'power' || mode !== 'active') {
        $wrap.addClass('hidden');
        return;
    }
    const uiTemplateId = String($row.find('.node-pick-template').val() || '').trim();
    const resolved = readPowerPickFieldsFromRow($row);
    const canSpell = resolved
        ? artifactPickCanBeSpell(resolved, uiTemplateId)
        : uiTemplateIdCanBeSpell(uiTemplateId);
    $wrap.toggleClass('hidden', !canSpell);
    if (!canSpell) {
        $row.find('.node-pick-is-spell').prop('checked', false);
        $fields.addClass('hidden');
        return;
    }
    $fields.toggleClass('hidden', $row.find('.node-pick-is-spell').prop('checked') !== true);
}
/** Base Value slot letters → label (letter + the Artifact Level it unlocks at). */
const BV_LETTER_LABELS = {
    a: 'A · Level 1',
    b: 'B · Level 4',
    c: 'C · Level 7',
};
const BV_UNLOCK_LEVEL = BASE_VALUE_SLOT_UNLOCK_LEVEL;
const BV_LETTERS = ['a', 'b', 'c'];
function lettersForSpecSlot(slot, limit) {
    return BV_LETTERS.slice(0, Math.max(1, limit));
}
function readArmorWeightForEditor(system, armorProfile) {
    return (normalizeArtifactArmorWeight(armorProfile?.type) ||
        normalizeArtifactArmorWeight(system?.baseProfile) ||
        'light');
}
/** Inventory grid presets (aligned with item-info-dialog gear sizes). */
const INVENTORY_SIZE_PRESETS = [
    '1x1',
    '1x2',
    '1x3',
    '1x4',
    '2x1',
    '2x2',
    '2x3',
    '2x4',
    '3x3',
    '4x2'
];
function defaultWeaponProfile() {
    return {
        weaponType: 'melee',
        damage: '1d8',
        range: '0m',
        hands: 1,
        innateAbilities: [],
        specials: []
    };
}
function defaultArmorProfile() {
    return { type: 'light', armorValue: 0, evadeModifier: 0, skillPenalty: '' };
}
function defaultShieldProfile() {
    return { type: 'parry', shieldValue: 0, evadeBonus: 0, skillPenalty: '' };
}
function migrateWeaponSpecials(weaponSys, bonuses) {
    const raw = weaponSys?.specials;
    if (Array.isArray(raw) && raw.length > 0) {
        const first = raw[0];
        if (typeof first === 'object' && first !== null && 'specialId' in first) {
            return raw
                .map((x) => ({
                specialId: String(x.specialId || '').trim(),
                value: x.value != null && x.value !== '' ? Number(x.value) : undefined
            }))
                .filter((x) => x.specialId);
        }
        const strs = raw.map((s) => String(s).trim()).filter(Boolean);
        return parseEffectStrings(strs);
    }
    const bonusStrs = (bonuses?.specials || []).map((s) => String(s).trim()).filter(Boolean);
    return parseEffectStrings(bonusStrs);
}
/** Normalize legacy `bonuses` into profiles when new fields are missing. */
function resolveProfiles(system) {
    const bonuses = system.bonuses || { attack: 0, damage: '', defense: 0, specials: [] };
    let artifactKind = system.artifactKind || 'weapon';
    if (!['weapon', 'armor', 'shield', 'gear'].includes(artifactKind))
        artifactKind = 'weapon';
    const gearSlot = typeof system.gearSlot === 'string' ? system.gearSlot : '';
    let weapon = system.artifactWeapon
        ? foundry.utils.duplicate(system.artifactWeapon)
        : defaultWeaponProfile();
    if (!system.artifactWeapon) {
        if (bonuses.damage)
            weapon.damage = String(bonuses.damage);
    }
    weapon.specials = migrateWeaponSpecials(system.artifactWeapon, bonuses);
    const armor = system.artifactArmor
        ? foundry.utils.duplicate(system.artifactArmor)
        : defaultArmorProfile();
    const shield = system.artifactShield
        ? foundry.utils.duplicate(system.artifactShield)
        : defaultShieldProfile();
    return { artifactKind, gearSlot, weapon, armor, shield };
}
function getFolderArtifactItemsForItem(item) {
    const folderId = item.folder?.id;
    if (!folderId)
        return [];
    return (game.items?.filter((it) => it.folder?.id === folderId && it.type === 'artifact') || []);
}
function resolveLineageForItem(item) {
    const folderItems = getFolderArtifactItemsForItem(item);
    const nodeIdMap = buildArtifactNodeIdMap(folderItems);
    const isLineageRoot = folderItems.length === 0 || isLineageRootItem(item);
    const ancestors = getAncestorChainRootFirst(item, nodeIdMap);
    const rootItem = folderItems.length ? findRootItem(item, nodeIdMap) : item;
    const rootSystem = rootItem.system;
    const lockedBasics = getLockedWeaponBasics(rootSystem);
    const { ordered: lockedInnateList, set: lockedInnateSet } = mergeInnatesFromAncestors(ancestors);
    const { ordered: lockedSpecialList, keySet: lockedSpecialKeySet } = mergeSpecialRefsFromAncestors(ancestors);
    const depth = folderItems.length ? getTreeDepth(item, nodeIdMap) : 1;
    return {
        isLineageRoot,
        lockedBasics,
        lockedInnateList,
        lockedInnateSet,
        lockedSpecialList,
        lockedSpecialKeySet,
        depth,
        rootArmorType: rootSystem?.artifactArmor?.type || 'light',
        rootShieldType: rootSystem?.artifactShield?.type || 'parry'
    };
}
function buildInnateRows(innates, lockedSet) {
    const list = (innates || []).map((s) => String(s).trim()).filter(Boolean);
    const rows = list.map((value) => ({
        value,
        locked: lockedSet.has(value)
    }));
    return rows.length ? rows : [{ value: '', locked: false }];
}
function buildSpecialRows(refs, lockedKeySet) {
    if (!refs.length) {
        return [{ specialId: '', valueStr: '', showValueInput: false, locked: false }];
    }
    return refs.map((ref) => {
        const ef = getEffectById(ref.specialId);
        const hasVal = ef ? ef.hasValue : true;
        const k = specialRefKey(ref);
        return {
            specialId: ref.specialId,
            value: ref.value,
            valueStr: ref.value != null && Number.isFinite(ref.value) ? String(ref.value) : '',
            showValueInput: Boolean(ref.specialId && hasVal),
            locked: lockedKeySet.has(k)
        };
    });
}
function coerceTreeDamage(damageStr) {
    const t = String(damageStr || '').trim();
    if (TREE_PRESET_VALUES.has(t))
        return t;
    return '1d8';
}
/**
 * Derive the legacy `artifactKind` from the new spec Base Profile.
 * The Item Type is no longer chosen directly; Slot + Base Profile drive it.
 */
function deriveArtifactKindFromProfile(baseProfile) {
    switch (baseProfile) {
        case 'oneHandedWeapon':
        case 'oneHandedWeaponRanged':
        case 'twoHandedWeapon':
        case 'twoHandedWeaponRanged':
            return 'weapon';
        case 'shield':
            return 'shield';
        case 'bodyArmor':
        case 'robe':
        case 'noArmorBody':
            return 'armor';
        default:
            return 'gear';
    }
}
/** Derive the legacy gear paperdoll slot from the canonical artifact Slot. */
function deriveGearSlotFromSlot(slot) {
    switch (slot) {
        case 'head':
            return 'head';
        case 'feet':
            return 'feet';
        case 'amulet':
            return 'amulet';
        case 'ring':
            return 'ring';
        default:
            return '';
    }
}
function syncWeaponRangeLabel(html) {
    const melee = html.find('#node-weapon-type').val() === 'melee';
    html.find('#node-weapon-range-label').text(melee ? 'Reach' : 'Range');
    html
        .find('#node-weapon-range')
        .attr('placeholder', melee ? 'e.g. 0m, Reach (+1 m)' : 'e.g. 32m');
}
function syncSpecialRowValueVisibility($row) {
    const $sel = $row.find('.node-weapon-special-id');
    const id = String($sel.val() || '').trim();
    const $opt = $sel.find('option:selected');
    const dataHv = $opt.attr('data-has-value');
    const hasValue = dataHv !== 'false' && id.length > 0;
    $row.find('.node-weapon-special-val-wrap').toggleClass('hidden', !hasValue);
}
export class NodeEditor extends BaseDialog {
    item;
    _onSaved;
    constructor(item, options) {
        super();
        this.item = item;
        this._onSaved = options?.onSaved;
    }
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            id: 'node-editor',
            title: 'Edit Artifact Node',
            template: 'systems/mastery-system/templates/artifacts/node-editor.hbs',
            classes: ['mastery-system', 'node-editor'],
            width: 680,
            height: 720,
            resizable: true
        });
    }
    /**
     * GM-only tool. Players must never be able to open or edit world artifact
     * node definitions — block the render at the source.
     */
    render(...args) {
        if (!game.user?.isGM) {
            ui.notifications?.warn('Only the GM can edit artifact nodes.');
            return this;
        }
        return super.render(...args);
    }
    getData(options) {
        const data = super.getData ? super.getData(options) : {};
        const system = this.item.system;
        const { artifactKind, gearSlot, weapon, armor, shield } = resolveProfiles(system);
        const lineage = resolveLineageForItem(this.item);
        const damageStr = weapon.damage != null ? String(weapon.damage).trim() : '';
        const weaponDamagePreset = coerceTreeDamage(damageStr);
        data.item = this.item;
        data.imgAlt = String(system.imgAlt || '').trim();
        data.level = system.level || 1;
        data.artifactKind = artifactKind;
        data.gearSlot = gearSlot;
        data.gearSlotOptions = ARTIFACT_GEAR_SLOT_OPTIONS;
        const handsN = Math.min(2, Math.max(1, parseInt(String(weapon.hands ?? 1), 10) || 1));
        data.weaponProfile = { ...weapon, damage: weaponDamagePreset, hands: handsN };
        data.weaponHandsIsTwo = handsN === 2;
        data.armorProfile = armor;
        data.shieldProfile = shield;
        data.damagePresetOptions = TREE_DAMAGE_PRESETS;
        data.weaponDamagePreset = weaponDamagePreset;
        data.innateOptions = getArtifactWeaponInnateOptions();
        data.specialSelectOptions = getArtifactSpecialSelectOptions();
        // Free Trait: one free weapon property picked next to Base Type. It lives
        // inside artifactWeapon.innateAbilities on save, but is edited via its own
        // dropdown — so hide it from the regular innate rows to avoid doubling.
        const freeTrait = String(system.freeTrait || '').trim();
        data.freeTrait = freeTrait;
        data.freeTraitOptions = [...ARTIFACT_FREE_TRAIT_OPTIONS];
        const attackAttribute = normalizeArtifactAttackAttribute(system.attackAttribute) || 'default';
        data.attackAttribute = attackAttribute;
        data.attackAttributeOptions = [...ARTIFACT_ATTACK_ATTRIBUTE_OPTIONS];
        const innatesForRows = (weapon.innateAbilities || []).filter((a) => String(a).trim() !== freeTrait || lineage.lockedInnateSet.has(String(a).trim()));
        data.weaponInnateRows = buildInnateRows(innatesForRows, lineage.lockedInnateSet);
        data.weaponSpecialRows = buildSpecialRows(weapon.specials || [], lineage.lockedSpecialKeySet);
        data.requirements = system.requirements || { stones: 0, masteryRank: 1 };
        const curInv = String(system.inventorySize || '1x1').trim() || '1x1';
        data.inventorySize = curInv;
        data.inventorySizeOptions = INVENTORY_SIZE_PRESETS.includes(curInv)
            ? [...INVENTORY_SIZE_PRESETS]
            : [curInv, ...INVENTORY_SIZE_PRESETS];
        data.isLineageRoot = lineage.isLineageRoot;
        data.lineageHint = lineage.isLineageRoot
            ? ''
            : 'Tree child: item type, weapon type, hands, gear slot, and armor/shield type match the root node. Inherited innates/specials are locked — the base kit, Free Trait, and Attack Attribute are defined on the root node.';
        // ---- New Artifact spec block ----
        const specSlot = String(system.slot || '');
        const specBaseProfile = String(system.baseProfile || '');
        const specBinding = String(system.binding || 'unbound');
        const specArtifactRank = normalizeArtifactRank(system.artifactRank);
        const baseValues = Array.isArray(system.baseValues)
            ? system.baseValues
            : [];
        const stoneFn = system.stoneFunction || null;
        data.specSlot = specSlot;
        data.specBaseProfile = specBaseProfile;
        data.specBinding = specBinding;
        data.specArtifactRank = specArtifactRank;
        data.specArtifactRankOptions = ARTIFACT_RANK_KEYS.map((k) => ({
            key: k,
            label: ARTIFACT_RANK_LABELS[k],
        }));
        data.specFunctionBudgetHint = describeArtifactFunctionBudget(specArtifactRank);
        data.baseTypeKey = String(system.baseTypeKey || '');
        data.baseTypeGroups = getArtifactBaseTypeGroups();
        data.specStoneFnKind = stoneFn?.kind || '';
        data.specStoneFnAttr = stoneFn?.attribute || '';
        data.specStoneFnPowerId = stoneFn?.stonePowerId || '';
        data.specSlotOptions = ARTIFACT_SLOT_KEYS.map((k) => ({
            key: k,
            label: ARTIFACT_SLOT_LABELS[k],
        }));
        const allowedProfiles = specSlot ? BASE_PROFILES_BY_SLOT[specSlot] || [] : Object.keys(BASE_PROFILE_LABELS);
        data.specBaseProfileOptions = allowedProfiles.map((k) => ({
            key: k,
            label: BASE_PROFILE_LABELS[k],
        }));
        data.specBaseValueTypeOptions = Object.entries(BASE_VALUE_TYPE_LABELS)
            .filter(([type]) => specSlot ? isBaseValueTypeAllowedForSlot(specSlot, type) : true)
            .map(([key, label]) => ({ key, label }));
        for (const bv of baseValues) {
            const legacyType = String(bv.type || '').trim();
            if (!legacyType ||
                legacyType === 'none' ||
                data.specBaseValueTypeOptions.some((o) => o.key === legacyType)) {
                continue;
            }
            data.specBaseValueTypeOptions.push({
                key: legacyType,
                label: `${BASE_VALUE_TYPE_LABELS[legacyType] || legacyType} (legacy)`,
            });
        }
        data.specStoneFnAttrOptions = GM_STONE_FN_ATTRIBUTE_KEYS.map((k) => ({
            key: k,
            label: STONE_FN_ATTR_LABELS[k] || k,
        }));
        data.specSlotAccessHint = getSlotPowerAccessHint(specSlot || null);
        // Auto-derive: Base Values scale from Base Profile + this node's level.
        // The GM picks the *type* (and, for Specials, *which* Special); the value
        // is computed. A small override is allowed for fairness tuning.
        const nodeLevel = Math.max(1, Math.min(10, Number(system.level) || 1));
        const specialOptions = data.specialSelectOptions || [];
        const armorWeight = readArmorWeightForEditor(system, armor);
        const bodyDeriveProfile = armorWeight; // light|medium|heavy for Armor/Evade tables
        const profileForBvType = (type) => type === 'bodyArmor' || type === 'evade'
            ? specSlot === 'body'
                ? bodyDeriveProfile
                : specBaseProfile || undefined
            : specBaseProfile || undefined;
        /** Slot A maps kept for body-armor weight refresh handlers (slot A only). */
        const typeDerivedMap = {};
        const typeDerivedLabelMap = {};
        for (const type of Object.keys(BASE_VALUE_TYPE_LABELS)) {
            const derived = deriveBaseValueDisplay(type, nodeLevel, profileForBvType(type), 'a');
            typeDerivedMap[type] = derived.display;
            typeDerivedLabelMap[type] = derived.label || derived.display;
        }
        this._typeDerivedMap = typeDerivedMap;
        this._typeDerivedLabelMap = typeDerivedLabelMap;
        this._specialSelectOptions = specialOptions;
        this._specSlot = specSlot;
        this._specBaseProfile = specBaseProfile;
        this._bodyDeriveProfile = bodyDeriveProfile;
        this._nodeLevel = nodeLevel;
        this._armorWeight = armorWeight;
        const deriveRowDisplay = (slot, type, specialId) => {
            if (!isBaseValueSlotUnlocked(slot, nodeLevel))
                return '';
            if (type === 'weaponSpecial') {
                const opt = specialOptions.find((o) => o.id === specialId);
                const v = scaleWeaponSpecialForBaseValueSlot(opt?.label || '', nodeLevel, slot);
                return v == null ? '' : String(v);
            }
            return deriveBaseValueDisplay(type, nodeLevel, profileForBvType(type), slot).display;
        };
        const deriveRowLabel = (slot, type, specialId) => {
            if (!isBaseValueSlotUnlocked(slot, nodeLevel))
                return '';
            if (type === 'weaponSpecial') {
                const opt = specialOptions.find((o) => o.id === specialId);
                const v = scaleWeaponSpecialForBaseValueSlot(opt?.label || '', nodeLevel, slot);
                return v == null ? '' : String(v);
            }
            const derived = deriveBaseValueDisplay(type, nodeLevel, profileForBvType(type), slot);
            return derived.label || derived.display;
        };
        // The Slot fixes how many Base Value slots exist (A=Level 1, B=Level 4,
        // C=Level 7). Body uses one slot-A Base Value (Armor or Evade).
        const bvLimit = specSlot ? BASE_VALUE_LIMIT_BY_SLOT[specSlot] : BASE_VALUE_HARD_CAP;
        data.specBaseValueLimit = bvLimit;
        const bvLetters = lettersForSpecSlot(specSlot || '', bvLimit);
        const remainingBvs = [...baseValues];
        const takeBvForLetter = (letter) => {
            const idx = remainingBvs.findIndex((bv) => (bv.slot === 'b' || bv.slot === 'c' ? bv.slot : 'a') === letter);
            if (idx < 0)
                return undefined;
            return remainingBvs.splice(idx, 1)[0];
        };
        data.specBaseValueRows = bvLetters.map((letter) => {
            const slotLabel = BV_LETTER_LABELS[letter];
            const unlocked = isBaseValueSlotUnlocked(letter, nodeLevel);
            const bv = takeBvForLetter(letter);
            if (!bv) {
                return {
                    slot: letter,
                    slotLabel,
                    unlocked,
                    unlockLevel: BV_UNLOCK_LEVEL[letter],
                    type: 'none',
                    isNone: true,
                    isSpecial: false,
                    specialId: '',
                    derivedDisplay: '',
                    derivedValue: '',
                    overrideStr: '',
                };
            }
            const type = bv.type ||
                (['mainHand', 'offHand', 'bothHands'].includes(specSlot || '') && letter === 'a'
                    ? 'weaponDamage'
                    : '');
            if (!type) {
                return {
                    slot: letter,
                    slotLabel,
                    unlocked,
                    unlockLevel: BV_UNLOCK_LEVEL[letter],
                    type: 'none',
                    isNone: true,
                    isSpecial: false,
                    specialId: '',
                    derivedDisplay: '',
                    derivedValue: '',
                    overrideStr: '',
                };
            }
            const isSpecial = type === 'weaponSpecial';
            // For Specials the stored label holds the chosen Special; match it back to an option id.
            const storedLabel = String(bv.label || '');
            const matched = isSpecial
                ? specialOptions.find((o) => o.id === storedLabel || o.label === storedLabel)
                : undefined;
            const specialId = matched?.id || '';
            const derivedDisplay = deriveRowLabel(letter, type, specialId);
            const derivedValue = deriveRowDisplay(letter, type, specialId);
            const storedValue = bv.value != null ? String(bv.value) : '';
            // Treat a stored value that differs from the derived one as a manual override.
            const overrideStr = storedValue && storedValue !== derivedValue && storedValue !== derivedDisplay
                ? storedValue
                : '';
            return {
                slot: letter,
                slotLabel,
                unlocked,
                unlockLevel: BV_UNLOCK_LEVEL[letter],
                type,
                isNone: false,
                isSpecial,
                specialId,
                derivedDisplay,
                derivedValue,
                overrideStr,
            };
        });
        // Armor profile preview — always mirrors the canonical Light/Medium/Heavy tables.
        const armorTotal = artifactArmorBonusForLevel(armorWeight, nodeLevel) +
            (getArmorDefinitionForType(armorWeight)?.armorValue ?? 0);
        data.armorProfile = {
            ...armor,
            type: armorWeight,
            armorValue: artifactArmorBonusForLevel(armorWeight, nodeLevel),
            armorTotal,
            evadeModifier: artifactArmorEvadeForLevel(armorWeight, nodeLevel),
            skillPenalty: armor.skillPenalty ||
                (getArmorDefinitionForType(armorWeight)?.skillPenalty === '—'
                    ? ''
                    : getArmorDefinitionForType(armorWeight)?.skillPenalty || ''),
            autoFromTables: true,
        };
        data.bodyArmorHint =
            'Body Armor keeps its weight class (Light / Medium / Heavy / Veil). Light and Veil may grow Armor or Evade on slot A (+1/level); Medium and Heavy always grow Armor (Evade penalty stays fixed).';
        data.specSpecialOptions = specialOptions.map((o) => ({
            id: o.id,
            label: isScalingWeaponSpecial(o.label) ? o.label : `${o.label} (qualitative)`,
        }));
        // ---- Level Progression picks (3 lines @ Basic Level 1/2/3) ----
        data.powerModeOptions = POWER_PICK_MODE_OPTIONS;
        data.powerCatalogOptions = buildPowerCatalogOptions();
        const stonePowerOptionsByAttr = {};
        for (const [attr, list] of Object.entries(STONE_POWERS_BY_ATTRIBUTE)) {
            stonePowerOptionsByAttr[attr] = list.map((p) => ({ id: p.id, name: p.name }));
        }
        this._stonePowerOptionsByAttr = stonePowerOptionsByAttr;
        this._powerCatalogOptions = data.powerCatalogOptions;
        const storedPicks = Array.isArray(system.progressionPicks)
            ? system.progressionPicks
            : [];
        const pickByLevel = new Map();
        for (const p of storedPicks) {
            const lvl = Number(p?.level);
            if (lvl >= 1 && lvl <= 3)
                pickByLevel.set(lvl, p);
        }
        // Back-compat: if no picks yet but a legacy single stoneFunction exists, seed it on Level 1.
        if (storedPicks.length === 0 && stoneFn) {
            pickByLevel.set(1, { level: 1, kind: 'stoneFunction', stoneFunction: stoneFn });
        }
        data.progressionPickRows = [1, 2, 3].map((lvl) => {
            const p = pickByLevel.get(lvl);
            const sf = p?.stoneFunction || null;
            const isAuthored = p?.kind === 'authored';
            const authoredSummary = isAuthored
                ? (p?.authoredStages || [])
                    .map((r) => (r?.name || '').trim())
                    .filter((n) => n.length > 0)
                    .join(' → ')
                : '';
            const mode = p?.kind === 'power' ? resolvePowerPickMode(p) : { powerMode: 'active', templateId: '', displayName: '' };
            const catalogSpecialKey = p?.kind === 'power' && p.chosenSpecial?.key ? p.chosenSpecial.key : '';
            const needsCatalogSpecial = p?.kind === 'power' &&
                mode.powerMode === 'active' &&
                !!mode.templateId &&
                catalogTemplateRequiresSpecial(mode.templateId);
            const showSpellConfig = p?.kind === 'power' &&
                mode.powerMode === 'active' &&
                artifactPickCanBeSpell({
                    powerTemplateId: p?.powerTemplateId,
                    delivery: p?.delivery,
                }, mode.templateId);
            return {
                level: lvl,
                kind: p?.kind || 'none',
                isPower: p?.kind === 'power',
                isStoneFn: p?.kind === 'stoneFunction',
                isAuthored,
                authoredSummary,
                powerMode: mode.powerMode,
                selectedTemplateId: mode.templateId,
                displayName: mode.displayName,
                specialKey: catalogSpecialKey,
                needsCatalogSpecial,
                showSpellConfig,
                isSpell: !!p?.isSpell,
                castingAttribute: p?.castingAttribute || 'intellect',
                spellResolution: p?.spellResolution || 'spellAttack',
                catalogSpecialOptions: needsCatalogSpecial && mode.templateId
                    ? listCatalogSpecialOptions(mode.templateId)
                    : [],
                stoneKind: sf?.kind || '',
                stoneAttr: sf?.attribute || '',
                stonePowerId: sf?.stonePowerId || '',
            };
        });
        // ---- Read-only Level Progression overview (Level 1..10) ----
        // The authored table from `system.levelProgression`: shows exactly what the
        // artifact grants at each level so the GM/player can see the whole curve.
        const lpRowsRaw = Array.isArray(system.levelProgression)
            ? system.levelProgression
            : [];
        const nodeLvlForHighlight = Math.max(1, Math.min(10, Number(system.level) || 1));
        data.levelProgressionRows = lpRowsRaw
            .slice()
            .sort((a, b) => (Number(a?.level) || 0) - (Number(b?.level) || 0))
            .map((r) => ({
            level: r.level,
            name: r.name || '—',
            type: r.type || '—',
            range: r.range || '—',
            duration: r.duration || '—',
            effect: r.effect || '',
            special: r.special || '',
            isCurrent: Number(r.level) === nodeLvlForHighlight,
        }));
        data.hasLevelProgression = data.levelProgressionRows.length > 0;
        return data;
    }
    activateListeners(html) {
        super.activateListeners(html);
        html.find('[data-action="pick-img-alt"]').on('click', (ev) => {
            ev.preventDefault();
            const FilePickerImpl = getFilePickerClass();
            if (!FilePickerImpl)
                return;
            const current = String(html.find('#node-img-alt').val() || '').trim();
            const fp = new FilePickerImpl({
                type: 'image',
                current,
                callback: (path) => {
                    html.find('#node-img-alt').val(path);
                    const preview = html.find('.node-img-alt-preview');
                    if (path)
                        preview.attr('src', path).removeClass('is-empty');
                    else
                        preview.attr('src', '').addClass('is-empty');
                },
            });
            fp.browse();
        });
        const { isLineageRoot } = resolveLineageForItem(this.item);
        const syncKindUi = () => {
            const profile = String(html.find('#node-spec-base-profile').val() || '');
            const kind = deriveArtifactKindFromProfile(profile);
            html.find('#node-derived-kind').val(kind);
            html.find('[data-profile]').each((_i, el) => {
                const $el = $(el);
                const p = String($el.data('profile') || '');
                $el.toggleClass('hidden', p !== kind);
            });
            // The Base Profile dictates melee/ranged + hands for weapon profiles, so
            // mirror it into the (now read-only) Type / Hands controls and refresh the
            // Reach/Range label. Non-root nodes keep their lineage-locked basics.
            const basics = weaponBasicsForProfile(profile);
            if (basics && isLineageRoot) {
                html.find('#node-weapon-type').val(basics.weaponType).prop('disabled', true);
                html.find('#node-weapon-hands').val(String(basics.hands)).prop('disabled', true);
                syncWeaponRangeLabel(html);
            }
        };
        syncKindUi();
        html.find('#node-weapon-type').on('change', () => syncWeaponRangeLabel(html));
        syncWeaponRangeLabel(html);
        // --- Artifact Spec: dynamic slot → base-profile / base-value-types / stone-fn attribute sync ---
        const $specSlot = html.find('#node-spec-slot');
        const $specBaseProfile = html.find('#node-spec-base-profile');
        const $specBvContainer = html.find('#node-spec-base-values');
        const $specBvLimitHint = html.find('#node-spec-bv-limit-hint');
        const $specSlotHint = html.find('#node-spec-slot-power-hint');
        // --- Base Values: auto-derived value + Special picker (no free-text math) ---
        const syncBvRow = ($row) => {
            const slotLetter = (String($row.attr('data-bv-slot') || 'a').toLowerCase() || 'a');
            const nodeLevel = Math.max(1, Math.min(10, Number(this._nodeLevel) || 1));
            const specSlot = String(this._specSlot || '');
            const specBaseProfile = String(this._specBaseProfile || '');
            const bodyDeriveProfile = String(this._bodyDeriveProfile || '');
            const profileForBvType = (t) => t === 'bodyArmor' || t === 'evade'
                ? specSlot === 'body'
                    ? bodyDeriveProfile
                    : specBaseProfile || undefined
                : specBaseProfile || undefined;
            const unlocked = isBaseValueSlotUnlocked(slotLetter, nodeLevel);
            const type = String($row.find('.node-spec-bv-type').val() || '');
            const isSpecial = type === 'weaponSpecial';
            $row.find('.node-spec-bv-special').toggleClass('hidden', !isSpecial);
            const isNone = type === 'none' || type === '';
            $row.find('.node-spec-bv-override').prop('disabled', isNone || !unlocked);
            if (!unlocked) {
                $row
                    .find('.node-spec-bv-derived')
                    .text(`— (unlocks L${BV_UNLOCK_LEVEL[slotLetter]})`)
                    .attr('data-derived', '');
                $row.find('.node-spec-bv-override').attr('placeholder', `Unlocks at L${BV_UNLOCK_LEVEL[slotLetter]}`);
                return;
            }
            $row.find('.node-spec-bv-override').attr('placeholder', 'Value');
            let derived = '';
            let derivedLabel = '';
            if (isSpecial) {
                const sid = String($row.find('.node-spec-bv-special').val() || '');
                const opts = (this._specialSelectOptions || []);
                const opt = opts.find((o) => o.id === sid);
                const v = scaleWeaponSpecialForBaseValueSlot(opt?.label || '', nodeLevel, slotLetter);
                derived = v == null ? '' : String(v);
                derivedLabel = derived;
            }
            else if (!isNone) {
                const slotDerived = deriveBaseValueDisplay(type, nodeLevel, profileForBvType(type), slotLetter);
                derived = slotDerived.display;
                derivedLabel = slotDerived.label || slotDerived.display;
            }
            $row
                .find('.node-spec-bv-derived')
                .text(derivedLabel ? `auto: ${derivedLabel}` : '—')
                .attr('data-derived', derived);
        };
        // Render exactly the Base Value slots this Slot grants (A / B / C up to the
        // slot limit).
        const rebuildBaseValueRows = (slot) => {
            const limit = slot ? BASE_VALUE_LIMIT_BY_SLOT[slot] : BASE_VALUE_HARD_CAP;
            const letters = lettersForSpecSlot(slot || '', limit);
            const count = letters.length;
            const allowedTypes = Object.keys(BASE_VALUE_TYPE_LABELS).filter((t) => (slot ? isBaseValueTypeAllowedForSlot(slot, t) : true));
            $specBvContainer.find('.node-spec-bv-row').each((_i, el) => {
                const cur = String($(el).find('.node-spec-bv-type').val() || '').trim();
                if (cur && cur !== 'none' && !allowedTypes.includes(cur)) {
                    allowedTypes.push(cur);
                }
            });
            // Add or remove whole rows so we have exactly `count`.
            while ($specBvContainer.find('.node-spec-bv-row').length < count) {
                const $clone = $specBvContainer.find('.node-spec-bv-row').first().clone();
                $clone.find('.node-spec-bv-type').val('none');
                $clone.find('.node-spec-bv-special').val('').addClass('hidden');
                $clone.find('.node-spec-bv-override').val('');
                $specBvContainer.append($clone);
            }
            while ($specBvContainer.find('.node-spec-bv-row').length > count) {
                $specBvContainer.find('.node-spec-bv-row').last().remove();
            }
            // Fix the letter label + repopulate the type dropdown (keeping the choice
            // if it is still legal, otherwise falling back to None / body defaults).
            $specBvContainer.find('.node-spec-bv-row').each((i, el) => {
                const $row = $(el);
                const letter = letters[i] || 'a';
                $row.attr('data-bv-slot', letter);
                $row.find('.node-spec-bv-slot-label').text(BV_LETTER_LABELS[letter]);
                const $type = $row.find('.node-spec-bv-type');
                let prev = String($type.val() || 'none');
                $type.empty();
                $type.append('<option value="none">— None —</option>');
                for (const t of allowedTypes) {
                    const sel = t === prev ? ' selected' : '';
                    const legacy = slot && !isBaseValueTypeAllowedForSlot(slot, t);
                    const label = legacy
                        ? `${BASE_VALUE_TYPE_LABELS[t] || t} (legacy)`
                        : BASE_VALUE_TYPE_LABELS[t] || t;
                    $type.append(`<option value="${t}"${sel}>${label}</option>`);
                }
                if (prev !== 'none' && !allowedTypes.includes(prev)) {
                    $type.val('none');
                }
                else {
                    $type.val(prev);
                }
                syncBvRow($row);
            });
        };
        // Enforce no-duplicate Base Value types across rows: a type chosen in one
        // row is disabled in every other row's dropdown. "Weapon Special" is exempt
        // (two different specials are allowed), but the *same* special is disabled
        // in other rows. Keeps the UI honest with the save-time dedup.
        const syncBaseValueExclusivity = () => {
            const $rows = $specBvContainer.find('.node-spec-bv-row');
            const chosenTypes = new Set();
            const chosenSpecials = new Set();
            const weightNow = normalizeArtifactArmorWeight(String(html.find('#node-armor-type').val() || '')) ||
                this._armorWeight ||
                'light';
            const evadeAllowed = String($specSlot.val() || '') !== 'body' || artifactBodyArmorMayGrowEvade(weightNow);
            $rows.each((_i, el) => {
                const t = String($(el).find('.node-spec-bv-type').val() || '');
                if (t && t !== 'none' && t !== 'weaponSpecial')
                    chosenTypes.add(t);
                const sid = String($(el).find('.node-spec-bv-special').val() || '');
                if (sid)
                    chosenSpecials.add(sid);
            });
            // Medium/Heavy Body: force Armor Base Value (hide Evade growth).
            if (!evadeAllowed) {
                $rows.each((_i, el) => {
                    const $row = $(el);
                    if (String($row.find('.node-spec-bv-type').val() || '') === 'evade') {
                        $row.find('.node-spec-bv-type').val('bodyArmor');
                        syncBvRow($row);
                    }
                });
            }
            $rows.each((_i, el) => {
                const $row = $(el);
                const own = String($row.find('.node-spec-bv-type').val() || '');
                $row.find('.node-spec-bv-type option').each((_j, opt) => {
                    const $opt = $(opt);
                    const val = String($opt.attr('value') || '');
                    if (val === 'evade' && !evadeAllowed) {
                        $opt.prop('disabled', true);
                        $opt.toggle(false);
                        return;
                    }
                    if (val === 'evade')
                        $opt.toggle(true);
                    if (val === 'none' || val === 'weaponSpecial' || val === own) {
                        $opt.prop('disabled', false);
                        return;
                    }
                    $opt.prop('disabled', chosenTypes.has(val));
                });
                const ownSpecial = String($row.find('.node-spec-bv-special').val() || '');
                $row.find('.node-spec-bv-special option').each((_j, opt) => {
                    const $opt = $(opt);
                    const val = String($opt.attr('value') || '');
                    if (!val || val === ownSpecial) {
                        $opt.prop('disabled', false);
                        return;
                    }
                    $opt.prop('disabled', chosenSpecials.has(val));
                });
            });
        };
        const refreshSpecForSlot = () => {
            const slot = String($specSlot.val() || '').trim();
            // Base Profile options
            const allowedProfiles = slot
                ? BASE_PROFILES_BY_SLOT[slot] || []
                : Object.keys(BASE_PROFILE_LABELS);
            const currentProfile = String($specBaseProfile.val() || '');
            $specBaseProfile.empty();
            $specBaseProfile.append('<option value="">— Choose Profile —</option>');
            for (const k of allowedProfiles) {
                const sel = k === currentProfile ? ' selected' : '';
                $specBaseProfile.append(`<option value="${k}"${sel}>${BASE_PROFILE_LABELS[k]}</option>`);
            }
            // Base Value rows: fixed slots (A/B/C up to the slot limit), fixed letters.
            rebuildBaseValueRows(slot);
            // Stone Function attribute options (GM editor: all attributes)
            html.find('.node-pick-stone-attr').each((_i, el) => {
                const $sel = $(el);
                const curAttr = String($sel.val() || '');
                $sel.empty();
                $sel.append('<option value="">— Attribute —</option>');
                for (const a of GM_STONE_FN_ATTRIBUTE_KEYS) {
                    const sel = a === curAttr ? ' selected' : '';
                    $sel.append(`<option value="${a}"${sel}>${STONE_FN_ATTR_LABELS[a] || a}</option>`);
                }
            });
            // Limit hint
            const limit = slot ? BASE_VALUE_LIMIT_BY_SLOT[slot] : BASE_VALUE_HARD_CAP;
            $specBvLimitHint.text(`(this slot grants ${limit} Base Value slot${limit === 1 ? '' : 's'} — values auto-scale with the Artifact's level)`);
            $specSlotHint.text(getSlotPowerAccessHint(slot || null));
            // Keep the derived Item Type + visible profile block in sync.
            syncKindUi();
            // Disable already-used types across the freshly-built rows.
            syncBaseValueExclusivity();
        };
        $specSlot.on('change', refreshSpecForSlot);
        $specBaseProfile.on('change', syncKindUi);
        refreshSpecForSlot();
        // --- Base Type: pick a standard rulebook weapon/armor/shield to auto-fill ---
        const $baseType = html.find('#node-spec-base-type');
        // Rebuild a repeatable row container (innates / specials) from a value list,
        // cloning the first row as a fresh (unlocked) template. Root-only, so there
        // are never inherited/locked rows to preserve here. The identity selects
        // stay disabled: the Base Type dictates the kit, the GM may only remove
        // rows (plus the one Free Trait) — never swap or add entries by hand.
        const rebuildRowsFromTemplate = ($container, rowSelector, applyRow, values) => {
            const $tpl = $container.find(rowSelector).first().clone();
            if (!$tpl.length)
                return;
            $container.empty();
            const list = values.length ? values : [null];
            for (const v of list) {
                const $row = $tpl.clone();
                $row.removeClass('node-row-locked');
                $row.find('input').prop('disabled', false);
                $row.find('select').prop('disabled', true);
                $row.find('.node-row-remove').removeClass('hidden');
                applyRow($row, v);
                $container.append($row);
            }
        };
        const applyBaseTypePrefill = (id) => {
            if (!isLineageRoot)
                return;
            const res = resolveArtifactBaseType(id);
            if (!res)
                return; // Custom / unknown → keep whatever is already configured.
            // Slot + Base Profile drive weapon basics + base value scaling.
            $specSlot.val(res.slot);
            refreshSpecForSlot(); // rebuilds profile options + base value rows for the slot
            $specBaseProfile.val(res.baseProfile);
            syncKindUi(); // shows the right profile block; mirrors type/hands from profile
            if (res.kind === 'weapon') {
                html.find('#node-weapon-damage-preset').val(coerceTreeDamage(res.damage));
                html.find('#node-weapon-range').val(res.range);
                syncWeaponRangeLabel(html);
                rebuildRowsFromTemplate(html.find('#node-weapon-innates'), '.node-select-row', ($row, val) => $row.find('.node-weapon-innate').val(String(val || '')), res.innateAbilities);
                rebuildRowsFromTemplate(html.find('#node-weapon-specials'), '.node-special-row', ($row, ref) => {
                    $row.find('.node-weapon-special-id').val(ref?.specialId || '');
                    $row
                        .find('.node-weapon-special-val')
                        .val(ref && ref.value != null ? String(ref.value) : '');
                    syncSpecialRowValueVisibility($row);
                }, res.specials);
            }
            else if (res.kind === 'armor') {
                const weight = normalizeArtifactArmorWeight(res.armorType) || 'light';
                const lvl = Math.max(1, Math.min(10, Number(this._nodeLevel) || 1));
                const def = getArmorDefinitionForType(weight);
                html.find('#node-armor-type').val(weight);
                html.find('#node-armor-value').val(String(artifactArmorBonusForLevel(weight, lvl)));
                html.find('#node-armor-total').val(String(artifactArmorBonusForLevel(weight, lvl) + (def?.armorValue ?? 0)));
                html.find('#node-armor-evade').val(String(artifactArmorEvadeForLevel(weight, lvl)));
                html.find('#node-armor-skill-penalty').val(def?.skillPenalty === '—' ? '' : def?.skillPenalty || '');
                // Refresh Armor/Evade derived displays for the new weight class.
                this._armorWeight = weight;
                for (const type of ['bodyArmor', 'evade']) {
                    const derived = deriveBaseValueDisplay(type, lvl, weight);
                    const map = this._typeDerivedMap || {};
                    const labelMap = this._typeDerivedLabelMap || {};
                    map[type] = derived.display;
                    labelMap[type] = derived.label || derived.display;
                    this._typeDerivedMap = map;
                    this._typeDerivedLabelMap = labelMap;
                }
                $specBvContainer.find('.node-spec-bv-row').each((_i, el) => syncBvRow($(el)));
                syncBaseValueExclusivity();
            }
            else if (res.kind === 'shield') {
                html.find('#node-shield-type').val(res.shieldType);
                html.find('#node-shield-value').val(String(res.shieldValue));
                html.find('#node-shield-evade').val(String(res.evadeBonus));
                html.find('#node-shield-skill-penalty').val(res.skillPenalty);
            }
            // Prefill the Base Value rows this slot grants (Weapon Damage / Special,
            // Body Armor, Shield Value…). Extra base values beyond the slot limit are
            // simply not shown, matching the fixed A/B/C row model.
            $specBvContainer.find('.node-spec-bv-row').each((i, el) => {
                const $row = $(el);
                const spec = res.baseValues[i];
                if (!spec) {
                    $row.find('.node-spec-bv-type').val('none');
                }
                else {
                    $row.find('.node-spec-bv-type').val(spec.type);
                    if (spec.type === 'weaponSpecial' && spec.specialId) {
                        $row.find('.node-spec-bv-special').val(spec.specialId);
                    }
                }
                syncBvRow($row);
            });
            syncBaseValueExclusivity();
        };
        $baseType.on('change', (e) => {
            applyBaseTypePrefill(String($(e.currentTarget).val() || ''));
        });
        // --- Level Progression picks: Power (catalog, filtered by category) or Stone Function ---
        const stonePowerOptionsByAttr = (this._stonePowerOptionsByAttr || {});
        const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const readPowerPickFields = readPowerPickFieldsFromRow;
        const populateStonePowerSelect = ($row, desired) => {
            const attr = String($row.find('.node-pick-stone-attr').val() || '');
            const $sel = $row.find('.node-pick-stone-power');
            const opts = stonePowerOptionsByAttr[attr] || [];
            $sel.empty();
            $sel.append('<option value="">— Choose Stone Power —</option>');
            for (const o of opts) {
                const sel = o.id === desired ? ' selected' : '';
                $sel.append(`<option value="${escHtml(o.id)}"${sel}>${escHtml(o.name)}</option>`);
            }
        };
        const powerCatalogOptions = (this._powerCatalogOptions || {});
        const populatePowerTemplateSelect = ($row, mode, desired) => {
            const $sel = $row.find('.node-pick-template');
            const opts = powerCatalogOptions[mode] || [];
            $sel.empty();
            $sel.append('<option value="">— Choose Power —</option>');
            for (const o of opts) {
                const sel = o.id === desired ? ' selected' : '';
                $sel.append(`<option value="${escHtml(o.id)}"${sel}>${escHtml(o.name)}</option>`);
            }
        };
        const populateCatalogSpecialSelect = ($row, templateId, desired) => {
            const $wrap = $row.find('.node-pick-catalog-special-wrap');
            const $sel = $row.find('.node-pick-catalog-special');
            const needs = catalogTemplateRequiresSpecial(templateId);
            $wrap.toggleClass('hidden', !needs);
            if (!needs) {
                $sel.empty();
                return;
            }
            const opts = listCatalogSpecialOptions(templateId);
            $sel.empty();
            $sel.append('<option value="">— Choose Special —</option>');
            for (const o of opts) {
                const sel = o.key === desired ? ' selected' : '';
                $sel.append(`<option value="${escHtml(o.key)}" title="${escHtml(o.description)}"${sel}>${escHtml(o.label)}</option>`);
            }
        };
        const syncProgressionRow = ($row) => {
            const kind = String($row.find('.node-pick-kind').val() || 'none');
            $row.find('.node-pick-power-wrap').toggleClass('hidden', kind !== 'power');
            $row.find('.node-pick-stonefn').toggleClass('hidden', kind !== 'stoneFunction');
            const templateId = String($row.find('.node-pick-template').val() || '');
            populateCatalogSpecialSelect($row, templateId, String($row.find('.node-pick-catalog-special').val() || ''));
            const stoneKind = String($row.find('.node-pick-stone-kind').val() || '');
            $row.find('.node-pick-stone-power-wrap').toggleClass('hidden', stoneKind !== 'stonePowerSupport');
            syncSpellPanel($row);
        };
        const $specArtifactRank = html.find('#node-spec-artifact-rank');
        const $functionBudgetWarning = html.find('.node-progression-budget-warning');
        // Authored picks aren't editable in the DOM; keep them around so the live
        // preview (and save) reflect them instead of dropping the bespoke lines.
        const storedAuthoredByLevel = new Map();
        for (const p of (Array.isArray(this.item.system.progressionPicks)
            ? this.item.system.progressionPicks
            : [])) {
            if (p?.kind === 'authored')
                storedAuthoredByLevel.set(Number(p.level), p);
        }
        // Read the current picks straight from the DOM (same shape `saveNode` builds).
        const readProgressionPicksFromDom = () => {
            const picks = [];
            html.find('.node-progression-pick').each((_i, el) => {
                const $row = $(el);
                const levelRaw = parseInt(String($row.attr('data-level') || ''), 10);
                const level = (levelRaw === 2 || levelRaw === 3 ? levelRaw : 1);
                const kind = String($row.find('.node-pick-kind').val() || 'none').trim();
                if (kind === 'authored') {
                    const stored = storedAuthoredByLevel.get(level);
                    if (stored)
                        picks.push(stored);
                }
                else if (kind === 'power') {
                    const resolved = readPowerPickFields($row);
                    if (resolved?.powerTemplateId) {
                        picks.push({ level, kind: 'power', ...resolved });
                    }
                }
                else if (kind === 'stoneFunction') {
                    const sfKind = String($row.find('.node-pick-stone-kind').val() || '').trim();
                    const sfAttr = String($row.find('.node-pick-stone-attr').val() || '').trim();
                    const sfPower = String($row.find('.node-pick-stone-power').val() || '').trim();
                    if (sfKind && sfAttr) {
                        const sf = {
                            kind: sfKind,
                            attribute: sfAttr,
                        };
                        if (sfKind === 'stonePowerSupport' && sfPower)
                            sf.stonePowerId = sfPower;
                        picks.push({ level, kind: 'stoneFunction', stoneFunction: sf });
                    }
                }
            });
            return picks;
        };
        const refreshFunctionBudgetWarning = () => {
            const picks = readProgressionPicksFromDom();
            const rank = normalizeArtifactRank($specArtifactRank.val());
            const slot = String($specSlot.val() || '').trim();
            const skipBudget = artifactSkipsFunctionBudgetFromSystem({
                echoKey: String(this.item.system.echoKey || ''),
                binding: String(this.item.system.binding || ''),
            });
            const messages = [];
            if (!skipBudget) {
                const counts = countArtifactProgressionFunctions(picks);
                const check = validateArtifactFunctionBudget(rank, counts);
                if (!check.valid)
                    messages.push(...check.errors);
            }
            for (const pick of picks) {
                if (pick.kind !== 'power' || !pick.powerTemplateId)
                    continue;
                if (isPassiveReinforcementPowerTemplate(pick.powerTemplateId) &&
                    !isPowerProgressionPickAllowedOnSlot(pick, slot)) {
                    messages.push('Passive Reinforcement is only allowed on Ring and Amulet Artifacts.');
                    break;
                }
            }
            if (messages.length) {
                $functionBudgetWarning.text(messages.join(' ')).removeClass('hidden');
            }
            else {
                $functionBudgetWarning.addClass('hidden').text('');
            }
        };
        // Regenerate the read-only Level Progression table from the live picks so the
        // bottom table stays in sync with the picks above without needing a save.
        const previewNodeLevel = Math.max(1, Math.min(10, Number(this.item.system?.level) || 1));
        const rebuildLevelProgressionPreview = () => {
            const rows = deriveLevelProgressionFromPicks(readProgressionPicksFromDom());
            const $tbody = html.find('.node-levelprog-table tbody');
            $tbody.empty();
            for (const r of rows) {
                const cur = Number(r.level) === previewNodeLevel ? ' class="node-levelprog-current"' : '';
                const special = r.special
                    ? `<span class="node-levelprog-special" title="Special">${escHtml(r.special)}</span>`
                    : '';
                $tbody.append(`<tr${cur}>` +
                    `<td class="node-levelprog-lvl">${escHtml(String(r.level))}</td>` +
                    `<td class="node-levelprog-name">${escHtml(r.name || '—')}${special}</td>` +
                    `<td>${escHtml(r.type || '—')}</td>` +
                    `<td>${escHtml(r.range || '—')}</td>` +
                    `<td>${escHtml(r.duration || '—')}</td>` +
                    `<td class="node-levelprog-effect">${escHtml(r.effect || '')}</td>` +
                    `</tr>`);
            }
            html.find('.node-levelprog-empty').toggleClass('hidden', rows.length > 0);
        };
        html.find('.node-progression-pick').each((_i, el) => {
            const $row = $(el);
            const $tpl = $row.find('.node-pick-template');
            if ($tpl.length)
                $tpl.val(String($tpl.attr('data-current') || ''));
            const $catalogSpecial = $row.find('.node-pick-catalog-special');
            if ($catalogSpecial.length) {
                $catalogSpecial.val(String($catalogSpecial.attr('data-current') || ''));
            }
            populateCatalogSpecialSelect($row, String($tpl.val() || $tpl.attr('data-current') || ''), String($catalogSpecial.attr('data-current') || ''));
            populateStonePowerSelect($row, String($row.find('.node-pick-stone-power').attr('data-current') || ''));
            syncProgressionRow($row);
        });
        refreshFunctionBudgetWarning();
        rebuildLevelProgressionPreview();
        $specArtifactRank.on('change', refreshFunctionBudgetWarning);
        html.on('change', '.node-pick-kind', (e) => {
            syncProgressionRow($(e.currentTarget).closest('.node-progression-pick'));
            refreshFunctionBudgetWarning();
            rebuildLevelProgressionPreview();
        });
        html.on('change', '.node-pick-power-mode', (e) => {
            const $row = $(e.currentTarget).closest('.node-progression-pick');
            const mode = String($(e.currentTarget).val() || 'active');
            populatePowerTemplateSelect($row, mode, '');
            populateCatalogSpecialSelect($row, '', '');
            syncProgressionRow($row);
            rebuildLevelProgressionPreview();
        });
        html.on('change', '.node-pick-template, .node-pick-name, .node-pick-catalog-special', (e) => {
            const $row = $(e.currentTarget).closest('.node-progression-pick');
            if ($(e.currentTarget).hasClass('node-pick-template')) {
                populateCatalogSpecialSelect($row, String($(e.currentTarget).val() || ''), '');
            }
            syncProgressionRow($row);
            refreshFunctionBudgetWarning();
            rebuildLevelProgressionPreview();
        });
        html.on('change', '.node-pick-is-spell', (e) => {
            syncSpellPanel($(e.currentTarget).closest('.node-progression-pick'));
            rebuildLevelProgressionPreview();
        });
        html.on('change', '.node-pick-casting-attr, .node-pick-spell-resolution', () => {
            rebuildLevelProgressionPreview();
        });
        html.on('change', '.node-pick-stone-kind', (e) => {
            syncProgressionRow($(e.currentTarget).closest('.node-progression-pick'));
            refreshFunctionBudgetWarning();
            rebuildLevelProgressionPreview();
        });
        html.on('change', '.node-pick-stone-attr', (e) => {
            const $row = $(e.currentTarget).closest('.node-progression-pick');
            populateStonePowerSelect($row, String($row.find('.node-pick-stone-power').val() || ''));
            refreshFunctionBudgetWarning();
            rebuildLevelProgressionPreview();
        });
        html.on('change', '.node-pick-stone-power', () => {
            refreshFunctionBudgetWarning();
            rebuildLevelProgressionPreview();
        });
        // When the Slot changes, refresh per-pick Stone Power lists and budget hints.
        $specSlot.on('change', () => {
            html.find('.node-progression-pick').each((_i, el) => {
                const $row = $(el);
                populateStonePowerSelect($row, String($row.find('.node-pick-stone-power').val() || ''));
            });
            refreshFunctionBudgetWarning();
            rebuildLevelProgressionPreview();
        });
        // Base Value rows are kept in sync by `rebuildBaseValueRows` (called from
        // refreshSpecForSlot). Here we only react to the per-row choices changing.
        html.on('change', '.node-spec-bv-type', (e) => {
            syncBvRow($(e.currentTarget).closest('.node-spec-bv-row'));
            syncBaseValueExclusivity();
        });
        html.on('change', '.node-spec-bv-special', (e) => {
            syncBvRow($(e.currentTarget).closest('.node-spec-bv-row'));
            syncBaseValueExclusivity();
        });
        // Armor type drives the canonical Light/Medium/Heavy Armor + Evade tables.
        html.on('change', '#node-armor-type', () => {
            const weight = normalizeArtifactArmorWeight(String(html.find('#node-armor-type').val() || '')) || 'light';
            const lvl = Math.max(1, Math.min(10, Number(this._nodeLevel) || 1));
            const def = getArmorDefinitionForType(weight);
            const bonus = artifactArmorBonusForLevel(weight, lvl);
            const evade = artifactArmorEvadeForLevel(weight, lvl);
            html.find('#node-armor-value').val(String(bonus));
            html.find('#node-armor-total').val(String(bonus + (def?.armorValue ?? 0)));
            html.find('#node-armor-evade').val(String(evade));
            html.find('#node-armor-skill-penalty').val(def?.skillPenalty === '—' ? '' : def?.skillPenalty || '');
            this._armorWeight = weight;
            for (const type of ['bodyArmor', 'evade']) {
                const derived = deriveBaseValueDisplay(type, lvl, weight);
                const map = this._typeDerivedMap || {};
                const labelMap = this._typeDerivedLabelMap || {};
                map[type] = derived.display;
                labelMap[type] = derived.label || derived.display;
                this._typeDerivedMap = map;
                this._typeDerivedLabelMap = labelMap;
            }
            $specBvContainer.find('.node-spec-bv-row').each((_i, el) => syncBvRow($(el)));
            syncBaseValueExclusivity();
        });
        // No "+ Add" for innates/specials anymore: the Base Type prefill is the
        // full kit, the GM may only remove rows. The one Free Trait dropdown next
        // to Base Type is the single allowed addition; new Specials come from the
        // artifact's Powers.
        html.on('change', '.node-weapon-special-id', (e) => {
            const $row = $(e.currentTarget).closest('.node-special-row');
            syncSpecialRowValueVisibility($row);
        });
        html.find('.node-special-row').each((_i, el) => {
            syncSpecialRowValueVisibility($(el));
        });
        html.on('click', '.node-row-remove', (e) => {
            const $row = $(e.currentTarget).closest('.node-select-row, .node-special-row');
            if ($row.hasClass('node-row-locked'))
                return;
            const $parent = $row.parent();
            const isSpecial = $row.hasClass('node-special-row');
            const minRows = 1;
            if ($parent.find(isSpecial ? '.node-special-row' : '.node-select-row').length <= minRows) {
                if (isSpecial) {
                    $row.find('.node-weapon-special-id').val('');
                    $row.find('.node-weapon-special-val').val('');
                    $row.find('.node-weapon-special-val-wrap').addClass('hidden');
                }
                else {
                    $row.find('.node-weapon-innate').val('');
                }
                return;
            }
            $row.remove();
        });
        html.find('button[data-button="save"]').on('click', async (e) => {
            e.preventDefault();
            try {
                await this.saveNode(html);
                await Promise.resolve(this._onSaved?.());
                this.close();
            }
            catch (err) {
                console.error(err);
                ui.notifications?.error('Could not save artifact node.');
            }
        });
        html.find('button[data-button="cancel"]').on('click', () => {
            this.close();
        });
    }
    collectSelectValues(html, selectClass) {
        const out = [];
        html.find(selectClass).each((_i, el) => {
            const v = ($(el).val() || '').trim();
            if (v)
                out.push(v);
        });
        return out;
    }
    collectWeaponSpecials(html) {
        const out = [];
        html.find('.node-special-row').each((_i, el) => {
            const $r = $(el);
            const id = String($r.find('.node-weapon-special-id').val() || '').trim();
            if (!id)
                return;
            const ef = getEffectById(id);
            let value;
            if (ef?.hasValue) {
                const raw = String($r.find('.node-weapon-special-val').val() || '').trim();
                if (raw !== '') {
                    const n = parseInt(raw, 10);
                    if (Number.isFinite(n))
                        value = n;
                }
            }
            out.push({ specialId: id, value });
        });
        return out;
    }
    mergeInnatesForSave(html, lineage) {
        const dom = this.collectSelectValues(html, '.node-weapon-innate');
        const merged = [...lineage.lockedInnateList];
        const seen = new Set(merged);
        for (const v of dom) {
            if (v && !lineage.lockedInnateSet.has(v) && !seen.has(v)) {
                seen.add(v);
                merged.push(v);
            }
        }
        return merged;
    }
    mergeSpecialsForSave(html, lineage) {
        const collected = this.collectWeaponSpecials(html);
        const byKey = new Map(collected.map((r) => [specialRefKey(r), r]));
        const merged = [];
        for (const lock of lineage.lockedSpecialList) {
            merged.push(byKey.get(specialRefKey(lock)) || lock);
        }
        for (const c of collected) {
            if (!lineage.lockedSpecialKeySet.has(specialRefKey(c)))
                merged.push(c);
        }
        return merged;
    }
    async saveNode(html) {
        if (!game.user?.isGM) {
            ui.notifications?.warn('Only the GM can edit artifact nodes.');
            return;
        }
        const lineage = resolveLineageForItem(this.item);
        const baseProfileVal = String(html.find('#node-spec-base-profile').val() || '').trim();
        const slotVal = String(html.find('#node-spec-slot').val() || '').trim();
        let kind = deriveArtifactKindFromProfile(baseProfileVal);
        let gearSlot = kind === 'gear' ? deriveGearSlotFromSlot(slotVal) : '';
        let weaponType = html.find('#node-weapon-type').val() || 'melee';
        let hands = Math.min(2, Math.max(1, parseInt(html.find('#node-weapon-hands').val(), 10) || 1));
        // The Base Profile is the source of truth for weapon basics: a
        // *Ranged*/*Melee*, One-/Two-Handed profile fixes both weaponType and the
        // hand count (which then drives the printable sheet's range rule).
        const profileBasics = weaponBasicsForProfile(baseProfileVal);
        if (profileBasics) {
            weaponType = profileBasics.weaponType;
            hands = profileBasics.hands;
        }
        if (!lineage.isLineageRoot) {
            kind = lineage.lockedBasics.artifactKind;
            gearSlot = lineage.lockedBasics.gearSlot;
            weaponType = lineage.lockedBasics.weaponType;
            hands = lineage.lockedBasics.hands;
        }
        const preset = html.find('#node-weapon-damage-preset').val();
        const damage = coerceTreeDamage(preset || '1d8');
        const innateAbilities = this.mergeInnatesForSave(html, lineage);
        const specials = this.mergeSpecialsForSave(html, lineage);
        // Free Trait: one free weapon property, chosen on the root node only.
        // Because the dropdown is the only editor for it (it never renders as an
        // innate row), switching the pick automatically drops the previous trait.
        const prevFreeTrait = String(this.item.system.freeTrait || '').trim();
        let freeTrait = lineage.isLineageRoot
            ? String(html.find('#node-spec-free-trait').val() || '').trim()
            : prevFreeTrait;
        if (!ARTIFACT_FREE_TRAIT_OPTIONS.includes(freeTrait))
            freeTrait = '';
        if (freeTrait && !innateAbilities.includes(freeTrait))
            innateAbilities.push(freeTrait);
        const prevAttackAttribute = String(this.item.system.attackAttribute || '').trim();
        const attackAttributeRaw = lineage.isLineageRoot
            ? String(html.find('#node-spec-attack-attribute').val() || '').trim()
            : prevAttackAttribute;
        const attackAttribute = normalizeArtifactAttackAttribute(attackAttributeRaw) || 'default';
        const artifactWeapon = {
            weaponType,
            damage,
            range: String(html.find('#node-weapon-range').val() || '0m').trim() || '0m',
            hands,
            innateAbilities,
            specials
        };
        let armorType = String(html.find('#node-armor-type').val() || 'light');
        let shieldType = String(html.find('#node-shield-type').val() || 'parry');
        if (!lineage.isLineageRoot) {
            armorType = lineage.rootArmorType;
            shieldType = lineage.rootShieldType;
        }
        const armorWeight = normalizeArtifactArmorWeight(armorType) || 'light';
        const nodeLevelForArmor = Math.max(1, Math.min(10, Number(this.item.system.level) || 1));
        const armorDef = getArmorDefinitionForType(armorWeight);
        const artifactArmor = {
            type: armorWeight,
            armorValue: artifactArmorBonusForLevel(armorWeight, nodeLevelForArmor),
            evadeModifier: artifactArmorEvadeForLevel(armorWeight, nodeLevelForArmor),
            skillPenalty: armorDef?.skillPenalty === '—' ? '' : armorDef?.skillPenalty || '',
        };
        const artifactShield = {
            type: shieldType,
            shieldValue: parseInt(html.find('#node-shield-value').val(), 10) || 0,
            evadeBonus: parseInt(html.find('#node-shield-evade').val(), 10) || 0,
            skillPenalty: String(html.find('#node-shield-skill-penalty').val() || '').trim()
        };
        const requirements = {
            stones: parseInt(html.find('#node-stones').val(), 10) || 0,
            masteryRank: parseInt(html.find('#node-mastery-rank').val(), 10) || 1
        };
        const inventorySize = String(html.find('#node-inventory-size').val() || '1x1').trim() || '1x1';
        const clearedBonuses = { attack: 0, damage: '', defense: 0, specials: [] };
        // ---- New Artifact Spec (Slot / Base Profile / Base Values / Stone Function / Binding) ----
        const specSlotRaw = String(html.find('#node-spec-slot').val() || '').trim();
        const specSlot = ARTIFACT_SLOT_KEYS.includes(specSlotRaw)
            ? specSlotRaw
            : null;
        const specBaseProfileRaw = String(html.find('#node-spec-base-profile').val() || '').trim();
        let specBaseProfile = null;
        if (specSlot && specBaseProfileRaw) {
            const allowed = BASE_PROFILES_BY_SLOT[specSlot] || [];
            if (allowed.includes(specBaseProfileRaw)) {
                specBaseProfile = specBaseProfileRaw;
            }
        }
        // Binding is no longer edited here; preserve whatever the item already has.
        const existingBinding = String(this.item.system.binding || 'unbound').trim();
        const specBinding = existingBinding === 'echo' || existingBinding === 'bound' ? existingBinding : 'unbound';
        const baseValueLimit = specSlot ? BASE_VALUE_LIMIT_BY_SLOT[specSlot] : BASE_VALUE_HARD_CAP;
        const baseValueRows = html.find('.node-spec-bv-row').toArray();
        const baseValues = [];
        const usedLetters = new Set();
        // A Base Value type may appear only once per artifact — except "Weapon
        // Special", where two *different* specials are allowed (e.g. Dragon Claws:
        // Penetration + Precision). Duplicates are dropped on save.
        const usedTypes = new Set();
        const usedSpecialIds = new Set();
        for (const row of baseValueRows) {
            if (baseValues.length >= baseValueLimit)
                break;
            const $row = $(row);
            const slotLetterRaw = String($row.attr('data-bv-slot') || 'a').trim().toLowerCase();
            const slotLetter = slotLetterRaw === 'b' || slotLetterRaw === 'c' ? slotLetterRaw : 'a';
            if (usedLetters.has(slotLetter))
                continue;
            const typeRaw = String($row.find('.node-spec-bv-type').val() || '').trim();
            if (!typeRaw || typeRaw === 'none')
                continue; // "None" slots are not stored
            if (specSlot && !isBaseValueTypeAllowedForSlot(specSlot, typeRaw)) {
                continue;
            }
            const isSpecial = typeRaw === 'weaponSpecial';
            if (!isSpecial && usedTypes.has(typeRaw))
                continue; // no duplicate non-special types
            // Label: for a Special, store the chosen Special id; otherwise the type label.
            let label;
            if (isSpecial) {
                label = String($row.find('.node-spec-bv-special').val() || '').trim();
                if (!label)
                    continue; // a Special row with no Special chosen is dropped
                if (usedSpecialIds.has(label))
                    continue; // no duplicate Specials
                usedSpecialIds.add(label);
            }
            else {
                label = BASE_VALUE_TYPE_LABELS[typeRaw] || '';
                usedTypes.add(typeRaw);
            }
            usedLetters.add(slotLetter);
            const nodeLevel = Math.max(1, Math.min(10, Number(this.item.system.level) || 1));
            const bvUnlocked = isBaseValueSlotUnlocked(slotLetter, nodeLevel);
            // Value: manual override wins, else the auto-derived value (only when unlocked).
            const overrideStr = String($row.find('.node-spec-bv-override').val() || '').trim();
            const derivedStr = bvUnlocked
                ? String($row.find('.node-spec-bv-derived').attr('data-derived') || '').trim()
                : '';
            const valueStr = overrideStr || derivedStr;
            const valueNum = Number(valueStr);
            const entry = {
                slot: slotLetter,
                type: typeRaw,
                label,
                value: valueStr === '' || Number.isNaN(valueNum) ? valueStr : valueNum,
            };
            if ((typeRaw === 'bodyArmor' || typeRaw === 'evade') && specSlot === 'body') {
                entry.armorWeightClass = armorWeight;
            }
            baseValues.push(entry);
        }
        if (specSlot === 'body') {
            const xorErr = bodyArtifactArmorEvadeXorError(baseValues);
            if (xorErr) {
                ui.notifications?.error(xorErr);
                return;
            }
            const evadePathErr = bodyArtifactEvadePathAllowedError(armorWeight, baseValues);
            if (evadePathErr) {
                ui.notifications?.error(evadePathErr);
                return;
            }
        }
        const bodyUsesArmorBv = baseValues.some((b) => b.type === 'bodyArmor');
        const bodyUsesEvadeBv = baseValues.some((b) => b.type === 'evade');
        if (specSlot === 'body' && armorDef) {
            if (bodyUsesArmorBv && !bodyUsesEvadeBv) {
                artifactArmor.armorValue = artifactArmorBonusForLevel(armorWeight, nodeLevelForArmor);
                artifactArmor.evadeModifier = armorDef.evadeModifier;
            }
            else if (bodyUsesEvadeBv && !bodyUsesArmorBv) {
                artifactArmor.armorValue = 0;
                artifactArmor.evadeModifier = artifactArmorEvadeForLevel(armorWeight, nodeLevelForArmor);
            }
        }
        // ---- Level Progression picks (Level 1/2/3 = Power or Stone Function) ----
        const stoneFnKinds = [
            'stonePowerSupport',
            'stonePool',
            'stoneRefresh',
            'stoneBattery',
        ];
        // Authored (bespoke) picks are read-only in the UI; reuse the stored pick so
        // a save never recompiles them away.
        const storedAuthoredByLevel = new Map();
        for (const p of (Array.isArray(this.item.system.progressionPicks)
            ? this.item.system.progressionPicks
            : [])) {
            if (p?.kind === 'authored')
                storedAuthoredByLevel.set(Number(p.level), p);
        }
        const progressionPicks = [];
        html.find('.node-progression-pick').each((_i, el) => {
            const $row = $(el);
            const levelRaw = parseInt(String($row.attr('data-level') || ''), 10);
            const level = (levelRaw === 2 || levelRaw === 3 ? levelRaw : 1);
            const kindRaw = String($row.find('.node-pick-kind').val() || 'none').trim();
            if (kindRaw === 'authored') {
                const stored = storedAuthoredByLevel.get(level);
                if (stored)
                    progressionPicks.push(stored);
            }
            else if (kindRaw === 'power') {
                const resolved = readPowerPickFieldsFromRow($row);
                if (resolved?.powerTemplateId) {
                    progressionPicks.push({ level, kind: 'power', ...resolved });
                }
            }
            else if (kindRaw === 'stoneFunction') {
                const sfKind = String($row.find('.node-pick-stone-kind').val() || '').trim();
                const sfAttr = String($row.find('.node-pick-stone-attr').val() || '').trim();
                const sfPower = String($row.find('.node-pick-stone-power').val() || '').trim();
                if (sfKind &&
                    sfAttr &&
                    stoneFnKinds.includes(sfKind)) {
                    const sf = {
                        kind: sfKind,
                        attribute: sfAttr,
                    };
                    if (sfKind === 'stonePowerSupport' && sfPower)
                        sf.stonePowerId = sfPower;
                    progressionPicks.push({ level, kind: 'stoneFunction', stoneFunction: sf });
                }
            }
        });
        // Derive the single canonical Stone Function from the first Stone Function pick
        // (keeps the actor-side aggregator working). Spec allows only one; soft-warn on more.
        const stoneFnPicks = progressionPicks.filter((p) => p.kind === 'stoneFunction' && p.stoneFunction);
        const stoneFunction = stoneFnPicks[0]?.stoneFunction || null;
        if (stoneFnPicks.length > 1) {
            ui.notifications?.warn('More than one Stone Function selected; the spec allows at most one per artifact. Only the first is applied.');
        }
        // Picks are the single source of truth for the staged 1-9 rows; the Level 10
        // Ultimate (e.g. True Dragon Head) lives only in the authored table, so merge
        // it back in via resolveFullLevelProgression rather than dropping it.
        const authoredTable = Array.isArray(this.item.system.levelProgression)
            ? this.item.system.levelProgression
            : [];
        const levelProgression = resolveFullLevelProgression(authoredTable, progressionPicks, {
            preferAuthored: this.item.system.useAuthoredLevelProgression === true,
        });
        const equipSlots = inferArtifactEquipSlots({
            artifactKind: kind,
            gearSlot,
            artifactWeapon,
            slot: specSlot || undefined,
            baseProfile: specBaseProfile || undefined,
        });
        const treeDepth = Math.max(1, Math.min(10, Number(lineage.depth) || 1));
        const storedLevel = Math.max(1, Math.min(10, Number(this.item.system?.level) || 1));
        const clampedLevel = Math.max(storedLevel, treeDepth);
        if (storedLevel < treeDepth) {
            ui.notifications?.warn(`Node system.level was ${storedLevel} but tree depth is ${treeDepth}; clamped to ${clampedLevel}.`);
        }
        const updates = {
            'system.artifactKind': kind,
            'system.gearSlot': gearSlot,
            'system.artifactWeapon': artifactWeapon,
            'system.artifactArmor': artifactArmor,
            'system.artifactShield': artifactShield,
            'system.bonuses': clearedBonuses,
            'system.requirements': requirements,
            'system.inventorySize': inventorySize,
            'system.slot': specSlot,
            'system.artifactRank': normalizeArtifactRank(html.find('#node-spec-artifact-rank').val()),
            'system.baseProfile': specBaseProfile,
            'system.baseTypeKey': String(html.find('#node-spec-base-type').val() || '').trim(),
            'system.freeTrait': freeTrait,
            'system.attackAttribute': attackAttribute,
            'system.baseValues': baseValues,
            'system.stoneFunction': stoneFunction,
            'system.progressionPicks': progressionPicks,
            'system.levelProgression': levelProgression,
            'system.level': clampedLevel,
            'system.currentLevel': clampedLevel,
            'system.powers': [],
            'system.imgAlt': String(html.find('#node-img-alt').val() || '').trim(),
            'system.binding': specBinding,
            ...(equipSlots ? { 'system.equipSlots': equipSlots } : {})
        };
        await this.item.update(updates);
        const childIds = this.item.getFlag('mastery-system', 'childIds') || [];
        if (childIds.length > 0) {
            await syncArtifactInheritedFromParent(this.item);
        }
        await pushWorldArtifactNodeToEmbeddedActors(this.item);
        ui.notifications?.info('Artifact node updated.');
    }
}
//# sourceMappingURL=node-editor.js.map