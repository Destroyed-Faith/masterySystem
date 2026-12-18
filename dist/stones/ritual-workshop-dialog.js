/**
 * Ritual Workshop — Core Ritual catalogue + Raise-count Profession Check UI (DF 2026).
 * Declare how many Raises before rolling; on success they climb the Ritual's
 * Raise table (0–4) and the rest go to normal Raise effects.
 * Lives on the character sheet Rituals tab (no extra window).
 */
import { performRitualRoll } from '../combat/ritual-roll-handler.js';
import { CORE_RITUALS, coreRitualTierText, getCoreRitualById, isSealPassage, ritualTableMax, stripRitualMarkdown, } from '../rules/core-rituals.js';
import { RITUAL_MAX_NAMED_TIER, RITUAL_MAX_TOTAL_RAISES, planRitualRaises, ritualFreeRaisesFromSpecialization, ritualSealedStoneCost, } from '../rules/ritual-tn.js';
import { getSkillCritUsesRemaining, skillCritDailyAllowance, } from '../rules/skill-advantage.js';
import { ensureCharacterMemories, getUnusedMemories, memoriesEligibleForCheck, } from '../rules/memories.js';
import { clearRitualRequest, readRitualRequest, reviewRitualRequest, submitRitualRequest, } from './ritual-request.js';
import { poolSpendableStones } from '../utils/artifact-actor-rules.js';
import { getStoneGemStyle } from '../utils/stone-attribute-ui.js';
import { masteryLocalize } from '../utils/mastery-localize.js';
const POOL_ATTRS = [
    'might',
    'agility',
    'vitality',
    'intellect',
    'resolve',
    'influence',
    'wits',
];
const ATTR_LABELS = {
    might: 'Might',
    agility: 'Agility',
    vitality: 'Vitality',
    intellect: 'Intellect',
    resolve: 'Resolve',
    influence: 'Influence',
    wits: 'Wits',
};
function attrLabel(key) {
    return ATTR_LABELS[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}
function specKeyOf(spec, index) {
    return String(spec.id || `${spec.field ?? ''}:${spec.name}` || `spec-${index}`);
}
/** Split `exampleApproaches` ("a Mason taps …; a Woodcutter lays ….") into chips labelled by Profession. */
function parseExampleApproaches(text) {
    const cleaned = stripRitualMarkdown(text).replace(/\.\s*$/, '');
    if (!cleaned)
        return [];
    return cleaned
        .split(/\s*;\s*/)
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
        const m = part.match(/^(?:an?|the)\s+((?:[A-Z][\w'-]*\s+)*[A-Z][\w'-]*)/);
        const sentence = part.charAt(0).toUpperCase() + part.slice(1);
        return { label: m ? m[1] : part.split(/\s+/).slice(0, 2).join(' '), text: sentence };
    });
}
export class RitualWorkshopController {
    actor;
    selectedId;
    /** Free-text description of how the Ritual is performed. */
    approach = '';
    /** Raises declared before rolling (0–8); spent on the Raise table after success. */
    declaredRaises = 0;
    /** One declared Raise reserved for Speed (1 Forearm instead of 1 Tyhran Hour). */
    speed = false;
    /** Seal Passage: open an existing seal (Raise 4 mode) instead of sealing. */
    sealOpen = false;
    /** Source / task level; Base TN = 4 × max(3, level). */
    taskLevel = 3;
    gmMod = 0;
    attributeKey = POOL_ATTRS[0];
    /** Selected Profession key ('' = none). No Profession does not impose untrained Disadvantage. */
    specKey = '';
    /** Player explanation of how the Profession supports this Ritual method (GM adjudicates). */
    professionWhy = '';
    declareTrainingCrit = false;
    /** Selected Memory ids for Free Raises (trained, out of combat). */
    selectedMemoryIds = [];
    placed = [];
    uiScrollTop = 0;
    onRefresh;
    /** `${id}:${status}` of the request last copied into the fields. */
    #syncedRequestKey = '';
    constructor(actor, opts) {
        this.actor = actor;
        this.onRefresh = opts.onRefresh;
        const pending = this.#isGM() ? null : readRitualRequest(actor);
        const initial = (opts.ritualId && getCoreRitualById(opts.ritualId)) ||
            (pending && getCoreRitualById(pending.ritualId)) ||
            CORE_RITUALS[0];
        this.selectedId = initial?.id ?? '';
    }
    #isGM() {
        return !!game.user?.isGM;
    }
    /** The player's own request for the selected Ritual (GMs roll directly). */
    #request() {
        if (this.#isGM())
            return null;
        return readRitualRequest(this.actor);
    }
    #mode() {
        if (this.#isGM())
            return 'gm';
        const req = this.#request();
        if (!req || req.ritualId !== this.selectedId)
            return 'draft';
        return req.status;
    }
    /** Copy a sent / answered request back into the fields once per id + status. */
    #syncFromRequest() {
        const req = this.#request();
        if (!req || req.ritualId !== this.selectedId)
            return;
        const key = `${req.id}:${req.status}`;
        if (key === this.#syncedRequestKey)
            return;
        this.#syncedRequestKey = key;
        this.approach = req.approach;
        this.attributeKey = POOL_ATTRS.includes(req.attributeKey)
            ? req.attributeKey
            : POOL_ATTRS[0];
        this.declaredRaises = req.declaredRaises;
        this.speed = req.speed;
        this.sealOpen = req.sealOpen;
        this.specKey = req.specKey;
        this.professionWhy = req.professionWhy;
        this.declareTrainingCrit = req.declareTrainingCrit;
        this.selectedMemoryIds = [...(req.selectedMemoryIds ?? [])];
        if (req.status === 'approved') {
            this.taskLevel = Math.max(1, Math.floor(Number(req.taskLevel) || 3));
            this.gmMod = Math.floor(Number(req.gmMod) || 0);
        }
        this.placed = [];
    }
    /** Profession whose benefits apply: the GM's own pick, or the player's once the GM approved it. */
    #effectiveSpec() {
        const spec = this.#selectedSpec();
        if (!spec)
            return null;
        const mode = this.#mode();
        if (mode === 'approved')
            return this.#request()?.professionApproved ? spec : null;
        return spec;
    }
    select(ritualId) {
        const ritual = getCoreRitualById(ritualId);
        if (!ritual)
            return;
        this.selectedId = ritual.id;
        this.declaredRaises = 0;
        this.speed = false;
        this.sealOpen = false;
        this.placed = [];
        this.#syncedRequestKey = '';
    }
    #selectedRitual() {
        return getCoreRitualById(this.selectedId) ?? CORE_RITUALS[0];
    }
    #specializations() {
        const raw = this.actor?.system?.specializations;
        const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
        return list
            .filter((s) => s && String(s.name ?? '').trim())
            .map((s) => ({
            id: s.id,
            name: String(s.name),
            field: s.field,
            scope: s.scope,
            rank: Math.max(0, Math.floor(Number(s.rank) || 0)),
        }));
    }
    #selectedSpec() {
        if (!this.specKey)
            return null;
        const specs = this.#specializations();
        const idx = specs.findIndex((s, i) => specKeyOf(s, i) === this.specKey);
        return idx >= 0 ? specs[idx] : null;
    }
    #clampRaises() {
        this.declaredRaises = Math.max(0, Math.min(RITUAL_MAX_TOTAL_RAISES, Math.floor(Number(this.declaredRaises) || 0)));
        const ritual = this.#selectedRitual();
        if (!ritual || !isSealPassage(ritual))
            this.sealOpen = false;
        this.taskLevel = Math.max(1, Math.floor(Number(this.taskLevel) || 1));
        if (!POOL_ATTRS.includes(this.attributeKey))
            this.attributeKey = POOL_ATTRS[0];
        if (this.specKey && !this.#selectedSpec())
            this.specKey = '';
    }
    #memoryFreeRaises() {
        const trained = Math.max(0, Math.floor(Number(this.#effectiveSpec()?.rank) || 0)) > 0;
        if (!memoriesEligibleForCheck({ actor: this.actor, trained }))
            return 0;
        const unused = new Set(getUnusedMemories(ensureCharacterMemories(this.actor.system).memories).map((m) => m.id));
        return this.selectedMemoryIds.filter((id) => unused.has(id)).length;
    }
    #plan() {
        const ritual = this.#selectedRitual();
        return planRitualRaises({
            taskLevel: this.taskLevel,
            declaredRaises: this.declaredRaises,
            speed: this.speed,
            openMode: this.sealOpen,
            tableMax: ritual ? ritualTableMax(ritual, this.sealOpen) : RITUAL_MAX_NAMED_TIER,
            memoryFreeRaises: this.#memoryFreeRaises(),
            specializationRank: this.#effectiveSpec()?.rank ?? 0,
        });
    }
    #trimPlacedToCost() {
        const cost = this.#plan().sealedStones;
        if (this.placed.length > cost)
            this.placed = this.placed.slice(0, cost);
    }
    #canRoll(plan) {
        const mode = this.#mode();
        if (mode !== 'gm' && mode !== 'approved')
            return false;
        return (!!this.#selectedRitual() &&
            plan.ok &&
            this.placed.length === plan.sealedStones &&
            POOL_ATTRS.includes(this.attributeKey));
    }
    prepareContext() {
        const ritual = this.#selectedRitual();
        this.#syncFromRequest();
        this.#clampRaises();
        this.#trimPlacedToCost();
        const plan = this.#plan();
        const spec = this.#effectiveSpec();
        const mode = this.#mode();
        const request = this.#request();
        const ownRequest = request && request.ritualId === this.selectedId ? request : null;
        const otherRequest = request && request.ritualId !== this.selectedId
            ? { id: request.ritualId, name: getCoreRitualById(request.ritualId)?.name ?? request.ritualId }
            : null;
        const gmPendingRequest = this.#isGM() && readRitualRequest(this.actor)?.status === 'pending';
        const tnKnown = mode === 'gm' || mode === 'approved';
        const stoneCost = plan.sealedStones;
        const baseTn = plan.baseTn + this.gmMod;
        const finalTn = plan.finalTn + this.gmMod;
        const sealPassage = !!ritual && isSealPassage(ritual);
        const specs = this.#specializations();
        const specOptions = [
            { key: '', label: 'None', selected: !this.specKey },
            ...specs.map((s, i) => {
                const key = specKeyOf(s, i);
                const free = ritualFreeRaisesFromSpecialization(s.rank);
                return {
                    key,
                    label: `${s.name} (Rank ${s.rank}${free ? `, ${free} Free` : ''})`,
                    selected: key === this.specKey,
                };
            }),
        ];
        const attrOptions = POOL_ATTRS.map((key) => ({
            key,
            label: attrLabel(key),
            selected: key === this.attributeKey,
        }));
        const raiseOptions = Array.from({ length: RITUAL_MAX_TOTAL_RAISES + 1 }, (_, count) => ({
            count,
            selected: count === this.declaredRaises,
        }));
        const placedCount = {};
        for (const attr of this.placed)
            placedCount[attr] = (placedCount[attr] ?? 0) + 1;
        const pools = POOL_ATTRS.map((attr) => {
            const style = getStoneGemStyle(attr) ?? { fill: '#888888', stroke: '#aaaaaa' };
            const spendable = Math.max(0, poolSpendableStones(this.actor, attr) - (placedCount[attr] ?? 0));
            return {
                attr,
                label: ATTR_LABELS[attr],
                spendable,
                gemStyle: style,
                gemSlots: Array.from({ length: spendable }, (_, index) => ({
                    attr,
                    index,
                    fill: style.fill,
                    stroke: style.stroke,
                })),
            };
        }).filter((p) => p.spendable > 0 || (placedCount[p.attr] ?? 0) > 0);
        const slots = Array.from({ length: stoneCost }, (_, index) => {
            const attr = this.placed[index];
            if (!attr)
                return { index, filled: false };
            const style = getStoneGemStyle(attr) ?? { fill: '#888888', stroke: '#aaaaaa' };
            return {
                index,
                filled: true,
                attr,
                label: attrLabel(attr),
                gemStyle: style,
            };
        });
        const sealOpen = sealPassage && this.sealOpen;
        const raises = ritual
            ? [0, 1, 2, 3, 4].map((level) => {
                const unavailable = sealPassage && (sealOpen ? level < 4 : level === 4);
                return {
                    level,
                    text: coreRitualTierText(ritual, level),
                    cost: ritualSealedStoneCost(level),
                    reached: plan.ok && !unavailable && level <= plan.tableStep,
                    target: plan.ok && !unavailable && level === plan.tableStep,
                    unavailable,
                };
            })
            : [];
        const outcomePreview = plan.ok
            ? [
                `On success: ${sealOpen ? 'Raise 4 (opening)' : `Raise ${plan.tableStep}`} on the table`,
                plan.genericRaises > 0 ? `${plan.genericRaises} for normal Raise effects` : '',
                plan.speedRaises ? '1 for Speed (1 Forearm)' : '',
            ]
                .filter(Boolean)
                .join(' · ')
            : '';
        const approachChips = ritual ? parseExampleApproaches(ritual.exampleApproaches) : [];
        return {
            tabs: CORE_RITUALS.map((r) => ({
                id: r.id,
                name: r.name,
                active: r.id === this.selectedId,
            })),
            ritual: ritual
                ? {
                    id: ritual.id,
                    name: ritual.name,
                    description: ritual.tagline,
                    raises,
                }
                : null,
            meta: ritual
                ? {
                    castingTime: ritual.time,
                    duration: stripRitualMarkdown(ritual.effectDuration),
                    requirement: ritual.requirement ?? '',
                    baseTnNote: stripRitualMarkdown(ritual.baseTnNote),
                    exampleApproaches: stripRitualMarkdown(ritual.exampleApproaches),
                    danger: ritual.danger ?? '',
                    limits: stripRitualMarkdown(ritual.limits ?? ''),
                    specialCostNote: sealPassage
                        ? masteryLocalize('MASTERY.df2026.rituals.sealPassageAlt', 'Raise 4 is an alternate mode: open an existing sealed passage instead of sealing one. Declare before rolling.')
                        : '',
                }
                : null,
            mode,
            isGM: mode === 'gm',
            locked: mode === 'pending' || mode === 'approved',
            tnKnown,
            showStones: tnKnown,
            isPending: mode === 'pending',
            isApproved: mode === 'approved',
            isDeclined: mode === 'declined',
            canRequest: (mode === 'draft' || mode === 'declined') && plan.ok && !otherRequest && !!String(this.approach).trim(),
            gmNote: ownRequest?.gmNote ?? '',
            professionVerdict: ownRequest?.specName
                ? ownRequest.professionApproved
                    ? `Profession ${ownRequest.specName} approved`
                    : `Profession ${ownRequest.specName} not approved — roll without Profession benefits`
                : '',
            otherRequest,
            gmPendingRequest,
            specSelected: !!this.#selectedSpec(),
            approach: this.approach,
            professionWhy: this.professionWhy,
            canDeclareTrainingCrit: !!this.#selectedSpec() &&
                skillCritDailyAllowance(this.#selectedSpec().rank) > 0 &&
                getSkillCritUsesRemaining(this.actor, String(this.#selectedSpec().id || ''), this.#selectedSpec().rank) > 0,
            approachChips,
            declareTrainingCrit: this.declareTrainingCrit,
            taskLevel: this.taskLevel,
            gmMod: this.gmMod,
            declaredRaises: this.declaredRaises,
            raiseOptions,
            speed: this.speed,
            sealPassage,
            sealOpen,
            outcomePreview,
            specOptions,
            hasSpecializations: specs.length > 0,
            specRank: spec?.rank ?? 0,
            showMemories: Math.max(0, Math.floor(Number(spec?.rank) || 0)) > 0 &&
                memoriesEligibleForCheck({ actor: this.actor, trained: true }) &&
                getUnusedMemories(ensureCharacterMemories(this.actor.system).memories).length > 0,
            unusedMemories: (() => {
                const trained = Math.max(0, Math.floor(Number(spec?.rank) || 0)) > 0;
                if (!memoriesEligibleForCheck({ actor: this.actor, trained }))
                    return [];
                const unused = getUnusedMemories(ensureCharacterMemories(this.actor.system).memories);
                const selected = new Set(this.selectedMemoryIds);
                return unused.map((m) => ({
                    id: m.id,
                    title: m.title,
                    selected: selected.has(m.id),
                }));
            })(),
            freeRaises: plan.freeRaises,
            paidRaises: plan.paidRaises,
            totalRaises: plan.totalRaises,
            planError: plan.ok ? '' : (plan.error ?? ''),
            baseTn,
            raiseTn: finalTn,
            finalTn,
            stoneCost,
            attrOptions,
            pools,
            slots,
            canRoll: this.#canRoll(plan),
            ruleTips: [
                {
                    label: 'Profession Check',
                    text: 'Stones are the required resource — no Profession is mandatory. Describe your method, pick a fitting Attribute, and optionally name one learned Profession that genuinely supports that method. The GM approves relevance before Profession Advantage / Crit apply.',
                },
                {
                    label: 'TN',
                    text: 'The GM sets the TN: at least 12 (Task Level 3); a harder source or task uses its own Task Level × 4, never the caster\'s MR. Every declared Raise adds +4 TN. Missing the Final TN fails the whole attempt.',
                },
                {
                    label: 'Raises',
                    text: `Declare only how many Raises you want (max ${RITUAL_MAX_TOTAL_RAISES}) and what you aim for. On success, spend them on the Ritual's Raise table (0–4), one step per Raise; any rest goes to normal Raise effects (Scope, Quality, Efficiency, Insight, Safety). Profession Rank grants no Free Raises; Memories may.`,
                },
                {
                    label: 'Stones',
                    text: 'Sealed Stones by declared Raises: 0–1 = 1, 2–3 = 2, 4–8 = 3. Any color. They stay Sealed on the attempt, even on failure, until a Safe Haven Rest.',
                },
                {
                    label: 'Time',
                    text: `${ritual?.time ?? '1 Tyhran Hour'}. Speed is the one Raise effect chosen before you begin: one Speed Raise halves the time to 1 Forearm (+4 TN). Further Speed Raises have no effect.`,
                },
            ],
        };
    }
    bind(root) {
        const main = root.querySelector('.rw-main');
        if (main && this.uiScrollTop) {
            const top = this.uiScrollTop;
            main.scrollTop = top;
            requestAnimationFrame(() => {
                main.scrollTop = top;
            });
        }
        const refresh = (preserveScroll = true) => {
            const current = root.querySelector('.rw-main');
            this.uiScrollTop = preserveScroll ? (current?.scrollTop ?? 0) : 0;
            void this.onRefresh();
        };
        root.querySelectorAll('.js-rw-tab').forEach((el) => {
            el.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const id = el.dataset.id ?? '';
                if (!id || id === this.selectedId)
                    return;
                this.select(id);
                refresh(false);
            });
        });
        root.querySelector('.js-rw-approach')?.addEventListener('input', (ev) => {
            this.approach = ev.target.value;
        });
        root.querySelector('.js-rw-approach')?.addEventListener('change', (ev) => {
            this.approach = ev.target.value;
        });
        root.querySelectorAll('.js-rw-approach-chip').forEach((el) => {
            el.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                this.approach = el.dataset.text ?? '';
                refresh();
            });
        });
        root.querySelector('.js-rw-task-level')?.addEventListener('change', (ev) => {
            this.taskLevel = Math.max(1, Math.floor(Number(ev.target.value) || 1));
            refresh();
        });
        root.querySelector('.js-rw-gm-mod')?.addEventListener('change', (ev) => {
            this.gmMod = Math.floor(Number(ev.target.value) || 0);
            refresh();
        });
        root.querySelector('.js-rw-raises')?.addEventListener('change', (ev) => {
            this.declaredRaises = Math.floor(Number(ev.target.value) || 0);
            this.#clampRaises();
            this.#trimPlacedToCost();
            refresh();
        });
        root.querySelector('.js-rw-speed')?.addEventListener('change', (ev) => {
            this.speed = !!ev.target.checked;
            refresh();
        });
        root.querySelector('.js-rw-seal-mode')?.addEventListener('change', (ev) => {
            this.sealOpen = ev.target.value === 'open';
            refresh();
        });
        root.querySelector('.js-rw-spec')?.addEventListener('change', (ev) => {
            this.specKey = ev.target.value;
            if (!this.specKey) {
                this.declareTrainingCrit = false;
                this.professionWhy = '';
            }
            this.#trimPlacedToCost();
            refresh();
        });
        root.querySelector('.js-rw-profession-why')?.addEventListener('input', (ev) => {
            this.professionWhy = String(ev.target.value ?? '');
        });
        root.querySelector('.js-rw-profession-why')?.addEventListener('change', (ev) => {
            this.professionWhy = String(ev.target.value ?? '');
        });
        root.querySelector('.js-rw-training-crit')?.addEventListener('change', (ev) => {
            this.declareTrainingCrit = !!ev.target.checked;
        });
        root.querySelectorAll('.js-rw-memory').forEach((el) => {
            el.addEventListener('change', () => {
                this.selectedMemoryIds = Array.from(root.querySelectorAll('.js-rw-memory:checked')).map((n) => String(n.value || '')).filter(Boolean);
                refresh();
            });
        });
        root.querySelector('.js-rw-attr')?.addEventListener('change', (ev) => {
            this.attributeKey = ev.target.value;
            refresh();
        });
        root.querySelectorAll('.js-rw-pool-gem').forEach((el) => {
            el.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const cost = this.#plan().sealedStones;
                if (this.placed.length >= cost)
                    return;
                const attr = el.dataset.attr;
                if (!attr)
                    return;
                this.placed.push(attr);
                refresh();
            });
        });
        root.querySelectorAll('.js-rw-slot-filled').forEach((el) => {
            el.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const index = Number(el.dataset.index);
                if (!Number.isFinite(index) || index < 0)
                    return;
                this.placed.splice(index, 1);
                refresh();
            });
        });
        root.querySelector('.js-rw-roll')?.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            void this.#roll();
        });
        root.querySelector('.js-rw-request')?.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            void this.#sendRequest();
        });
        root.querySelector('.js-rw-withdraw')?.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            void clearRitualRequest(this.actor).then(() => refresh());
        });
        root.querySelector('.js-rw-review')?.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            void reviewRitualRequest(this.actor);
        });
        root.querySelector('.js-rw-goto-request')?.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const id = ev.currentTarget.dataset.id ?? '';
            if (!id)
                return;
            this.select(id);
            refresh(false);
        });
    }
    async #sendRequest() {
        const ritual = this.#selectedRitual();
        if (!ritual)
            return;
        this.#clampRaises();
        const plan = this.#plan();
        if (!plan.ok) {
            ui.notifications?.warn(plan.error ?? 'Invalid Ritual Raises.');
            return;
        }
        if (!String(this.approach).trim()) {
            ui.notifications?.warn('Describe how you perform the Ritual first.');
            return;
        }
        const spec = this.#selectedSpec();
        await submitRitualRequest(this.actor, {
            ritualId: ritual.id,
            approach: String(this.approach).trim(),
            attributeKey: this.attributeKey,
            declaredRaises: this.declaredRaises,
            speed: this.speed,
            sealOpen: this.sealOpen,
            specKey: spec ? this.specKey : '',
            specName: spec?.name ?? '',
            specRank: spec?.rank ?? 0,
            professionWhy: spec ? String(this.professionWhy || '').trim() : '',
            declareTrainingCrit: !!spec && this.declareTrainingCrit,
            selectedMemoryIds: spec ? [...this.selectedMemoryIds] : [],
        });
        ui.notifications?.info('Ritual request sent to the GM.');
        await this.onRefresh();
    }
    async #roll() {
        const ritual = this.#selectedRitual();
        if (!ritual)
            return;
        this.#clampRaises();
        const plan = this.#plan();
        if (!plan.ok) {
            ui.notifications?.warn(plan.error ?? 'Invalid Ritual Raises.');
            return;
        }
        if (!this.#canRoll(plan))
            return;
        const fromRequest = this.#mode() === 'approved';
        const spec = this.#effectiveSpec();
        const why = String(this.professionWhy || '').trim();
        const approachWithWhy = spec && why
            ? `${String(this.approach || '').trim()}${this.approach ? ' ' : ''}(Profession link: ${why})`
            : this.approach;
        const rolled = await performRitualRoll(this.actor, ritual, {
            attributeKey: this.attributeKey,
            taskLevel: this.taskLevel,
            approach: approachWithWhy,
            specialization: spec
                ? { id: spec.id, name: spec.name, field: spec.field, rank: spec.rank }
                : null,
            declaredRaises: this.declaredRaises,
            speed: this.speed,
            sealOpen: this.sealOpen,
            gmMod: this.gmMod,
            placedAttrs: [...this.placed],
            declareTrainingCrit: this.declareTrainingCrit && !!spec,
            selectedMemoryIds: spec ? [...this.selectedMemoryIds] : [],
        });
        if (!rolled)
            return;
        if (fromRequest)
            await clearRitualRequest(this.actor);
        this.placed = [];
        this.selectedMemoryIds = [];
        await this.onRefresh();
    }
}
/** Open the character sheet on the Rituals tab (no floating dialog). */
export async function showRitualWorkshopOnSheet(actor, ritualId) {
    const sheet = actor.sheet;
    if (sheet?.openRitualWorkshop) {
        await sheet.openRitualWorkshop(ritualId);
        return;
    }
    ui.notifications?.warn('Open the character sheet to perform a Ritual.');
}
/** @deprecated Use showRitualWorkshopOnSheet — kept for existing callers. */
export const RitualWorkshopDialog = {
    show: showRitualWorkshopOnSheet,
};
//# sourceMappingURL=ritual-workshop-dialog.js.map