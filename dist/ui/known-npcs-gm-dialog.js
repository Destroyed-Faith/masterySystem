/**
 * GM menu: release / hide important NPCs and player characters on the portrait bar.
 */
import { resolveActorPortraitSrc } from '../epic-roll/epic-mastery-roll-portraits.js';
import { listKnownActorsForGmDialog, moveKnownNpc, readKnownNpcIds, setKnownNpcReleased, } from '../system/known-npcs.js';
import { KnownNpcsBar } from './known-npcs-bar.js';
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const BaseDialog = HandlebarsApplicationMixin(ApplicationV2);
function loc(key, fallback) {
    const raw = globalThis.game?.i18n?.localize?.(key);
    return raw && raw !== key ? raw : fallback;
}
function decorateRows(rows) {
    const kindReleased = rows.filter((r) => r.released).map((r) => r.actorId);
    return rows.map((row, index, all) => {
        const actor = game.actors?.get?.(row.actorId);
        const localIndex = kindReleased.indexOf(row.actorId);
        return {
            ...row,
            img: resolveActorPortraitSrc(actor, row.img),
            canUp: row.released && localIndex > 0,
            canDown: row.released && localIndex >= 0 && localIndex < kindReleased.length - 1,
            firstHidden: !row.released && !!all[index - 1]?.released,
        };
    });
}
export class KnownNpcsGmDialog extends BaseDialog {
    #filter = '';
    static DEFAULT_OPTIONS = {
        id: 'mastery-known-npcs-gm',
        classes: ['mastery-system', 'known-npcs-gm-dialog'],
        position: { width: 560, height: 'auto' },
        window: {
            title: 'Important NPCs',
            icon: 'fa-solid fa-id-badge',
            resizable: true,
        },
        actions: {
            release: function (event) {
                event.preventDefault();
                const id = event.target?.closest?.('[data-actor-id]')
                    ?.dataset.actorId;
                void this.#setReleased(id || '', true);
            },
            hide: function (event) {
                event.preventDefault();
                const id = event.target?.closest?.('[data-actor-id]')
                    ?.dataset.actorId;
                void this.#setReleased(id || '', false);
            },
            up: function (event) {
                event.preventDefault();
                const row = event.target?.closest?.('[data-actor-id]');
                void this.#move(row?.dataset.actorId || '', -1, row?.dataset.kind);
            },
            down: function (event) {
                event.preventDefault();
                const row = event.target?.closest?.('[data-actor-id]');
                void this.#move(row?.dataset.actorId || '', 1, row?.dataset.kind);
            },
            edit: function (event) {
                event.preventDefault();
                const id = event.target?.closest?.('[data-actor-id]')
                    ?.dataset.actorId;
                void this.#openSheet(id || '');
            },
        },
    };
    static PARTS = {
        content: { template: 'systems/mastery-system/templates/ui/known-npcs-gm-dialog.hbs' },
    };
    static async open() {
        if (!game.user?.isGM) {
            ui.notifications?.warn(loc('MASTERY.knownNpcs.gmOnly', 'Only the GM can choose which NPCs players see.'));
            return;
        }
        try {
            const existing = foundry.applications.instances.get('mastery-known-npcs-gm');
            if (existing) {
                if (existing.rendered) {
                    existing.bringToFront();
                    await existing.render({ force: true });
                    return;
                }
                await existing.close();
            }
            await new KnownNpcsGmDialog().render({ force: true });
        }
        catch (err) {
            console.error('Mastery System | Known NPCs GM dialog failed to open', err);
            ui.notifications?.error(loc('MASTERY.knownNpcs.openFailed', 'Important NPCs menu could not be opened.'));
        }
    }
    static refreshIfOpen() {
        const existing = foundry.applications.instances.get('mastery-known-npcs-gm');
        if (existing && existing.rendered) {
            void existing.render({ force: true });
        }
    }
    async _prepareContext(_options) {
        const ids = readKnownNpcIds();
        const actors = game.actors ?? [];
        const characters = decorateRows(listKnownActorsForGmDialog(actors, ids, 'character'));
        const npcs = decorateRows(listKnownActorsForGmDialog(actors, ids, 'npc'));
        return {
            characters,
            npcs,
            hasCharacters: characters.length > 0,
            hasNpcs: npcs.length > 0,
            hasAnyone: characters.length > 0 || npcs.length > 0,
            releasedCount: ids.length,
            filter: this.#filter,
            hint: loc('MASTERY.knownNpcs.gmHint', 'Released NPCs and player characters appear on the player portrait bar with name. Players can click a portrait to enlarge it. Use Edit to open the sheet.'),
            searchLabel: loc('MASTERY.knownNpcs.search', 'Search'),
            empty: loc('MASTERY.knownNpcs.emptyWorld', 'No character or NPC actors in this world.'),
            charactersHeading: loc('MASTERY.knownNpcs.charactersHeading', 'Player Characters'),
            npcsHeading: loc('MASTERY.knownNpcs.npcsHeading', 'Important NPCs'),
            hiddenHeading: loc('MASTERY.knownNpcs.hiddenHeading', 'Not shown to players'),
            releaseLabel: loc('MASTERY.knownNpcs.release', 'Show to players'),
            hideLabel: loc('MASTERY.knownNpcs.hide', 'Hide from players'),
            editLabel: loc('MASTERY.knownNpcs.edit', 'Edit sheet'),
        };
    }
    async _onRender(_context, _options) {
        const root = this.element;
        if (!root)
            return;
        const input = root.querySelector('input[name="known-npc-filter"]');
        if (!input)
            return;
        input.value = this.#filter;
        const apply = () => {
            this.#filter = input.value;
            const q = this.#filter.trim().toLowerCase();
            root.querySelectorAll('.known-npcs-gm-row').forEach((row) => {
                const name = row.querySelector('strong')?.textContent?.toLowerCase() || '';
                const faction = row.querySelector('.known-npcs-gm-copy span')?.textContent?.toLowerCase() || '';
                row.hidden = !!(q && !name.includes(q) && !faction.includes(q));
            });
            root.querySelectorAll('.known-npcs-gm-section').forEach((section) => {
                const visible = Array.from(section.querySelectorAll('.known-npcs-gm-row')).some((row) => !row.hidden);
                section.hidden = !visible;
            });
        };
        input.addEventListener('input', apply);
        apply();
    }
    async #setReleased(actorId, released) {
        if (!game.user?.isGM || !actorId)
            return;
        await setKnownNpcReleased(actorId, released);
        await KnownNpcsBar.refresh();
        await this.render({ force: true });
    }
    async #move(actorId, delta, kind) {
        if (!game.user?.isGM || !actorId)
            return;
        const safeKind = kind === 'character' || kind === 'npc' ? kind : undefined;
        await moveKnownNpc(actorId, delta, safeKind);
        await KnownNpcsBar.refresh();
        await this.render({ force: true });
    }
    async #openSheet(actorId) {
        if (!actorId)
            return;
        const actor = game.actors?.get?.(actorId);
        if (!actor) {
            ui.notifications?.warn(loc('MASTERY.knownNpcs.editMissing', 'Actor not found.'));
            return;
        }
        try {
            await actor.sheet?.render?.(true);
        }
        catch (err) {
            console.warn('Mastery System | Known NPCs open sheet failed', err);
            ui.notifications?.warn(loc('MASTERY.knownNpcs.editFailed', 'Could not open the sheet.'));
        }
    }
}
//# sourceMappingURL=known-npcs-gm-dialog.js.map