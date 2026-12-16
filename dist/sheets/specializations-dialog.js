/**
 * Specializations dialogs for the character sheet (DF Players Guide 2026-10-23).
 * Add / Edit / Delete a free-named Specialization and the pre-roll option picker.
 */
import { PROFESSION_CATALOGUE, PROFESSION_CATALOGUE_CATEGORIES, } from '../rules/profession-catalogue.js';
import { SPECIALIZATION_MAX_RANK, STARTING_SPECIALIZATION_COUNT, STARTING_SPECIALIZATION_RANK, countStartingProfessionSlots, ensureStartingProfessionSlots, findSpecializationById, isCharacterPerceptionSpec, isProfessionRespecEnabled, isRespecableProfession, planProfessionDelete, planProfessionRespec, planProfessionRespecEligibility, professionIdentityKey, readSpecializations, upsertSpecialization, validateSpecializationList, } from '../rules/index.js';
import { masteryLocalize } from '../utils/mastery-localize.js';
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
function rootOf(html) {
    if (!html)
        return null;
    if (html instanceof HTMLElement)
        return html;
    if (html[0] instanceof HTMLElement)
        return html[0];
    return null;
}
function readValue(root, name) {
    const el = root?.querySelector(`[name="${name}"]`);
    return String(el?.value ?? '');
}
/** Add (no `specId`) or edit a Specialization. Resolves true when saved. */
export async function showSpecializationEditDialog(actor, opts = {}) {
    const Dialog = globalThis.Dialog;
    if (!Dialog)
        return false;
    const specs = readSpecializations(actor?.system);
    const existing = opts.specId ? findSpecializationById(specs, opts.specId) : null;
    if (opts.specId && !existing) {
        globalThis.ui?.notifications?.warn?.('Profession not found.');
        return false;
    }
    const betaRespec = !!opts.betaRespec;
    if (betaRespec) {
        const isGM = !!globalThis.game?.user?.isGM;
        const creationComplete = actor?.system?.creation?.complete !== false;
        const eligibility = planProfessionRespecEligibility(specs, existing?.id ?? '', {
            creationComplete,
            isGM,
            playerRespecEnabled: isProfessionRespecEnabled(),
        });
        if (!eligibility.ok || !existing || !isRespecableProfession(specs, existing.id)) {
            globalThis.ui?.notifications?.warn?.(eligibility.error ??
                'Profession respec only replaces an uninvested Rank 2 starting Profession (GM always; players need Allow Profession Respec).');
            return false;
        }
    }
    const fixedStartingRank = !!opts.fixedStartingRank;
    const paidSpecCount = specs.filter((s) => !isCharacterPerceptionSpec(s)).length;
    if (fixedStartingRank && !existing && paidSpecCount >= STARTING_SPECIALIZATION_COUNT) {
        globalThis.ui?.notifications?.warn?.(masteryLocalize('MASTERY.df2026.creation.finalizeNeedSpecs', `Starting characters pick exactly ${STARTING_SPECIALIZATION_COUNT} Rank ${STARTING_SPECIALIZATION_RANK} Professions.`));
        return false;
    }
    const gmGrant = !!opts.gmGrant && !existing && !betaRespec && !!globalThis.game?.user?.isGM;
    const learnWithXp = !!opts.learnWithXp && !existing && !betaRespec && !gmGrant;
    const gmFreeGrant = gmGrant ||
        (!existing &&
            !betaRespec &&
            !fixedStartingRank &&
            !learnWithXp &&
            !!globalThis.game?.user?.isGM);
    const allowRankEdit = !betaRespec &&
        !fixedStartingRank &&
        !learnWithXp &&
        (opts.allowRankEdit !== false || !existing);
    const startRank = betaRespec
        ? (existing?.rank ?? 1)
        : fixedStartingRank
            ? STARTING_SPECIALIZATION_RANK
            : (existing?.rank ?? 1);
    const exampleOptions = PROFESSION_CATALOGUE.map((ex) => `<option value="${escapeHtml(ex.name)}" data-name="${escapeHtml(ex.name)}" data-category="${escapeHtml(ex.category)}" data-scope="${escapeHtml(ex.scope_example)}">${escapeHtml(ex.category)} — ${escapeHtml(ex.name)}</option>`).join('');
    const categoryOptions = PROFESSION_CATALOGUE_CATEGORIES.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('');
    const rankBlock = betaRespec
        ? `<div class="md-group">
        <label class="md-label">${masteryLocalize('MASTERY.df2026.specializations.rank', 'Rank')}</label>
        <p class="md-sublabel">Rank ${existing?.rank ?? startRank} kept — Beta Respec does not change Rank or XP.</p>
        <input type="hidden" name="rank" value="${existing?.rank ?? startRank}" />
      </div>`
        : fixedStartingRank
            ? `<div class="md-group">
        <label class="md-label">${masteryLocalize('MASTERY.df2026.specializations.rank', 'Rank')}</label>
        <p class="md-sublabel">Rank ${STARTING_SPECIALIZATION_RANK} — ${masteryLocalize('MASTERY.df2026.creation.specsHeaderTitle', 'four Rank 2 Professions (Perception is free)')}</p>
        <input type="hidden" name="rank" value="${STARTING_SPECIALIZATION_RANK}" />
      </div>`
            : `<div class="md-group">
        <label class="md-label">Rank <span class="md-sublabel">(1–${SPECIALIZATION_MAX_RANK}${allowRankEdit ? '' : '; raise via Progression for XP per Rank'})</span></label>
        <input type="number" name="rank" class="md-input" min="1" max="${SPECIALIZATION_MAX_RANK}" step="1" value="${startRank}" ${allowRankEdit ? '' : 'disabled'} />
      </div>`;
    const content = `
    <form class="mastery-dialog-form spec-edit-form">
      ${betaRespec
        ? `<p class="md-sublabel">Beta Profession Respec replaces this starting Profession in place. Rank and invested XP stay. Perception is never changed.</p>`
        : gmFreeGrant
            ? `<p class="md-sublabel">GM grant — no XP cost. Set Rank freely for this table grant.</p>`
            : learnWithXp
                ? `<p class="md-sublabel">Learns at Rank 1 for 4 XP.</p>`
                : ''}
      <div class="md-group">
        <label class="md-label">Suggestions <span class="md-sublabel">(${PROFESSION_CATALOGUE.length} examples in ${PROFESSION_CATALOGUE_CATEGORIES.length} categories — optional, not a closed list)</span></label>
        <div class="spec-suggestion-filters">
          <select name="exampleCategory" class="md-select js-spec-example-category">
            <option value="">All categories</option>
            ${categoryOptions}
          </select>
          <input type="search" name="exampleSearch" class="md-input js-spec-example-search" placeholder="Search names and descriptions" />
        </div>
        <select name="example" class="md-select js-spec-example">
          <option value="">— Custom name —</option>
          ${exampleOptions}
        </select>
        <p class="md-sublabel js-spec-example-preview">Pick a suggestion to preview its example scope. Your own scope stays editable.</p>
      </div>
      <div class="md-group">
        <label class="md-label">Name <span class="md-sublabel">(occupation, apprenticeship, or life path)</span></label>
        <input type="text" name="name" class="md-input" value="${escapeHtml(existing?.name ?? '')}" maxlength="60" />
      </div>
      <div class="md-group">
        <label class="md-label">Category <span class="md-sublabel">(optional; filled from a suggestion)</span></label>
        <input type="text" name="category" class="md-input" value="${escapeHtml(existing?.category ?? '')}" maxlength="40" list="ms-profession-categories" />
        <datalist id="ms-profession-categories">${categoryOptions}</datalist>
      </div>
      <div class="md-group">
        <label class="md-label">Scope <span class="md-sublabel">(one sentence, agreed with the GM)</span></label>
        <input type="text" name="scope" class="md-input" value="${escapeHtml(existing?.scope ?? '')}" maxlength="200" />
      </div>
      ${rankBlock}
    </form>`;
    return new Promise((resolve) => {
        let settled = false;
        const done = (v) => {
            if (settled)
                return;
            settled = true;
            resolve(v);
        };
        new Dialog({
            title: betaRespec
                ? `Beta Profession Respec — ${existing?.name ?? ''}`
                : existing
                    ? `${masteryLocalize('MASTERY.df2026.specializations.edit', 'Edit Profession')} — ${existing.name}`
                    : gmFreeGrant
                        ? 'Grant Profession (free)'
                        : learnWithXp
                            ? 'Learn Profession (4 XP)'
                            : masteryLocalize('MASTERY.df2026.specializations.add', 'Add Profession'),
            content,
            buttons: {
                save: {
                    label: betaRespec
                        ? '<i class="fas fa-exchange-alt"></i> Replace'
                        : gmFreeGrant
                            ? '<i class="fas fa-gift"></i> Grant free'
                            : learnWithXp
                                ? '<i class="fas fa-check"></i> Learn (4 XP)'
                                : '<i class="fas fa-check"></i> Save',
                    callback: async (html) => {
                        const root = rootOf(html);
                        const name = readValue(root, 'name').trim();
                        const origin = String(existing?.origin || '').trim();
                        const scope = readValue(root, 'scope').trim();
                        const category = readValue(root, 'category').trim();
                        const rank = betaRespec
                            ? (existing?.rank ?? 1)
                            : fixedStartingRank
                                ? STARTING_SPECIALIZATION_RANK
                                : allowRankEdit
                                    ? Math.floor(Number(readValue(root, 'rank')) || 0)
                                    : (existing?.rank ?? 1);
                        if (!name) {
                            globalThis.ui?.notifications?.warn?.('Name the Profession.');
                            return done(false);
                        }
                        if (!scope) {
                            globalThis.ui?.notifications?.warn?.('Agree a one-sentence scope.');
                            return done(false);
                        }
                        if (isCharacterPerceptionSpec({ name })) {
                            globalThis.ui?.notifications?.warn?.('Perception is free for every character — it is not one of the four Professions.');
                            return done(false);
                        }
                        if (betaRespec && existing) {
                            if (!isProfessionRespecEnabled()) {
                                globalThis.ui?.notifications?.warn?.('Beta Profession Respec is disabled.');
                                return done(false);
                            }
                            const plan = planProfessionRespec(specs, {
                                replaceId: existing.id,
                                name,
                                origin,
                                scope,
                                category,
                            });
                            if (!plan.ok) {
                                globalThis.ui?.notifications?.warn?.(plan.error ?? 'Respec failed.');
                                return done(false);
                            }
                            await actor.update({ 'system.specializations': plan.specializations });
                            globalThis.ui?.notifications?.info?.(`${plan.previousName} Rank ${plan.preservedRank} → ${plan.nextName} Rank ${plan.preservedRank} (Beta Respec).`);
                            return done(true);
                        }
                        const nextId = professionIdentityKey(name);
                        if (existing && !fixedStartingRank && nextId !== existing.id && !betaRespec) {
                            const isGMUser = !!globalThis.game?.user?.isGM;
                            const canIdentitySwap = isRespecableProfession(specs, existing.id) &&
                                (isGMUser || isProfessionRespecEnabled());
                            if (!canIdentitySwap) {
                                globalThis.ui?.notifications?.warn?.('Replacing a Profession identity requires an uninvested Rank 2 starting Profession (GM), or Allow Profession Respec (Beta) for players. Edit scope instead.');
                                return done(false);
                            }
                        }
                        const priorInvested = Math.max(0, Math.floor(Number(existing?.xpInvested) || 0));
                        const stampedForSlots = ensureStartingProfessionSlots(specs);
                        const missingStartingSlot = !existing &&
                            gmFreeGrant &&
                            rank === STARTING_SPECIALIZATION_RANK &&
                            countStartingProfessionSlots(stampedForSlots) < STARTING_SPECIALIZATION_COUNT;
                        const record = {
                            id: existing?.id && existing.id.startsWith('profession:')
                                ? nextId
                                : existing?.id || nextId,
                            name,
                            ...(origin ? { origin } : {}),
                            scope,
                            rank,
                            ...(category ? { category } : {}),
                            ...(existing?.field ? { field: existing.field } : {}),
                            ...(existing?.startingSlot || fixedStartingRank || missingStartingSlot
                                ? { startingSlot: true }
                                : {}),
                            ...(gmFreeGrant && !existing && !missingStartingSlot
                                ? { gmGranted: true, xpInvested: 0 }
                                : {}),
                            ...(missingStartingSlot ? { xpInvested: 0 } : {}),
                            ...(existing?.gmGranted && !gmFreeGrant ? { gmGranted: true } : {}),
                            ...(priorInvested > 0 ? { xpInvested: priorInvested } : {}),
                        };
                        if (!existing)
                            record.id = nextId;
                        if (learnWithXp) {
                            const { applySpecializationLearn } = await import('../progression/progression-hub-actions.js');
                            const res = await applySpecializationLearn(actor, { name, scope, ...(origin ? { origin } : {}) });
                            if (!res.ok) {
                                globalThis.ui?.notifications?.warn?.(res.error ?? 'Could not learn Profession.');
                                return done(false);
                            }
                            return done(true);
                        }
                        const next = upsertSpecialization(specs, record, existing?.id);
                        // Creation allows 1–4 Specs until finalize; full four×R2 is checked on finalize.
                        const check = validateSpecializationList(next);
                        if (!check.ok) {
                            globalThis.ui?.notifications?.warn?.(check.errors.join(' '));
                            return done(false);
                        }
                        await actor.update({ 'system.specializations': next });
                        if (gmFreeGrant) {
                            globalThis.ui?.notifications?.info?.(`Granted ${name} Rank ${rank} (no XP).`);
                        }
                        done(true);
                    },
                },
                cancel: { label: 'Cancel', callback: () => done(false) },
            },
            default: 'save',
            render: (html) => {
                const root = rootOf(html);
                const exampleSelect = root?.querySelector('.js-spec-example');
                const categorySelect = root?.querySelector('.js-spec-example-category');
                const searchInput = root?.querySelector('.js-spec-example-search');
                const preview = root?.querySelector('.js-spec-example-preview');
                const applyFilter = () => {
                    if (!exampleSelect)
                        return;
                    const category = String(categorySelect?.value || '');
                    const query = String(searchInput?.value || '').trim().toLowerCase();
                    for (const opt of Array.from(exampleSelect.options)) {
                        if (!opt.value)
                            continue;
                        const matchesCategory = !category || opt.dataset.category === category;
                        const haystack = `${opt.dataset.name ?? ''} ${opt.dataset.scope ?? ''}`.toLowerCase();
                        const matchesQuery = !query || haystack.includes(query);
                        opt.hidden = !(matchesCategory && matchesQuery);
                    }
                    const selected = exampleSelect.selectedOptions?.[0];
                    if (selected?.hidden)
                        exampleSelect.value = '';
                };
                categorySelect?.addEventListener('change', applyFilter);
                searchInput?.addEventListener('input', applyFilter);
                exampleSelect?.addEventListener('change', () => {
                    const opt = exampleSelect.selectedOptions?.[0];
                    if (!opt?.value) {
                        if (preview)
                            preview.textContent = 'Pick a suggestion to preview its example scope. Your own scope stays editable.';
                        return;
                    }
                    const name = String(opt.dataset.name || '').trim();
                    const scope = String(opt.dataset.scope || '').trim();
                    const category = String(opt.dataset.category || '').trim();
                    if (preview)
                        preview.textContent = scope ? `${name}: ${scope}` : name;
                    const nameEl = root?.querySelector('[name="name"]');
                    const scopeEl = root?.querySelector('[name="scope"]');
                    const categoryEl = root?.querySelector('[name="category"]');
                    if (name && nameEl)
                        nameEl.value = name;
                    if (scope && scopeEl && (!scopeEl.value.trim() || betaRespec))
                        scopeEl.value = scope;
                    if (category && categoryEl)
                        categoryEl.value = category;
                });
            },
            close: () => done(false),
        }, { width: 480 }).render(true);
    });
}
export async function deleteSpecializationWithConfirm(actor, specId) {
    const specs = ensureStartingProfessionSlots(readSpecializations(actor?.system));
    const creationComplete = actor?.system?.creation?.complete !== false;
    const isGM = !!globalThis.game?.user?.isGM;
    const plan = planProfessionDelete(specs, specId, { creationComplete, isGM });
    if (!plan.ok || !plan.spec) {
        globalThis.ui?.notifications?.warn?.(plan.error ?? 'Could not delete Profession.');
        return false;
    }
    const spec = plan.spec;
    const refund = Math.max(0, Math.floor(Number(plan.refund) || 0));
    const Dialog = globalThis.Dialog;
    let confirmed = false;
    if (Dialog?.confirm) {
        let detailLine = '';
        if (plan.mode === 'creation-reselect') {
            detailLine =
                '<p>Clears this pick so you can choose another starting Profession. No XP is refunded.</p>';
        }
        else if (plan.mode === 'gm-rank2-clear') {
            detailLine =
                '<p>GM clear of an uninvested Rank 2 starting Profession. No XP is refunded. Use <strong>Grant Profession</strong> at Rank 2 (or Respec) to restore the free slot.</p>';
        }
        else if (refund > 0) {
            detailLine = `<p>Refunds <strong>${refund} XP</strong> invested in this Profession.</p>`;
        }
        else {
            detailLine = '<p>No invested XP to refund.</p>';
        }
        confirmed = !!(await Dialog.confirm({
            title: masteryLocalize('MASTERY.df2026.specializations.delete', 'Delete Profession'),
            content: `<p>Delete <strong>${escapeHtml(spec.name)}</strong> (Rank ${spec.rank})?</p>${detailLine}`,
        }));
    }
    else {
        confirmed = true;
    }
    if (!confirmed)
        return false;
    const { applySpecializationDeleteWithRefund } = await import('../progression/progression-hub-actions.js');
    const res = await applySpecializationDeleteWithRefund(actor, specId);
    if (!res.ok) {
        globalThis.ui?.notifications?.warn?.(res.error ?? 'Could not delete Profession.');
        return false;
    }
    if ((res.refunded ?? 0) > 0) {
        globalThis.ui?.notifications?.info?.(`Removed ${res.name}; refunded ${res.refunded} XP.`);
    }
    else if (res.mode === 'gm-rank2-clear') {
        globalThis.ui?.notifications?.info?.(`Cleared starting Profession ${res.name}. Grant or Respec a Rank 2 replacement for the free slot.`);
    }
    return true;
}
/**
 * Sheet Skill Check entry — shared dialog; GM-announced context; Paid Raises only.
 */
export async function promptSpecializationRollOptions(actor, spec) {
    const { promptSkillCheckRollDialog } = await import('./skill-check-roll-dialog.js');
    const { taskLevelFromBaseTn } = await import('../rules/index.js');
    const skillRef = spec
        ? { kind: 'specialization', id: spec.id }
        : { kind: 'untrained' };
    const choice = await promptSkillCheckRollDialog({
        actor,
        source: {
            kind: 'sheet-verbal',
            gmVerified: false,
            taskDescription: '',
            attributeKey: '',
            baseTn: Number.NaN,
            skill: skillRef,
        },
        lockGmFields: false,
        title: spec ? `${spec.name} · Profession Check` : 'Untrained · Profession Check',
    });
    if (!choice)
        return null;
    return {
        attributeKey: choice.attributeKey,
        taskLevel: taskLevelFromBaseTn(choice.baseTn),
        paidRaises: choice.paidRaises,
        freeRaises: 0,
    };
}
//# sourceMappingURL=specializations-dialog.js.map