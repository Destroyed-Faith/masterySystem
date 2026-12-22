# Changelog - Mastery System / Destroyed Faith

All notable changes to this project will be documented in this file.

## [Unreleased]

## [0.9.941] - 2026-12-22

### Changed

- **Natural Special Recovery:** at the start of a Turn, after Ticks, the creature spends 2 × MR points on negative Diminishing Specials. Each point removes 1, or 2 Ruin, or 5 Lacerate. Players choose the split. NPCs auto-distribute highest damage threat first, and the plan stays editable. Unused points are lost. Diminishing Decay is removed. Root keeps its own MR reduction.
- **Hex and Sundered:** +1d8 per point on the matching hit. Stored values are halved, rounded up. Power Point cost still uses the old rank. Artifact Weapon Hex and Sundered baselines are 1 / 2 / 2 / 3.
- **Mark:** before a later Damage Roll, the attacker may spend any amount of Mark present before that hit. Each spent point adds +1d8. The old Damage Floor is removed.
- **Restoration Limit:** the character sheet shows a checkbox track of MR × 4 boxes, plus Mending Stones and Mending Reserve. Safe Haven Rest clears it.

### Added

- One-time world migration that halves stored Hex and Sundered values, rounded up.

## [0.9.940] - 2026-12-22

### Changed

- **Heavy Specials:** Ruin and Lacerate store the printed book values (Ruin ×2, Lacerate ×5). They deal that stored value directly. Raises, Special Amplification, Special Boost and Artifact Special Investment add their printed bonus unchanged. Recovery, Cleanse, Special Negation and Vulnerability points remove or add 2 Ruin or 5 Lacerate. Decay removes 2 Ruin or 5 Lacerate. Power Point cost still uses the pre-heavy rank.
- **Damage:** each newly added Ruin point deals 1 damage immediately; each start-of-Turn Tick deals the current Ruin. Both ignore Armor. Each Movement Event deals the current Lacerate once. Slow is unchanged.
- Sheets, chat cards and token tooltips show the stored value and a small Heavy tag on Ruin and Lacerate.

### Added

- One-time world migration that multiplies old stored Ruin and Lacerate values once.

## [0.9.939] - 2026-12-22

### Changed

- **Mastery floor:** Attack, Casting, Profession, Attribute, Ritual, NPC and Summon rolls never drop below min(MR, unmodified Attribute) k the same, and never below 2k2. The floor applies after Fear, Weaken, armor, load and Health Penalties, and raises Keep with the dice. Fear Checks and Disadvantage control rolls keep Resolve k1; their dice still cannot fall under the floor (Resolve 2 still rolls 2k1).
- **Initiative:** Controlled Initiative from MR 3. Initiative Exchange and Initiative Boost only in Round 1; later Rounds reset to the combat maximum. A player may lower Initiative until they spend an Attack Action or Movement. Defer Turn stays removed.
- **Weapon Specials** stay off until one Raise turns them on at printed value + MR. Penetration ignores 3 Armor per point.
- **Profession Checks:** Memory and Architect Free Raises apply only after a successful roll. The sheet hint about this is gone.
- **Maximization** is only the Vitality Stone Ability (Premium 2 / 6 / 12 / 20). Passive and Active Buff Maximization stay removed; owners are warned to pick a replacement.
- **Stone Abilities:** Special Boost +2×MR / +4×MR / +8×MR / +12×MR. Healing 2×MR d8 on 1 / 2 / 4 / 8 creatures. Cleanse(2×MR) on up to 1 / 2 / 4 / 8 creatures; one creature receives double.
- **Converting Stones** replaces permanent Colorless Stones. From MR 3, at a Safe Haven Rest, two Attribute Stones become one Colorless, Recovery or Mending Stone until the next rest. Stone Recovery per Round is MR + Recovery Stones.
- **Restoration** has no per-Power pool. Each use restores the listed Bars and spends the daily Restoration Limit (MR × 4, plus Mending Stones and Passive: Mending Reserve). The limit is shown on the character sheet.
- **Crossbow:** Light and Heavy Crossbow are one Crossbow (4d8, two-handed, Ranged 32 m, Load, Penetration(4), Precision(4)). Heartseeker uses that profile. Load weapons start combat loaded.
- **Bosses:** Special Negation 2 × MR, or a Negation Pool of 8 × MR per Round that the GM spends. Chat notes a fully negated Special.

### Added

- Active Buff: Special Amplification, Passive: Mending Reserve, Active Buff: Mending Surge.
- Safe Haven and sheet conversion for Colorless, Recovery and Mending Stones.
- Actor and item migration for permanent Colorless Stones, Restoration pools and Crossbows.

### Known open point

- **Reaction: Initiative** and the **Falcon Momentum** hat still change Initiative under the old rules. They are unchanged; a rules decision is pending.

## [0.9.938] - 2026-12-21

### Changed

- **AoE shape UI in English:** sheet button "Define AoE (Circle)", "Artifact AoEs" list, the editor (Circle / Line / Block / Ring / Free, Width, Inner distance, Start from Circle, Clear, Hexes x / budget, Zoom, Save, Cancel), placement hints and the "AoE Shapes" client setting.

## [0.9.937] - 2026-12-21

### Changed

- **AoE Shape is set on the character sheet, not at use.** Every Power with a Radius AoE (Powers tab) has an **"AoE: …"** button that opens the shape editor: a hex map of the Power's budget (caster or placed point in the middle, arrow = aim), shape buttons Circle / Line / Block / Ring / Free, width and ring distance, free painting (click / drag), cell counter and the 4 × Radius check. The shape is saved with the Power.
- **At use** the AoE takes exactly that shape: Self/Melee Circles fire at once as before; other Self shapes are aimed with the mouse and confirmed with a click; Ranged shapes are placed on a point in range and point away from the caster. Free patterns turn in 60° steps with the aim. No shape window at use any more.
- **Artifact AoEs** are listed under "Artefakt-AoEs" in the Powers tab; the GM's shape can only be changed by the GM, otherwise the owner may set it.
- A stored shape that no longer fits (e.g. smaller radius) falls back to the Circle with a warning.
- Rulebook AoE Shape text: the shape is recorded with the Power; at use you only place and aim it.

## [0.9.936] - 2026-12-21

### Changed

- **Add Power – Effect filter:** "Control" now also lists every Root Active (Melee/Ranged Single Target and AoE) next to Push / Pull and Mental Control; Root stays under "Special" too. "Cleanse" is merged into one umbrella "Healing & Cleanse" (Restoration, Cleanse, Damage Transfer). UI filter only, no rule change.

## [0.9.935] - 2026-12-21

### Added

- **AoE Shape rule (Regelwerk, Core Terms):** A Radius AoE covers as many Hexes as its printed circle (Radius 3 m = 37, 6 m = 127, 8 m = 217). On each use the cells can be arranged as Circle (default), Line, Block, Ring or a free shape. All cells connected, starting at the caster (Melee/Self) or containing the placed point (Ranged; a Ring is centred on it), no cell farther than 4 × the printed Radius. A creature counts as inside if any occupied Hex is. Cones and Special Auras keep their printed shape. Persistent Zones may be placed in a shape.
- **AoE shape window:** Every Radius AoE (placed Ranged AoE, Melee bursts, Self/Support AoE, Persistent Zones) opens a small window with the shape buttons, width (Line/Block), inner distance (Ring), free painting (left click / drag adds, right click removes), a cell counter, the 4 × Radius limit and the number of affected creatures. Circle still places with one click; Line/Block/Ring are aimed with the mouse. The last shape per power is remembered.
- **Artifact shapes:** For Artifact Powers the GM can fix the shape ("Form für dieses Artefakt festlegen"); players then only aim it. If the GM leaves it open, the owning player may fix it.
- **Client setting "AoE-Formwahl":** Off restores the old behaviour (circle, Melee AoE fires immediately). Gridless scenes always use the old circle.

### Fixed

- Artifact Melee bursts (e.g. Breath Weapon, Rending Spiral, Frostwave) now include the Range & AoE Boost radius when collecting targets.

## [0.9.934] - 2026-12-21

### Changed

- **Weapon Specials reviewed:** Instant Weapon Specials stay as they are (one Raise turns them on at printed rank + MR; Penetration ×3 Armor). Reference prices in the Special list corrected to the Compendium cost models: Penetration 18 PP per point, Push / Pull 15 PP per metre (documentation only).

## [0.9.933] - 2026-12-21

### Changed

- **Penetration(X) ignores 3 Armor per point** (rule change 2026-12-21). A Weapon Special Raise still turns it on at printed rank + MR before it is multiplied: Penetration(4) at MR 2 → Penetration(6) → 18 Armor. Derived from the system's own price list (Passive: Damage +2d8 costs as much as Armor Reduction 5, so 1d8 ≈ 2.5 Armor). Damage card shows "Penetration(6) ignores 18 Armor"; Encounter Forge estimates use the same value. Regelwerk (Special reference, Raises example, Armor step formula, Special table, Glossary, Appendix) updated.

## [0.9.932] - 2026-12-21

### Changed

- **Heartseeker rework (trial):** L1/4/7 **Heartseeker Shot** = Limited Ranged Single Target Attack (PL 4/10/16: printed 7d8 / 17d8 / 27d8, ×4 = 28d8 / 68d8 / 108d8 Power Damage + Weapon Damage; shares the one global Limited use per Safe Haven Rest; needs Heartseeker loaded). L2/5/8 **Maximization Support** (Vitality, Premium; pre-fills Tier 2 / 3 / 4) replaces Killing Focus (Crit). L3/6/9 **Armorbreaker** is now the rulebook's Ranged Single Target Special: Corrode (5 / 8 / 11) instead of a Damage + Penetration Buff. Precision bonus follows the rulebook (+1 / +2 / +3 from L4 / L7 / L10, effective Precision 5 / 6 / 7). Regelwerk (Heartseeker section, Sjossfur Danis) updated.
- **Artifact seed version 64:** the world Artifact library refreshes on load and pushes the new texts and values (Heartseeker and the Compendium v0.9 changes from 0.9.930) to the copies on characters.

## [0.9.931] - 2026-12-21

### Changed

- **Month length in Powers:** Mind Probe (PL 9: memories from the last 32 Tyhran Days) and Mental Control (PL 16: 32 Tyhran Days) use the 32-day month instead of 44 days, in the Power Compendium and the runtime catalogue.

## [0.9.930] - 2026-12-21

### Changed

- **Rulebook and Power Compendium:** the new Regelwerk (Part I "Start Here", reorganised chapters) and Power Compendium edition v0.9 are the repository sources. Rules journals regenerated; new "Start Here" journal, separate Glossary and Special Descriptions pages, and a GM-only "Running Enemies (GM)" journal with the Red Priest bestiary.
- **Power catalogue synced with the Compendium:** the Canonical Actives copy is rebuilt from the Compendium's tables, so the runtime catalogue follows it. Changed values include Ranged Single Target Attack (4d8 at PL 2 and matching steps; Limited Ranged = 4 ×), Melee Damage Transfer (5 / 11 / 17 at PL 4 / 9 / 14), Ranged Push / Pull (5 PP tolerance, e.g. 4 m at PL 2), Ranged Cleanse and many Special Actives (ranks and AoE radii of the grouped Special tables). Echo Artifact texts and pack updated to the new values (Rending Spiral 5 / 7 / 9, Ruin Breath 5 / 7 / 9 with one radius 3 / 6 / 8 m, Binding Circle and Crystalized Root 3 / 4 / 6, Blight Staff Main Spell 8 / 12 / 16, Frostwave PL 4 / 10 / 16 = Slow 5 / 7 / 9).
- **Initiative:** Initiative Boost and Initiative Exchange happen only in the first Round. The score left after that exchange is the combat maximum; every later Round returns to it and goes straight to Stone assignment.
- **Permanent Colorless Stones** can be created from Mastery Rank 3 (existing ones are kept).
- **Time and calendar:** Tyhran day = 4 Watches = 32 Forearms (hours) of 64 Thumbs; a month is 32 days (four Tides of 8, the 32nd day is its Veil Day); the year has 256 days and four 64-day Seasons. Scene lighting follows the 8-hour Watches. A Ritual's Speed Raise halves the time to 4 Fists.
- **Fear** reduces pools like any other flat reduction; only the Mastery floor protects the roll.

### Fixed (Regelwerk)

- Damage Roll paragraph no longer names Passive: Maximization; the second Premium list now includes Power Weaving and Maximization; Addiction table uses the 32-day month.
- Weapon Specials: the rule "off until one Raise turns it on at printed rank + MR" is back in the Raise section, and the First Fight follows it. Armor includes Mastery Rank in Part I and the First Fight (Mara 19, Ilen 6).

## [0.9.929] - 2026-12-21

### Changed

- **Maximization — rule change:** Passive: Maximization and Active Buff: Maximization are removed. Maximization is now only the **Vitality Stone Ability**, a **Premium Stone Ability** (2 / 6 / 12 / 20 Stones), still activated once per combat in any Preparation Phase; its 1 / 2 / 3 / 4 uses last for the whole combat. Hunter's Scourge Maximization Support pays the Premium lower Tiers (2 / 6 / 12 Stones). The damage and healing cards only offer the Vitality pool.
- **Rulebook / Compendium:** Regelwerk (Premium lists, Vitality table text, Damage Roll, Stone Power Support, Hunter's Scourge, 27-Passive catalogue) and Power Compendium (both entries and their index rows removed) updated; Canonical copies and rules journals regenerated.
- **Existing characters:** owned Powers of the removed templates are not changed or deleted. They grant nothing, an old Maximization Buff can no longer be activated (radial and Preparation hide it), and the GM gets one whispered list of who still owns them. Deleting them on the sheet refunds the XP as usual.

## [0.9.928] - 2026-12-21

### Changed

- **Character sheet — render parts:** The sheet template is split into a frame part (header, tab navigation, scroll body) and one part per tab (`templates/actor/character-sheet/`). Each tab part is moved into its slot, so the DOM and all CSS selectors stay as before. A document update now redraws the frame and the visible tab only; other tabs are redrawn when opened. Element listeners are bound only in freshly rendered DOM (no doubles on kept tabs); form submits leave out fields of tabs that were not redrawn, so their older values cannot overwrite newer data. NPC and Summon sheets keep their single template.

### Fixed

- **Inventory right-click menu stacked up:** The equipment context menu was created again on every sheet render; it is now created once per sheet window.

## [0.9.927] - 2026-12-21

### Fixed

- **Character sheet — updates were dropped while it rendered:** An update or render request that arrived during a render was ignored, so the sheet could show stale data; the next form submit then sent those stale values back and undid fresh changes (inputs "not sticking", needing a second click). Requests are now queued and the sheet renders once more with current data (chain capped at 3).
- **Character sheet — jump to the top on every render:** Scroll offsets were restored a frame after the new HTML was shown. They are now restored in the same synchronous step as the HTML swap, before the browser paints.
- **Character sheet — focus and typing lost:** The focused field is focused again after a render, with the caret; text the user typed but has not submitted yet is kept, while a submitted value comes back from the document (so corrections such as clamping still show).
- **Character sheet — double renders:** 15 explicit `render()` calls right after an update of the actor or its items were removed (Foundry already re-renders; with the queue they would have run twice).

## [0.9.926] - 2026-12-21

### Changed

- **Rule — Mastery Rank pool floor:** No Attack, Skill, Attribute or Contest roll goes below **min(max(Mastery Rank, 2), unmodified Attribute)** dice, whatever reduces it (Specials, Fear, Health, Encumbrance, equipment, range, skill rules). Might 8 at MR 3 reduced to 1 die still rolls 3k3; an unraised Attribute 2 stays 2k2. Dice removed by Parry or a voluntary split stay removed; Damage Pools have no floor. Rulebook "Pool and Keep" and rules journals updated (replaces the old two-dice floor).
- **Skill roll preview:** The Profession Check card, its Roll dialog and the sheet Skill Check dialog show the pool that will actually be rolled (armor / shield penalty, Weaken, Fear, Health, pool floor) plus the reason when it differs from the Attribute.
- **Removed** the "Free Raises (Memories / GM) after a successful roll" hint from those three places.

## [0.9.925] - 2026-12-21

### Changed

- **Rule — Load weapons start every combat loaded:** At encounter preparation (and, as a safety net, at combat start) every Load weapon of every combatant is set to Loaded, whatever its state before. Nobody has to reload in Round 1. Rulebook Load property and rules journal updated.

## [0.9.924] - 2026-12-21

### Changed

- **Performance — encounter preparation:** The combat carousel opens right away; the stale-state cleanup runs afterwards and in parallel per actor. `unsetFlag` on an actor flag that is not set no longer sends an update (preparation used to wait on dozens of such no-op server round trips before anything appeared).
- **GM relay without a GM:** A player request that needs the GM (e.g. lowering Initiative) now reports "Kein GM verbunden" immediately instead of after an 8-second wait.

### Fixed

- **Broken characters in chat cards / toasts:** 34 lines in the token action code were double-encoded ("â€”" instead of "—", "Ã¤" instead of "ä"), e.g. the Quick Load card. A new test guards `src`, `templates`, `lang` and `styles` against this.

## [0.9.923] - 2026-12-21

### Changed

- **Rule change — Vitality Maximization:** Activate **once per combat in any Preparation Phase** (was: first Preparation Phase only). The uses last for the rest of that combat; a second activation in the same combat is still refused. Rulebook (Stones chapter, Maximization Support, Damage step) and rules journals updated; the journal rebuild also picks up earlier rulebook edits that were not in the journals yet.

### Fixed

- **Temp HP stayed after being spent:** A hit that emptied a Temp HP pool (e.g. Stone: Temporary HP 40) could leave the pool in place when the damage was applied from a player's client. Foundry 14 update operators (`ForcedDeletion`) arrived on the GM as `{}` and merged as a no-op. Relayed updates now carry the operator correctly, and spent pools are zeroed instead of deleted, so the portrait, carousel and status panel drop to 0.
- **Temp HP ± in the sheet status panel:** The Temp HP row now has working − / + buttons (a raise goes to the manual pool, a reduction drains pools in damage order).

## [0.9.922] - 2026-12-21

### Fixed

- **Profession Check GM Modify:** Approving with a different Profession/TN is no longer overwritten by the player’s original propose (including a later re-propose); rolls re-read the live card so a late Modify is used.
- **Profession Check Raise panel:** Skill-check results no longer show a misleading “Raises available” line. After a trained success the effects table (Scope / Speed / Quality / …) plus GM Free Raises show for GM and owner; Untrained successes say so instead of an empty “Raises assigned” block.

### Changed

- **Profession Check Physical attempt:** Set once on the Rolls request (whole check), not per player on the roll panel.
- **Initiative lower preview:** Lists every combatant (enemies included). Minus moves your green row through the live order; the old “after X / before Y” line is gone.

## [0.9.921] - 2026-12-21

### Fixed

- **Token Radial standard maneuvers could not be shown again:** Un-hiding a maneuver (Move, Dash, Quick Load, …) in the sheet's Token Radial panel wrote a `-=id` deletion. Foundry 14 deprecates that syntax, and a deletion only drops the document's own value, so a hidden maneuver could stay hidden. The panel now writes explicit `true` / `false` values (no more deprecation warnings for these toggles).

## [0.9.920] - 2026-12-21

### Added

- **Mid-round Initiative fine-tune:** Players can lower their own Initiative on the combat carousel (minus only, no Stones) while they have not spent Attack or Movement this Round. The order rebuilds for unfinished Turns and the spotlight moves if someone else should act. Each new Round restores combat-max Initiative before Exchange.

### Changed

- **Initiative Order (rules):** Mid-round lowering and per-Round restore to combat-max are written into the Regelwerk; Exchange each Round starts from that max again.

## [0.9.919] - 2026-12-21

### Fixed

- **Character sheet click handlers piled up:** Eight delegated click handlers (switch / add Weapon Set, Load badge, Artifact activate / upgrade, Progression Artifacts badge, creation-tour tabs) were added again on every sheet render, so one click ran them once per render so far (the Load badge could toggle back, Artifact upgrades were requested several times). They are now namespaced and cleared before binding; `tests/sheet-listener-idempotency.test.ts` guards all sheets against new ones.

### Changed

- **Performance – turn change:** Turn start state (action counters, slip / safe movement flags, turn stone usage) is saved in one write instead of up to five. Only one client writes it: the active GM, or without a GM the first connected owner (GM and owner no longer write the same flags at the same time).
- **Performance – round start:** Players no longer repeat the Round reset that the active GM's pipeline already ran.
- **Performance – Stone Powers:** Opening or clicking in the dialog no longer rewrites the Colorless Stone ledger or the Round-1 passive lock when nothing changed.
- **Performance – load:** World migrations and the ready-time consumable / weapon-set sync run only on the active GM, not on every player client.
- **Fonts:** Cinzel Decorative, Cormorant Garamond and MedievalSharp are self-hosted (`styles/fonts.css`, SIL OFL) instead of a Google Fonts `@import`.
- **Performance – loading:** `dist/` is now an esbuild bundle (`dist/module.js` plus lazy chunks in `dist/chunks/`). Startup loads 68 files (≈1.7 MB) in parallel instead of ≈470 files (≈6.8 MB) along import chains up to 34 levels deep. `npm run build` type-checks with `tsc --noEmit`; `npm run build:unbundled` restores the old per-file output if needed. Node tooling (catalog audit, Echo pack build, homepage export) reads per-file modules from `.tsc-out/` (`npm run build:modules`).
- **Performance – Profession Checks:** A player's answer no longer redraws open character sheets on every client (the card still updates). The always-on `[profession-check]` console trace is off by default (`CONFIG.debug.masteryProfessionCheck = true` turns it on).
- **Performance – Important NPCs bar:** Redraws only when an actor shown in the bar changes, not on every actor update.
- **Item icons:** 21 oversized item icons were scaled to at most 512 px (same file names; about 15 MB → 4 MB).

## [0.9.918] - 2026-12-20

### Fixed

- **Profession Check proposals:** Untrained is accepted again when joining/participating; the bogus “Choose one of your Specializations” block is removed.

### Changed

- **Profession Check Free Raises:** Memories and optional GM Free Raises are chosen only after a successful roll on the result card (never before). Failed checks gain none. Combat Memory Free Raises still commit before the Attack / Casting Roll.
- **Profession Check Physical attempt:** Armor/shield pool penalty checkbox lives on the chat roll panel (not the sheet).
- **Weapon Special Raises:** Precision, Penetration and other printed Weapon Specials are once-only Raise options (activate at printed rank + MR). They can no longer be stacked with further Raises on the same attack; Power-printed Specials still accept multiple +MR Raises.
- **Token radial menu:** Scales with canvas zoom so the menu stays readable when zoomed in or out.

### Removed

- **Sheet Profession Check rolls:** Dice buttons and the sheet Skill Check self-roll path are gone; GM chat Profession Check requests set TN and invite the roll.

## [0.9.917] - 2026-12-20

### Added

- **Important NPCs:** Player characters can appear in the Important NPCs bar; the GM dialog supports editing that section.
- **Player initiative delay:** Before their Turn, players can click their carousel INI badge and push their initiative later among PCs (Reactions do not block this; Attack or Movement spends do).
- **Combat strip breakdown tooltips:** Hovering Armor / Evade / DR / Phasing under portraits shows how the value is composed.

### Changed

- **Controlled Initiative:** Available only from Mastery Rank 3 (code + rulebook).
- **Standard Attack:** Opt-in under Token-Radial → Standard-Manöver; when enabled it appears in the radial and combat carousel (martial, and spell focus when equipped).

### Removed

- **Power Favorites:** Sheet stars and carousel favorites strip are gone.
- **Defer Turn:** Carousel defer button, tracker delay-hourglass, and defer-order combat logic are removed in favor of initiative delay.

## [0.9.916] - 2026-12-20

### Fixed

- **Temp HP:** Passive, Active Buff, Stone and Reaction pools stay separate; they no longer stack every Round or vanish incorrectly, and damage drains each source on its own.
- **Crossbow Load:** Unloaded state is tracked for equipped Load weapons (including artifacts and hand slots), shown on the sheet and combat carousel, and restored by combat undo.
- **Precision in the damage Raise menu:** Combined weapon Special strings such as `Penetration(4), Precision(2)` split correctly, so Precision (and other printed weapon Specials) appear as Raise options. Raising turns the printed Special on at printed rank + MR.
- **Multiple nearby Reactions:** Several allies can react on the same event; player writes go through the GM relay and concurrent spends merge instead of overwriting each other.
- **Defensive Stones (Ward / Special Negation, Armor, Evade, Parry, DR, Spell Resistance):** Expire at Round End per the rulebook, not at the start of the owner's next Turn.
- **Profession Check popups:** Invited characters again get an automatic proposal popup for their players, and an automatic roll popup after GM approval.

### Changed

- **Weapon Specials (rulebook):** A printed Weapon Special is a Raise option, not an automatic hit effect. The first Special Raise turns it on at printed rank + MR; further Raises add +MR. Power-printed Specials still apply on every successful hit.

## [0.9.915] - 2026-12-18

### Changed

- **Remove Scar (Vitality):** Red "Once a Day" banner on the Stone Powers card (instead of reading like a per-combat power), with a tooltip explaining the rule: each Tier resolves only once per Safe Haven Rest, later activations use only unused Tiers, and the Sealed Stones return after a Safe Haven Rest. Shows Tiers used (e.g. 2/4). The character print gets a matching "Once a Day" chip with four Tier boxes.

## [0.9.914] - 2026-12-18

### Added

- **Power Delivery (Martial / Spell / Trap):** Every Active stores its Delivery, fixed when learned (GM may override via the sheet badge). Spell only for Ranged, Trap only for Melee, Martial for all; the same Power with another Delivery is a separate purchase. Learned Melee Actives without a Delivery show "Delivery wählen" on the sheet and cannot be used until chosen; unambiguous legacy powers are adopted automatically.
- **Traps:** Trap-delivery Actives are thrown onto an empty hex within MR m (Attack Action in combat; hidden preparation outside combat, visible only to GM and owner). At most MR Traps per owner, one per hex. Any creature entering the hex — own or forced movement, in path order — triggers an automatic hit without Raises (normal defenses apply; AoE Traps hit their area). All Traps vanish at combat end. New "Traps" scene control to reveal (Detection Check) or remove.

### Changed

- **Casting Attributes:** Intellect, Resolve, Influence or Wits (Vitality is never an attack Attribute) — rulebook, sheets, wizard and Artifact editor.
- **Minor Magic Items:** Store only the raw Power. The user rolls their own pool and Keep with their own Attack Action; Martial adds the user's weapon. Items can no longer be prepared as Traps. Fixed a duplicate roll card when used in combat.

## [0.9.913] - 2026-12-18

### Added

- **Rituals:** Player → GM request flow. Players declare only their side (method, Attribute, Raise count, Speed / Seal mode, optional Profession, Memories) and click "Ask the GM"; the GM gets a pop-up to set Task Level / situational TN, judge the Profession and approve or decline. After approval the player places the Stones and rolls with exactly those values. Pending requests pop up when a GM logs in; GMs still roll directly.

### Changed

- **Ritual Workshop layout:** Controls grouped into "Your Ritual", "Profession (optional)" and "GM" sections; fields appear only when relevant, proper checkboxes and hints; perform area no longer sticky over the Raise table. Example approaches become short Profession chips (click fills the sentence).
- **Dice icons:** All roll buttons use the d8 icon instead of d20.

## [0.9.912] - 2026-12-18

### Changed

- **Stones:** Burned is no longer a Stone state. Pool math, Stone Audit (column removed), Safe Haven Rest, respec, unblock and Remove Scar use only Sealed; blocked-pool hint reads "sealed — Safe Haven Rest".
- **Rulebook:** Maximization may be spent on a successful Special-only Attack to double its numeric Specials (e.g. Expose(5) → Expose(10)). Rules journals rebuilt.

### Migration

- On GM load, leftover Burned stones (world actors and unlinked tokens) become Sealed and the `burned` field is removed.

## [0.9.911] - 2026-12-18

### Changed

- **Rituals (Regelwerk 7):** Declare only the number of Raises (max 8, +4 TN each); on success they are spent on the Ritual's Raise table (0–4), one step per Raise, the rest on normal Raise effects. Workshop shows a Raise-count picker, a Speed checkbox (chosen before the Ritual, 1 Forearm) and a Seal Passage seal / open mode; table and chat card use "Raise 0–4" instead of tiers. Memory Free Raises also count toward the table.
- **Rituals:** Ritual texts (approaches, limits, Raise tables) are extracted from the Homebrewery rulebook; rule tips updated (TN at least 12, set by the GM). Rules journals rebuilt.
- **Stones:** Only Ready, Exhausted and Sealed are pool states. Bound stones stay with the Artifact / Summon and no longer appear in the Colorless ledger or the Stone Powers slots.

## [0.9.910] - 2026-12-18

### Added

- **Professions:** +/− Rank stepper with pending changes, XP cost / refund tooltips and the shared sticky Confirm / Cancel bar (GM: Confirm without paying XP), same as Attributes and Powers. Players refund only XP-paid Ranks; GM may lower to Rank 1.
- **Memories:** Free Raise counter (available / active, used since the last Safe Haven Rest).

### Changed

- **Memories tab:** One full-width text field per Memory (Background Story is the first entry); no title field, state badge or manual Used checkbox. Use is marked automatically by the roll dialogs; the first line names the Memory in dialogs and chat. Hint now covers combat Attack / Casting Rolls.
- **Maximization:** Stone tier texts and Active Buff texts state that the same use doubles the attack's numeric Specials; duplicate German sentence removed from Passive: Maximization.

## [0.9.909] - 2026-12-18

### Added

- **Powers:** Level badge tooltip shows the current table row (type, range, AoE, duration, effect incl. damage, specials, trigger); previews pending levels.

### Fixed

- **Powers:** Favorite star is now the toggle itself (gold = carousel favorite), aligned with the radial-menu checkbox; no more sheet flicker on click.
- **Powers:** Icons in the compact info chips (bolt, crosshairs, etc.) aligned on the text line.

## [0.9.908] - 2026-12-18

### Changed

- **Echo Imprints:** Sheet buttons show only the chosen count, e.g. "Echo Imprints (2)"; hover tooltip lists each chosen imprint with name and short description.

## [0.9.907] - 2026-12-18

### Added

- **Character sheet:** Sticky pending-changes bar (Confirm / Cancel) that appears on attribute or power level changes and follows scrolling. GM gets an extra "Confirm without paying XP".
- **GM:** Can always raise and lower Attributes and Power levels; XP costs and refunds adjust accordingly.
- **Tooltips:** XP cost / refund on attribute values, power level badges and +/− buttons.
- **Echo Imprints:** Dialog opens focused on the clicked attribute (with "Show all"); sheet buttons show count and names of chosen imprints, e.g. "Echo Imprints (2): …".

### Changed

- **Rules:** Regelwerk synced to v0.9.9.9 (2026-12-13); rules journals rebuilt.
- **Stone Powers:** Tooltips updated to the current rulebook (Round End durations, Crit, Not a Target, Healing, Remove Scar, Active Buff Empowerment, cost display "R1 (+1, total 1)").
- **Character name:** Header name field grows with the sheet and shrinks its font live (24 → 12 px) so long names stay readable.
- **Powers:** Technical description behind the power display name removed.
- **Confirm buttons:** Only highlighted green when a change is actually possible.

### Fixed

- **Tokens:** No longer rotate toward the drag / movement direction.

## [0.9.906] - 2026-12-16

### Fixed

- **Profession Checks:** Removed the special Detection Check chat mode (auto-approve + dropped Profession → always Untrained). Noticing is a normal Profession Check again: propose → GM approve/Modify TN → roll. Rolls dialog no longer has a Detection checkbox; sheet Detection button removed.

## [0.9.905] - 2026-12-16

### Fixed

- **Critical:** Rebuild `dist/` with `.js` ES module import suffixes (`fix-imports`). Broken extensionless imports caused mass 404s on Forge (sheets, radial, targeting, action economy) and disabled rolls / radial.

## [0.9.904] - 2026-12-12

### Changed

- **Power Weaving (E1):** **Premium** costs **2 / 6 / 12 / 20**. Per Tier choose one option (attacks × Powers): 1×2; 1×3|2×2; 1×4|2×3|3×2; 2×4|3×3|4×2. Prep option picker; round charge counter; oversize presets greyed out. No “every attack this Round”.
- **Foundry Gesamtaudit Umsetzung:** Standard Attack radial; Summon band caps + Shared Defense; Whip 2d8; Two-Weapon Fighting; vehicle Speed ceil; languages/Lyrian; no Summon catalogue Powers; Crit on Safe Haven; Absorption Scar-only; five Health Bars; Memories faded; PC MR≥2; Reckless removed; Divinity via `rank`; Power Compendium authority in `AGENTS.md`.

### Docs

- `Foundry-Gesamtaudit.md` / `Foundry-Gesamtaudit_2.md` control audit; SoT Homebrewery + Power Compendium synced (12.12 evening).

## [0.9.903] - 2026-12-12

### Changed

- **Power Weaving (E1):** Now a **General Stone Ability** replacing **Movement Enhancement** (costs 1 / 3 / 7 / 15). Tiers: 1 attack × 2/3/4 Powers, or every attack × up to 4 (Tier 4). Paid in Preparation; no MR cap and no per-extra-Power stone surcharge. Homebrewery SoT synced from (5).

## [0.9.902] - 2026-12-12

### Added

- **Power Weaving (E1):** First Foundry cut with sheet presets, radial launch, and Specials-before-Damage. Superseded in 0.9.903 by the Stone-Ability redesign (replaces Movement Enhancement).

## [0.9.901] - 2026-12-11

### Changed

- **Core SoT:** Homebrewery `Destroyed_Faith_Regelwerk_Homebrewery.txt` is the sole Core / Players Handbook authority; Canonical PH is a pointer only.
- **Permanent Colorless Stones:** conversion restored to **2:1** (`cap = floor((total − 2) / 2)`).
- **Stone Recovery:** Round-End points = Mastery Rank; Attribute Exhausted→Ready costs **1**, Colorless costs **2** (no Colorless Recovery designation).
- **Influence Inspire:** replaces Colorless Recovery. Grants Ready Inspired Colorless Stones to allies in Preparation (after Absorption, before Confirm); Inspired Stones cannot recover and expire at combat end.
- **Brutal Impact → Penetration / Precision:** weapons and Dragon Claws base values aligned with Homebrewery (seed 61+).
- **Summon Bond Specials:** 7-special whitelist, cost **4×X**, MR caps **4 / 8 / 8**; Push/Pull direction chosen at Bond time; Token Generator removed.
- **Artifacts:** Thrown is a weapon property (4–24 m) with auto Returning; Body Base Value is Armor **or** Evade (+ Veil); Base Value B/C table shift; ranks Artifact / Relic / Divinity with function budgets; slot power matrix removed; matching Weapon Specials stack; halved movement uses ceil.
- **Attack Reflection:** uses per combat from Mastery Rank (`floor(MR / 2)`, min 1); redirects the original payload.

### Docs

- Canonical catalogues, agent notes, rules journals, and Foundry-Analyse status synced to Steps 1–12.

## [0.9.900] - 2026-12-07

### Changed

- **Last Flare:** Architect-approved last action — Attack, Special, another Power, or heroic deed. Succeeds automatically and is maximized (damage dice as 8; numeric Specials doubled); then death. PH / agent.md / Death Move dialog updated.

## [0.9.899] - 2026-12-06

### Added

- **Optional module (world setting, default on):** Memories and Death Moves. When off: no Memory Free Raises; Broken-Scarred PCs Incapacitate like NPCs (no Death Moves dialog); Spark / Flashback / recovery / Funke-kehrt-zurück controls hidden. Stored Memory `state` and `formerEchoes` are kept.

## [0.9.898] - 2026-12-06

### Added

- **Memories (Core v0.9.9.8):** PC Memories tab with fixed Background Story plus Adventure Memories. Trained Profession Checks outside combat can spend unused Memories for Free Raises (no TN bump; marked USED on the roll). Safe Haven Rest clears USED. GM Adventure Complete grants one pending Adventure Memory slot per PC (`game.masterySystem.adventureCompleteGrantMemory`). Memory `state` (`active` / `faded` / `lost`).
- **Death Moves (PCs):** when Broken becomes Scarred — Last Flare / Hold Fast / All In. Spark Roll = MR d8 (4/8 success, no explode/reroll). Death Spark keeps Memories; Funke kehrt zurück rebuilds with Lifetime XP banked and `formerEchoes`. Memory recovery once per Safe Haven Rest.
- **Fractured Self:** Flashback (GM) Resolve k1 vs TN 8; budget `min(missing Memories, MR)` per Safe Haven period.
- **Memories + Perception XP migration:** dry-run → confirm macro seeds Background Story and refunds Perception Banked XP without double-crediting Prompt 1 (`memoriesV0998Migrated`).
- **Crit 4/8, Detection, NPC special traits** from Prompt 1 (Core display **v0.9.9.8**).

### Changed

- **Profession terminology:** UI / lang / pack copy uses Profession Check / Rank / Advantage / Crit (internal Training ids unchanged).
- **Untrained Profession Checks:** no longer force Disadvantage (still no Advantage / Crit / Raises; 8s explode).
- **Homeland:** Eloria → **Lyria** in Echo / language / pack lore (stable `elorians` ids kept).
- **Maximization:** one use also doubles the attack's numeric Specials (before Vulnerability / Negation); Special-only attacks may spend for Specials. PP/charges unchanged.
- **Echo Artifacts:** optional for every Echo (Suggested, not Required); Capacity stays 4 without picks.

## [0.9.890] - 2026-12-05

### Added

- **Perception Check:** new "Perception Check" checkbox in the Rolls dialog's Profession Check panel. Players join with a Perception Focus Attribute (Wits, Intellect or Resolve) and roll Perception straight from the card, with no proposal or GM approval. Standard (TN, Paid Raises) and Comparative work as before, and it also works while no GM is connected.

## [0.9.889] - 2026-12-05

### Fixed

- **Actives v0.9.9.6 migration:** legacy Damage + Special powers filed under the wrong tier (for example Hex or Corrode on Tier 6) now map to the Single Target Special of the Special's own tier instead of being left as unmappable. Artifact picks use the same rule. After the migration was applied, the GM review reopens when such legacy powers still exist, so they no longer log "Unknown or unranked templateId" on every load.

## [0.9.888] - 2026-12-05

### Fixed

- **Summon Skill Dice refund migration:** no longer writes every character on every load. It now updates only characters that still hold old Skill Dice purchases, and only if the current user may edit them. Players no longer get "lacks permission to update Actor" for characters they do not own.

## [0.9.887] - 2026-12-05

### Fixed

- **Echo Artifacts compendium:** the pack's LevelDB manifest was missing from the repository, so the pack could not be opened.

### Changed

- Audit reports, architecture diagrams and helper scripts committed.

## [0.9.886] - 2026-12-05

### Fixed

- **Profession Check:** players can propose an approach, decline and roll without a GM online. The answer is stored on the player's own character, and every client shows it on the existing card at once. The GM client writes the answers into the card when the GM is connected. Approving or rejecting still needs the GM.

## [0.9.885] - 2026-12-05

### Added

- **Character print:** blank fillable sheet (white) from the sheet menu; five Health Bars (Incapacitated is a status, not a bar); battle page lists Dive for Cover as the only Basic Reaction; Premium Stone Powers print T4; equipment page shows the load zone and Movement penalty; languages and Schticks print.

### Changed

- **Disadvantages (PH v0.9.9.6):** Addiction control checks use TN 8 ordinary / TN 16 acute; Berserker's Curse and Primal Rage trigger from the second Scarred Health Bar (Resolve k1 TN 6; Berserk +1d8 damage per MR).
- **Profession Check:** a player action also finds a logged-in GM when Foundry reports no active GM, and the debug trace lists connected users.

## [0.9.884] - 2026-12-05

### Fixed

- **Profession Check:** player Participate / Not Participating / roll results reach the GM through Foundry's GM query (system socket as fallback) and update the same chat card. The GM listener registers before the world migrations, and the player gets a clear warning when the GM does not answer.

### Added

- **Profession Check debug trace:** every step (click, send, GM receive, card write, card render) logs to the browser console with the prefix `[mastery-system][profession-check]`.

## [0.9.883] - 2026-12-05

### Fixed

- **Profession Check:** updating the chat card (Participate, approve, roll) keeps it at the bottom of the log for the GM and the players, and each viewer sees only their own controls.

### Changed

- The Rolls overview and the published chat card say **Profession Check** instead of Skill Roll or Skill Check.

## [0.9.882] - 2026-11-30

### Fixed

- **DF Particle Effects 1.1.14:** Create Region Behavior dropdown shows **Destroyed Faith: Particle Effects** again instead of the raw type id `particleEffects` (typeLabels stay as i18n keys, same pattern as Apply Specials).

## [0.9.881] - 2026-11-30

### Added

- **DF Particle Effects 1.1.13:** new effect type **Rain / Precipitation** with styles Drizzle, Rain, Downpour, Hail and Snow. Region-masked shader with density, fall speed, wind angle/strength and optional custom color. Visual only; no sound or lighting.

## [0.9.880] - 2026-11-24

Rules sync delta from Destroyed Faith v0.9.9.6 ZIP (3).

### Changed

- **Basic Reaction Guard removed.** The only Basic Reaction is Dive for Cover; Armor requires `Reaction: Armor`. NPC Basic Guard rows are stripped on load.
- **Players Handbook / agent.md** match ZIP (3) (Basic Reactions list Dive for Cover only).
- **Last Breath migration:** when Last Breath was used under the old burn rule, convert 1 Burned Attribute Stone → Sealed (temporary Colorless burns are not restored).
- **Unprinted Powers (C2):** owned Reactions / Active Buffs / Passives not in the printed catalogues are marked Retired (v0.9.9.6), cannot be used, and are listed for a free same-type same-PL swap after GM review. Worlds that already applied 0.9.879 get this via Delta B on the next GM load.

## [0.9.879] - 2026-11-23

Rules sync to Destroyed Faith v0.9.9.6 (2026-11-23).

### Changed

- **Rulebooks:** the seven Canonical rulebooks and `agent.md` replaced with v0.9.9.6; lowercase duplicates in `docs/Rules/` removed; rules journals rebuilt (page "Tactical Choices" without the Playtest label).
- **Basic Reaction Evade removed** for characters and NPCs; Reaction: Evade is a purchased Reaction only.
- **Damage:** the natural-8 minimum damage is gone; Large Damage Pools added.
- **Active Buffs:** each Active Buff can be activated once per Combat; used Buffs are shown disabled in Preparation.
- **Protective Auras:** Armor Aura (v0.9.9.6), Evade Aura and Spell Resistance Aura; only the highest Active Buff or Aura bonus applies.
- **Last Breath** seals instead of burning; the 1 HP goes into the Broken Health Bar.
- **Split Attack** hits up to 2 / 3 / 4 different targets by Power Level; Raises and Damage/Special allocation are declared once.
- **Catalogue:** Actives, Active Buffs, Reactions, Movement and Passives match the printed PL 1–16 tables (parity tests). Reaction: Reactive Cleanse is now Reaction: Cleanse with the printed row; Reaction: Reposition uses the printed 2 / 4 / 6 / 8 m milestones; Mental Control / Mind Probe use Tyhran units.
- **Character builder:** only printed Reactions are offered; existing owners keep unprinted ones. Tower Wizard "Damage Negation" package grants Reaction: Temporary HP.
- **Artifacts:** Dragon Head, Elorian Stride, Ringchain of Kept Names, Hunter's Scourge, Frostbound Returning Axe and Lor-Keth's Titanstorm Staff follow Artifacts.md; Lor-Keth's Staff can be granted again. Echo Artifacts pack rebuilt.
- **Tactical Choices:** Playtest labels removed.

### Added

- **Reaction: Absorption Surge** (+1 … +8 Temporary Colorless Stones after an Absorption-triggering damage instance, offered in chat).
- **World migration v0.9.9.6:** runs once on the first GM load, re-bakes changed Powers, renames Cleanse, refreshes the changed Artifact trees, removes NPC Basic Evade rows, lists Last Breath cases, keeps backups and whispers a report to the GM. Rollback: `game.masterySystem.v0996WorldRollback(actor)`.

## [0.9.878] - 2026-11-20

### Fixed

- **Initiative floor:** total Initiative after equipment/armor penalties is clamped to a minimum of 0 (Core).
- **Token radial menu:** no longer touches deprecated `ChatBubbles#container` (Foundry V13 warning).
- **Active Buff Empowerment:** expected validation (no maintained Buff) no longer also shows a generic apply-failure error.
- **Damage card handlers:** retry attach when chat DOM lags instead of a one-shot miss warning.
- **NPC custom reactions:** quiet expected `npc-custom-reaction` catalog lookup warnings.

### Changed

- **Stone Pause Initiative:** Armor Penalty shown next to Initiative; Controlled preview includes the penalty.
- **Tactical Choices:** All-Out Attack above Transfer; Transfer dropdown widened.

## [0.9.877] - 2026-11-20

### Added

- **Challenge contribution in the Roles Training Check dialog:** checkbox plus GM start/clear for an active Challenge (shared Success target, progress, one contribution per character). Chat shows Challenge Successes; Intellect Free Raises still do not count.

### Changed

- **Tactical Choices (Stone Pause):** moved to the top of the dialog and collapsed by default.

## [0.9.876] - 2026-11-20

### Changed

- **Challenge Rolls:** Replaced the optional Social Challenges subsystem in the canonical Players Handbook with the universal Challenge Rolls progress procedure (shared Success target; Standard Training Checks; four eligible Raises for a second Success; Intellect Stone Free Raises remain Combat-only). Rules journals rebuilt; pure helpers and regression tests added.

## [0.9.875] - 2026-11-19

### Changed

- **Initiative Boost buttons** name the Rank and show when an Artifact pre-fill pays part of it (e.g. "Rank 2: 1 Wits Stone + Artifact → +4"), so the cumulative 1 / 3 / 7 / 15 Stone cost is no longer confusing.

## [0.9.874] - 2026-11-19

### Changed

- **All-Out Attack (Playtest rule change):** declared in steps. Each step gives +1d8 Damage and −4 Armor or −2 Evade; Armor and Evade steps combine and repeat while the full drawback still fits (9 Armor → 5 → 1). Players Handbook updated.
- **Tactical Choices panel:** collapsible. First row: Transfer Attack Action with an inline player dropdown and a clearer explanation. Second row: current Armor and Evade with a step button and a Clear button each.
- **Attack Action Transfer:** only other player characters can receive the Action; NPCs and Summons are refused, also by the GM relay.

## [0.9.873] - 2026-11-19

### Fixed

- **Legacy Cleanup 2026 Apply:** world Artifacts no longer fail with "does not exist in the EmbeddedCollection collection" after actor writes on Foundry V14. Each migration write now gets its own operation options, so the state can reach `applied` and the review dialog stops reappearing.

## [0.9.872] - 2026-11-19

### Added

- **Tactical Choices (Playtest):** All-Out Attack, Regular Attack Action Transfer, and Shared Intellect Free Raises from Core 2026-11-19. Preparation UI in the Stone Powers dialog; donated Attack Actions are spent on the recipient's own Turn.
- **GM relay for teamwork:** players can transfer a regular Attack Action or allocate Free Raises to another player's character without ownership; the active GM re-validates and writes both Round states. Recipient-first writes with rollback prevent lost Actions or double grants.
- **Thirteen MR-2 character concepts** in the Players Handbook Character Creation journal, wired to existing catalogue powers (Pactbound uses `Reaction: Reactive Cleanse`).

### Changed

- **Artifact Damage Only:** spell delivery no longer adds mundane Weapon Damage; one equipped Artifact's complete Artifact Damage still applies once. Moonlight Greatsword uses shared Artifact Damage (no Spell Focus); Lor-Keth L1 remains Melee Single Target Special: Expose.
- **Shared Free Raises:** the Stone user allocates from their unchanged pool; recipients spend only their own pool plus assigned Raises. Raising Intellect Raises mid-Round no longer refills beyond the Round allowance.
- **All-Out Attack:** −4 Armor / −2 Evade apply only for the live combat Round on the declaring attacker; Armor drawback requires at least 4 effective Armor on that attacker; damage mitigation and Faith rerolls respect declared dice.

### Fixed

- Attack Action Transfer no longer drops donated Actions on NPC reconcile or Stone-plan revert; permission failures and write failures no longer leave the donor without the base Action.
- Legacy cleanup naming for Ranged Single Target Restoration; Damage Transfer handbook wording aligned with Artifact Delivery Support.

## [0.9.871] - 2026-11-18

### Changed

- Lor-Keth's Staff L1 (Giant Shock Strike) is now Melee Single Target Special: Expose at PL 4/10/16 (Expose 5/8/10) for Artifact Levels 1/4/7, replacing Challenge. The legacy cleanup migration realigns existing Challenge picks and artifact-granted powers to Expose.

## [0.9.870] - 2026-11-18

### Changed

- **Moonlight Mending** is now **Ranged Scarred Bar Restoration** instead of Resolve Ability: Healing support. Artifact Level 1 / 4 / 7 grant Power Level 4 / 10 / 16: 2 / 6 / 10 Scarred Bars restored at full HP per Safe Haven Rest, range 20 / 44 / 68 m. The legacy-cleanup migration realigns old Moonlight Greatsword picks, including the Healing-support pick from 0.9.869.

## [0.9.869] - 2026-11-18

### Changed

- **Actives v0.9.9.6:** the canonical `Actives.md` is replaced by v0.9.9.6, with the approved rule changes added to the Players Handbook and `agent.md`. Catalog tables now match it for every Special: AoE Special ranks and radii, Melee Weaken, Zones, and the AoE Cleanse / Restoration radii. The picker lists each Special/Delivery combination once (56 entries), as "Melee/Ranged Single Target Special: X" and "Melee/Ranged AoE Special: X", and its preview shows the values for the chosen Special. Legacy Damage + Special (`damage-t*`) and Mental Attack are no longer purchasable, but owned items keep working.
- **Attack Powers are repeatable:** an Attack Power (Single Target, AoE, Split, Autofire, Single Target Special, AoE Special) can be used again in the same Round as long as an Attack Action is left. Limited Powers and the other explicit limits are unchanged. Support, Barrier, Image, Mental and Zones stay once per Round.
- **No Basic Attack:** the automatic "Weapon Attack" (Weapon + MR × 2d8) is removed from the radial, damage dialog, print sheet and Encounter Forge. Grapple and the other basic maneuvers stay. To hurt a grappled creature, use a Melee Attack Power with Unarmed delivery. Counterattack and Opportunity Attack are retired. Character creation now requires at least one Attack Power.
- **Ruin immediate damage:** newly applied Ruin stacks deal 4 damage per stack right away. Only stacks left after Ward count. The damage ignores Armor; Damage Reduction and Temporary HP still apply. It is announced in chat. Printed Ruin values are unchanged; Balance Review is open.
- **Moonlight Mending** is now Resolve Ability: Healing (Stone Power Support) instead of a Heal Active: Artifact Level 1 / 4 / 7 pre-fills Rank 2 / 3 / 4, and it can target any legal target. Owned Heal Actives from the old Moonlight Mending grant are retired by the legacy-cleanup migration.
- **Lor-Keth's Staff:** the Level 1 pick is Melee Single Target Special: Challenge (`active-melee-instant-special-t5`).
- **Non-canonical Power templates removed:** Damage + Stunned, Pull + Disarm, Push + Prone, Cleanse + Absorption, Heal + Cleanse, Dispel, Damage + Dispel, Targeted Special / Exorcism / Requiem and Zone T5 Root are no longer purchasable and no longer exist in the catalog. Owned Heal + Cleanse items become Cleanse; all other owned items are listed for a GM decision and stay unchanged until then.
- **Artifact Powers use the canonical values:** artifact picks no longer carry their own Special ranks, damage, range or radius tables, and name-based lookups are replaced by template IDs. Breath values come from the catalog. The optional Special ranks on weapon AoE picks are removed. Artifact progression, binding and charges are unchanged.
- **Legacy Skills removed:** Skills, Skill Points, Skill XP spending, skill redistribution, skill rolls, Skill Spend in chat, Summon Skills / Skill Dice / task slots and Social Combat are gone from the data model, sheets, print, Progression Hub, import and rolls. Training Checks use Professions and Perception. Character import keeps any old skill data as an archive flag. Writes of the old skill fields to actors are blocked and kept in a quarantine flag for the migration. The fixed Skill catalog is gone from runtime code; only the migration review keeps a key/name lookup.
- **Echo Cards removed:** the retired Echo Card decks, the card picker, card slots and card use tracking are gone from the Echo data, sheet, Safe Haven rest and import. Old card picks are archived, never deleted.
- **XP recalculation counts Profession XP:** the XP check now subtracts Profession XP instead of legacy Skill XP.

### Added

- **Actives v0.9.9.6 migration (GM review):** on world load the GM gets a read-only report and a review dialog. Nothing changes until Apply is confirmed. Apply first downloads a JSON backup and adds a backup flag to every changed item. It then:
  - remaps `damage-t*` to the matching Single Target Special, keeping PL, Special, custom names and favourites,
  - re-bakes owned items whose v0.9.9.6 values changed,
  - remaps legacy Artifact picks (Lor-Keth's Staff L1 is held and listed),
  - flags conflicts and Mental Attack without changing them.

  The report also lists Zone Root, Moonlight Mending and characters without an Attack Power. Until Apply, the template resync leaves changed templates alone. Rollback works per actor: `game.masterySystem.activesV0996Rollback(actor)`. A verification macro for a copy of the world is in `macros/v0996-verification.js`.
- **Legacy cleanup migration (GM review):** runs after the v0.9.9.6 migration has been applied. On world load the GM gets a dry-run report and a review dialog (Refresh, Export Markdown, Download backup). Nothing changes until Apply is confirmed. Apply downloads a JSON backup first and stores a per-document backup flag. It then:
  - archives legacy Skills, Skill Points, redistribution state and quarantined writes on characters. Skill ranks bought with XP are refunded as Free XP; ranks from character creation are archived only. Leftover Skill Points become Free XP,
  - archives NPC Skills, Summon Skill fields and Echo Card picks without converting them,
  - remaps owned Heal + Cleanse Powers to Cleanse and retires the old Moonlight Mending Heal Actives,
  - realigns artifact picks to their definitions (Moonlight Mending, Lor-Keth's Staff, Dragon Claws), filling a missing artifact key only when the name matches exactly one artifact.

  Actors whose numbers do not add up, owned Powers of removed templates and artifacts with hand-made rows are listed as conflicts and stay unchanged. Resolve skill conflicts with `game.masterySystem.legacyCleanupResolveSkills(actor, { xpRefund, note })`. Rollback works per actor: `game.masterySystem.legacyCleanupRollback(actor)`. Until Apply, the template resync leaves affected items alone. Running Apply again changes nothing.

## [0.9.868] - 2026-11-18

### Fixed

- **Character Sheet / Equipment:** Right-click on a filled equip/consumable slot (label or item) opens Unequip / Delete. Removed duplicate Equip entries (`Equip (Body)` vs `Equip: Body`).

## [0.9.867] - 2026-11-18

### Added

- **DF Particle Effects 1.1.12:** new effect type **Restraint / Binding** with the styles Web, Vines, Rope, Chains and Serpent. Web is a procedural spider web over the region (radial threads, capture spiral, coverage tears). Rope, Chains, Serpent and Vines are textured strands driven by Verlet physics, with layout (curved, straight, coiled, random), motion (writhe, static, extend, retract, tighten), chain weight, serpent count/motion/scales and vine variation/twist/thorns. Visual only; tokens stay interactive and no lighting is added.

## [0.9.866] - 2026-11-18

### Fixed

- **Release:** `system.json` download URL points to this release again. 0.9.864 and 0.9.865 still pointed to 0.9.863, so their release workflow stopped at the version check and published no ZIP; `package-lock.json` now carries the release version too.

## [0.9.865] - 2026-11-18

### Fixed

- **CI:** Skill Point apply tests updated for retired Skill Points (Free XP conversion + XP-only skill ranks).

## [0.9.864] - 2026-11-18

### Fixed

- **Artifact evolution desync:** embed `system.level` is normalized to the world tree node on upgrade, downgrade, and resync. Sheet badge prefers world-node level and shows a Desync chip when they differ. Node Editor clamps `system.level` to tree depth.

### Added

- **GM artifact repair:** Diagnose Evolution, Sync from world tree, Reset to Level 1 + refund XP on the artifact sheet. Non-echo Delete refunds invested XP. XP History can refund orphan artifact spends when live level is already at/below the history `from` (no second tree walk).

## [0.9.863] - 2026-11-18

### Changed

- **Professions lifecycle:** starting Professions can no longer be deleted for XP. Creation still allows free reselect (0 refund). After creation, only the GM may clear or replace an uninvested Rank 2 starting Profession; once XP is invested the starting choice is locked. Players may Rank-2 self-respec only with Allow Profession Respec (Beta). XP-learned Professions still refund invested XP only. Missing `startingSlot` flags are stamped on load, finalize, and DF 2026 migration; GM Rank 2 Grant restores a cleared free slot.
- **Skill Points retired:** removed from XP Management / Build-Wert (no more “Skill Points übrig”), progression spend, and Safe Haven copy. Leftover unspent Skill Points convert to Free XP once on world load; `placed` tracking is cleared. Build-Wert now shows Profession XP.

## [0.9.862] - 2026-11-18

### Added

- **DF: Particle Effects:** New Effect Type **Ground Cracks** for earthquake and earth spells. The ground breaks into plates whose cracks open thin and widen; fresh cracks glow hotter and throw up dust, and the ground shakes while it breaks. Epicenter opens a pit in the region middle with fissures running outward; Scattered breaks the ground in patches. Break Mode once / already broken / loop (close back or fade), plus Plate Size, Crack Width, Glow Color, Glow Strength (0 = plain earth cracks), Shake and Dust. With a scene background the plates shift slightly against each other.
- **DF: Particle Effects:** New Effect Type **Viscous Surface** with five styles: **Tar / Oil**, **Lava** (dark crust plates with glowing seams), **Acid**, **Slime / Goo** and **Arcane Goo**. Flowing swells with highlights, bubbles that swell and pop as a ring, an edge crust or foam band, and floor refraction for the translucent styles. Flow Speed, Viscosity, Bubble Amount, Glow Strength, Distortion and Edge Crust are percentages of the style preset (100 % = style default); Custom Color replaces the style colors (for Lava it colors the glow).

### Changed

- **DF: Particle Effects:** Ice and Ground Cracks share one build-up timeline module; the crack plate helper is shared with Lava. Module `df-particle-effects` **1.1.11**.

## [0.9.861] - 2026-11-18

### Added

- **Character Sheet / Equipment:** Right-click context menu on equipped paperdoll items with **Unequip** (auto-places into the first free inventory cell) and **Delete**. Inventory and consumable tiles get the same Delete action.

## [0.9.860] - 2026-11-18

### Added

- **DF: Particle Effects:** New Effect Type **Smoke / Fog**. Two domain-warped smoke layers drift at different speeds with light and shadow on the billows, and thin out softly and irregularly toward the region edge using the edge-distance map. Fields: Smoke Color, Smoke Density (loose patches to a closed blanket), Cloud Size, Drift Speed, Drift Direction (compass degrees) and Edge Softness (grid cells, capped at half the region depth). Module `df-particle-effects` **1.1.10**.

### Changed

- **DF: Particle Effects:** Ice and smoke share one region mesh builder and one shader-effect base class.

## [0.9.859] - 2026-11-18

### Added

- **DF: Particle Effects:** New Effect Type **Ice**. Frost creeps in from the region edge (and holes) using an edge-distance map, then thickens into a tinted, cracked ice plate with faceted crystals, a slow sheen and glitter. The scene background image is refracted and blurred under the ice; without one the ice is a translucent tint. Freeze Mode **Freeze once** (plays when the behavior is created or enabled; already frozen after a reload), **Already frozen**, or **Loop** with Freeze Duration, Hold Time and Loop Reset (thaw back to the edges or fade out). Also Edge Bias, Crystal Size and Refraction. The behavior sheet now shows only the fields the chosen effect uses. Module `df-particle-effects` **1.1.9**.

### Changed

- **DF: Particle Effects:** Area Fire uses the module's own lattice hash instead of a common one-line hash; the look is unchanged, the exact flame pattern differs.

## [0.9.858] - 2026-11-18

### Changed

- **DF: Particle Effects:** Removed the style details panel (source link, license, limitations) from the behavior dialog; the style is labelled just **Ball Of Fire**. The Ball Of Fire shader now uses its own lattice hash, so every shader in the module is written from scratch. Module `df-particle-effects` **1.1.8**.

## [0.9.857] - 2026-11-17

### Added

- **DF: Particle Effects:** Selectable fire styles. New **Fire Style** field (Area Fire, Ball Of Fire) and an Effect Type **None**. The style panel in the behavior dialog shows name, description, a link to the Shadertoy reference, license and limitations. **Ball Of Fire** is an independently written radial fire shader inspired by [Ball Of Fire by Trisomie21](https://www.shadertoy.com/view/lsf3RH); no Shadertoy code is shipped because Shadertoy shaders default to CC BY-NC-SA 3.0. Area Fire and the legacy sprite path are unchanged. Unimplemented styles are not selectable. Module `df-particle-effects` **1.1.7**.

## [0.9.856] - 2026-11-17

### Changed

- **DF: Particle Effects:** Field fire shader reworked so it reads as fire instead of tinted liquid: emissive glow over a darkened scorch layer (no more uniform translucent tint), ridged turbulence for sharp flame tongues, counter-moving noise so the fire boils in place instead of flowing, real gaps between burning patches, and a red → orange → yellow → white-hot ramp. Module `df-particle-effects` **1.1.6**.

## [0.9.855] - 2026-11-17

### Fixed

- **DF: Particle Effects:** Field fire crashed the canvas render loop (`Mesh.ts: Cannot read properties of undefined (reading '0')`). Foundry 14 runs **PixiJS 7.4.3**; `PIXI.LegacyGraphics` is a Foundry alias and was wrongly treated as a Pixi 8 marker, so the Mesh was built with Pixi 8 object constructors. Field fire is now a single PixiJS 7 world-space `Mesh` (`MeshGeometry(vertices, uvs, indices)` + `Shader.from`); the Filter/GlProgram paths are removed. Module `df-particle-effects` **1.1.5**.

## [0.9.854] - 2026-11-17

### Fixed

- **DF: Particle Effects:** On Foundry 14, when Pixi-8 signals are present but `GlProgram` is missing on global `PIXI`, Field fire now uses a Pixi **Mesh + Program/Shader** generative surface instead of falling back to campfire sprites. Filter+GlProgram remains preferred when available. Module `df-particle-effects` **1.1.4**.

## [0.9.853] - 2026-11-17

### Fixed

- **DF: Particle Effects:** Field fire no longer falls through to a silent Pixi-7 Filter on Foundry 14. `GlProgram` is resolved from `PIXI.GlProgram` or recovered from built-in filters when Foundry does not expose it on the global `PIXI` object; Pixi-8 signals (`LegacyGraphics`, `Filter.defaultOptions`) force the options-object Filter path. Console now logs a one-time Pixi filter probe.

## [0.9.852] - 2026-11-17

### Fixed

- **DF: Particle Effects:** Field fire on Foundry 14 / Pixi 8 no longer builds a silent broken Filter (which rendered as empty). Uses `GlProgram` + options-object Filter; Arrangement **Field** should show the continuous fire surface again.

## [0.9.851] - 2026-11-17

### Fixed

- **DF: Particle Effects:** Field shader now uses Foundry's classic Pixi `Filter(vertex, fragment, uniforms)` path so the fire surface actually creates (no more `vertexSrc.trim` crash / silent legacy fallback).
- **Regions:** Create Behavior lists **Destroyed Faith: Particle Effects** instead of the raw `particleEffects` id.

## [0.9.850] - 2026-11-17

### Changed

- **Regions / DF: Particle Effects:** Arrangement **Field** now defaults to one continuous top-down **shader fire surface** (world-anchored noise, region mask with holes, sparse embers). Campfire multi-sprite Field remains available via client setting **Field fire renderer → Legacy sprites**. Arrangement **Single** is unchanged. Module version `df-particle-effects` **1.1.0**.

## [0.9.849] - 2026-11-08

### Fixed

- **Combat Package Wizard:** restore Passive tile hover tooltips (reparent to body); explain all Passives including Fortitude; strip Gedankenstriche from player-facing wizard copy.
- **Combat Package Wizard:** Apply no longer hard-blocks without Echo (advisory warning only); repair swapped Core/Special picks; skip legacy free-pick offense step in guided flow; stable Step X of Y progress; restart returns to Passive 1.

## [0.9.848] - 2026-11-08

### Fixed

- **Release CI:** Forge ZIP still publishes when `npm ci` fails, using committed `dist/` from the tag (0.9.846/847 install blockers).
## [0.9.847] - 2026-11-08

### Fixed

- **Release CI:** pin `ubuntu-24.04` + Node 20, fall back to `npm install` if `npm ci` fails so the Forge ZIP can publish.

## [0.9.846] - 2026-11-08

### Fixed

- **Release CI:** disable npm cache + retry `npm ci` so Create Release can publish the Forge ZIP after 0.9.844/0.9.845 install failures.

## [0.9.845] - 2026-11-08

### Fixed

- **Release republish:** retry Create Release after npm ci failure on v0.9.844; sync package-lock version.

## [0.9.844] - 2026-11-08

### Fixed

- **Release republish:** fresh GitHub Release ZIP for Forge install after intermittent CDN 504s on v0.9.843.

## [0.9.843] - 2026-11-08

### Fixed

- **CI:** identity text-guard allowlist line pins for `artifact-options.ts` after Delivery Unification comment shift.

## [0.9.842] - 2026-11-08

### Changed

- **Artifact Delivery Unification:** Artifacts may support any Delivery the wielder already has. Form, slot, weapon, and Spell Focus classification no longer gate Artifact Delivery. One unified delivery-damage contribution per Artifact (never Weapon + Focus double-count); Special-only Attacks still deal no direct Attack Damage.
- **Professions:** player Learn (XP) vs GM Grant (free); invested XP tracked for refunds on delete.

### Fixed

- Spell Instant Damage AoE chat cards show Artifact delivery dice; Focus-only hand Artifacts can back Martial delivery when selected as the attack weapon.

## [0.9.841] - 2026-11-06

### Changed

- **Professions:** removed Origin from Add/Edit and Tower Wizard; Scope remains required.
- **GM Profession grant:** after creation, GMs grant Professions for free (any Rank, no XP) via Grant Profession.

## [0.9.840] - 2026-11-06

### Fixed

- **CI:** identity text-guard allowlist line pins for Action Economy Artifact display helpers.
- **GM refund list:** Breath Weapon grants still show as Damage Breath after shared-instance `:damage`/`:ruin` strip.

## [0.9.839] - 2026-11-06

### Changed

- **Active Buff Empowerment:** once per Combat, only while a Buff is already maintained; extends that Buff by +1/+2/+3/+4 complete Rounds. No longer grants Power Level; cannot be paid without a maintained Buff (activate Buff first).
- **Remove Scar:** activation gated on Scarred Health Bars; target Tier clamps to available Scars (no over-heal jump).

### Fixed

- **Maximization:** shared remaining-charge pool across token/world actor copies so one charge cannot be spent twice.
- **Artifact radial:** hide already-used artifact options for the combat.
- **Combat carousel strip:** hide 0% DR; show remaining Phasing charges; fold live Active Buff Armor/Evade into strip values.

### Added

- **K8 Initiative / power instances:** controlled Initiative handling and independent power-instance use limits.

## [0.9.838] - 2026-11-06

### Changed

- **Rituals:** no required Profession for casting; Stones remain the only character-resource prerequisite. Optional Profession + GM approval can still grant Training Advantage / Training Crit; untrained Rituals use full Attribute × MR with no Disadvantage.
- **Summons:** retire Summon Skill Dice purchases. Natural noncombat tasks use the owner's Profession or Perception (Attribute Pool, MR Keep, Training Advantage / Crit). Animal capability restrictions and GM approval for Profession transfers remain.

### Added

- **Summon Natural Task** action on the Bond sheet: select Profession/Perception, describe the creature's action, roll via `planSummonNaturalTask` / `executeSummonNaturalTask`, stamp one-check-per-Bond task keys, chat via existing Training Roll presentation.
- **Skill Dice Token credit migration:** refunded legacy Skill Dice Tokens become `skillDiceTokenCredit` unspent Bond upgrade budget (not Artifact bonus); Scout Owl / Shadow Panther examples preserve 2 unspent Tokens.

## [0.9.837] - 2026-11-06

### Fixed

- **K8 closure:** Tower Wizard Profession `category` survives re-render/save; `.spec-respec` included in creation-lock selectors (still gated by `creationComplete`); obsolete five-Profession / Skill Advantage comments cleaned.
- **Ordinary Stealth:** removed the leftover automatic break after moving more than 3 m — movement alone no longer ends Profession concealment.
- **Training Crit day cycle:** uses refresh on Tyhran `currentDayIndex` advance (idempotent day stamp); Safe Haven / Day of Rest within the same Tyhran Day no longer grant extra Crit uses; legacy spends migrate without a double wipe.
- **Stationary Invisibility:** Perception dialog for invisible targets defaults to GM adjudication (No clue / Cancel); offering the dialog is not automatic permission to detect by ordinary sight.

## [0.9.836] - 2026-11-05

### Fixed

- **Training Advantage / Training Crit (K8 final table):** Rank 0 Disadvantage; Ranks 1–6 reroll initial faces 1…1–6 once; Rank 7 adds one Training Crit per Tyhran Day, Rank 8 two. Dice engine cap raised from 5 to 6; Crit no longer available below Rank 7. Players Handbook, players guide, Cheat Sheet, worked examples and rules journals reconciled to the same table.
- **Group Ambush (chat path):** GM chat card now offers the specialist's Profession and a Training Crit toggle, matching the Group Ambush dialog; `resolveStealthRef` resolves the chosen Profession instead of always rolling untrained.
- **Profession category persistence:** optional `category` (and `startingSlot`) survive sheet edit, Guided Builder, import/export and reload.
- **Legacy strings:** remaining "five Specializations" / "Skill Advantage" / "Skill Crit" texts in en/de migration review, roll dialogs and sheet fallbacks replaced with the Profession wording.

### Added

- **Allow Profession Respec (Beta)** world setting (GM, default off): owners may replace one of the four starting Professions (catalogue or custom, editable name/category/origin/scope) while keeping its Rank and XP, e.g. Burglar 5 → Blacksmith 5. Perception is never replaceable; duplicates are refused; with the setting off, free replacement is blocked and normal advancement is unchanged.
- **Approved Profession Examples** (all 90 catalogue entries with full descriptions) and a **Beta Profession Respec** section in the Players Handbook and rules journals.

## [0.9.835] - 2026-11-05

### Changed

- **K8 Professions:** character creation picks four freely named Professions at Rank 2 plus free Perception Rank 2 (no Creation Point pool). Profession records carry `name / origin / scope / rank` with `profession:<name>` ids; legacy Field rows keep working until mapped.
- **Approved Profession catalogue:** 90 entries in five categories (Trades, Wilderness, Society, Conflict, Knowledge) as searchable, category-filterable suggestions in the character sheet, Guided Builder, manual build, and advancement pickers. Custom Professions are always valid.
- **Roll call sites:** Group Ambush uses an explicitly chosen Profession (or untrained) instead of a named Stealth lookup; medical aftercare, rituals, and Summon Skill Dice resolve on Profession scope; Invisibility TN remains the higher of concealment and Invisibility TN.
- **Migration:** confirm-to-apply Profession mapping dialog (`showProfessionMappingReview`) preserves legacy ranks and XP and never auto-renames.
- **Rules text:** canonical Players Handbook and rules journals updated to the K8 Core wording (Profession, Training Advantage, Training Crit).

## [0.9.834] - 2026-11-05

### Fixed

- **Limited / Breath spend order:** cancelled Breath attribute dialogs and Not-a-Target aborts no longer consume Limited/Breath charges.
- **Reaction Temp HP on unowned NPCs:** clear/grant paths use permission-safe GM relay.
- **Combat Carousel DR strip:** overlay replaces only mechanics-derived DR; preserves NPC stat-block (max), manual DR, and Stone DR Boost after token moves.

### Changed

- **Runtime optimization closeout (post-K9):** identity shadow compare off by default with lazy legacy thunks; single mechanics contribution collect in `prepareDerivedData`; `setRoundState` prefers Foundry V14 `_replace` / ForcedReplacement with verified fallback; carousel / `actorHasPassiveDR` avoid full `prepareDerivedData`; Phasing/Reaction/Limited errors no longer swallowed as module-load soft-fails.

## [0.9.833] - 2026-11-05

### Fixed

- **Echo inventory hide test:** aligned with stow behavior (unequipped Echo can appear in backpack; slotted/equipped stays hidden).

## [0.9.832] - 2026-11-05

### Added

- **Artifact Sheet V2:** actor-owned items get **Move to backpack** (unequip into inventory) and **Delete** (with confirm; Echo items use force-delete). Stowed Echo copies can appear in the backpack grid.

## [0.9.831] - 2026-11-05

### Fixed

- **R-20 artifact library diagnostic:** exposed as `game.masterySystem.diagnoseArtifactLibrary()` (download via Foundry `saveDataToFile`). Macro is a thin Script wrapper — Chat-type macros only post text and are not supported.

## [0.9.830] - 2026-11-05

### Changed

- **K9 canonical Echo Artifact compendium rebuild:** `mastery-system.echo-artifacts` regenerated from the canonical builder with persisted structured identity (`powerTemplateId` 316→335, `artifactFunctionId` 0→51, `rank` 0→335 rows; authoredStages identity 120/210). 204/243 docs changed, 0 ids added/removed, 595 leaf changes all classified as expected identity additions, 0 unexpected. P1 closed: `enrichArtifactRowIdentity` is a no-op on the new pack. Sentinel Frame *Single Restoration I/II/III* now persist `rank` 4/10/16 (printed PL, no mechanical change). `ECHO_ARTIFACT_SEED_VERSION` unchanged (60).

### Fixed

- **K0–K9 targeted corrections (audit PARTIAL):** Titan Growth stays Transformation utility until GM action-economy decision (R1); Phasing combat-start passes `templateId` (R2); riposte/reflection/repeatable predicates unified (R3); unknown `templateId` warns visibly (R4); Moonlight Judgment name bridge cannot override a conflicting structured id (R5); `audit:dr-phasing` G10 whitelist repaired.

### Added

- World setting **Hold Artifact Library Auto-Refresh** (default ON) — blocks seedVersion-driven library refresh + actor push on GM ready; manual Refresh still works. Read-only R-20 diagnostic macro. Correction report: `docs/audits/K0_K9_CORRECTION_REPORT.md`.
- `scripts/k9-pack-identity-audit.mjs` (`npm run k9:audit`), `scripts/lib/echo-pack-ids.mjs`, pack/correction regression tests.

### Notes

- No Forge world writes in this release. Missing-ID bridges retained. Clear the auto-refresh hold only after R-20 + backup. W1 / W2 / W5 remain GM decisions.

## [0.9.829] - 2026-11-05

### Changed

- **K8 identity cutover (d→e→c→a→b→f→g):** Combat/radial routing is identity-primary via `compareIdentityDecision(..., { prefer: 'identity' })` when structured IDs resolve; allowlisted legacy text remains the pre-K9 missing-ID bridge. Heal/cleanse prefer `option.rank` (F12). Breath mode no longer silently defaults to `'damage'` when identity is breath but mode is missing.

### Notes

- W1 Titan Growth name holdout retained (incomplete for wrong-tid Lor-Keth radial classification — see independent review). Cluster **b** (DR/Phasing) is live in this build; W2 remains a process gate, not a runtime flag. No K9 pack rebuild, no Forge world writes, fail-closed-on-missing-ID not enabled.
- Implementation report: `docs/audits/COMBAT_RESOLVER_ID_REFACTOR_IMPLEMENTATION.md` §12.

## [0.9.828] - 2026-11-05

### Fixed

- **R-17 radial identity mismatches:** Consumable radial options propagate Minor Magic `snapshot.templateId`; artifact Movement options keep `artifactPowerTemplateId`; Ruin Breath keeps K3 `dragon-breath` + `active-melee-weapon-aoe` (ruin-only via mode flags, not by clearing templateId).

### Added

- **Forge Reality Audit V2:** `FORGE_REALITY_AUDIT_PRE_K8_V2.md` + evidence JSON; R-17 live shadow analysis (§7.1) and regression tests (`tests/r17-radial-identity-mismatches.test.ts`).

### Notes

- W1 / Titan Growth still deferred. No K8 cutover, no K9 pack rebuild, no Forge world writes.

## [0.9.827] - 2026-11-05

### Added

- **Preflight catalog-divergence / legacy-alias-key:** Detects wrong-but-valid artifact identities (e.g. Lor-Keth Titan Scars `ab-armor-temp-hp` vs `titan-growth`) as manual-review diagnostics; never auto-migrates customized progressions.
- **Forge Reality Audit docs:** `FORGE_REALITY_AUDIT_PRE_K8.md`, evidence JSON, and unresolved findings (W1/W2/W3/W5) preserved for rules-owner decisions.

### Changed

- **Identity Snapshot export v2:** Mastery Rank from `system.mastery.rank`; progression picks export `level`/`kind`; provenance flags (`nodeId`, `seedVersion`, …); clearer incomplete token reporting. Offline adapter still accepts v1 dumps.

### Notes

- No K8 cutover, no K9 pack rebuild, no world migration applied.

## [0.9.826] - 2026-11-05

### Added

- **Identity Snapshot export (Forge-ready):** GM-only read-only Script Macro `macros/export-identity-snapshot.js` downloads structured JSON of actors, artifact progressions, effects, packs, and unlinked token overrides for offline ID-refactor audit.
- **Offline adapter:** `scripts/run-identity-snapshot-audit.mjs` runs preflight + migration dry-run against a snapshot; docs in `docs/audits/IDENTITY_SNAPSHOT_EXPORT.md`.

## [0.9.825] - 2026-11-05

### Added

- **Combat Resolver ID Refactor (C1 / K0–K7 + K8 prep):** `resolvePowerIdentity`, artifact-function contract, identity shadow-compare (legacy decides), identity preflight (read-only hooks), fixture-safe identity migration + GM review dialog, identity matrix (all PL 1–16), fail-closed text-matching guard, golden baselines, shadow fixture reports under `docs/audits/shadow/` and `docs/audits/golden/`.
- **Audits:** Fable reviews, K0–K7 correction report, K8 readiness (`docs/audits/COMBAT_ID_REFACTOR_*`).

### Changed

- **Mechanics / Limited / Radial:** Name fallback and Limited Radial heuristics restored under shadow-compare (K1); no C2 hard cut.
- **Artifact row identity:** Safe enrichment only for rows without structured IDs (`artifact-row-identity.ts`); `useAuthoredLevelProgression` reverted on Titan Scars / Hollow Crown / Ringchain (K3).
- **Migration rollback:** Foundry-correct `-=` deletions for identity fields and backup flag (K7b).
- **Cleanse Ranged Single:** Catalog table aligned to `Actives.md` (Decision 14.1).

### Notes

- Reference-world migration dry-run: **NOT VERIFIED** (no isolated world copy). Pack rebuild and productive migration not run. K8/C2 hard cut not started.

## [0.9.824] - 2026-11-04

### Added

- **Batch 9I Final Rules Integration:** Special Aura ×1.0 printed tables (all 14 Auras; 3 m cap; Ruin fixed 2 m); Moonlight Shadow → official Sundered Aura PL 4/10/16; PH Moonlight clarification; implementation audit `docs/audits/BATCH9I_IMPLEMENTATION_AND_FORGE_RELEASE.md`.

### Changed

- **Active Buffs Canonical:** Aura PP formula without ×2 surcharge; authoritative PL tables from `Active_Buffs_FULL_Auras_x1_2026-11-04`.
- **Moonlight Greatsword:** Shadow uses `ab-sundered-aura` (no Damage Aura, no Safe Haven Rest use limit).
- **Invisibility TN:** Stealth Points no longer enter the Invisibility Perception TN; observer uses the higher of Stealth result or Inv TN.
- **Echo Artifact seed version:** 59 → 60.

### Unchanged (verified)

- Heart of Winter Frostwave PL 4/8/16 Slow(5/7/10); Draconic Roar Armor Aura +4/+10/+16; Lor-Keth `newGrantHold`; Batch 9B–9G artifact corrections.

## [0.9.823] - 2026-11-04

### Added

- **Batch 9 Artifact corrections (9B–9E, 9C.2, 9G.3–9G.4):** Witch Staff special-only Binding Circle / Main Spell; Sentinel authored Restoration progression; Serpent Scales Evade Buff; Oracle Field Active Buff Armor + Enemy Evade Reduction Support; General Artifact remaps + Awakening; Judicator Self Healing, Stonebound Temp HP, Alchemist Empowerment, Dragon Claws Tail Sweep approved exception + Rending Spiral Lacerate(9); Heart of Winter Frostwave Melee AoE Slow PL 4/8/16; Lor-Keth SOURCE MISSING provenance hold (fresh world-seed only).
- **Audits:** Batch 9F final Artifact audit, 9C.2 / 9D / 9G.4 notes, Compatibility catalogue copy for General Artifacts.

### Changed

- **Canonical PH clarifications:** Oracle Field Armor (Self); Tail Sweep approved Artifact Special Rule; Heart of Winter Frostwave PL 8 → Slow(7); Instant AoE Slow catalogue binding for melee special-only AoE.

## [0.9.822] - 2026-11-04

### Added

- **Special Auras complete (Z05 / Batch 8.1):** All 14 catalogue Special Auras (Blight, Challenge, Corrode, Disoriented, Expose, Hex, Lacerate, Mark, Root, Ruin, Slow, Soulburn, Sundered, Weaken) with printed PL 1–16 tables; shared Special Aura runtime; selectable Active Buff catalogue expands to 33.
- **Batch 9 Phase A audit:** Read-only Artifact Catalogue alignment report at `docs/audits/BATCH9_ARTIFACT_CATALOGUE_AUDIT.md` (no Artifact runtime fixes yet).

### Changed

- **Canonical rulebooks:** Synced Players Handbook, Actives, and Active Buffs for the 14 Special Auras; preserved Batch 6 Active Buff lifecycle wording where Downloads still had older once-per-Combat phrasing.
- **Movement hooks:** Persistent Zones and Special Auras react to any combat token move, not only the active combatant.

## [0.9.821] - 2026-11-04

### Added

- **Limited Powers (C07 / Batch 5):** Shared Safe Haven charge pools, doubled printed Power Dice only, Hunter's Scourge Scourge Strike + Unmask Instant Special.
- **Active Buff Lifecycle (Z01 / Batch 6):** One maintained Buff at a time; free voluntary end; Prep activate/replace without Attack Action or Stones; no general per-Combat activation limit.
- **Active Buff Prep UI (Batch 6.1):** Change / End / Cancel in Stones dialog after Stone Confirmation; Prep resource ledger against A→B→A Temp HP / DN farm.
- **Persistent Special Zones (Z02–Z06 / Batch 7):** Roll-free Ranged placement, 1 Attack Action create + maintain, all-creature targeting, once per zone×creature×round, no 4-Round auto-expiry.

### Changed

- **Active Buff rules/docs:** Replaced once-per-Combat activation wording; Attack Action no longer required for Buff activate.
- **Spell zones runtime:** Casting-TN / SR application and duration timers removed; maintenance-driven persistence.

## [0.9.820] - 2026-11-04

### Added

- **Instant Single-Special Actives (C04):** Melee/Ranged Instant Special templates (`active-*-instant-special-t3…t6`) with printed per-Special ranks and `mechanics.specialOnly`.
- **Batch 3 Instant AoE (C02):** Shared Damage Pool for Instant Damage AoE; allies excluded; per-target mitigation.
- **Batch 4 Spell Raises (C01):** Automated coverage for Spell Paid/Free Raises, Special-only Spell Raises, and shared AoE Raise allocation.

### Changed

- **Special-only Attacks (C04):** Unified `isSpecialOnlyAttack` / `isSpecialOnlyTemplateId` for Martial and Spell, ST and AoE — zero direct damage; no Weapon, Spell Focus, Damage Raises, or Maximization.
- **Spell Combat Raises (C01):** Spell Raises match Martial — declare Paid/Free counts before the roll; allocate Damage/Special effects only after a successful hit. Removed pre-roll Spell effect assignment.
- **Maximization (C08):** Cannot spend Maximization on Special-only / zero remaining Damage Pool.

## [0.9.819] - 2026-11-04

### Changed

- **Ruin Tick (C05):** Ongoing Ruin damage is now `4 ×` the current stack value each tick.
- **Special application (C06):** The global per-round Special points cap of `4 × Mastery Rank` is removed.
- **Mastery Rank milestones (B07):** Lifetime XP thresholds are 100 / 250 / 500 / 900 / 1400 / 2000; permanent Stones cap at 2200 XP (112 Stones).
- **Upgrade Steps (B08):** The same Attribute, Specialization, Power, or Artifact may be raised multiple times in one Upgrade Step when each intermediate level is paid and MR limits are respected.

## [0.9.818] - 2026-11-03

### Changed

- **Status picker:** The add-status menu and Token HUD palette follow the DF Core Special Effects Reference. Brace, Bulwark, and Immovable are available. Retired and derived entries are no longer offered for new assignment. Existing Actor and Token status records are left as stored.

## [0.9.817] - 2026-11-03

### Changed

- **Status dialog:** The add-status window for player characters and NPCs is wider, with larger fields and buttons so the list and the rank stay on screen.

### Removed

- **Power mechanics editor:** The cog button "Edit structured Mechanics" and its dialog are gone from power rows.

## [0.9.816] - 2026-11-03

### Added

- **Chat order:** Mastery cards have an "Ans Ende" control. The newest card, including Split Attack strike 2, stays at the bottom after Foundry reinserts an updated message.
- **Invisibility token effect:** Eye toggle on the token HUD and on the Invisible status row. Turning it off removes the token icon and the ghost opacity. The Invisibility bonus and the sheet status stay.

### Changed

- **Stone Powers:** Stone Recovery and the GM stone steppers are easier to see, and the Active Buff chosen this round is highlighted separately from one that is only being maintained.
- **Character status:** The status panel stays on the sheet for the GM, including when it is empty. Valued specials can be raised and lowered.
- **Damage Maximization:** The source choice sits on its own row under Roll and Cancel, and the button shows how many uses remain. Charges are read from the token and the world actor.
- **Rerolls:** Reroll buttons show how many Reroll Points are still available.

### Removed

- **Actor directory:** The DF 2026 Migration Review button is no longer shown next to Encounter and Import Character.

## [0.9.815] - 2026-11-03

### Fixed

- **Unlinked token permissions:** Invisibility and perception flags on an unlinked token are written only by the GM or whoever can update that token. Other players no longer see "lacks permission to update ActorDelta" when someone deals damage or changes health.

## [0.9.814] - 2026-11-03

### Fixed

- **Spell vulnerability:** Hex on a spell hit and Sundered on a martial hit now add their bonus d8s when the attack comes from an artifact spell such as Life Taken. Those hits were treated as martial because the selected item is the artifact, not a power.
- **Form fields:** Inputs, selects, and textareas in sheets, dialogs, and stored attack cards receive a name and stay out of ancestor forms. Chat cards are stamped when the log renders, so Chrome stops repeating the unnamed-field warning.
- **Attack card permissions:** Only the message author or the GM writes raise counts and the spell pre-roll plan. Other players no longer see a permission error when someone rolls or picks a power target.

## [0.9.813] - 2026-11-03

### Fixed

- **Combat Carousel rename:** Live Actor/Token names beat stale `combatant.name`; Save/Enter always sync combatants even when the Actor already has the new name; unlinked NPC copies match by Token id only; flat `[CAROUSEL-RENAME]` debug logs on by default.

## [0.9.812] - 2026-11-03

### Fixed

- **Moonlight Greatsword / Moonlight Judgment:** Limited Ranged AoE Spell Delivery (mechanical `limited` flag, doubled printed Power Dice only, shared Safe Haven uses 2/5/8, Casting Roll vs Final Spell TN, no Weapon Damage / Spell Focus on Instant AoE); Precision(2) + Finesse retained; Active Buff radial activation no longer costs an Attack Action.
- **Combat Carousel rename:** Stopped open/close sheet hooks from force-refreshing the carousel (names no longer jump when opening Character/NPC sheets); sync/refresh only when a combatant or token name actually changes; rename debug logging off by default.

## [0.9.811] - 2026-11-03

### Fixed

- **Combat Carousel rename (debug pass):** Sheet name Save button, submit-on-close, and verbose `[CAROUSEL-RENAME]` console tracing; sync combatant/token names from Actor sheet renames and force-refresh the carousel.

## [0.9.810] - 2026-11-03

### Fixed

- **CI:** Rules Journals test no longer expects deleted `docs/rules-journals-report.json`; it asserts pack page counts from `src/packs` instead. Generator report output moves to `reports/`.

## [0.9.809] - 2026-11-03

### Changed

- **Repo cleanup:** Removed Playwright `e2e/` harness; `docs/` keeps only `Rules/` and `examples/`; dropped root `ARCHITECTURE.md` / `ARTIFACT_ALIGNMENT_AUDIT.md`. Catalog audit output moves to `reports/catalog-audit.json`.

### Fixed

- **Combat Carousel rename:** Token and Actor renames during combat sync `combatant.name` (and linked token names) and force-refresh the carousel; display prefers the synced combatant label, with a Token-rename fallback when actor/combatant still share the old name.

## [0.9.808] - 2026-11-03

### Fixed

- **Combat Carousel rename:** Actor sheet renames during combat sync the combatant (and linked token) name and refresh the carousel; linked cards prefer the Actor name so a stale Token label no longer sticks.

## [0.9.807] - 2026-11-03

### Changed

- **Special dropdowns:** Status / GM Apply / Raise Specials / Power filters / Summon / Encounter Forge lists sort A–Z by display name.

### Fixed

- **Combat Carousel names:** Renaming the active combatant’s Token (or Actor) updates the carousel label immediately; display prefers the live Token name over the stale combatant snapshot.

## [0.9.806] - 2026-11-03

### Changed

- **Active Buff activation:** Stones menu / Preparation no longer spends or requires a base Attack Action. Once-per-Preparation activate/replace remains. Attack Actions stay available for attacks, Parry, Dash, and Disengage.

### Added

- **Architecture diagrams:** Archify HTML overviews under `.archify/` (runtime + combat resolver chain), linked from the README.

## [0.9.805] - 2026-10-26

### Fixed

- **Skill Check multi-client sync:** Player proposals relay to the GM over the system socket with ownership checks, request-id fallback, and ack feedback so Pending Approval appears without refresh.

### Changed

- **Skill Check UX:** Propose dialog is Spec + Attribute only (no character picker for a single PC, no synthetic Perception/Untrained, no explanation). Approved rolls use inline Paid Raises / Crit / Roll (no second full Skill dialog). Publish Results removed; GM uses Close Check; results update the chat card automatically.

## [0.9.804] - 2026-10-26

### Changed

- **Chat-driven Skill Checks:** Rolls publishes one interactive ChatMessage. Players join voluntarily, propose Skill/Attribute; GM approves, modifies, or rejects (including per-approach TN). Approved players roll via the existing Skill engine; GM publishes one consolidated results card. Comparative opposition and Group Ambush resolve from the same chat card. Allowed Approaches / per-character preconfiguration removed from the initial Rolls Skill setup.

## [0.9.803] - 2026-10-26

### Changed

- **Unified GM Rolls dialog:** Skill Checks (Standard / Comparative), Allowed Approaches, per-character Skill / Attribute / TN, virtual or NPC opposition, and Group Ambush live inside `mastery-epic-roll-config`. Competing standalone **GM · Request Skill Check** dialog and chat Skill Check button retired; Group Ambush scene control opens Rolls.

## [0.9.802] - 2026-10-26

### Fixed

- **Character print test:** Spec row asserts Skill Advantage label (Rank 2 Perception), not retired paid-Raise text.

## [0.9.801] - 2026-10-26

### Changed

- **Skill System (Destroyed Faith):** Attribute k MR; Skill Rank grants Skill Advantage / Skill Crit (not dice). Free Raises retired; Paid Raises uncapped. Future Spec XP ladder 4/4/6/8/10/12/14/16. Comparative Skill Checks + Group Ambush. Existing Spec IDs/ranks/XP balances preserved.

### Fixed

- **Life Taken radial:** Transfer Life fluff (“damage instance”) no longer false-matches `stance` Active Buff filter; Life Taken stays on the combat Attack ring.

## [0.9.800] - 2026-10-25

### Added

- **Export Full Item:** Parent Item / Artifact sheet control downloads exact stored Item JSON plus readable Markdown (Levels 1–10). STORED vs REGISTRY clearly separated; read-only (no migrate/resync).

### Fixed

- **Damage source breakdown:** Spell Focus is no longer merged into Power for rolling/chat. Pre-roll and post-roll show Waffe / Spell Focus / Power / Passive / Active Buff / Specials as separate lines.

## [0.9.799] - 2026-10-25

### Fixed

- **Roll with Crit + Faith/GM Reroll:** A Crit Attack that is rerolled (Faith Fracture / GM Reroll) keeps explode-on-7–8 without spending another Crit charge. Previously the reroll used the plain Roll button and a natural 7 stayed flat. Disadvantage + Crit also treats 7 as an eligible explode face.

## [0.9.798] - 2026-10-25

### Fixed

- **GM „Verbrauchte Powers zurückgeben“:** Lesbare Power-Namen statt `artifact:…`-Keys (z. B. Damage Breath); Layout/Restore-Button überdecken den Text nicht mehr; Klick funktioniert wieder.

## [0.9.797] - 2026-10-25

### Fixed

- **AoE targeting UX:** Removed `mastery-utility-target-panel` (Allies/Enemies/All/None, Exclude Allies, Manual Selection, Confirm AoE) from **all** Instant attack AoE workflows. Geometry auto-acquires hostiles; allies are always excluded in the pipeline; no Primary Target. Self-centered Melee AoE → Attack Card immediately; placed Ranged AoE → auto-card after template place; **Dragon Breath Cone** aim/place kept, then auto-card (cancel spends nothing).

## [0.9.796] - 2026-10-25

### Fixed

- **Artifact Melee AoE targeting:** Rending Spiral, Tail Sweep, Frostwave, Whirling Scourge and other self-centered Instant Melee AoEs now open the interactive radius preview + affected-creature confirm (same Instant AoE rules: no Primary Target). Acceptance tests cover menu → route → Attack Card context for Claws, Breath, and Moonlight Judgment.

## [0.9.795] - 2026-10-25

### Fixed

- **Dragon Breath AoE:** Cone specialty restored (aimed Melee Instant AoE, not self-burst). Damage/Ruin share one Attack Roll vs each Evade with equal payload — **no Primary Target**. Affected-creature preview/confirm for Melee AoE; Cone confirm lists affected creatures; misleading Primärziel copy removed. Seed **59**.

## [0.9.794] - 2026-10-25

### Fixed

- **Dragon Head Breath missing in combat UI:** Core/`Artifact Active` Breath rows were classified as passive and skipped by the radial menu. Classifier + Breath-name override restore Damage/Ruin Breath; seed **58** re-queues seed-57 embeds and content-repairs stale Breath progression (including unlinked Token Actors).

## [0.9.793] - 2026-10-25

### Fixed

- **CI / Tower Wizard:** Restoration & Cleanse group again lists catalogue Single Target Heal; outdated R-05 “no HP heal” assertion removed.

## [0.9.792] - 2026-10-25

### Fixed

- **CI:** Moonlight / Single Target Heal tests and purchase UI filters aligned to Artefacts v0.9.9.5 (HP heal, Limited AoE Judgment, Awakening, Expose 4→5). Catalog audit lists ST Heal + Hollow Crown / Primal Vestment.

## [0.9.791] - 2026-10-25

### Added

- **Artifact alignment (v0.9.9.5):** Hollow Crown, Primal Vestment / Primal Rage, Titan Growth runtime, Moonlight Judgment/Shadow rest uses, Dragon Head Breath (Damage + Bite / Ruin), seed **57** migration with library refresh.
- **Active Buff: Damage rebalance:** +1d8 per PL (30 PP/+1d8); PL4/10/16 = +4/+10/+16d8; Red Hunt / Red Potion inherit `ab-damage`.
- **GM API:** `game.masterySystem.runArtifactAlignmentMigration({ dryRun })` for safe Actor/token refresh.

### Fixed

- **Draconic Roar / Oracle Field:** Core Armor values synced to canonical Armor Aura (+4/+10/+16 and +1/+3/+5); audit contradictions removed.
- **Migration:** Actors already at seed 56 still receive catalogue embeds when target seed is 57.

### Changed

- Echo Artifact packs rebuilt (seed 57); `ARTIFACT_ALIGNMENT_AUDIT.md` pre-live checklist.

## [0.9.790] - 2026-10-25

### Fixed

- **Weapon Sets / Artifacts:** Active-set two-handed Artifacts (e.g. Staff assigned to both hands) no longer resolve as Unarmed when `equipped` drifted false. Derived combat, damage, and equip sync follow the active set; sheet/ready/createToken reconcile equipment. Unlinked tokens keep their own state and reconcile on place.

### Changed

- **Character sheet:** Legacy fixed Skills archive UI removed; Specializations remain the Skills path.

## [0.9.789] - 2026-10-25

### Fixed

- **CI:** Specialization Field examples test only requires eight inspiration Specs on paid Fields; universal Perception has none.

## [0.9.788] - 2026-10-25

### Fixed

- **Perception (Universal Skill):** Perception is no longer an Investigation Spec and does not consume one of the five starting Specialization slots (migration review, creation, Field pickers). Checks use Attribute Focus Wits / Intellect / Resolve only; legacy `investigation:perception` is remapped to the universal Field.

## [0.9.787] - 2026-10-25

### Added

- **NPC Maximization:** Shared pool on root NPC or boss phase (charges + refresh per round/phase). Mark attacks as eligible with per-round or per-phase cadence; damage cards offer „Roll Maximum“ like players when pool and cadence allow.

## [0.9.786] - 2026-10-25

### Changed

- **Unlinked / Dispatch tokens:** Permanent progression (powers, XP, stones, artifacts, shop, …) is locked for players on synthetic token sheets; combat (HP, specials, spent stones) stays editable. GMs may still edit progression on those tokens for testing. Banner + disabled controls for players; Open Original remains available.

## [0.9.785] - 2026-10-25

### Fixed

- **CI:** Tower Wizard Active Buff Armor preview test expects +8 Armor (PL4) after the 0.9.784 rebalance.

## [0.9.784] - 2026-10-25

### Changed

- **Active Buff rebalance (new catalog):** Armor is now +2…+32 (+2/PL, 15 PP per Armor). Armor Aura and Summon Armor Aura are +1…+16. Rules MD, templates, audit curves, Echo Artifact texts (Wyrm Scales / Oracle Field / Draconic Roar), packs, and homepage Tower Wizard previews updated.

## [0.9.783] - 2026-10-25

### Fixed

- **Active Buff Armor strength:** Effect Power Level no longer falls back to Mastery Rank when `rank` is missing — that could snapshot Active Buff: Armor at +17 (PL4) while the purchased power was lower. Snapshots prefer live catalog `templateId` rows; bare name "Armor" no longer collides Passive / Reaction / Buff.
- **NPC / Summon Combat Raises:** NPCs and Summons no longer get a Raise plan panel or declared Raise slots on attack cards.
- **Armor / Evade / DR hover:** Combat-stat chips and Attributes cards show a readable composition tooltip (sources + Active Buff note).

## [0.9.782] - 2026-10-25

### Fixed

- **Damage Raises:** Successful Damage Raises (+MR d8 each) roll as their own chat line instead of silently folding into Power. Allocation preview shows the bonus dice before you roll.

### Docs

- Homepage Character Sheet print handoff (`docs/homepage-character-sheet-print-handoff.md`) for aligning the website blank sheet with the DF 2026 table print.

## [0.9.781] - 2026-10-25

### Changed

- **Table character print:** Stone Powers title removed. T2 stacks vertically with T1 centered beside it. Normal Abilities print T1–T4 (1/2/4/8 as 4×2); Premium stays T1–T3 so write-in boxes stay fully visible.

## [0.9.780] - 2026-10-24

### Changed

- **Table character print:** Stone Power effect text dropped so write-in boxes can grow. T1–T3 use two-row grids (2×2 / 3×2) at 6 mm — same size as Attribute pool cubes.

## [0.9.779] - 2026-10-24

### Changed

- **Table character print:** Stone Power T1–T3 sit side-by-side under each power (left-aligned, 5.5 mm write-in boxes). Regeneration is right-aligned on the Initiative row. Powers & Combat bottom strip fills leftover page height to close the white margin.

## [0.9.778] - 2026-10-24

### Changed

- **Table character print:** Perception uses Spec-style R·paid + pips. Stone Dashboard drops the Exhausted strip (Regeneration on the Initiative row), labels T1–T3 only (no T4) with larger stacked write-in boxes, leads Wits with Phasing, and keeps Once-per-Combat trailing. Landscape pages fill full height so Wits and the battle page are no longer clipped.

## [0.9.777] - 2026-10-24

### Fixed

- **Import / CI:** Free Perception Spec is stamped only on DF 2026 imports; legacy-only payloads stay empty for migration.
- **Combat Wizard:** Recommended chips limited to Armor, Evade, Damage Reduction, Phasing, and Temporary HP (Passive 1 and 2). Tile hover tips use fixed positioning so they are not clipped.

## [0.9.776] - 2026-10-24

### Changed

- **Combat Package Wizard:** Identity steps removed (Echo / Attributes / Specs stay on the sheet). Active Buff and Special pickers use the same name-tile + hover tips as Passive 1/2.
- **Specializations:** Eight example Specs per Field (job-style scopes) for the add dialog and homepage generator export. Free Perception Spec Rank 2 is ensured on every character.
- **Creation UI:** Echo button next to the name is highlighted while Echo is still pending in creation.

## [0.9.775] - 2026-10-24

### Changed

- **Table character print (Alaris pass):** Gifted Perception Rank 2 on the Specs list. Lifetime XP track through 400 with theme-aware dark/light stone boxes. Attribute pools add 40%/50%. Stone Power cost cubes stay right of the text in straight rows (dark fill on dark sheets). Active Buffs return to the right column with trailing effect text. Weapon Sets print above Powers & Combat. Echo Imprints readable again.

## [0.9.774] - 2026-10-24

### Changed

- **Table character print:** Drop Stress and Attribute ladder (4/8/12…). Attribute pools show 0%/10%/20% only. Lifetime XP track fills one row through 200 XP with Stone-Power-sized boxes. Echo Imprints print full effect text without Attribute. Stone pools/power cost cubes aligned; Active Buffs move above Actives on the combat page.

## [0.9.773] - 2026-10-24

### Fixed

- **Rules Journals CI:** Update chapter-extraction test for the refreshed Player's Guide (Minor Expressions Catalogue no longer in source).

## [0.9.772] - 2026-10-24

### Changed

- **Player's Guide refresh:** Replaced `docs/Rules/players-guide.md` with the latest Homebrewery export and rebuilt Foundry Rules Journals (`rules-core`, `rules-world`, `rules-quickref`). Chapter map updated for Social Challenges, Raises, Artifacts; retired Echo Deck / Minor Expressions / Building Encounters journal pages where those sections left the guide.

## [0.9.771] - 2026-10-24

### Added

- **Active Buff retract:** During Preparation, retract an activated Buff and restore the committed base Attack Action. GM may end a maintained Buff anytime (Attack refund only if committed this Round).
- **Active Buff Empowerment (once per Combat):** Resolve Stone Ability is once-per-combat; parks PL/Rounds for the next Prep activate/replace (PL cap 16). Cannot empower a maintained Buff; allowance does not refresh on expire/replace/reactivate. Prep UI shows pending empowerment.

### Changed

- Players’ Guide / Active Buff rules text aligned to once-per-combat Empowerment wording.

## [0.9.770] - 2026-10-24

### Added

- **Offensive Active Buff expansion (2026-10-24 playtest):** seven new catalogue entries — Armor Reduction, Enemy Evade Reduction, Spell Resistance Piercing, Maximization, Armor Reduction Aura, Allied Damage Aura, Area Expansion. Active Buff catalogue 18 → 25. Focus Offensive lists 12; Defensive stays 14 (Thorns overlap). Runtime wired into attack Evade/SR, armor mitigation, allied damage dice, Maximization source picker, and circular AoE radius (anti-stack vs Intellect Stone AoE).

## [0.9.769] - 2026-10-24

### Changed

- **NPC Skill Check dialog:** Attribute removed (pool is already on the situational entry). Paid Raises hidden at Rank 0; clearer optional GM copy when Rank > 0. Shorter TN / Paid labels and CSS so dropdowns are readable.

## [0.9.768] - 2026-10-24

### Added

- **NPC situational skills:** Short Guide-conformant pools (Nd8 keep MR) replace the fixed skill catalog on the NPC/Summon sheet. Capable/Specialist presets for MR 1–3; optional Rank for Paid/Free Raises; shared Skill Check dialog (Paid Raises only).
- **Required Perception:** Every NPC/Summon always has a Perception situational entry (seeded Capable pool; cannot be deleted). Combat Perception resolve prefers that entry.

### Changed

- Legacy `system.skills` remains readable as a fallback; the catalog is no longer shown on the NPC sheet.

## [0.9.767] - 2026-10-24

### Added

- **Ordinary Skill Checks — dual entry:** Character Sheet and GM chat **Skill Check** request share one player dialog and one resolution path.
- **Post-success Raise allocation:** On a successful Skill Check, Paid + Free Raises are assigned on the result chat card (Scope / Speed / Quality / Efficiency / Insight / Safety).

### Changed

- **GM-defined Skill Checks:** The GM sets task, Attribute, Specialization (or Untrained / Perception) and Base TN. Players choose only Paid Raises before rolling; Free Raises unlock automatically on success. Combat and Ritual Raises remain predeclared.
- **Sheet entry:** Spec click prefers an open GM request; otherwise records verbally announced GM values (no invented Attribute/TN).

## [0.9.766] - 2026-10-23

### Changed

- **Echo on the sheet:** Header button next to the name opens an Echo info dialog (summary + artifacts / Change Echo). Echo tab, deck, and start-card requirement removed from the live sheet.
- **Notes:** Languages, blood color, concept, appearance, and notes live in a Notes panel on the Attributes tab (above Schticks).

## [0.9.765] - 2026-10-23

### Changed

- **DF 2026 Migration Review:** Shows the character’s legacy Skills (name + rating) for reference; starting Specs are exactly five at Rank 2 with no Rank picker.
- **Character creation / Spec dialog / Tower Wizard:** Starting Specializations are always Rank 2 — no Rank selection; Wizard Spec table drops the Rank column.

## [0.9.764] - 2026-10-23

### Fixed

- **Character sheet blank (name only):** DF 2026 Echo Imprint / Core Ritual JSON catalogs are embedded as JS modules so `fix-imports` no longer rewrites them to missing `*.json.js` paths; the Mastery sheet loads again instead of Foundry’s default name field.

### Changed

- **Build:** `embed-rules-json.mjs` runs before `tsc`; `fix-imports` skips/repairs `.json` import paths.

## [0.9.763] - 2026-10-23

### Added

- **DF 2026 rules layer:** Shared calculators and catalogues under `src/rules/` (Specializations, Skill Raises, Echo Imprints ×28, Core Rituals ×16, Spell/Ritual TN, Fear/Health helpers).
- **Specializations live path:** Sheet Specs, Rank-up (4 XP), creation gate of five Rank-2 Specs (20 Creation Points); Tower Wizard early steps Echo → Attributes/Stones → Imprints → Specs → Powers.
- **Echo Imprints UI:** Sheet/scene picker replaces live Minor Expressions bar.
- **Ritual Workshop:** Wired to the 16 Core Rituals with `planRitualRaises`.
- **Migration:** Idempotent schema `2026.10.23` with legacySnapshot; GM Spec/Imprint review dialog; Specs/Imprints in import/export/print.

### Changed

- **Spell Base TN:** Used Power Level × 4 (no generic Mental +4; printed Final Mental surcharge only for Mind Probe / Mental Control).
- **Character creation:** Specs replace the 40-point fixed-skill finalize gate.
- **Localization:** `MASTERY.df2026.*` EN/DE for Specs, Imprints, Rituals, migration review, creation.

### Removed

- **Aid:** Undocumented Aid (+4) / 2×MR eligibility retired from chat, radial, and combat maneuvers (Guide Basic Reactions remain Guard / Evade / Dive for Cover). Historical chat cards are stripped of active Aid buttons on render.
- **Legacy live paths:** Skill spend / Epic skill spend UI, Death Check turn hook, Pursuit track-meter button, retroactive Stealth spend; Social Combat dialog remains gated.

## [0.9.762] - 2026-10-21

### Changed

- **Combat Package Wizard Step 4:** Attack style is Martial vs Spell (Melee/Ranged merged); Special cards show plain-language purpose only (no `+Xd8` / `Hex(4)` clutter); Expose and Slow copy match the catalogue.
- **Review:** Guided Core Attack stays locked for Change Power but Cast as Spell / casting attribute (e.g. Resolve) remain editable.

### Removed

- **v0.9.9 migration UI:** No more “Complete v0.9.9 migration” banner; leftover flags are cleared quietly on load without rewriting Attribute values.

## [0.9.761] - 2026-10-21

### Fixed

- **Instant AoE:** Remaining hit targets receive the shared damage/Special payload automatically — no extra Apply-to-all confirm (fixes pure Special AoEs such as Slow only applying to the first creature).

## [0.9.760] - 2026-10-21

### Changed

- **Stepped Autofire:** Ordered attack slots (repeats allowed), cumulative +4 TN per later slot, one shared Attack/Casting roll and one shared Damage Roll with per-hit mitigation; Weapon / Spell Focus damage retained.
- **Autofire Damage Negation:** Each successful slot declares Negation before the shared roll and omits a deterministic prefix of the ordered dice for that hit only.
- **Maximization order:** All damage cards (Single Target, Instant AoE, Autofire) spend Maximization after Damage Negation and only when remaining dice remain.
- **Rules:** Players Guide, Actives catalogue Autofire section, and Core Rules Journals updated for Stepped Autofire.

## [0.9.759] - 2026-10-21

### Changed

- **Instant AoE combat:** One shared Attack/Casting roll and one shared Power damage roll; every hit target receives the full printed Power damage and/or Special. No Primary Target, no damage/Special allocation, and no Weapon or Spell Focus damage on Instant AoE.
- **AoE Attack progression:** Melee and Ranged AoE Attack PL 1–16 match the approved catalogue (PL 1 deals 1d8 Power damage with the +5 PP minimum exception). Pure Special AoEs remain damage-free.
- **Power Purchase Dialog:** Active filters redesigned (Effect / Delivery / Special; Active Buff Focus All/Defensive/Offensive).

### Fixed

- **Rules Journals:** Strip redundant in-page headings that duplicated Foundry’s Journal TOC titles.

## [0.9.758] - 2026-10-21

### Fixed

- **Rules Journals:** Journal entries now link their pages in the Compendium packs so Foundry shows the rule text instead of empty bodies.

## [0.9.757] - 2026-10-21

### Added

- **Rules Journals:** Three system Compendium packs — Core Rules, World & Echoes, and Quick Reference — generated from the corrected Player's Guide (`npm run build:rules-journals`).
- **Rules Index:** GM setting / `game.mastery.ensureRulesIndexJournal()` creates an idempotent world Journal linking into those packs.

### Changed

- **Player's Guide:** Updated `docs/Rules/players-guide.md` to the Oct-21 corrected rules text used as the journal source.

## [0.9.756] - 2026-10-20

### Changed

- **Combat Package Wizard:** First and second Passive steps now freely select from the full 28-Passive catalogue (short choice labels). Main Defense is no longer forced as Passive 1; Buff/Reaction recommendations are derived when applicable.
- **Combat Package Wizard:** Passive: Thorns eligibility also checks the Echo sub-choice (Green Warden).

## [0.9.755] - 2026-10-20

### Changed

- **Power catalogues:** New Passive/Active Buff selection is gated to the final 28 Passives and 18 Active Buffs with exact rulebook headings; retired and Combined options stay loadable for legacy characters but are not newly selectable.
- **Combat Package Wizard:** Removed redundant Main Defense variant and standalone attack-delivery steps; second Passive uses catalogue selection groups; delivery sits on the offense-special step.
- **Naming:** Passive and Active Buff pickers, package summaries, and new item names use full catalogue headings (`Passive: Armor`, `Active Buff: Temporary HP`, …).

### Fixed

- **Active Buff: Thorns:** Reflects eligible final HP damage in combat (Nd8, capped by loss, no reflection loops).

## [0.9.754] - 2026-10-20

### Changed

- **Active Buff picker:** Add/Replace Power dropdowns and Tower Wizard catalogue paths offer exactly the final 18 rulebook Active Buffs with canonical labels (`Active Buff: Armor`, …); retired/combined buffs stay in templates for legacy characters but are hidden from new selection.

## [0.9.753] - 2026-10-20

### Changed

- **Active Buffs:** Final playtest catalogue sync — prep-only buffs (`prepBaseAttackCommitted`), DN = PL, Critical Buff once per combat; Parry Extra Attack pays when prep committed the base Attack; Dash/Disengage no longer double-forfeit prep.
- **Passives:** Six Expanded Passives (Temp HP, Enemy Evade, SR Pierce, Self Cleanse, Speed, Special Amp); catalogue at 28 with Offensive/Defensive/Utility selection groups in Tower Wizard and sheet UI.
- **Rules:** `active-buffs.md`, `passives.md`, `players-guide.md`, and reactions docs updated for the playtest package.

## [0.9.752] - 2026-10-20

### Changed

- **Manage Effects:** Apply Special uses a dropdown + always-visible Value field; Explanation/preview is collapsible. Buttons renamed to “Add Normally to Existing Specials” and “GM Override”.
- **Combat Carousel:** Effect-selection gold border stays visible without hover and is no longer clipped at the top of the rail.

## [0.9.751] - 2026-10-20

### Changed

- **Regions:** Apply Specials OnEnter uses `TOKEN_MOVE_IN` — pause at the boundary, apply after animation, then stop; remaining Movement Action meters stay usable.
- **Combat Carousel:** Surprise is a Round-1 portrait toggle; Apply-to-Area globe removed (use Region Behavior instead).

### Fixed

- **Regions:** Entering an Apply Specials region no longer desyncs token sprite from document/ring position mid-move.

## [0.9.750] - 2026-10-20

### Changed

- **Combat Carousel:** Manage Effects opens a floating bar with grip handle (like Healing / Important NPCs); the inline effect toolbar is removed.
- **Regions:** New Region Behavior “Destroyed Faith: Apply Specials” — Special, side filter, apply on enter and/or at round end while inside.

## [0.9.749] - 2026-10-20

### Changed

- **Combat Raises:** Paid Raises are chosen from a TN dropdown (Keine Raises / N Raise(s) — TN X). Free Raises are GM-only or auto-filled from Intellect Stone pool; players cannot edit them.
- **Combat Carousel:** GM Manage Effects mode (multi-select, Apply to Area), Surprise edges with Round-1 order, and Defer Turn.

### Fixed

- **Combat Raises:** Declared Paid/Free Raises and Final TN persist on the attack card and survive Faith Fracture / GM rerolls (chat re-render no longer resets Raises to Base TN).

## [0.9.748] - 2026-10-20

### Fixed

- **Combat Raises:** Paid and Free Raise counts are declared before the roll; Damage/Special allocation happens after a successful Final TN hit on the damage card.
- **Combat Raises:** Unassigned Free/stone Raises are never auto-converted to Damage. Special-only Powers no longer invent Damage Raises.
- **Combat Raises:** AoE, Split Attack, and Autofire keep one shared allocation for successful targets; misses receive no Raise payload.

## [0.9.747] - 2026-10-19

### Fixed

- **NPC sheet:** The reaction trash button removes the row and it stays gone.

### Changed

- **NPC reactions:** Counterattack is no longer an NPC reaction. Existing Counterattack rows are removed when the sheet opens. Characters still have Counterattack.

## [0.9.746] - 2026-10-19

### Changed

- **Chat:** On boot and with a collapsed sidebar, Rolls and the Keep row stay hidden. Only the golden d8 sits above the chat tab until chat is open.
- **Combat Package Wizard:** The Restoration passive tile is labeled Restoration, not Passive: Restoration.
- **Powers:** New powers get short sheet names (Restoration, Ranged Hex, Melee AoE Slow). Existing items keep their names.

## [0.9.745] - 2026-10-18

### Changed

- **Chat:** The dice row no longer leaves a second copy beside the chat.

## [0.9.744] - 2026-10-18

### Changed

- **Chat:** Off the chat tab, Rolls is only the golden d8 above the Public globe. The word Rolls is not shown there.
- **Chat:** A quick d8 card shows the total and the faces. The Nd8k formula line is not repeated.

## [0.9.743] - 2026-10-18

### Changed

- **Chat:** Quick d8 rolls explode on 8 and add each extra face. The card shows `12d8k2` above the total and `12k2` under it.
- **Chat:** Off the chat tab, the dice row hides. Rolls is a d8 above the chat icon. The Rolls button uses a d8.
- **Stone Powers:** Wits column is Phasing, Reaction Denial, Movement Reduction, then Initiative Boost. Initiative Boost stays visible and does not take stones; those are spent in the Initiative bar.
- **Combat Package Wizard:** On Pick one, each option is a name tile in a row. Hover a tile for the full description.

## [0.9.742] - 2026-10-18

### Changed

- **Chat:** Rolls sits on its own line above the quick d8 row. The message box is shorter so both fit above Foundry's chat buttons.
- **Stone Powers:** Initiative Boost buttons in the top bar name the Wits Stones spent and the Initiative gained. Only tiers you can pay are shown.

## [0.9.741] - 2026-10-18

### Added

- **Chat:** Quick d8 bar above the composer. Type a dice count (1–99), pick Keep (Mastery Rank 1–8), press Roll. Raw pool only — no Fear or Health reductions.

## [0.9.740] - 2026-10-18

### Fixed

- **Combat Carousel:** Defeat / Hidden / Remove / Ping sit above the Health rail again.

## [0.9.739] - 2026-10-18

### Added

- **Regions:** DF: Particle Effects can be one stacked flame in the middle of the region. Arrangement **Single flame**. **Field** still scatters many flames.

## [0.9.738] - 2026-10-18

### Changed

- **Combat Carousel:** Health rail sits inside the portrait border. Movement strip under names removed.

## [0.9.737] - 2026-10-18

### Changed

- **Combat Carousel:** Health is a vertical rail beside player characters, GM only. The top segment is the first Health Bar. NPCs have no Health bar in the carousel. Status tokens stay under the portrait.
- **Radial menu:** Bite is no longer listed under Attack. Breath Weapon on Dragon Head carries Bite automatically.
- **Combat:** Dead NPCs leave the tracker and carousel immediately. Player characters always stay.

## [0.9.736] - 2026-10-18

### Fixed

- **Regions:** Fire draws again. Foundry's PIXI.Graphics is SmoothGraphics and has no polygon cut, so the mask now uses PIXI.LegacyGraphics.

## [0.9.735] - 2026-10-18

### Added

- **Regions:** DF: Particle Effects previews on the map while its behavior window is open. Close without saving and the preview goes away.

## [0.9.734] - 2026-10-18

### Changed

- **Combat Carousel:** Stress bars removed from combatant cards (no toggle; HP bars unchanged).

## [0.9.733] - 2026-10-18

### Fixed

- **Regions:** Random Seed on DF: Particle Effects is a text field. Leaving it empty saves. The layout is then derived from the region.

## [0.9.732] - 2026-10-18

### Fixed

- **NPC sheet:** Reaction trash removes the row reliably — lock before DOM strip, honor a shorter form list, and keep the write lock briefly so racing submits cannot put the reaction back.
- **Dragon Head / natural weapons:** Bite is a free weapon-source toggle (Waffe: Bite ↔ Hände), not a standalone Attack Action. Martial powers and Basic Attack use Bite when selected; Breath Weapon stays its own Active.

## [0.9.731] - 2026-10-18

### Fixed

- **Guided movement:** Remaining range is measured from the destination hex. `getOffset` now receives a point, so the preview line no longer starts off-canvas.
- **NPC sheet:** The reaction trash button actually removes the row. Stale form submits cannot put a deleted reaction back.
- **Split Attack:** Powers named like “Ranged Split Attack I” with older saved mechanics still split the attack pool and post the second strike. Each hit still deals full damage.

## [0.9.730] - 2026-10-18

### Fixed

- **Regions:** Saving DF: Particle Effects with an empty Random Seed no longer fails validation. Blank means the layout is derived from the region.

## [0.9.729] - 2026-10-18

### Fixed

- **Regions:** DF: Particle Effects registers when the system is loaded from The Forge. The Create Behavior list shows **DF: Particle Effects**.

## [0.9.728] - 2026-10-18

### Fixed

- **Guided movement:** After a step, the yellow remaining range re-centers on the destination hex (not the start hex still shown while the token animates).

## [0.9.727] - 2026-10-18

### Fixed

- **Guided movement:** Foundry’s pink walked-path history no longer stays on the token after a step or when selecting it. Mid-move only shows yellow remaining range from the current hex and the green continue preview.

## [0.9.726] - 2026-10-18

### Changed

- **Stone Powers · Natural Special Recovery:** Count sits in the title `(allocated / MR)`. Special steppers sit beside Apply / Skip. Auto-banner text removed; hint uses the full width.

### Added

- **Combat carousel / tracker:** Ready mark next to Initiative — ✓ when that PC confirmed stones for the round, ✗ while still open.

### Fixed

- **Temporary HP (Vitality):** Once-per-combat mark is stored on the actor (combat-scoped). Round 2+ stone confirm no longer re-grants +20/+40/….

## [0.9.725] - 2026-10-18

### Changed

- **Reactions:** Dive for Cover is a universal Basic Reaction in the Reaction Window (with Guard / Evade). No separate spend dialog. Counterattack is no longer a universal Basic Reaction (NPC config / powers only).

### Fixed

- **Raises:** Damage Raises stack again — each adds +MR d8 (AoE: +ceil(MR/2) d8). Two Damage Raises at MR 2 grant +4d8 on preview and roll, not +2d8. Special Raises stay once per attack.

## [0.9.724] - 2026-10-18

### Added

- **Regions:** **DF: Particle Effects** is part of the system. Update the system and reload the world. There is no second package to enable. In a region, **Behaviors → Create Behavior** lists **DF: Particle Effects**. Natural Fire renders inside that region only.

## [0.9.723] - 2026-10-18

### Fixed

- **Release:** Changelog heading included on the tagged commit so version validation passes (0.9.722 failed for that reason).
- **CI:** Stone Powers pool-layout tests match Premium-left / Once-a-Combat-right ordering.

## [0.9.721] - 2026-10-18

### Changed

- **Stone Powers:** Colorless Recovery is only the Influence card again (no separate activation bar). Drop Influence Stones on it during Preparation.
- **Stone Powers:** Once-a-Combat abilities sit on the right of each attribute row. The attribute heading shows an **Once a Combat** stamp. Power cards themselves are unchanged.

## [0.9.720] - 2026-10-18

### Added

- **Particle effects:** New module **Destroyed Faith – Particle Effects** (`df-particle-effects`, module version 1.0.0). In a Scene Region, **Behaviors → DF: Particle Effects** renders Natural Fire inside that region only. The system rules are unchanged. The module zip is attached to this release as `df-particle-effects.zip`.

## [0.9.719] - 2026-10-17

### Added

- **Character sheet:** Above the Health bars, a fallback chip for prepared Resolve Healing and Passive: Restoration, each with **Use**.
- **GM Scarred:** Per Health Bar, **Scarred** empties that bar. Press it again to fill that bar to maximum.

## [0.9.718] - 2026-10-17

### Fixed

- **Healing bar:** Passive: Restoration shows whenever you own it (including the renamed item and slotted `slot0`–`slot5` data), outside combat as well. **Use** restores one of your Scarred Bars from the daily pool. The sheet button is labeled Restoration.

## [0.9.717] - 2026-10-17

### Added

- **Healing bar:** Collapsible grip (same chrome as Minor Expressions). Shows prepared Resolve Healing for this Round and the Passive: Restoration daily pool (`Rest 1/2`). **Use** triggers the heal or restores one own Scarred Bar. Scene-control tool **Healing** reopens it.

### Fixed

- **Resolve Healing:** Fills only the open Health Bar (the one that still has HP). A bar at 0 stays Scarred.

### Changed

- **Resolve Healing:** Preparing it no longer posts a "Use Healing now" chat card. The roll result still goes to chat.

## [0.9.716] - 2026-10-17

### Fixed

- **Passive slots / Special Aura:** Catalog template slot ids (e.g. `passive-special-aura`) are no longer treated as missing items, so aura fixtures and legacy catalog slots stay filled after the ghost-slot cleanup.

## [0.9.715] - 2026-10-17

### Changed

- **Passive: Restoration:** Catalog and sheet name is Passive: Restoration (was Regeneration). Double `Passive: Passive:` prefix removed.

### Fixed

- **Passive slots:** Deleting a Passive (e.g. Armor) no longer leaves a ghost slot that blocks new picks.
- **Reset Stone Assignments:** Clears the round lock so stones can be assigned again.
- **Lifetime stone track:** Placing a new Stone no longer wipes other Attribute assignments when the track lagged the map.
- **Carousel toolbar:** Prepare buttons and snapshot/settings icons no longer overlap.

## [0.9.714] - 2026-10-17

### Fixed

- **AoE Restoration UX:** Melee AoE centers on the caster (no place-cursor); allies only, no Allies/Enemies picker. Chat allocation uses `−` / `+` steppers capped by the shared pool (no dropdowns / post-hoc over-pool errors). Ranged AoE still places, then the same stepper UI.

## [0.9.713] - 2026-10-17

### Changed

- **R-05 Healing / Restoration:** Ordinary HP heal Actives/Buffs/Auras retired. Resolve Healing stays (pending per Round). Restoration ST/AoE and Passive: Regeneration restore Scarred Bars at full HP. Artifact + actor migration; docs in `DESTROYED_FAITH_R05_HEALING_REWORK.md`.

### Fixed

- **Stone Powers steppers:** Recovery / Natural Special Recovery / GM adjust show clear `−` · value · `+` (LTR).

## [0.9.712] - 2026-10-17

### Fixed

- **Natural Special Recovery:** Stone Powers dialog now has **Apply Natural Recovery** next to Skip. +/− only drafts the split; Apply locks it for turn start (unused MR is still lost). EN/DE.

## [0.9.711] - 2026-10-17

### Added

- **Unlinked Token sheet warning:** Character/NPC sheets opened from an unlinked token show a clear temporary-copy banner (EN/DE) with optional **Open Original Character** when permitted. Original Actors and linked tokens show a small permanent badge instead. No link/sync or edit-lock changes.

## [0.9.710] - 2026-10-17

### Fixed

- **Dash / Disengage:** Base Attack Action lock now shows on radial Atk count and carousel, and blocks spending Attacks (Extra Attacks from Stones still work).
- **Scarred Bar Restoration:** Safe Haven Rest pool uses the Restoration catalog (e.g. up to 7 at higher levels), not the tiny HP-heal HLR band of 2.

## [0.9.709] - 2026-10-17

### Fixed

- **CI:** Comment wording in Counterattack reach helper no longer trips the removed Martial Skills scan (`Ranged Weapons`).

## [0.9.708] - 2026-10-17

### Fixed

- **Counterattack:** Only offered when the reactor can actually reach the attacker (melee reach or equipped ranged weapon in range).
- **Invisibility:** Tokens stay ghosted on the canvas instead of Foundry-hiding completely, so allies can still target for Heal etc.
- **Dash / Disengage / Flee:** Radial info shows a loud **Lose one Attack Action** cost; Flee also flags **Escape — no way back**; copy spells out the Attack Action loss.

### Changed

- **Maximization:** Damage and Heal cards use **Roll** / **Roll Maximum** side by side — no confirm dialog.

## [0.9.707] - 2026-10-17

### Changed

- **Powers tab:** Collapse/expand-all control; group headers show counts (`Actives (4)`, …).
- **Combat Select Passives:** Always show all 6 slots with unlock badges (MR 1 / 2 / 3 / 5 / 7 / 8); locked slots labeled until Mastery Rank opens them.
- **Passive blurbs:** Available and slotted Passives use mechanics/effect summaries (Damage Reduction no longer blank at low levels).

## [0.9.706] - 2026-10-17

### Fixed

- **Add Power / Combat Passives:** Artifact-only Empowerment & Extension meta no longer appear as buyable Passives next to real Damage Reduction; excluded from Combat Available; sheet groups them under Artifact / Other.
- **Naming:** Dropped redundant “Buff” from Empowerment/Extension labels (`Armor Empowerment`, `Mobility Extension`, `Damage Reduction Extension`, …); catalog prefix `Artifact:`.
- **Power cards:** Hide empty Special star (“—”); keep +/- level controls on one row; clearer Damage Reduction L1–2 effect text.

## [0.9.705] - 2026-10-17

### Changed

- **Character Sheet Health:** After Stress retirement, the Health panel uses the full former two-column width; summary chips (total HP, active wound level, scarred), Temp HP in the header, and slightly roomier bar rows.

## [0.9.704] - 2026-10-17

### Fixed

- **Combat Select Passives:** GM-granted Passives show in Available again — union world prototype + unlinked token (and combat tokens); recognize `category` / `powerType` / `templateId: passive-*`; `slotPassive` uses the same finder. Item prepare syncs category/powerType for catalog passives.

## [0.9.703] - 2026-10-17

### Changed

- **Rolls (Chat):** GM group tool renamed from Skill Roll → **Rolls**; supports Skill, Attribute, and **Fear Check**.
- **Fear Check (R-04):** Graded Resolve k1 bands — total &lt; 8 → +2 Fear, &lt; 16 → +1 Fear, ≥ 16 → +0 Fear. No TN picker.
- **Challenge MR TNs:** Skill/Rolls difficulty uses Standard TN = `(8 × Challenge MR) − 2` (fixed old `8 × MR` display/buckets).

### Fixed

- Fear dice button removed from PC/NPC sheets (Fear value remains; checks via Rolls).
- Fear input box sizing on the character sheet header.

### Docs

- Pending rule R-04 graded Fear Check in `DESTROYED_FAITH_PENDING_RULE_CHANGES.md`.

## [0.9.702] - 2026-10-17

### Fixed

- **Passive Slots:** Unlock table aligned with Core (`passives.md`): MR1→1, MR2→2, MR3–4→3, MR5–6→4, MR7→5, MR8→6 (was wrongly capped at MR 1/2/4/6 → max 4).
- **Combat Select Passives:** Available list also accepts `category: passive` (not only `powerType`); clearer empty-state when everything is already slotted.

## [0.9.701] - 2026-10-17

### Changed

- **R-01 Damage Negation:** Half-Pool-Limit entfernt — Negation bis `min(verfügbare Punkte, eingehende Damage Dice)`, volle Pool-Negation erlaubt.
- **R-02 Maximization:** Vitality Stone Ability umbenannt (ID `vitality.damageMaximization` bleibt); gemeinsamer Vorrat für Damage- und Healing-Rolls.
- **R-03 Threatened Spellcasting:** Jeder Spell Casting Roll erhält Disadvantage innerhalb gegnerischer Melee Reach (gleicher Threat-Scan wie Threatened Ranged).
- **Critical UI:** Checkbox durch **Roll** / **Roll with Crit** ersetzt; Quellenwahl bei mehreren Crit-Quellen.
- **Fear P1.4:** Runtime Fear (Resolve k1, TN 8/12), Pool-Reduktion vor Health-Penalties, Reset nur bei Safe Haven Rest.
- **Legacy Stress:** Mechanische Stress-Pfade deaktiviert (UI versteckt; gespeicherte Daten bleiben ladbar).
- **Restoration Labels:** Melee/Ranged Scarred Bar Restoration; klarere Targeting-Fehler.
- **NPC Skills:** Pool-Vorschau neben allen Skill-Feldern inkl. Live-Update.

### Fixed

- Cleanse-Chat-Zeilen kompakter (`[−] Name | cur → new [+]`).
- Natural Special Recovery: „Skip Natural Recovery“ statt „None“.
- Damage-Negation-Dialog ohne Half-Pool-Texte.

### Docs

- `DESTROYED_FAITH_PENDING_RULE_CHANGES.md` (R-01–R-03 noch nicht in offiziellen Regelwerken).
- `DESTROYED_FAITH_V0.9.9.5_CANVAS_TEST_FIXES.md`.

## [0.9.700] - 2026-10-17

### Changed

- **Destroyed Faith Core v0.9.9.5:** Foundry-Runtime für die eingefrorenen Regelquellen unter `docs/Rules/` (inkl. Movement v0.9.9.5 vom 2026-10-16). `system.json` meldet DF Core v0.9.9.5.
- **Regeln v0.9.9.5:** Core, Actives, Active Buffs, Passives, Reactions, Artifacts und Movement. Combined- und Conditional-Passives sind nicht mehr wählbar (bestehende Items bleiben). Neu: **Fortitude**, **Special Negation** (früher Ward), Absorption mit Steinen pro Scarred Bar (max. 4 Trigger).
- **Combat / Movement:** Threat Zones, Movement Reduction, zehn Movement Powers (inkl. Teleport with Ally im Guided Path), Flee + GM-Pursuit, Token-Drag-Gate gegen Bypass von Flee/Movement Powers.
- **Damage:** Damage Transfer (Vampyr), Core-DR-Formel `ceil(Damage × (1 − DR/100))`, Special Aura, Summon Damage/Armor Auras, Damage-/Healing-Aura-Pulse am Zugende.
- **Stones:** Colorless Recovery, defensive Stone-Boni bis zum Beginn des nächsten eigenen Zuges, verdrahtete 0.9.9.5-Abilities (u. a. Movement Enhancement/Reduction, Reaction Denial, Damage Maximization).
- **Stealth / Surprise / Invisibility:** Perception-TN = Stealth Final Result; Surprise Priority ohne Initiative-Änderung; Angriff revealt Invisibility nicht (Hausregel).
- **Dauerhaft farblose Steine:** 1:1; kein Mastery-Rank-Cap auf Colorless.

### Fixed

- Token-Drag umgeht Flee / Movement-Power-Resolver nicht mehr.
- Defensive Stone-Boni enden am eigenen Turn-Start, nicht beim Spotlight-Ende.
- Damage Reduction rundet den verbleibenden Schaden (Core), nicht den Reduktionsbetrag.
- NPC Skill-Pool / Perception-Speicherung und Pool-Vorschau.

### Docs

- Runtime-Abdeckungsmatrix und Final Runtime Verification: READY FOR FOUNDRY TESTING.
- Dispel-Actives sowie Fear / Falling Damage bleiben bewusst unvollständig bzw. ausgeschlossen.

## [0.9.673] - 2026-10-14

### Changed

- **Invisibility · Attacking:** Angriff unterbricht Invisibility nicht mehr — kein Round-Reveal, kein Tracking von „revealed this round“. Beobachter nutzen normale Perception. Gewöhnliches Stealth-Hiding endet weiterhin beim Angriff.

### Fixed

- **Perception · Token-Actor wipe:** `perceptionUsedVs` auf unlinked Token-Actors wird per `unsetFlag` + Replace geleert (ActorDelta-Merge ließ leere `{}` die alten Keys stehen).

## [0.9.672] - 2026-10-14

### Fixed

- **Perception · Attempt-Flags:** `perceptionUsedVs` / Locate / Reveal werden bei Kampfende, Delete Combat und neuem Encounter zurückgesetzt — kein „Already attempted Perception…“ mehr aus dem vorigen Kampf.
- **Perception · Cancel:** Dialog schließen/Abbrechen verbraucht den einmaligen Perception-Versuch dieser Runde nicht mehr.

### Added

- **Carousel · Initiative bearbeiten:** GM klickt die Initiative-Badge → Dialog mit +/− für alle Combatants → OK ordnet das Karussell neu.
- **NPC-Bogen · Skills:** Kompakter Skill-Block (Perception / Physical / Knowledge & Craft / Social / Survival) über Blood Color & Notes; `system.skills` steuert Perception-Checks und Skill-Würfe.

## [0.9.670] - 2026-10-14

### Added

- **Invisibility · Presentation:** Status **Invisible** auf Charakterbogen/Statusleiste, Token-Icon, leicht transparente Token-Opacity (~50%), und Münz-Icon unter dem Combat-Carousel-Portrait (Tooltip mit Bonus).

## [0.9.669] - 2026-10-14

### Changed

- **Invisibility · Perception TN:** `(4 × MR) + Invisibility Bonus − (Lost Health Bars × MR) + Stealth Spent`. Passive-Bonus = Power Level. Incapacitated unterdrückt Invisibility.
- **Invisibility · Reveal:** Angriff revealt die Position für den Rest der Runde (kein Perception nötig). **Half-Evade** und **Cloak Disruption** (Move/Attack) entfernt.
- **Invisibility · Retro-Stealth:** Nach dem Perception-Wurf darf das unsichtbare Ziel Stealth-Skill-Punkte (min/Schritte = MR) ausgeben; Bonus gilt round-wide bis Rundenwechsel.
- **Invisibility · Located:** Erfolgreiche Perception lokalisiert bis zum **Ende der aktuellen Runde**.

## [0.9.668] - 2026-10-14

### Changed

- **Cleanse · Chat-UI:** Horizontal `[−] Name Stack [+]`; die Zahl ist der verbleibende Stack (nicht mehr vertikaler Stepper).
- **Cleanse · Cancel:** Erstattet Action + Power-Use für diesen Cast (AoE: einmal pro Cast-ID).
- **Cleanse · Targeting:** Nur Alliierte mit cleansbaren Specials bekommen den grünen Ring (kein sinnloses Cleanse auf „saubere“ Ziele).

## [0.9.667] - 2026-10-14

### Fixed

- **Invisibility · Perception TN:** Basis ist wieder **(8 × MR) − 2** (Regelbuch / Beispiel MR2→14), nicht mehr MR×8.
- **Invisibility · Perception pro Runde:** Attempt-Flag wird bei Rundenwechsel und am Turn-Start des Beobachters geleert — erneuter Perception-Check in Runde 2+ möglich.

## [0.9.666] - 2026-10-14

### Fixed

- **Powerliste · Effekt am Level:** Compact-Zeile zeigt Specials/Effekt der **aktuellen** Power Level-Zeile (z. B. Cleanse(5) bei L6), nicht mehr die L1-Sternchen-Zeile.

### Changed

- **Powerliste · Level-Up UX:** GM darf mehrere `+` stapeln und einmal Confirmen; `+` oben, `−` darunter (nur GM, XP-Refund); Confirm-Haken **pro Power** (zusätzlich zum Header).

## [0.9.665] - 2026-10-14

### Fixed

- **Mastery Rank manuell:** Lifetime XP setzt MR nicht mehr zwingend. Gespeicherter Rang ist maßgeblich; XP/Steine zeigen nur den Vorschlag (`↗N`). GM kann den MR-Dropdown jederzeit runter- oder hochstellen.

## [0.9.664] - 2026-10-14

### Fixed

- **Cleanse-Chat wie Heal:** Nach Zielwahl erscheint eine Chat-Karte mit **+/−** pro cleansable Special und **Apply Cleanse** (Budget `Cleanse(X)`). Liest/schreibt den Token-Battle-Actor (unlinked Tokens). Klicks über Chat-Delegation, damit die Buttons nach Re-Render nicht tot sind. Apply ohne Allokation macht **nichts** mehr (kein greedy Auto-Distribute); Apply bleibt disabled bis mindestens 1 Punkt verteilt ist.

## [0.9.663] - 2026-10-14

### Changed

- **Minor Expressions · Tiers:** Schwellen an die aktuelle Attributskala angepasst (legacy 4/8/12/16/20 → **2/4/6/8/10**; Mindest-Attribut **2**).

### Added

- **Minor Expressions · Hover:** Tooltip zeigt denselben Inhalt wie der Chat-Post inkl. Uses und Hinweis auf **Use (post to chat)**.
- **Minor Expressions · Menü:** Mastery-Scene-Control **Minor Expressions** öffnet/zeigt die schwebende Bar (Spieler).

## [0.9.662] - 2026-10-14

### Fixed

- **Combat-Karussell Resize:** Zieher rechts unten robuster (größere Hit-Area, Delegation am App-Root, Drag überlebt Re-Renders, Refresh pausiert während Drag).
- **Combat-Karussell Next Turn:** Layer/Hover-Diebstahl behoben — kein `translateY` unter das Portrait, höhere z-index, `overflow: visible`, Foundry-`data-tooltip` durch `title` ersetzt, Refresh pausiert während Button-Druck.
- **Stone-Runde · Confirm-Chat:** Nach Confirm erscheint sofort die persönliche Stone-/Natural-Recovery-Karte (nicht erst am Rundenende).

## [0.9.661] - 2026-10-14

### Fixed

- **Stone-Runde · Natural Recovery Auto:** Spieler mit **genau einem** negativen Diminishing Special brauchen nicht zu klicken — Plan wird automatisch gesetzt (nicht für NPCs). Regenbogen-Rahmen + Banner im Stone-Dialog; Chat zeigt „−X auto (only one Special)“.
- **Stone-Runde · Summary:** Wenn der letzte PC bestätigt, Runden-Chat mit Stones **und** Natural Recovery (inkl. Auto). Am Rundenende werden offene Single-Effekt-Pläne nachgezogen.
- **Damage / Tick:** Passive-Cleanse und Cleanse Maintenance nennen die Passive-/Buff-Quelle in den Übersichtzeilen.

## [0.9.660] - 2026-10-14

### Fixed

- **Scarred-Buttons trotz sichtbarer Scarred Bars:** Heal las Scarred über `getActionEconomyActor` (oft World-Prototype). Carousel/Sheet zeigen den Token-Actor — bei unlinked Tokens wirkte das Ziel „ohne Scarred“. Scarred-Zählung und HP/Scarred-Apply nutzen jetzt den angezielten Battle-Actor.

## [0.9.659] - 2026-10-14

### Fixed

- **Heal immer per Knopf:** Nie mehr stilles Auto-Würfeln. Chat-Karte mit Scarred-Buttons (0…N) und/oder **Roll heal Xd8** — Klick würfelt sichtbar in Foundry und wendet danach HP an.
- **Scarred-Buttons auch wenn Pool leer:** Buttons bleiben sichtbar, Ausgaben über dem Rest-Pool sind grau/`disabled` bis Safe Haven Rest (Pool-Reset).
- **Heal-HP auf offene Bars:** Würfelheilung füllt offene Health Levels (nicht Scarred bei 0 HP); kein „0 short of max“ mehr, wenn die aktive Bar voll war und tiefere Bars noch Raum haben.

## [0.9.658] - 2026-10-14

### Fixed

- **Heal → Scarred zuerst:** Wenn das Heal Health Level Recovery hat und das Ziel Scarred Bars hat, kommt **vor** dem HP-Heal eine Chat-Auswahl (0…N, max. 4). Pool pro Power / Safe Haven Rest auf dem Heiler; Reset bei Safe Haven Rest. Danach erst HP-Heal (und ggf. Cleanse).
- **Heal sichtbar per Klick:** Buttons zeigen den kommenden Würfelpool (z. B. `10d8`); nach dem Klick erscheint auf derselben Chat-Karte die geheilte HP-Zahl (groß) plus Scarred-Recovery und eine Notification.

## [0.9.657] - 2026-10-14

### Fixed

- **Passive: Invisibility:** Klarere Power-Beschreibung (Hover/Effekttext). Bonus und Sense-Blocking greifen **automatisch**, sobald die Passive auf dem Actor liegt (Kampfstart-Sync, Level-Up, Create). Perception-TN / Target Denial / Half-Evade / Cloak Disruption nutzen den Live-Bonus — kein manuelles Flag mehr nötig.

## [0.9.656] - 2026-10-14

### Fixed

- **Heal/Cleanse Targeting:** Wie Angriffszielen — **grüne Reichweiten-Area** (Hex), **grüne Ringe** um heilkare Ziele, Klick per Hit-Pad wendet Heal/Cleanse an. Keine Aim-Linie mehr. Funktioniert auch außerhalb des Kampfs; fehlende Artifact-Range kommt aus dem Katalog-Template.

## [0.9.655] - 2026-10-14

### Added

- **Cleanse Actives (Single/AoE):** Wie Heal — Ally/Self-Targeting (grün), kein Trefferwurf/Damage-Dialog/Reactions. Nach dem Ziel erscheint eine Chat-Karte mit `Cleanse(X)`: per +/− frei auf cleansable Specials verteilen, dann Apply. Unused Cleanse geht verloren. Heal+Cleanse (Mixed) heilt zuerst und postet danach denselben Cleanse-Prompt.

### Fixed

- **Artifact-Heals (Moonlight Mending u. a.):** Werden nicht mehr als feindlicher Angriff (rot) gezielt. Radial erkennt Heal über `powerTemplateId` / Effekttext, setzt grünes Ally-Targeting und würfelt die Katalog-Heilwürfel (z. B. 10d8 / 25d8 / 40d8).

## [0.9.654] - 2026-10-14

### Fixed

- **Heal Actives (Single/AoE):** Kein Damage-Dialog und kein Trefferwurf mehr. Ally/Self-Targeting (grün), Heilwürfel auf die aktuelle Health Bar, Blight-Reduktion, Chat-Ergebnis. Ab Power-Level 4 bei Scarred Bars: Chat-Nachfrage, ob Health Level / Scarred wiederhergestellt werden sollen. Keine Evade-Reactions.

## [0.9.653] - 2026-10-13

### Added

- **Combat Snapshot Export/Import:** GM kann den kompletten Kampfstand (Initiative, HP/Stress, Specials, Stones, RoundState, Token-Positionen) als JSON speichern und auf derselben Scene wiederherstellen. Buttons am Combat-Carousel (Download/Upload neben dem Settings-Zahnrad).

## [0.9.652] - 2026-10-13

### Fixed

- **Special Decay einheitlich + Chat:** Tick/Recovery/Decay meldet jetzt jedes Decay (`X → X−1` bzw. ended) als Liste im Chat. Ohne aktiven GM wendet der Actor-Owner den Tick an (vorher blieb Decay aus).
- **Ward im Schadensdialog:** Passive/Stone Ward erscheint auf der Damage-Card und als Roll-Note (`Ward −X: Special(n) → …` / fully blocked), statt still im Hintergrund.
- **Stone-Round-Summary:** Wenn alle Stone Powers bestätigt sind, postet der Chat eine Runden-Zusammenfassung wer welche Stones verteilt hat.

## [0.9.651] - 2026-10-13

### Fixed

- **Passive: Damage auf allen Schadenwürfen:** Unconditional `damageRider.flat` (Killing Intent / Passive: Damage) zählt jetzt in den Schadensdialog und in `totalDamage` — bei Waffen, Spells und Artifacts. Vorher wurde nur das Legacy-Feld `rollDice.damage` gelesen und der gewürfelte Passive-Anteil gar nicht addiert.

## [0.9.650] - 2026-10-13

### Fixed

- **Reaction-Chat-Hover:** Hover auf den Reaction-Buttons zeigt jetzt den **Effekt**/die Beschreibung (nicht mehr den Namen noch einmal). Bei Evade-Reaktionen, die den Treffer verhindern würden, steht das zusätzlich am Ende.

## [0.9.649] - 2026-10-13

### Fixed

- **NSC-Schadensbalken nur für den GM:** Im Combat-Carousel sehen Spieler bei NSCs keine Health Bars mehr (weder Füllstand noch Zahlen/Scarred). Vorher wurden nur die Zahlen bei feindlichen NSCs versteckt, die Balken blieben sichtbar. PCs bleiben für alle sichtbar; der GM sieht weiterhin alles.

## [0.9.648] - 2026-10-13

### Fixed

- **Schaden Keep/Reroll für den GM:** Wenn ein Spieler den Schaden gewürfelt hat, waren Keep/Reroll (und Mark-Spend) oft nur auf dem Würfel-Client aktiv. Der GM kann die Buttons jetzt immer bedienen; die Entscheidung geht per Socket an den wartenden Spieler-Client, damit der Schadenfluss dort weiterläuft.

## [0.9.647] - 2026-10-13

### Added

- **Carousel: Combatants hinzufügen/entfernen (GM):** Pro Portrait ein **User-minus**-Button entfernt den Combatant aus Kampf und Carousel (Token bleibt auf der Szene, Bestätigung vorher). Rechts der **User-plus**-Button öffnet einen Picker für Szene-Token, die noch nicht im Kampf sind — PCs und NPCs, auch mitten im Kampf.

## [0.9.646] - 2026-10-13

### Fixed

- **Breath Weapon Reichweite im Charakterbogen:** Breath-Zeilen zeigen jetzt überall (Artefakt-Bogen, Item-Info, kompilierte Progression) **Range Self · Cone 6/10/14 m** statt der Katalog-Rohwerte bzw. leerer/„undefined“-Reichweite. Artefakt-Fähigkeiten im Bogen und im Info-Dialog bekommen generell eine Reichweite/AoE/Dauer-Zeile.
- **Breath-/AoE-Zielbestätigung als echtes Fenster:** Das blau-rote Konstrukt oben links ist durch ein normales, zentriertes, verschiebbares Foundry-Fenster („… — Ziele bestätigen“) ersetzt. Es erscheint beim ausführenden Spieler, nicht nur beim DM.
- **Dive for Cover gehört dem Besitzer/DM:** Bei AoE wird die Frage „zur Seite springen?“ nicht mehr dem angreifenden Spieler für fremde NSCs gestellt. Entscheider ist der DM für NSCs, der jeweilige (verbundene) Spieler für seinen eigenen Charakter; die Anfrage läuft per Socket an den richtigen Client (90 s Timeout, Standard: kein Dive). Der angreifende Spieler sieht nur einen Hinweis, dass gewartet wird.

## [0.9.645] - 2026-10-13

### Added

- **Minor-Expressions-Leiste (Spieler):** Schwebendes, verschiebbares und ein-/ausklappbares Panel (wie „Wichtige NSCs“) mit den im Charakterbogen gewählten Minor Expressions des eigenen Charakters. Hover zeigt Name, Tier, Tagline, aktuellen Tier-Text und ggf. Einschränkungen. **Einsetzen** postet eine Chat-Karte und zählt den Einsatz; Budget **Mastery Rank × 2** pro Safe-Haven-Rast (Reset bei der Rast), Rücknahme-Button, Shortcut zum Bogen. Position/Einklappen pro Client gespeichert; per Client-Setting ausblendbar. Nur für Spieler (zugewiesener Charakter, sonst erster eigener).

## [0.9.644] - 2026-10-13

### Added

- **GM-Override im Stone-Powers-Dialog:** Der GM sieht an jedem Pool (Attribute + permanente Colorless) immer ein gelbes **−/+** mit `GM x/y`. **−** nimmt einen Ready-Stein weg, **+** gibt einen zurück — unabhängig von Stone Recovery, begrenzt auf 0 … (Max − Sustained − Sealed/Burned). Schreibt ledger-bewusst (`setStonePool`/`setCombatPoolCurrent`), spiegelt auf World- und Token-Kopien.

## [0.9.643] - 2026-10-13

### Changed

- **Carousel-Klicks:** Klick auf das **Portrait** öffnet den Charakterbogen (Einzelklick, nicht mehr nur Doppelklick); Klick auf den **Namen** öffnet für Spieler den Stone-Powers-Dialog ihres eigenen Charakters (GM: Force-Dialog). Fremde Charaktere: Hinweis statt stiller Ignoranz.
- **Stone Powers expliziter Open robust:** Eine hängende/schließende Dialog-Instanz schluckt den Klick nicht mehr — bei explizitem Öffnen wird kurz gewartet und frisch geöffnet.

## [0.9.642] - 2026-10-13

### Fixed

- **Stone Recovery nur noch positiv:** **−** nimmt nur eine eigene **+**-Zuteilung zurück, nie unter 0 — die Recovery markiert keine Steine mehr als ausgegeben. Jeder Pool mit Kapazität zeigt weiterhin **+**/**−**.
- **Steine werden im Kampf nicht mehr aufgefüllt:** Das Combat-Ledger (`stoneCombatReady`) gilt jetzt für den ganzen Encounter inkl. Vorbereitungsphase (Runde 0). Jede Ausgabe wird dort erfasst; `combatStart`-Hook, Setup-Resume, Runde-1-Prompt, Dialog-Öffnen (`alignStonePoolsToAuditReady`), Audit-Sync und `prepareBaseData` füllen Pools nicht mehr auf, sobald ein Ledger für den Kampf existiert. Einziger beabsichtigter Voll-Refill: expliziter Encounter-Start (`beginEncounter`, `force`).

## [0.9.641] - 2026-10-13

### Fixed

- **Stone Recovery +/− zurück:** Jeder Pool mit Kapazität zeigt in der Recovery wieder **+** und **−**. **+** holt einen ausgegebenen Stein zurück (Mastery-Rank-Budget), **−** markiert einen Stein als ausgegeben, wenn der Pool fälschlich voll angezeigt wird (manuelle Korrektur, kostet kein Budget). Confirm blockiert nie.
- **Ledger hebt nie an:** `stoneCombatReady` wird beim Öffnen auf die niedrigste echte Kopie abgeglichen und spiegelt nur nach unten — ausgegebene Steine können nicht mehr durch eine volle Kopie zurückkommen.

## [0.9.640] - 2026-10-13

### Added

- **GM Power ersetzen:** Am Charakterbogen (Powers-Liste und Creation) zeigt der GM pro Power einen Swap-Button. Katalog-Picker nur gleiche Kategorie und gleiches Level; Flags `startingPower` / `gmGranted` / `xpPurchased` und `minLevel` bleiben erhalten — **0 XP**. Artifact-/Echo-Grants sind ausgeschlossen.

## [0.9.639] - 2026-10-13

### Fixed

- **Elorian Stride (Boots):** Stufe-3-Slot ist wieder **Crit Support** (Katalog Stone Function für `agility.crit`, Rank 2/3/4 bei Artefakt 3/6/9) — kein Authored „Elorian Focus“ mehr. Im Node Editor editierbar.
- **Lor-Keth's Staff:** Giant Shock Strike bleibt Katalog **Challenge** (Start PP 6); Ancestral Guard = **Reaction: Armor**; Ignore Armor bleibt Stone Support. Seed-Version 55, damit „Refresh Artifact Library“ bestehende Authored-Kopien neu baut.

## [0.9.638] - 2026-10-13

### Fixed

- **CI / Import-Cycle:** `stone-pool-sync` liest `STONE_POOL_ATTRIBUTE_KEYS` nicht mehr beim Modul-Init aus `action-economy` (Vitest/Release-Fail nach dem Combat-Ledger).

## [0.9.637] - 2026-10-13

### Fixed

- **Spent Stones bleiben weg:** Pro Charakter speichert `stoneCombatReady` die verbleibenden Ready-Stones pro Kampf. Available/Spend/Round-2 lesen diesen Ledger (nie mehr eine volle World/Token-Kopie). Beim Dialog-Open werden alle Kopien auf den Ledger zurückgespiegelt. Mid-Combat-Sync füllt nicht auf — nur Stone Recovery (Mastery Rank).
- **prepareBaseData-Refill:** Unlinked Token-Actors wurden im Kampf nicht erkannt (`actorId`-Mismatch) und haben ausgegebene `0`-Pools wieder voll gemacht — das ist weg.

## [0.9.636] - 2026-10-13

### Fixed

- **Stone Recovery blockiert nicht mehr:** Confirm geht mit jeder Zuweisung (auch 0 / weniger als Mastery Rank). Ungenutzte Recovery-Punkte verfallen. Kein „assign N more stones first“-Gate mehr.

## [0.9.635] - 2026-10-13

### Fixed

- **NPC Stress-Dropdown:** Foundry-`data-tooltip`-Overlay hat das Stress-`<select>` blockiert. Jetzt `title` statt Tooltip, sofortiges Persist (wie Specials), und Option **— (0)** zum Abschalten.

## [0.9.634] - 2026-10-13

### Fixed

- **Stone Recovery zurück:** Available Stones folgen wieder dem echten `pool.current` (ausgegeben bleibt ausgegeben). Align füllt im Kampf nicht mehr alles auf. Ab Runde 2 greift Stone Recovery mit **Mastery Rank** Steinen (Lifetime-XP-MR).

## [0.9.633] - 2026-10-13

### Changed

- **Lor-Keth's Staff:** Keine Authored-Powers mehr. Giant Shock Strike = Katalog `Melee Damage T5` mit **Challenge**; Ancestor Guard = **Reaction: Armor**; Ignore Armor bleibt Stone Support. Im Node Editor editierbar. World-Setting „Rebuild Artifact Trees“ anwerfen, damit bestehende Stäbe neu gebaut werden.

## [0.9.632] - 2026-10-13

### Fixed

- **Waffe sichtbar:** Schadenkarte und Hit-Preview zeigen den Waffennamen (`7d8 — Lor-Keth's Staff` statt nur `Waffe: 0`/`Xd8 Waffe`). Casting zeigt `0 — Casting` und **Spell Focus: +Nd8 — Staff-Name**.
- **Spell Focus vs. Staff Damage:** Nur reine Focus-Artefakte (Staff of the Dark) setzen WD auf 0. Hybrid-Stäbe mit Staff Damage behalten ihren Waffenschaden.

## [0.9.631] - 2026-10-13

### Added

- **XP neu berechnen:** GM-Menü am Charakterbogen berechnet verfügbare XP aus dem aktuellen Build (Attribute, Skills, Powers, Artefakte) und schreibt die Pools neu.

### Fixed

- **Header-XP:** Zeigt nur noch die frei verteilbaren XP (Regular + Free zusammen), ohne `(★…)`-Klammer.
- **Power-Investition bei Recalc:** XP-gekaufte Powers zählen die volle Leiter; Creation/GM/Startfähigkeit nur Upgrades; Artifact-Grants 0.

## [0.9.630] - 2026-10-13

### Fixed

- **CI / Release-Tag:** Action-Economy-Mocks in Combat-Tests liefern wieder `STONE_POOL_ATTRIBUTE_KEYS` (via `importOriginal`), damit `stone-ready` → `stone-pool-sync` unter Vitest lädt und der Release-Workflow den Tag durchbringt.

## [0.9.629] - 2026-10-13

### Added

- **GM Add Power — Startfähigkeit:** Zweites Häkchen ersetzt eine gelöschte Creation-Power (Active Rank 2 / Defensive Rank 4, 0 XP, Flag `startingPower`). Kein Doppel-XP beim späteren Löschen.

## [0.9.628] - 2026-10-13

### Added

- **GM Add Power:** Häkchen „Als GM vergeben (keine XP abziehen)“ — Power ohne Abzug, Flag `gmGranted`.

### Fixed

- **Power löschen erstattet XP:** Gekaufte Powers bekommen die volle Kaufleiter zurück; Creation-Powers nur Upgrades; GM-Grants nur bezahlte Upgrades. Confirm zeigt den Refund.

## [0.9.627] - 2026-10-13

### Fixed

- **Available Stones = Stone-Übersicht:** Komplett neue Quelle `stone-ready.ts`. Gems und Spendable sind exakt Audit „Erwartet Ready“: Lifetime-Zuweisung − Sealed − Burned − max(Sustained, Summon/Familiar). Kein Attribute÷8, kein `pool.current`, keine Artifact-Ghost-Bindings. Beim Öffnen werden Pools einmal an diese Zahl angeglichen.

## [0.9.626] - 2026-10-13

### Fixed

- **Stone Powers ✕ bleibt zu:** Schließen setzt eine Session-Sperre gegen Auto-Reopen (Encounter-Resume); Header-✕ dismissed synchron; schließende Instanz zählt als „busy“. Explizite Öffnung (Bogen/Carousel) hebt die Sperre.
- **Available Stones = Audit Ready:** Spendable nutzt Economy-Actor + Lifetime-Zuweisung (nicht stale ÷8). Kein Sync mehr bei jedem Re-Render (das hat Scroll nach oben und Reopen ausgelöst). Console: `Mastery Stones | Available snapshot` / `dismiss` / `gate`.

## [0.9.625] - 2026-10-13

### Fixed

- **Available Stones = Ready:** Spendable zählt `current` als Ready und zieht Sustained nicht noch einmal ab. Sync füllt Ready auch bei Summon-Holds auf `max − sustained − sealed − burned`. Audit Ready/Sync aktualisiert ein offenes Stone-Powers-Fenster.
- **Stone Powers ✕:** Schließen markiert den Encounter-Prompt synchron als dismissed (inkl. Cooldown), verhindert ein zweites Fenster während `_onClose`, und stoppt damit die Sofort-Wiederöffnung.

## [0.9.624] - 2026-10-13

### Added

- **GM Stone-Übersicht:** Im Drei-Punkte-Menü des Charakterbogens — Lifetime-Leiste, Pool-Lage (Ready/Sealed/Burned/Sustained), Summon-/Familiar-Holds, Sync und Ready-Aktionen. Dieselbe Berechnungsquelle wie Stone Powers.

### Fixed

- **Safe Haven Rest / Ready:** Summon- und Familiar-Steine bleiben als Sustained erhalten (nicht mehr mit Sealed/Burned weggewischt). „Steine entblocken“ bleibt der harte Reset inkl. Summon-Sustained.

## [0.9.623] - 2026-10-13

### Fixed

- **Lifetime XP = Nach Ausgabe:** Die Lifetime-Anzeige und Stone-Milestones nutzen denselben Wert wie die XP-Tabelle in den Game Settings (Netto Build-Wert + alle übrig XP), nicht mehr Grant-/History-Zähler. Behebt abweichende Zahlen (z. B. 137 vs. 150) und abgeschnittene Track-Zuweisungen (INT×3 → nur 2 im Pool).
- **Stone Powers schließen:** Extra „Close window“-Button und Timeouts beim Schließen, falls Confirm/Combat-Hooks hängen.

## [0.9.622] - 2026-10-13

### Fixed

- **140er-Stein / Lifetime XP:** Ein veraltetes `progression.lifetimeXp` (z. B. 120 nach Migration) hat die Freischaltung blockiert, obwohl `totalEarned` / spent+unspent schon 150+ waren. Lifetime für Steine ist jetzt max(stored, earned, spent+unspent); Sheet schreibt den Wert nach.

## [0.9.621] - 2026-10-13

### Fixed

- **Stone Powers / Token-Delta:** Unlinked Token-Actors ohne `progression` haben Pools weiter aus Attribute÷8 berechnet (Might=3, Vit/Agi=1, Resolve „below 8“), obwohl die Lifetime-Leiste auf dem World-Actor korrekt war. prepareBaseData, Sync und Dialog mergen jetzt die World-Progression; Caps folgen exakt der Zuweisung. Standard-Hinweis ist „no Stones assigned…“.

## [0.9.620] - 2026-10-13

### Fixed

- **Stone Powers / Lifetime-Zuweisung:** Pool-Größe kommt aus der XP-Leiste (`stoneSlotOrder` + Assignments), nicht mehr aus Attribute÷8. Anzeige und Caps syncen beim Öffnen. Leere Pools sagen „no Stones assigned…“ statt „Attribute below 8“. Der 140er-Slot nutzt dieselbe Lifetime-XP-Quelle wie die Anzeige (150 EP → zuweisbar).

## [0.9.619] - 2026-10-13

### Fixed

- **Sealed Stones / Safe Haven:** Ready-Sync trifft World-Actor **und** unlinked Token-Actors; `stonePools` wird als Ganzes ersetzt. Steine entblocken räumt auch Word-of-Recall-Marks und `stoneUsage`. Sealed darf nach Rest/Unblock nicht mehr am Token hängen bleiben.
- **Stone-Milestones:** Freischaltung folgt Lifetime-XP (spent + unspent), nicht nur dem gespeicherten `progression.lifetimeXp`. Bei 150 EP ist der 140er-Stein sichtbar/zuweisbar; XP-Grants bootstrappen fehlendes Lifetime-XP.

## [0.9.618] - 2026-10-13

### Fixed

- **Steine entblocken:** Stellt Ready-Pools über echte Caps wieder her (v0.9.9-Zuweisung), nicht über ein steckengebliebenes `max: 0`. Löscht auch `stoneUsage`. Stone Powers zeigt klarere Gründe statt irreführendem „spent this round“ (sealed / pool empty).

## [0.9.617] - 2026-10-13

### Fixed

- **Safe Haven Rest / Sealed Stones:** Stone-Pools werden über eine feste Key-Liste freigegeben (Foundry-DataModel: `Object.keys` war oft leer → Sealed blieb hängen). Zusätzlich werden `sustained` geleert und die Pool-Cap defensiv aus Zuweisung/`max` gelesen. Chat-Hinweis zeigt Vitality Sealed→Ready nach dem Rest.

## [0.9.616] - 2026-10-13

### Fixed

- **Safe Haven Rest / Remove Scar:** Sealed Vitality Stones (Remove Scar, Rituals) werden wieder freigegeben und der Ready-Pool korrekt aufgefüllt. Caps folgen v0.9.9-Zuweisung (nicht mehr nur `floor(Attribut/8)`); `sealed`/`burned`/`current` werden hart geschrieben.

## [0.9.615] - 2026-10-12

### Fixed

- **Tail Sweep / Weapon AoE Push & Pull:** Optional Specials (Push/Pull 2/6/10 m) werden zur Laufzeit in den Combat-Snapshot injiziert, damit nach dem Treffer der Forced-Move-Picker erscheint (nicht nur auf dem Print-Text).

## [0.9.614] - 2026-10-12

### Fixed

- **Push / Pull:** Nach Angriffs-Schaden öffnet sich die Zielwahl auf dem Canvas (gelbe legale Zellen, Mauer-Block, Esc/RMB skip). Dual-Axis-Powers fragen Push oder Pull. Gilt für Hits, deferred Apply und AoE-Secondaries (nicht nur Counter Damage).

## [0.9.613] - 2026-10-12

### Fixed

- **Staff of the Dark / Spell Focus:** Bonus fließt wieder in Spell-Schaden (Typ `spellFocus`; Legacy-`minorFeature`-Zeilen werden erkannt). Focus wird nach der Raise-Formel addiert und in der Damage-Card als `Spell Focus: +Xd8` angezeigt. `Waffe: 0` bei Casting bleibt korrekt.

## [0.9.612] - 2026-10-12

### Fixed

- **Martial Damage:** Turn-Boni (Martial Damage, Evade, Armor, …) werden nicht mehr beim Initiative-Sync oder Round-Advance gelöscht, bevor der Charakter seinen Turn hatte.
- **Damage Card:** Vorschau zeigt Martial Damage (`Xd8`); der Bonus wird nach dem ersten Martial-Damage-Roll verbraucht.

## [0.9.611] - 2026-10-12

### Changed

- **Split Attack:** Teilt nur noch Accuracy (Attack-/Casting-Pool). Jeder erfolgreiche Strike verursacht **vollen** Weapon- + Power-Schaden (keine Schadenshalbierung mehr). Regeltexte und Katalog angepasst.

## [0.9.610] - 2026-10-12

### Fixed

- **Base Weapon Damage:** Body-Armor (z. B. Serpent Scales) zählt nicht mehr als Angriffswaffe mit Fallback 1d8; die echte Mainhand (z. B. 8d8) wird genutzt.
- **Martial Damage:** Bonus behält den höchsten Rank (3 Stones = Rank 2 = +4d8) statt Ränge zu stapeln.
- **Stone Powers Dialog:** GM-Tools (Reopen Passives / Reset Stone Assignments / Reopen Initiative) sitzen in der Fenster-Headerzeile.

## [0.9.609] - 2026-10-12

### Fixed

- **Weapon resolve:** Leeres / provisional Weapon Set fällt nicht mehr auf Unarmed 1d8 und blockiert keine gebundenen Artifacts; Legacy-Unarmed im Set wird übersprungen.

## [0.9.608] - 2026-10-12

### Fixed

- **Split Attack:** Base Weapon folgt dem aktiven Weapon Set (z. B. Claws/Tails 6d8 statt stale 1d8). Strike 2 erscheint erst nach vollständigem Strike 1; Chat-Karten tragen klar **Strike N of 2**.

## [0.9.607] - 2026-10-12

### Fixed

- **Stone Powers Dialog:** Convert und Initiative Boost sind optional. Nach dem Initiative-Wurf kann **Confirm Stone Assignment** ohne Convert/Boost; offene Schritte werden übersprungen. Convert-Zähler startet bei 0; Stones lassen sich schon vor Convert zuweisen.

## [0.9.606] - 2026-10-12

### Fixed

- **Stone Powers Dialog:** Available Stones bleiben in Boost/Exchange sichtbar; die Initiative-Zeile hat wieder korrektes Layout (fehlender CSS-Selektor); Labels sind klar **Initiative Boost** / **Initiative** statt nummeriertem „Exchange“.

## [0.9.605] - 2026-09-28

### Fixed

- **Remove Scar:** Vitality Stones werden wieder **Sealed** (nicht Exhausted). `sealed`/`burned` stehen im Actor-Template; `prepareBaseData` hält sie aus dem Ready-Pool. Stone-Dialog Klick/Drop nutzen den Daily-Reset-Zähler statt Wave `:0`, damit T1 nicht jede Runde erneut geht (Kosten 1 → 2 → 4 → 8 bis Safe Haven).

## [0.9.604] - 2026-09-27

### Fixed

- **Temp HP nach Kampf:** Shutdown / `deleteCombat` nullt Temporary HP und sourced Pools auch dann, wenn Combatants schon weg sind (World-Actor-Scan). Rest-Temp-HP stapelt sich nicht mehr mit dem nächsten Temporary-HP-Stone (z. B. 20 + 80 → 100).
- **Combat-Karussell Next:** Das Next-Badge sitzt mittig auf dem runden Porträt.
- **Guard im Damage Result:** Guard erscheint getrennt von Rüstung in Chips und Breakdown (`Raw → Armor → Guard +X → …`).
- **Reaction Window:** Ohne sinnvolle Reaction (Miss + nur Evade, keine eligible Powers) kommt keine Karte mehr.

## [0.9.603] - 2026-09-27

### Fixed

- **Combat-Karussell Resize:** Der Drag-Handle unten rechts setzt Breite und Höhe wieder durch; die User-Größe wurde vorher von `max-height: none !important` überschrieben.
- **Aktueller Zug:** Die Markierung folgt `combat.turns[combat.turn]` statt einer abweichenden Combatant-Liste.
- **HP-Balken:** Die Balken laufen nicht mehr über die Card-Breite hinaus.

### Changed

- **Disposition:** PC-Cards nutzen blaue, NPC-Cards rote Rahmen statt immer Rot.
- **Weapon Sets:** Der 1/2-Toggle am Karussell-Card ist entfernt; Weapon Sets bleiben im Sheet.

## [0.9.602] - 2026-09-27

### Changed

- **Combat-Karussell:** Disposition-Farben, Next-Turn-Markierung, Rich Tooltips und ein Einstellungs-Zahnrad (Client). Hostile-NPCs zeigen keine genauen HP-/Stress-Zahlen mehr.
- **Movement:** Guided Move erlaubt Teilschritte mit Restmetern; das Karussell zeigt übrige Movement-Actions, Speed und Safe/Slip-Badges. Weapon-Set 1/2 sitzt am eigenen Card.
- **GM-Vitals:** Health-, Stress- und Temp-HP lassen sich am Karussell direkt setzen; Scarred-Bars können wieder gefüllt werden.
- **Power-Favoriten:** Bis zu sechs Powers per Stern auf dem Sheet pinnen; Icons unter dem eigenen Karussell-Card starten sie. Rechtsklick entfernt den Pin.

## [0.9.601] - 2026-09-27

### Changed

- **Effekt-Tokens:** Ruin zeigt die Effekt-Münze im Karussell, auf der Effektfläche und an den Status-Icons auf der Karte. Geladen wird die kleine Kopie (128 px). Die große Münze bleibt auf der Effektfläche.

## [0.9.600] - 2026-09-27

### Fixed

- **Reroll als GM:** Der Reroll-Button im Chat ist für Spieler und kostet weiter 1 Reroll Point, für den eigenen Wurf oder um einen GM-Wurf neu würfeln zu lassen. Drückt der GM selbst, wird neu gewürfelt, ohne Punkte abzuziehen. Die Meldung „No Reroll Points on a character you play.“ kommt dabei nicht mehr.

## [0.9.599] - 2026-09-27

### Changed

- **Effekt-Tokens:** Root, Corrode, Challenge und Mark zeigen die Effekt-Münze im Karussell und an den Status-Icons auf der Karte. Geladen wird eine kleine Kopie (128 px, etwa 40 KB). Die große Münze bleibt auf der Effektfläche. Effekte ohne Münze bleiben bei den bisherigen Icons. Das Hover mit Name und Wert bleibt.

## [0.9.598] - 2026-09-27

### Fixed

- **Preparation:** Initiative Boost läuft vor dem Initiative Exchange. Die daraus gekauften Initiative Colorless Stones sind sofort Ready und können in derselben Preparation Phase auf Stone Abilities gelegt werden. Ein erneutes Öffnen kauft sie nicht noch einmal. Nach dem Bestätigen der Zuweisung ist die Runde gesperrt.

## [0.9.597] - 2026-09-26

### Fixed

- **Healing und Stress Healing:** Der Wurf schreibt die Punkte auf die aktuelle Lebens- bzw. Stressleiste des Tokens im Kampf. Vorher blieb der Bogen unverändert, obwohl der Chat „0 wiederhergestellt“ meldete.

## [0.9.596] - 2026-09-26

### Changed

- **Stone-Zuweisung:** Steine legen nur den Plan fest. „Confirm Stone Assignment“ zahlt sie einmal, löst automatische Powers aus und öffnet danach die nötigen Zielwahl-Dialoge. Danach bleibt die Runde nur noch zur Ansicht. Ein offener Heilungs- oder Bewegungsdialog geht beim Schließen nicht verloren und wird nicht doppelt bezahlt.
- **Healing und Stress Healing:** Nach dem Bestätigen wählt man ein legales Ziel (sich selbst oder einen Verbündeten in Reichweite), würfelt den jeweiligen Pool und heilt nur die fehlenden Punkte der aktuellen Leiste. Der Chat nennt Quelle, Ziel, Wurf und tatsächlich wiederhergestellte Punkte.
- **Safe Movement:** Ersetzt die normale Movement dieser Aktion (4/8/12/16 m), kostet keine Attack Action und keine Reaction und löst keine bewegungsabhängigen Reactions aus. Zusätzliche Movement aus einer anderen Regel bleibt erhalten.
- **Slip:** 4/8/12/16 m. Wird beim Bestätigen nur scharf geschaltet. Wenn ein gegnerischer Angriff verfehlt, darf man einmal bis zum nächsten eigenen Zug ausweichen, ohne die normale Movement zu verbrauchen. Ein Ablehnen lässt die Gelegenheit für den nächsten Fehlschlag bestehen.

## [0.9.595] - 2026-09-26

### Changed

- **Token-Status:** Die kleinen Icons links oben am Actor-Token zeigen für Sundered, Slow, Expose, Hex und Blight dieselbe Effekt-Münze wie das Karussell. Bereits gesetzte Effekte tauschen das alte Bild beim Laden der Szene. Andere Specials bleiben bei den bisherigen Icons.

## [0.9.594] - 2026-09-26

### Changed

- **Manöver:** Basic Attack und Grapple (samt Escape und Release) sitzen im blauen MAN.-Segment. Der Angriffsring bleibt für Powers. Beide kosten weiter eine Attack Action.
- **Rending Spiral:** Entspricht Melee AoE Attack + Lacerate. Getroffen wird mit dem aktuellen Claw-/Tail-Waffenschaden, ohne extra Würfel. Rending Spiral I legt Lacerate(5), II Lacerate(7), III Lacerate(10).

## [0.9.593] - 2026-09-26

### Fixed

- **NSC-Token:** Ein gesetztes Token-Bild auf einem unlinked NSC wird auf dem Token selbst gespeichert und auf alle Kopien dieses NSC übertragen. Ein neues Porträt überschreibt ein bewusst gesetztes Token nicht.

### Changed

- **Effekt-Tokens im Karussell:** Sundered, Slow, Expose, Hex und Blight zeigen die Effekt-Münze statt des einfachen Icons. Geladen wird eine kleine Kopie (128 px, etwa 40 KB), nicht die große Token-Datei. Effekte ohne Münze bleiben bei den bisherigen Icons. Das Hover mit Name und Wert bleibt.

## [0.9.592] - 2026-09-26

### Fixed

- **Token-Bild:** Ein neues Porträt überschreibt das Token, solange das Token noch das alte Porträt oder die Standard-Silhouette zeigt. Ein gesetztes Token-Bild wird gespeichert und auf Tokens auf der Karte übertragen, die noch das alte Bild zeigen.

## [0.9.591] - 2026-09-26

### Fixed

- **Persistente Spell-Zonen:** Jede Zone behält ihr eigenes Casting-Ergebnis, die Power und die Dauer. Eine zweite Zone desselben Casters überschreibt die erste nicht. Eine Zone ohne gespeicherten Mittelpunkt durchsucht die Szene nicht.
- **Mastery Rank:** Lifetime XP ist die einzige mechanische Mastery Rank. Ein abweichend gespeicherter Rang gilt nicht für Keep, Spell Base TN, Stone-Caps oder Buff-Dauer.

## [0.9.590] - 2026-09-26

### Changed

- **DF Core v0.9.9.1:** Foundry setzt das Regelset vollständig um. Ein legaler Ranged Active darf Spell Delivery ohne Special nutzen. Special-lose Spells sind auf die Mastery Rank begrenzt.
- **Zauberauflösung:** Willing Targets setzen Spell Resistance auf 0, bevor gewürfelt wird. Split-Zauber verursachen 1d8 Stress nur, wenn keiner der Würfe die Spell Base TN erreicht. Persistente Zonen speichern das Casting-Ergebnis.
- **Extra Attack:** Zusätzliche Attack Actions aus mehreren Quellen stapeln nicht. Es gilt die höchste einzelne Quelle.
- **Parry:** Parry Recovery erstattet ausgegebenes Parry für Martial und Spell. Attack Reflection gilt nach Fully Parried und Fully Countered. Parry + Weapon Damage bleibt martial und darf mehrfach pro Runde genutzt werden.
- **Mastery Rank:** Kommt aus Lifetime XP (0 = MR2, 100 = MR3, 200 = MR4, 400 = MR5, 600 = MR6, 800 = MR7, 1000 = MR8). Das Attributlimit ist diese Rank × 2.

## [0.9.589] - 2026-09-26

### Changed

- **DF Core 0.9.9.1:** Spell Action ist entfernt. Extra Attack bleibt die einzige zusätzliche Angriffsquelle. Spell Penetration ignoriert 4/8/12/16 Spell Resistance und senkt die Base TN nie.
- **Raise Focus:** Ersetzt Spell Raises. Der Bonus gilt für Martial- und Spell-Würfe nur gegen die Raise TN.
- **Special Boost:** Premium. Jede numerische Special(X), die der Charakter in der Runde anwendet, steigt um +2/+4/+8/+12.
- **Zauber:** Unter der Base TN Fizzle mit 1d8 Stress. Zwischen Base und Final Spell TN widerstanden, ohne Stress. Spell Delivery addiert keinen Waffenschaden.
- **Parry:** Verbraucht nur die Basis-Attack Action. Martial zieht Attack Dice ab, Spell zieht Casting Dice innerhalb von 22 m ab. 0 Würfel ist Fully Parried oder Fully Countered.

## [0.9.588] - 2026-09-25

### Changed

- **Spell Action:** Die Karte bleibt sichtbar, nimmt aber keine Steine mehr an. Extra Attack bleibt die einzige Quelle für zusätzliche Angriffe und gilt für Spells, Fernkampf und Nahkampf. Angriffe, die Spell Action in dieser Runde schon gutgeschrieben hat, zählen nicht mehr. Bereits ausgegebene Steine bleiben ausgegeben.

## [0.9.587] - 2026-09-25

### Added

- **NSC-Crit:** Jede NSC-Power (Basisangriff, Extra-Powers, Phasen) hat eine Crit-Checkbox. Ist sie an, explodieren die Angriffswürfel auf 7 und 8, wie beim Spieler-Crit. Schadenswürfel explodieren nicht. Powers ohne Haken würfeln weiter nur auf 8.

## [0.9.586] - 2026-09-25

### Fixed

- **Extra Attack:** Sechs Steine auf der Karte sind Rang 2 (+2 Angriffe). Die Abrechnung hat die ganze Zahlung verworfen, weil sie exakt die nächste Welle (2 Steine) verlangt hat — deshalb blieb der Zähler bei 1 und es stand kein Rang auf der Karte. Volle Ränge werden jetzt zusammen eingeschaltet. Unter dem Namen steht der Rang (z. B. „Rank 2: +2 Attack Actions“). Das Radial zeigt danach Atk 3: ein Grundangriff plus zwei Extra Attacks. Ein bereits bestätigter, aber nie bezahlter Stapel wird beim nächsten Schließen des Stein-Dialogs nachgezogen.

## [0.9.585] - 2026-09-25

### Fixed

- **Keep als Spieler:** Schaden an einem fremden Ziel wird auch dann an den SL geschickt, wenn der Spieler-Client den SL nicht in der Userliste sieht. Der Knopf „GM: Close“ an Reaktionen schließt das Fenster für den, der den Schaden gewürfelt hat, statt „du bist kein GM“ zu sagen.

## [0.9.584] - 2026-09-25

### Fixed

- **Reroll:** Der Button steht auf der Würfelkarte selbst, auch für den Spieler. Keep und Reroll am Schaden kann der Besitzer des Charakters drücken, auch wenn der Wurf vom SL-Client kam.
- **Raise:** „Declare a Raise first“ bleibt sichtbar, bis ein Raise gewählt ist. Die 3 daneben ist die Zauber-Kosten (Mastery Rank), abgezogen vom Special-Rang, kein +3 auf das Special. Ein Special-Raise schaltet den gedruckten Rang ein.

## [0.9.583] - 2026-09-25

### Fixed

- **Stone Powers:** Ein Linksklick verteilt auch Wits-Steine. Der Dialog bleibt an der Stelle, an der der Stein gesetzt wurde, statt zu Damage Reduction, Resolve oder Intellect zu springen.

### Changed

- **Kampf-Karussell:** Über der Lebensleiste stehen nur noch Temporary HP und Scarred. Darunter stehen die abgezogenen Prozent (0%, −10%, −20%, …). Name und Prozent stehen im Hover.

## [0.9.582] - 2026-09-25

### Added

- **Special-Tokens:** Blight, Expose, Hex, Slow und Sundered haben eigene Münzen. Steigt so ein Special, zittert der getroffene Token kurz, und die neuen Münzen fliegen in etwa einer halben Sekunde in die Fläche. Dort setzen sie mit einem kurzen Ruck auf.

## [0.9.581] - 2026-09-25

### Changed

- **Steinleiste:** Die Felder sind höher. Start und die XP-Schwellen (20, 40, …) sind lesbar.

## [0.9.580] - 2026-09-25

### Changed

- **Stein-Auswahl:** Der Dialog an der Lifetime-XP-Leiste nutzt das Regelbuch-Thema. Attribute liegen als Kacheln, Colorless und Lösen als volle Zeilen.

## [0.9.579] - 2026-09-25

### Added

- **Build-Wert:** In der Spalte Bis Ziel steht ein Zielfeld. Darunter erscheint pro Charakter, wie viele XP noch fehlen, damit Nach Ausgabe diese Zahl erreicht. Derselbe Betrag liegt im Vergabefeld, der Stern gibt ihn aus. Wer schon darüber liegt, bekommt 0.

## [0.9.578] - 2026-09-25

### Changed

- **Build-Wert:** Die Spalte heißt XP statt Bonus übrig. Daneben steht Nach Ausgabe: Netto plus die noch nicht ausgegebenen XP.

## [0.9.577] - 2026-09-25

### Changed

- **Steinleiste:** Mehr Abstand unter der Lifetime-XP-Leiste, bevor die Tabs beginnen.
- **Steine sperren:** Solange die Neuverteilung offen ist, steht neben dem Hinweis ein Schloss. Damit ist die Zuweisung wieder fest, bis der GM sie erneut öffnet.

## [0.9.576] - 2026-09-25

### Changed

- **XP-Verwaltung:** Die Tabelle mit Spent, Available und Earned ist weg. Bonus-XP geben und zurücknehmen, die XP-Historie und der Fortschritts-Reset sitzen in der Build-Wert-Tabelle. Session-XP wird dort nicht mehr vergeben.

## [0.9.575] - 2026-09-25

### Fixed

- **Build-Wert:** Echo-Artefakte zählen ab Stufe 2. Stufe 1 und das Aktivieren bleiben 0. Scurry’s Dragon Claws 3, Dragon Head 3 und Serpent Scales 2 sind 16 + 16 + 8.

## [0.9.574] - 2026-09-25

### Fixed

- **Build-Wert:** Attribute von Charakteren ohne v0.9.9-Respec werden auf der alten Tabelle (Bänder à 8) gerechnet, abzüglich des kostenlosen Startpakets. Werte wie 16 oder 18 sind damit keine teuren Stufen der neuen 1–40-Tabelle mehr. Nach dem Respec gilt die neue Tabelle über dem Paket 4/4/3/3/2/2/2. Der Hinweis nennt die gelesenen Attributwerte.

## [0.9.573] - 2026-09-25

### Fixed

- **Build-Wert:** Skills werden vom aktuellen Bogen gerechnet. 40 Startpunkte bleiben kostenlos, auch nach der Migration. Echo-Artefakte zählen nicht. Nur das Erschaffungspaket der Powers ist kostenlos, jede weitere Power ab Rang 1.
- **Steine:** Der GM kann alle Steine lösen und zwei Felder zu einem Permanent Colorless Stone kombinieren, auch wenn das zweite Feld noch belegt ist.

## [0.9.572] - 2026-09-25

### Added

- **Build-Wert (nur GM):** In den XP-Settings steht unter den vergebenen EP eine zweite Tabelle. Sie rechnet jeden Charakter aus dem aktuellen Bogen nach den heutigen Tabellen: Attribute über dem kostenlosen Startpaket, Skills über den 40 Startpunkten, Powers über dem Erschaffungsrang, Artefakte über Stufe 1. Aktivieren kostet nichts. Vergebene EP und übrige EP zählen nicht zum Netto.

## [0.9.571] - 2026-09-25

### Fixed

- **Martial-Skill-Erstattung:** Entfernte Kampf-Skills geben Startpunkte wieder als ungenutzte Character-Creation-Skill-Points zurück. Später mit XP gekaufte Stufen kommen als Free XP (`points.xpFree`) zurück, nicht als normales XP. `freeEarned`, Lifetime XP und die verdienten Zähler bleiben unverändert. Läuft die Migration kein zweites Mal. Unklare Historie wird nur markiert, nicht geraten.
- **Lifetime-XP-Leiste:** Der Bogen und der Ausdruck zeigen erreichte Stone-Meilensteine plus genau den nächsten. Die volle Leiter bis 660 XP bleibt die Regel, wird aber nicht mehr gezeichnet.

## [0.9.570] - 2026-09-24

### Added

- **Szenenbeleuchtung (Lighting):** Neue SL-Szenensteuerung **Lighting: AUTO / DAY / DIM / NIGHT / DARK** mit Lichtquellen-Buttons. Der Modus wird pro Szene gespeichert (Standard AUTO, auch für alte Szenen) und ist zusätzlich in der Szenenkonfiguration wählbar. AUTO leitet den Zustand aus der aktuellen Watch des Tyhra-Kalenders ab: Erste + Zweite Watch → Daylight, Dritte → Dim Light, Vierte → Night; ohne Kalenderinformation bleibt der bisherige Zustand. Manuelle Modi überschreiben die Watch. Der Gruppentitel zeigt den Effektivzustand („Lighting: AUTO — Fourth Watch → NIGHT“ / „Lighting: DARK — Manual Override“).
- **Sichtweite nach Beleuchtung:** Normal Combat Awareness sieht 60 m; die Szene begrenzt nur den Sicht-Kanal: Daylight 60 m, Dim Light 30 m, Night 8 m, Total Darkness 0 m. Darkvision hebt Night und Total Darkness auf 30 m an, ersetzt aber nie die 60 m bei Tageslicht. Spezielle Combat Senses (Tremor, Life, Mage, Sonar, Predator) behalten in Dunkelheit ihre Reichweite. Gerendert wird über Foundrys eigene Dunkelheit / globale Beleuchtung; die gerenderte Sichtweite von Spieler-Tokens wird zur Laufzeit gekappt, die 60 m am Token bleiben unverändert.
- **Lichtquellen:** Kerze 2 m hell / 4 m dämmrig, Fackel 8 / 16 m, Laterne 12 / 24 m als Foundry-Tokenlicht auf ausgewählte Tokens. Im hellen Radius gilt Daylight, im dämmrigen Dim Light, außerhalb der Szenenzustand.
- **Spieler-Token-Sicht:** Neue Spielercharaktere und Prototype Tokens mit Sichtweite 0 erhalten Vision an, 60 m, 360°, Basic Vision. Bewusst angepasste Sicht bleibt erhalten, NSC-Tokens werden nicht angefasst. Foundry-Token-Vision ist nicht das Combat-Sense-System: Ein NSC ohne gerenderte Sicht ist weder blind noch automatisch unaware — Wahrnehmung, Surprise, Stealth und der Grapple-Hinweis „Target is Unaware“ nutzen weiterhin die Mastery-Regeln.

## [0.9.569] - 2026-09-24

### Added

- **Check / Contest:** Die Wurf-Dialoge des Charakterbogens (Attribut und Skill) haben einen Modus-Schalter. **Skill Check / Attribute Check** bleibt unverändert (Skill, Attribut, TN, Skill-Punkte, Raises). Neu ist **Attribute Contest**: eigenes Attribut wählen, Gegner (anvisierter Token, Szenen-Token oder Actor) wählen, würfeln — kein Skill, keine Skill-Punkte, keine TN, keine Raises. Der Gegner wählt sein Attribut auf der Chat-Karte; die Final Results werden direkt verglichen, höher gewinnt, Gleichstand ändert nichts. Für Armdrücken, Ringen, eine Tür zuhalten, einen Streit in der Taverne, eine Glaubensdebatte oder eine Willensprobe.
- **Grapple als Kampfmanöver:** Grapple erscheint im Angriffs-Segment des Radial-Menüs neben Basic Attack (Melee Reach, 1 Attack Action). Es nutzt denselben Opposed-Attribute-Contest-Resolver wie der Bogen: Initiator wählt Might oder Agility, Ziel wählt Might oder Agility, höher gewinnt. Gewinnt der Initiator, sind **beide** Kreaturen miteinander Grappled (Speed 0 m, kein freiwilliges Wegbewegen). Option **Target is Unaware** (Vorschlag aus Surprise-Status / Wahrnehmung, immer per Häkchen überschreibbar): Advantage für den Initiator, Disadvantage für das Ziel — nur für den ersten Contest. **Escape Grapple** (Gehaltener, 1 Attack Action, weiterer Contest; Gleichstand hält) und **Release Grapple** (Grappler, kostenlos) stehen situativ im Radial-Menü. Grapple endet mit dem Kampf.

### Changed

- **Grapple ohne Schaden:** Grapple selbst verursacht nie Schaden — der automatische **Mastery-Rank-Schaden („Pressure“) ist entfernt**. Wer den Gehaltenen verletzen will, macht einen normalen **Unarmed Basic Attack** (bestehende Basic-Attack-Regeln); der Griff kann bestehen bleiben. Ein Waffenangriff ist kein Teil des Grapples: Wählt der Grappler einen Waffenangriff, fragt das System nach und löst den Griff vorher. Grapple ist kein Root und ändert weder Evade, Armor, Angriffspools noch Specials. Players Guide (Grapple, Opposed Attribute Contests) entsprechend aktualisiert.

## [0.9.568] - 2026-09-24

### Removed

- **Martial Skills:** Hand-to-Hand, Melee Weapons, Ranged Weapons, Defensive Combat und Combat Reflexes gibt es nicht mehr — ersatzlos. Kampfwürfe gelten so, wie sie fallen: Angriffe nutzen nur Attribut, Power und Waffe; Evade lässt sich nicht mehr mit Skill-Punkten anheben; die Initiative ist der Initiative-Wurf plus die bestehenden Initiative-Modifikatoren. Nur Reroll Points, Steine, Powers, Passives, Active Buffs, Reactions, Ausrüstung und Raises ändern einen Kampfwurf weiterhin. Die Martial-Kategorie ist aus Bogen, Ausdruck, Erschaffung, Progression Hub, Ritual-Kategorien, Stone-Powers-Dialog, Hilfetexten, Beispielen und Players Guide entfernt.

### Added

- **Skill-Punkte-Rückerstattung (Migration):** Jeder Charakter bekommt die dauerhaft investierten Ratings der fünf entfernten Skills als **unverbrauchte Skill-Punkte** (`system.skillPoints.unspent`) zurück — das volle Rating, nicht den Restwert (Melee Weapons 8 mit 2 verbleibend → 8 Punkte). Die alten Skill-Daten werden gelöscht. Läuft genau einmal pro Charakter; ein Flag verhindert doppelte Rückerstattung, spätere Läufe entfernen nur noch Altdaten. Charaktere, die noch in der Erschaffung sind, verlieren nur die alten Keys — ihr 40-Punkte-Budget gibt die Punkte selbst frei; ein laufendes Skill-Redistribute wird erst nach Abschluss migriert. Keine Umwandlung in XP, keine automatische Verteilung.
- **Unverbrauchte Skill-Punkte verteilen:** Der Skills-Tab und der Progression Hub zeigen den Pool an. Jeder Klick auf **+** setzt zuerst einen unverbrauchten Skill-Punkt (1 Punkt = +1 Rating, Limit Mastery Rank × 4, kein Einmal-pro-Sitzung-Limit); erst danach kostet ein Rang XP. Ränge, die mit Skill-Punkten bezahlt wurden, gehen beim Senken in den Pool zurück statt XP zu erstatten. Die XP-Neuberechnung des SL zählt sie nicht als XP.

### Changed

- **Grapple:** Der Gegenwurf ist ein Opposed Physical Check (Might oder Agility, keep Mastery Rank) ohne Skill-Punkte.
- **Beispiel-Skill-Verteilungen:** Frontline Fighter, Mobile Skirmisher, Spellcaster und Alaris' Skill-Auswahl belegen weiterhin 40 Punkte auf zehn Skills, nur noch mit den verbliebenen Skills.

## [0.9.567] - 2026-09-23

### Changed

- **Stone Powers:** Der Namensbereich unter den Steinen ist nur noch so hoch wie der Text. Die Karten bleiben kompakt.

## [0.9.566] - 2026-09-23

### Added

- **SL-Steine:** Im SL-Menü lassen sich Steine wieder auf Ready setzen (Exhausted, Sustained, Sealed, Burned weg, Zuweisung bleibt). „Steine neu verteilen“ gibt belegte Felder frei, damit sie gelöst oder anders zugewiesen werden können. „Alle Steine lösen“ leert die Zuweisung; Lifetime XP bleibt.

### Changed

- **Stone Powers:** Die Stein-Felder liegen in Zweierreihen. Bei Premium steht Rank 1 (zwei Steine) übereinander. Vier Steine sind zwei Paare nebeneinander, sechs drei Paare, acht vier Paare — der Block wird breiter, nicht höher. Die Namen bleiben lesbar.

## [0.9.565] - 2026-09-23

### Changed

- **Lifetime-XP-Zeile:** Der Bogen und der Ausdruck zeigen die Stein-Felder bis 660 Lifetime XP in einer Zeile. Mehr XP hängt weitere Felder an die nächste Zeile; eine volle Zeile beginnt eine weitere, die erste Zeile bleibt bis 660.

### Fixed

- **Steine pro Attribut:** Das Limit ist die doppelte Mastery Rank aus dem Mastery Stone Value (MR 1–8 → 2/4/6/8/10/12/14/16). Ein höherer Rang, der nur auf dem Bogen steht, hebt die Obergrenze nicht mehr an. Bei 200 Lifetime XP (12 Steine, MR 3) sind das 6 Steine pro Attribut, nicht 8.

## [0.9.564] - 2026-09-23

### Changed

- **v0.9.9-Migration:** Starting lässt sich erst mit „Starting übernehmen“ übernehmen, und nur wenn das Paket genau zwei 4er, zwei 3er und drei 2er ist. Danach hebt + / − die Final-Werte gegen die erhaltene Attribut-XP an. Steine sind ein eigener Dialog: Start, Start, dann je 20 Lifetime XP ein Feld. Ein Klick vergibt einen Stein an ein Attribut oder fasst zwei Felder zu einem permanenten Colorless-Stein zusammen.

## [0.9.563] - 2026-09-23

### Changed

- **Initiative-Colorless-Steine (finales Players-Guide-Modell):** Aus Initiative Exchange gewonnene Colorless-Steine sind keine Einweg-Steine mehr. Sie gehören für die Dauer des Kampfes zum Colorless-Pool, werden beim Ausgeben Exhausted statt zu verschwinden und können über die normale Stein-Regeneration am Rundenende zurückkehren. Bei Kampfende verschwinden sie vollständig — egal ob Ready oder Exhausted.
- **Gemeinsames Regenerationsbudget:** Die Rundenend-Regeneration (Mastery Rank Steine) wählt jetzt frei aus Attribut-Pools und dem Colorless-Pool (Exhausted permanente und Initiative-Colorless-Steine). Ein gemeinsames Limit, kein Extra-Budget für Colorless.
- **Ausgabereihenfolge:** Item-/Absorption-Steine zuerst (verschwinden gemäß Quellenregel), dann Initiative-Colorless (werden Exhausted), zuletzt permanente Colorless. Quellen-spezifische Colorless-Steine (z. B. Absorption) behalten ihre eigenen Regeln unverändert.
- **Players Guide:** Neues finales Regelwerk verbatim unter `docs/Rules/players-guide.md` archiviert.

## [0.9.562] - 2026-09-23

### Changed

- **Release:** Das Vier-Rank-Steinmodell aus 0.9.561 wird als Foundry-Release veröffentlicht. Jede Stone Ability hat Rank 1–4. Normale Kosten 1/2/4/8 (gesamt 1/3/7/15). Premium (Extra Attack, Parry, Crit, Damage Negation, Spell Action, Damage Reduction, Not a Target, Phasing) kostet 2/4/6/8 (gesamt 20). Stone Power Support füllt genau den benannten Rank; niedrigere Ranks werden normal bezahlt. Zwei nicht zugewiesene permanente Steine werden zu einem permanenten Colorless-Stein (Maximum = Mastery Rank).

## [0.9.561] - 2026-09-23

### Changed

- **Stein-Fähigkeiten (finales v0.9.9.0-Modell):** Jede Stone Ability hat vier echte Ranks; „startet bei Tier 2" ist abgeschafft. Normale Kosten 1/2/4/8 (gesamt 1/3/7/15). Die acht Premium-Fähigkeiten — Extra Attack, Parry, Crit, Damage Negation, Spell Action, Damage Reduction, Not a Target, Phasing — kosten 2/4/6/8 (gesamt 20). Rank 4 ist das absolute Maximum; Premium-Rank 4 darf teurer sein als die 16 Steine eines Attributs.
- **Premium-Rank-4-Werte:** Parry +8, Crit 4 Angriffe, Damage Negation +16, Extra Attack/Spell Action +4, Damage Reduction +40 %, Not a Target 4 Gegner @ 32 m, Phasing 4 Charges. Regeneration ist jetzt Regeneration(2/4/6/8) für einen Verbündeten in 8/16/24/32 m.
- **Stone Power Support:** Ein Support füllt genau den benannten Rank (kostet 0 Steine); alle niedrigeren Ranks werden normal aktiviert und bezahlt. Elorian Focus I/II/III = Crit Rank 2/3/4 (Artefakt-Level 3/6/9); Kept from Sight I/II/III = Not a Target Rank 2/3/4 (Level 1/5/9); Killing Focus analog.
- **Permanente Colorless-Steine:** 2 nicht zugewiesene permanente Steine lassen sich dauerhaft in 1 permanenten Colorless-Stein umwandeln (Maximum = Mastery Rank). Sie zählen nicht gegen das MR×2-Attributlimit, zahlen jede freigeschaltete Stone Ability (außer explizit ausgeschlossen), werden beim Ausgeben Exhausted und kehren nach dem Kampf zurück. Mastery Stone Value bleibt 2 + ⌊Lifetime XP ÷ 20⌋. Temporäre Colorless-Steine (Initiative Exchange) bleiben getrennt und verfallen wie bisher.

## [0.9.560] - 2026-09-23

### Fixed

- **Crit Stone Power Support:** Support für Tier-2-Start-Fähigkeiten hebt nur noch eine Stufe über den gerade bezahlten Tier. Erste Aktivierung mit Tier-4-Prefill ergibt Tier 3 für die normalen Tier-2-Kosten; Tier 4 kommt erst, nachdem Tier 3 bezahlt ist. Kein Regelwechsel bei COST.
- **Elorian Focus:** Folgt jetzt dem Core — I (Artefakt-Level 3): Tier 2 zahlen, Tier 3 wird vorgefüllt. II (Level 6, nicht mehr Level 7): Tier 3 zahlen, Tier 4 wird vorgefüllt. III (Level 9) ist eine Artefakt-Funktion: Wer Crit Tier 4 zum vollen Steinpreis zahlt, darf einen zusätzlichen Angriff mit Crit(1) machen. Kein „Tier 1 zahlen" mehr.
- **Heartseeker / Killing Focus:** Gleiche Crit-Regeln — kein Tier 1, kein Überspringen unbezahlter Tiers. Texte in Artefaktkatalog und Kompilierer korrigiert.

## [0.9.559] - 2026-09-23

### Changed

- **DF Core v0.9.9.0:** Aktuelles Regelwerk liegt unter `docs/Rules/`. Startattribute 4/4/3/3/2/2/2, Attributskala 1–40, Steine aus Lifetime XP. Health = Vitality × 4, Stress = 2 × (Resolve + Intellect), Passive Skill = 2 × Attribut. Minor Expressions bei 4/8/12/16/20. Guaranteed Eight bleibt der Tausch von 8 Würfeln gegen eine natürliche 8.
- **Pool-Specials:** Challenge, Disoriented, Soulburn und Weaken folgen den gedruckten Katalogen. Die übrigen Specials sind nicht halbiert.
- **Parry:** Stone Parry +2 / +4 / +6. Passive Parry und Parry Recovery nach den aktuellen Katalogen.
- **Ringchain:** Not a Target beginnt bei Tier 2. Kept from Sight hebt nur eine Stufe: Tier 2 zahlen ergibt Tier 3, Tier 3 zahlen ergibt Tier 4. Level 9 trifft einen zusätzlichen Gegner innerhalb von 24 m, wenn Tier 4 zum vollen Steinpreis gezahlt wird.

## [0.9.558] - 2026-09-21

### Changed

- **Ward:** Die Stone-Power heißt jetzt Ward (incoming Specials −X) und der Text sagt, dass eingehende feindliche Specials reduziert werden.
- **Regeneration:** Influence gibt Regeneration + Movement: 8 / 16 / 32 / 64 Regeneration und +1 / +2 / +4 / +8 m Bewegung bis zum Ende der Runde. Nach dem Zahlen wählst du den Spieler. Kein Regelwechsel bei COST.

## [0.9.557] - 2026-09-21

### Fixed

- **Initiative Boost:** Einmal pro Kampf, auf dem höchsten vollen Tier, den die gelegten Wits-Steine erreichen. Colorless Stones dürfen dort nicht liegen — sonst wird aus dem Boost wieder Initiative und daraus wieder Colorless. Wie Temporary HP: Steine bis zum Maximum legen, einmal anwenden, danach Schluss. Kein Regelwechsel bei COST.

## [0.9.556] - 2026-09-21

### Fixed

- **Important NPCs:** Klick aufs Porträt öffnet das Bild wieder groß (Foundry-v14-ImagePopout). Die Leiste bleibt verschiebbar und einklappbar. Kein Regelwechsel.

## [0.9.555] - 2026-09-21

### Changed

- **Equipment:** Unarmed ist kein eigener Waffenslot mehr — das hat suggeriert, man könne dort etwas ablegen. Leere Main Hand / Off Hand zeigen Unarmed als Beschriftung. Unarmed bleibt im Radialmenü.

## [0.9.554] - 2026-09-21

### Changed

- **Combat-Karussell:** Scarred Health Bars sind in der HP-Leiste mit einem X und durchgestrichenem Kürzel sichtbar. Nach Remove Scar verschwindet die Narbe und der Balken ist wieder heilbar. Kein Regelwechsel.

## [0.9.553] - 2026-09-21

### Fixed

- **Remove Scar:** Colorless Stones dürfen dort nicht mehr gelegt werden — nur Vitality Stones, die wirklich Sealed werden können.
- **Temporary HP:** Im Stones-Dialog nach der ersten Nutzung im Kampf gesperrt. Regenerierte Steine öffnen keine zweite Nutzung.
- **Heal:** Ally-/Heal-Utilities können den Caster selbst treffen.
- **Health Bars:** Scarred Bars sind auf dem Bogen und im Print als Scarred sichtbar. Kein Regelwechsel bei COST, Reset oder Armor Penalty.

## [0.9.552] - 2026-09-21

### Fixed

- **Colorless Stones:** Initiative-Steine (Convert) sind nach jedem Kampf weg, benutzt oder nicht. Item-Steine (Absorption) bleiben und folgen der Item-Regel — Absorption läuft am Ende der nächsten Runde bzw. mit dem Kampf aus. Kein Regelwechsel bei COST, Reset oder Armor Penalty.

## [0.9.551] - 2026-09-21

### Changed

- **Stone Powers Help:** Available Stones zählt unten und in den Titeln 1–4, nicht 4–7. Kein Regelwechsel.

## [0.9.550] - 2026-09-21

### Changed

- **Stone Powers Help:** Initiative-„?“ zeigt nur Seiten 1–3, Available-Stones-„?“ nur 4–7. Die aktuelle Seite ist unten rot umrandet. Das X oben entspricht den anderen Fenstern. Kein Regelwechsel.

## [0.9.549] - 2026-09-21

### Added

- **Stone Powers Help:** Die neun Screenshots liegen jetzt in `assets/helper` und kommen mit ins Release-ZIP, damit Forge sie ausliefern kann. Kein Regelwechsel.

## [0.9.548] - 2026-09-21

### Fixed

- **Stone Powers Help:** Feste Dateinamen aus `assets/helper`: `01-roll-intiative.png`, `02-rolled-intiative.png`, `03-convert-initiative.png`, `04-available-colorlessstones.png`, `05-power-sections.png`, `06a-power-empty.png`, `06b-power-incomplete.png`, `06c-power-active.png`, `07-apply-close.png`. Kein FilePicker, kein Regelwechsel.

## [0.9.547] - 2026-09-21

### Fixed

- **Stone Powers Help:** FilePicker-Suche ist raus — die hat Stones-Menü und „?“-Dialoge blockiert. Hilfe öffnet wieder sofort und lädt nur diese festen Dateien aus `assets/helper`: `01-roll-initiative.png`, `02-before-conversion.png`, `03-after-conversion.png`, `04-available-colorless-stones.png`, `05-power-sections.png`, `06a-power-empty.png`, `06b-power-incomplete.png`, `06c-power-active.png`, `07-apply-close.png`. Kein Regelwechsel.

## [0.9.546] - 2026-09-21

### Fixed

- **Stone Powers Help:** Die „?“-Dialoge gehen sofort auf. Die Bildsuche aus `assets/helper` läuft erst danach und darf FilePicker nicht mehr blockieren. Kein Regelwechsel.

## [0.9.545] - 2026-09-21

### Fixed

- **Stone Powers Help:** Die Overlay-Bilder nehmen die echten Dateinamen aus `assets/helper`. Keine Platzhalter mehr (`01-roll-initiative.png` usw.). Liegen andere Namen im Ordner, gelten die Dateien in Ordnerreihenfolge. Kein Regelwechsel.

## [0.9.544] - 2026-09-21

### Fixed

- **Stone Powers Help:** Screenshots kommen aus dem echten Ordner `assets/helper`. Die Hilfe listet die Dateien dort und ordnet sie den sieben Screens zu — auch bei lokalen Namen wie `01 Roll Initiative.PNG` oder `6b-incomplete.jpg`. Kein Regelwechsel.

## [0.9.543] - 2026-09-21

### Added

- **Stone Powers Help:** Kleine „?“-Knöpfe neben Initiative und Available Stones öffnen ein Quick-Help-Overlay mit sieben Screenshots aus `assets/helper`. Initiative startet auf Screen 1, Available Stones auf Screen 4. Previous / Next, Done, X, Escape und Pfeiltasten. Kein Auto-Start, kein Reset-Hinweis, kein Regelwechsel.

## [0.9.542] - 2026-09-21

### Changed

- **Stein-Kästchen:** Belegte Slots bekommen denselben grünen Rand und die grüne Füllung wie im Extra-Attack-Beispiel. Eine volle Welle (Extra Attack mit 2 Steinen) färbt Karte, Name und Kästchen sofort grün — nicht erst nach Apply. Unvollständige Wellen bleiben orange.

## [0.9.541] - 2026-09-21

### Changed

- **Stein-Karten:** Leer bleibt grau. Liegen Steine auf einer unvollständigen Welle, wird nur der Rand orange. Ist die Macht aktiv, färben sich Kästchen und Name grün. Der gelbe Banner und „Not active“ unter Extra Attack sind weg — der Zustand steht in der Farbe.

## [0.9.540] - 2026-09-20

### Changed

- **Roll Initiative:** Im Stones-Menü bekommt der Knopf, solange noch nicht gewürfelt ist, dieselbe drehende Regenbogenumrandung wie die Passives-Leiste — größer, leuchtend, damit man ihn zuerst drückt.

## [0.9.539] - 2026-09-20

### Changed

- **Stones-Menü:** Komplett Englisch — Karten, Lanes, „Not active“, Apply & Close / Close / Save defaults, Passives-Overlay (Confirm), Toasts und Pending-Warnungen. Kein deutsches `loc()` mehr in diesem Dialog.
- **Combat-Buttons:** Next Turn, Delay Initiative, Initiative Shop Confirm und die Encounter-Setup-Leiste (Start Combat / Round n) sind Englisch, auch wenn Foundry auf `de` steht.

## [0.9.538] - 2026-09-20

### Changed

- **Initiative-Zeile:** Eine englische Steuerzeile — Initiative, Combat Reflexes, Stones, Convert to Colorless Stones. Darunter der Wurf: „Initiative Dice Roll was X. Armor Penalty Y.“ Kein deutscher Satz mehr in der Zeile.

## [0.9.537] - 2026-09-20

### Changed

- **Stein-Dialog:** Aktivierte Mächte bekommen einen grünen Rand und einen leichten grünen Hintergrund. Unbenutzte Karten bleiben weiß. Der Rand wird mit jeder weiteren bezahlten Welle dicker.

## [0.9.536] - 2026-09-20

### Changed

- **Temporary HP:** Vitality-Steinmacht nur noch einmal pro Kampf. Regenerierte Steine schalten sie nicht wieder frei. Der Wert bleibt bis Verbrauch oder Kampfende, nicht bis zum nächsten Zug.
- **Remove Scar:** Siegel 1/2/4/8 pro ungelöstem Tier, kumulativ (T2=3, T3=7, T4=15). Schon gelöste Tiers seit Daily Reset werden nicht nochmal gezahlt. Colorless darf das nicht zahlen. Support-Vorbefüllung zählt als bezahlt; tiefere Tiers bleiben zahlpflichtig. Safe Haven setzt die gelösten Tiers zurück.
- **Echo-Texte:** Sentinel Frame und Green Warden sprechen Ward statt Special Reduction. Judicator bleibt Influence Regeneration. Titan Scars Remove Scar folgt der kumulativen Siegel-Regel; ab Artifact Level 9 auf sich oder eine berührte willige Kreatur.

## [0.9.535] - 2026-09-20

### Changed

- **Mark ausgeben:** Kein Extra-Dialog mehr, bevor der Wurf im Chat steht. Nach dem Roll (und nach Keep, wenn Faith Fracture) stehen die sinnvollen Spends direkt auf der Damage-Karte — z. B. Mark 4: 30 → 45 (+15) — plus „Do not spend“. Nur Optionen, die den Total wirklich erhöhen.

## [0.9.534] - 2026-09-20

### Fixed

- **Breath Weapon:** Der Kegel sitzt mit der Spitze auf der Figur und dreht sich nur um sie. Vorher landete der Keil oft am Kartenursprung (im Geröll) und sah in den anderen Richtungen schräg aus. Die Maus wählt eine der sechs 60°-Scheiben.

## [0.9.533] - 2026-09-20

### Changed

- **Karussell hinter dem Bogen:** Der Charakterbogen liegt wieder vorne. Schließen und Ziehen am Bogen gehen, das Karussell bleibt unten am oberen Rand.
- **Karussell-Größe:** Rechts unten ein Zieh-Griff. Nach unten werden zuerst die Porträts kleiner, ganz klein bleiben Name und die rechten Knöpfe — HP-Zeilen fallen weg. Doppelklick auf den Griff setzt die volle Größe zurück.

## [0.9.532] - 2026-09-19

### Changed

- **Gefallene Gegner:** Wenn das letzte Health-Pool eines NSC auf 0 fällt, bleibt der Token liegen — durchsichtig, im Karussell als defeated, nicht mehr als Nah-, Fern- oder Utility-Ziel wählbar. Token werden nicht gelöscht (Leiche, Loot, nächste Boss-Phase). Spieler bei 0 HP bleiben anvisierbar (Last Breath). Heilen oder das Karussell-Defeated-Toggle stellt die Figur wieder her.

## [0.9.531] - 2026-09-19

### Changed

- **Status auf dem Bogen:** Kein breites Hinzufügen-Feld mehr auf jeder Seite. Beim Spieler sitzt ein kleines Plus neben dem Namen, beim NSC neben der Status-Überschrift. Beides öffnet einen Dialog (Status + Stufe). Die Leiste erscheint nur, wenn wirklich ein Status liegt, als kleine Chips.
- **Kampfende:** Alle Stati der Beteiligten werden abgeräumt — Spieler und NSCs, auch wenn der NSC noch steht.

## [0.9.530] - 2026-09-19

### Fixed

- **Release:** 0.9.529 hat nicht gebaut. Status auf dem getroffenen NSC-Token ist derselbe Fix, jetzt mit gültigem Build.

## [0.9.529] - 2026-09-19

### Fixed

- **Status auf NSCs:** Mark, Slow und manuell gesetzte Specials landen auf dem getroffenen Token, nicht auf dem Welt-Akteur. Unlinked Hunde teilen sich dieselbe Actor-Id — der Schaden ging schon an den Token, der Status nicht. Der Status liegt jetzt auf dem Token-Dokument. Bogen und Karussell lesen dort.

## [0.9.528] - 2026-09-19

### Fixed

- **Status auf NSCs:** Slow und manuell gesetzte Status bleiben auf der Figur. Foundry ActorDelta hat Listen mit `{ id: … }` auf unlinked Tokens verworfen — auch im selben Update wie die Flags. Der Status liegt jetzt als JSON-Flag auf dem Token. Bogen, Karussell und „Hinzufügen“ lesen dort zuerst. Form-Submit überschreibt die Liste nicht mehr.

## [0.9.527] - 2026-09-19

### Fixed

- **Frost Throw / Status:** Artefakt-Aktives wie Frost Throw legen Slow wieder auf den Treffer, ohne Raise. Die Karte zeigt die Special. Waffen-Specials (Precision, Penetration) bleiben aus, bis jemand sie raiset. Status-Icons auf der Karussellkarte lesen auch Foundrys Objekt-Listen, damit Slow auf NSCs sichtbar bleibt.

## [0.9.526] - 2026-09-19

### Fixed

- **Nächster Zug:** Der Knopf unter dem Porträt liegt nicht mehr auf der Karte. Ein Klick beendet den eigenen Zug. Doppelklick auf das Bild öffnet weiter den Bogen.

## [0.9.525] - 2026-09-19

### Fixed

- **Nächster Zug:** Als Spieler geht der eigene Zug jetzt auch, wenn Foundry keinen aktiven GM sieht (Join Game As). Der Client schreibt nur den nächsten Eintrag, nicht die ganze Runde.

## [0.9.524] - 2026-09-19

### Fixed

- **Nächster Zug:** Spieler können den eigenen Zug beenden. Der Knopf unter dem Porträt und der Pfeil rechts gehen über den GM-Socket, nicht über Foundrys graue Next-Turn-Knöpfe. Next Round bleibt beim GM. Den Zug eines anderen beendet niemand außer dem GM.

## [0.9.523] - 2026-09-19

### Fixed

- **Waffenwechsel:** Der Knopf heißt wieder Fäuste, nicht Unarmed. Ist Set II leer, gibt es nur das gefüllte Set und Fäuste, nicht noch ein leeres Set dazu. Liegt in Set II etwas, bleibt Fäuste dabei.
- **Breath Weapon:** Der Atem ist ein Kegel vor der Figur. Das erste Feld direkt davor, dann 2, dann 3, dann 4, so weit die Meter reichen (6 / 10 / 14). Die Maus dreht ihn, der Klick setzt ihn.

## [0.9.522] - 2026-09-19

### Fixed

- **Nächster Zug:** Der Knopf unter dem Porträt geht wieder. GM und der Besitzer des aktuellen Charakters kommen einen Zug weiter.
- **NSC-Angriff:** Der Wurf nimmt die Angriffswürfel vom Bogen (leeres Feld = 6), nicht Might. Keep bleibt der eingetragene Wert, sonst der MR.

## [0.9.521] - 2026-09-19

### Changed

- **Waffenwechsel:** Im Move-Menü nur noch ein Knopf. Der legt eine Chatnachricht hin, und dort klickst du Set I, Set II oder Fäuste.

## [0.9.520] - 2026-09-19

### Changed

- **Raises:** +MR Schaden nur noch einmal pro Angriff. Precision und die anderen Specials bleiben daneben, auch nur einmal. Zwei Schaden-Raises sind dann +MR Schaden plus Precision, nicht zweimal derselbe Schaden.

## [0.9.519] - 2026-09-19

### Changed

- **Attributsboni:** Schalter unter Configure Settings, Mastery System. Standard ist aus. An: Might/8 Nahkampfschaden (2×, fest), Wits/8 Initiative, Resolve/8 Stress-Rüstung. Stones bleiben.

## [0.9.518] - 2026-09-19

### Changed

- **Angriffskarte:** Nur noch Wurf, Evade, Waffe und eine Trefferzeile. Finesse und die Special-Liste sind weg. Ein Raise steht in derselben Zeile: `11d8 (5d8 Waffe + 4d8 Power + 2d8 Raise)`.
- **Schaden:** Waffe, Power und Raise getrennt. Might/8 ist der feste Bonus, nicht der Raise und nicht gewürfelt.

## [0.9.517] - 2026-09-19

### Changed

- **Raises:** Ein Special auf Waffe oder Power ist aus, bis du es raisst. Der Raise schaltet den gedruckten Wert ein, zum Beispiel Precision(2), und legt nicht noch den MR obendrauf.
- **Artefakt-Waffenschaden:** Basis plus 1d8 pro Stufe. Die Moonlight Greatsword auf Level 1 macht 5d8, nicht 4d8.

## [0.9.516] - 2026-09-19

### Changed

- **Raises:** +4 m Reichweite ist raus. Die Karte sagt jetzt, was der Raise ändert, und was schon auf der Waffe stand. Schaden kannst du weiter stapeln. Jedes Special nur einmal.

## [0.9.515] - 2026-09-19

### Changed

- **Raises:** Waffenschaden kannst du weiter stapeln. Penetration, Precision und die anderen Specials nur einmal pro Angriff. Ein zweites Mal steht nicht mehr in der Liste.

## [0.9.514] - 2026-09-19

### Changed

- **NSC-HP:** Aktuell und Maximum stehen in einer Zeile. Das Wort, dann das Feld, Abstand, dann Maximum und sein Feld. Nicht mehr über die ganze Breite gezogen.

## [0.9.513] - 2026-09-19

### Changed

- **Steine:** Ein Stein auf Extra Attack oder Crit liegt nur, er ist nicht an. Solange die Welle nicht voll ist, steht oben im Stein-Dialog, welche Mächte nicht aktiviert sind, und **Übernehmen** sagt es noch einmal.

## [0.9.512] - 2026-09-19

### Changed

- **Status setzen:** Auf dem SC- und NSC-Bogen gibt es **Hinzufügen**. Ein Status, der nicht von selbst ausgelöst hat, kann gesetzt werden, nicht nur weggenommen. Stufe bei Slow und den anderen mit Wert.
- **Token-Leiste:** Rechtsklick oder Doppelklick in Assign Status Effects legt denselben Status auf die Statusleiste. Der Bogen, der Kampf und das Token zeigen dieselbe Liste. Linksklick schaltet ihn wieder aus.

## [0.9.511] - 2026-09-19

### Changed

- **Initiative line:** After the roll it only says what was rolled (`Wurf hat 15 gebracht`). Combat Reflexes, Stones, and the Colorless conversion sit on that same line.
- **GM tools:** The stone dialog has three buttons: **Passives neu freigeben**, **Steinzuordnung zurücksetzen**, and **Initiative neu freigeben**. Releasing initiative does not roll; the dice button comes back.

## [0.9.510] - 2026-09-19

### Changed

- **Raises:** The attack card shows a line everyone can read as soon as a Raise is picked (`1. +MR Damage Dice`). **Kostenlos** is no longer one switch for every Raise. The GM gets a checkbox on each Raise row, next to the remove button, and only that Raise is free. Other Raises still pay.
- **Weapon Swap:** The radial and the sheet list what is in hand (marked), the other set by name, and **Fäuste** — stow both sets and fight unarmed. The sets stay saved. Switching still costs 1 Movement in combat.

## [0.9.509] - 2026-09-18

### Changed

- **Initiative:** Opening the stone dialog no longer rolls by itself. The Initiative line has a button, **Würfel deine Initiative**. After the click the same line shows the rolled number, then Combat Reflexes and the stone trade. Confirm stays blocked until that roll. Surprised characters stay at 0 and do not roll. NPCs still roll in the GM initiative phase.

## [0.9.508] - 2026-09-18

### Changed

- **NPC HP:** The sheet labels the two fields **Aktuell** and **Maximum**. The combat carousel shows the same for the GM, including hostile NPCs. Players still do not see exact HP on hostile cards.
- **Raises:** The result line names what is left (`3d8 Schaden, Reichweite 12 m`) instead of looking like the Raise itself is 3d8. After you declare a Raise, the preview says the cost is already taken. The cost is still Mastery Rank d8.
- **Passives prompt:** The rainbow “Passives verteilen” bar only appears when a slot is still empty and there is a passive left to put in it, or Exchange Passive paid a swap.
- **Rerolls:** The buttons say Reroll Points, not Faith Fractures. A roll spends that character’s points. You cannot pay with someone else’s. The GM can set the sheet counter back to maximum without a Safe Haven Rest.

### Fixed

- **Initiative:** One roll per character per round. Opening the stone dialog again does not roll a second time, and a player’s score is written by the GM when the player cannot update the tracker.
- **Stone assignment:** The GM can reset this round’s assignment from the stone overlay. Paid stones go back to the pools and the lock opens.

## [0.9.507] - 2026-09-18

### Added

- **Surprise (token status):** Right-click a token and set Surprise. While it is on, Evade is halved. Initiative is pinned at 0 so anyone with a normal score acts first. Removing the icon restores Evade; Initiative stays 0 until you roll again. The same status works on player characters and NPCs. The sheet status list (`surprise`) counts too.

## [0.9.506] - 2026-09-18

### Added

- **Basic Attack** is in the token radial by default. It uses the active Weapon Set: that weapon's damage + MR × 2d8, or Unarmed 1d8 + MR × 2d8 when the set is empty. Weapon Specials on that weapon can be Raised; Unarmed has none.
- **Weapon Swap** sits in the Movement segment. The radial line and the character sheet list both sets (what is in hand, what you switch to). A chat note shows the same switch to the table. In combat it still costs 1 Movement.

### Fixed

- **Artifact weapon Specials:** Crossbows and other weapon artifacts can Raise Penetration, Precision, and the other printed Specials, not only damage. Empty weapon blobs pick those Specials up from the artifact's Base Values, or from the mundane base type when one is set. They apply once on the hit.

## [0.9.505] - 2026-09-18

### Fixed

- **Blood pools:** Stains were drawn only on the client that applied damage. Other players now get the same pool over the encounter socket.
- **Next turn / delay initiative:** Players cannot write the Combat document. Next Turn and Initiative verzögern (hourglass on the current combatant) are relayed to the GM. Delay drops this combatant just below the next entry, then advances.
- **Damage and Specials on targets:** Health, status effects, and boss-phase advances from a player client are applied by the GM when the attacker does not own the target. NPC specials stored as objects (not arrays) are coerced before they are written onto the target.

### Added

- **Raises · Kostenlos:** Attack cards have a „Kostenlos“ checkbox so a Raise does not strip damage or Special value. NPC attacks start with it on.

## [0.9.504] - 2026-09-18

### Fixed

- **NPC boss · Phase advance at 0 HP:** Dropping the live Health pool to 0 now automatically activates the next boss phase with that phase’s Health pool (Powers / Armor / DR / DN follow `npcActivePhaseIndex`). Last phase at 0 stays defeated. Manual phase-tab click still switches the kit; if live HP is already empty it also loads the clicked phase’s pool. Object-shaped `phases` are coerced for defenses, DN, and initiative the same way as attacks.

## [0.9.503] - 2026-09-18

### Added

- **NPC sheet · Damage Negation (DN d8):** Stat-block field (root + boss phases). Every incoming Damage Pool automatically loses that many Damage Dice before the roll (same Half-Pool Cap as PC DN: max floor(dice/2)). Encounter Forge can now assign DN to generated NPCs.

### Fixed

- **NPC sheet · DR % / Spell Resistance:** Stat-block DR% and Spell Res were wiped by Passive mechanics aggregation in `prepareDerivedData`, so sheet DR often never reached Armor→DR mitigation. Block values are re-applied after aggregation.

## [0.9.502] - 2026-09-18

### Fixed

- **NPC sheet · Phase / Power trash:** Deleting a boss phase (or an extra power) no longer left ghost entries behind. Foundry merges object-shaped `phases` / `attackValues`, so the trash now writes Foundry `-=` delete keys for leftover indices. Phase-tab trash sits outside the tab link so the click reliably hits delete.

## [0.9.501] - 2026-09-18

### Changed

- **NPC sheet · Boss phases UX:** „Neue Power“ sits under the extras list (not beside the header). Phase tabs carry a trash icon (no Delete-Phase bar). Clicking a phase tab sets the radial active phase; each phase opens with Attack / Move / Reaction on top. Extra powers can be copied to another phase via → Phase….

## [0.9.500] - 2026-09-18

### Fixed

- **NPC sheet · Extra-Power Specials:** Clicking „+“ to add further specials on extras (or phase powers) was silently reverted — extras-list preserve still ran on specials writes and truncated the new row via `mergeNpcAttackSpecials`. Specials updates now skip that preserve, and attack-row merges keep a longer specials list when the submit grew.

## [0.9.499] - 2026-09-18

### Fixed

- **NPC sheet · Attacks / Round per phase:** ATK was a global readonly field derived from power copies, so you could not set attack actions freely per boss phase. Each phase (and root NPCs) now has an editable Attacks/Round (1–20). Combat uses that value for the active phase; per-power Angriffe/Runde stays the radial-copy limit.

## [0.9.498] - 2026-09-18

### Fixed

- **NPC sheet · Melee/Range wipe:** Nested Handlebars `../phaseIndex` inside phase attack/specials/#each was empty, so Range/AoE writes hit `system.phases..attackValues.N`, turned `phases` into a corrupt object, collapsed the sheet, and replaced power names (e.g. Ruinous Pulse → Waffenangriff). Templates now use the block-param `phaseIndex`; targeting writes reject empty path segments and no longer fall back to dotted updates; live name/pool fields are flushed with Range/AoE toggles; form submit keeps existing phases if a bad expand would empty them.

## [0.9.497] - 2026-09-17

### Added

- **Combat Carousel · GM action refund:** Per combatant `+A` / `+M` / `+R` (GM only) refunds one spent Attack, Movement, or Reaction this round — safety net when a flow fails mid-combat.

## [0.9.496] - 2026-09-17

### Fixed

- **Token movement out of combat:** No more yellow warning „Bitte zuerst im Token-HUD eine Movement-Aktion wählen“ when dragging tokens while no combat is started. The Movement-action gate only applies during an active combat.

## [0.9.495] - 2026-09-17

### Fixed

- **Application window header (Close / UUID / ⋮):** Same Foundry faded-ui lock (`inert` + `pointer-events: none`) left only the drag-hand cursor on Character sheets and other apps. Unlock now covers `.window-header` controls; Mastery sheets force `pointer-events: auto !important` on those buttons.

## [0.9.494] - 2026-09-17

### Fixed

- **Sidebar Create Folder / Create Actor / Create Scene / Create Item:** Folder-header and directory create buttons stuck with Foundry `inert` + `pointer-events: none` (header toggle still worked). Faded-ui unlock now covers `#sidebar` directory/folder create controls the same way as scene-controls. Explains why Mastery-injected Artifact Builder buttons still worked (they never got `inert`).

## [0.9.493] - 2026-09-17

### Fixed

- **Foundry faded-ui / Scene Controls:** `#scene-controls` (and sidebar tabs) often sit at `pointer-events: none` + low opacity. Listeners on that root never fired, so clicks fell through to `#board`. Unlock now runs on `document` capture by geometry and forces `pointer-events: auto` while the cursor is over the chrome.

## [0.9.492] - 2026-09-17

### Removed

- **Scene Editor · EDIT SCENE button:** Temporarily removed from the Scenes sidebar so Create Scene / Create Folder stay clickable. Scene editor UI stays disabled until a separate pass.

### Added

- **Hit Blocker Probe:** Global overlay logger (Ctrl+Alt+H or `game.masteryHitProbe.enable()`). Shows `elementsFromPoint` under the cursor, red-outlines suspicious transparent `.window-content` hosts, and logs on click who received the event vs who sits on top.

### Fixed

- **Known NPCs bar / Combat Carousel:** Application `.window-content` chrome no longer receives pointer events (same empty-hitbox class as the scene editor toolbar).

## [0.9.491] - 2026-09-17

### Fixed

- **Scene Editor · Wall / Door drawing:** Click–click chaining no longer overwrites the start point; canvas pointer capture keeps the second point committing when the cursor leaves the board; door/window width is clamped to the host wall. Toolbar Application `.window-content` no longer steals hover/clicks over the map.

### Added

- **Scene Editor · Hover Probe:** Opt-in GM debug HUD listing `elementsFromPoint` under the cursor (z-index / pointer-events).
- **Scene Editor · Wall lesson JSON:** Export describing prepared walls/doors (normalized geometry, openings on hosts, clustering, drawer recommendations) for algorithm/UX tuning.

## [0.9.490] - 2026-09-04

### Changed

- **Table Character Sheet:** Section title **Skills** (was Learned Skills). Power ranks print as **Rank** (was Stufe); baseline tag is **Basic** / Standard Maneuver. Minor Expressions header is English-only.
- **Minor Expressions catalog + UI:** Full English translation of taglines and tier text; dialog/sheet labels (Tier, Save, Cancel, etc.) are English.
- **Safe Movement:** Copy now says it does not provoke **movement-triggered Attacks / Reactions** (no longer “opportunity attacks”).

## [0.9.489] - 2026-09-04

### Fixed

- **Safe Haven Rest · Reroll Points:** Rest restores Reroll Points from the **Disadvantage total** (and syncs `faithFractures.maximum`). Previously a stale/zero maximum skipped the refresh, so points stayed spent after rest.

### Changed

- **Table Character Sheet:** Removed duplicate Reroll boxes under Disadvantages (header only). Minor Expressions use label is just **Uses**. Attribute value boxes and ladders share one left edge (fixed 18mm label column) so rows no longer shift with name length. Reroll tick boxes on the printout stay empty for table marking; remaining uses are the number above.

## [0.9.488] - 2026-09-04

### Fixed

- **Table Character Sheet · Reroll Points boxes:** Empty checkbox squares with clear gaps and borders (no more solid fill / diagonal slash that looked like “two lines”). Spent points show a plain **×** inside the box; dark theme uses a bright border so each field stays readable on charcoal.

## [0.9.487] - 2026-09-04

### Fixed

- **Table Character Sheet · Dark theme contrast:** Attack/Damage roll lines on Powers & Combat use light heading labels plus a brighter blue value color (readable on charcoal). Stone Dashboard “Regenerating X Stones per Round” uses a dark panel with light text instead of near-white-on-white. Attribute color accents on the Stone Dashboard are lifted for dark backgrounds.

### Changed

- **Table Character Sheet · Minor Expressions:** Expressions sit side-by-side in one compact row (single-line ellipsis), with bilingual EN/DE titles (`Minor Expressions · Kleinere Expressionen`, `Uses / Rest · Nutzungen / Rast`). Perception and skill category spacing tightened so Page 1 fits better after the larger skills block.

## [0.9.486] - 2026-09-04

### Fixed

- **Table Character Sheet · Reroll Points:** Header Reroll Points are derived from **Disadvantage points** (live calculation from id + details), not a stale `faithFractures.maximum` (often stuck at 8). Remaining uses still come from `faithFractures.current`. Boxes no longer overflow/wrap awkwardly in the meta strip.

## [0.9.485] - 2026-09-04

### Added

- **Table Character Sheet · Print themes:** Choose **weiß** or **schwarz** from the sheet header menu (same charcoal look as Quick Play). Equipment-Modul is available in both themes too.

## [0.9.484] - 2026-09-04

### Fixed

- **Skill rank ceiling:** Character skill ranks are clamped to **MR × 4** on every actor write (`_preUpdate`), so Free XP, imports, and other paths cannot push a skill past the cap.
- **Table / Quick Play Character Sheet · Skills:** Combat Reflexes now shows use boxes on Page 1 (no longer italic-only name). Attribute labels use normal style instead of `<em>`.

### Changed

- **Table / Quick Play Character Sheet · Skills:** Skills are grouped by category (Physical, Knowledge & Craft, Social, Survival, Martial). **Perception** sits elevated at the top with its three dice pools (Wits / Intellect / Resolve) as separate chips.
- **Interactive Character Sheet · Perception:** Perception category is visually elevated at the top of the skills tab.

## [0.9.483] - 2026-09-03

### Fixed

- **Table Character Sheet · Page 1 Learned Skills:** Skill dice pools now use the same full-/half-pool rule as the live sheet (rating ≥ 2×MR → full attribute pool; otherwise floor(attr/2)). Half-pool entries are marked with **½** and distinct styling.

## [0.9.482] - 2026-09-03

### Changed

- **Table Character Sheet · Page 1 Health / Stress:** Vitals block stretches to the full width of the right column (Attributes edge → page margin). Height unchanged.
- **Table Character Sheet · Page 1 Learned Skills:** Print the full skill catalog (trained and untrained) in a **3-column** grid so entries wrap on page 1 instead of spilling to the next page.

## [0.9.481] - 2026-09-03

### Changed

- **Table Character Sheet · Page 1 layout:** Health/Stress vitals no longer stretch to the page bottom — the block closes at content height. Disadvantages sit under Attributes (left); Minor Expressions under Health/Stress (right). Learned Skills spans full page width below whichever side ends lower.
- **Table Character Sheet · Page 1 Temp HP:** Larger write-in box in the Health header (width and height).

## [0.9.480] - 2026-09-03

### Changed

- **Table Character Sheet · Page 1 Health / Stress:** Replace per-HP checkbox grids with a compact **Total** field (pre-printed max per level) plus a larger **Lost** write-in box with a faint watermark (`Lost Health Points` / `Lost Stress`), including Breakdown.
- **Table Character Sheet · Page 1 layout:** Minor Expressions and Disadvantages sit side-by-side directly under Attributes; Learned Skills fills the remaining left-column space below.

## [0.9.479] - 2026-09-03

### Changed

- **Table Character Sheet · Page 1:** Move Minor Expressions and Disadvantages under Learned Skills (left column) so Health and Stress can use the full right column.

## [0.9.478] - 2026-09-03

### Changed

- **Evade rules sync:** Reactions / Active Buffs docs and catalog curves aligned to the post-reprice Evade math (+1 Evade = 20 PP Reaction / 15 PP Active Buff).
- **Elorian Stride · Otherworld Reflex:** Stages now pull Reaction: Evade at PL **2 / 4 / 6** (+2 / +4 / +6) instead of the default Basic/Improved/Greater 4/10/16 band.
- **Serpent Scales · Serpent Evasion I:** Stages at Active Buff: Evade PL **3** (+6 Evade) to match the Players' Guide exclusive profile.

## [0.9.477] - 2026-09-03

### Changed

- **Table Character Sheet · Page 1 Core Combat:** Move Invisibility to the end of the enumeration strip.

## [0.9.476] - 2026-09-03

### Changed

- **Table Character Sheet · Page 1 Core Combat:** One enumeration strip with hard separators (Attack, Weapon Damage, Evade, Armor, Invisibility checkbox, Movement, Damage Negation, Damage Reduction, Parry). No nested pairings / dotted sub-rows; absent defenses still print as `0` / `0%`.

## [0.9.475] - 2026-09-03

### Changed

- **Table Character Sheet · Page 1 Core Combat:** Always show Damage Negation under Attack, Damage Reduction under Weapon Damage, and Parry under Evade (print `0` / `0%` when the passive is absent).
- **Table Character Sheet · Page 1 meta:** Echo, Mastery Rank, and Reroll Points (renamed from Faith Fractures) share one thick horizontal strip; Reroll Points include strike-off boxes.
- **Table Character Sheet · Page 2 Initiative:** Force a single-line strip — Combat Reflexes stays inline after the roll; Init Left is a real write-in box.

## [0.9.474] - 2026-09-03

### Changed

- **Table Character Sheet · Page 1:** Character portrait no longer has a border frame.
- **Table Character Sheet · Page 2 Stone Powers:** Removed group/section frames; stop clipping the power lists so all four abilities per pool can show in the remaining page space.

## [0.9.473] - 2026-09-03

### Changed

- **Table Character Sheet · Page 3:** Passives and Specials Affecting You share one bottom row (Specials ~⅓ width keeping token height, Passives ~⅔). Pinned to the page bottom so Active/Reaction areas keep room above.

## [0.9.472] - 2026-09-03

### Changed

- **Table Character Sheet · Page 2 Initiative:** Single compact row — Combat Reflexes sits inline after the roll; Initiative Left is a write-in box; less vertical padding so the strip uses less height.

## [0.9.471] - 2026-09-03

### Changed

- **Table Character Sheet · Page 3:** Removed the dashed ACTIVE circle marker above Active Buffs. Active cards share a 3-column grid with Buffs — a third Active column sits above the Buff stack instead of wasting that strip.

## [0.9.470] - 2026-09-03

### Changed

- **Table Character Sheet · Page 3 Active Buffs:** Use checkbox sits after the Power name; each Active Buff card adds a compact `ROUNDS:` tick row with one box per Mastery Rank (standard Active Buff duration). Same inline checkbox placement on other Power cards.

## [0.9.469] - 2026-09-03

### Changed

- **Weapon Damage formula:** Artifact weapons are now `profile base + (level − 1)` — one-handed L1 = 2d8 / L2 = 3d8; two-handed L1 = 4d8 / L2 = 5d8 (fixes the previous off-by-one that showed 4d8 for a L2 hand weapon).
- **Table Character Sheet · Page 1:** Core combat label is **Weapon Damage** and shows equipped weapon damage only (no Power / Basic Attack MR dice).
- **Table Character Sheet · Page 3:** Basic Attack is off by default (`showBasicAttack: false`); Basic Reactions remain. Passives flow horizontally above a larger Specials tray; Active/Reaction columns use space more densely.
- **Stone Power · Phasing:** Starts at T2 (no T1), charges **1 / 2 / 3** at T2 / T3 / T4, **once per combat**, charges persist until spent (not per-round). Print shows `ONCE PER COMBAT □`.
- **Table Character Sheet · Page 2:** Learned Combat Reflexes usage boxes sit in the Initiative header (not duplicated on Page 1 Learned Skills).

## [0.9.468] - 2026-09-03

### Fixed

- **Release CI:** Updated Combat Senses print regression — Table Character Sheet page 3 no longer prints a Sense Slot block (config remains on the interactive sheet). Unblocks GitHub Release for the table-sheet line (v0.9.465–v0.9.467 tags existed but releases failed this test).

## [0.9.467] - 2026-09-03

### Changed

- **Table Character Sheet · Page 2 Stone Powers:** Powers with a real once-per-combat restriction (currently Initiative Boost only) show a compact `ONCE PER COMBAT □` line under the summary for table tracking. Powers without that restriction are unchanged.

## [0.9.466] - 2026-09-03

### Changed

- **Table Character Sheet · Page 3:** Specials Affecting You roughly half height, pinned to the bottom under Movement so Active cards keep vertical room; Passives sit beside it.

## [0.9.465] - 2026-09-03

### Changed

- **Table Character Sheet · Page 3:** Title hint in parentheses; Passives get tick boxes; Specials Affecting You enlarged with in-field Start-of-Turn reminder (Tick / Natural Special Recovery MR / Decay 1); Same-Special cap under the tray; Combat Reminders box removed.

## [0.9.464] - 2026-09-03

### Changed

- **Table Character Sheet · Page 2 Stone Powers:** Quick Play style — one short summary (`+N per Tier` or listed values), then T1/T2/T3 cube lanes (1 / 2 stacked / 2×2). No repeated T1/T2/T3 text lines. Cube slots ~6 mm. T4 omitted (eight cubes too wide).

## [0.9.463] - 2026-09-03

### Changed

- **Table Character Sheet · Page 2:** Stone Dashboard is now a compact Initiative / Attribute-pool / Exhausted header plus a full Stone Power reference (~75% of the landscape page). Ready/Burned/Sealed drop zones removed; physical ~8 mm cube slots sit on attribute pools and Exhausted. Powers list published T1–T4 effects with wave costs (no phantom T1 on ramp powers).

## [0.9.462] - 2026-09-03

### Changed

- **Table Character Sheet:** The standard printable character sheet is now a three-page table sheet — (1) cleaned portrait Character Sheet with Core Combat, large pencil Health/Stress, learned-only Skills, and compact Disadvantages; (2) landscape Stone Dashboard with physical cube zones (Ready / Exhausted / Burned / Sealed / Colorless), Attribute pools, and Initiative Exchange; (3) landscape Powers & Combat with precomputed Attack/Damage, Active Buff marker, Basic Reactions, large Specials token tray, and short combat reminders. Equipment and Summons are optional modules (header: Equipment-Modul), not part of the three core pages. Quick Play remains the separate one-page print.

## [0.9.461] - 2026-09-02

### Fixed

- **Combat Statistics (Attributes):** Always-on **Passives** now fold into Evade, Armor, and Initiative totals and breakdowns (not Active Buffs). Parry, Damage Reduction, Damage Negation, and Phasing appear as Passive Defenses when owned.

## [0.9.460] - 2026-09-02

### Changed

- **Light Armor Artifact Evade:** +3 → +12 (was +2 → +11). Armor totals unchanged (4→8). Seed version **52**.

## [0.9.459] - 2026-09-02

### Changed

- **Artifact Body Armor:** Every Artifact Body Armor now grants **Armor + Evade on slot A** (two modifiers). Progressions follow the new Light / Medium / Heavy tables (Light Armor 4→8 & Evade +2→+11; Medium Armor 8→12 & Final Evade −1→+3; Heavy Armor 12→16 & Final Evade −4→−2). Medium/Heavy keep Initiative and Physical Skill penalties; Final Evade already includes the class −2/−4. Edit Artifact Node shows both A rows and auto Armor/Evade from the weight-class tables. Seed version **51**.

## [0.9.458] - 2026-09-01

### Changed

- **Artifact XP costs:** Banded by the **new** level reached — L1 free after Attunement; L2–3 = 8 XP; L4–6 = 16 XP; L7–9 = 32 XP; L10 = 64 XP. One level per Upgrade Step. Spend, refund, XP recalc/history, Evolution dialog, Progression Hub, and Artifact sheet all use the banded table.

## [0.9.457] - 2026-09-01

### Fixed

- **Soul Sigil (Silver Veil):** Armor follows the paired Light Armor table (4→8), not a flat +4 stacked on the Light base (which double-counted to 8). Evade stays +2…+11 from L1. Source rows show clean Light Armor totals; Evade is no longer parked on slot B (which suppressed it until L4).

## [0.9.456] - 2026-09-01

### Fixed

- **Evade reprice:** Passive / Reaction / Active Buff Evade curves corrected after a PP math error (pure Passive/Reaction Evade now +1…+16; Active Buff Evade +2…+32; combined lines halved accordingly). Catalog values win over stale baked item levels; opening a character sheet resyncs owned template-backed powers.
- **Soul Sigil:** Light Armor (+4 flat) plus Silver Veil Evade starting at +2 (+1/level → +11 at L10).
- **Elorian Stride:** Feet Evade uses paired bands (+1 L1–2, +2 L3–4, … +5 L9–10).

## [0.9.455] - 2026-09-01

### Fixed

- **Quick Play sheet:** Always-on Passive Evade/Armor now add into the printed totals and source lines. The Phasing tick strip is a shared defense-special slot: Phasing, or else Damage Negation, or else Parry (never more than one; empty when none).

## [0.9.454] - 2026-09-01

### Fixed

- **Range bands removed:** Only the flat maximum range remains (Players Guide). Quick Play no longer prints leftovers like `Ranged 10 m · 16 · 32m` from old `10/16/32m` strings. NPC sheet drops the Short field; print/radial/targeting show `Ranged X m` only.

## [0.9.453] - 2026-09-01

### Fixed

- **NPC sheet:** Base Weapon Attack (and other attack/reaction) Specials no longer snap closed without sticking. Form expand used to turn `specials.0` into an object and wipe the choice on re-render; specials are coerced/merged, and the select writes through a dedicated update path.

## [0.9.452] - 2026-09-01

### Changed

- **NPC print sheet:** Full page and compact Kampfstreifen use the same dark Quick Play palette (#141210 / #e6e1d6) instead of white/cream.

## [0.9.451] - 2026-09-01

### Fixed

- **Quick Play sheet:** Phasing tick boxes count Passive start charges, Reaction Ghost Slip, and Active Buff augments (including Artifact lines). Longbow / ranged Weapon Sets print only the flat maximum range (e.g. `32 m`), never stale `system.range` or short/long bands.

## [0.9.450] - 2026-09-01

### Changed

- **Quick Play sheet:** Attribute Stone Powers show T1–T3 cost boxes only (T1 one pip, T2 stacked pair, T3 2×2). Ramp powers start at T2; effect fluff is gone. Artifact Support still gold-fills prefilled tiers.

## [0.9.449] - 2026-09-01

### Changed

- **Quick Play sheet:** Removed the Artifacts inventory block. Artifact-granted powers sit under Powers with a source label; weapons stay in Weapon Sets; Evade/Armor cores show live calculation sources; Stone Power Support appears on the supported Stone Power (e.g. Soul Sigil on Vitality Temporary HP). Move/Init stay compact; Evade/Armor get the wider columns for their breakdowns.

## [0.9.448] - 2026-09-01

### Changed

- **Quick Play sheet:** The Sets block is labeled **Weapon Sets**.

## [0.9.447] - 2026-09-01

### Changed

- **Quick Play sheet:** Powers columns balance by item count. A long Active list splits across columns so Passive / Active Buff / Reaction are not left with empty space beside them.

## [0.9.446] - 2026-09-01

### Changed

- **Quick Play sheet:** Basic Attack is no longer printed on the compact sheet (full sheet / battle page can still include it).
- **Token radial:** Basic Attack is hidden by default. Players must uncheck it under Token-Radial → Standard-Manöver to show it.

## [0.9.445] - 2026-09-01

### Changed

- **Quick Play sheet:** Weapon Sets sit side by side like Minor Expressions (title + kind in the header, one flowing stats line). Power tiles also pack horizontally when space allows.

## [0.9.444] - 2026-09-01

### Fixed

- **Quick Play sheet:** Melee powers use only melee Weapon Set WD; Ranged powers use only ranged WD. A Longbow without Ranged Single Attack no longer pretends to feed melee Power cards — it shows under Basic Attack (Melee/Ranged lines) with a note that the ranged set needs a Ranged attack power.

## [0.9.443] - 2026-09-01

### Fixed

- **Quick Play sheet:** Melee Power cards now take Weapon Damage from the prepared Weapon Sets (active set first, then the other set) instead of falling back to Unarmed 1d8 when the active set is ranged. Chosen Specials on catalog damage powers print correctly (e.g. `WD 5d8 + 2d8 + Sundered(5)`).

## [0.9.442] - 2026-09-01

### Added

- **NPC Kampfstreifen:** Compact printable combat strips with precalculated attack lines (pool+keep, damage, range, Spell TN, specials, ×/R). No skills or attributes — just defenses and ready-to-use attacks. One strip per boss phase; open from the NPC sheet header.

## [0.9.441] - 2026-09-01

### Added

- **Quick Play sheet:** Prepared weapon Sets sit between Skills and Powers as compact tiles (damage, range/melee, traits, specials) — weapons only for now.

## [0.9.440] - 2026-09-01

### Fixed

- **Foundry chrome:** Sidebar tabs and Scene Controls no longer stick in Foundry’s faded-ui `inert` / `pointer-events: none` state when a tooltip or leftover Mastery overlay steals hover. Tooltip passthrough re-applies after canvas ready and tooltip recreation; capture unlock restores clicks; Escape / ready clears stuck epic-roll and targeting overlays.

## [0.9.439] - 2026-08-31

### Fixed

- **Character creation:** Skill +/− now moves in steps of 4 (0 or 4 only), so 40 points fill exactly 10 skills. Power display names can be typed again during creation. Sheet action buttons (Add Disadvantage and the other creation controls) keep their hover look but no longer lose the click to Foundry’s tooltip.

### Changed

- **Quick Play sheet:** Minor Expressions sit in one row. Power categories pack side by side (short groups stack) so Artifacts fit cleanly on the same page.

## [0.9.438] - 2026-08-31

### Changed

- **Quick Play sheet:** Final one-page polish. Minor Expressions sit between Stone Powers and Skills and are no longer listed as Powers. Trained skills always show four Skill Point boxes. Health, Temp HP, and Stress use writable tracker fields. The “Quick Play” footer is gone, body type is slightly larger, and the printed page stays dark to the physical edges.

## [0.9.437] - 2026-08-31

### Changed

- **Character sheet:** The one-page print is now the Destroyed Faith Quick Play sheet. Same A4 portrait, 10 mm margins, and browser PDF download as the full sheet. Attribute / Stone modules and trained-only skills stay; the header adds Faith Fractures, INIT as MR d8, Health penalties, Temp HP, Stress Breakdown, Initiative Left, Colorless Stones, and Phasing. Bounding Leap sits with the powers. Melee Damage + Special uses the live catalog dice (T6 at PL 2 is +1d8). Power and Artifact play text is no longer cut off with ellipsis.

## [0.9.436] - 2026-08-31

### Added

- **Character sheet:** A one-page dark compact print (Kompaktbogen) uses the same A4 portrait, 10 mm margins, and browser print/PDF export as the full sheet. It shows only play values, trained skills, powers, Echo, and artifacts, plus the character portrait.

## [0.9.435] - 2026-08-31

### Changed

- **Artifacts:** Level 1 is free and artifacts start active. Players can still turn one off. Grant, import, Echo, and a one-shot world migration wake existing items and clear leftover Link-Stone flags.
- **Stone Powers:** Crit / Elorian Focus Support gold-fills the printed upper tiers (Focus I fills T3; the player still pays T2). Exchange Passive cost stacks per combat (1, then 2, then 4…) and Exhausts stones instead of Burning them. After round 1, Passives stay locked until that cost is paid.

### Fixed

- **Character sheet:** Attribute and print pages no longer show “Blocked by Artifact”. Spendable pools, round refill, recovery, and the next fight use the full attribute capacity — leftover attunement flags never reserve a Stone.

## [0.9.434] - 2026-08-31

### Changed

- **Combat carousel:** Passives move into Stone Powers. A glowing full-width button sits above Initiative Exchange and opens the existing Passives picker. Empty slots get a stable default (typically two at MR 2); the last confirmed pick stays. The carousel name opens that dialog; the GM Passives/Stones summary rows under each portrait are gone.

## [0.9.433] - 2026-08-31

### Fixed

- **Artifacts:** Elorian Focus / Crit Stone Power Support copy no longer mentions a payable Tier 1. Crit starts at Tier 2.

## [0.9.432] - 2026-08-31

### Changed

- **Encounter Forge:** Party analysis now uses the same combat aggregators as live Foundry (effective Evade, Armor, SR, DR, Ward, Damage Negation, Phasing). Each selected PC gets Baseline / Sustained / Burst profiles. Legal attacks are Basic (Weapon + MR × 2d8), Power only when combat actually combines them, and Spells at 8 × caster MR. Temporary Stone extra actions count in Burst only. Review hit chance uses the same TN as the solver; defense share is labeled Mitigation-Anteil. If Attack Pool 20 cannot reach the target hit chance, the encounter is flagged instead of a silent near-miss.
- **Stone Powers:** Parry, Crit, Damage Negation, Spell Action, Damage Reduction, Not a Target, Phasing, and Extra Attack have no Tier 1. They start at Tier 2 (2 / 6 / 14 Stones total). Support cannot activate Tier 2. The first UI box is Tier 2, and each of these abilities leads its attribute list.
- **Minor Magic:** Holders can Use, Give, or Give Back from the Minor Magic tab and the Equipment context menu. The creator cannot make new items until a given item is used, given back, or dismissed.

### Fixed

- **Character sheet:** The white stripe under combat stats now matches the dark sheet; content is inset with the rest of the layout.
- **Encounter Forge:** The Phasen/Adds continue button matches the other wizard buttons so it no longer looks disabled.

## [0.9.431] - 2026-08-31

### Changed

- **Artifacts:** Attunement / Binding Ritual is one-time and free — it no longer permanently reserves a Stone. After Attunement the artifact awakens at Level 1 at no XP cost; further levels still cost 8 XP. The Mastery Rank Artifact Level Gate is restored (MR 1→1, MR 2→2, MR 3→4, MR 4→6, MR 5→8, MR 6+→10). Existing over-cap artifacts are flagged, not reduced.
- **Minor Magic:** Equipped Item/Artifact Actives may be stored. Values from those sources never exceed the Artifact Level 4–6 / Power Level 10 band.
- **Stone Power Support:** Support cannot activate a blank-T1 ability's first effective tier. Elorian Focus, Ringchain of Kept Names, and Heartseeker are flagged for a later Level Progression review.
- **Echo and combat parity:** Halfling / Ringchain, Sentinel Frame pool + Special Reduction, Titan Scars as a single artifact, and remaining rulebook combat cleanup. NPC Reaction defaults are unchanged. Deathless remains WIP.

## [0.9.430] - 2026-08-31

### Changed

- **Rules parity:** Align Foundry math and combat with the current Core Rulebook — Spell TN, health-penalty index, Cleanse/Natural Recovery, Root, Blight, Death Check, Safe Haven / Night / Day Rest, First Aid, burned and sealed Stones, opposed skills, Aid, Threatened Ranged, Disengage, summons, rituals, weapon properties, flat ranges, and Echo artifact tables (speeds 8 m, Elorian Focus, Stonebound Soles, Dragon Head/Claws, Wyrm Scales).
- **Encumbrance and range:** Load now affects Movement only (Encumbered / Overloaded). Weapon ranges are flat maxima; range-band pool cuts are gone.
- **Artifacts:** Ring/Amulet Base Value 3 with a combined cap of 4. Artifact activation no longer costs a Stone or gates level by Mastery Rank.

### Added

- **Combat and items:** Absorption, Damage Negation, Mind Probe / Mental Control, Word of Recall mark tracking, inventory item rotation, Drop Load, Reload / Load weapons, Light off-hand, and NPC per-attack Keep.

### Removed

- Undocumented legacy extras where the current book does not support them: encumbrance dice penalties, artifact MR level gate, and the 1-Stone artifact link cost.

## [0.9.429] - 2026-08-30

### Added

- **Encounter Forge:** Replaces the Encounter Generator. You pick the fight — party, main enemies, defenses, concrete attacks, phases, adds. The generator solves how strong those choices may be against the selected characters. No difficulty, rank, or style sliders, and no random rerolls. Review shows expected phase length, per-PC threat, and warnings. Generated NPCs write real sheet fields (Evade, Armor, Spell Resistance, DR%) instead of fake attributes.

### Fixed

- **Combat carousel:** The rail sits flush with the top of the screen. Round/shutdown buttons stay in a tight header row; cards start immediately below. The dark panel shrinks to the cards instead of leaving a tall empty band over the map.

## [0.9.428] - 2026-08-29

### Fixed

- **Combat carousel:** Portrait cards stay pinned to the top of the rail. They can grow downward; Next Turn and the side icons stay aligned to the card header instead of sliding down with the extra height.

## [0.9.427] - 2026-08-29

### Changed

- **Combat carousel:** Players no longer see Next Turn on NPC portraits.
- **Combat HUD:** The token tray is a bit larger. Double-click a coin to flip it.

### Fixed

- **Combat HUD:** Switching back to the GM account no longer keeps a player’s coin tray. The GM only sees coins for NPCs or summons they actually run.

## [0.9.426] - 2026-08-29

### Fixed

- **Combat HUD:** Switching character, logging back in, or joining a fight already in progress rebuilds the token tray from the actor’s Specials (e.g. Sundered 3 → three tokens).

## [0.9.425] - 2026-08-29

### Added

- **Combat HUD:** A personal diminishing-special token tray sits left of the macro bar during combat. It shows one 1er token per stack point, can be rearranged, and applies Natural Special Recovery (one Special, full MR) after Ticks.

## [0.9.424] - 2026-08-29

### Changed

- **Print sheets:** Battle page keeps a small Status Tokens pocket under Movement, next to Combat Senses. Combat Senses and Passives are tighter so the pocket fits. NPC print has the same compact drop zone. Faint reminder: Tick, Natural Recovery (MR), and 4 × MR application cap.

### Fixed

- **NPC sheet:** HP fields are labeled Current / Max. The leftover `(0)` health-bar penalty is no longer shown. The name sits on its own row above Portrait / Token. Side and Type labels are English.
- **Character print:** Stone Powers page has an Initiative Exchange strip — leftover Ini and Colorless Stone boxes sit above the pools so you can convert and then spend.

## [0.9.423] - 2026-08-29

### Changed

- **Encounter Generator:** Suggested specials stay around 3–4 (not 12), martial AoE is a 2 m melee swing with a 3 m radius (not a 16 m blast), armor is the real sheet value (party armor + rank, not MR), damage dice are capped by rank, and HP is less padded. Enemy MR is never more than one rank above the party; the preview warns when that cap is reached.
- **NPC sheet:** Attack and damage dice are typed numbers (1–80 d8), not a dropdown. Every NPC attack defaults to 1d8 Stress. Melee AoE is around self (no extra reach). Creature type **Undead** is now **Deathless**; Requiem targets Deathless (old Undead values still count). Generated NPCs can be renamed.

## [0.9.422] - 2026-08-29

### Fixed

- **Encounter Generator:** Archetype presets include the new loadout fields so the production build (and the release ZIP) succeeds.

## [0.9.421] - 2026-08-29

### Changed

- **Encounter Generator:** You can set how many Hauptgegner to create (identical copies or separate kits), pick two-handed / one-hand / ranged loadouts, lock 1 single + 1 AoE per round, type 1–2 reactions, and see or override HP, armor/MR, evade, and base damage before generating.

## [0.9.420] - 2026-08-29

### Fixed

- **Safe Haven Rest:** The left Mastery toolbar button opened the confirm dialog many times per click. It now opens once.
- **Add Power:** Dropdowns use dark text-on-field colors so Category / Kind / Power stay readable.
- **Artifact sheet:** The window title is just the artifact name, not `TYPES.Item.artifact:`.

## [0.9.419] - 2026-08-29

### Changed

- **Add Power:** After creation, Combat Package Wizard / Manual Combat Package are gone. Players buy a new Power at Level 1 (1 XP) from a clearer picker that hides Powers they already have. The Powers list stays expanded.

## [0.9.418] - 2026-08-29

### Changed

- **Character sheet:** Tab icons are larger and stretch across the full rail. GM Tools left the banner and sit as a three-dot menu in the header, GM-only.

## [0.9.417] - 2026-08-29

### Changed

- **Character sheet tabs:** The side bookmarks are gone. Icon cards sit on a raised rail under Portrait / Token / MR / XP / Rerolls / Name; hover shows the name, and the active tab is larger and hangs into the sheet.

## [0.9.416] - 2026-08-29

### Added

- **Equipment slots:** Right-click Head, Ring, Offhand, Consumable, Feet, and the other paperdoll slots to pick a matching inventory item. Drag-and-drop still works.

### Changed

- **Calendar:** The Journal sidebar control is a labeled button (Kalender / Calendar), not a small unmarked icon.
- **Character sheet tabs:** The right-side bookmarks sit in two columns and stay on screen on short monitors. Disadvantages is labeled Dis Ads.
- **Minor Magic Give:** The recipient list is only player characters, not NPCs or GM-only character sheets.

## [0.9.415] - 2026-08-29

### Added

- **Artifact sheet:** Double-clicking an artifact on a character now has the same Activate / Upgrade (8 XP) buttons as Artifact Evolution, including the GM free upgrade.

### Changed

- **Scene toolbar:** Divine Clash Start / Reveal / End Round / Reset are removed from the Mastery sidemenu while that feature is being rebuilt. Safe Haven, Unluck, and Important NPCs stay.
- **Important NPCs:** The player bar has a grip handle so you can drag it anywhere. The position is remembered per client.
- **Elorian Focus:** Descriptions match Crit as it works now — first real tier is 2 stones. Focus I / II / III pre-fill Crit T3 / T4 / T5; you still pay from Tier 2 up, not a fake Tier 1.

## [0.9.414] - 2026-08-29

### Added

- **Unluck / Misfortune:** Session-start Unluck is rolled automatically for the GM (Rank 1 = 1d8/2, Rank 2 = 1d8, Rank 3 = 2d8). A GM menu on the Mastery scene toolbar shows the pool, last rolls, spend reasons, and Start / Roll again / New session.
- **Important NPCs:** Players get a portrait bar (name + click-to-enlarge). The GM releases who appears, from the Mastery toolbar or the NPC sheet.
- **Artifact Progression:** Artifact cards are spaced and show flavor + abilities at the top. Upgrade (level 2+, 8 XP) is disabled when you do not have the XP.
- **Artifact alternative image:** Every artifact can carry a second portrait (`imgAlt`). Staff of the Dark and Lantern of the Hollow Star use the Nethrion renders, plus the combined magic picture as the alternative.

### Fixed

- **Power tables:** Expanded power preview now shows the real Special and its rank (`Ruin(3)`, `Root(2)`), not a lowercase name without parentheses.
- **Lantern of the Hollow Star:** Three Stone Functions as written — L1 Resolve Battery, L2 fixed Resolve Pool, L3 Recovery. Glow / Soul Reserve extra tracks are gone.
- **Shadowgrave Armor:** L2 Deathly Reprisal is the Counter Damage + Push Reaction. L3 Hands of the Grave is the Ranged AoE Special with Root. Both are catalog Powers, not authored extras.
- **Staff of the Dark:** All three lines are catalog Spells — Might of the Dark is Melee AoE Hex, Life Taken is Ranged Single Attack, Vision of the End is Ranged Single Ruin (Soulburn is gone).

## [0.9.413] - 2026-08-28

### Changed

- **Stone Powers:** Attribute headings (Might, Agility, …) are collapsible. Rows with no freely spendable stones of that attribute start collapsed; you can still open them. Ramp powers no longer show a fake Tier-1 drop slot — they start at 2 stones.
- **Skill Use Boxes:** The four boxes behind each skill now follow the current Mastery Rank (MR 2 → 2 per box, MR 3 → 3 per box). All four fill only when the full MR × 4 pool is invested.
- **Minor Magic:** Items can be given to other characters (Give button or drag). They still count against the creator’s Mastery Rank limit until used or dismissed.

## [0.9.412] - 2026-08-28

### Fixed

- **Stone Powers:** Pool blocked reasons are in English. Empty leftover pools no longer show as "spent this round" when a fight is just starting — Round 1 refills to full during prepare and on a cold combat start.

## [0.9.411] - 2026-08-28

### Added

- **Special Application Limit:** A creature may receive at most 4 × Mastery Rank new points of the same Diminishing Special in one combat Round. Excess is ignored and announced on the applying chat message.
- **Natural Special Recovery:** After Ticks at turn start, a creature reduces negative Diminishing Specials by a total equal to its Mastery Rank. Characters assign the split in the Stone Powers dialog; unused reduction is lost.

## [0.9.410] - 2026-08-22

### Fixed

- **Character Import:** Homepage imports may now have zero disadvantages (0–8 points). The Import Character dialog scrolls so Validate stays reachable.

## [0.9.409] - 2026-08-21

### Changed

- **NPC Reactions:** NPCs and summons no longer get automatic Guard / Evade / Counterattack prompts. Add a Reactions block on the sheet (under extra powers) to opt in: slots per round, standard maneuvers, a hidden catalog picker, or custom specials. Unconfigured NPCs stay out of the Reaction Window and the combat-strip R counter.

## [0.9.408] - 2026-08-21

### Changed

- **Radial Buff:** The Active Buff slice always shows 1 or 0. You can activate at most one Active Buff per round, even if you still have leftover Attack Actions.

## [0.9.407] - 2026-08-21

### Added

- **Artifact Attack Attribute:** Weapon artifacts have a To-Hit dropdown next to Free Trait. Default keeps the normal guess. Set Might, Agility, Intellect, or another attribute to force that pool on every weapon attack with the item.

## [0.9.406] - 2026-08-21

### Fixed

- **Artifact Free Trait Finesse:** Picking Finesse on a weapon artifact (Moonlight Greatsword and any other) now makes To-Hit roll Agility. The attack used to ignore the Free Trait field and keep the power tree's Might.

## [0.9.405] - 2026-08-21

### Changed

- **Public manifest:** `system.json` is now the permanent Foundry / Forge identity for Mastery System / Destroyed Faith — homepage, YouTube, Setup artwork, world background, and GitHub releases. Future releases only need a version bump.

## [0.9.404] - 2026-08-21

### Changed

- **Encounter dialogs:** Passives and Stones open automatically only for the owning player. The GM no longer gets those dialogs on Enter Combat; they open them from the character buttons when they need to step in. A player who joins after setup started (Join Game As) still gets the dialogs.

## [0.9.403] - 2026-08-21

### Changed

- **Enter Combat:** Right-click Enter Combat now opens the carousel and starts encounter setup immediately. NPC initiative no longer rolls until you press Roll Initiative. The GM can confirm Passives and Stones for a character when no player is connected, so the start button can go green without switching users.

## [0.9.402] - 2026-08-20

### Added

- **Character import (homepage):** The Import Character button now understands the homepage generator's export directly. Echo Artifacts from the file are granted echo-bound and auto-equipped (Dwarfs' Stonebound Soles, Sentinel frames, Titan Scars, Dragonborn picks), Unbound characters get their identity artifact resolved from the chosen path and predator stone, and the actor receives the same Echo display name, trait uses, echo-locked languages, and Combat Package bookkeeping as the in-game creation dialogs.

### Changed

- **Character creation tabs:** Every unfinished required tab glows at once (Attributes, Echo, Skills, Powers, Equipment, Disadvantages). Equipment and Disadvantages stay highlighted until that step is done, not only after the earlier tabs.

## [0.9.401] - 2026-08-20

### Fixed

- **Character sheet buttons:** Foundry's hover info no longer sits on the cursor over General Items, Add Disadvantage, and the other creation buttons. That tooltip was flickering the button active/inactive and eating the click.

## [0.9.400] - 2026-08-20

### Added

- **Character creation tabs:** The next unfinished tab (Attributes → Echo → Skills → Powers → Equipment → Disadvantages) glows gold like the XP buttons. Summons, Rituals, and Minor Magic stay quiet.
- **Unbound Responses:** Choose Beast, a Witch Tradition, or a Bane Call as the base character. Each identity grants its Echo Artifact (Predator Crown, Witch Staff, Alchemist Coat, Green Warden Mantle, or Hunter's Scourge) with the Player's Guide technical names. Item art is a placeholder until the icons arrive.

### Fixed

- **Disadvantage dialogs:** Add and Configure use the dark Echo-style rulebook chrome again in Foundry 14, instead of the default Foundry form.
- **In-progress character sheet:** Close, Copy, and Toggle Controls in the window bar stay clickable. Creation lock no longer disables Foundry's header buttons, so those clicks no longer turn into a window drag.

## [0.9.399] - 2026-08-20

### Changed

- **Combat Package Step 6:** Specials match the attack style. Melee and Ranged share the same list, including Sundered. Spells get Hex instead of Sundered. Lacerate is movement damage under Control Movement. Ruin is the ongoing-damage option. Healing and Cleanse are in Help allies. Disarm, Stun, Dispel, and Natural Weapon are gone.

## [0.9.398] - 2026-08-20

### Changed

- **Character sheet:** Portrait, Token, Mastery Rank, and Skill Points stay visible while you scroll Skills or any other tab.
- **Combat Package Step 3:** Second Passive cards use the technical names from Rules/passives.md. Healing and Damage replace flavor titles. Armor starts with the base Armor passive. Echo Armor and artifact-only passives stay out.

### Fixed

- **Skill Roll participants:** Only character sheets appear. NPC, summon, and other actor types cannot be added or started.
- **Creation Mastery Rank:** Finalize keeps the entered rank (default MR 2). Package Powers at Level 4 are legal at MR 2 — the cap is the Power Level table, not “MR must be 4”.
- **Passive values:** Armor, Healing, and Damage passives now use the rulebook tables at each Power Level. Echo Armor and artifact-only passives are gone from the wizard.

## [0.9.397] - 2026-08-20

### Changed

- **Manual Combat Package:** The extra Package Powers list is gone. Defense, second Passive, and Offense above it are the only rows.

### Fixed

- **Release catalog audit:** Damage Negation Reaction is registered so the install ZIP can publish.

## [0.9.396] - 2026-08-20

### Added

- **Combat Package Wizard defenses:** Parry and Damage Negation are now main-defense options alongside Armor, Evade, Damage Reduction, and Phasing.
- **Second Passive options:** Parry, Damage Negation, and Invisibility can be chosen as the second Passive.

### Changed

- **Creation attribute picker:** The 8 / 6 / 4 / 2 menu under the circle is centered instead of left-squeezed.
- **Echo dialogs:** Choose Echo and larger Echo cards (Elorian, Titanborn, and so on) open centered on the Foundry view.
- **Languages:** Elvish is now Elorian. Elorian, Sentinel, Dragonborn, and Dwarf lock their Echo language; everyone else still picks freely. The language picker uses the same dark rulebook chrome as the sheet.
- **Combat Package Wizard copy:** Step 1 shows the mechanic name large on the right. Step 3 groups are named after the mechanic (Armor, Temporary HP, Regeneration, and so on) with one sentence plus the numbers. Specials show the real name, for example Mark (5). The Single Attack on review stays locked.

## [0.9.395] - 2026-08-20

### Fixed

- **Creation attribute circles:** Vitality, Intellect, Resolve, and Influence now open the 8 / 6 / 4 / 2 picker when you click the round field.

### Changed

- **Disadvantage dialogs:** Add and Configure use the same dark rulebook chrome as the character sheet.

## [0.9.394] - 2026-08-20

### Fixed

- **Creation Attr box:** The 8 / 6 / 4 counters in the header now fit inside a wider Attr box instead of overflowing.

## [0.9.393] - 2026-08-20

### Changed

- **Attribute creation:** The extra dropdown next to each circle is gone. Click the round field to pick 8 / 6 / 4 / 2. A green or red ring shows whether that slot still needs assigning.
- **Echo dialogs:** Choose Echo and Add Card use the same dark rulebook chrome as the character sheet.

## [0.9.392] - 2026-08-20

### Changed

- **GM character sheet:** Status and encounter-setup blocks stay hidden unless something is actually open or active.
- **Echo picker:** Sentinel, Titanborn, and Dragonborn choices stay as selectable lists instead of repeated run-on text. The dialog and card list scroll.
- **Echo cards:** Each card shows a short description of what it does, not a Trigger label. Elorian blurbs are clearer.

## [0.9.391] - 2026-08-19

### Fixed

- **Minor Magic item name:** Typing in the name field no longer re-renders the sheet and restores the old title. Backspace and delete work again when correcting a typo.

## [0.9.390] - 2026-08-19

### Fixed

- **Minor Magic from either Weaponslot:** Artifact Actives can be stored as potions and other Minor Magic Items whether the artifact sits in Weaponslot I or II. Switching the active set no longer hides those powers. Artifacts that are only in the inventory stay excluded.

## [0.9.389] - 2026-08-19

### Fixed

- **Loading ammunition onto a quiver:** Dragging Arrows or Bolts onto a matching quiver no longer paints the occupied cells red. The quiver footprint highlights as a valid load target.
- **Equipped quivers leave the inventory grid:** Putting a quiver into a hand slot removes it from the carry grid, same as other equipped items.
- **Mastery Rank dropdown contrast:** The MR select next to the sheet portraits uses a dark background and light text so the current rank stays readable.

## [0.9.388] - 2026-08-19

### Added

- **Ammunition and quivers:** Bows and crossbows now fire from a matching quiver in the other hand of the active Weaponslot. Loose Arrows and Bolts stack to 24 in the inventory grid; drag a stack onto a quiver to load it. New storage items: Arrows, Bolts, Arrow Quiver, Bolt Quiver. Empty quivers start at 0/24. Capacity is per quiver, so later magical quivers can hold more without a code change.

### Changed

- **Ammo bows no longer clone into both hands:** A Longbow or crossbow occupies one hand. The other hand may be empty while you set the pair up, or it must hold a compatible quiver. A shield, a second weapon, or the wrong quiver is refused with a localized warning. Two-handed melee weapons and thrown weapons stay as they were.

### Fixed

- **Attacks spend quiver shots, not inventory stacks:** A committed roll consumes one shot from the equipped quiver of the active set, hit or miss. Targeting cancel spends nothing. Split attacks check and spend per actual roll. The inactive set and loose stacks are never used automatically.

## [0.9.387] - 2026-08-19

### Changed

- **Weaponslots I / II:** The sheet switches above the paperdoll hands now read **Weaponslots I** and **II** (German: **Waffenslots**) instead of **[1] [2]**.
- **Inactive set stays prepared:** Switching Weaponslots no longer drops the hidden weapons into the inventory grid. They stay on the character, unequipped and out of sight, until you put them away or swap them back into your hands.

## [0.9.386] - 2026-08-19

### Added

- **Weapon Sets and Weapon Swap:** Characters keep two prepared hand configurations. Compact **[1] [2]** switches sit above the paperdoll hands; the general Movement Action **Weapon Swap** toggles the inactive set. Both use one shared swap. In combat a successful switch spends a Movement Action; out of combat it is free. Only the active set is equipped. Existing characters migrate current hands into Set 1, with Set 2 empty.

### Changed

- **Scene Editor launch button:** **EDIT SCENE** is no longer in the left scene-control menu. It sits in the right Scenes sidebar, next to **Create Scene** / **Create Folder**, with the full label. Players still never see it.

## [0.9.385] - 2026-08-18

### Changed

- **Scene Editor launch button:** The floating **EDIT SCENE** control no longer sits on the map. It is the first item in the left scene-control menu — icon plus a short label, full name in the tooltip — so the canvas stays clear.
- **Movable tool palette:** The editor toolbar can be dragged by the grip at the top and remembers its place in the browser. Double-click the grip to send it back to the default corner.

## [0.9.384] - 2026-08-18

### Added

- **Mastery Scene Editor:** A GM-only map authoring mode. A large **EDIT SCENE** button appears at the top right of a loaded scene; **FINISH EDITING** leaves it. Players never see the button, overlays, suggestions or hints. Activating the editor does not start combat, move tokens or create lights.
- **Manual walls, doors and windows:** Draw chained walls, drag endpoints or whole segments, insert a door or window into an existing wall without gaps, or draw one freely. Convert type from the context bar; open, close or lock a door. Magnetic snap is the default (grid and free are one click or a held modifier away). Undo / redo cover the session.
- **Local map analysis:** Conservative edge detection produces unconfirmed suggestions only. Hints and ignore regions steer a full-map or region re-run. Accepting a suggestion writes a native Foundry wall.
- **Persistence per map:** Editor data lives in `flags.mastery-system.sceneEditor` (`schemaVersion: 1`). Confirmed geometry is native `WallDocument`. JSON export / import uses 0–1 coordinates; import never deletes existing walls unless Replace is confirmed.

## [0.9.383] - 2026-08-18

### Changed

- **Passive selection without the header block:** Portrait, character name, the "Character 1 of 1" counter and the "Passive slots at MR 2" note are gone. None of it was needed — every slot card already says which Mastery Rank unlocks it — and together they ate the vertical room the slot grid needs. Who the dialog is for now stands in the window bar: "Combat: Select Passives for <Name>", with a step counter when the GM walks through several characters.
- **Passive selection scrolls:** The content is capped at 80% of the window height and scrolls, with the button row pinned to the bottom. On a smaller screen the slot grid plus the passive list used to run past the bottom edge, so Previous / Confirm could not be reached. The window is resizable now as well.

## [0.9.382] - 2026-08-18

### Added

- **Shut Down Combat in the carousel top bar:** The bar above the portraits now stays visible for the GM for the whole encounter instead of disappearing once combat runs. It shows the round, during preparation the NPC initiative and Start Combat buttons, between rounds the open players and Start Round N — and always the Shut Down Combat button. Every encounter control is within reach of the carousel; the trip to the combat tracker sidebar is no longer needed. The sidebar button stays where it is.

### Verified

- **Colorless Stones cannot be regenerated:** They are temporary, come only from Initiative Exchange, and are dropped when combat ends and again when the next encounter is prepared. Stone Recovery never offers them (the recovery pools are the seven attributes), the end-of-combat refill only touches attribute pools, and `applyStoneRegenAllocation` ignores a `colorless` entry outright — now covered by a test so it stays that way.

## [0.9.381] - 2026-08-18

### Fixed

- **Combat Reflexes follows the skill rule:** A skill is not a pool of loose points — it has four uses per Safe Haven Rest and each use applies the full Mastery Rank. 0.9.380 let players tick single points, which allowed eight small boosts at MR 2 instead of four. The Initiative Exchange row now shows the same four boxes as the sheet and the printout: the rating (capped at MR × 4) fills them from the left, the next box is highlighted and clickable, spent boxes are crossed off, boxes the rating never reaches stay dashed and empty. One click applies that box's points as Initiative.
- **Taking a use back:** The undo arrow next to the boxes returns the last use taken this round, and only while the Initiative it produced is still there — once it went into Colorless Stones there is nothing to pull back. Uses from earlier rounds are final, and rolling initiative again voids the round's record because the roll replaces the score. The four uses return with the Safe Haven Rest.

## [0.9.380] - 2026-08-18

### Added

- **Start Round button between rounds:** The carousel used to go blank for the GM after a round ended — the turn arrows stay hidden until every player confirmed stones, and the preparation bar is long gone. A bar now takes that spot naming the round and who is still open, with a **Start Round N** button for the GM that re-sends the Stone Powers dialog to those players and sorts initiative as soon as nobody is left. Useful when a player closed the dialog or joined late.

### Changed

- **Combat Reflexes moved into Initiative Exchange:** The popup right after the initiative roll is gone; it asked for a decision before the player could see the roll, the score, or the stones. The exchange row now carries a plus/minus stepper: one skill point buys one Initiative on the spot, minus gives it back. Undo is limited to the points put in this round and needs Initiative left to take back, since the score may already have been converted into stones. The per-roll cap from the Mastery Rank still holds and survives reopening the dialog; a new roll starts the budget over.
- **Stone count as stepper:** The number field for Initiative Exchange is plus/minus as well, with the conversion itself still on its own button.

## [0.9.379] - 2026-08-18

### Changed

- **Stone Recovery replaces the separate recovery dialog:** From round 2 the Stone Powers dialog opens on its recovery step instead of putting a second window in front of it. The bar sits under Available Stones, pools with room get plus/minus controls, and the power matrix below is locked — drag, click-fill and Confirm are all inactive — until **Recovery Done** is pressed. The recovered stones then show up in the pools right where they are about to be spent.
- **Only pools that can take a stone back are offered:** Full pools, pools tied up by Sustain, and attributes without a pool no longer show recovery controls. With no room anywhere the step is skipped instead of blocking the round behind a choice that does not exist; when the pools cannot hold the rest, the bar says so and lets the player finish.
- **English wording:** The step is called Stone Recovery, the button Recovery Done.

### Removed

- **Stone regeneration dialog:** `StoneRegenDialog` and its template are gone; the round flow no longer opens a dialog before Stone Powers.

## [0.9.378] - 2026-08-18

### Added

- **Shut Down Combat in the encounter sidebar:** A GM button below "Prepare Combat" in the combat tracker, offered as long as any combat exists — no matter whether the carousel is open, the setup flow is stuck, or the combat belongs to another scene. It deletes the combat document (the one operation that cannot be refused) and therefore runs the regular end-of-combat cleanup: stone pools refill, Colorless Stones and Temp HP are dropped. `endCombat()` is only the fallback, and a failure now reports instead of doing nothing silently. The carousel's End Combat button takes the same path.

## [0.9.377] - 2026-08-18

### Changed

- **Power row order:** Every row leads with the power whose first activation costs 2 stones (the ramp power, e.g. Parry for Might, Extra Attack for General), so the disabled Anchor lane sits at the start of the row instead of somewhere in the middle. The remaining cards keep their order.

## [0.9.376] - 2026-08-18

### Fixed

- **Confirming stones always counts:** Pressing "Übernehmen & schließen" now registers the round confirmation no matter how the dialog was opened (player setup, GM fill, setup status row, forced dialog). Confirming from the status row used to pay the stones without marking the step, so the GM could not start the encounter although every player had pressed the button.
- **No double payment:** The stone assignment was snapshotted before it was paid, so reopening the dialog restored an already paid wave and charged it again — "Not enough might stones! Need 1, have 0" or "Initiative Boost may be used only once per combat". Paid waves are now kept as a separate receipt and can never be charged twice.
- **No phantom stones:** Each wave carries its own key in the DOM, so a restored assignment can no longer be painted into the lanes of the next wave (it looked assigned while the overview correctly said it was not).
- **Scroll position in the Stone Powers dialog:** Placing a stone keeps the view where it was; the scroll position was read from the window frame instead of the scrolling dialog content.
- **Stale Colorless Stones:** Leftovers from a fight that ended without cleanup are dropped when a new encounter is prepared, so Colorless Stones only ever come from Initiative Exchange.

### Changed

- **Attribute labels:** Every row of power cards is labeled with its attribute (Might, Agility, …); the generic row reads General.
- **All stone pools visible:** All seven attribute pools plus Colorless are always shown. Empty or locked pools are dimmed and state the reason, e.g. "Attribut unter 8 — kein Steinpool" or "an Artefakt-Aktivierung gebunden".
- **Colorless Stones are spent last:** Click-fill only reaches for Colorless Stones when no attribute pool has a free stone left — for General Powers and attribute powers alike.

## [0.9.375] - 2026-08-18

### Changed

- **Skill Roll:** The group check is labeled Skill Roll (Attribute Roll for attribute checks). Epic Mastery Roll / Epic Roll wording is gone from the chat button, dialog, overlay, and summary.

## [0.9.374] - 2026-08-18

### Fixed

- **Bought Stone Powers survive Start Combat:** Extra Attack, Spell Action and Extra Reaction were assigned during the prepare phase (round 0) and then wiped when Foundry advanced to round 1, so they never reached the radial menu. Round state and stone usage from the prepare phase now belong to round 1.
- **Temp HP after combat:** The Temp HP mirror is zeroed for every combatant at combat end, including pools granted by the Vitality stone power or set by hand.
- **Colorless Stones after combat:** Leftover Temporary Colorless Stones are cleared on the action-economy owner too, so unlinked token PCs no longer keep them.

### Changed

- **End Combat effects:** NPCs lose their ongoing Special Effects and Mastery buffs. Player characters keep theirs — resolving your own stacks after the fight is part of the game.
- **Stone pools after combat:** All pools (including Wits) refill to attribute capacity minus sustained; artifact-bound stones stay reserved.

### Removed

- **Reactions in the radial menu:** Reaction maneuvers and reaction powers are gone from the radial — they are offered in the Reaction Window when you are attacked.
- **Artifact Stone Power Supports in the radial:** Support rows such as Soul Shell I only pre-fill Stone Power lanes and no longer appear as clickable entries.

## [0.9.373] - 2026-08-18

### Changed

- **Round 2+ stone regen:** Players pick which pools get stones back (Mastery Rank) before Stone Powers. Automatic first-spent refill is gone.
- **Stone Powers catalog:** All attribute areas stay visible even with an empty or locked pool.
- **Next Turn:** Hidden until every PC has set stones. Then initiative is re-sorted and the first in order gets the button.

## [0.9.372] - 2026-08-18

### Added

- **Stone Powers review:** After confirm, reopening Stones (tracker or carousel) shows the locked assignment for the round so the GM and players can see what was bought.

## [0.9.371] - 2026-08-17

### Fixed

- **Colorless Stones:** The Colorless pool is always the eighth slot under Intellect, even when empty, so converted Initiative can be assigned.

### Removed

- **Plan Runde speichern:** The per-round stone plan button and its save/restore are gone. **Standard speichern** stays.

## [0.9.370] - 2026-08-17

### Removed

- **Carousel Shop / Initiative status:** The leftover Shop button is gone. Initiative is confirmed with Stone Powers, so the extra Initiative setup row no longer blocks Start Combat.

## [0.9.369] - 2026-08-17

### Fixed

- **Release tests:** Encounter start blockers now expect “Initiative” instead of the retired Shop label.

## [0.9.368] - 2026-08-17

### Fixed

- **Release build:** Colorless stone pool typing and the leftover Initiative Shop button handler so `tsc` passes.

## [0.9.367] - 2026-08-17

### Added

- **Initiative Exchange:** Convert remaining Initiative into Temporary Colorless Stones at 4 × Mastery Rank. The convert control lives on the Stone Powers dialog. Colorless stones can pay any Stone Ability and vanish when spent or when combat ends.
- **Last Breath:** Once per Safe Haven Rest, burn 1 Stone to stay up with 1 Wounded box and ignore leftover damage.
- **Stone Power tables:** Parry, Damage Negation, Ward, and the rest of the published T1–T4 list. Tiers keep scaling past T4 (practical pay wall is T6 / 80 stones). Artifact Support can prefill T5 so Elorian Crit at L7–10 keeps 4 charges.

### Changed

- **Initiative Boost:** Now 1 / 2 / 4 / 8 × Mastery Rank, once per combat, during Initiative Exchange. The bonus stays on the score instead of reverting each round.
- **Players Guide:** Replaced the stored rules with the current Homebrewery source.

### Removed

- **Initiative Shop, Initiative Swap, and Initiative Delay.** Extra attacks, reactions, and movement now come from Stone Powers. Delay is no longer a maneuver.

## [0.9.366] - 2026-08-17

### Added

- **Minor Magic Items:** Equipped Artifact Actives can be stored, but only up to Artifact Level 6 (Basic / Improved). If the Artifact is higher, the Improved stage is snapshotted. Greater, Ultimate, buffs, reactions, and granted Powers stay out.

### Fixed

- **Release CI:** Publish the ZIP with the GitHub CLI and retries instead of the Node upload action that died on “Too many retries” after tests passed.

## [0.9.365] - 2026-08-17

### Fixed

- **Release CI:** GitHub Actions now use Node 24–compatible checkout, setup-node, and gh-release so the ZIP upload no longer dies on “Too many retries”.

## [0.9.364] - 2026-08-17

### Added

- **Resolve stones:** Stress Healing (1d8–4d8, 2–16 m) is now a full Resolve stone power.

### Fixed

- **Stone Powers:** Ramp powers without a Tier-1 effect (Phasing, Spell Action, Damage Reduction Boost) now open on the two-stone wave instead of a single yellow slot.

## [0.9.363] - 2026-08-17

### Changed

- **Combat carousel:** Removed the Steine and Shop buttons from player cards. Setup still runs through Prepare Combat and the GM force-open controls.

## [0.9.362] - 2026-08-17

### Added

- **Character sheet:** A Status panel lists active specials and leftover Temp HP. Owners and the GM can reduce stacks or clear an effect, matching the NPC sheet.

## [0.9.361] - 2026-08-17

### Changed

- **Encounter flow:** The tracker button is now Prepare Combat (Passives, Stones, Shop, NPC initiative). The fight stays unstarted until the GM presses Start Combat. Combat then begins with the highest initiative, not the first listed player.

## [0.9.360] - 2026-08-17

### Added

- **Round advance:** When stones are still open, the GM can fill and confirm them for the pending players from the warning dialog.

## [0.9.357] - 2026-08-17

### Fixed

- **Round advance:** Next Turn / Next Round (including the GM combat tracker) now waits for every PC to confirm stones. The warning lists who is still open.

## [0.9.356] - 2026-08-17

### Fixed

- **Passive slots:** The X on a filled slot now clears it for players. Foundry was dropping `null` on save, and the button could submit the dialog instead of removing the passive.

## [0.9.355] - 2026-08-17

### Fixed

- **Round advance:** After the last End Turn, combat waits until every connected player confirms stones for the new round. Actions, next turn, and next round stay blocked until then. Players without a GM client still get the stone dialog (Join Game As).

## [0.9.354] - 2026-08-17

### Fixed

- **Encounter setup:** Player confirm now persists on the combatant (Passives / Stones / Shop), not the Combat document. "Übernehmen & schließen" confirms stone spend and continues to the Initiative Shop; window close no longer spends stones.

## [0.9.353] - 2026-08-17

### Fixed

- **Encounter setup:** Confirming Passives as a player no longer tries to write the Combat document. The lock is sent to the GM over the socket.

## [0.9.352] - 2026-08-17

### Changed

- **Encounter setup:** After the GM starts combat, each player walks Passives → Stones → Initiative Shop on first scene load. The GM no longer auto-sees those dialogs or player initiative rolls. Closing with X does not confirm a step; only an explicit confirm locks it. Force-open from the sheet, carousel, or tracker still lets the GM inspect.

## [0.9.351] - 2026-08-17

### Fixed

- **Start Encounter:** A player can start the test combat without a second GM client. The old "A GM must be online" check missed active GMs on Foundry's user collection.

## [0.9.350] - 2026-08-16

### Fixed

- **Start Encounter:** The token picker now opens from the button at the top of the Combat Tracker. Foundry's + still only creates empty numbered combats.

## [0.9.349] - 2026-08-16

### Added

- **Start Encounter:** Anyone can start a test combat from the top of the Combat Tracker — pick scene PCs and NPCs, then run the player setup dialogs on this client.
- **Initiative Shop:** Reopen the shop from the character sheet and the combat carousel after dismissing it, using the same roll if it was not confirmed.

### Changed

- **Encounter setup:** Pick summaries (what was chosen) are GM-only. Players no longer see them on the sheet or carousel.

## [0.9.348] - 2026-08-16

### Added

- **Encounter setup:** Character sheets and the combat carousel show whether each player picked Passives, Stone Powers, and Initiative Shop, plus a short summary of the picks.
- **Force dialogs:** The GM can open those three dialogs on the owning player — one person or everyone — from the sheet, carousel, and combat tracker.

### Changed

- **Combat Carousel:** Below Foundry's usable 1024×768 window (zoom or short displays) the carousel collapses to a compact strip without portraits so it stays on screen.

## [0.9.347] - 2026-08-16

### Fixed

- **Tests:** `getForcedDeletion` no longer throws when Foundry globals are missing, so passive-trigger unit tests run in CI.

## [0.9.346] - 2026-08-16

### Fixed

- **Build:** Initiative Shop context no longer requires a local `rollResult`, so the release compile succeeds when the shop opens over the socket.

## [0.9.345] - 2026-08-16

### Fixed

- **Combat start:** Select Passives, Stone Powers, and Initiative Shop open on the owning player, not only the GM. Players no longer try to update NPCs or combat flags they cannot write.
- **Epic Roll:** A failed check can spend 1 Reroll Point once, including attribute fails with no skill spend.

### Added

- **Images:** Opened pictures show a copyable URL. The three-dot menu has Copy picture link on image popouts and actor sheets.
- **Safe Haven Rest:** GM button on XP Management and the Mastery scene toolbar rests every character (HP, Stress, Scars, Stones, charges, skills, Reroll Points, Echo uses).

### Changed

- **Calendar:** Players can open the calendar and create or edit day journals. World date stays GM-only.
- **Stone Powers:** Rituals and Summons tabs are gone; those live on the character sheet.
- **Epic Roll:** The participant picker lists characters only, not NPCs.

## [0.9.344] - 2026-08-16

### Fixed

- **NPC sheet:** Extra powers no longer vanish right after **+ Power**. A stale form submit was rewriting the phase list without the new attack.

## [0.9.343] - 2026-08-16

### Changed

- **Combat Carousel:** Hostile and secret NPCs no longer show exact HP numbers. The bar stays so players can still see how wounded they look.

### Fixed

- **Radial menu:** Leftover weapon blobs on staves, lanterns, feet, and items without a kind no longer create a fake 1d8 attack. Only a declared natural weapon (Dragon Head Bite) still gets its own swing.

## [0.9.342] - 2026-08-16

### Fixed

- **Radial menu:** Weapon artifacts no longer add a second basic swing when the character already has an Active (e.g. Single Attack). Armor artifacts such as Soul Sigil never appear as a 1d8 attack.

## [0.9.341] - 2026-08-16

### Changed

- **Artifact sheet:** Inactive preview is Level 1 only (base values plus the first ability). Next-level preview drops base values and lists only the new ability.

## [0.9.340] - 2026-08-16

### Fixed

- **Inventory:** Drag-and-drop treated all three load bands as one 24-column grid and kept equipped items on those cells. Hover marks landed on Normal Load, leftover armor stayed red, and failed drops snapped items to the top-left. Placement is now per-band, equipped items leave the grid, and items stay where you drop them — including Heavy Load.

### Added

- **Artifact sheet:** Inactive artifacts show the L1 card as When activated. Active artifacts show the next tree level in gray.

## [0.9.339] - 2026-08-16

### Changed

- **Artifacts:** Maximum level is 10. MR 5 reaches 8, MR 6 and above reach 10.

## [0.9.338] - 2026-08-16

### Changed

- **XP Management:** End Upgrade Step, Recalc, Reset XP/History, and Clear History are gone. History refund and Reset to post-creation stay. Free XP still lifts the once-per-session +1 limit.

## [0.9.337] - 2026-08-16

### Fixed

- **XP History:** Artifact upgrades from before history logging now appear as spend rows (8 XP per level above 1) and can be refunded. Opening history writes the missing rows.
- **XP Recalc:** Artifact investment is included, so Recalc no longer treats those XP as unspent.

## [0.9.336] - 2026-08-16

### Fixed

- **Build:** Artifact history refund compiles. Foundry's `Item` type does not expose `name` without a cast.

## [0.9.335] - 2026-08-16

### Added

- **XP History:** The GM can refund a spend row. That step and later steps on the same thing unwind. Refunds use the current cost table.

### Changed

- **XP Management:** The panel follows the Rulebook theme. Player and Step-bump columns are gone. Spent and Earned are Regular plus Free, so a character who spent 24 Free XP shows 24, not 16 / 0.

## [0.9.334] - 2026-08-15

### Changed

- **XP History:** Each spend is its own row (attribute, skill, power, artifact). Old batched confirms expand when shown. The history window is resizable.

## [0.9.333] - 2026-08-15

### Changed

- **Echo Cards:** Licensed slots are 1 at creation, 2 at Mastery Rank 4, and 3 at Mastery Rank 6. There is no extra card at Rank 2. Maximum is 3 cards.

## [0.9.332] - 2026-08-15

### Fixed

- **Build:** Echo Card use no longer redeclares `masteryRank`, so the TypeScript release build succeeds.

## [0.9.331] - 2026-08-15

### Added

- **Echo Cards:** The GM can remove a card at any time. Extra cards from a higher starting Mastery Rank stay until the GM removes them. Only licensed slots (MR 1 / 2 / 4 / 6) can be used.

### Changed

- **XP Management:** Regular XP and Free XP now explain themselves on hover. Settings CSS is clearer, including the missing Free / deduct / flag / recalc buttons.

## [0.9.330] - 2026-08-14

### Changed

- **Player's Guide:** Synced to the current Homebrewery source. Technical names and Movement prefixes are aligned; the PP table is a shortcut when written PP differs; Bond and owner Active Buff slots are separate; the Heal example uses Melee or Ranged Single Target Heal.
- **Movement:** Trample no longer cites Special Overdrive. It cites Active Buff: Special Increase.

## [0.9.329] - 2026-08-13

### Changed

- **Consumable Slots layout:** Slots sit left and right of Feet at the same square size. Head, hands, and jewelry are a bit larger; Body is a bit narrower. Extra slots from Mastery Rank 3 sit in a compact row below.

## [0.9.328] - 2026-08-13

### Added

- **Consumable Slots:** Each character has one Consumable Slot per Mastery Rank on the equipment paperdoll. Only items marked consumable (including Minor Magic Items) can occupy a slot. Equipped consumables appear as Attack Actions on the sheet, in the radial menu, and on the printable sheet. Use spends the existing Attack Action; a cancelled or failed use does not consume the item. Slots lock during combat. Lowering Mastery Rank unequips overflow items without deleting them.

## [0.9.327] - 2026-08-13

### Changed

- **Rituals tab:** The workshop is the tab. No extra window, no Open / Perform Ritual buttons. Pick a Ritual, place Stones, roll on the sheet.
- **Minor Magic tab:** Safe Haven Rest sits on this tab. After you rest, the create form on the same page unlocks. Use and Arm Trap stay available anytime.

## [0.9.326] - 2026-08-13

### Changed

- **Minor Magic Items:** Creating no longer burns a Stone. Create, replace, or dismiss only during a Safe Haven Rest. Empty places in the Mastery Rank limit fill only then. Existing items still count if given away. Use and Arm Trap stay available anytime.

## [0.9.325] - 2026-08-13

### Added

- **Minor Magic Items:** New character-sheet bookmark under Rituals. Create a 1×1 inventory consumable that stores one use of a purchased Active Power (potion, grenade, rune, prepared weapon, trap, or charm). Creating burns 1 Stone and counts against Mastery Rank until the item is used, armed as a trap, dismissed, or destroyed. The burned Stone returns on the next Safe Haven Rest after the item is gone. Prototype: snapshot + Use / Dismiss chat; full stored-Power combat resolution comes next.

## [0.9.324] - 2026-08-13

### Changed

- **Rituals tab:** Perform Ritual left the Attributes button row. The character sheet now has a Rituals bookmark under Summons. The workshop lists each Ritual as a tab with rulebook text, hover chips for TN / Stones / Time / Limits, and a Roll button that stays locked until the declared Raise’s Stones are placed. Catalog is Read Resonance through Last Light (no Augury, Commune, or Greater Restoration). Stone cost is 1 / 1 / 2 / 2 / 3 by declared Raise.

## [0.9.323] - 2026-08-13

### Fixed

- **Blood stain size:** The pop-in animation reset PIXI scale to 1, so each splash drew at the full 1254px texture instead of one hex. Stains now stay on the token’s hex, with only a little spray into neighbors.

## [0.9.322] - 2026-08-13

### Changed

- **Blood stains:** Hits now stamp one tinted splash texture (drops / impacts / pools) on the map under the token, not ellipse blobs on top of the character. Light = small chip, medium = heavy chip, heavy = health-level loss. Wounded / Broken / Incapacitated tokens leave directional trail smears when they move. Oldest stains fade out after a handful so the floor does not fill up.

## [0.9.321] - 2026-08-13

### Changed

- **Rituals:** Perform Ritual now uses declared Raises (Base TN = 8 × Ritual MR, Raise TN = Base + declared × 4). Meet Base but miss Raise TN → Raise 0 only. Extra margin does not unlock undeclared Raises. Stones are Sealed on the attempt, including failure. Catalog replaced with the current Players Guide list (Detect Magic through Last Light). Raise Dead is not a standard ritual. Any Stone color may pay.

## [0.9.320] - 2026-08-13

### Fixed

- **Initiative can be negative:** A bad roll plus Heavy / equipment no longer snaps back to 0 in the Initiative Shop. The leftover score (and turn order) keeps the minus. Shop purchases still require a pool at least as large as the cost.

### Changed

- **Initiative ties:** Player (character) acts before NPC/summon. Player vs player uses Agility, then Wits, then Intellect, then Resolve.

## [0.9.319] - 2026-08-13

### Fixed

- **Blood pools:** Splatters and puddles were drawn behind the scene map, so hits showed no blood. They now render on the effects/token layer. Any real HP loss on a token (Apply Damage, sheet HP minus) also spawns blood in the actor’s Blood Color.

## [0.9.318] - 2026-08-13

### Changed

- **Summon Bond Ritual:** Create Actor stays Create until a live actor exists (Foundry document id on the body, never the name). Then Create greys out and **Update Actor** appears. A stale id (actor deleted) falls back to Create. Skill Dice moved from Upgrades into **Summon Skills** — buy the pool there (1 Token → 2 dice), then assign those dice to ticked skills.

## [0.9.317] - 2026-08-13

### Changed

- **Creature Types:** Shared catalog for NPC and Summon (Humanoid, Beast, Spirit, Undead, Fiend, Construct, Elemental, Plant, Dragon, Celestial, Other). Summon Bond UI uses a dropdown instead of free-text Expression. Create Actor writes the selected type onto the summon.

## [0.9.316] - 2026-08-13

### Changed

- **Summon actor:** Create Actor now fills an NPC-style sheet titled **Summon** (no phases, no Description/Notes, no extra powers). Combat and the base attack come from the Bond. Disposition is always **Friendly**. Ownership is set to the owner’s assigned player and every GM. Blood Color stays. NPC sheet CSS no longer uses the old red character-sheet boxes.

## [0.9.315] - 2026-08-13

### Fixed

- **Summon Bond Ritual:** Compact two-column sticky bar. Left: Tokens left, Bound Stones, Artifact bonus, Spent, Status. Right: Attack / Damage / Move / Attacks / HP / Armor / Evade / Bodies as small side-by-side labels so the theme heading font no longer blows up the panel.

## [0.9.314] - 2026-08-13

### Changed

- **Summon Bond Ritual:** Sticky **Tokens left** bar uses a dark panel with readable cream text and a live stats table on the right (Attack, Damage, Move, Attacks, HP / Armor / Evade, Bodies). Bond Upgrades and Bodies are one **Upgrades** section. Shared Senses, Powers, and Summon Skills are click-to-expand folds. Special Access lives inside Powers. **Create Actor** is in the bottom action row with Apply, Dissolve, and Close.

## [0.9.313] - 2026-08-13

### Changed

- **Summon Bond Ritual:** Identity and Bound Stones are collapsed by default. The page starts at Bond Upgrades, with Bodies directly underneath.
- **Summon Skills:** Only owner skills at Rating ≥ MR × 2 are selectable. Rating 0 / below-threshold skills are hidden. Previously selected skills that fall below the threshold stay visible as invalid and block Apply.

## [0.9.312] - 2026-08-13

### Fixed

- **Summon Bond Ritual UI:** Keep scroll position when buying upgrades. Sticky **Tokens left** counter shows Bound Stones + Artifact bonus + spent. Special Access, Shared Senses, and Add Power lock when Tokens are insufficient. Clearer copy for Artifact bonus and Summon Skills.

## [0.9.311] - 2026-08-13

### Fixed

- **Summon Bond Ritual:** Bond and Body upgrades are controlled steppers (minus / count / plus). Arbitrary number input is no longer possible. Plus disables when Tokens are insufficient; Movement / Extra Attack / Artifact bonus are hard-capped. Legacy illegal purchases show an error and **Reset illegal purchases** instead of absurd dice previews. Apply stays disabled while the spend is illegal or over budget.

## [0.9.310] - 2026-08-13

### Changed

- **Summons V2:** Bond-level action economy (shared attacks/reaction, Extra Attack is Bond-scoped), token status (Valid / Needs Ritual / Over Budget / Invalid Until Fixed), canonical power allowlist with `ceil(PP/10)` costs, actor sync on Ritual Apply, and safer Dissolve (stones back, scene tokens removed). Summons tab on the character sheet; Flying base 4 m; no Climbing.

## [0.9.309] - 2026-08-12

### Fixed

- **Install size:** Compressed oversized logo/banner/item icons so the release ZIP is ~22 MB (was ~53 MB), reducing Forge/Bazaar download failures.

## [0.9.308] - 2026-08-12

### Fixed

- **Install / Forge download:** `system.json` `download` now points at a GitHub Release ZIP instead of the ~56 MB `main` branch archive (Forge/Bazaar often failed with “Failure to download package from URL”). Packaging also normalizes Windows paths so `dist/` is included in the release ZIP.

## [0.9.307] - 2026-08-12

### Fixed

- **Skills tab:** Perception category shows again at the top (sheet/hub still looked for the old "Awareness" label after the rename).

## [0.9.306] - 2026-08-12

### Changed

- **Creation / Redistribute Skills:** `+` sets a skill to **4** in one click; `-` clears to **0**. Partial ranks (1–3) are not allowed — only 10×4 chunks of the 40-point budget.

## [0.9.305] - 2026-08-12

### Added

- **Redistribute Skills:** Owner/GM button (Skills tab + GM Tools) resets skills and re-opens the creation allocation (40 points, max 4 per skill) when the character has no XP earned or spent yet. Finish saves; Cancel restores the previous ranks.

## [0.9.304] - 2026-08-12

### Fixed

- **Broken sheets (0.9.303):** Clean rebuild restored missing `.js` extensions on ES module imports in `dist/` (botched `fix-imports` left sheets as title + portrait only).

## [0.9.303] - 2026-08-12

### Fixed

- **NPC sheet Ini partial:** Preload `npc-combat-ini.hbs` so the sheet renders instead of failing on a missing Handlebars partial.

## [0.9.302] - 2026-08-12

### Added

- **NPC sheet Ini:** Malus/bonus dropdowns (−10…+10) with `MRd8 ± N` summary; modifier applied on combat-start initiative for NPCs/summons.
- **NPC Speed (m):** Former “Tempo” field clarified as base movement meters (separate from Move Actions / Round).

### Changed

- **NPC sheet labels:** Combat strip and HP section use English (Evade, Armor, Ini, Speed, HP).

## [0.9.301] - 2026-08-12

### Fixed

- **NPC sheet Status (phases):** Status panel inside phase tabs now reads `@root` flags so active effects show (same Handlebars scope class as the HP path bug).
- **Add Power dialog:** Stopped forcing `position: relative` on the legacy Dialog — it no longer shifts Foundry’s UI / sticks off-screen; dialog is a centered fixed overlay.
- **PC radial AoE hover:** Preview paints AoE footprint (burst / radius), not cast/weapon range — Melee AoE Self shows the printed radius; Ranged AoE no longer shows e.g. 68 m instead of Radius 7 m.
- **PC Melee AoE hits:** Burst target collection uses the printed burst radius (no longer clipped by ~2 m weapon reach).

## [0.9.300] - 2026-08-12

### Fixed

- **NPC sheet HP:** Phase HP inputs no longer orphan on submit (`phaseIndex` path); empty bars restored so current/max edit fields show again.
- **NPC sheet Status:** Shows root `system.statusEffects` (combat writes here) with **−1/−2/−3/−4** and remove; phased sheets no longer hide statuses behind empty `phase.statusEffects`.
- **PC damage Faith Fracture:** Removed the extra “Damage rolled — kept” chat. Keep / Reroll (1 Faith Fracture) lives on the single damage card.

### Changed

- **Threatened Ranged Reactions:** No universal Opportunity Attack. Post-resolve window offers offensive Reactions only (Counterattack / Counter Damage / Special Increase) vs the shooter.

## [0.9.299] - 2026-08-12

### Removed

- **Artifact Only Active Buff: Smite Aura** (`ab-smite-aura`) and `auraPayload.kind: 'smite'` — no longer present in current Rule Docs; catalog audit updated.

## [0.9.298] - 2026-08-12

### Changed

- **Rules break — Autofire & AoE redesign:** Removed Area TN / Raise-extra-target Autofire from docs **and combat runtime**. Martial AoE: one roll vs each creature's Evade, full payload each hit, Dive for Cover after hit check. Spell AoE: one roll vs each Final Spell TN. Autofire(X): ordered 4 m chain (first miss ends; no target-count Raises; full payload; no Dive for Cover; **30 PP × X**) with chain picker UI. Encounter threat math prices AoE vs party Evade. Docs: `actives.md`, `agent.md`, `players-guide.md`, `active-buffs.md`, `artefacts.md`.
- **Weapon / Martial Special AoE tables:** Instant Attack AoE PL1–16 radius and bonus dice / Special ranks taken from printed `actives.md` tables (full Special value, not half).
- **Active Buff: Damage:** Unconditional buff `damageRider.flat` applies on every attack hit (Single / AoE / Autofire) via the shared damage dialog.
- **Exorcism / Requiem replace Smite:** Instant Smite-+Xd8 removed. Exorcism (Fiend) and Requiem (Undead) are diminishing Specials (Start PP 2 × T(X), tick damage). Catalog uses Melee/Ranged/Melee AoE/Ranged AoE Targeted Special Attack templates. Moonlight Greatsword / Hunter's Scourge docs and artifact picks aligned.

## [0.9.297] - 2026-08-09

### Added

- **Print: Bogen + Standardmanöver** (Drei-Punkte-Menü): optionaler Ausdruck mit **Basic Attack** (Weapon + MR×2d8) und den drei Basic Reactions **Guard / Evade / Counterattack** auf der Battle-Seite — zusätzlich zu den normalen Powers.

## [0.9.296] - 2026-08-09

### Added

- **Push / Pull targeting**: after Counter Damage (+ Push/Pull), legal destination cells are highlighted on the grid. **Push** only allows cells farther from the source; **Pull** only closer. Click to move; Esc/RMB skips (damage still applies).

## [0.9.295] - 2026-08-09

### Added

- **Passive Parry runtime**: Parry Stance enters a Parry pool (Might/Agility, capped at 5×Level), gives up Attack Actions, and strips Attack Dice 1:1 before the roll.
- **Fully Parried → Riposte / Reflection**: 0 Attack Dice skips the roll and damage, opens the defender Reaction Window with `hasParryThisHit`, and spend resolves Weapon+Nd8 (Riposte) or reflected damage+Nd8 (Reflection).
- **Reaction flow tests**: gates (miss / DR / Counter Damage range / Ghost Slip / Cleanse / Overload / Interpose) plus Full Parry → follow-up eligibility and spend formulas.

### Changed

- Reaction Window threads `hasParryThisHit`, `attackType`, and `isAoE` into eligibility filtering.

## [0.9.294] - 2026-08-09

### Added

- **Reaction trigger eligibility**: central `ReactionTriggerContext` / `evaluateReactionEligibility` gates which buttons appear (Hit/Miss, ≤2 m, Passive DR/Phasing, wrong surfaces).
- **Pre-damage Allies phase**: Ally Armor / Evade / Temp HP and **Interpose** run before damage and merge into shared mitigation.
- **Reaction auto-effects**: Temp HP grant, Counter Damage (Nd8 to attacker), Special Increase (confirm), Reposition prompt, Ghost Slip → Phasing ignore-hit.
- **Reactive Overload / Cleanse**: separate chat prompts after HP loss / status apply (not on the attack window).

### Changed

- Post-attack `others` phase is now **Opportunity Attacks only** (ally mitigation moved pre-damage).
- Catalog Armor / Counterattack hidden on miss; DR hidden without Passive DR; Riposte/Reflection require Full Parry; Intercept retarget stays table-side.

## [0.9.293] - 2026-08-09

### Changed

- **Faith Fracture damage reroll**: no more popup dialog. After damage dice are rolled, Keep / Reroll appears as a **chat card** in the log (same place as the rest of the attack flow) — including when attacking from a Reaction.

## [0.9.292] - 2026-08-09

### Fixed

- **GM Wiederherstellen scroll jump**: restoring Health/Stress bars no longer scrolls the character sheet to the top (ApplicationV2 `.window-content` scroll is preserved; updates use `render: false` before a single sheet refresh).
- **Chat `/roll` input**: sidebar chat no longer shows the Mastery text-color / Format toolbar clutter — the composer is a plain typing area again for `/roll 4d8` (and normal chat). Journal editors keep the color palette.

## [0.9.291] - 2026-08-09

### Fixed

- **False “GM has closed reactions”**: closing the target reaction window no longer locks the shared event id, so the post-attack OA card for Alaris/Fynn stays clickable. Only the GM button **Reactions abgeschlossen** locks the whole attack.

## [0.9.290] - 2026-08-08

### Fixed

- **Threatened Ranged OA card missing**: the post-attack window no longer silent-skips when Alaris/Fynn (etc.) are named but have **0 Reactions left**. The card still appears and lists why each threatener cannot Opportunity Attack.

## [0.9.289] - 2026-08-08

### Changed

- **Reaction Evade**: grayed out (disabled) when it would **not** raise Evade above the attack total — tooltip **“Will not prevent the hit”**. Still offered when it would negate the hit.

## [0.9.288] - 2026-08-08

### Added

- **GM Stress restore (Attributes)**: each Stress bar has a **Wiederherstellen** button (same cascade as HP — that bar and all more-severe bars below, e.g. Stressed → Not Well…Breaking).

## [0.9.287] - 2026-08-08

### Added

- **Stress Breakdown Check** (Players Guide): when a PC’s Stress Track fills (all bars empty / Breakdown), a Meltdown chat card prompts a **Wits check** (keep MR, TN 8×MR).
  - **Virtue (success):** track resets to Clear; next action gains **+1 Keep**.
  - **Affliction (fail):** track resets; choose **Scar of Will** (Mental Restriction 2 pts + 2 Reroll Points) or **Push It Down** (GM gains 1d8 Misfortune Tokens — world setting).

## [0.9.286] - 2026-08-08

### Added

- **GM: Reactions abgeschlossen** button on reaction chat cards. Closes the event permanently — no further Use/Decline and no more summary copies for that attack.

## [0.9.285] - 2026-08-08

### Changed

- **Post-attack Reaction summary**: after each Use / Decline, the remaining-reactions card is **copied to a new chat message at the bottom** (old card shows “moved below ↓”). No more scrolling up past OA cards to see who still needs to react.

## [0.9.284] - 2026-08-08

### Added

- **GM Health restore (Attributes)**: each Vitality bar has a **Wiederherstellen** button. Restores that bar and all more-severe bars below it (e.g. Bruised → also Injured…Incapacitated).

### Changed

- **Threatened Ranged / post-attack reactions**: the original attack now **fully resolves** (target reaction → damage) first. Then one shrinking summary offers Opportunity Attacks + Ally Reactions in parallel — no Guard/Evade/Basic Counterattack in that window. OA cards no longer pause or bury the original attack.

## [0.9.283] - 2026-08-08

### Added

- **NPC sheet — Seite (Disposition)**: Dropdown **Hostile / Neutral / Friendly** next to creature type. Writes Foundry `prototypeToken.disposition` and syncs all placed tokens for that NPC (so Threatened Ranged / targeting see the correct side without digging into Token Config).

## [0.9.282] - 2026-08-08

### Fixed

- **Threatened Ranged vs Friendly Dummy**: PC ↔ NPC always counts as opposing, even when the Dummy token is disposition **Friendly** (common GM setup). This restores Disadvantage + Alaris/Fynn OA detection.
- **Melee engagement**: grid adjacency (incl. diagonal) as fallback when meter math is noisy.
- **OA timing**: Opportunity Attack window runs **right after the attack roll** (before target reactions / damage).
- Console logs are plain strings (filter **`[MS Threatened Ranged]`**) so pasted logs show names/distances without expanding Objects.

## [0.9.281] - 2026-08-08

### Fixed

- **Threatened Ranged detection**: melee engagement now uses **edge-to-edge** distance (diagonal / grid noise no longer drops Alaris/Fynn). Ambiguous dispositions fall back to PC-owner vs NPC.
- **Phase 2 OA**: re-scans hostiles around the shooter at resolve time (flags ∪ live), with console debug.

### Debug

- Filter the browser console with **`[MS Threatened Ranged]`** — logs rule apply/skip, each nearby token (disposition, edge distance, reach, why skipped), and Phase‑2 opportunity inclusion.

## [0.9.280] - 2026-08-08

### Fixed

- **Reaction Counterattack / Opportunity Attack**: original attack damage is **paused** until the Counterattack card is rolled and fully resolved (or **Skip** is pressed). No more Dummy damage continuing while the Counterattack Roll sits unused.
- Nested Counterattack buttons are suppressed on reaction-counterattack cards to avoid pause stacks.

## [0.9.279] - 2026-08-08

### Fixed

- **Threatened Ranged Disadvantage text** on the attack card: no longer claims “keep one fewer die”. Combat Disadvantage means only **one** initial 8 may explode; pool size and Keep stay the same.

## [0.9.278] - 2026-08-08

### Fixed

- **Dodge Stance removed from radial menu** (and from radial prefs). Parry Stance remains.
- **Threatened Ranged Opportunity Attacks**: Phase 2 now includes the listed opportunity enemies (e.g. Alaris/Fynn) with an **Opportunity Attack** button — not only Ally-* powers. Also runs after a miss / Evade negate when OA token ids are on the attack card.
- **Hostile detection** for Threatened Ranged: NPC shooters correctly see friendly PCs in their melee reach as threatening (opposite dispositions).

## [0.9.277] - 2026-08-08

### Changed

- **Two Reaction Window phases**:
  1. **Target** — right after the attack Roll, before the damage dialog. Only the direct target; Evade can negate the hit (no damage).
  2. **Allies** — after the damage roll is posted and HP applied from Phase‑1 mitigation. Nearby allies get buttons; the card refreshes after each use until Continue / nobody left.
- **Dedupe**: if a real Evade/Guard reaction power is equipped, the matching Basic Evade/Guard button is hidden (no more double Evade).

## [0.9.276] - 2026-08-08

### Fixed

- **NPC attacks not resetting next round**: Foundry `setFlag` merges objects, so writing `npcAttackUsesThisRound: {}` left spent attack keys in place. `setRoundState` now unsets then replaces the whole `roundState` flag so Angriffe/Runde copies come back each round.

## [0.9.275] - 2026-08-08

### Changed

- **Reaction Window UX**:
  - Chat card posts **after** the damage roll (not before).
  - Interactive **buttons** per eligible actor (Guard / Evade / Counterattack / powers / Ally reactions).
  - **One reaction per actor per event**; after someone reacts, the card refreshes for remaining actors.
  - **Continue** closes the window and applies HP (with Guard/Evade mitigation).
  - Pressing **Roll** on an attack entitles reactions even on a **miss** (window still opens).

## [0.9.274] - 2026-08-08

### Fixed

- **Ranged targeting always picking a nearby token (e.g. Fynn)**: stage capture no longer confirms a guessed target from stale `mousePosition`. Each valid target gets a stage hit-pad bound to its token id; rings are non-interactive. Client→canvas coordinates used for cancel/out-of-range checks. Look for `via: "stage-hit-pad"` in confirm logs.

## [0.9.273] - 2026-08-08

### Fixed

- **Ranged/melee targeting cancel on distant tokens**: capture-phase miss no longer immediately cancels (that killed overlays before they could fire). Token pick now prefers the PIXI event-target token, then `canvas.mousePosition` / stage coords; verbose `[MS NPC Targeting] RANGED pointerdown` logs included for diagnosis.

## [0.9.272] - 2026-08-08

### Fixed

- **Target picking**: ranged/melee/utility clicks no longer take the first overlapping token in Foundry `placeables` order. Picks the closest / topmost token under the cursor (and prefers in-range valid targets for ranged), so clicking Sjossfur no longer silently selects someone else.

## [0.9.271] - 2026-08-07

### Added

- **Basic Combat Maneuvers** (universal options for all combatants):
  - **Basic Attack**: Weapon Damage + MR × 2d8; no Active Power effects; weapon properties / Passives / Buffs still apply.
  - **Basic Movement**: Move, Dash (2× Speed, locks base Attack), Disengage (safe move + locks base Attack), Quick Load (Reload 1, cap MR), Stand Up (costs Attack Action), Flee (4× Speed; no Attacks / Reactions / Stones until next Turn).
  - **Basic Reactions** in the Reaction Window: Guard (+MR×2 Armor), Evade (+MR×2 Evade), Counterattack (Basic Attack; does not spend an Attack Action). Not Powers — reusable with extra Reactions.
  - **Initiative: Delay**: skip Turn, pick after whom to act; permanent Initiative change; can carry into the next round.

### Changed

- **Threatened Ranged**: Disadvantage when an enemy has you in *their* melee reach; those enemies may spend a Reaction after declaration (wording aligned).
- Radial **Weapon Attack** label → **Basic Attack**.

## [0.9.270] - 2026-08-07

### Changed

- **Combat carousel**: removed the old portrait HP/Stress resource bars. Stress now uses a segmented bar under HP in the same layout (Healthy → Breaking).

## [0.9.269] - 2026-08-07

### Added

- **Reaction Window chat card** after damage (post-phasing): lists who can still react and which powers they have — the hit target plus allies within 4 m with Ally Reactions — so the table sees the window before the spend dialog.

## [0.9.268] - 2026-08-07

### Fixed

- **Reaction: Evade** now applies against the triggering attack: dialog preview shows `Evade → Evade+bonus vs Attack total` and whether the reaction would **negate** the hit before you spend it. If `(Evade + bonus) > attack total`, damage is cancelled (no roll). Removed the old “not applied retroactively — track manually” note.

## [0.9.267] - 2026-08-07

### Changed

- **FilePicker**: sheet image edit no longer falls back to the deprecated global `FilePicker`; uses only `foundry.applications.apps.FilePicker.implementation` via `getFilePickerClass()`.

## [0.9.266] - 2026-08-07

### Fixed

- **NPC Range Short/Long semantics** (Players Guide Threatened Ranged + range bands): sheet **Short** is the gifted full-pool band (0…Short), **not** a minimum attack distance. Any target within **Long** can be selected, including 1–2 m. Beyond Short, Medium/Long reduce the dice pool (100% / 75% / 50%). Martial NPC ranged attacks use **Threatened Ranged** (Disadvantage + Reaction/OA window) when enemies are in melee reach; spells stay exempt. Labels renamed Min/Max → Short/Long; Long selectable 8–48 m.

## [0.9.265] - 2026-08-07

### Fixed

- **NPC Range targeting stall**: clicking a token outside Long range no longer silently cancels; warn with distance. Debug logs list nearby token distances and confirm when the attack card is created.

## [0.9.264] - 2026-08-07

### Changed

- **NPC targeting debug**: verbose `[MS NPC Targeting]` logs on sheet write, form submit, radial build, and attack select — dumps combat-visible attack list, token vs world comparison, power items on the actor, and which branch (Melee AoE / single / Range) will run. Hard dialog blocks removed; live row re-read remains.

## [0.9.263] - 2026-08-07

### Fixed

- **NPC Melee AoE still opening after sheet clear**: `system.phases` object-shaped data is now coerced to an array (combat no longer falls back to a stale root Melee AoE row). Targeting is mirrored to root + `flags.mastery-system.npcTargeting`, synced to world/token actors, and hard-blocked before the Melee AoE dialog when live AoE is off.

## [0.9.262] - 2026-08-07

### Fixed

- **NPC Melee AoE always opening**: targeting is now persisted by replacing the whole attack row / `phases` array (dot-path updates into phase attacks were sticky). Combat re-resolves Melee/Range + AoE from live actor data on select, so `—` / Range cannot still open Melee AoE. Louder `[MS NPC Targeting]` console logs.

## [0.9.261] - 2026-08-07

### Fixed

- **NPC attack targeting UI**: Row 1 is **Melee / Range** with Reach 1–8 or Min/Max 12–24; separate **AoE** row (`—` = normal single-target). Removed sticky AoE-Form / Fern-Minimum leftovers.
- **NPC AoE off is authoritative**: radius `< 2` / `—` hard-writes `npcAoeRadiusM: 0` + `npcAoeShape: 'none'` on the actor so combat no longer opens Melee AoE from stale data. Switching Melee↔Range also clears AoE and resets meters.
- **Radial / description**: AoE gated only by radius ≥ 2 m (ignore leftover shape); descriptions use `Melee` / `Range` and only show AoE when active. Console debug logs on sheet switch and radial resolve.

## [0.9.260] - 2026-08-07

### Changed

- Version bump for Foundry package refresh (includes 0.9.259 NPC Fernkampf / AoE clear fixes).

## [0.9.259] - 2026-08-07

### Fixed

- **NPC Fernkampf**: Reach/Fern now uses explicit `melee`/`ranged` values (empty Reach no longer fails to persist); switching to Fern bumps meters into 12–24.
- **NPC AoE off**: "—" submits `0` so a stuck 2 m radius is overwritten; shape clears with it.
- **NPC print**: Reichweite no longer renders as `1,2,3,4,5,6,7,8` (Handlebars `range` helper collision).

## [0.9.258] - 2026-08-07

### Changed

- Version bump for Foundry package refresh (includes 0.9.257 NPC sheet dropdown + AoE fixes).

## [0.9.257] - 2026-08-07

### Fixed

- **NPC sheet dropdowns** (Angriffspool, Schaden, Angriffe/Runde): removed a broken `_prepareSubmitData` override that could drop saves; fixed Handlebars `selected` paths so choices stick after re-render.
- **NPC AoE**: starts at **2 m** when a shape is chosen; **— / 0** clears AoE and the attack is normal again.

## [0.9.256] - 2026-08-07

### Fixed

- **AoE targeting on Foundry v14**: placement preview no longer crashes on removed `getSnappedPosition` — snaps via `getCenterPoint` / `getSnappedPoint`, paints hex/circle under the cursor again.
- **NPC AoE stuck on**: empty/"Keine" AoE shape now clears persisted shape+radius; AoE mode requires shape **and** radius > 0.
- **NPC ranged AoE** enters cursor placement (hostile-zone) instead of single-target ranged mode.
- Melee AoE shows a burst hex preview around the attacker while the primary dialog is open.

## [0.9.255] - 2026-08-04

### Added

- Printable **NPC sheet** (header control „Bogen drucken“): one A4 page per boss phase with Kampfwerte, HP, attacks/powers (pool, damage, range, AoE, Spell/Split, Angriffe/Runde, stress, specials).

## [0.9.254] - 2026-08-04

### Fixed

- NPC radial **ATK** count now follows the live Angriffe/Runde sum (no longer stuck at 1).
- Adding an NPC **phase** copies Evade / Armor / Speed / HP (and attacks) from the previous phase / root sheet instead of resetting to defaults.

### Added

- NPC radial **Active Buff** segment lists catalog Active Buffs for selection.
- Combat carousel: **double-click** a portrait opens that combatant's actor sheet.

## [0.9.253] - 2026-08-04

### Changed

- Moved rulebook markdown from `Rules/` to `docs/Rules/`.
- Pruned outdated docs (v0.9.8 reports, public-release plans, old structure JSON examples). Kept import schema/examples, asset checklist, and catalog audit output.

## [0.9.252] - 2026-08-04

### Removed

- Deleted legacy standalone `tools/artifact-awakening/` module (D&D5e-era prototype). Live Artifact Builder remains in `src/artifacts/`.

## [0.9.251] - 2026-08-04

### Removed

- NPC sheet: freestyle **Spezial-Listen (Schaden / Raises)** block (`npcCombatSpecials` / `npcRaiseSpecials`). Speziale belong on each attack/power.

## [0.9.250] - 2026-08-04

### Changed

- NPC **Angriffe/Runde**: each power appears that many times in the radial menu; **ATK** is the sum of those copies (sheet field is derived/readonly).

## [0.9.249] - 2026-08-04

### Changed

- Encounter Generator: boss HP is substantially thicker (higher TTK, realism pad for raises/exploding, per-phase hit floor) so phases no longer melt in a few player hits.

## [0.9.248] - 2026-08-04

### Changed

- Encounter Generator: fills NPC **Spell** (`npcIsSpell`) and **Angriffe/Runde** (`npcAttacksPerRound`) on generated attack rows; review step can edit both before create.

## [0.9.247] - 2026-08-04

### Added

- NPC attacks: **Spell** checkbox — Casting TN uses hard MR standard (`8 × Mastery Rank` + Spell Resistance) instead of Evade.
- NPC attacks: **Angriffe/Runde** dropdown (1–5) limits how often each power can be used per round (still spends global attack slots).

## [0.9.246] - 2026-08-04

### Changed

- NPC sheet: removed Splash damage field and NPC splash wiring from attacks.

## [0.9.245] - 2026-08-04

### Changed

- NPC sheet: window type label is **NPC**; attack range is **Reach** (1–8 m) or **Fern** (min 12 / max 24 m).
- NPC sheet: Splash/Stress labels clarify W8 counts; Specials dropdown drops Legacy entries and groups Instant / Abklingend / Timed / etc. (no Extra Attack).
- NPC ranged targeting respects minimum range; melee NPC attacks with Reach up to 8 m stay on the melee path.

## [0.9.244] - 2026-08-04

### Changed

- Removed obsolete root `LICENSE` stub; `LICENSE.md` is the sole canonical proprietary license file shipped with the system.

## [0.9.243] - 2026-08-03

### Changed

- Added proprietary source-available licensing structure: `LICENSE.md`, Media and Community Use Policy, Asset Notice, Contributing guide, and Third-Party Notices.
- Clarified free play, monetized media coverage, and paid GM sessions are permitted; official Foundry core remains proprietary with no public modified distributions without written authorization.
- Marked `package.json` as `"private": true` and pointed the license field at `LICENSE.md`.

## [0.9.242] - 2026-08-03

### Changed

- Public-repo cleanup: HTTPS lockfile for clean `npm ci`, player-first README, `RELEASING.md`, allowlist release packaging + fail-fast release workflow (prerelease when < 1.0), removed missing `sample-*` packs, Divine Clash stone icon defaults.
- Docs clarify that Foundry system versions continue on `0.9.x` and the Destroyed Faith rulebook uses an independent version sequence.
- Install `download` intentionally remains on `main.zip` by project policy.
- Removed dedicated debug/trace logging infrastructure (logger, combat/DR/stone debug helpers and settings).

## [0.9.241] - 2026-08-02

### Changed

- **Critical(X)** is a per-round attack quota: up to X attacks receive Critical each Round. Attack Dice always explode on **7–8**; Damage Dice never explode; X is never explode strength. Round quota resets each combat round (`RoundState.criticalQuota`).
- Catalog audit: `ab-critical` is `correct` (no longer `requires-rule-decision`).

## [0.9.240] - 2026-08-01

### Added

- **Summons V2 Bond Ritual UI:** Full create / token shop / skills / specials / body powers / dissolve workflow (`SummonBondDialog`). Stone Powers Summons tab lists `summonBonds` only.
- Summon combat helpers: shared Bond attack budget, Special once/round, Reaction once/round (`summon-combat.ts`).
- Critical resolution isolator + docs (`critical-resolution.ts`, `docs/CRITICAL-RESOLUTION.md`).
- Verification tests for Weaken/Soulburn, saves removal, senses, reactions, summons, Critical isolation.
- Abschlussbericht: `docs/RULES-V098-COMPLETION-REPORT.md`.

### Changed

- Legacy Familiar editor removed as canonical Summon creation path (migration-only).
- Artifact Summon Token Generator clarified as +4 bonus Tokens per Artifact Summon Stone (not a conflict with Bound Stones ×8).
- Summon actor sheet surfaces V2 bond fields.

### Removed

- Familiar draft editor from Stone Powers Summons tab.

## [0.9.239] - 2026-08-01

### Added

- Machine-readable Rules↔Foundry catalog audit (`npm run audit:catalog` → `docs/catalog-audit.json`).

### Fixed

- Active Buff Evade / Evade+TempHP / Armor+Evade curves aligned to Rules tables.

## [0.9.238] - 2026-08-01

### Changed

- **Rules v0.9.8 alignment:** Base Speed **8 m**; Movement Powers replace normal Movement for the round; Active Buff Critical wires into attack explode-on-7–8; Root reduces by Mastery Rank at turn start; Skill category Awareness → Perception; Active Buff Armor/Evade curve synced to +5…+65; Summon Aura radii banded 8/16/24/32 m.
- **Summons V2:** Universal Summon Bond model (`system.summonBonds`) with Tokens = Bound Stones × 8, one Movement Mode 8–16 m, Bond vs Body upgrades, migration from legacy `familiars`.

### Removed

- Awareness / Heightened Senses passives from the catalog (Combat Senses use the Sense Slot).
- Orphan `dist/utils/saving-throws.*`; Tower weaken-save step disabled; condition saveTypes cleared.

### Added

- Migrations: `speed-8m`, `summon-v2`.
- Tests for Summon Bond rules and Rules v0.9.8 combat/catalog samples.

## [0.9.237] - 2026-07-31

### Changed

- **Hit blood FX uses Health Level outcome + sheet Blood Color:** Damage apply now spawns blood under the target token after HP is actually applied. Chip damage inside the same health level draws a few animated splatters; depleting a bar / dropping to the next health level spawns a large animated puddle. Color comes from `system.bloodColor` on the character or NPC sheet (default dark red).

## [0.9.231] - 2026-07-30

### Added

- **NPC attacks can deal Stress damage (`npcStressD8`):** New "Stress Nd8" dropdown (1–4d8) on every NPC attack row (base + extra attacks, with and without phases). On a hit, the dice are rolled plain (non-exploding, like Social Combat stress) and applied via the stress pipeline — the target's Stress Armor (floor(Resolve/8)) mitigates automatically. The chat shows a dedicated stress line and the roll appears in the damage-card details; the radial attack description lists "Stress: Nd8".
- **Generated bosses carry a signature stress attack:** Every encounter-generator boss gets exactly ONE attack per phase cycle with a stress rider — preferably the first direct single-target damage row. Minor/standard bosses inflict 1d8, major/mythic 2d8. Adds and environment zones never deal stress. The journal cycle table shows it as e.g. "6d8 + 2d8 Stress". Re-generate existing encounters (or set the dropdown manually) to pick it up.

## [0.9.230] - 2026-07-30

### Fixed

- **Generated bosses are no longer paper-thin (49 HP vs a MR 2 party):** The encounter generator sizes boss HP from party DPS × target time-to-kill, but the party damage estimate missed artifact weapons entirely (only `weapon`-type items were scanned — a Monarch Greatsword wielder fell back to 2d8) and ignored attack-power bonus dice (+2–4d8 riding on the weapon). Player hit damage is now estimated from the best weapon (real OR equipped artifact weapon) plus the strongest attack power — or the strongest spell when it out-damages that combo. A 4-player MR 2 party with 5d8 artifact weapons + 3d8 powers now yields ~600 boss HP across phases instead of 49. Threat Report duration and add durability (minion HP) use the same metric and are fixed along with it. Re-generate existing encounters to pick up the new math.
- **NPC sheets can scroll again:** An ApplicationV2 migration regression — V1 core CSS gave sheet windows `overflow-y: auto`, V2 windows clip instead, and the sheet root is now a `<div>` the old flex-`<form>` rules never match. Long sheets (e.g. generated NPCs with many attack rows) were cut off with no scrollbar. The V1 scrolling behavior is restored for all mastery sheets (NPC, Summon, Character, Item).

## [0.9.229] - 2026-07-29

### Fixed

- **Primary AoE targets can Dive for Cover too:** The rules grant the Reaction to every creature inside the area, but v0.9.228 only offered it to secondary targets. After a successful Area-TN roll the primary target is now asked first — spending its Reaction and moving fully outside the area skips its damage dialog entirely. Secondary targets still resolve normally (with their own Dive-for-Cover prompts and Hex/Sundered splash dice) even when the primary escaped, since the single Area-TN roll hit them all.

## [0.9.228] - 2026-07-29

### Changed

- **AoE attacks roll once vs the fixed Area TN (8 × Source Mastery Rank):** Per the updated Players Guide, AoE attacks no longer roll against the primary target's Evade or a Casting TN + Spell Resistance — the attack card shows "Area TN: X (8 × Mastery Rank Y)" and a single roll decides the whole area: on a success every valid non-excluded target is hit. Raises still add +4 each to the Raise TN, and AoE spells keep their spell mechanics (Blood Raises, spell cost split). The "no primary target" splash path now also makes this Area TN roll (previously it applied splash with no to-hit at all) — a miss affects nobody.
- **Secondary AoE targets: Dive for Cover replaces the Body save:** Instead of rolling Body vs MR×8, a creature in the area may now spend its Reaction on Dive for Cover — move up to 2 × its own Mastery Rank meters; fully outside the area = not affected (movement does not provoke Reactions). The prompt walks through spending the Reaction and confirming whether the token ended up outside.
- **Hex/Sundered now apply to AoE splash damage:** Secondary targets that already carry Hex (when the AoE power is a spell) or Sundered (when it is martial) take +1d8 bonus splash damage per 2 points (rounded up), matching the primary-target damage pipeline. The chat line breaks the bonus out, e.g. "3d8 power + 2d8 Sundered(4)".
- **Encounter generator prices AoE rows against the Area TN:** AoE cycle rows solve their attack dice against the fixed Area TN instead of the party's average Evade, and the Threat Report gains an "AoE-Trefferchance (Area TN X, ignoriert Ausweichen)" line — AoE hit chances are now predictable and party-independent, which is exactly why enemies should carry a few AoE attacks alongside their direct ones.
- **Languages button in character creation is now impossible to miss:** The "Pick Languages" button on the character sheet was completely unstyled and looked inactive. It is now a clearly clickable accented button, and while the character-creation language pick is still missing it renders filled and pulsing; known languages show as tag chips next to it.

## [0.9.227] - 2026-07-29

### Changed

- **Mark is now spent AFTER the damage roll:** Instead of a blind pre-roll dropdown on the damage card, hitting a Marked target now pops a post-roll prompt once the dice are known. The dropdown shows the exact outcome of every option — e.g. "Mark 4: 30 → 45 damage (+15)" — so the attacker only spends Mark when it actually gains something. If no damage die lies below the possible floor, no prompt appears at all (the roll details note "nothing to gain") and the Mark stays on the target. Runs after the Faith-Fracture reroll decision so the floor applies to the final dice; Mark is still consumed only by the amount actually spent, never twice on a reroll.

## [0.9.226] - 2026-07-28

### Added

- **Damage rolls can be rerolled with a Faith Fracture:** After all damage dice are rolled — but before Mark spend, status effects, or damage application touch the target — the attacker sees the total and may spend 1 Faith Fracture to reroll ALL damage dice once (the new result is final, per the one-reroll-per-roll rule). Only offered to player characters with a Fracture available; the prompt lists the full dice breakdown so the decision is informed.

### Changed

- **Document sheets migrated to ApplicationV2:** Character, NPC, Summon, Item, and Artifact sheets no longer extend the deprecated V1 `ActorSheet`/`ItemSheet` (the "V1 Application framework is deprecated" console error on sheet open is gone). Templates and behavior are preserved: tabs remember their active state across re-renders, the equipment grid and item lists remain drag & drop sources, fields still auto-save on change, and the rich-text bio/description editors now use Foundry's native `<prose-mirror>` element. The "Bogen drucken" button moved into the sheet window's control menu (V2 has no free-form header buttons). Note: classic `Dialog` prompts (damage confirmations etc.) are still V1 — support runs until Foundry v16; DialogV2 migration is a separate follow-up.

## [0.9.225] - 2026-07-28

### Fixed

- **Melee AoE ally filter no longer swallows NPCs:** The v0.9.224 ally heuristic treated "both tokens Hostile" as allied (meant for GM/NPC attackers) — in scenes where every token carries the HOSTILE default disposition this flagged ALL burst candidates as allies and left the primary dropdown empty. Allies are now strictly the player side: player characters (actor type `character`, regardless of token disposition) and FRIENDLY-disposition tokens. NPCs (e.g. a combat dummy) are never filtered out. The same PC↔PC rule was added to the AoE zone panel's ally detection for consistency.

## [0.9.224] - 2026-07-28

### Added

- **Melee AoE primary dialog: pre-checked ally filter:** The "Melee AoE — Primary target" dialog now carries an "Exclude allies/players (Verbündete ausnehmen)" checkbox, checked by default. Allied tokens (same disposition side, same actor, or shared player owner) disappear from the primary dropdown AND from the secondary splash pool; unchecking re-allows friendly fire (allies are marked "(ally)" in the list). If only a single ally stands in the burst, the dialog now opens instead of silently auto-targeting them; if the filter leaves no valid target, Confirm aborts with a hint.

## [0.9.223] - 2026-07-28

### Added

- **New Wits Stone Power "Seize the Moment" (`wits.initiativeShop`):** The rules-sanctioned "Additional Initiative Shops" access — assign it in the Stone Powers dialog to roll Initiative again and reopen the Initiative Shop; the new roll replaces the current score. Repeated uses simply cost more Stones via the tier ladder. The Wits pool now carries 5 powers; the Stone Powers dialog renders every pool power instead of a fixed four.

### Fixed

- **Initiative no longer rerolls every round:** The round-advance pipeline ran the full initiative phase (fresh rolls + Initiative Shop for everyone) after Stone Powers in every round. Per the Players Guide ("Initiative is not rolled again at the start of each Round"; the Shop "is normally available only immediately after the initial Initiative roll"), rounds 2+ now keep the existing Initiative and only re-sync the turn pointer to the highest remaining score.
- **Wits "Initiative Boost" was a no-op:** The power wrote `stoneBonuses.initiativeBonus` into the round state, but nothing ever read it. Now: in round 1 (stones are assigned before the initiative roll) the roll folds the bonus into the score; in rounds 2+ the bonus is applied directly to the persisted Initiative and the turn order updates. Since the boost lasts "this round", it is recorded (`msInitiativeBoostThisRound`) and reverted when the next round starts.
- **A roll can now really only be rerolled once:** The original message was marked as consumed after a Faith Fracture reroll, but the reroll's own result message was created with `canReroll: true` — rerolls could be chained indefinitely. Reroll results (both the bare roll replay and the full attack-pipeline reroll) are now flagged `isRerollResult`: no reroll button is rendered on them and the GM-side executor rejects them outright. Single-die abilities (Advantage's "reroll each 1 once", Sentinel "Oracular Overclock") are unaffected and already enforce once-per-die.

## [0.9.222] - 2026-07-28

### Added

- **AoE target panel: "Verbündete/Spieler ausnehmen" checkbox:** The radius target-selection panel (zone placement) now carries a hard ally filter — allies/player characters are never pre-selected, the "All" button skips them, and manual clicks on ally tokens are rejected with a hint. Defaults to ON for attack zones (hostile-zone AoE / attack-slot powers) and OFF for utilities (healing, buffs). Unchecking re-allows friendly fire; the "Allies" quick-select button unchecks it automatically.
- **Spell Raise cost dropdown:** The free-text "Spell cost split" number inputs on attack cards are replaced by a single dropdown listing only complete, valid splits (e.g. `2d8 damage`, `1d8 damage + 1 Special value`, `2 Special value`) — always summing to the exact Raise cost. Options rebuild live as Raises are added/removed; paying purely with Special value no longer requires touching a dice field.

### Changed

- **Radial menu button: new icon and position:** The Token HUD button that opens the radial menu now shows a concentric target glyph (red/yellow/blue rings, `assets/icons/radial-target.svg`) and sits centered in the HUD's middle column — between the left (Start/Exit Combat) and right (configuration) button stacks instead of directly below them.

### Fixed

- **Combat carousel survives page reloads:** The carousel only opened on the `combatStart` hook, so reloading mid-encounter lost it until the next combat. On canvas ready, an active started encounter now reopens the carousel automatically with current values.

## [0.9.221] - 2026-07-28

### Fixed

- **Failed Raise now actually subtracts the Raise Cost from damage:** A failed Raise (hit Normal TN, missed Raise TN) rolled the power's full damage — e.g. 2d8 instead of 0d8 for an MR 2 character who paid 2d8 for the Raise. The declared raise plan lives in a fragile DOM attribute on the Roll button (`data-raise-plan`) that a chat re-render silently resets to `[]`, while the Raise TN survived into the roll. The Raise TN actually rolled against is now the ground truth: if it implies more Raise slots than the transported plan carries, the missing slots are rebuilt as default damage Raises — so the cost (MR d8 per Raise, Players Guide "Martial Raise Cost") is always paid on a partial outcome and the effects land on a full success. Applied in both the roll handler and the damage dialog.
- **Damage card names the lost cost:** The partial-outcome line now reads e.g. `Raise failed — applying — (Raise cost of 2d8 lost)` instead of the ambiguous `(cost lost)`.
- **`Maximum call stack size exceeded` on scene load for character tokens:** `prepareBaseData` checked combat membership via `combatant.actor` — that getter lazily builds the synthetic token actor, which was itself mid-construction, recursing through `prepareData` until the stack overflowed (the `_deepClone`/`_safePrepareData` error cascades at startup). The check now compares the stored `combatant.actorId`, which touches no actor construction.

## [0.9.220] - 2026-07-28

### Fixed

- **Status icon hover no longer shows a "question mark":** The carousel status icons used `cursor: help` (arrow with a question mark) and the effect name only appeared via the browser's native `title` tooltip after a 1–2 s delay. Icons now use Foundry's styled tooltip (`data-tooltip`) — hovering shows e.g. `Sundered (4)` promptly — and a normal pointer cursor.

### Changed

- **Real status effect icons:** All 30 status icon SVGs (`assets/icons/status/`) were identical placeholder graphics (dark square with a gray dot). Each effect now has a distinct, recognizable glyph — blood drop (Lacerate), flame (Ruin), snowflake (Slow), broken sword (Sundered), crosshair (Mark), holy shield (Smite), etc. These feed `CONFIG.statusEffects`, so the token HUD radial benefits too. Intended as readable interims until artist icons land.

## [0.9.219] - 2026-07-28

### Fixed

- **Faith Fracture reroll of an attack now continues into the damage flow:** Rerolling a missed attack that then hit was a dead end — the reroll only replayed a bare roll message from the stored recipe, disconnected from the attack card, so the damage dialog never opened. Attack rolls now remember their attack card (`attackCardMessageId` in the roll recipe), and a Faith reroll re-runs the full attack pipeline from that card: fresh dice with the same parameters (incl. the planned raises), and on a hit the damage dialog + follow-ups (AoE secondaries, specials) as usual. Nothing is double-paid — action cost, Dread gate, Disrupt consumption, and Blood-Raise HP are skipped on the reroll since the original roll already settled them. Player rerolls run on the player's client (where their raise plan lives); GM-forced NPC rerolls run on the GM's client.
- **`ActiveEffect application phase … has already completed` error cascades:** `MasteryActor` overrode `prepareData()` and re-ran `prepareBaseData()`/`prepareDerivedData()` after `super.prepareData()` — in Foundry v13 that corrupts the ActiveEffect phase tracking on synthetic (unlinked token) actors, making every subsequent update on the token log error cascades and silently overwriting ActiveEffect changes to derived values. The override is gone; core's v13 preparation order (base → embedded/effects "initial" → derived → effects "final") now runs exactly once per cycle.

## [0.9.218] - 2026-07-28

### Added

- **Attack card shows the on-hit damage total:** The raise panel preview now sums weapon dice + power dice, e.g. `On hit (before raises): 9d8 total (5d8 weapon + 4d8 power), Precision(2)` — and updates live while planning raises, so the raise decision can be made against the real total. Spells and flat unarmed damage keep the plain power summary. The former label "Before roll" was misleading (it was never the attack pool — the To-Hit dice come from the attribute shown above).

### Fixed

- **Weapon specials no longer render as `[object Object]`:** Artifact virtual weapons carry specials as `{ specialId, value }` refs (conventional weapons carry strings). Attack card and damage dialog now format both shapes readably (e.g. `Precision(2)`) and drop empty entries — the "Weapon specials" row disappears entirely when the weapon has none.

## [0.9.217] - 2026-07-28

### Fixed

- **Finesse applies to weapon-carried attack powers:** Attack powers like Melee Single Attack resolved their To-Hit attribute from the mastery tree (e.g. Crusader → Might) before the wielded weapon was ever considered — a Finesse artifact still rolled Might. Non-spell attack powers roll the equipped weapon's dice, so a Finesse weapon (innate or artifact Free Trait) now swaps the To-Hit to Agility, beating the tree default. Spells keep their casting attribute; damage is unaffected. Works regardless of artifact activation (the weapon profile counts even while powers are still locked).

### Changed

- **Node Editor: Base Type kit is remove-only.** Picking a Base Type takes over the weapon's full kit (innates + specials). Innate/Special rows are now read-only: the GM may remove entries (×) that don't fit the artifact — but can no longer swap or hand-add them (both "+ Add" buttons removed). Special Strength (the X value) stays editable. The single Free Trait dropdown is the only allowed innate addition; new Specials come from the artifact's Powers. Existing hand-added entries survive and remain removable.

## [0.9.216] - 2026-07-28

### Added

- **Free Trait for weapon artifacts (Node Editor):** New dropdown below Base Type in the Edit Artifact Node dialog. Every weapon artifact may pick exactly ONE weapon property for free on top of its base type's innate abilities — eligible: Finesse, Light, Versatile, Reach (+1 m), Balanced, Defensive (Spell Focus, drawbacks and delivery modes excluded). Root-node only; child levels inherit the pick, and swapping it cleanly replaces the old trait across the whole tree (`system.freeTrait` + folder sync). The trait is stored inside `artifactWeapon.innateAbilities`, so info panel, damage dialog, print sheet and combat pipeline pick it up automatically.

### Fixed

- **Reach works on artifact weapons:** The melee reach bonus in the radial menu only read real equipped weapon items; an equipped artifact weapon with `Reach (+1 m/+2 m)` now extends reach too.

## [0.9.215] - 2026-07-28

### Fixed

- **NPC / Summon defenses read live from the stat block:** Armor, Evade and Speed now come from the editable NPC sheet fields (per-phase for phased bosses) instead of `Mastery Rank + equipment items` — an NPC with Armor 12 no longer soaks with just its MR (2). Mid-combat edits and phase switches reach the hit/damage pipeline immediately; Corrode/Expose maluses and buffs still apply on top.
- **Attack Specials land on the target again:** Catalog Martial powers (Melee/Ranged Single & AoE) carry a `SPECIAL` picker placeholder in their template levels. The attack card / damage dialog re-read level data from the raw template, so the placeholder was never bound to the chosen Special — the pipeline emitted a meaningless "Special(X)" and no status effect was applied. Both loaders now prefer the item's bound levels and re-bind `chosenSpecial`; an unbound placeholder can no longer reach the damage/status pipeline.

### Added

- **Combat Carousel status icons:** Each combatant card shows small icons for the Specials actually affecting it (from `system.statusEffects`), with "Name (X)" hover tooltips. Only present effects are listed (value > 0 or valueless conditions like Prone) — no buff/passive noise; updates live when effects change.

## [0.9.214] - 2026-07-28

### Changed

- **All artifact slots accept all attributes:** The per-slot attribute restriction for Stone Functions (e.g. Body = Vitality/Might only, Head = Wits/Intellect only) is obsolete per the updated rulebook. `ATTRIBUTE_ACCESS_BY_SLOT` now lists all 7 Attributes (Might, Agility, Vitality, Intellect, Resolve, Influence, Wits) for every slot; `isAttributeAllowedForStoneFunctionInSlot` accepts any valid Attribute on any slot. No migration needed — the GM Node Editor already offered all attributes and the actor-side aggregator reads the pick's attribute directly.

## [0.9.213] - 2026-07-28

### Changed

- **Vitality Stone Powers aligned with the rules table:** The Vitality pool is now exactly Temporary HP / Endure Special / Remove Scar / Extend Active Buff. Removed the off-rules `vitality.armor`, `vitality.endureInjury` and `vitality.secondChance`.
- **New: Endure Special (Vitality):** Reduce one negative diminishing Special on yourself by 2/4/8/12 (picker dialog when several apply; Regeneration is never reducible).
- **New: Extend Active Buff (Vitality):** The next Active Buff you activate this turn lasts +1/+2/+3/+4 rounds. Stored as a per-turn stone bonus (`extendActiveBuffRounds`), consumed on activation in `activateActiveBuff`, highest value wins (totals, no stacking), unconsumed extensions expire with the turn.
- **Wyrm Scales (Heavy) L3:** Armor Stone Support now targets `might.armor` (the ARMOR Stone Power lives in the Might pool; Might is slot-legal for Body artifacts). Echo Artifacts pack regenerated — no `vitality.armor` references remain.
- **Tests:** Vitality pool asserted against the rules table; dedicated specs for Endure Special and Extend Active Buff; tree-builder expectations updated (1162/1162 green).

## [0.9.212] - 2026-07-28

### Fixed

- **Radial info panel weapon damage:** Attack options now show the damage of the weapon that will actually roll — equipped weapon, artifact weapon (live-derived dice, e.g. 5d8 two-handed L1) or unarmed — instead of a hardcoded `1d8` fallback that ignored artifact weapons.
- **Inactive artifacts grant no powers:** Equipped but not-yet-activated artifacts no longer surface their level-progression actives, movement, reactions or their own attack entry in the radial menu. Their weapon damage still applies (an inactive artifact greatsword keeps its derived dice); the generic "Weapon Attack" reappears so it stays usable.
- **Artifact attacks always use the artifact weapon:** The artifact's own (non-spell) attack rows force its weapon into the attack/damage pipeline via `forcedWeaponItemId` — including the artifact's own ranged rows — carried through chat-card flags into the damage dialog.

### Changed

- New helper `artifactPowersUnlocked(actor, item)` in `artifact-actor-rules.ts` (activation flag → evolution-tree link → legacy ad-hoc artifacts stay enabled).
- **Test suite green again (1156/1156):** Repaired 12 stale tests that asserted outdated specs — worn+dedup requirements for artifact-bound stones, Faith Fractures default 8, Vitality's 5th Stone Power (Remove Scar, 33 total), canonical `tempHP` field, Moonlight Judgment's Smite AoE template, Shadowgrave armor-weight-class bonus split.

## [0.9.211] - 2026-07-20

### Added

- **Mark spend choice:** Damage card lets the attacker optionally spend 0..Mark for a Damage Floor (no longer auto-spends).
- **Smite runtime:** `Smite(X)` adds +Xd8 vs Undead/Fiend only; never stored as a lasting status.
- **NPC creature type:** Sheet dropdown (`system.creatureType`) including Undead and Dämon/Fiend for Smite validity.

### Changed

- Mark floor helpers live in `src/dice/mark-floor.ts`; creature-type helpers in `src/utils/creature-type.ts`.

## [0.9.210] - 2026-07-15

### Added

- **Power Catalog:** ~25 missing templates from the updated Rules books — Health Level Heal, Cleanse Absorption, Mental Attack / Mind Illusion; Ward, Telepathy / Mind Link, Bound Host, Thornhide, Invisibility, Parry, Absorption, Damage Negation; Summon Damage/Armor Auras, Thorns, Reinforced Parry / Intensified Absorption / Reinforced Damage Negation; Repositioning Intercept, Reactive Cleanse, Riposte, Reflection, Reactive Overload.
- **Rules source MDs** under `Rules/` (actives, active-buffs, passives, reactions, movement, artefacts, player-guide).

### Changed

- **Ward Passive** replaces Mini-Cleanse in the catalog and Tower Wizard; Mini-Cleanse is no longer offered as a pickable template.

## [0.9.209] - 2026-07-14

### Changed

- **Combat Senses (Battle Sheet):** Compact display under Movement, aligned with Passives — only the active sense (special sense replaces Normal Combat Awareness when granted) plus optional Darkvision. Removed Sense Slot picker grid and “pick exactly one” copy from print and character sheet.
- **Combat Senses (logic):** Granted special sense auto-replaces Normal Combat Awareness when no explicit slot is set.

## [0.9.208] - 2026-07-14

### Fixed

- **Combat Senses templates:** Corrected mismatched Handlebars block tags (`{{#unless}}…{{/if}}`) in the battle-senses partial and character print sheet, which prevented mounting Combat Senses and blocked “Bogen drucken”.

## [0.9.207] - 2026-07-14

### Fixed

- **Character sheet open loop (root cause):** `_onUpdate` no longer calls `super._onUpdate` while the sheet is still mounting (`!rendered` or mid-render). World migrations / actor updates during open were interrupting `super.render()` before `activateListeners` ran.
- **Combat Senses deferred mount:** Battle-senses UI renders from a partial *after* `activateListeners`, outside the initial form paint.
- **Removed render coalescing** that could confuse Foundry v14's Application lifecycle; nested renders are blocked with `#isRendering` instead.

## [0.9.206] - 2026-07-14

### Fixed

- **Character sheet open loop (continued):** Combat Senses granted-sense checkboxes and Darkvision no longer use form-bound `name="system.combatSenses.*"` fields (artifact-granted senses showed checked while actor data differed, re-triggering Foundry form sync). All battle-senses controls now use explicit change/click handlers with `{ render: false }` updates. Attribute-baseline migration runs before the first paint and no longer auto-re-renders the sheet.

### Added

- **Regression test:** Battle-senses block must not contain any `name="system.combatSenses.*"` form bindings.

## [0.9.205] - 2026-07-14

### Fixed

- **Character sheet open loop:** Combat Senses Sense Slot no longer uses form-bound radio inputs (which caused infinite re-renders on sheet open in Foundry). Selection uses explicit button clicks; overlapping renders are coalesced.

### Added

- **Regression test:** `character-sheet-combat-senses-regression.test.ts` blocks reintroducing `activeSenseId` form radios in the battle-senses slot grid.

## [0.9.204] - 2026-07-13

### Added

- **Combat Senses on battle sheet:** Prominent sense-slot picker at the bottom of the character sheet Attributes tab and on the printed battle sheet (page 5).
- **Guided Combat Package Wizard:** Player-facing copy and decision flow — Passive 2 intent groups, attack delivery step, Special Focus step, Active Buff explanations, and a “What you built” review summary with simple rotation.

## [0.9.203] - 2026-07-13

### Fixed

- **Dialog header icons:** Scope Laviossa/uppercase styling to `.window-title` only; exclude `.header-control` from generic button theme rules; restore Font Awesome rendering on close/menu icons and window icons.

## [0.9.202] - 2026-07-13

### Fixed

- **Foundry v14 init / character sheets:** Register actor/item sheets before status-effect setup; wrap status-effect registration in try/catch so init cannot abort before sheets exist.
- **Foundry v14 status effects:** Upsert record entries in place (never assign `statuses` arrays); retry registration on `ready`.

## [0.9.201] - 2026-07-13

### Fixed

- **Foundry v14 status effects:** Do not assign a `statuses` array on v14 configs — the field is Set-backed and crashes on assignment.
- **Migration settings:** Register all game settings at the start of `init` so cutover flags exist even when later init steps fail.
- **FilePicker:** Removed debug logging that accessed the deprecated global `FilePicker` getter.

## [0.9.200] - 2026-07-13

### Fixed

- **Foundry v14 status effects:** Do not assign an array to `CONFIG.statusEffects` — v14's array-like getter is backwards-compat only; mutate the underlying record in place instead.

## [0.9.199] - 2026-07-13

### Fixed

- **Foundry v14 init:** Register status effects as a keyed record instead of an array so module init no longer crashes with `statusEffects.push is not a function`.
- **Foundry v14 migrations:** Use `foundry.data.operators.ForcedDeletion` for flag/XP field cleanup instead of legacy `-=` syntax.
- **Foundry v14 FilePicker:** Resolve the v14 application FilePicker implementation in artifact builder and character sheet.

## [0.9.198] - 2026-07-13

### Changed

- **Foundry compatibility:** Raised minimum/verified core version to **14** for native ProseMirror text color support.

### Fixed

- **Journal text color:** Use Foundry v14 `_fontColorPrompt` when available; fixed dialog crash from `game.i18n.cancel()` and restored broken `escapeAttr` helper.

## [0.9.197] - 2026-07-13

### Fixed

- **Journal text color:** Color dialog no longer crashes on open — use Foundry v13-compatible cancel label instead of `game.i18n.cancel()`.

## [0.9.196] - 2026-07-13

### Fixed

- **Journal text color:** Resolve the ProseMirror editor from live `.ProseMirror` DOM (dropdown menus render outside `prose-mirror`), probe all marks for color support, and fall back to HTML span insertion when no color mark is available.

## [0.9.195] - 2026-07-13

### Fixed

- **Journal text color:** Use Foundry v13 mark `class` attributes for colors instead of fragile schema extension; improve editor view registration and prevent duplicate unsupported warnings.

## [0.9.194] - 2026-07-13

### Fixed

- **Journal text color:** ProseMirror editor no longer crashes on open — schema extension now preserves Foundry's editor plugins when rebuilding `EditorState`.

## [0.9.193] - 2026-07-13

### Fixed

- **Journal text color:** Foundry v13 lacks a core color mark — the system now extends the ProseMirror schema with a `textStyle` mark on editor creation, and improves color-mark detection and view resolution.

## [0.9.192] - 2026-07-13

### Fixed

- **Journal text color:** Fixed crash on click (`Cannot read properties of null (reading 'view')`) when resolving the ProseMirror editor from the journal toolbar.

## [0.9.191] - 2026-07-13

### Fixed

- **Journal text color:** "Choose Text Color" now opens the color dialog — intercepts dropdown/toolbar clicks directly instead of relying on Foundry's action dispatch (and skips broken native `_fontColorPrompt` stubs).

## [0.9.190] - 2026-07-13

### Fixed

- **Journal text color:** Palette button is now injected into the ProseMirror toolbar DOM (journal editors ignore custom `getProseMirrorMenuItems` buttons). Also adds a palette dropdown as fallback.

## [0.9.189] - 2026-07-13

### Fixed

- **Journal text color:** Palette button now opens the color dialog (removed erroneous mark binding) and sits at the start of the ProseMirror toolbar.
- **Skill roll labels:** Removed confusing `½` suffix from pool buttons (e.g. `4k2` instead of `4k2½`); reduced pools now use `round(attr/2)` instead of floor.

### Changed

- **Skill rolls:** Character sheet skill roll execution reuses shared dice-pool helper (consistent penalties and reduced-pool math).

## [0.9.188] - 2026-07-13

### Fixed

- **Journal / ProseMirror text color:** Text Color now appears under **Format → Inline** in Foundry v13 journal dropdown menus (v0.9.187 only registered a flat toolbar button).

### Added

- **Tests:** Dropdown menu wiring for journal text color (`appendFontColorDropdownEntries`).

## [0.9.187] - 2026-07-13

### Added

- **Journal / ProseMirror text color:** Palette toolbar button and format-menu entry for choosing text color in Foundry v13 editors (journals, sheets, etc.).
- **Tests:** `tests/prosemirror-font-color.test.ts` for color-mark schema detection.

### Fixed

- **Tyhra Calendar:** Missing `dayIndexFromParts` import in journal flag resolution (build fix for latest-journal sync).

## [0.9.186] - 2026-07-13

### Changed

- **Skill roll buttons:** Pool buttons moved before the skill name with compact labels (e.g. `8k2`, `4k2½` for half pool); live updates on pending rank changes preserved.
- **Tyhra Calendar:** Opening now reliably jumps to the latest day journal even when flags omit `calendarId`/`dayIndex` or Foundry timestamps are missing.

### Added

- **Tests:** Expanded calendar latest-journal detection cases (legacy flags, missing timestamps).

## [0.9.185] - 2026-07-13

### Changed

- **Tyhra Calendar:** Opening the calendar now sets the current world date to the most recently created day journal and navigates the view to that month.

### Added

- **Tests:** `tests/tyhra-calendar-latest-journal.test.ts` for latest-journal day lookup.

## [0.9.184] - 2026-07-13

### Added

- **Skill dice pool preview:** Character sheet shows roll dice pool (e.g. `8d8 k2` or `4d8 k2 ½`) directly beside each skill roll button, with full vs half-pool coloring and tooltips (2×MR threshold).
- **Live pool updates:** Pending skill rank changes (+/− before Confirm) update the dice preview immediately when crossing the full-pool threshold.
- **Tests:** `tests/skill-roll-pool-display.test.ts` for half/full pool math and MR floor.

## [0.9.183] - 2026-07-13

### Added

- **Tyhra Calendar:** Full in-system calendar (360-day year, 8 months, Veil Days, seasons) with ApplicationV2 window, journal sidebar button, day journals with stable flags, GM date controls, and `game.masterySystem.calendar` / `game.destroyedFaith.calendar` API.
- **Tests:** `tests/tyhra-calendar.test.ts` (14 cases for date math and year structure).
- **i18n:** Calendar UI strings in English and German (`MASTERY.calendar`).

### Fixed

- **Athletics:** Skill uses Might only (Players Guide).
- **Hand-to-Hand / Defensive Combat:** Primary attributes aligned with skill definitions (Might+Agility / Agility+Vitality).
- **Multi-attribute skill rolls:** Dedicated attribute buttons for skills with multiple primaries (e.g. Hand-to-Hand).

## [0.9.182] - 2026-07-12

### Fixed

- **Incomplete artifact trees:** World seed now detects and repairs trees with fewer than 10 nodes (e.g. Heart of Winter, Heartseeker, Falcon Wide Brim stuck at 1/10). Seed version **41**.
- **Falcon Wide Brim Evade:** Head slot allows `evade` base values; `headArmor` label is **Armor** (+1…+5). `minorFeature` removed from head/feet slot options.
- **Stone Power editor:** Node Editor offers all 7 attributes and full stone-power lists (not limited to Might/Agility per slot).

### Added

- **Artifact Builder:** Incomplete-tree warning + **Repair tree from catalog** button for seeded artifacts.
- **Tests:** Incomplete-tree seed repair, head evade rules, stone-power attribute coverage.

## [0.9.181] - 2026-07-12

### Added

- **General Artifact icons:** Frostbound Returning Axe (`Frostbite.png`), Moonlight Greatsword, Soul Sigil, and Lor Keth's Staff mapped in the icon registry.

### Changed

- **Artifact library seed (v40):** Clearer notifications when new General Artifact trees are created; refresh setting renamed to **Refresh Artifact Library** and documents missing artifacts (Heartseeker, Falcon Wide Brim).

## [0.9.180] - 2026-07-12

### Added

- **Combat Senses runtime:** Registry (Normal Awareness, Darkvision, Life/Mage/Tremor/Sonar/Predator Sense), Sense Slot (`system.combatSenses`), Perception-State auf Actor-Flags.
- **Perception gating:** TN-Berechnung, Targeting-Filter (Melee/Ranged), interaktiver Perception-Check vor Angriffen, Half-Evade vs. unsichtbare Angreifer.
- **Stealth / Invisibility:** Stealth-Roll setzt Hidden + Stealth-Raise-Bonus; Cloak Disruption bei Angriff und Bewegung > 3 m; Round/Turn-Hooks.
- **Character Sheet:** Combat-Senses-Panel (Sense Slot, Darkvision, Granted Senses).
- **Tests:** `tests/combat-senses.test.ts` (15 Tests).

## [0.9.179] - 2026-07-12

### Added

- **Falcon Wide Brim:** General Artifact (Head) — Evade + Predator Sense base values; Falcon Initiative (`wits.initiativeBoost` stone support), Falcon Step (`reaction-reposition`), Falcon Momentum (`reaction-initiative-gain`); custom icon.
- **Reaction: Reposition:** Catalog template for post-trigger legal movement (2 / 4 / 8 m at PL 4 / 10 / 16).

## [0.9.178] - 2026-07-12

### Added

- **Initiative passive:** Catalog template `passive-initiative` (+2…+32 flat Initiative at combat start, before the Initiative Shop); mechanics aggregation and initiative roll integration.
- **Reaction: Initiative Gain:** Catalog template `reaction-initiative-gain` (+2…+32 Initiative after the triggering attack resolves); mid-combat initiative update with turn-order resort for remaining turns.

## [0.9.177] - 2026-07-12

### Added

- **Heart of Winter:** General Artifact (Medium Shield) — Frozen Reserve (`vitality.tempHp`), Glacial Intercept (`reaction-ally-armor`), Frostwave (Melee AoE + Slow); custom icon.
- **Heartseeker:** General Artifact (Heavy Crossbow) — Divided Execution (`active-ranged-weapon-split`), Killing Focus (`agility.crit`), Armorbreaker (`ab-damage-penetration`); Heavy Crossbow weapon profile with stacked Precision; custom icon.
- **General Artifact icons:** Ship `assets/icons/items/general-artifacts/` with Foundry installs.

## [0.9.176] - 2026-07-12

### Added

- **Equipment encumbrance:** Inventory split into three equal 8×9 bands (Normal Load, Encumbered, Heavy Load). Items in Encumbered reduce all roll dice pools by 20%; Heavy Load by 50%. Penalties stack additively with wound penalties and can reduce the pool to zero.

## [0.9.175] - 2026-07-12

### Changed

- **Frostbound Returning Axe:** Level Progression mapped to catalog picks — Stormpower (`might.ignoreArmor` stone support), Frost Throw (Ranged Single + Slow), Rainshield (`reaction-special-increase`); seed version 36.

## [0.9.174] - 2026-07-12

### Fixed

- **Echo artifact icons on install:** Icon migration now resolves `echoArtifactKey` from item flags (not only `system`), so seeded Echo Artifacts upgrade from the chest placeholder to custom PNGs on world load.
- **`game.masterySystem` console API:** Registered on `init` so `refreshEchoArtifacts()` is available as soon as the world loads.
- **Echo Artifacts compendium:** Shipped the compiled `packs/echo-artifacts` LevelDB pack with Foundry installs (was gitignored and missing on Setup download).

## [0.9.173] - 2026-07-12

### Added

- **Echo Artifact catalog mapping:** Oracle Frame, Stonebound Soles, Serpent Scales, and Wyrm Scales (Heavy) now use catalog progression picks instead of authored rows; per-stage template support (`stageTemplateIds`) for mixed pick tracks (e.g. Serpent Evasion + Mobility Buff Extension).
- **Echo artifact icons:** PNG assets for all Echo Artifacts under `assets/icons/items/echo-artifacts/`.
- **Combat Package Wizard — Echo advisor:** Requires Echo selection first; reads Active Buff lines from Echo Artifacts on the character, warns on duplicate defensive Active Buff axes, recommends complementary defenses (Phasing, Damage Reduction), and hides redundant Active Buff options in the picker.
- **Catalog passives:** `extend-buff-mobility`, `extend-buff-armor`, `extend-buff-evade`, and related buff-extension templates for artifact progression.
- **Vitality ARMOR stone power** (`vitality.armor`) for Wyrm Scales (Heavy) stone support.

### Changed

- **Serpent Scales:** Display name and compendium folder; L2 uses `ab-evade` with mobility extension at L5/L8; seed version 35.
- **Wyrm Scales (Heavy):** L2 maps to `ab-armor`; L3 to `vitality.armor` stone support.
- **Dragon Claws:** Lacerate/Push on weapon AoE picks; stone support for Might Melee Damage.
- **Removed Wyrm Scales (Medium)** variant; legacy key aliases to Heavy.

### Fixed

- **Special effects reconciliation** and combat tick/gate edge cases from prior artifact work.

## [0.9.172] - 2026-07-09

### Added

- **Artifact Node Editor — Base Type selector:** A new **Base Type** dropdown at the top of the "Edit Artifact Node" dialog lets the GM build an artifact on a standard rulebook base. Picking a weapon (e.g. Light Crossbow, Greatsword), armor (Light/Medium/Heavy) or shield auto-fills the Slot, Base Profile, damage/armor/shield values, range, innate abilities, specials and the matching Base Value rows from the Players Guide catalog — then everything stays editable, or choose **Custom** to author by hand. The choice is remembered (`baseTypeKey`) and is root-node only, like Slot/Base Profile.

## [0.9.171] - 2026-07-07

### Changed

- **Elorians Echo rename:** The playable Echo formerly listed as Elves is now **Elorians** (`elorians` key). Legacy `elves` actors resolve automatically and are migrated on world load.
- **Elorian Stride artifact:** Replaced the four elemental Elven Stride lineage artifacts with a single **Elorian Stride** feet artifact — Otherworld Reflex, Elorian Cling, Elorian Focus (Crit Stone Support), and True Elorian Stride. Base values now scale Evade (+2…+12) and Movement (+1…+4 m from Level 4). Echo Artifact compendium and seed version bumped.

## [0.9.170] - 2026-07-07

### Fixed

- **Combat Package Wizard — Passive 1 variant step:** Removed sticky positioning from the defense package preview so it scrolls away with the step content instead of covering half the dialog while browsing variants.

## [0.9.169] - 2026-07-07

### Fixed

- **Combat Package Wizard — Passive 2 step:** Second Passive options are filtered by real mechanical category overlap with Passive 1 (including combined passives), not UI subfamily labels. Choosing Armor no longer shows Armor passives or hybrids; choosing Evade hides Evade options but still allows Armor, DR, Phasing, sustain, offense, and other legal categories. Awareness passives are hidden from guided Step 3; the illegal “Reinforce your Main Defense” group is removed. Apply is blocked when Passive 1 and Passive 2 share any category.

## [0.9.168] - 2026-07-07

### Fixed

- **Combat Package Wizard — Passive 1 variant step:** Defense package preview and variant cards no longer break layout (sticky preview stays aligned; mechanic text no longer shows a stray colon mid-button).

## [0.9.167] - 2026-07-07

### Changed

- **Combat Package Wizard — defense flow:** After choosing Main Defense (Armor, Evade, Damage Reduction, or Phasing), a new **Passive 1 Variant** step lets players pick which passive defines their core defense before choosing Passive 2. The wizard preselects the recommended default, shows a sticky defense-package preview, and excludes the chosen Passive 1 from the second-passive list.
- **Passive 2 step:** Clearer copy and grouping so Passive 2 is presented as an additional choice, not a second defense package; Damage Reduction and Phasing are flagged as closed premium subsystems when they appear outside Main Defense.
- **Active Buff choice:** Renamed and expanded — keep the package buff, replace with an offensive buff, or replace with a support/utility buff without changing Passive 1, Passive 2, or Reaction.
- **Review page:** Powers are grouped by Main Defense Package, Second Passive, and Offense, with variant-change and buff-replacement notes when defaults were customized.

## [0.9.166] - 2026-07-07

### Changed

- **Special Effects reconciliation (rulebook):** Renamed `Bleeding → Lacerate`, `Ignite → Ruin`, `Freeze → Slow`, `Poisoned → Blight` across effects, powers, weapons, artifacts, wizard packages, and NPC models. Existing worlds are migrated automatically on load (old status entries, power specials, `vsCondition`/`conditionExpr` gates, weapon/artifact strings).
- **Slow / Mark / Hex / Sundered:** Aligned to the current reference — Slow reduces Speed and only deals end-of-turn damage when the target did not voluntarily move; Mark enforces a minimum die result on the next damage roll; Hex (spells) and Sundered (non-spells) grant the defender +1d8 bonus damage per 2 stacks.

### Added

- **New Special Effects:** `Disoriented` (dice penalty on attacks and sight checks, floored at Mastery Rank), `Disrupt` (reduces on power use), and `Dread` (pre-attack Spirit save). These replace the removed legacy `Blinded`, `Shock`, and `Frightened`.
- **Runtime status engine:** Start-of-turn Tick + decay for diminishing effects (Ruin damage, Blight stress, Regeneration healing), derived-stat maluses (Slow→Speed, Corrode→Armor, Expose→Evade, Soulburn/Weaken→save dice), and movement-based Lacerate/Slow enforcement via token tracking.

## [0.9.165] - 2026-07-07

### Changed

- **Skill checks (rulebook):** Full attribute pool requires skill rating ≥ 2×MR; half pool still allows skill-point spend after the roll.
- **UI — Special Effects:** User-facing “Specials” labels renamed to “Special Effects” across sheets, damage dialog, and item views.

### Added

- **Epic Mastery Roll — dice display:** Rolled dice shown in the overlay (kept dice highlighted, explosions chained); Dice So Nice animation when installed; richer dice summary in chat.

## [0.9.164] - 2026-06-23

### Added

- **Epic Mastery Roll — Echo Cards:** After a successful skill check, matching unused Echo deck cards can be played from the overlay; margin Raises are counted automatically and the card is marked used (with chat flashback).

## [0.9.163] - 2026-06-23

### Changed

- **Epic Mastery Roll — skill dice:** Attribute pick shows roll pool and keep count (e.g. `8d8 keep 4`); skill rolls use attribute pool with highest MR dice kept.

### Fixed

- **Character sheet — Mastery Rank:** MR dropdown stays editable during character creation and can be changed anytime by the GM (owner during creation).

## [0.9.162] - 2026-06-23

### Changed

- **Epic Mastery Roll — skill spend:** On success, no skill spend UI. On failure, spend via up to four MR-sized packets (skill sheet style); live preview turns the result green when TN is met; **Add Skill Points** applies the selection. Skip button removed.

## [0.9.161] - 2026-06-23

### Changed

- **Epic Mastery Roll — dismiss:** Cinematic overlay stays open after all rolls and player actions (Roll, Keep Roll, skill spend). Only the GM closes it with **X**; chat summary still posts when everyone is done.

## [0.9.160] - 2026-06-23

### Changed

- **Epic Mastery Roll — result display:** Roll total replaces the **Roll** button in place (green on success, red on failure).

### Fixed

- **Epic Mastery Roll — auto-close:** Overlay closes for all clients when the last participant finishes; late socket state updates no longer reopen the cinematic after completion.

## [0.9.159] - 2026-06-23

### Fixed

- **Epic Mastery Roll — attribute pick:** Inline attribute buttons now pass the correct actor id in nested Handlebars loops, so selection persists (visible border) and **Roll** enables after choosing an attribute.

## [0.9.158] - 2026-06-23

### Changed

- **Epic Mastery Roll — config:** Challenge MR is a dropdown (MR 2–8, default MR 2). Participants start unselected; only manually added actors join the roll.

### Fixed

- **Epic Mastery Roll — portraits:** Actor portraits resolve correctly in config and overlay (dark frame background, mystery-man fallback on error).
- **Epic Mastery Roll — roll UI:** D8 button replaced with **Roll**. Multi-attribute skills show inline attribute buttons above Roll; Roll stays disabled until an attribute is chosen.

## [0.9.157] - 2026-06-23

### Changed

- **Epic Mastery Roll — cinematic overlay:** Full-screen tinted band with character portraits, d8 roll buttons, red result frames, and in-overlay skill point spending (MR steps / all-in / keep roll) before results lock in.

## [0.9.156] - 2026-06-23

### Fixed

- **Epic Mastery Roll — chat button (Foundry v13):** The **Epic Roll** GM button now injects via `renderChatInput` and sidebar hooks. In v13, `renderChatLog` no longer includes `#chat-controls`, so the button was missing from the chat sidebar.

## [0.9.155] - 2026-06-23

### Added

- **Epic Mastery Roll:** GM chat button (**Epic Roll**) for group skill / attribute / save checks with configurable TN. Players roll from a live overlay; only a summary card is posted to chat (no individual roll spam). Supports recent presets (right-click), participant skip/cancel, and module API `requestEpicMasteryRoll()` / `getActiveEpicMasteryRollSession()`.

## [0.9.154] - 2026-06-23

### Added

- **Homepage character import:** GM can import JSON from the Actors directory (**Import Character**). Supports `mastery-character-import` (compact build + power template expansion) and `mastery-foundry-actor` (full actor dump). Schema: `docs/character-import-schema.md`, example: `docs/examples/alaris-import.example.json`. Module API: `game.modules.get('mastery-system').api.importCharacterFromJson(text)`.

## [0.9.153] - 2026-06-23

### Fixed

- **Printable battle sheet — weapon damage:** Bound artifact weapons (e.g. Moonlight Greatsword) now contribute `WD` on melee cheat lines even when the item lacks a baked `artifactWeapon` blob — damage is derived from `baseProfile` + level. Legacy equipped Unarmed no longer blocks bound artifact weapons. Weapon-attack templates always stack weapon damage even if mis-flagged as Spell.

## [0.9.152] - 2026-06-23

### Added

- **Smite Attack templates:** Melee Smite, Ranged Smite, and Ranged AoE Smite Actives in the catalog (Smite baked in, no Special picker). Moonlight Judgment uses Ranged AoE Smite.
- **Artifact Node Editor — Cast as Spell:** Checkbox on ranged Active progression picks (Intellect/Resolve, Spell Attack vs Save Spell); flags flow into level progression and combat.
- **Printable sheet — Spell visibility:** Blue **Spell** badge on page 2 power tiles and the Battle Sheet; artifact spell rows get attack/damage cheat lines.

## [0.9.151] - 2026-06-23

### Changed

- **Artifact Node Editor:** Martial Special Damage delivery forms (Melee/Ranged Single/AoE) are now entries in the **Active** Power dropdown; choosing one shows the Special picker. The separate “Martial Special Damage” mode is removed.

## [0.9.150] - 2026-06-23

### Fixed

- **Artifact Node Editor — Base Values unlock levels:** Auto-calculated values only appear once the artifact has reached that slot's unlock level (A = L1, B = L4, C = L7). Locked slots show `— (unlocks L4)` instead of a misleading auto value.
- **Artifact Node Editor — catalog Special picker:** Templates that need a chosen Special (Ranged Persistent Zone, Special Auras, etc.) now show a Special dropdown after you pick the template. The progression preview binds the chosen Special into the table.

## [0.9.149] - 2026-06-23

### Changed

- **Printable character sheet — battle cheat & readability:** Attribute rows now label wound-track dice pools (`0%`, `10%`, `20%`, `40%`, `50%`). Page 2 skills and Stone Power list fonts slightly larger. Battle sheet uses compact cheat lines (Melee/Ranged/AoE Attack, Attack attribute, Damage with `WD` weapon prefix, Heal + Safe Haven footnote) instead of long effect fluff; reactions include weapon damage; flow arrows are bidirectional (`↔`).

## [0.9.137] - 2026-06-19

### Fixed

- **Power resync now reliably reaches stale powers:** The one-shot resync that updates baked power tables to the audited templates is now re-runnable (new world flag, so it runs once more for every world) and matches templates by `templateId` with a stable `templateName` fallback — so legacy powers without a stored template id (and any power that was missed the first time) are caught. This corrects characters whose power tables still show pre-audit values such as **Active Buff: Damage** printing +1d8/+2d8/+3d8 per level instead of +3d8/+5d8/…/+33d8. Runs on the next full world reload.

## [0.9.136] - 2026-06-19

### Fixed

- **Power effect text printed literal `**` asterisks:** Power effect text is authored with Markdown emphasis (e.g. `**+9d8**`), but the character sheet rendered it raw, so cards/tables showed the literal asterisks. Added an `mdInline` Handlebars helper that renders `**bold**` / `*italic*` as HTML on the character sheet, and the printable sheet now strips the emphasis markers (plain-text layout).

### Note

- Existing Active / Active-Buff power items created before the templates audit still carry stale baked values (e.g. **Active Buff: Damage** showing `+3d8` at Level 4 instead of `+9d8`). A full world reload runs the one-shot power resync migration (added in 0.9.132) that updates them to the current values.

## [0.9.135] - 2026-06-19

### Changed

- **Release consolidation:** Rolls up the session's fixes — printable-sheet Minor Expression use boxes (MR × 2), the Actives.md / Active Buffs.md template audit and one-shot power resync, printable-sheet power effects reading the current rank, and live artifact weapon base-damage derivation (2d8/4d8 + 1d8/level). Verified clean rebuild with `dist` in sync.

## [0.9.134] - 2026-06-19

### Fixed

- **Artifact weapon base damage now reflects the profile + level rule everywhere:** Every weapon deals its Base Profile dice (one-handed **2d8** / two-handed **4d8**) plus **+1d8 per Artifact level** — so a Level 2 two-handed weapon is **6d8**. This value is now derived live from the base profile and current level in the printable sheet, the in-game damage roll, and the item info dialog, so existing artifacts always show the correct dice even when their baked damage string predates the base-profile scaling fix. Spell Focus / custom / natural profiles keep their stored value.

## [0.9.133] - 2026-06-19

### Fixed

- **Printable character sheet — power effects showed the wrong rank:** Power items only refresh `level`/`rank` on level-up; the flat `effect` string stayed frozen at the rank the power was created with. The printable sheet read that stale string, so e.g. **Ranged Split Attack** at Stufe 4 printed `+1d8` instead of `+5d8`. The sheet now reads each power's effect from its per-level table at the current rank, so the printed damage/effect always matches the power's actual Stufe.

## [0.9.132] - 2026-06-19

### Fixed

- **Active / Active-Buff powers on existing characters:** Power items bake their level table at creation time, so characters who owned Actives/Active-Buffs before the Actives.md / Active Buffs.md audit shipped still showed the old solver-derived values (e.g. Damage Single showing the wrong damage dice — 1d8 instead of 2d8 at higher ranks). A one-shot GM migration now resyncs these power items to the audited templates (damage anchors, special curves, healing, ranges, radii) while preserving each item's rank, chosen Special and Spell settings.

## [0.9.131] - 2026-06-19

### Added

- **Printable character sheet — Minor Expressions:** Added strike-off use boxes (Mastery Rank × 2) next to the **Minor Expressions** heading so uses per rest can be ticked off.

## [0.9.45] - 2026-06-12

### Fixed

- **Echo artifact duplicates:** Dragonborn Echo gear (Dragon Claws, Wyrm/Serpent Scales, Dragon Head, etc.) no longer appears twice — once equipped and again in the inventory grid. A one-shot GM migration dedupes existing actors; grant/fallback paths no longer create orphan copies; Echo-bound items are hidden from the carry inventory.

## [0.9.44] - 2026-06-12

### Changed

- **Character sheet — Reroll Points:** Header and related labels use **Reroll Points** instead of **FF** / Faith Fractures for the disadvantage-derived reroll pool.

### Fixed

- **Minor Expressions:** Picking or changing Minor Expressions no longer spends or refunds Reroll Points — only the Mastery Rank cap and attribute ≥ 8 rules apply.

## [0.9.43] - 2026-06-12

### Fixed

- **Languages during character creation:** The Languages picker button stays enabled while creation is incomplete, so players can pick their required additional language before finalizing.

## [0.9.42] - 2026-06-12

### Fixed

- **Echo grant permission:** Players no longer need GM permission to update world Items when granting or wiring Echo artifact trees. World-root `actorLevels` sync goes through a GM socket when the client cannot write the world Item directly; embedded item flags remain the source of truth if sync fails.

## [0.9.41] - 2026-06-12

### Added

- **Lor-Keth's Staff:** Eighth General Artifact — two-handed bound stone staff (Staff Damage 1d8–10d8, Storm Rune, Giant Weight) with Giant Shock Strike, Ancestor Guard, and Might Ignore Armor Support progression.

### Fixed

- **Skill cap:** Skills are capped at **Mastery Rank × 4** again (MR 2 → 8, MR 3 → 12, …), including Free XP spending. Character sheet, Progression Hub, and apply paths enforce the limit with clear warnings.

## [0.9.40] - 2026-06-12

### Fixed

- **Mark tier:** Removed `mark` from Tier 3 Special eligibility (Start PP 4 only); Tier 3 is now the Poison Group (`poisoned` only). Character Creation no longer lists duplicate Tier 3 / Tier 4 Mark entries.

### Added

- **Artifact Node Editor — Special-first power picks:** Progression picks use Delivery + Special dropdowns instead of opaque tier templates. Tier is derived from the chosen Special; preview names show e.g. “Melee AoE Special Damage (Mark) I” with bound Special ranks.

### Changed

- **`ArtifactProgressionPick`:** Stores `delivery` and `chosenSpecial` alongside `powerTemplateId`. Legacy martial picks without a Special prompt re-selection; non-martial legacy template ids are preserved with a warning.

## [0.9.39] - 2026-06-12

### Added

- **Reset Character — General artifacts:** General/bound artifacts are kept on the actor and reset to Level 1 / inactive instead of being deleted. Echo artifacts are still removed with the rest of the Echo wipe.

### Changed

- **Reset Character — equip prompt:** When equipped general artifacts exist, the GM is asked whether they should stay on the paperdoll after reset or move to inventory. Echo artifacts are excluded from this choice.

## [0.9.38] - 2026-06-12

### Added

- **Unified Progression Hub:** New dialog bundles Attributes, Skills, Powers, and Artifacts in collapsible sections — primary entry for post-creation XP and artifact progression.
- **Artifact tree wiring:** `artifact-tree-grant.ts` wires embedded artifacts to world evolution trees on drag-and-drop; `grantArtifactTreeToActor` works for Echo and General artifacts.
- **Shared progression logic:** `progression-hub-actions.ts` centralizes XP cost calculation and confirm apply for attributes, skills, and powers (character sheet and hub share the same code).

### Fixed

- **General artifact upgrades:** Dragged General Artifacts now receive `evolutionRootItemId` / `evolutionNodeId` automatically; repair generalized beyond Echo-only paths.
- **Artifact discovery:** Progression and Artifacts buttons appear when any embedded artifact exists; unwired items show a “Mit World-Tree verbinden” repair action; equipment badge opens the hub on the Artifacts section.

## [0.9.37] - 2026-06-12

### Fixed

- **Reset Character:** Skills and session skill spend (`skillsSpent`) now reset to 0. The reset batch uses `diff: false`, which does not apply Foundry `-=` deletions on nested fields — catalog skills are zeroed explicitly instead.

## [0.9.36] - 2026-06-12

### Added

- **General Artifacts:** Seven bound (non-Echo) artifact examples (Moonlight Greatsword, Soul Sigil, Frostbound Returning Axe, Shadowgrave Armor, Staff of the Dark, Starfallen Forceshield, Lantern of the Hollow Star) as full 10-node Artifact Builder trees, seeded into a new world folder **General Artifacts**.
- **Artifact pipeline:** Tree builder generalized for `binding: 'bound'` artifacts (no `echoBound` flag); per-artifact base-value tables (damage, evade, armor, shield, thrown range, Smite/Expose/Hex); shield profile with skill penalty for Starfallen Forceshield.
- **Tests:** `tests/general-artifacts.test.ts` covers all seven trees, scaling tables, stone functions, and binding rules.

### Changed

- **Shield base values:** `shieldValue` on equipped artifacts now contributes to armor total (Starfallen Forceshield stacks with body armor as intended).

## [0.9.35] - 2026-06-06

### Fixed

- **Equipment inventory drag-and-drop:** Disabled Foundry’s duplicate `.df-dropzone` handler that broke grid placement and caused `undefined id` create errors.
- **Inventory placement:** Resolve drop cell from event path; auto-find first free slot when no cell is hit.
- **Legacy Unarmed item:** Auto-remove embedded “Unarmed” weapons on sheet open; hide from equipment UI; trash drop deletes them (virtual unarmed is used instead).

## [0.9.34] - 2026-06-06

### Changed

- **Equipment paperdoll:** Body slot spans amulet/ring row through hands for a taller center column.
- **Equipment UX:** Removed tiny edit/delete overlays on inventory and equipped tiles; drag-and-click info unchanged.
- **Equipment trash zone:** Drop items on the bin right of the paperdoll to delete (with confirm); Echo-bound items blocked.
- **Echo Deck:** Racial core traits removed from data and sheet UI (mechanics via Echo artifacts); race name and cards get more space; tagline/meta collapsed under “Race details”.
- **Echo dialog:** Creation preview shows meta, sub-choice, and summary only (no core trait list).

## [0.9.33] - 2026-06-06

### Added

- **Summons tab overhaul:** Full familiar binding flow in Stone Powers — wizard (basics → base stone → upgrades → shared senses), per-slot attribute stone assignment, live stat preview, and `system.familiars[]` persistence with sustained pool accounting.
- **Summon actors:** `familiar-actor-factory` creates `summon`-type world actors in a Familiars folder; **Place Token** on scene; new **Summon Sheet** (read-only statblock).
- **Playwright E2E:** Optional Forge/local smoke tests (`npm run test:e2e`) with `e2e/.env` (gitignored credentials).

### Fixed

- **Familiar name input:** No longer types backwards (removed full re-render on every keystroke).
- **Stone pools** visible on Summons tab; reference table highlights current upgrade tiers.

## [0.9.32] - 2026-06-06

### Removed

- **Equipment Stash panel** on the character sheet (10×6 grid). Items with legacy stash flags still appear in the carry inventory grid.

## [0.9.31] - 2026-06-06

### Changed

- **Typography:** Überschriften nutzen **Laviossa** (Regelwerk-Font von Forge) statt Cinzel Decorative; Fließtext bleibt Cormorant Garamond.
- **Item sheets:** Artefakte nutzen nur noch **Artifact Sheet** (ehem. V2). Der alte **Mastery Item Sheet**-Pfad mit `artifact-sheet.hbs` ist entfernt; Registrierung wird beim Start neu gesetzt.
- **Equipment:** Toten Stash-Toggle-Button entfernt; Stash-Panel bleibt dauerhaft sichtbar.

### Fixed

- **Artifact sheet picker:** Artefakte, die noch am Legacy-Item-Sheet hingen, werden auf den Artifact Sheet zurückgesetzt (GM, Welt-Laden).

## [0.9.30] - 2026-06-06

### Changed

- **Character sheet:** Foundry’s generic core `ActorSheet` is unregistered — only the Mastery **Character Sheet** remains (no duplicate “default vs advanced” picker). Label shortened from “Mastery Character Sheet”.

### Fixed

- **Sheet picker:** Characters still bound to the legacy core sheet are reset to the default Mastery sheet on world load (GM).

## [0.9.29] - 2026-06-06

### Changed

- **Mastery Rank:** No automatic rank-up from Total Stones. MR is GM-controlled via dropdown on the character sheet; world **Default Mastery Rank** applies to new characters. Stone-based value remains as optional hint (↗N).

### Fixed

- **Character sheet MR:** GM dropdown is injected on render when the installed template is still the read-only span (Forge worlds on 0.9.28).

## [0.9.28] - 2026-06-06

### Added

- **GM artifact reset:** In the Artifacts dialog, GMs can reset activation — refunds the spent Stone to its pool so the player can choose again (evolution level unchanged). Activation pool is stored on the item.

## [0.9.27] - 2026-06-06

### Changed

- **Artifact dialog UX:** Scrollable body, compact dropdowns for stone pool and evolution path, collapsible rules/abilities sections.

## [0.9.26] - 2026-06-06

### Added

- **Artifact activation:** Player chooses which attribute Stone pool to spend when activating an echo/artifact item.

## [0.9.25] - 2026-06-06

### Fixed

- **Artifact activation stones:** Reads spendable stones from `stonePools` (not legacy `stones.current`); XP display/spend includes `points.xpFree`.

## [0.9.24] - 2026-06-06

### Fixed

- **ArtifactEvolutionDialog:** Migrated to Foundry v13 `ApplicationV2` + `HandlebarsApplicationMixin` (fixes render crash).

### Changed

- **Equipment tab:** Artifacts button restored to the top control row beside General Items / Store.

## [0.9.23] - 2026-06-06

### Changed

- **Equipment tab:** Removed inline artifact progression strip; **Artifacts** button moved to the Equipped panel and opens the **Echo & Artifact Progression** modal.
- **Activation source of truth:** Echo artifacts use `artifactActivated` on the embedded item; legacy world `linked` alone no longer shows them as active.

### Fixed

- **L1 inactive:** All echo artifacts default to **L1 · inaktiv** until the player spends 1 Stone in the Artifacts dialog.
- **Abilities gating:** Base values and abilities appear in the modal and artifact sheet only when activated.
- **Dragon Head / stale embeds:** Repair syncs missing `baseValues` / `levelProgression` from the world Builder-Tree; migration normalizes flags on existing worlds.
- **Misleading “No upgrade path”:** Upgrade paths are hidden until the artifact is activated.

## [0.9.22] - 2026-06-06

### Added

- **Artifact activation:** Linking an artifact now costs **1 Stone** once (MR 2+). Echo artifacts start **inactive** on grant and must be activated like any other tree-linked artifact.
- **Equipment tab UI:** Artifact strip and paperdoll badges with **Activate (1 Stone)** / **+1 (8 XP)** controls; **Artifacts** button opens the evolution dialog.

### Changed

- **Mechanical gating:** Stone Functions and artifact mechanical benefits require the artifact to be **activated** (`linked`), not merely equipped.
- **Echo grant:** `grantEchoArtifactTreeToActor` writes `linked: false` on the world root progress flag.

### Fixed

- **Migration:** MR1 characters with legacy auto-linked Echo artifacts are reset to inactive (one-shot world migration).

## [0.7.0] - 2026-05-25

Mastery System refactor release — neues XP-Spec, tier-basierte Stone Powers,
vollstaendiges Artefakt-System nach Artefacts.md, kanonisches 7-Slot-Equipment.

### Added

- **Stone Powers neu:** 32 Powers / 4 Tiers, exponentielle Kostenkette
  (1/2/4/8), RoundState-Integration, umfassende Tests mit gemockten
  Foundry-Globals.
- **Artefakt-Datenmodell:** `slot`, `baseProfile`, `baseValues`,
  `stoneFunction`, `binding` (`unbound` / `bound` / `echo`), `echoKey`,
  `currentLevel`, `levelProgression`.
- **`src/utils/artifact-rules.ts`** mit Baseline-Tabellen
  (Damage/Armor/Evade/Movement/Thrown/Weapon-Specials), Slot-Power-Access,
  Attribute-Access pro Slot, Stage-Progression.
- **Echo-Artefakt-Katalog** (Stonebound Soles, Elven Stride, Titan Scars,
  Wyrm Scales, Serpent Scales, Dragon Claws, Sentinel/Judicator/Oracle
  Frame), integriert in den Character-Creation-Dialog.
- **Combat-Integration:** Aggregation von Artefakt-Base-Values in
  Armor / Evade / Movement / Head-Armor / Minor-Armor; Artefakt-Actives
  im Radial-Menue; Reactions im Defender-Reactions-Pipeline; Stone
  Functions (Support prefill, Pool-Bonus, Refresh, Battery).
- **Migrationen:** `artifact-spec-backfill` (Artefakt-Felder nachfuellen),
  `paperdoll-slot-canonical` (Equipment-Slot-Keys auf 7-Slot-Vokabular
  normalisieren), `xp-currentstep-cutover`.
- **Tests:** `artifact-rules`, `echo-artifacts`, `artifact-capacity`,
  `stone-powers`, `xp-step-rule` (40+ neue Tests).

### Changed

- **XP-Spec:** Neue Kostenkette fuer Attribute/Skills/Powers; Mastery Rank
  cappt Power-Level + Skill-Rank; Artefakte kosten flat 8 XP pro +1
  (gecappt bei `(MR-1)*2`, max 16); Once-per-Step-Regel fuer alle
  Spend-Kategorien.
- **Equipment-Slots auf kanonische 7 reduziert:** `mainhand`, `offhand`,
  `body`, `head`, `feet`, `amulet`, `ring`. Umbenannt:
  `helmet` -> `head`, `chest` -> `body`, `boot` -> `feet`,
  `necklace` -> `amulet`, `ring1` -> `ring`.
- **Paperdoll-CSS-Grid** komplett neu fuer das 7-Slot-Layout.
- **Artifact Capacity flach 4** pro Charakter (statt MR x 2);
  Echo-Bound-Artefakte koennen nicht entbunden werden.
- **GM-XP-UI:** "Attr cap" -> "Step bumps" Summary.
- **Stone Power Support** prefillt Aktivierungs-Tiers (`usesBefore`-
  Anpassung in `stone-activation.ts`); **Stone Pool**-Bonus erhoeht
  `system.stones.maximum`; Refresh/Battery unter
  `system.stones.fromArtifacts` exponiert.

### Removed

- **Mastery Trees** komplett entfernt (`src/utils/mastery-trees.ts`).
- **Item-Type `masteryNode`** aus `system.json` entfernt.
- **Legacy XP-Ultimate-Kosten** + Artefakt-Stone-Kosten entfernt.
- **Equipment-Slots** `cloak`, `glove`, `belt`, `leggings`, `ring2`
  entfernt; bestehende Items in entfernten Slots werden durch die
  `paperdoll-slot-canonical`-Migration zurueck ins Inventar gelegt.

## [0.6.0] - 2026-05-01

Doc-Code Gap Audit release — 7 waves of changes that align the runtime
with **Players Guide v0.8.0** and **Actives.md**.

### Added

- **Power Engine:** `src/utils/powers/pp-budget.ts` — central 30 PP/level
  budget engine (Damage Anchor, diminishing `T(X)`, AoE `T(X+1)+halve`,
  range `+5 PP / +4 m`).
- **Range Bands:** `src/utils/range-bands.ts` — Short/Medium/Long bands
  (100/75/50% pool, +1m/+2m/+4m per 8 Agility); wired into the attack
  roll handler with out-of-range refunds.
- **Encumbrance:** `src/utils/encumbrance.ts` — single-grid (24×9) load
  zones (Normal / Encumbered / Overloaded) and movement penalties
  (-4 m / -6 m); rendered on the character sheet.
- **Save Ends:** `src/combat/save-ends.ts` — End-of-turn Save Ends prompt
  with per-round caps and `−4` reduction on success.
- **Mastery Rank Sync:** `src/utils/mastery-rank-sync.ts` — derive MR
  from total Stones, Rank-Up bundle (+1 Mastery Charge, +1 Schtick row).
- **XP Step Rule:** `src/utils/xp-step-rule.ts` — per-step 50% Attribute
  Rule with ±1 XP tolerance; replaces the lifetime cap. End-XP-Step
  button + bucket display in XP management.
- **Languages:** `src/utils/languages.ts` + picker dialog; canon list
  from Players Guide 3100–3127, picker enforces ≥1 extra at creation.
- **Social Combat:** `src/system/social-combat.ts` — Phased Challenge
  subsystem (Setup Pool, Lead/Support, 4d8 Stress on failed phases,
  outcome thresholds 4/8).
- **Divine Clash math:** `src/divine-clash/divine-clash-math.ts` —
  Vitality / Overhang / Group Strike / Shared Defense / Overdrive +
  regen-after-Overdrive helpers.
- **Wits Stones, Generic Exchange Passive, Vitality Remove-Scar,
  Agility Evasive Step, Influence Extra-Passive** stone powers.
- **`Root(X)`** Special; canonical `disarm` Special definition.

### Changed

- **Dice mechanics:** Exploding dice now trigger on a rolled face of 8
  (not running-total %8); damage dice no longer explode by default;
  Disadvantage permits only one exploding die; Advantage rerolls 1s in
  the initial pool; Min-Pool Rule = `max(attribute, MR)`.
- **Skill rolls:** Full-Pool Requirement (Skill ≥ MR), per-step Skill
  spend (no All-In below MR), Standard TN derived from a user-selectable
  Challenge MR.
- **Attribute scaling applied:** Might melee damage `+(2 × Might/8)`,
  Resolve Stress Armor `floor(Resolve/8)`, Wits Initiative `+Wits/8`,
  Intellect Save TN `+Intellect/8`.
- **Health:** 5 health bars (Healthy → Bruised → Injured → Wounded →
  Incapacitated); percentage-based dice penalties (`-10 / -20 / -30 /
  -40%`) instead of flat `-1 / -2 / -4`.
- **Safe Haven Rest:** Restores HP/Stress/Scar bars, releases
  Sealed/Lost/Bound stones, clears Stone-Bound forms, refills Mastery
  Charges and Faith Fractures.
- **Power-Engine refactor:** Damage / AoE / Persistent-Zone / Control /
  Buff templates use `pp-budget.ts`. Persistent zones: no attack roll,
  4-round duration, radius table, once-per-round-per-creature.
  Push/Pull priced per meter; Prone/Disarm via diminishing T3.
- **Power validation** loops 1..16 (was 1..4); `(Spell)` / `(Charged)`
  tags propagated.
- **Combat Maneuvers:** Replaced with the canonical Players Guide list
  (Dash/Disengage/Flee/Dodge/Block/Parry/Aid/Interpose/Grapple/Guard/
  Oversight/Delay/…).
- **Rituals:** Refactored to flexible Skill-Picker model (Players Guide
  8961–9171); TN = `8 × Ritual MR ± 4 GM modifiers`; canonical 11
  rituals in `src/utils/rituals.ts`. Stone-powers ritual catalog
  documented as expansion content.
- **Familiars:** Movement upgrades `+4m ground / +2m flying`; HP cap
  capped at 5 picks; `MR × 4` total familiars and stones-per-familiar.
- **Artifacts:** Capacity = `MR × 2` artifacts; Bind Stones at L1/L4/L8;
  5-stage Taint model.
- **Spells:** Tier table 8/16/24/…/64 (`spellTierForPowerLevel`); Save
  DC includes `+ floor(Intellect/8)`; Resolve Stress Armor applied to
  involuntary stress.
- **Character Creation:** Validates **4 starting Powers with 2 at Rank 2**
  (Players Guide 2988–3008) instead of the old 7-by-category split.
- **Schticks** reduced to purely cosmetic flavour (no `+1k0`, `+1
  Vitality` riders).
- **Faith Fractures default max** lowered to 8; Force-GM-Reroll exposed
  via the chat button when the rolling actor isn't owned by the user;
  `minDisadvantagePoints` lowered to 0.

### Fixed

- **Whip** special cleared (no `Grappled(1)`).
- **Skill primaries:** Athletics (`might + agility`), Hand-to-Hand
  (`might`), Defensive Combat (`vitality`).
- **Special Effects reference:** `mark` / `soulburn` / `weaken` /
  `frightened` removal skills, `cleanse` semantics (single −4),
  `brace` re-categorised as Timed; `poisoned` description aligned.
- **Tier eligibility (`_specials.ts`):** T4/T5/T6 Specials and Root added.
- **Weapon dialog ranged detection** now matches `Ranged (8/16/32m)`
  tokens; range stored as the band string.

### Documentation

- **Players Guide v0.8.0** Char-Creation Step 8 stress source corrected
  to *"Health from Vitality, Stress from Resolve and Intellect"*.
- **Save DC** chapter now documents `8 × MR + ⌊Intellect/8⌋`.
- **Stash 10×6** documented as a Foundry-side homebrew convenience that
  does **not** affect Encumbrance.
- **Minor Expressions UI** uses the canon "Reroll Points" terminology;
  the underlying `system.faithFractures` field is preserved as a
  synonym for backward compatibility.

## [0.5.16] - 2026-04-26

### Fixed

- **Melee AoE secondaries:** Splash resolution reads AoE token ids / dice from **roll-button data attributes** (flags fallback); resolves defenders via **scene + placeables**; reaction spend uses **`getActionEconomyActor`**; **`Dialog.confirm`** fallback to **`window.confirm`** when needed.
- **Active Buff: Damage Reduction:** Template always snapshots **`damageReductionPct: 10`** (low ranks no longer omitted); buff DR **whitelist** accepts names containing “damage reduction”.
- **Character sheet combat strip:** Removed the extra **grey breakdown list** and footer hint; tooltips on Armor / Evade / DR chips remain.
- **Health bar damage:** **`applyDamage`** coerces bar `current` / `max` and incoming damage to safe finite integers (very large or string values).

## [0.5.15] - 2026-04-26

### Added

- **Melee weapon AoE (burst) v2:** One attack roll vs a chosen **primary**; chat card carries secondary token IDs and power splash dice. After primary damage resolves, **secondaries** may spend a **Reaction** for a **Body** save vs TN **Mastery Rank × 8** (clamped M1–M6); failure applies **power-only** `Nd8x` splash through the normal mitigation pipeline. **No primary** path spends the action and resolves splash-only for everyone in the burst (requires `+Nd8` on `damageRider.flat`).
- **`extractMeleeAoePowerBonusD8`** for unconditional splash dice from power mechanics.

### Changed

- **Combat carousel:** Refreshes on ActiveEffect create/update/delete when mastery buff flags change; combat strip **tooltip** from armor/evade/DR breakdown rows.
- **Character sheet:** Combat stats chips show structured breakdown tooltips/lines where available.
- **Stone powers dialog:** Primary close action labeled for settlement clarity; round plan save available beyond round one when not locked; locked-banner hint.
- **End turn UI:** Labels/tooltips describe **next combatant** (`nextTurn`) semantics.
- **Stone turn bonuses:** Turn-scoped evade (and similar) stone bonuses clear when the combat tracker advances away from that combatant’s turn.
- **Active buff effect:** Neutral book icon; snapshot **`applyWhen: activeBuff-active`** on stored mechanics; DR breakdown rows aligned with aggregation.

### Fixed

- **TypeScript / Foundry typings:** Carousel strip type, AoE dialog HTML escape, reaction spend uses **`spendReactionAction`** + **`getRoundState`**.

## [0.5.14] - 2026-04-26

### Added

- **Melee weapon AoE (burst):** Selecting a melee AoE active no longer asks for a single target. All **hostile** tokens within **min(melee reach, template burst radius)** get an attack chat card (`Target i of n`). Only the **first** card spends the attack action on roll (same pattern as split attacks).

### Changed

- **Radial options:** Melee actives with a radius AoE in the power definition set `burstMeleeAoE` / `burstMeleeRadiusMeters` for the above flow.

## [0.5.13] - 2026-04-26

### Fixed

- **Conditional passives in combat totals:** `conditionExpr` such as `self.adjacentEnemies >= 2` / `self.adjacentAllies` no longer only appear in breakdown text; when the gate is satisfied they fold into `aggregateMechanics` → `armorTotal` / `evadeTotal` / etc. Uses scene tokens and grid distance (`mechanics-adjacency.ts`); `evaluateMechanicsConditionExpr` extends roll/damage gates consistently.
- **Slotted passives ignored when `active` was false:** New slots set `active: true`; collection no longer requires `slot.active === true`, so legacy “slotted but inactive” rows still grant mechanics.
- **Carousel combat strip vs. buff icon:** `A` / `E` / **`DR n%`** always shown on one line; active buffs that contribute **only** DR no longer add a duplicate status icon. Portrait strip recomputes via `prepareDerivedData()` and refreshes on **any** token position change during combat so adjacency-based bonuses stay current.

### Changed

- **Passive UI:** Removed Activate/Deactivate from the combat-start passive dialog and from the character sheet passive manager; **slotted = active** (X / clear to remove remains).

## [0.5.12] - 2026-04-26

### Fixed

- **Slotted passive armor/evade never applied:** `actor.items` is a Foundry `Collection`, not an array, so `items.get(id)` alone often failed and `Array.isArray` fallback never ran. Added `findPowerItemOnActor()` (iterate + `contents` fallback + name match) and wired it into passive + active-buff effect resolution.
- **Active buff activation:** `isActiveBuff` / `isTrueActiveBuff` still required `cost.action === true`, so catalog powers with `cost.action: 'attack'` failed `activateActiveBuff` (chat log: *non-buff power*). Now uses `powerCostPaysAction`, `activeBuff` camelCase, and `resolvePowerMechanics` `activeBuff-active` detection — Damage Reduction creates the effect, spends/refunds correctly, and shows DR in aggregation when rules allow.
- **Radial refresh error:** `refreshRadialMenuActionLabelsIfOpenForActor` called `msRadialGetCurrentSegmentId()` when the slot was truthy but not a function; guard with `typeof === 'function'`.
- **Agility Crit stone:** `critRaises` in round state was never applied to dice. Attack rolls now use **7–8 exploding** pool dice when the bank is greater than 0, then decrement the bank by 1. Faith Fracture reroll preserves the recipe flag when present.
- **Agility +8 Evade stone:** Restored **`+= 8`** stacking per spend (as in your table test); breakdown text updated.

### Added

- **Chat line on active buff activation** summarizing duration and key mechanics (DR / Armor / Evade).

## [0.5.11] - 2026-04-26

### Fixed

- **Active buffs with `cost.action: 'attack'` (string) now route to the Buff radial segment.** `getSegmentIdForOption` and active-buff Self-range detection only treated `cost.action === true`, so catalog powers (e.g. Damage Reduction) stayed under Attack and triggered the wrong pipeline. Added `powerCostPaysAction()` so string action costs match boolean costs.
- **Agility stone “+8 Evade” no longer stacks to +40+ on repeated apply.** Round bonus is a flat **+8** (`evadeBonus = 8`), not `+= 8` per trigger.
- **Slotted passives with wrong `applyWhen` (e.g. legacy `attack-rider`) but category `passive` and real armor/evade/DR/regen/initiative/phasing stats** are counted again in `collectMechanicsContributions`.

### Changed

- **Combat carousel strip:** removed Initiative chip; **DR** only shows when damage reduction percent is **> 0**.

## [0.5.10] - 2026-04-26

### Fixed

- **Slotted passives without `applyWhen` no longer vanish from the aggregator.** `collectMechanicsContributions` used to require `mechanics.applyWhen === 'passive-slotted-active'` exactly; older items that carried `armor` / `evade` / … but omitted `applyWhen` were skipped entirely (Fortified Frame appeared slotted but +Armor never hit `armorTotal`). Unknown / empty `applyWhen` on a slotted passive is now treated like the canonical passive template.
- **Catalog mechanics lookup tolerates display prefixes on item names.** `resolveMechanicsFromCatalog` now strips leading `Passive:`, `Active:`, and `Active Buff:` (case-insensitive) and matches against `templateName` / `name`, so legacy renames still resolve to the live template mechanics.
- **Split-Attack dice pool could balloon back to the full attribute pool on the roll.** `masteryRoll` applies `getRollDiceDelta` / manual bonus dice *after* the attack card passes the halved `numDice`. A strike that should be `4d8` could become `8d8` again when a passive granted `+4` attack dice. Added `attackDiceCap` on `RollOptions` / `MasteryRollRecipe`: the attack-roll handler passes the post–health-penalty pool as a hard ceiling right before dice hit the table. Faith-Fracture rerolls preserve the cap when present.
- **Declared Raises used the wrong TN step and did not cap damage Raises.** The attack-card dropdown bumped target Evade by **+2 per raise** while the engine measures margin Raises in **steps of +4** (`RAISE_INCREMENT`), which inflated post-hit Raises. The card now uses `+4` per declared raise. When the dropdown is **> 0**, the same value **caps** the Raises passed into the damage dialog (`0` still means “no TN bump and no damage cap”).
- **Active Buff powers stored as `powerType: 'activeBuff'` never entered the radial whitelist** and copies saved as plain `active` with `applyWhen: 'activeBuff-active'` were routed through enemy targeting. `activeBuff` is now an allowed power type; `getSegmentIdForOption` treats `activeBuff` / buff types and any power whose resolved mechanics declare `activeBuff-active` as the **Buff** quadrant so `token-action-selector` activates them on **self** without picking an enemy token.

### Added

- **Stone-Powers Evade bonus on the derived Evade total.** Agility “+8 Evade per stone” writes `roundState.stoneBonuses.evadeBonus`; `prepareDerivedData` now adds it to `system.combat.evadeTotal` with a **Stone Powers** breakdown row so the sheet / carousel match in-combat reality.
- **Combat totals strip on the Combat Carousel** — compact `A / E / DR / Ini` line under each portrait (reads the same `system.combat.*` fields as the character-sheet header).

## [0.5.9] - 2026-04-26

### Fixed

- **Split-Attack attack pool is now actually halved on the roll.** Root cause: `src/combat/attack-executor.ts` correctly halved `attributeValue` per strike and wrote it to `flags.attributeValue`, but `src/chat/attack-roll-handler.ts` preferred the *live* attribute value of the actor and only used the flag as a fallback. This meant a Might-8 character rolling a Split-Attack still threw `8d8 keep 2` per strike instead of the intended `4d8 keep 2` per strike. The handler now gives `flags.attributeValue` priority over `liveAttr` whenever `flags.splitAttack === true`, preserving the halving. NPC pools (`useNpcAttackDicePool`) still take absolute precedence.
- **"Split-Attack" and "Autofire" are no longer listed as selectable Raise-Specials.** They are attack *modes*, not Specials — the attacker does not "buy" Autofire with a raise; the extra-target rule is part of how the attack is declared. Removed from three places:
  - `src/utils/powers/templates/actives.ts`: the split-attack and autofire power-row builders no longer emit `specials: [{ key: 'split-attack', … }]` / `autofire` entries. Instead they declare the attack mode in the `mechanics` block (`mechanics.splitAttack: true` / `mechanics.autofire = { extraTargets }`), which is what the runtime already reads in `detectSplitAttack` and what the executor uses to dispatch two strikes.
  - `src/utils/special-effects.ts`: the `autofire` and `split-attack` entries in `MULTI_ATTACK_EFFECTS` are removed so they never populate the Raise-Special picker.
  - `src/dice/damage-dialog.ts` → `collectAvailableSpecials`: defense-in-depth filter skips any legacy power item whose `specials` array still carries `"Split-Attack(…)"` or `"Autofire(…)"` strings.
- **Autofire gets a typed `mechanics.autofire.extraTargets` field.** New type property in `src/types/item.d.ts` documents the closed semantics alongside `splitAttack?: boolean`.

### Added

- **Compact Combat Stats Panel under the character-sheet header — visible on every tab.** The user-feedback was that the current Armor / Evade / DR / Initiative totals were "not findable" because they only existed inside the Attributes tab. The new panel surfaces all of them plus total HP and total Stress as small chips directly under the portrait/creation banner, so wherever you are on the sheet the at-a-glance numbers are one glance away. Full per-source breakdowns (equipment, passives, buffs, manual adjustments) remain in the Attributes-tab cards.
- **Segmented HP bar on the Combat Carousel.** A new color-graded bar is rendered under each combatant portrait with one segment per wound-level (Healthy → Bruised → Injured → Wounded → Critical = green/yellow/orange/red/dark-red), sized proportionally to that level's max HP and filled according to its current HP. The bar reads the live `system.health.bars` array, so extra health levels introduced by passives or equipment are rendered dynamically without code changes. Totals (`HP: current/max`) are shown in the bar header.
- **Damage mitigation is now a prominent block on the damage chat card.** Previously the Armor/DR/Temp-HP breakdown lived inside a string on the `AppliedDamageSummary` but was not rendered in the chat card at all — so when a Tech Dummy ate 30 damage after your hit, you had no way to see "Rüstung: 4 aufgefangen, DR: 10%, HP verloren: 23". The new block renders chips for each mitigation step plus the raw breakdown string as a monospace footer, and a dedicated "Phased — Angriff ignoriert" style for phased hits.
- **GM-only Mechanics Debug button in the Passive Slot Manager.** Dumps the full list of currently aggregated mechanics contributions, the raw `system.passives.slotN` entries, and the aggregated totals (Armor/Evade/Init-d8/Regen/DR%) as a whisper-to-self chat message. Intended for diagnosing "my Fortified Frame says +1 Armor on the sheet but the armor total doesn't move" scenarios — either a slot isn't active, or a legacy power item is missing its `templateId`/`mechanics` and therefore falls through the aggregator.

### Changed

- **Combat Carousel moved down ~30 px (top `-9px` → `20px`).** The previous position clipped the top third of every token portrait. The new offset keeps the carousel clearly visible at the top of the viewport without covering the scene navigation or the portraits.
- **All powers bought during Character Creation are now added at Rank 2** (previously Rank 1). The hardcoded default in `src/sheets/character-sheet-power-dialog.ts` and the static "Rank 1 (fixed during character creation)" label in the rank widget were both updated to Rank 2. Post-creation, the player still selects the rank explicitly (still bounded by Mastery Rank and, for spells, by `maxSpellLevel = MR × 2`).

### Internal

- `PowerMechanics` interface gains an optional `autofire?: { extraTargets: number }` alongside the existing `splitAttack?: boolean` so attack-mode declarations have a typed home.
- Character sheet `getData()` now exposes a `combatStatsView` view-model (armor/evade/drPct/initiativeDice/initiativeEquipmentDisplay/hp/stress totals) so the compact panel template can stay trivial and all derivations live in one place.

## [0.5.8] - 2026-04-26

### Changed

- **Split-Attack damage rule reworked.** Previously every damage source — including raises declared on a strike — was halved before being applied (`Math.floor(totalDamage / 2)` per strike). The new rule reflects table play:
  - **Raises stay 1:1 per strike.** The player already buys raises on the (halved) attack pool for the specific strike they just rolled, so every die of raise damage lands on that strike in full.
  - **Every other damage source is halved.** Base weapon damage, Might stones, power damage, conditional riders (damage-gated-on-condition riders from the attacker's passives / active buffs), manual bonuses from the character sheet, and NPC auto-dice are split evenly between the two strikes via `Math.floor((totalDamage - raiseDamage) / 2)` and then the raise damage is added back on top.
  - **`count8s` now preserved per strike.** The "never below count8s" floor in the defensive pipeline previously also halved, which could under-report natural 8s rolled by raise dice on a given strike. The count is now carried through unchanged per strike.
  - Formula per strike: `appliedDamage = floor((total − raises) / 2) + raises`. Each strike still resolves independently against the target (two attack rolls, two damage rolls, two hits against armor/evade), the 1-action-per-attack rule is kept (only the first strike flips `costsAction`), and the attack pool is already halved per strike in `attack-executor.ts` (unchanged).

### Fixed

- **Split-Attack previously halved raises.** A player who declared e.g. 2 raises on Strike 1 used to see those 2d8 raise dice pre-halved into the applied damage of that strike. The new rule gives the full raise damage to the strike it was declared on, as specified in the design spec.

### Tests

- `tests/split-attack.test.ts` rewritten around the new invariant: `halveForStrike(total, raiseDamage, count8s) = { total: floor((total − raiseDamage)/2) + raiseDamage, count8s }`. Covers: raises intact, degenerate case without raises (falls back to simple halving), zero-input, floor-on-odd totals, and the defensive clamp for `raiseDamage > total`. All 11 cases green; full suite stays at 391 passing.

## [0.5.7] - 2026-04-26

### Added

- **Passive Slot Manager on the Character Sheet (Powers tab).** Previously passives could only be slotted through the Combat-Start `PassiveSelectionDialog`, which meant that outside of a running combat a character's passives did **not** contribute to their combat stats (Armor / Evade / DR / Initiative), because `prepareDerivedData` only aggregates slot-activated passives (`slot.active === true`). The new sheet-side manager fixes this UX gap without changing the underlying data contract:
  - For every Passive-Slot available at the character's Mastery Rank a row is rendered: a **dropdown** listing all passive powers the actor owns, an **Activate toggle**, a compact **effect summary** built from the same `summarizePowerMechanics` helper the Combat Carousel uses (e.g. `+4 Armor · +20% DR`, `Regen 10 HP/turn`, `+2d8 Attack vs Hexed`), and a **Clear** button. Passives already slotted in another row are shown in the dropdown but marked `disabled` so the same passive cannot be double-slotted.
  - Activating a slot writes `system.passives.slotN.active = true`, which is the **exact same field** the existing `buildActorMechanicsBreakdown` aggregator reads in `src/documents/actor.ts`. As soon as a slot is toggled active the character-sheet stats re-render with the power's armor / evade / DR / initiative / regen / temp-HP / roll bonuses factored in. No separate code path.
  - Header shows the live **active-count / max-slots** with a `(Mastery Rank limit)` hint; rows turn into a blue-accented "is-active" state when the toggle is on so it is obvious at a glance what is currently live.
  - The Combat-Start `PassiveSelectionDialog` continues to work unchanged and stays as the locked-in selection point once a combat encounter starts.
- **Robust Carousel icon rendering.** The combat-carousel template now uses a precomputed `cssClass` field from the data layer (`src/ui/combat-carousel.ts`) instead of re-branching on `statusIcon.kind` inside Handlebars, and the icon classes (`.active-buff-icon` lila, `.passive-slot-icon` blue) are now paired with dedicated `.ms-active-buff-icon` / `.ms-passive-slot-icon` classes guarded by `!important` so the colored border + dot accent survive Foundry-theme overrides and third-party modules that restyle `.status-icon`. Each `<img>` also carries a `data-icon-kind` attribute to aid debugging.

### Fixed

- **Passives were not factored into character-sheet combat stats outside of combat.** Root cause: the aggregator (`collectMechanicsContributions` → `buildActorMechanicsBreakdown`) only reads slots with `active === true`, and the only UI that could set that flag was the Combat-Start dialog. Characters outside an encounter therefore silently lost every passive-derived bonus. The sheet-side Passive Slot Manager (above) closes this gap: activating a slot on the sheet immediately writes `slot.active = true` and the next `prepareDerivedData` pass re-aggregates the mechanics onto `system.combat.armorTotal / evadeTotal / damageReductionPct / initiativeEquipmentTotal` with explicit "Power Mechanics" breakdown rows.
- **Carousel status icons had no visible colored border in some themes.** The previous selectors (`.status-icon.active-buff-icon`, `.status-icon.passive-slot-icon`) could be outweighed by Foundry-level `.status-icon` rules in certain themes, so the border and dot accent effectively disappeared. The new `ms-*` companion classes plus `!important` on `border` and `box-shadow` make the accent robust against theme overrides while keeping the existing selectors for backward-compat.

### Internal

- New file `src/utils/passive-slot-view.ts` — view-model builder `buildPassiveSlotView(actor)` that wraps `getPassiveSlots` + `getAvailablePassives` and annotates each row with a `summarizePowerMechanics` summary and a `slottedInSlot` cross-reference so the template can disable already-slotted passives in other rows' dropdowns without duplicating the lookup.
- New stylesheet block `.passive-slot-manager` (+ `.passive-slot-row`, `.passive-slot-select`, `.passive-slot-activate`, `.passive-slot-summary`, `.passive-slot-clear`) using the existing `--df-*` theme variables so the manager inherits the current sheet theme without hard-coded colors.
- Character-sheet `activateListeners` now binds three new handlers: `change` on `.passive-slot-select` (slot or unslot depending on the chosen value), `change` on `.passive-slot-toggle` (activate/deactivate, routed through the existing `activatePassive` guard that enforces the Mastery-Rank cap), and `click` on `.passive-slot-clear` (unslot). All three re-render the sheet on success and surface `ui.notifications.error` on failure.

## [0.5.6] - 2026-04-26

### Added

- **GM: Reset Character** — new GM-only button on the character sheet that wipes an existing character back to creation mode while preserving the actor's identity. Intended for outdated / drifted characters that accumulated from older builds and need to be re-rolled without losing their XP progression or spot in the party roster.
  - **Preserved:** actor `name`, portrait `img`, `prototypeToken` (token art), `ownership`, `folder`, `flags`, the lifetime XP counter `system.xp.totalEarned`, and the `system.xp.history` audit log.
  - **Wiped:** every embedded Item (powers, gear, weapons, armor, shields, schticks, artifacts, conditions, Echo items, masteryNodes), all ActiveEffects, every `system.*` field under attributes / skills / skillsSpent / mastery / stonePools / passives / combat / resources / health / stress / saves / manual adjustments / tracked / radial + stone-power prefs, the full `system.echo` structured block (key, sub-choice, veiled form, selected cards, card/trait uses), `system.bio` text (echo, concept, appearance, notes, description), `system.notes`, `system.disadvantages`, `system.schticks.ranks`, `system.minorExpressions`, `system.conditions`, `system.faithFractures`, `system.xp.totalSpent`, `system.xp.spentAttributes`, `system.xp.attributeBaselines`, and `system.xp.postCreationProgress`.
  - **XP behavior:** the full `totalEarned` figure is written back into `system.points.xp` so the player has *every XP they ever earned* available for re-distribution. After running through Character Creation a second time and pressing "Finalize Character Creation", the post-creation finalize path re-computes attribute baselines and the post-creation progress snapshot the same way it does for a brand-new character.
  - **Safety:** GM-only gate (`user.isGM` check) **plus** two consecutive confirmation dialogs (the first lists exactly what will be removed / kept with live item count + lifetime-XP figure, the second is a final abort prompt). The reset action is logged as an `adjust` entry in `system.xp.history` with `details.resetForRecreation: true` so the action is GM-traceable.
  - **Post-reset seed:** after the wipe, a default "Unarmed" melee weapon is re-added (matches the behavior of the `createActor` hook for brand-new characters) so the sheet isn't weapon-less on first render.
  - **Button placement:** the button appears both inside the Character Creation banner (alongside `Force Unlock`) when creation is incomplete, and in a new GM-Tools row directly under the sheet header when creation is complete. In both spots it uses a red accent (border, background tint, icon) so the destructive nature is visible at a glance.

### Changed

- `#lockSheetForCreation` — the creation-lock whitelist now includes `.reset-character`, so the new button stays clickable while a character is still in creation mode (same treatment as `.force-unlock-creation`).

## [0.5.5] - 2026-04-26

### Added

- **Combat Carousel shows active Passives + per-power effect summaries.** The round carousel now shows one status icon per slotted Passive in addition to the Active Buff icons that were already there, so you can tell at a glance what is currently modifying an actor's stats. The tooltip on each icon is now multi-line and includes:
  - the power name,
  - the source kind (`Active Buff` / `Slotted Passive`),
  - for Active Buffs: the remaining duration,
  - a compact effect summary built from the power's `mechanics` block (e.g. `+4 Armor · +20% DR`, `+2d8 Attack vs Hexed`, `Regen 10 HP/turn`, `Temp HP 1d8`, `Heal 2d8`).
- **Passive-slot icons get a distinct blue accent** (`.status-icon.passive-slot-icon`) so they read as a different category from the lila Active Buff icons at a glance. Hover glow is blue instead of purple. Deduplication: if an Active Buff is currently live for the same `powerId` as a slotted Passive, only the buff icon is shown (no doubled entry).
- **New helper** `src/utils/power-mechanics-summary.ts` exports `summarizePowerMechanics(mech)` which turns any `PowerMechanics` block into the compact string used in the tooltip. Zero / empty fields are skipped. Consumers outside the carousel can reuse it for future UI surfaces (e.g. character-sheet tooltips).

### Changed

- **Manual Adjustments section readability + GM-only edit gate.** The section added in 0.5.4 was unreadable on the default dark theme because it relied on inline styles and blanket `opacity: 0.8`. The styling has been moved to `styles/character-sheet.css` and now uses Foundry's theme variables (`--df-text-primary`, `--df-bg-panel`, `--df-border-primary`, `--df-accent`, …) so it follows the rest of the sheet and stays legible with or without custom themes.
- **Manual Adjustments is now GM-edit / player-readonly.** Players see every field (so they know what the GM has dialed in) but all inputs are `readonly disabled` unless the current user is a GM. The header now carries a small `GM Edit` / `Read-only` badge to make the permission state explicit at a glance, and readonly inputs render with a dashed border + reduced opacity + `cursor: not-allowed` so the restriction is visible. Sheet-level ownership still applies — under default permissions, non-owner players cannot open the sheet at all.

### Fixed

- Removed all inline `style="..."` attributes from the Manual Adjustments template block (hard to theme, inconsistent under different Foundry modules) and replaced them with stable CSS class hooks (`.manual-adjustments-section`, `.manual-adjustments-card`, `.manual-adjustments-row`, `.manual-rolls-grid`, …).

## [0.5.4] - 2026-04-26

### Added

- **Manual Adjustments — player/GM-authored additive bonuses.** A new card at the bottom of the Attributes tab lets you layer static bonuses on top of the calculated stats without having to edit the underlying attributes. All fields default to `0` and are **additive** (positive values add, negative values subtract). The raw value is always visible as an explicit "Manual Bonus" row in each breakdown so the source of the change stays transparent.
  - **Combat totals:** `Armor Bonus`, `Evade Bonus`, `DR % Bonus` (clamped 0–100 after stacking), `Initiative Bonus`. Each adds a dedicated row to its breakdown panel and folds into `armorTotal` / `evadeTotal` / `damageReductionPct` / the initiative equipment total.
  - **Roll bonuses:** per-kind `+d8` and `+Flat` inputs for `Any Roll` (applies to all rolls, including attribute rolls and initiative d8), `Attack`, `Skill`, `Save`, and `Damage`. `Any Roll` stacks on top of the per-kind bucket. Wired into `masteryRoll` (attack / skill / save) and the damage-dialog pipeline (damage dice and flat damage both land in the subtotal and are logged as `Manual Bonus (damage)` in the chat roll detail).
  - **Initiative:** the `Initiative Bonus` is folded into the final `totalInitiative` in `initiative-roll.ts` (so it lands in the Initiative Shop pool, not just the equipment display). The `Any Roll +d8` also applies to the initiative pool.
  - **Health bar bonus:** `+ Health / bar` adds to every Health bar's max (Healthy / Bruised / Injured / Wounded). Current HP scales proportionally when the bonus changes so the bar-fill ratio is preserved. Negative values are allowed (clamped so each bar max stays ≥ 1).
  - **Stress bar bonus:** `+ Stress / bar` works the same way for Healthy / Stressed / Not Well / Breaking.
  - Storage: all inputs persist under `system.manual.*` on the character (see `src/types/actor.d.ts`); `src/utils/manual-adjustments.ts` provides normalization + read helpers with zero-safe defaults.

### Design notes

- All manual bonuses are **additive**, not replacements. This covers the "I want 5 extra HP per bar at level 1" and "+2 flat on every Skill roll" use cases without introducing a separate override/replace mode. Full-replacement semantics for HP/Stress bars are deliberately **not** implemented in this release — say so if you want the next iteration to add a dedicated override path.
- `DR %` is added before the 0–100 clamp, so a Manual DR bonus cannot push the total above 100 %.
- Manual adjustments never participate in the closed DR subsystem — they are purely sheet-level and do not grant a Passive base.

## [0.5.3] - 2026-04-26

### Fixed

- **Power picker: Active Buff / Passive entries were being saved as Reactions.** Reactions and Active Buffs shared several `templateName` values (`Armor`, `Evade`, `Temporary HP`, `Damage Reduction`, `Phasing`, `Armor + Temporary HP`, `Evade + Temporary HP`, `Temporary HP + Healing`, and their combined siblings). The catalog used `templateName` as the entry `name`, so `findCatalogEntryByName` always returned the first hit — the Reaction variant — regardless of which option the user clicked. Creation then blocked the pick with "You already have the maximum number of Reaction powers". `makeEntry` now uses the category-prefixed `t.name` (e.g. `"Active Buff: Armor"`, `"Reaction: Armor"`, `"Passive: Fortified Frame"`) as the unique lookup key, so each category's entry resolves to the correct `CatalogEntry` and uses the correct creation-slot bucket. The dropdown label is unchanged (still `templateName · subfamily [Category]`).

## [0.5.2] - 2026-04-26

### Fixed

- **Passive templates realigned to the canonical Passive Design Rules.** `src/utils/powers/templates/passives.ts` was rewritten end-to-end because several passive curves had drifted from the published spec. Concrete corrections:
  - **Fortified Frame (Armor):** now `[1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15, 16, 17, 19, 20, 21]` (was `[6, 12, … 86]`).
  - **Damage Reduction:** milestone curve `0 / 0 / 10 % ×5 / 20 % ×7 / 30 % ×2` (was `10 / 20 / 30 / 40 / 50 %` — capped too high).
  - **Evade:** `+2 / +4 / … / +32` (was `+10 / +18 / … / +130`).
  - **Temporary HP:** `10 / 20 / … / 160` (was `12 / 22 / … / 162`).
  - **Regeneration:** `2, 5, 7, 10, 12, 15, 17, 20, 22, 25, 27, 30, 32, 35, 37, 40` HP at start of turn (was `1, 2, … 16`).
  - **Ghostform:** caps at **3 Phasing charges** (`0×3, 1×4, 2×7, 3×2`) — previously reached `4` charges.
  - **Killing Intent:** `d6` dice on `— / +1d6 ×2 / +2d6 ×2 / … / +8d6` (was `d8` dice with a different shape).
  - **Deep Vitality (Health):** Health-Bar milestones (`+Wounded` → `+W+Injured` → `+W+I+Bruised` → `+W+I+B+Healthy`) instead of a flat `+X Max HP` rider.
  - **Heightened Senses (Awareness):** Combat-Sense milestones (1 / 2 / 3 / 4 senses, Presence Sense unlocked at L12) instead of "+lvl initiative dice".
- **Conditional passives** now use the real conditional curves instead of halving the unconditional one:
  - Stone Stance / Surrounded Bulwark → `[3, 5, 8, 10, 13, 16, 19, 21, 24, 27, 29, 32, 35, 37, 40, 43]` Armor.
  - Flowing Step / Duelist Footwork → `[4, 8, 12, … 64]` Evade.
  - Momentum / Ambusher / Bloodlust / Executioner → `+1d6` per level (up to `+16d6`).
  - Blood Feast / Battle Trance / Stillness Recovery → `5 / 10 / … / 80 HP` with the correct per-template gate, replacing the wrong on-kill / on-scene / Mind-save effects.
- **All 12 Combined Passives** now follow the exact per-level tables from the spec (Armor / THP, Armor / Healing, Armor / Health, Evade / THP, Evade / Healing, Evade / Damage, Damage / Healing, Damage / THP, Awareness / Evade, Awareness / Damage, Health / Healing, Health / THP). Combined Health lines correctly **never** grant a Healthy Health Bar.
- **All 12 Conditional Combined Passives** rebuilt with their proper per-level tables and condition gates (ally-adjacent, 0 m / 8 m move, Bleeding, Wounded-or-worse, non-sight Combat Sense).
- **Passive Special Aura** is now strictly binary (`+1 step`) on the chosen eligible `Special(X)`, with scaling only through radius milestones `—, —, —, 2 m, 3 m, 4 m, 5 m ×3, 6 m ×3, 7 m ×3, 8 m`. Previously the template scaled `rank = ceil(lvl / 2)` and had wrong radii.

### Changed

- Passive `conditionExpr` fields are now emitted for all conditional / conditional-combined passives (e.g. `self.adjacentEnemies >= 2`, `self.turnMoved >= 8`, `self.hasSpecial.bleeding`, `self.healthState <= wounded`, `target.perceivedByNonSightSense`), making the gate declarative for future runtime support.
- Per-level progression is now centralised in named tables at the top of `passives.ts` (`ARMOR_UNCOND`, `ARMOR_COND`, `HEAL_UNCOND`, `HEAL_COND`, `DMG_KILLING_INTENT`, `DMG_COND`, `COMB_*`, `CC_*`), so future spec tweaks land as single-array edits.

### Tests

- Full suite remains green: 25 files / 391 tests pass.

## [0.5.1] - 2026-04-26

### Added

- **Ranged Images (Illusion Field) template.** New Active template `active-ranged-illusion-image` in the `illusion` subfamily. Levels 1–16 scale Image Tier (I → VII) and Radius (single small → 3 m) per the 4-Round Illusion Field formula. No damage, no Specials, no real cover — purely sensory battlefield deception.
- **Pure weapon-attack templates (no Special slot).** Seven new templates in the new `weapon-attack` subfamily:
  - `active-melee-weapon-single` / `active-ranged-weapon-single` — clean single-target weapon attacks, +2d8…+32d8 scaling.
  - `active-melee-weapon-aoe` / `active-ranged-weapon-aoe` — self-centered and target-point bursts that follow the Radius / damage curve from the source doc.
  - `active-melee-weapon-split` / `active-ranged-weapon-split` — Split Attacks (2 → 3 → 4 targets as level rises; single shared Damage Pool).
  - `active-ranged-weapon-autofire` — one attack roll, 1–8 additional targets via Raises; only the primary takes bonus damage.
  These templates have no `specialSlot`, so the catalog emits exactly one entry each (no per-Special expansion) and they ignore the Special filter.

### Changed

- **Stunning Strike rewrite.** `active-melee-damage-stunned` and `active-ranged-damage-stunned` now emit **fixed binary Stunned** (no `rank`) instead of the old scaling `Stunned(X)` with Tier-6 rank curves. Damage is the scaling axis: Melee unlocks at L4 (+0 → +24d8), Ranged at L5 with its real +0 / +2 / +4 / +5 / +7 / +9 / … progression reflecting the Range-every-level cost. Pre-unlock levels explicitly print "No Stun version is available at this Power rank."
- **Power picker filters.** Tier dropdown is gone from the Add-Power dialog — Tier was a pricing bucket, never a player-facing axis. The Special dropdown is now populated dynamically from the currently-visible catalog entries via `getVisibleSpecialOptions({ category, subfamily, … })`, so you pick directly by `Hex`, `Prone`, `Frightened`, `Blinded`, `Regeneration`, `Poisoned`, `Shock`, `Stunned`, … Tier badges in the picker labels are removed; only the chosen Special key is shown.
- **Lazy `ACTIVE_TEMPLATES` build.** `src/utils/powers/templates/actives.ts` wraps the registry in a `buildActiveTemplates()` closure so template factories and progression tables declared below the registry no longer trip TDZ errors on module load.

### Tests

- `tests/power-catalog.test.ts` gets three new cases covering the seven weapon-attack templates, the Ranged Images illusion, and the binary-Stunned shape on the Stunning Strike rows. Full suite: 391 / 391 green.

## [0.5.0] - 2026-04-25

### Breaking

- **Mastery Trees are retired.** All tree-specific power files (`ashguard`, `dragon`, `bloodforge`, `warden-dragon`, …), the magic-spells directory, and the Mastery-Tree / Spell-School facades have been deleted. The legacy `mastery-trees`, `magic-powers`, and `spell-schools` modules are now empty compatibility stubs and will be removed in a later release.
- **Power levels now run 1–16** (up from 1–4). `PowerLevelKey` is `'1' | '2' | … | '16'`; every `Record<PowerLevelKey, …>` map covers the full range.
- **Power items are reset once.** A new migration (`src/migrations/templates-cutover.ts`) deletes every `item.type === 'power'` from actors on the first `ready` hook after upgrade so the character sheet starts fresh against the new picker. **Players must re-pick their powers after updating.**

### Added

- **Template-based power registry.** `src/utils/powers/templates/` holds five category files (`movement.ts`, `reaction.ts`, `activeBuffs.ts`, `passives.ts`, `actives.ts`) plus `_shared.ts` (row/level helpers) and `_specials.ts` (per-tier Active Special catalog). `index.ts` exposes `ALL_POWER_TEMPLATES`, `getSubfamiliesByCategory`, `getTemplatesBySubfamily`, `getEligibleSpecialsForCategory`.
- **Power Catalog rewrite.** `power-catalog.ts` now expands every Active damage template into one `CatalogEntry` per eligible Special (Tier 3–6). Filters: `category`, `subfamily`, `templateId`, `tier`, `special`, `search`.
- **Three-stage power picker.** The character-sheet power dialog filters Category → Subfamily → (Active: Tier + Special + Search / other: Search) with the tree dropdown removed.
- **Active-as-Spell at character creation.** Any Active can be flipped into a Spell with:
  - Casting Attribute (`intellect` / `resolve`)
  - Resolution (`spellAttack` vs Evade, or `saveSpell` vs Save DC = 8 × MR)
  - Save Type (`body` / `mind` / `spirit`) for Save Spells
  - Max Spell Level cap = `Mastery Rank × 2` enforced in the picker
- **Spell roll pipeline (`src/combat/spell-roll-handler.ts`).** `calculateBaseTN` (8 × ceil(lvl/2)), `calculateSaveDC`, `getMaxSpellLevel`, `canCastSpellAtLevel`, and `rollSpell` handle Base TN, Raises (+4 TN each), Blood Raises (4 HP = +4 total, ignores armor, unhealable until combat ends), `1d8` Stress on fizzle, and GM fiction modifier. A `combatEnd` / `deleteCombat` hook clears the Blood Raise flag.
- **Docs & tests.** `docs/power-structure-new.json` documents the new template/spell fields and 16-level range; `README.md` gets "Authoring a new Power Template" and "Spell-casting an Active" sections. New tests: `tests/power-catalog.test.ts`, `tests/spell-roll-handler.test.ts`.

### Changed

- `artifact-node-options.ts`, `power-mechanics.ts`, `damage-dialog.ts`, and `radial-menu/options.ts` now resolve power definitions through `ALL_POWER_TEMPLATES` via `templateId` (fallback: template name).
- `attack-executor.ts` prefers `isSpell` + `castingAttribute` over the legacy tree-attribute mapping.

### Removed

- `src/utils/powers/*.ts` (all tree files except `index.ts` and `types.ts`), `src/utils/spells/**`, and `tests/dragon-trees.test.ts`. Two tree-specific fallback assertions in `tests/power-mechanics.test.ts` were retired with a note.

## [0.4.267] - 2026-04-18

### Added
- **Power Mechanics Engine — full scope translation (Release 3 complete).** Ran the `scripts/translate-powers.js --apply` pass across **all 15 source files** (11 Mastery Trees + 4 Spell Schools) and committed each tree/school as its own changeset for clean bisectability:
  - Warden Dragon (52/72), Dreadstalker (52/72), Ashguard (52/72), Hexbound Harrier (48/72), Gale Breaker (48/72), Raptor Dragon (46/72), Dreadwyrm (40/72), Infernal Bastion (32/48), Doomscribe (28/48), Void Testament (28/48), Storm Veil (28/48), plus Pact Breach (16/32), Black Writ (12/32), Pyre Calculus (8/32). **490 of 824 level rows** (**59%**) received structured `mechanics` blocks auto-translated from effect text.
  - The remaining 334 rows are flagged in `reports/translation/*.md` with the exact un-matched clause — they can now be completed rank-by-rank via the in-Foundry Power Mechanics Editor Dialog (no code edits required).
- **Spell-level mechanics.** Added `mechanics?: PowerMechanics` to `SpellLevelDefinition` so spells participate in the same aggregator + conditional engine as powers.
- **Attributes tab — Mechanics breakdown tooltips.** Armor / Evade / Initiative tooltips now render a new "From active passives & buffs" section that lists every source currently contributing a number to the stat (e.g. `Stand Fast (slotted) +1d8`), reading directly from `system.derived.mechanicsBreakdown`. Regeneration contributions appear below the Armor tooltip. Each Saving Throw card shows its own dice-delta summary when the aggregator has entries for Body / Mind / Spirit saves.
- **Power Picker — Effect Type filter.** New `Effect Type` select in the Add-Power dialog filters the visible Power list by the structural mechanic it grants (Armor, Evade, Initiative, Regen, Temp HP, Save Dice, Damage Rider, Movement). Options that have no visible Power under the current Category / Spell / Echo filter are auto-hidden — the list never shows an empty Effect Type.

### Changed
- **All character-creation purchases are now at Rank 2.** While `!creation.complete`, `character-sheet-power-dialog` hard-codes `rank = 2` on `createEmbeddedDocuments`, matching the starting Mastery Rank of 2. Post-creation the rank picker still lets the player choose any rank up to their Mastery Rank.
- **Power Picker — Specials filter cleanup.** Dropped every non-canonical Special key from `collectSpecialKeys` (descriptive / conditional clauses like `if-target-marked` or `expose-on-hit` are no longer surfaced as "Specials"). Only the 30 canonical entries defined in `special-effects.ts` (Bleeding, Mark, Shock, Freeze, Ignite, Expose, Penetration, Precision, Bulwark, Brace, Crit, Immovable, …) remain filter-eligible. The Specials dropdown now also dynamically shrinks to the keys present on the currently-visible Powers so you never pick a value that produces an empty list.
- **`scripts/translate-powers.js` saveDice matcher** — merged both overlap patterns into a single unified regex with position-deduped capture, eliminating the "+2 dice → +4" double-counting bug that affected Stand Fast (Warden) and every analogous Save-or-X power.

### Fixed
- Handlebars helpers `gte` / `lt` on numeric values in the breakdown renderer output (signed + prefix on positive bonuses) display consistently across Armor, Evade, Initiative, and Save-Dice breakdowns.

### Tests
- Full suite stays green at 306 / 306 across 17 files after every single tree / school application.

### Dev
- New types exported from `src/utils/power-catalog.ts`: `EFFECT_TYPE_KEYS`, `EFFECT_TYPE_LABELS`, `EffectTypeKey`, plus the helper `getVisibleEffectTypeOptions(filter)` and the Specials companion `getVisibleSpecialOptions(filter)`. Both feed the picker dropdowns and are safe to reuse for any future filterable picker.
- `CatalogEntry.effectTypes: string[]` is computed at catalog-build time by `collectEffectTypes(def)` which walks every level's `mechanics` block and records the structural fields it touches (`armor`, `evade`, `initiativeD8`, `regen`, `tempHP`, `saveDice`, `damageRider`, `movementBonus`). Powers without mechanics simply contribute an empty array — the filter then hides the entire "Effect Type" category for them.

## [0.4.266] - 2026-04-18

### Added
- **Power Mechanics Engine — Conditional Damage-Rider Engine.** Attacks now resolve per-target condition-gated riders at damage time. `collectConditionalDamageRiders(attacker, target, selectedPower)` walks the attacker's slot-activated passives, live active buffs, and the selected power's own mechanics, and returns every `damageRider` whose `vsCondition` (e.g. `hexed`, `marked`, `ignited`, `shocked`, `frozen`) matches the target, plus any `damageRider.flat` whose sibling `condition` gate evaluates true. Each firing rider rolls its own `+Nd8` pool, is stacked onto `totalDamage`, shown as a dedicated line in the damage chat output (e.g. `Pact Brand (slotted) vs hexed: 1d8: [7]`), and reported in the specials list (`Pact Brand (slotted) (+2d8 vs hexed)`).
- **Target-aware roll-dice deltas.** `getRollDiceDelta(actor, kind, target?)` now optionally accepts a target actor. When provided, passives/buffs whose `condition` gate is target-facing (`targetHexed`, `targetMarked`, …) are folded into the dice-pool adjustment. Attack rolls pass the current target automatically. This means "+1 attack die vs Hexed" written as `{ rollDice: { attack: 1 }, condition: 'targetHexed', applyWhen: 'passive-slotted-active' }` **actually fires** only when the target carries the condition — no more naive flag parsing on free-text.
- **Condition checker (`hasCondition`).** Robust multi-source lookup: Foundry v13 `actor.statuses` Set, active-effect names/labels (respects `disabled`), `flags['mastery-system'].conditions`, `system.conditions` / `system.status` booleans, and `system.specials` string entries like `"Bleeding(3)"`. Synonyms are normalized (`burning` → `ignited`, `bleed` → `bleeding`, `hex` → `hexed`, …) so writers can use natural phrasing in the picker/chat and the engine still matches.
- **Power Mechanics Editor Dialog (`openPowerMechanicsEditor`).** New in-Foundry UI for viewing and editing the structured `PowerMechanics` block of any embedded power item on an actor. Opens from the new cog-wheel button on the power card (`.power-edit-mechanics`). Provides a guided form for all common fields (armor, evade, initiativeD8, tempHP, regen, movementBonus, ignoreTerrain, rollDice.{attack,skill,damage}, saveDice.{body,mind,spirit}, damageRider.{flat,vsCondition,vsConditionDamage}, applyWhen, duration, usageLimit, condition gate), plus a Raw-JSON panel for anything the form does not cover. Two scopes: **Power-level default** (`system.mechanics`, applies to every rank that has no own block) and **Rank-N override** (`system.levels.<rank>.mechanics`). Saves via `item.update` — the aggregator picks up changes on the next `prepareDerivedData` tick.

### Changed
- **Aggregator**: conditional `mechanics` blocks (those carrying a `condition` gate) no longer contribute to the unconditional `mechanicsBreakdown.totals`. Their unconditional parts were silently being added on top regardless of the gate; now they are only folded in per-roll / per-damage via the conditional engine. This makes an actor's visible Armor/Evade/SaveDice totals reflect only what is actually active *right now*, not *might be active given the right target*.
- **Damage chat line** now lists conditional-rider contributions alongside specials, so the GM sees exactly which source fired (`Eldritch Bolt (attack) (+3d8 vs hexed)`).

### Fixed
- **Echo Tab contrast.** The Echo tab's deck block, trait rows, card list, card-use buttons, status chip, Blood Color / Concept / Appearance / Notes fields had no dedicated CSS and were inheriting Foundry defaults (near-black text on our dark `--df-bg-*` backgrounds), making most of the tab unreadable. All Echo classes (`.echo-tab-content`, `.creation-echo-*`, `.echo-status`, `.echo-deck-*`, `.echo-trait-*`, `.echo-card-*`) now use the `--df-text-primary` / `--df-text-secondary` variables consistently with the rest of the sheet. Status chip styles (ok / partial / missing) use the same green / amber / red palette as the creation checklist.

### Tests
- Added new unit tests under `tests/power-mechanics.test.ts` covering `hasCondition` (all five lookup sources + synonyms + disabled effects), `evaluateConditionGate` (target-facing, self-facing, null), `collectConditionalDamageRiders` (vsCondition match / no-match, gated flat, selected-power rider), and `getRollDiceDelta` target-conditional fold-in. Full suite: 306 / 306 passing across 17 files.

### Dev
- New module `src/sheets/power-mechanics-editor-dialog.ts` — self-contained; dynamically imported from the character sheet to avoid bundling it into the default path.

## [0.4.265] - 2026-04-18

### Added
- **Power Mechanics Engine (Release 2 of 4) — Mass-Translation Tool.** Introduces the developer script `scripts/translate-powers.js` that scans all 11 mastery trees (Warden Dragon, Raptor Dragon, Dreadwyrm, Dreadstalker, Doomscribe, Hexbound Harrier, Void Testament, Gale Breaker, Storm Veil, Ashguard, Infernal Bastion) and 4 spell schools (Black Writ, Pact Breach, Split Tempest, Pyre Calculus), runs a bank of 13 regex shape-matchers over every level's `effect.text`, and produces tree-by-tree Markdown reports under `reports/translation/<slug>.md` split into Auto-applied and Needs-review sections with per-level tracing. An Apply mode (`--apply <slug>` / `--apply-all`) is also provided: it uses **ts-morph** for AST-safe insertion of the generated `mechanics: { ... }` block into each level row, preserving surrounding formatting.
- **Matchers currently implemented**: Armor, Evade, SaveDice (Body/Mind/Spirit including "next … Save" phrasing), Regen, TempHP (flat or dice), MovementBonus, IgnoreTerrain, InitiativeD8, rollDice.attack, rollDice.skill, damageRider.flat, damageRider.vsCondition, plus a condition matcher covering Marked / Ignited / Shocked / Frozen / **Hexed**. `applyWhen` and `duration` defaults derive from the power's `category` (passive → `passive-slotted-active`; activeBuff → `activeBuff-active` + `masteryRankRounds`; reaction → `reaction-once-per-round` with per-round usage cap; active/movement → `attack-rider`). Both the new object-shaped `levels: { '1': ... }` mastery form and the legacy array-shaped `levels: [ { level: 1, ... } ]` spell form are supported.
- **Dry-run baseline** (no content written): 490 / 824 level rows auto-propose a structured mechanics block (59% overall, ~63% for mastery trees). Mastery-tree coverage per file ranges from 39% (Dreadwyrm) to 72% (Ashguard); spell schools are lower (12–50%) because their rows typically express only the base damage via `roll.damage` and carry no passive/on-top bonus. Release 3 will drive tree-by-tree review and apply.

### Changed
- **Schema**: `PowerMechanics.condition` now also accepts `'targetHexed'`, and `PowerMechanics.damageRider.vsCondition` accepts `'hexed'` — needed so the Hex-build spell schools (Void Testament / Pact Breach) can express "damage vs. Hexed target" riders structurally.

### Dev
- Added `ts-morph` as a devDependency. It is only loaded by `scripts/translate-powers.js` and is never part of the runtime bundle.

### Notes
- **No power files were modified in this release** — the script only *proposes* mechanics blocks and *reports*. Applying them tree-by-tree happens in Release 3 and is committed per tree.

## [0.4.264] - 2026-04-18

### Added
- **Power Mechanics Engine (Release 1 of 4) — Schema + Aggregator + Roll Registry.** Introduces a structured `mechanics` block on power definitions so that Armor / Evade / Initiative d8 / Regen / TempHP / dice-pool bonuses can be declared once in data and applied automatically, while keeping full transparency via a per-actor breakdown.
  - **New types.** `PowerMechanics` in `src/types/item.d.ts` describes per-rank or power-level defaults: flat `armor`, `evade`, `initiativeD8`, `regen`, `tempHP`, `movementBonus`, `ignoreTerrain`, plus `saveDice` (body/mind/spirit), `rollDice` (attack/skill/damage), `damageRider`, `applyWhen`, `duration`, `usageLimit` and `condition`. `MechanicsBreakdown` + `MechanicsBreakdownEntry` in `src/types/actor.d.ts` capture the aggregator output; `DerivedData` is the container at `actor.system.derived.mechanicsBreakdown`.
  - **Aggregator** (`src/utils/power-mechanics.ts`). `buildActorMechanicsBreakdown(actor)` enumerates every slot-activated passive (`system.passives.slotN.active === true`) and every live `ActiveEffect` flagged `activeBuff`, resolves each power's rank-specific `mechanics` (falling back to the power-level default), and sums numeric contributions into totals plus per-source breakdown arrays.
  - **Wired into `prepareDerivedData`** (`src/documents/actor.ts`). After the existing equipment-driven Armor/Evade/Initiative calculation, the aggregator total is added **on top** (never replacing) and per-source rows are appended to `armorBreakdownRows` / `evadeBreakdownRows` / `initiativeEquipmentRows`. Powers without a `mechanics` block are unaffected — they remain purely descriptive, so this change is strictly additive and backward-safe.
  - **Roll-bonus registry** (`src/dice/roll-handler.ts`). New `rollKind` on `RollOptions` (`attack` / `skill` / `damage` / `saveBody` / `saveMind` / `saveSpirit`). `masteryRoll` now consults `getRollDiceDelta(actor, rollKind)` and adjusts `numDice` accordingly, recording the applied delta in the roll's flavor so players always see *why* the pool changed. Threaded through `quickRoll`, `#onSavingThrowRoll`, and the attack-roll pipeline.
  - **Active Buff snapshot.** `activateActiveBuff` in `src/utils/active-buffs.ts` now stores the source power's resolved `mechanics` on `effect.flags.mastery-system.mechanics`, so the aggregator can read the buff even if the source power is later deleted.
  - **Tests** (`tests/power-mechanics.test.ts`). Covers `resolvePowerMechanics` rank preference + top-level fallback + rank clamping, aggregator summing for armor / evade / saveDice / rollDice / tempHP / initiativeD8 / movementBonus / regen, slot-activated passive collection (active-only, empty-slot skip, wrong-applyWhen rejection), active buff collection (flag-mechanics preferred, item fallback, non-buff and wrong-applyWhen rejection), and `getRollDiceDelta` for every kind.

### Notes
- **No content translation yet.** No existing power carries a `mechanics` block after this release — so in-game behavior is identical to 0.4.263 for every player. Release 2 will add the mass-translation tool, and Release 3 will commit the actual structured data tree-by-tree.
- Option A (explicit mechanics block + aggregator) was chosen over Option B (Foundry `ActiveEffect.changes`). Rationale: slot toggles avoid embedded-document churn, conditional/compound effects would need custom code anyway, and the breakdown list gives players a visible audit trail of every bonus — addressing the common complaint that stat changes in other systems happen invisibly.

## [0.4.263] - 2026-04-18

### Fixed
- **Echo buttons disabled during Character Creation.** `#lockSheetForCreation` in `src/sheets/character-sheet.ts` pauschal disables every button that is not on an explicit allow-list while creation is incomplete. The Echo buttons (`.choose-echo-btn`, `.add-echo-card-btn`, `.echo-card-use-btn`) were missing from both the `:not(...)` skip list and the subsequent re-enable list, so they rendered with `disabled=""` and could not be clicked. All three are now whitelisted and stay interactive during creation — users can choose their Echo as intended.

## [0.4.262] - 2026-04-18

### Fixed
- **Choose Echo button not usable for existing characters.** The `choose-echo-btn` was wrapped in `{{#unless creationComplete}}` and therefore hidden on any character where `system.creation.complete` was not explicitly `false` (the default for pre-existing actors). The button is now always rendered; its label switches dynamically between **Choose Echo** (no Echo set) and **Change Echo** (Echo already set), so characters can pick or swap their Echo at any time.

### Changed
- **Biography tab merged into the Echo tab and removed.** Blood Color, Concept, Appearance and Notes now live at the bottom of the Echo tab (after Echo Notes). The top-level **Bio** tab entry and its container have been deleted. No data migration — `system.bloodColor`, `system.bio.concept`, `system.bio.appearance`, `system.bio.notes` paths are unchanged.
- **Echo tab repositioned between Attributes and Skills.** The tab was previously at the very front which felt disconnected; it now sits as a second tab, keeping Attributes as the landing view.
- `src/sheets/character-sheet.ts`: `initial` reverted to `attributes` (was `echo` in 0.4.261).

### Notes
- No data model changes. Pure UI/template refactor plus the visibility fix for the Echo button.

## [0.4.261] - 2026-04-18

### Changed
- **Echo now has its own top-level tab** on the character sheet, placed first (before Attributes) — Echo is treated like an ancestry/race, so it opens by default when a sheet is displayed.
- The Echo creation step (`Choose Echo` button + status badge) was moved out of the Powers tab and into the new Echo tab. The Powers tab is now strictly about power selection.
- The Echo Deck block (tagline, creature type/size/speed, Core Traits with daily uses, Card slots incl. `Add Card` and `Use` buttons) was moved out of the Biography tab and into the new Echo tab.
- The former freetext Echo field (`system.bio.echo`, HTML editor) was moved out of the Biography tab and relabeled to **Echo Notes** inside the new Echo tab. The underlying data path is unchanged — existing content is preserved without migration.
- `src/sheets/character-sheet.ts`: tab config `initial` changed from `attributes` to `echo`; `scrollY` extended with `.echo`.

### Notes
- No data model changes (`actor.system.echo.*` and `system.bio.echo` paths remain identical). Pure UI/template refactor — all existing listeners (`.choose-echo-btn`, `.add-echo-card-btn`, `.echo-card-use-btn`) continue to work against the relocated DOM.
- No impact on the Dragonborn power gating (`requiresEcho`) — `actor.system.echo.key` is untouched.

## [0.4.260] - 2026-04-18

### Changed
- **Character Creation — Skill Points raised from 16 to 40.** Newly created characters now distribute 40 skill points (subject to the existing `MAX_SKILL_AT_CREATION = 4` cap per skill). Updated in `src/utils/constants.ts` (`CREATION.SKILL_POINTS`), the runtime `CONFIG.MASTERY.creation.skillPoints` default in `src/module.ts`, and the fallback defaults in `src/sheets/character-sheet.ts`. Test `tests/constants.test.ts` updated accordingly.

## [0.4.259] - 2026-04-18

### Added
- **New Mastery Tree: Warden Dragon** — Dragonborn-exclusive (Tank / Control / Space Holder, Primary Attribute: Might, Primary Specials: Push, Prone; Secondary Axis: Armor / Body Saves)
  - Tree Bonus (Natural Weapons): Claws / Bite / Tail attacks deal 1d8 per 2 Warden Dragon powers learned, up to 4d8 (documented in the file header).
  - 18 Powers total: 4 Actives (Tail Sweep, Earthshaker Stomp, Bulwark Bite, Bodywall Crash), 4 Passives (Dragon Scales, Ancient Bulk, Immovable, Territorial Presence), 4 Reactions (Scale Ward, Guarding Tail, Stand Fast, Interposing Frame), 4 Active Buffs (Fortress Form, Rooted Majesty, Siegeblood, Throne Ground), 2 Movement Powers (Wing Brace, Stonewing Advance).
- **New Mastery Tree: Raptor Dragon** — Dragonborn-exclusive (Skirmisher / Dive Hunter / Pick Pressure, Primary Attribute: Agility, Primary Specials: Mark, Corrode; Secondary: Pull, Penetration)
  - Tree Bonus (Natural Weapons): Claws / Bite / Tail attacks deal 1d8 per 2 Raptor Dragon powers learned, up to 4d8 (documented in the file header).
  - 18 Powers total: 4 Actives (Skyhook Snatch, Rending Chain, Execute, Dive Rend), 4 Passives (Blood Scent, Corrosive Talons, Aerial Predator, Marked for the Kill), 4 Reactions (Bite, Predatory Turn, Wing Slip, Cruel Timing), 4 Active Buffs (Take Flight, Hunter's Focus, Acid Bloodlust, Raptor's Tempo), 2 Movement Powers (Flyby, Dive Drop).
- **New Mastery Tree: Dreadwyrm** — Dragonborn-exclusive (AoE Controller / Supporter / Buffer via Roar, Primary Attribute: Influence, Primary Specials: Mark, Push; fear/command via Mind-Save penalties)
  - Tree Bonus (Natural Weapons): Claws / Bite / Tail attacks deal 1d8 per 2 Dreadwyrm powers learned, up to 4d8 (documented in the file header).
  - 18 Powers total: 4 Actives (Crushing Gaze, Dread Breath, Terrifying Sweep, Commanding Strike), 4 Passives (Draconic Presence, Rule by Fear, Overking's Voice, Aura of Submission), 4 Reactions (Tyrant's Rebuke, Command Denial, Roar of Defiance, Herald's Mark), 4 Active Buffs (Tyrant's Roar, Aura of Command, Nightmare Presence, Hunt Decree), 2 Movement Powers (Wingbeat of Terror, Imperious Advance).

### Changed
- `NewArtifactPowerData` (`src/types/item.d.ts`) now supports an optional `requiresEcho: string[]` field. Powers listing this field are only offered in the Power Picker when the character's Echo key matches one of the listed values.
- `CatalogEntry` and `filterCatalog` (`src/utils/power-catalog.ts`) now support echo-gating via the new `actorEchoKey` filter option. Gated entries are completely hidden from the picker — not just disabled — when the actor does not carry the required Echo. Without an `actorEchoKey`, gated entries are also hidden (safe default for non-character contexts).
- `showPowerCreationDialog` (`src/sheets/character-sheet-power-dialog.ts`) now reads `actor.system.echo.key` and forwards it to the catalog filter, so the three new Dragon trees only appear for characters that chose the **Dragonborn** Echo.
- `src/utils/powers/index.ts` and `src/utils/mastery-trees.ts` now register `Warden Dragon`, `Raptor Dragon`, and `Dreadwyrm` as selectable trees (automatically wired into the unified power catalog).

## [0.4.258] - 2026-04-18

### Added
- **New Mastery Tree: Ashguard** (Frontline Bruiser / Attrition Tank, Primary: Ignite, Secondary Axis: Armor)
  - Tree Bonus: Once per round, when you apply or increase Ignite, gain +1 Armor until the start of your next turn (documented in file header).
  - 18 Powers total: 4 Actives (Cinder Cleave, Ember Bash, Scorch Ring, Siege Cut), 4 Passives (Coal Plate, Burn Tempered, Furnace Heart, Iron Flame), 4 Reactions (Flare Guard, Answering Heat, Step Through Flame, Feed the Furnace), 4 Active Buffs (Forge Shell, Walking Furnace, Combustion Plate, Coals of War), 2 Movement Powers (Ember Stride, Smoke Step).
- **New Mastery Tree: Infernal Bastion** (Frontline Spellcaster / Burn Tank spell tree, Primary: Ignite, Secondary Axis: Armor)
  - Tree Bonus: Once per round, when you apply or increase Ignite, gain +1 Armor until the start of your next turn (documented in file header).
  - 12 Powers total (caster framework — no Actives; damage comes from the Pyre Calculus Spell List): 4 Passives (Arcane Combustion, Flameguard, Ember Focus, Phoenix Mantle), 4 Reactions (Sear Ward, Backdraft, Cinder Shell, Feed the Core), 4 Active Buffs (Combustion Surge, Inferno Core, Flameplate, Phoenix Core).
- **New Spell School: Pyre Calculus — Burn Pressure / Frontline Firecasting** (companion Spell List for Infernal Bastion)
  - 8 Spells: 6 Active Spells (Ember Lance, Flame Fan, Furnace Mark, Bastion Flare, Crown of Cinders, Siege Flame) and 2 Movement Spells (Ash Fold, Backdraft Step).

### Changed
- `src/utils/mastery-trees.ts` now lists `ashguard` and `infernalBastion` as selectable trees.
- `src/utils/spell-schools.ts` now lists `pyreCalculus` as a selectable school.
- `src/utils/powers/index.ts`, `src/utils/spells/index.ts`, and `src/utils/magic-powers.ts` aggregate the three new Ignite-themed content packs so they flow into the unified power catalog and power picker automatically.

## [0.4.257] - 2026-04-18

### Added
- **New Mastery Tree: Gale Breaker** (Skirmisher / Tempo Defender / Shock Support, Primary: Shock, Secondary: Evade)
  - 18 Powers total: 4 Actives (Jolt Cut, Crosswind Hit, Rattle Line, Screen Thrust), 4 Passives (Storm Screen, Late Strikes, Screen Fighter, Sudden Gap), 4 Reactions (Intercept the Angle, Punish the Lag, Carry the Wind, Steady the Line), 4 Active Buffs (Slipstream Order, Rattle Them, Stay Ahead, Safe Current), 2 Movement Powers (Wind Cut, Wash Out).
- **New Mastery Tree: Storm Veil** (Ranged Striker / Control Support spell tree, Primary: Shock, Secondary: Expose)
  - 12 Powers total (caster framework — no Actives; damage comes from the Split Tempest Spell List): 4 Passives (Conductive Focus, Static Reading, Grounding Field, Storm Memory), 4 Reactions (Ride the Flinch, Open the Line, Storm Sidestep, Feedback Window), 4 Active Buffs (Eye of the Storm, Split Second, Strip the Angle, Charged Shell).
- **New Spell School: Split Tempest — Ranged Shock Pressure / Precision Follow-Up** (companion Spell List for Storm Veil)
  - 8 Spells: 6 Active Spells (Storm Needle, Forked Current, Thunderclap Sigil, Split the Stance, Storm Through, White Noise) and 2 Movement Spells (Arc Flit, Aftershock Slip).

### Changed
- `src/utils/mastery-trees.ts` now lists `galeBreaker` and `stormVeil` as selectable trees.
- `src/utils/spell-schools.ts` now lists `splitTempest` as a selectable school.
- `src/utils/powers/index.ts`, `src/utils/spells/index.ts`, and `src/utils/magic-powers.ts` aggregate the three new Shock-themed content packs so they flow into the unified power catalog and power picker automatically.

## [0.4.256] - 2026-04-18

### Added
- **New Mastery Tree: Hexbound Harrier** (Skirmisher / Setup Striker / Anti-Caster Support, Primary: Hex, Secondary: Expose)
  - 18 Powers total: 4 Actives (Witch Mark, Open Rib, Spellbait, Hex Feint), 4 Passives (Carrion Instinct, Crow Cuts, Lean Ward, Witch's Timing), 4 Reactions (Hand It Over, Drag the Sign, Sidestep the Ritual, Spell Window), 4 Active Buffs (Black Pace, Hex Drive, Open Them Up, Pay the Crow), 2 Movement Powers (Witchstep, Black Leave).
- **New Mastery Tree: Void Testament** (Pure Damage / Wardbreaker Caster spell tree, Primary: Hex, Secondary: Penetration)
  - 12 Powers total (caster framework — no Actives; damage comes from the Pact Breach Spell List): 4 Passives (Abyss Index, Breach Doctrine, Black Seal, Feast of the Crack), 4 Reactions (Tighten the Pact, Break the Ward, Abyssal Answer, Read the Fault), 4 Active Buffs (Devil's Ledger, Breach Mandate, Dark Vesting, Open the Gate).
- **New Spell School: Pact Breach — Single-Target Wardbreaker Magic** (companion Spell List for Void Testament)
  - 8 Spells: 6 Active Spells (Pact Spike, Ward Rend, Soul Tithe, Black Audit, Void Collection, Final Breach) and 2 Movement Spells (Rift Skive, Oath Slip).

### Changed
- `src/utils/mastery-trees.ts` now lists `hexboundHarrier` and `voidTestament` as selectable trees.
- `src/utils/spell-schools.ts` now lists `pactBreach` as a selectable school.
- `src/utils/powers/index.ts`, `src/utils/spells/index.ts`, and `src/utils/magic-powers.ts` aggregate the three new content packs so they flow into the unified power catalog and power picker automatically.

## [0.4.255] - 2026-04-18

### Added
- **Echo System (ancestry subsystem, Phases 1–4)** — full implementation of the seven playable Echos from the Player's Guide: Humans, Dwarfs, Elves, Sentinels, Titanborn, Dragonborn, Unbound. All Echo data lives on the Actor under `system.echo.*` — no Item-type bloat, daily reset is a single `actor.update`.
  - **Echo catalog** (`src/utils/echos/`): typed definitions for Core Traits (including `mr-per-rest`, `once-per-rest`, `passive`, `unlock-mr3`, `unlock-mr6`, `unlock-mr6-once` usage kinds), sub-choices (Elves Elemental Lineage, Sentinels Order Protocol), Dragonborn Veiled Form, and a 4-card Echo Deck with 4 skill-based options per card.
  - **Character-creation step**: new "Step 6 — Choose Echo" block in the creation banner with a single-pass dialog (Echo → Sub-choice → Veiled Form → Start Card). `canFinalize` now requires a fully configured Echo plus the existing attribute / skill / disadvantage / power checks.
  - **Echo Deck on the sheet** (Biography tab): shows the chosen Echo, sub-choice, and veiled form; lists Core Traits with `MR / rest` use counters and gating hints for MR-locked abilities; displays selected cards with triggers, 4 options each, "Use" buttons, and an "Add Card" button whenever new slots have been unlocked.
  - **Slot unlocks via Mastery Rank**: 1 card from creation, +1 at MR 2, +1 at MR 4, +1 at MR 6 (cap at 4 = full deck). Handled by `getUnlockedCardSlots` in the catalog.
  - **Safe Haven Rest reset**: `#onSafeHavenRest` now clears `system.echo.cardUses` and re-initialises `system.echo.traitUses` from the Echo's `mr-per-rest` / `once-per-rest` traits based on the current Mastery Rank.
  - **Echo Roll integration**: new `#onEchoRoll` handler posts a narrative chat message (Echo + card + option + description) and opens the standard Skill Roll dialog pre-loaded with the card option's skill. After the roll, the card is marked as used for the day (`system.echo.cardUses[cardId] = true`). Cancellation leaves the card available.
  - **Tests**: `tests/echo-deck.test.ts` — 22 tests covering slot unlocks at MR 1–99, card-use/rest simulation, sub-choice requirements (Elves 4, Sentinels 3, Dragonborn Veiled Form), trait gating (`unlock-mr3`, `unlock-mr6-once`), and that every card option references an existing `SKILLS` key.

### Changed
- **`CharacterData`** (`src/types/actor.d.ts`) gains an optional `echo?: CharacterEchoData` block (`key`, `subChoiceKey`, `veiledFormKey`, `selectedCardIds`, `cardUses`, `traitUses`). `bio.echo` stays as the human-readable name and is auto-filled from the Echo definition when an Echo is chosen.
- **`template.json`** — `actor.character` now seeds an empty `echo` block so every new character has a stable default shape.

## [0.4.254] - 2026-04-18

### Added
- **New Mastery Tree: Dreadstalker** (Pure Damage / Skirmisher Assassin, Primary: Mark, Secondary: Crit)
  - 14 Powers total: 4 Actives (Mark the Prey, Hunter's Slash, Flash Bomb, Death Sentence), 4 Passives (Quickdraw, Bloodhound, Sneak Attack, First Blood), 4 Reactions (Punish the Turn, Opportunist's Lunge, Slip the Counter, Finish the Opening), 4 Active Buffs (Predictable Movement, Killing Rhythm, Cold Start, Dead Sprint), 2 Movement Powers (Predator Step, Fade Through)
- **New Mastery Tree: Doomscribe** (Pure Damage / Execution Caster spell tree, Primary: Mark, Secondary: Crit)
  - 12 Powers total (caster framework — no Actives; damage comes from the Black Writ Spell List): 4 Passives (Death Ledger, Cruel Geometry, First Seal, Execution Logic), 4 Reactions (Seal the Misstep, Hold the Pattern, Punitive Echo, Read the Collapse), 4 Active Buffs (Final Notation, Predicted Ruin, Cold Sequence, No Escape Clause)
- **New Spell School: Black Writ — School of Ink & Execution** (companion Spell List for Doomscribe)
  - 8 Spells: 6 Active Spells (Brand of Ending, Cut the Thread, Grave Equation, Closed Circle, Write the Wound, Last Sentence) and 2 Movement Spells (Inkstep, Margin Slip)
- **New Special Effects** added to `ALL_SPECIAL_EFFECTS`: `sundered`, `pull`, `knockback`, `autofire`, `split-attack`, `extra-attack`; plus explicit entries for `corrode`, `weaken`, `hex`, `frightened`, `regeneration`, `soulburn`, `immovable`, `stun`, `dispel-magic`

### Changed
- **Special Effects SRD refresh** — `src/utils/special-effects.ts` rewritten to match the published SRD behavioural model:
  - `EffectCategory` now uses `diminishing` / `timed` / `untilUsed` / `instant` / `support` / `multiAttack` (was `physical` / `mental` / `damage` / `support`)
  - Every effect carries SRD-aligned description, duration, stacking, removal, Save type, Remove Action, dispellability, pricing formula, and (for Diminishing) `startPP`
  - Existing effects updated: `bleeding`, `freeze`, `poisoned`, `expose`, `mark`, `cleanse`, `stunned`, `blinded`, `prone`, `crit`, `brace`, `bulwark`, `precision`, `smite`, `penetration`, `brutal-impact`, `push`
  - Grouping exports replaced: `DIMINISHING_EFFECTS` / `TIMED_EFFECTS` / `UNTIL_USED_EFFECTS` / `INSTANT_EFFECTS` / `SUPPORT_EFFECTS` / `MULTI_ATTACK_EFFECTS`
- **Utility category retired system-wide**
  - `PowerCategory` reduced to `'active' | 'activeBuff' | 'reaction' | 'passive' | 'movement'`; `PowerActionCost` no longer allows `'utility'`
  - `CATEGORY_ORDER` / `CATEGORY_LABELS` / `CREATION_POWER_REQUIREMENTS` in `power-catalog.ts` now have 5 categories; character creation requires exactly **7 Powers** (2 Active, 1 Active Buff, 1 Movement, 1 Reaction, 2 Passive)
  - Character sheet Utility shortcut button removed; creation banner text updated to 7 powers
  - Legacy items with `powerType: 'utility'` are auto-mapped to `active` at runtime via `mapLegacyPowerType()` — existing actor sheets keep working
- **Power Picker contents reduced to new content only**
  - `TREE_POWER_MAP` (`powers/index.ts`) exposes only Dreadstalker and Doomscribe; all previous trees are kept on disk but no longer selectable
  - `ALL_MAGIC_POWERS` (`magic-powers.ts`) and `SPELL_SCHOOLS` (`spell-schools.ts`) expose only Black Writ; Pyromancy / Malefic Arts / Old Pact / Thorn & Whisper / Breach & Break / Aegis & Benedictions / Bound Mind remain on disk for existing character items, but no longer appear in the picker

### Removed
- **Utility power category** (system-wide; `utility` shortcut, `utility` slot in character creation, `utility` in `PowerCategory` / `PowerActionCost`)
- **Deprecated Special Effects** no longer listed in the SRD: `torment`, `curse`, `disoriented`, `charmed`, `grappled`

### Files Changed
- `src/utils/special-effects.ts` — full rewrite to SRD behavioural model
- `src/utils/power-catalog.ts` — 5-category order / labels / 7-slot requirements; legacy `'utility'` maps to `'active'`
- `src/types/item.d.ts` — `PowerCategory` / `PowerActionCost` no longer include `'utility'`
- `src/utils/powers/index.ts` — active trees reduced to Dreadstalker + Doomscribe (old imports commented as deprecated)
- `src/utils/magic-powers.ts` — active schools reduced to Black Writ (old imports commented as deprecated)
- `src/utils/spell-schools.ts` — `SPELL_SCHOOLS` reduced to `blackWrit`
- `src/utils/powers/dreadstalker.ts` *(new)* — full Dreadstalker Tree
- `src/utils/powers/doomscribe.ts` *(new)* — full Doomscribe Tree
- `src/utils/spells/black-writ.ts` *(new)* — full Black Writ Spell List
- `src/sheets/character-sheet.ts` — per-category counters updated to 5 categories, legacy `utility` powerType collapsed to `active`
- `src/sheets/character-sheet-power-dialog.ts` — same
- `src/utils/power-migration.ts` / `src/utils/power-definition-migration.ts` — legacy `'utility'` folded into `'active'` on convert
- `templates/actor/character-sheet.hbs` — Utility shortcut button removed, creation banner text updated to 7 powers

## [0.4.253] - 2026-04-18

### Changed
- **Power Picker: simplified filter UI**
  - Removed the free-text search input (was misleading and rarely helpful)
  - Removed the Tag dropdown; replaced by a simple **"Spell only"** checkbox (uses the `spell` tag under the hood)
  - Category dropdown, Spell checkbox and Special dropdown are now **always visible** regardless of the selected category
  - Special dropdown now lists **all** special keys found across the entire catalog (not just Active powers), with pretty labels from `ALL_SPECIAL_EFFECTS`
  - No data-schema changes: filtering continues to use existing `category`, `tags` and `levels.*.specials` fields

### Files Changed
- `src/sheets/character-sheet-power-dialog.ts` – rebuilt filter bar (Category + Spell checkbox + Special), removed search and tag handling
- `src/utils/power-catalog.ts` – added `getAllSpecialOptions()`; shared helper `collectSpecialOptions(predicate)`
- `styles/character-sheet.css` – styling for the new Spell checkbox row inside the filter grid

## [0.4.252] - 2026-04-18

### Changed
- **Character Creation: Category-based power requirements**
  - New creation slots (8 powers total, all fixed at Rank 1):
    - 2 Active, 1 Active Buff, 1 Movement, 1 Reaction, 2 Passive, 1 Utility
  - Unified Add-Power dialog merges Mastery Trees and Spell Schools into one filterable list
  - New filters: Category, Tag (e.g. `spell`) and Special (Ignite, Freeze, Shock, Penetration, ...) – tag/special filters appear only when Category = Active
  - Free-text search across power name and source (tree/school)
  - Category shortcut buttons on the character sheet pre-select the filter
  - Rank is locked to 1 during creation (rank selector hidden on power cards)
  - Per-category progress display in the creation banner (e.g. `Active: 1 / 2`)
  - Finalize-check validates exact per-category counts instead of total/Rank-2 rules
  - No migration: applies to newly created characters only

### Files Changed
- `src/utils/power-catalog.ts` (new) – unified catalog, filter helpers, creation requirements
- `src/sheets/character-sheet-power-dialog.ts` – rebuilt dialog with category/tag/special filters
- `src/sheets/character-sheet.ts` – per-category creation counts, shortcut button routing, finalize validation
- `templates/actor/character-sheet.hbs` – single Add-Power button + category shortcuts, per-category status display
- `styles/character-sheet.css` – styling for filter grid, search input, static rank display

## [0.4.78] - 2025-01-XX

### Changed
- **XP System: Unified Single Currency with History Tracking**
  - Replaced dual-currency system (Attribute XP + Mastery XP) with single unified XP currency
  - Added comprehensive XP tracking: `totalEarned`, `totalSpent`, `spentAttributes`
  - Implemented 50% attribute spend cap enforcement (based on total XP earned)
  - Added XP history tracking (last 200 entries, auto-truncated)
  - History entries include: timestamp, user, kind (grant/spend/adjust), category, amount, details, before/after states
  - Updated all character sheet UI to show single "XP" instead of "AP/MP"
  - Fixed skill XP cost calculation to match rulebook: `newRank * 2` (was `currentValue`)
  - Added History dialog in GM/Admin XP Management UI showing last 50 entries
  - All XP spending (attributes, skills, powers) now tracked in unified history
  - Backward compatible: gracefully handles missing XP fields on older actors

### Files Changed
- `src/types/actor.d.ts` - Added XP data model types
- `src/sheets/character-sheet.ts` - Unified XP usage, history tracking, 50% cap enforcement
- `templates/actor/character-sheet.hbs` - Updated UI to show single XP
- `src/module.ts` - Updated inline XP Management UI
- `src/settings/xp-management.ts` - Updated XP Management Settings app
- `templates/settings/xp-management.hbs` - Updated XP Management template

## [0.4.22] - 2025-01-XX

### Fixed
- **Artifact System: Restored Missing UI Elements**
  - Fixed missing "New Artifact" button in Item Directory header
  - Fixed missing diamond symbols (💎) on artifact folders
  - Combined duplicate `renderItemDirectory` hooks into single unified hook
  - Improved HTML element selection for Foundry v13 compatibility
  - Both features now work correctly in the same hook execution

## [0.4.21] - 2025-01-XX

### Updated
- **Documentation: Enhanced Power Structure Examples**
  - Added comprehensive AoE examples with different shapes (cone, line, burst) in `docs/item-structure-examples.json`
  - Added `note` fields to all AoE examples for consistency
  - New power examples: "Eisstoß" (cone AoE), "Blitzlinie" (line AoE), "Giftwolke" (burst AoE with duration)
  - All examples now demonstrate complete AoE radius and duration patterns

## [0.4.20] - 2025-01-XX

### Added
- **Power System Schema Update: New Embedded Power Structure**
  - Updated `EmbeddedPowerData` interface to support per-level power data (Levels 1-4)
  - New schema includes: `id`, `name`, `category`, `tags`, `cost`, `trigger`, `levels` (Record<"1"|"2"|"3"|"4", PowerLevelRow>)
  - Each `PowerLevelRow` contains: `type`, `range` (RangeSpec | null), `aoe` (AoeSpec | null), `duration` (DurationSpec), `effect` (EffectSpec with optional dice), `specials` (Array<{key, rank?, note?}>)
  - No damage type arrays - uses `effect.dice` (optional string) instead
  - Supports table columns: Level, Type, Range, AoE, Duration, Effect, Special (per level)

### Changed
- **Power Migration: Backwards Compatibility**
  - Updated `migrateArtifactPower()` to convert old power structure to new schema
  - Old powers with `powerType`, `roll.damage`, etc. are automatically migrated
  - Migration runs in `MasteryItem.prepareArtifactData()` during item data preparation
  - Ensures all 4 levels exist and uses `null` instead of `undefined` for optional fields
  - `parseAoe()` now returns `AoeSpec | null` with correct schema (`shape`, `m`, `note`)

### Added
- **Power Validation: Schema Enforcement**
  - Created `src/utils/power-validation.ts` with validation helpers:
    - `validateNoDamageTypes()` - ensures no `damageTypes` or `damage[]` fields exist
    - `validateChargedPower()` - ensures charged powers have `cost.charges >= 1`
    - `validatePower()` - validates overall power structure

### Added
- **Artifact Sheet V2: Power Editor UI**
  - Created `ArtifactSheetV2` using ApplicationV2 + HandlebarsApplicationMixin (Foundry v13)
  - New "Powers" tab with Add/Duplicate/Delete functionality
  - Expandable power editors with full level table (Levels 1-4)
  - Columns: Level, Type, Range, AoE, Duration, Effect (text + optional dice), Specials
  - GM-only editing (players can view but not edit)
  - Form handling with debounced updates for better performance
  - Registered as default sheet for artifact items

### Updated
- **Documentation: Power Structure Examples**
  - Updated `docs/item-structure-examples.json` with new power structure examples:
    - "Blitzschlag" - active power with AoE radius (5-15m) and dice damage
    - "Schutzschild" - activeBuff with duration (5 rounds) and defense bonus
    - "Feuersturm" - active power with AoE radius (10-25m) and duration (3-6 rounds)
  - All examples show complete level 1-4 progression

## [0.2.95] - 2025-01-XX

### Fixed
- **Spell Selection Dialog: Magic Powers Integration**
  - Fixed 404 error when loading spells in the "Add Spell" dialog
  - Updated `magic-powers.ts` to import and convert all spells from spell schools
  - Converted `SpellDefinition` to `PowerDefinition` format for compatibility
  - Fixed school name mapping for "School of the Bound Mind"
  - All 38 spells are now available for selection in the character sheet

## [0.2.94] - 2025-01-XX

### Added
- **Spell Schools: Complete Implementation**
  - Created TypeScript structure for all Mastery Spell Schools
  - Implemented 7 spell schools with all spells:
    - **Pyromancy** (6 spells): Firebolt, Flame Weapon, Firewall, Blazing Burst, Scorching Ray, Blazing Speed
    - **Malefic Arts** (7 spells): Eldritch Bolt, Blight Surge, Soul Drain, Agony Lash, Maddening Whisper, Void Maw, Rift Step
    - **Old Pact** (8 spells): Entangle, Healing Pulse, Lightning of the Old Sky, Call Storm, Shapechange, Barkskin, Whispering Woods, Moonbeam
    - **Thorn & Whisper** (4 spells): Beguiling Glance, Nightshade Cloud, Serpent's Kiss, Ivy Lash
    - **Breach & Break** (4 spells): Arcane Pierce, Fang of Daggers, Call of Force, Force Hammer
    - **Aegis & Benedictions** (5 spells): Aid, Bless, Beacon of Grace, Feather Fall, Wings of Faith
    - **School of the Bound Mind** (4 spells): Telekinetic Manipulation, Telepathic Link, Veil of Invisibility, Phantasmic Reflection
  - Each spell includes 4 levels with complete details (Range, AoE, Duration, Effect, Special, Raises)
  - Added spell school bonuses and requirements to spell-schools.ts
  - Structure mirrors Mastery Trees and Powers for consistency

## [0.2.93] - 2025-01-XX

### Changed
- **Simplified Skill Spend UI: Single "Turn it into a success" Button**
  - Replaced multiple skill spend buttons (Spend 2, Spend 4, All-in) with a single button
  - Button shows exact skill points needed: "Turn it into a success (X Skill Points)"
  - Automatically calculates required points rounded up to next MR step (MR 2 = 2-step increments, MR 3 = 3-step increments, etc.)
  - Button only appears when spending can turn a failure into a success
  - Cleaner, more intuitive interface

## [0.2.92] - 2025-01-XX

### Changed
- **Skill Spend Panel: Conditional Display**
  - Skill Spend Panel in chat messages only shows when All-in can still make the roll succeed
  - If remaining pool is insufficient to reach target TN, panel is hidden
  - Prevents showing spend options when success is impossible

### Removed
- **Modal Skill Spending Dialog**
  - Removed modal dialog that appeared after failed skill rolls
  - All skill point spending now happens directly in chat via buttons
  - Cleaner UX without interrupting popups

## [0.2.91] - 2025-01-XX

### Changed
- **Skill Roll Dialog: Enhanced Options**
  - Skill rolls now open a comprehensive dialog before rolling
  - Attribute selection: Dropdown when skill has multiple attributes, auto-selected for single attribute
  - Base Target Number: MR-scaled difficulties (Trivial/Easy/Standard/Challenging/Hard/Very Hard/Heroic) plus Custom option
  - Raises input: Set raises (0..n) with live Final-TN display (Final-TN = Base-TN + Raises×4)
  - Dicepool correctly uses selected attribute value (not hardcoded)

- **Skill Point Spending: Post-Roll Dialog**
  - When a skill roll fails, a "Spend Skill Points" dialog automatically opens
  - Shows available pool, MR step size, and missing points to succeed
  - Step buttons for spending in MR increments (MR, 2MR, 3MR, ...)
  - All-in button to spend remaining pool (even if < MR or not multiple of MR)
  - Validates spending rules: minimum MR, multiples of MR (except All-in)
  - Skill points are persistently tracked in `system.skillsSpent[skillKey]`

- **Followup Chat Messages**
  - After spending skill points, a followup chat message shows:
    - Skill name, attribute used, Base-TN, Raises, Final-TN
    - Rolled total, skill points spent, final total
    - Success/Failure result and raises achieved

### Fixed
- Skill rolls now correctly use the selected attribute's value for dicepool size
- Multi-attribute skills properly show attribute selection dialog

## [0.2.90] - 2025-01-XX

### Added
- **Consumable Skill Points System**
  - Skills are now consumable resources (Pool = Skill Rating)
  - Skill Points can be spent AFTER rolling (post-roll decision)
  - Spending rules: minimum MR, then in steps of MR (MR, 2MR, 3MR, ...)
  - All-in option: spend entire remaining pool (even if < MR or not multiple of MR)
  - Only 1 skill per roll
  - All Skill Points refresh after "Safe Haven Rest" button click
  - Added `skillsSpent` data model to track consumed skill points per skill
  - Migration automatically initializes `skillsSpent` for all existing characters

- **Character Sheet: Skill Pool Display**
  - Shows "Pool: X/Y" next to each skill (remaining/total)
  - Safe Haven Rest button in Skills tab to restore all skill points
  - Visual feedback for remaining skill points

- **Chat: Skill Spend UI**
  - Skill rolls show "Spend Skill Points" panel in chat
  - Buttons for spending in MR steps (MR, 2MR, 3MR, ...)
  - All-in button to spend remaining pool
  - Real-time pool display updates
  - Final result = Sum of kept dice + spent Skill Points + base modifier

### Changed
- **Skill Rolls: Removed Auto-Add**
  - Skill Rating no longer automatically added to rolls
  - Skills must be spent manually after seeing the roll result
  - Attribute selection dialog for skills with multiple attributes

- **Initiative Calculation**
  - Removed permanent initiative bonuses from Martial Skills
  - Initiative = Agility + Wits (no longer includes Combat Reflexes)
  - Martial Skills cannot permanently increase Initiative/Attack/Evade

- **Skill Attribute Mappings**
  - Empathy: now uses `['wits', 'influence']` (was `['wits', 'resolve']`)

### Technical
- Added `skill-spend-handler.ts` for chat message click handling
- Extended `RollOptions` interface with `skillKey`, `isSkillRoll`, `baseModifier`
- Updated `sendRollToChat` to include skill spend UI
- Migration hook ensures all characters have `skillsSpent` initialized

## [0.2.84] - 2025-01-XX

### Added
- **Divine Clash Overlay: Group Selection Dropdown**
  - Added dropdown menu below character overlays for group selection
  - Options: "Solo" or "Join: <Character Name>" for each other PC on the scene
  - Only interactive for token owners or GM
  - Saves selection to token flag `mastery-system.divineClashParticipation`
  - Position updates automatically on canvas pan/zoom and token refresh
  - Dropdown positioned centered below all three zones (Pool, Attack, Defense)

- **Divine Clash Overlay: Vitality Stones Zone**
  - Added Vitality zone left of Pool zone for both NPCs and Characters
  - Character Vitality Stones: Read from `system.stones.vitality` with +1 bonus (if vitality=1, displays 2)
  - NPC Vitality Stones: New "Vitality" field in Divine Combat panel of NPC sheet
  - Vitality zone only appears when stones are present
  - Orange/yellow color scheme (0xFFAA00) to distinguish from other zones
  - Layout automatically adjusts when vitality stones are present

### Changed
- **Divine Clash Overlay: Improved Character Overlay Spacing**
  - Fixed spacing calculation to account for total overlay width (Vitality + Pool + Attack + Defense)
  - Increased spacing between character overlays for better visibility
  - Character name labels positioned at left edge of overlay

## [0.2.83] - 2025-01-XX

### Added
- **NPC Sheet: Divine Combat Configuration**
  - Added "Divine Combat" panel to NPC sheets with four configurable fields:
    - **Starting Pool**: Initial number of stones in the pool
    - **Regeneration**: Stones regenerated per round
    - **Basis Attack**: Base attack value for Divine Combat
    - **Basis Defense**: Base defense value for Divine Combat
  - Available for both normal NPCs and boss phases
  - Values will be used when NPCs are targeted in Divine Combat encounters
  - Styled consistently with existing combat panels

## [0.2.82] - 2025-01-XX

### Fixed
- **Divine Clash: Fixed drawing validation error (second attempt)**
  - Changed `fillType` from 0 (no fill) to 1 (solid fill) to satisfy Foundry validation
  - Added very transparent fill (alpha: 0.1) with matching stroke color
  - Drawings now have both visible fill and visible stroke, passing validation
  - Fill is barely visible (10% opacity) so it doesn't interfere with gameplay

## [0.2.81] - 2025-01-XX

### Added
- **Divine Clash: Automatic drawing rectangles around stone areas**
  - **New feature**: System now automatically creates drawing rectangles around Power Stones and Vitality Stone
  - Green rectangle around Power Stones (all stones in a row)
  - Red rectangle around Vitality Stone
  - Rectangles are placed below tokens (z: 100) and are fully visible
  - Rectangles can be manually moved/resized/deleted if needed
  - Helps players identify stone placement areas visually

### Fixed
- **Divine Clash: Fixed drawing validation error**
  - Fixed "Drawings must have visible text, a visible fill, or a visible line" error
  - Increased stroke width from 2 to 4 pixels
  - Set stroke alpha to 1.0 (fully visible) instead of 0.6
  - Set text alpha to 0 (no text) to avoid validation issues

## [0.2.80] - 2025-01-XX

### Changed
- **Divine Clash: Simplified token placement workflow**
  - **Major change**: Removed automatic scene switching - user must manually switch to Divine Clash scene
  - **Major change**: Removed automatic player token creation - user must place character tokens manually
  - System now only generates stone tokens for selected character tokens on the current scene
  - Stone tokens are placed relative to existing player token positions:
    - Vitality Stone: 1.5 grid units to the right of player token
    - Power Stones: In a row 2 grid units in front of player token, spaced 1.2 grid units apart
  - All other tokens on the scene remain unchanged
  - Simplified code by removing ~200 lines of scene switching logic
  - Improved flexibility: GM has full control over token placement

## [0.2.78] - 2025-01-XX

### Fixed
- **Divine Clash: Set token texture.src explicitly when creating tokens**
  - **Critical fix**: Token `texture.src` is now explicitly set to the actor's image when creating tokens
  - This ensures tokens display the correct image from their parent actor, not placeholder images
  - Images are taken from `actor.img` or `actor.prototypeToken.texture.src`
  - Added debug logging to show which image is used for each token

## [0.2.77] - 2025-01-XX

### Fixed
- **Divine Clash: Fix placeholder images on stone tokens**
  - **Critical fix**: Stone actor images are now taken from settings when copying, not from the base actor
  - This prevents placeholder images from being copied from base actors to stone tokens
  - Images are now properly set from `divineClashPowerStoneImg` and `divineClashVitalityStoneImg` settings
  - Added debug logging to show image selection process

## [0.2.76] - 2025-01-XX

### Fixed
- **Divine Clash: Preserve token selection across scene switch**
  - **Critical fix**: Token selection is now saved BEFORE scene switch (selection is lost when scene changes in Foundry VTT)
  - Added extensive debug logging to track token/actor selection throughout the process
  - Now uses saved actors from before scene switch, combined with any newly selected tokens after switch
  - Prevents "Please select at least one character token" error when tokens were selected before clicking Divine Clash Start

## [0.2.75] - 2025-01-XX

### Added
- **Divine Clash: Token placement on scene**
  - **New feature**: Tokens are now automatically placed on the Divine Clash scene
    - Player token placed in center position
    - Vitality Stone token placed to the right of player (1.5 grid units)
    - Power Stone tokens placed in a row in front of player (2 grid units up, spaced 1.2 grid units apart)
  - Multiple players are spread horizontally across the scene (3 grid units spacing)
  - All tokens are linked to their actors (`actorLink: true`)
  - Tokens have proper flags for Divine Clash tracking

## [0.2.74] - 2025-01-XX

### Fixed
- **Divine Clash: Improved scene switching with multiple fallback methods**
  - **Scene switching**: Reordered methods and added direct DOM click as last resort
    - Method 1: `ui.nav.activateScene()` (now first, most reliable)
    - Method 2: `ui.nav.scene.view()` (alternative navigation method)
    - Method 3: `game.scenes.view()` (fallback)
    - Method 4: `scene.activate()` (fallback)
    - Method 5: Direct DOM click on scene navigation element (last resort)
  - All methods now use `await` to ensure they complete before checking
  - Added logging for each method attempt

## [0.2.73] - 2025-01-XX

### Fixed
- **Divine Clash: Fixed actor folder assignment and improved scene switching**
  - **Actor folder fix**: Fixed critical bug where actors were created with Folder objects instead of folder IDs
    - Now properly handles both string IDs and Folder objects when checking actor folders
    - Fixed folder comparison to extract ID from Folder objects: `typeof folder === 'string' ? folder : folder?.id`
    - This fixes the issue where actors were never found because folder comparison failed
  - **Scene switching**: Added `ui.nav.activateScene()` as Method 3 (most reliable)
    - Scene switching now tries: `game.scenes.view()` → `ui.webrtc.viewScene()` → `ui.nav.activateScene()` → `scene.activate()`

## [0.2.72] - 2025-01-XX

### Fixed
- **Divine Clash: Try all scene switching methods and enhanced error reporting**
  - **Scene switching**: Now tries all available methods in sequence:
    - Method 1: `game.scenes.view()` (if available)
    - Method 2: `ui.webrtc.viewScene()` (if available)
    - Method 3: `scene.activate()` (fallback)
  - Enhanced error logging shows which methods are available and which failed
  - Better error messages showing expected vs actual scene IDs

## [0.2.71] - 2025-01-XX

### Fixed
- **Divine Clash: Improved scene switching and actor detection debugging**
  - **Scene switching**: Now uses `game.scenes.view()` as primary method (most reliable)
    - Increased polling time from 2 seconds to 3 seconds
    - Better error logging if scene doesn't switch
  - **Actor detection**: Enhanced debugging to identify why actors aren't found
    - Added folder contents check via `folder.contents` property
    - Added type checking for folder IDs (string vs number mismatch detection)
    - Added verification that created actors have the correct folder assigned
    - Added warning if no actors are found in the expected folder

## [0.2.70] - 2025-01-XX

### Fixed
- **Divine Clash: Fixed scene switching and actor detection**
  - **Scene switching**: Changed from simple `activate()` to polling method that waits for scene to actually switch
    - Uses `ui.webrtc.viewScene()` if available (more reliable)
    - Polls every 100ms for up to 2 seconds to verify scene switch
    - Falls back to `game.scenes.view()` if initial method fails
  - **Actor detection**: Added folder verification and actor collection verification after creation
    - Verifies created actors are immediately available in the collection
    - Added detailed logging for folder lookup to debug why actors aren't found
    - Logs all actors in the target folder before searching

## [0.2.69] - 2025-01-XX

### Fixed
- **Divine Clash: Enhanced debugging for duplicate detection and scene switching**
  - Added detailed logging for all actors in the target folder to debug why existing actors aren't found
  - Added more detailed scene switching logs with before/after comparison
  - Increased scene activation wait time from 500ms to 1000ms
  - Added warning if scene doesn't switch after activation
- **Version display**: Made version number more prominent in console logs with a boxed display

## [0.2.68] - 2025-01-XX

### Fixed
- **Divine Clash: Fixed Collection access**: Fixed bug where `game.actors`, `game.folders`, and `game.scenes` were accessed as arrays instead of Collections
  - Changed all Collection accesses to use `Array.from(collection.values())` to properly convert Foundry VTT Collections to arrays
  - This fixes the issue where duplicate stone actors were created because existing actors couldn't be found
  - Scene switching should now work correctly

## [0.2.67] - 2025-01-XX

### Fixed
- **Divine Clash: Enhanced debug logging**: Added extensive debug logs for scene switching and duplicate prevention
  - Added detailed scene search logging (by ID and name)
  - Added scene activation verification with wait time
  - Added comparison logging for duplicate actor detection
  - Improved error handling for scene switching

## [0.2.66] - 2025-01-XX

### Fixed
- **Divine Clash: Prevent duplicate stone actors**: Fixed issue where stone actors were added multiple times when starting Divine Clash repeatedly
  - Now checks if enough actors already exist before creating new ones
  - If enough actors exist, reuses them instead of creating duplicates
  - Added scene switching when starting Divine Clash (switches to configured Divine Clash scene)

## [0.2.65] - 2025-01-XX

### Fixed
- **Divine Clash: Added extensive debug logging**: Added detailed debug logs to track folder creation and actor copying
  - Added debug logs to `processPlayerActor` to track actor processing
  - Added debug logs to `ensureStonesFolderForActor` to track folder creation
  - Added debug logs to `copyStoneActor` to track actor copying
  - Fixed TypeScript compilation errors for deprecated functions

## [0.2.64] - 2025-01-XX

### Fixed
- **Divine Clash: Removed all token rendering**: Completely removed token creation logic
  - Added debug logs to confirm new version is running
  - Ensured only actor structure is created, no tokens
  - Fixed folder creation to work correctly

## [0.2.63] - 2025-01-XX

### Changed
- **Divine Clash: Complete Redesign - Actor Structure Only**: Completely rewrote Divine Clash start function
  - No longer renders tokens or creates scene elements
  - Only creates actor structure in the Actors sidebar
  - Identifies player actors from selected tokens
  - Checks `system.stones` for each player actor
  - Creates folder structure: Actor → "Stones for Actor Name" (one level deeper than actor)
  - Copies configured base Power and Vitality Stone actors into the folder
  - Number of copies matches the stone count from `system.stones`
  - Reuses existing stone actors if already present
  - Clean, simple implementation focused on actor organization

## [0.2.62] - 2025-01-XX

### Fixed
- **Divine Clash: Stone Reuse**: Prevent duplicate stone actors and tokens when starting Divine Clash multiple times
  - Stone actors are now reused if they already exist in the player's folder
  - Stone tokens are now reused if they already exist on the scene for the same actors
  - Only missing actors/tokens are created, preventing duplicates
  - Orphaned tokens (without matching actors) are automatically cleaned up
  - Added detailed logging for reuse vs creation of stones

## [0.2.61] - 2025-01-XX

### Fixed
- **Divine Clash: Folder Creation**: Fixed folder not being created when character has 0 stones
  - Folder is now always created for each player, even if no stones need to be spawned
  - Added extensive debug logging for folder creation process
  - Folder creation happens before stone spawning, ensuring folder exists

## [0.2.60] - 2025-01-XX

### Changed
- **Divine Clash: Stone Token Creation**: Complete redesign of stone token system
  - Each player now gets a dedicated folder: "Divine Clash - [Player Name]"
  - Individual stone actors are created (one per stone needed) as proper NPC actors
  - Tokens are now created with `actorLink: true` (linked to individual stone actors)
  - Each stone actor can have its own image configured
  - No more placeholder images - stones use their actor images directly
  - Cleanup function now removes folders and all stone actors on reset

### Fixed
- **Divine Clash: Placeholder Images**: Fixed by using proper linked actors
  - Tokens are now properly linked to their stone actors
  - Images come directly from the actor, not from token data
  - Each stone is a real NPC actor that can be edited and configured

## [0.2.59] - 2025-01-XX

### Changed
- **Divine Clash: Stone Calculation**: Changed to use `system.stones` instead of `system.stonePools`
  - Power Stones now calculated as `stones.current - stones.vitality` (or `stones.total - stones.vitality`)
  - Vitality Stones now use `stones.vitality` directly
  - Falls back to old `stonePools` system for backwards compatibility
  - Better alignment with the actual stone system used in character sheets

## [0.2.58] - 2025-01-XX

### Fixed
- **Divine Clash: Scene Switching**: Fixed scene not switching when starting Divine Clash
  - Scene now switches even when only enemy token is selected (shows warning but still switches)
  - Scene is retrieved before token validation, ensuring scene switch happens
  - Improved error handling and guard logic

## [0.2.57] - 2025-01-XX

### Fixed
- **Divine Clash: Placeholder Images**: Fixed placeholder images still being displayed on stone tokens
  - Added explicit image update after token creation to ensure correct image is used
  - Token image is now verified and corrected if Foundry uses actor image instead
  - Logs show image source and any corrections made
- **Divine Clash: Multiple Simultaneous Calls**: Prevented duplicate Divine Clash start calls
  - Added guard variable to prevent multiple simultaneous executions
  - Prevents token duplication and performance issues

### Changed
- **Divine Clash: Image Handling**: Improved token image handling
  - Token image is now explicitly updated after creation if it doesn't match expected image
  - Better logging for image selection and correction process

## [0.2.56] - 2025-01-XX

### Fixed
- **Divine Clash: Power Stone Count**: Fixed incorrect stone count calculation
  - Changed from using `available` (max - sustained) to `current` value
  - Now correctly spawns only the actual stones the character has, not theoretical capacity
- **Divine Clash: Duplicate Stones**: Fixed duplicate stone tokens being spawned
  - Added cleanup function to remove existing stones for a seat before spawning new ones
  - Prevents accumulation of stones when Divine Clash is started multiple times
- **Divine Clash: Stone Image Priority**: Fixed placeholder images being used instead of settings image
  - Settings image now always takes precedence if configured
  - Added extensive debug logging for image selection process
  - Logs all image sources (settings, actor, default) and decision process
  - Helps diagnose image selection issues

### Changed
- **Divine Clash: Image Selection Logic**: Improved image resolution priority
  - Settings image is now checked first and used if set (even if it's the default path)
  - Actor images are only used if settings image is not configured
  - Added `isValidImage()` helper function to detect placeholder images

## [0.2.42] - 2025-01-XX

### Fixed
- **Active Buff Restrictions**: Only one true active buff can be active at a time
  - Added `isTrueActiveBuff` function to distinguish between true active buffs and utilities
  - Added `getTrueActiveBuffs` function to get only non-utility active buffs
  - `activateActiveBuff` now prevents activating a second true active buff if one is already active
  - Utilities can still stack (multiple utilities can be active simultaneously)
  - True active buffs (non-utilities) are limited to one at a time

### Changed
- **Combat Carousel Active Buff Display**: Improved active buff icon display
  - Active buffs (including utilities) now always show in carousel, even if effect has no icon
  - Icon is now retrieved from original power if effect icon is missing
  - Default icon (`icons/svg/aura.svg`) is used as fallback if no icon is found
  - Better tooltip information for active buffs in carousel

## [0.2.41] - 2025-01-XX

### Changed
- **Combat Carousel Positioning**: Adjusted carousel position and height
  - Changed `top` from `10px` to `-9px` to better align with UI elements
  - Increased `height` from `20vh` to `30vh` for better visibility
  - Updated both `.mastery-carousel` and `#mastery-combat-carousel` for consistency

## [0.2.40] - 2025-01-XX

### Fixed
- **Utilities as Active Buffs**: Fixed utilities not being recognized as active buffs
  - Extended `isActiveBuff` function to recognize utilities with Self-targeting (Range: Self or 0)
  - Utilities with buff-like tags or characteristics are now recognized as active buffs
  - Updated `getSegmentIdForOption` to correctly identify utilities as active buffs in radial menu
  - Utilities now appear correctly in Character Sheet and Combat Carousel when activated
  - Self-targeting utilities are now automatically activated on self without targeting

## [0.2.39] - 2025-01-XX

### Changed
- **Chat Messages Styling**: Enhanced chat message appearance with df-rulebook-ui theme
  - All chat messages now use consistent dark fantasy theme colors
  - Improved visual hierarchy with better borders, shadows, and spacing
  - Message headers styled with Cinzel Decorative font and uppercase text
  - Attack cards, roll cards, damage cards, and info cards all styled consistently
  - Better hover effects and transitions for interactive elements
  - Consistent color scheme using df-* CSS variables
  - Improved readability with proper contrast and spacing

## [0.2.38] - 2025-01-XX

### Fixed
- **Active Buffs Import Error**: Fixed dynamic import path for active buffs module
  - Changed import path from `../utils/active-buffs.js` to `./utils/active-buffs.js`
  - Active buffs can now be activated correctly from the radial menu
  - Active buffs now appear correctly in Character Sheet and Combat Carousel

## [0.2.37] - 2025-01-XX

### Fixed
- **Dialog Close Buttons**: Fixed close button styling in all dialogs
  - Improved header close button appearance with proper padding and hover effects
  - Close button now has subtle background on hover
  - Close button turns red on hover for better visual feedback
  - Removed duplicate close button from Passive Selection Dialog footer

### Changed
- **Passive Selection Dialog**: Removed close button from footer
  - Dialog now only uses the standard header close button
  - Cleaner footer layout with only navigation buttons

## [0.2.36] - 2025-01-XX

### Changed
- **Combat Carousel**: Moved carousel 10px lower to show initiative counter and other UI elements
  - Carousel now positioned at `top: 10px` instead of `top: 0`
  - Initiative counter and other top UI elements are now visible when carousel is open
- **Status Icons in Carousel**: Enhanced status icon display
  - Increased icon size from 16x16px to 20x20px for better visibility
  - Improved hover effects with purple glow for Active Buffs
  - Active Buff icons now have purple border and badge indicator
  - Better tooltip display on hover

### Added
- **Status Effects Bar in Character Sheet**: Added status effects display above Character Attributes
  - New status effects bar appears at the top of the Attributes tab
  - Shows all active effects (including Active Buffs) as icons
  - Hover over icons to see effect name, duration, and description
  - Active Buffs have purple badge indicator
  - Icons are 32x32px with hover effects for better visibility

### Fixed
- **Active Buffs Display**: Improved Active Buff detection and display
  - Added comprehensive debug logging for troubleshooting
  - Fixed status effects array initialization
  - Improved icon and description extraction from ActiveEffects

## [0.2.35] - 2025-01-XX

### Fixed
- **Active Buffs Display**: Fixed Active Buffs not showing in Character Sheet and Combat Carousel
  - Fixed ActiveEffect creation to properly set icon from power image
  - Fixed description storage (now stored directly in `description` field, not `system.description.value`)
  - Fixed duration calculation for Active Buffs outside of combat
  - Improved rounds remaining calculation (using Math.max to prevent negative values)
  - Added debug logging to help diagnose Active Buff issues
  - Character Sheet and Combat Carousel now refresh after activating an Active Buff

### Changed
- **Active Buff Activation**: Improved Active Buff activation flow
  - Character Sheet and Combat Carousel are now automatically refreshed after activation
  - Better error handling and user feedback

## [0.2.34] - 2025-01-XX

### Fixed
- **Active Buffs**: Fixed Active Buffs being treated as attacks
  - Active Buffs are now checked and activated BEFORE action consumption
  - Active Buffs no longer trigger targeting mode or damage calculations
  - Active Buffs are directly activated on self when selected from radial menu
- **Active Buff Display**: Enhanced Active Buff visualization
  - Added hover tooltips in Combat Carousel showing buff name and remaining duration
  - Improved hover tooltips in Character Sheet with full description
  - Active Buff icons in Carousel have special styling (purple border, glow effect)
  - Active Buff items in Character Sheet show detailed tooltip on hover
- **Chat CSS**: Fixed chat message styling
  - Added general chat styling that applies to all chat messages (not just theme-specific)
  - Chat messages now have proper background, borders, and spacing regardless of theme
  - Message headers and content are properly styled

### Changed
- **Combat Carousel**: Status icons now support both string icons and object icons with tooltips
  - Active Buffs are displayed as special status icons with tooltips
  - Regular effects are displayed as standard status icons
- **Handlebars Helpers**: Added `isObject` helper for template conditionals

## [0.2.33] - 2025-01-XX

### Changed
- **Power Details Display**: Improved power card expandable details
  - Power details are now always collapsed by default
  - Clicking toggle button shows full description with all level details
  - Compact description is hidden when details are expanded
  - Compact description now shows max 2 lines with ellipsis

## [0.2.32] - 2025-01-XX

### Fixed
- **Template Rendering**: Fixed "length" helper registration and template usage
  - Removed dependency on length helper in template by using #each with @first instead
  - Added verification and fallback registration of length helper in init hook
  - Improved length helper to handle null/undefined values safely
  - Template now uses #each loop to check if array has elements instead of length helper

## [0.2.31] - 2025-01-XX

### Fixed
- **Template Rendering**: Fixed "length" helper errors and mergeObject issues
  - Simplified template conditionals to use "and" helper with proper array checks
  - Added error handling in getData to ensure context is always a valid object
  - Ensured specials is always an array to prevent template errors
  - Added try-catch blocks around async imports in getData

## [0.2.30] - 2025-01-XX

### Fixed
- **Handlebars Helpers**: Fixed "length" helper registration and added "and" helper
  - Ensured length helper is properly registered in both immediate and additional registration
  - Added "and" logical helper for template conditionals
  - Fixed template conditionals that were causing mergeObject errors

## [0.2.29] - 2025-01-XX

### Fixed
- **Handlebars Helper**: Added missing "length" helper for template rendering
  - Fixes error "Missing helper: length" when rendering character sheet

## [0.2.28] - 2025-01-XX

### Fixed
- **Active Buffs in Radial Menu**: Active Buffs are now properly activated directly on self without targeting mode
  - Active Buffs no longer trigger melee targeting when selected from radial menu
  - Active Buffs are automatically set to Range 0 (Self) when created as combat options
  - Fixed issue where Active Buffs were treated as attacks requiring target selection

### Changed
- **Power Display in Character Sheet**: Enhanced power cards with better information display
  - Utility powers now correctly display as "Utility" instead of "Active"
  - Added Effect information display in power cards
  - Added expandable details section with full level information (Type, Range, AoE, Duration, Effect, Special)
  - Power level data is now loaded from power definitions and displayed in expandable section
  - Improved power card layout with toggle button for detailed information
  - Power details now show the same information as when purchasing powers

### Improved
- **Powers Overview Styling**: Updated powers overview section to use new CSS variable-based theme system
  - Removed inline styles from template
  - Consistent styling with rest of character sheet

## [0.2.27] - 2025-01-XX

### Added
- **Active Buffs System**: Implemented proper Active Buff tracking and display
  - Active Buffs are now properly recognized as buffs (not attacks) and create ActiveEffects with duration = Mastery Rank rounds
  - Added utility functions in `src/utils/active-buffs.ts` for detecting and activating active buffs
  - Active Buffs are displayed with symbols/icons in the combat carousel (via status icons)
  - Added Active Buffs section in character sheet showing active buffs with icons and remaining rounds
  - Active Buffs can be manually removed from the character sheet
  - When using a power that is an active buff, it creates an ActiveEffect instead of treating it as an attack

### Changed
- Updated `#onPowerUse` handler to detect active buffs and create ActiveEffects
- Active Buffs now use Foundry's ActiveEffect system for proper tracking and display

## [0.2.1] - 2025-01-XX

### Changed
- **BREAKING CHANGE**: Migrated CombatCarouselApp to Foundry VTT v13 ApplicationV2 + HandlebarsApplicationMixin
  - Replaced Application v1 patterns with proper ApplicationV2 implementation
  - Uses DEFAULT_OPTIONS and PARTS instead of defaultOptions/template
  - Implements _prepareContext instead of getData
  - Uses _onRender with native DOM API instead of jQuery-based activateListeners
  - Removed _renderHTML and _replaceHTML overrides (handled by HandlebarsApplicationMixin)
  - Fixed window options: popOut: false → window.frame: false and window.positioned: false
  - Updated render() calls in module.ts to use object syntax ({ force: true/false })
  - Body class management moved to _onRender and _onClose
  - Carousel now properly renders and attaches event listeners in v13

## [0.2.0] - 2025-01-XX

### Changed
- **BREAKING CHANGE**: Migrated PassiveSelectionDialog and InitiativeShopDialog to Foundry VTT v13 ApplicationV2 + HandlebarsApplicationMixin
  - Replaced Application v1 patterns with proper ApplicationV2 implementation
  - Uses DEFAULT_OPTIONS and PARTS instead of defaultOptions/template
  - Implements _prepareContext instead of getData
  - Uses _onRender with native DOM API instead of jQuery-based activateListeners
  - Singleton check now uses foundry.applications.instances instead of ui.windows
  - Re-render uses this.render({ force: true }) instead of manual DOM manipulation
  - Fixed all "activateListeners is not a function" and "html.find is not a function" errors
  - Dialogs now open correctly without "App element not found" errors

## [0.1.61] - 2025-01-XX

### Fixed
- **Dialog Rendering**: Fixed app element not found error in dialogs
  - Added wait loop in `_replaceHTML()` to wait for app element to be available in DOM
  - Prevents errors when dialog window hasn't been created yet when `_replaceHTML` is called
  - Applied fix to both Passive Selection Dialog and Initiative Shop Dialog

## [0.1.60] - 2025-01-XX

### Fixed
- **Dialog Rendering**: Fixed jQuery object handling in Passive Selection Dialog and Initiative Shop Dialog
  - Added jQuery object validation in `activateListeners()` methods
  - Replaced all `html.find()` calls with `$html.find()` to ensure jQuery object usage
  - Fixed "html.find is not a function" errors by ensuring html parameter is converted to jQuery object
  - Improved fallback handling when app element is not found

## [0.1.59] - 2025-01-XX

### Fixed
- **Dialog Rendering**: Fixed Passive Selection Dialog activateListeners error
  - Added try-catch protection in dist file (temporary fix until TypeScript compilation issue is resolved)
  - Dialog should now render correctly without crashing

## [0.1.58] - 2025-01-XX

### Fixed
- **Dialog Rendering**: Fixed Passive Selection Dialog and Initiative Shop Dialog not appearing
  - Added try-catch protection for `super.activateListeners()` calls in ApplicationV2 classes
  - Prevents errors when ApplicationV2 or Application base class doesn't have activateListeners method
  - Applied fix to PassiveSelectionDialog, InitiativeShopDialog, CombatActionOverlay, and CombatCarouselApp

## [0.1.57] - 2025-01-XX

### Fixed
- **Character Creation**: Fixed Finish button not appearing after selecting all attributes, skills, and 4 powers
  - Removed `disadvantagesReviewed` requirement from `canFinalize` check since disadvantages are optional
  - Finish button now appears when all required points are spent and 4 powers are selected

## [0.1.55] - 2025-01-XX

### Changed
- **BREAKING CHANGE**: Renamed item type `special` to `power` throughout the entire system
  - All item type checks (`item.type === 'special'`) updated to `item.type === 'power'`
  - `SpecialData` interface renamed to `PowerData`
  - `prepareSpecialData()` method renamed to `preparePowerData()`
  - Template `special-sheet.hbs` renamed to `power-sheet.hbs`
  - Updated all references in code, templates, and configuration files
- Added new item type `gear` for everyday items
  - Added `GearData` interface with `weight`, `quantity`, `equipped`, and `description` fields
  - Added gear template to `template.json`
  - Added gear to `system.json` document types
- Migrated all Application classes to ApplicationV2 to resolve Foundry VTT v13 deprecation warnings
  - `CombatCarouselApp`, `PassiveSelectionDialog`, `InitiativeShopDialog`, `CombatActionOverlay` now use `ApplicationV2`
  - Removed `override` modifiers (not supported by ApplicationV2)
  - Fixed `TokenDocument.effects` deprecated warning (now uses `Actor.effects`)

### Fixed
- Fixed Combat Carousel display issues with CSS positioning
- Fixed Passive Selection Dialog close button functionality

## [0.1.54] - 2025-01-XX

### Fixed
- **Dice Parsing**: Fixed dice notation parsing to support full Foundry Roll formulas
  - Now correctly handles formulas like "1d8 + 1d8", "2d8 + 3d8 + 2", "Weapon DMG + 1d8 + 2"
  - Removed silent truncation of complex dice expressions
  - Uses Foundry Roll.evaluate() for proper formula evaluation instead of custom regex parser
- **Damage Application**: Fixed damage application to properly handle tempHP and health bar overflow
  - TempHP is now reduced first before applying damage to health bars
  - Damage properly flows between health bars when a bar reaches 0
  - Uses existing applyDamage helper from calculations.ts for consistent overflow handling
- **Movement UX**: Fixed movement selection UX improvements
  - Radial menu now closes immediately when Move/Dash/Disengage is selected
  - Hex highlighting alignment fixed using Foundry grid APIs (getOffset/getTopLeftPoint)
  - Removed hard-coded calibration offsets, now uses reliable grid API methods
  - Path hexes correctly highlight in green (within range) or red (beyond range)
- **Dice Visibility**: Fixed dice visibility for mastery rolls
  - Dice now always appear in chat for masteryRoll
  - Dice So Nice integration added (3D dice show when module is installed)
  - Proper roll serialization using roll.toJSON() for Foundry v13 compatibility
  - Added robust error handling with user-friendly notifications

## [0.1.11] - 2025-01-XX

### Fixed
- **XP Management inline in Settings**: Fixed `html.find is not a function` error in renderSettingsConfig hook
  - Added robust handling for different html parameter types in Foundry VTT v13
  - Improved jQuery object detection and conversion
  - Added error handling and debug logging

## [0.1.10] - 2025-01-XX

### Fixed
- **XP Management Settings defaultOptions**: Fixed mergeObject error by ensuring baseOptions is always an object
  - Changed `super.defaultOptions` to `super.defaultOptions || {}` to handle undefined cases
- **Version Display**: Updated version display from "0.0.78 (Alpha)" to "0.1.9" in console output

## [0.1.9] - 2025-01-XX

### Fixed
- **Handlebars Helper Registration**: Fixed "Missing helper: default" error by registering helpers immediately before init hook
- **XP Management Settings**: Added debug logging to troubleshoot settings menu registration
  - Settings menu should appear as a button in the Mastery System settings tab
  - Debug logs added to verify registration process

## [0.1.8] - 2025-01-XX

### Fixed
- **Armor Calculation**: Updated armor calculation to include Mastery Rank as base armor
  - Total Armor = Mastery Rank (base) + Armor Value (equipped armor) + Shield Value (equipped shield)
  - Formula display updated to show "MR + Armor + Shield"
  - Examples: No armor = MR (e.g., 2), Light Armor = MR + 4 (e.g., 6), With Shield = MR + Armor + Shield

## [0.1.7] - 2025-01-XX

### Added
- **Character XP Management Settings**: New GM-only settings page for managing character XP
  - View all player characters and their XP spending (Attribute XP and Mastery XP)
  - See spent, available, and total XP for each character
  - Grant XP allowances to individual characters or all characters at once
  - Automatic calculation of spent XP based on attribute values and skill levels
  - Accessible via System Settings → Character XP Management

### Changed
- **Equipment Dialog Styling**: Enhanced CSS for Weapon, Armor, and Shield creation dialogs
  - Consistent dark theme with gradient backgrounds
  - Improved form styling and hover effects
  - Better visual hierarchy and readability

### Fixed
- **Schticks Validation**: Removed validation warning message (Schticks are now optional)
- **Starting Faith Fractures Display**: Removed redundant "Starting Faith Fractures" display (same as Disadvantage Points)

## [0.1.6] - 2025-01-XX

### Fixed
- **Dialog Constructor Errors**: Fixed TypeError for Weapon, Armor, and Shield creation dialogs
  - Changed from `foundry.applications.Dialog` to global `Dialog` constructor
  - Added TypeScript type casting to resolve compilation errors
  - All equipment dialogs now properly open and function correctly

## [0.1.5] - 2025-01-XX

### Added
- **Power Information Display**: Enhanced power cards with comprehensive information
  - Damage, Special, Category (Melee/Melee AoE/Range/Range AoE), and Type (Active/Active Buff/Passive) displayed in compact single-line format
  - Icons for better visual identification
  - Compact layout to save space
- **Mastery Tree Bonuses**: Added all tree bonuses to Mastery Trees
  - All 27 Mastery Trees now have their tree bonuses defined
  - Bonuses are automatically displayed in the "Selected Trees" section when a character has powers from those trees
  - Includes passive abilities for Werewolf and Werebear shapechange forms

### Fixed
- **Scroll Position Preservation**: Fixed issue where character sheet would scroll to top after any update
  - Scroll position is now preserved for all tabs (Attributes, Skills, Powers, Equipment) when form is saved
  - Works for all input changes, button clicks, and automatic form submissions
  - Uses requestAnimationFrame for reliable DOM updates

## [0.1.4] - 2025-01-XX

### Changed
- **Schticks System**: Changed from dropdown selection to free text input
  - Players can now enter custom Schtick names instead of selecting from predefined list
  - Text input field for each rank's Schtick name
- **Button Styling**: Improved layout for Powers and Equipment buttons
  - Powers & Magic header: fixed width 225px
  - Powers controls: full width with height 6px
  - Button heights: 28px and 30px for better visual consistency
  - Same styling applied to Equipment buttons (Add Weapon, Add Armor, Add Shield)

### Added
- **Weapon Creation Dialog**: Added comprehensive CSS styling
  - Dark theme matching Power Creation Dialog
  - Styled select dropdowns, detail cards, and checkboxes
  - Hover effects and smooth transitions
  - Better visual hierarchy and readability

## [0.1.3] - 2025-01-XX

### Fixed
- Committed all pending changes for Schticks table system, Powers buttons layout, and Equipment Armor/Shield functionality

## [0.1.2] - 2025-01-XX

### Changed
- Updated Schticks system to use per-rank table format
  - Schticks now displayed as table with Rank, Schtick, and Manifestation columns
  - One row per Mastery Rank (1 to current rank)
  - Rank column includes tooltips with rank-specific descriptions and examples
  - Manifestation field for custom descriptions per rank

## [0.1.1] - 2025-01-XX

### Added
- **Armor System**: Added Light, Medium, and Heavy armor types with armor values and skill penalties
  - Light Armor: +4 Armor, no penalties
  - Medium Armor: +8 Armor, Stealth Pool −2, Evade −2
  - Heavy Armor: +12 Armor, Athletics −4, Acrobatics −4, Stealth Pool −4, Evade −4
- **Shield System**: Added three shield types with shield values and evade bonuses/penalties
  - Parry Shield: +1 Shield, +4 Evade, no penalties
  - Medium Shield: +2 Shield, Evade −4
  - Tower Shield: +4 Shield, Evade −8
- Armor and Shield creation dialogs
- Shield section in Equipment tab

### Changed
- **Weapon Reach System**: Changed from absolute reach values to bonus-based system
  - Default melee reach is now 2m
  - Weapons with "Reach (2 m)" changed to "Reach (+1 m)" (total: 3m)
  - Weapons with "Reach (3 m)" changed to "Reach (+2 m)" (total: 4m)
  - Updated melee targeting and radial menu to support new format
- **Equipment Tab**: Improved styling and layout
  - Red buttons for Add Weapon/Armor/Shield, displayed side-by-side
  - Card-based layout for equipment items
  - Better visual hierarchy and hover effects
  - Responsive grid layout for equipment details

### Fixed
- Equipment tab now properly displays armor skill penalties
- Shield values and evade bonuses correctly shown in equipment list

## [0.1.0] - 2025-01-XX

### Added
- **Schticks System**: Added Schticks selection during character creation
  - Inline Schticks UI under Attributes section
  - 10 predefined Schticks with short descriptions and optional attribute affinity
  - Validation requiring exactly 2 Schticks to be selected
  - Schticks counter and validation messages
  - Schticks display after character creation is complete
- **Tree Bonuses Display**: Enhanced "Selected Trees" section to show all tree bonuses, focus, and roles
  - Tree cards with detailed information
  - Bonus highlighting with visual styling
  - Support for both Mastery Trees and Spell Schools
- **Handlebars Helper**: Added `ne` (not equal) helper for template comparisons

### Changed
- **Powers Tab**: Unified Powers & Magic into single tab
  - Removed separate Magic tab
  - "Add Mastery Power" and "Add Spell" buttons always visible
  - Creation and normal modes properly separated
- **Power Creation Dialog**: Improved styling and dynamic sizing
  - CSS classes for better styling
  - Dynamic height/width based on content
  - Better visual feedback and hover effects

### Fixed
- Character creation power/spell buttons now properly enabled during creation
- Template structure corrected for creation vs normal mode display

## [0.0.99] - 2025-01-XX

### Fixed
- **Creation Power/Spell Buttons**: Fixed "Add Mastery Power" and "Add Spell" buttons being disabled during character creation
  - Added buttons to whitelist in `#lockSheetForCreation` method
  - Explicitly enable buttons after disabling other buttons
  - Added debug logging to track button state
  - Buttons should now be clickable during character creation

## [0.0.98] - 2025-01-XX

### Fixed
- **Character Creation UI**: Fixed Creation-UI not showing in Powers tab during character creation
  - Fixed `creationComplete` logic to only be true when explicitly set to true
  - Previously undefined values were treated as complete, preventing creation UI from showing
  - Creation-UI now correctly displays with status counters and creation buttons
  - Powers are now correctly filtered during creation (shows all powers when no trees selected yet)

## [0.0.97] - 2025-01-XX

### Added
- **Character Creation: Powers & Magic System**: Complete implementation of character generation limits for Powers and Spell Schools
  - Enforces selection of exactly 2 Mastery Trees or Spell Schools (total)
  - Enforces selection of exactly 4 Powers from chosen trees
  - Enforces assignment of Rank 2 to exactly 2 Powers (others remain Rank 1)
  - Validates that no power rank exceeds Mastery Rank
  - Creation UI in Powers tab with status counters and instructions
  - Rank assignment dropdown for each selected power during creation
  - Validation prevents finalization until all power requirements are met
  - Power dialog automatically enforces limits during character creation
  - Sheet locking prevents normal power/spell addition during creation

### Updated
- **Power Creation Dialog**: Now enforces character creation limits automatically
  - Prevents selecting more than 2 trees
  - Prevents selecting more than 4 powers
  - Sets powers to Rank 1 by default during creation
  - Validates against Mastery Rank limits
- **Character Sheet**: Powers tab shows special creation UI during character creation
  - Status display showing trees selected, powers selected, and rank 2 assignments
  - Clear instructions for character creation rules
  - Separate creation buttons for Mastery Powers and Spells
  - Rank selection dropdown for each power
- **Finalize Creation**: Now validates all power requirements before allowing finalization
  - Checks for exactly 2 trees selected
  - Checks for exactly 4 powers selected
  - Checks for exactly 2 powers at Rank 2
  - Validates power ranks don't exceed Mastery Rank
- **Handlebars Helpers**: Added `contains` helper for array membership checks

## [0.0.96] - 2025-01-XX

### Fixed
- **Disadvantages Button**: Fixed "Add Disadvantage" button being disabled during character creation
  - Updated `#lockSheetForCreation` to allow disadvantage buttons
  - Added extensive debug logging to track button state and event handling
  - Button now properly enabled and clickable during character creation

### Added
- **Debug Logging**: Comprehensive logging for disadvantage system
  - Logs when button listeners are set up
  - Logs button state (enabled/disabled)
  - Logs when button is clicked
  - Logs DISADVANTAGES array loading
  - Logs dialog creation and rendering
  - Helps diagnose issues with disadvantage selection

## [0.0.95] - 2025-01-XX

### Fixed
- **Character Sheet Scrolling**: Fixed scroll position reset when spending skill or attribute points
  - Scroll position is now preserved when adding points to skills or attributes
  - Prevents annoying jump to top of page during character advancement
- **Disadvantages System**: Fixed disadvantage selection dialog not showing options
  - Added debugging to identify loading issues
  - Improved error messages when disadvantages fail to load
  - Updated all disadvantage descriptions to match official rules exactly

### Changed
- **Character Creation**: Finalize button now requires Disadvantages phase completion
  - Added `disadvantagesReviewed` flag to track if user has reviewed disadvantages tab
  - Finalize button only appears when Attributes, Skills, AND Disadvantages are complete
  - Flag is automatically set when user visits disadvantages tab or adds/removes disadvantages
  - Updated creation banner to show all required steps clearly
- **Disadvantages Display**: Clarified relationship between Disadvantage Points and Faith Fractures
  - During creation, shows "Starting Faith Fractures = Disadvantage Points"
  - After finalization, displays actual Faith Fractures values
  - Updated all disadvantage descriptions with complete rule details

### Updated
- **Disadvantages Definitions**: All 7 disadvantages updated with complete rule descriptions
  - Addiction: Complete withdrawal effects (1 day/1 week/1 month penalties)
  - Berserker's Curse: Detailed berserk state mechanics
  - Hunted: Threat rank descriptions (1-3 points)
  - Physical Scars: All 4 scar types with point costs
  - Mental Restrictions: TN values for Oath/Fear/Personality (6/8/16)
  - Unluck: Misfortune token amounts per rank
  - Vulnerability: Damage type selection

## [0.0.94] - 2025-01-XX

### Added
- **Character Creation Workflow**: Complete character creation system with guided wizard
  - 5-step wizard: Overview → Attributes → Skills → Disadvantages → Review
  - Attribute Point Buy: Start at Mastery Rank, spend exactly 16 points (max 8 per attribute)
  - Skill Point Buy: Start at 0, spend exactly 16 points (configurable via CONFIG), max 4 per skill
  - Disadvantages system: Optional 0-8 points, determines starting Faith Fractures
  - Sheet locking: Hard lock until creation complete (prevents editing, shows overlay banner)
  - GM-only "Force Unlock" option for existing characters
  - Auto-migration: Existing characters automatically marked as creation complete
- **Disadvantages System**: Complete implementation with all 7 disadvantage types
  - Addiction (2 pts): Substance/ritual dependency with penalties
  - Berserker's Curse (2 pts): Berserk state when Wounds ≥ Vitality
  - Hunted (1-3 pts): Variable threat level with hunter details
  - Physical Scars (1-3 pts): One-Eyed, One-Handed, Heavy Sleeper, Fragile Frame
  - Mental Restrictions (2 pts): Oaths/Fears/Personality traits with Resolve checks
  - Unluck (1-3 pts): Misfortune tokens per session
  - Vulnerability (3 pts): Double damage from specific type
  - Configurable fields for each disadvantage type
  - Validation to ensure total points ≤ 8
- **Disadvantages Tab**: New character sheet tab displaying selected disadvantages
  - Shows total disadvantage points and Faith Fractures sync status
  - Displays all selected disadvantages with details and point costs
  - Read-only view after creation (editable during creation wizard)
- **Character Creation Wizard**: Full-featured stepper UI
  - Step navigation with visual indicators
  - Real-time point tracking and validation
  - Attribute allocation with +/- controls (enforces MR base, 8 max)
  - Skill allocation organized by category
  - Disadvantage selection with configuration dialogs
  - Review step with complete summary
  - Finalize button that applies all changes and unlocks sheet
- **Creation State Management**: Actor flag system for tracking completion
  - `system.creation.complete` flag on all character actors
  - `system.disadvantages` array storing selected disadvantages
  - Hooks: `preCreateActor` sets new characters to incomplete
  - Migration hook: Existing characters auto-set to complete
- **CONFIG Constants**: Creation rules configuration
  - `CONFIG.MASTERY.creation.attributePoints` (16)
  - `CONFIG.MASTERY.creation.skillPoints` (16, configurable)
  - `CONFIG.MASTERY.creation.maxAttributeAtCreation` (8)
  - `CONFIG.MASTERY.creation.maxSkillAtCreation` (4)
  - `CONFIG.MASTERY.creation.maxDisadvantagePoints` (8)

### Changed
- Character sheet now locks when `system.creation.complete === false`
- Faith Fractures automatically synced with Disadvantage Points on creation finalize
- Template structure updated to include creation and disadvantages fields

## [0.0.74] - 2025-01-XX

### Added
- **Weapons System**: Complete weapons implementation with all weapons from the Players Guide
  - Created `src/utils/weapons.ts` with all 22 weapons (Unarmed, Daggers, Swords, Axes, Hammers, Polearms, Bows, Crossbows, etc.)
  - Each weapon includes: damage dice, hands requirement, innate abilities, and special effects
  - Weapon properties reference with descriptions (Finesse, Light, Versatile, Brutal, Reach, Heavy, Ranged, Set, Defensive, etc.)
  - Helper functions to filter weapons by hands, type, and properties
  - Easily extensible structure for adding new weapons
- **Special Effects System**: Complete special effects reference implementation
  - Created `src/utils/special-effects.ts` with all special effects organized by category
  - Physical Effects: Bleeding, Blinded, Corrode, Freeze, Grappled, Ignite, Poisoned, Prone, Push, Regeneration, Shock, Stunned
  - Mental Effects: Charmed, Curse, Disoriented, Frightened, Mark, Soulburn, Torment, Hex
  - Damage & Combat Modifiers: Crit, Penetration, Smite, Precision, Brutal Impact, Expose, Weaken
  - Support & Cleansing: Cleanse, Immovable
  - Each effect includes: description, duration, stacking rules, and removal methods
  - Helper functions to parse and format effect values
- **Equipment Tab**: Fully functional equipment management interface
  - Weapons section with detailed weapon cards showing damage, type, hands, properties, and special effects
  - Armor section (prepared for future implementation)
  - "Add Weapon" button opens weapon selection dialog
  - "Add Armor" button (placeholder for future implementation)
  - Equip/Unequip checkboxes for weapons and armor
  - Edit and Delete buttons for equipment items
- **Weapon Creation Dialog**: User-friendly dialog for adding weapons to characters
  - Dropdown selection with all available weapons
  - Weapons grouped by category (One-Handed Melee, Two-Handed Melee, Ranged)
  - Live preview of weapon details (damage, hands, properties, special, description)
  - Option to equip weapon immediately upon creation
  - Automatically determines weapon type (melee/ranged) based on properties

## [0.0.73] - 2025-01-XX

### Fixed
- Fixed guided movement mode not activating - now checks both `option.slot` and `option.segment` for movement detection
- Fixed import path for power definitions in token-radial-menu.ts (changed from `./utils/` to `../utils/`)
- Fixed ChatBubbles deprecation warning - now uses `element` property instead of deprecated `container` property
- Improved guided movement implementation:
  - Added token control to ensure token is focused during movement
  - Improved Ruler integration using state's ruler instance
  - Enhanced grid highlighting with proper highlight layer support
  - Better error handling and fallback distance calculations
  - Exported `startGuidedMovement` and `endGuidedMovement` functions for proper access

## [0.0.72] - 2025-01-XX

### Added
- **Guided Movement Mode**: Implemented a complete guided movement system for movement actions
  - When a movement option is selected from the radial menu, enters guided movement mode
  - Token becomes semi-transparent to indicate "picked up" state
  - Real-time path preview from origin to mouse position with visual feedback
  - Green path/highlights for valid destinations (within range), red for invalid (out of range)
  - Left-click on valid destination animates token movement along the path
  - Right-click or ESC cancels movement mode
  - Automatic cleanup of event listeners and graphics
  - Integrated with existing token movement restrictions
- Added system setting for default scene background image (configurable by GM)

### Fixed
- Fixed 404 error when opening power creation dialog - corrected dynamic import paths for `mastery-trees.js` and related utility modules
- Updated import paths in `character-sheet-power-dialog.ts` from `../../utils/` to `../utils/` to correctly resolve from `dist/sheets/` to `dist/utils/`
- Fixed import path in `token-radial-menu.ts` for power utilities

## [0.0.71] - 2025-01-XX

### Fixed
- Fixed 404 error when opening power creation dialog - corrected dynamic import paths for `mastery-trees.js` and related utility modules
- Updated import paths in `character-sheet-power-dialog.ts` from `../../utils/` to `../utils/` to correctly resolve from `dist/sheets/` to `dist/utils/`
- Fixed import path in `token-radial-menu.ts` for power utilities

## [0.0.68] - 2025-01-XX

### Fixed
- Fixed inner radial menu segments not being clickable - added proper interactivity and z-order management
- Updated version to 0.0.68 in all relevant files

## [0.0.67] - 2025-01-XX

### Fixed
- **Inner Segments Now Functional Filters**: Inner quadrants (Buff/Move/Util/Atk) are now clickable and properly filter the outer ring
- Clicking inner segments now updates the outer ring to show only options for that segment
- Default segment changed to "movement" for better UX

### Changed
- **Real Powers and Maneuvers**: Outer ring now displays all actual Powers and Maneuvers from actor data
- Removed hard-coded test options - all options come from real actor items and maneuver definitions
- Improved data collection from actor items (type "special" for powers)
- Enhanced `getAllCombatOptionsForActor()` to properly extract range, tags, and metadata

### Added
- Enhanced `getSegmentIdForOption()` with tag-based active-buff detection
- Debug logging to show option counts per segment
- Token flag now stores `segment` field in addition to `category` for better tracking
- Tags support in `RadialCombatOption` interface for advanced filtering

### Technical
- Refactored `openRadialMenuForActor()` with separate `updateInner()` and `rerenderOuter()` functions
- Improved state management for segment selection
- Better visual feedback when inner segments are clicked (active state highlighting)

## [0.0.66] - 2025-01-XX

### Changed
- **Radial Menu Redesign**: Refactored outer ring from small circular buttons to CS:GO-style wedge slices
- Outer ring now displays large, clickable wedge segments instead of tiny dots
- Each combat option is represented as a ring segment (donut slice) between inner and outer radius
- Improved visual clarity and clickability of options

### Added
- **Info Panel**: Added HTML info panel that appears on the right side of the screen when hovering over options
- Info panel displays: option name, source (power/maneuver), slot type, range, and description
- Info panel positioned dynamically based on token screen coordinates
- Enhanced hover effects: wedges highlight with increased alpha and brighter borders
- CSS styling for info panel in `styles/overlays.css`

### Technical
- Refactored `createRadialOptionSlice()` to draw proper ring segments (donut slices)
- Added `worldToScreen()` helper for coordinate conversion
- Added `getOrCreateInfoDiv()`, `showRadialInfoPanel()`, and `hideRadialInfoPanel()` functions
- Updated `closeRadialMenu()` to also hide info panel
- Improved wedge drawing with proper inner/outer arc calculations

## [0.0.65] - 2025-01-XX

### Fixed
- Enhanced canvas layer detection with detailed logging
- Added fallback to `canvas.tokens` layer when HUD layer unavailable
- Added last resort fallback to `canvas.app.stage` (root PIXI container)
- Improved nested property checking (e.g., `key.container`)
- Better debugging output showing all canvas.hud keys and their types

### Technical
- Enhanced `src/token-radial-menu.ts` with comprehensive canvas layer detection
- Logs key types and identifies which properties have `addChild` method
- Multiple fallback strategies for maximum compatibility

## [0.0.64] - 2025-01-XX

### Fixed
- **Critical:** Fixed `canvas.hud.addChild is not a function` error in radial menu
- Added Foundry v13 compatibility for canvas layer API with multiple fallback options
- Radial menu now tries multiple canvas layer structures (container, direct, objects)
- Range preview also uses fallback options for canvas.effects layer
- Added debug logging to identify canvas layer structure

### Technical
- Updated `src/token-radial-menu.ts` with v13-compatible canvas layer access
- Multiple fallback paths for canvas.hud and canvas.effects
- Fallback to canvas.foreground if HUD layer not available

## [0.0.63] - 2025-01-XX

### Added
- **PIXI-based Radial Menu for Combat Action Selection**: Replaced dialog-based combat option selection with a visual radial menu that appears on the canvas around tokens
- Inner circle with 4 color-coded segments: Movement (yellow), Attack (red), Utility (blue), Active Buff (violet)
- Outer ring showing filtered options based on selected segment
- Range preview on hover (cyan circle showing maximum reach in meters)
- Click handling to select options and store flags on tokens
- Outside-click detection to close the menu
- Active Buff detection for powers requiring actions
- Proper cleanup of graphics and event listeners

### Changed
- Token HUD icon now opens radial menu instead of dialogs
- Combat option selection is now visual and canvas-based rather than HTML dialogs

### Technical
- New file: `src/token-radial-menu.ts` - Complete radial menu implementation
- Updated: `src/token-action-selector.ts` - Integrated radial menu, removed old dialog functions
- Range parsing from power/maneuver data (supports formats like "8m", "12m", "Self")
- Foundry v13 compatible PIXI graphics and canvas layer integration

## [0.0.36] - 2025-12-07

### Fixed
- **Critical:** Fixed Combat Tracker initiative dice not being detected - updated selector to use multiple fallback options for Foundry v13 compatibility
- Added comprehensive selector fallbacks: `.initiative`, `[data-control="rollInitiative"]`, `.initiative-roll`, `a[data-action="rollInitiative"]`, and `a.combatant-control[data-control="rollInitiative"]`
- Restored missing source files: `src/documents/actor.ts`, `src/utils/constants.ts`, `src/utils/powers.ts`
- Added `heal()` and `applyDamage()` methods to MasteryActor class
- Fixed module.ts to properly import and initialize combat hooks

### Added
- Debug logging to show which selector successfully finds initiative elements
- Comprehensive TypeScript rebuild of core source files

## [0.0.34] - 2025-12-07

### Fixed
- **Critical:** Fixed missing MasteryActor and MasteryItem class implementations causing actor preparation failures
- **Critical:** Fixed "Cannot read properties of undefined (reading 'total')" error in actor data preparation
- Fixed deprecated CONST.CHAT_MESSAGE_TYPES → CONST.CHAT_MESSAGE_STYLES (Foundry v13 compatibility)
- Actor data now safely initializes with default values for resources, actions, and mastery

### Added
- Safe data validation in MasteryActor._prepareCharacterData()
- Safe data validation in MasteryActor._prepareNpcData()
- Comprehensive error handling for missing actor system properties

## [0.0.33] - 2025-12-07

### Added
- **Automatic Initiative Rolling on Combat Start**: When combat begins, initiative is now automatically rolled for all combatants after a 1-second delay
- **Passive Ability Reminder System**: Players receive a private chat message at combat start showing their active passive abilities and available slots
- **Passive Selection Phase**: Before initiative is rolled, players are prompted to review and adjust their passive abilities

### Changed
- `onCombatStart` function is now async and triggers automatic initiative rolling
- Combat start sequence now includes passive ability management phase
- NPCs roll initiative first (automatic, no shop), followed by PCs (with Initiative Shop dialog)

### Technical Details
- New function: `promptPassiveSelection(combat)` - Displays passive ability status to all player characters
- Modified function: `onCombatStart(combat, _updateData)` - Now handles full combat initialization sequence
- Passive status messages are whispered to individual players and GM only
- 1-second delay between passive prompt and initiative rolling to allow player interaction

### Combat Start Flow
1. Combat begins
2. Players receive passive ability status notifications
3. Players can open character sheets to adjust passives
4. After 1 second, automatic initiative rolling begins
5. NPCs roll first
6. Players roll individually with Initiative Shop access
7. Combat proceeds with sorted initiative order

## [0.0.31] - Previous Version
- Refactor powers into modular structure - each tree in separate file

## [0.0.30] - Earlier Version
- Add 5 new Mastery Trees with full powers (Crusader, Berserker, Sanctifier, Alchemist, Catalyst)

## [0.0.29] - Earlier Version
- Mastery Powers database with 2-step selection (Battlemage tree complete)

## [0.0.20] - Earlier Version
- Initiative System fully implemented
- Action Economy & Resource Management complete
- Actions per round (Attack/Movement/Reaction)
- Action conversions
- Stones/Vitality/Stress tracking
- Character sheet UI panels

## [0.0.7] - Earlier Version
- Base system implementation
- Character and NPC sheets
- Item management
- Basic combat integration
