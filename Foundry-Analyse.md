# Foundry-Analyse — Regeländerungen (Stand 11./12.12.2026)

Stand: A–D und Kerngerüst E1 in **0.9.903**. **Nachtrag E** (Homebrewery `(6)` + `Regelaenderungen_fuer_Foundry.md`): E1-Feinheiten + **E2 Memory Free Raises im Kampf**. Analyse ohne Code-Umsetzung (Freigabe ausstehend).

Quellen:

- `Regelaenderungen_fuer_Foundry.md` (A1–D1 + **E1 / E2**)
- `Destroyed_Faith_Regelwerk_Homebrewery.txt` (SoT, synced from Downloads `(6)`)
- Foundry-Code unter `src/`, `templates/`, `tests/`, Packs unter `src/packs/`

Hinweis: A–D bleiben erledigt wie unten. Abschnitt E wurde für Nachtrag E neu bewertet.

---

## A. Stones und Stone Abilities

| ID | Status | Fundstellen (Datei:Zeile) | Was im Code steht | Was zu tun ist |
|---|---|---|---|---|
| **A1** | ✅ | `stone-recovery.ts`; `action-economy.ts` (`applyStoneRegenAllocation`); `stone-powers-dialog.ts` + `stone-powers.hbs`; `tests/stone-regen-allocation.test.ts` | Recovery-Budget = MR **Punkte**; Attribut = 1, Colorless = 2; Inspired aus Recovery ausgeschlossen; ungenutzte Punkte verfallen; Kampfende bereinigt Temp-/Inspired-Ledger. | erledigt (Steps 5–6, `7844571f`). |
| **A2** | ✅ | `v099-rules.ts` (2:1, Cap, Convert); `v099-respec-dialog.ts`; `actor.ts`; `tests/v099-stone-ranks.test.ts` | Permanente Colorless **2:1** nach den 2 Start-Attribut-Steinen; Start-Slots Attribut-only; Colorless unlocken keine Attribut-Abilities. | erledigt (Step 1, `0f3ac828`). |
| **A3** | ✅ | `stone-powers.ts` `influence.inspire`; `inspire.ts` / `colorless-stones.ts` (Inspired Ledger); `colorless-recovery.ts` (Legacy-Flag-Cleanup); `tests/colorless-recovery.test.ts` | **Inspire** 1/2/4/8 Ready Inspired Colorless an Allies 8/16/24/32 m; nicht per Recovery; Kampfende Clear; keine Colorless-Recovery-Ability. | erledigt (Step 6, `96ff242b`). |

Regelwerk-Check (Homebrewery): Stone Recovery `6632–6635`; 2:1 Colorless `6543–6544`, `6566–6575`; Inspire `6756`, `6761`.

---

## B. Summons

| ID | Status | Fundstellen (Datei:Zeile) | Was im Code steht | Was zu tun ist |
|---|---|---|---|---|
| **B1** | ✅ | `summon-bond-rules.ts`; `summon-bond-dialog.ts`; `summon-bond-bind.ts`; `summon-bond.hbs`; `familiar-actor-factory.ts`; `tests/summon-bond-*.test.ts` | Whitelist **7** Attack-Specials; Kosten **4×X**; MR-Band-Caps **4 / 8 / 8**; Bond-Wahl **Push** oder **Pull**; kein Token Generator. | erledigt (Steps 3–4, `a5e55122` + `7fedcee3`). |

---

## C. Artefakte

| ID | Status | Fundstellen (Datei:Zeile) | Was im Code steht | Was zu tun ist |
|---|---|---|---|---|
| **C1** | ⚠️ | `item.d.ts` `artifactRank`; `validateArtifactFunctionBudget` / `countArtifactProgressionFunctions`; Divinity max 1 in `artifact-actor-rules.ts`; Echo skip Budget; `DIVINITY_ARTIFACT_CATALOG_KEYS` (**1** von 8) | Rank + Budget-Validator + Divinity-Cap implementiert; Echo-Budget-Ausnahme. | **Offen:** Vollständiger Divinity-Katalog (acht Keys) — Offene Frage 7. Sonst erledigt (Step 10, `534b13e1`). |
| **C2** | ✅ | `getSlotPowerAccessHint` (kein `SLOT_POWER_ACCESS`); `isPassiveReinforcementAllowedOnSlot`; Node Editor; `docs/Rules/Canonical/Artifacts.md`; `tests/artifact-rules.test.ts` | Beliebige Power/Stone Function pro Slot; nur Passive Reinforcement Ring/Amulett. | erledigt (Steps 10 + 13, `534b13e1`, `3580717c`). |
| **C3** | ✅ | `ATTRIBUTE_ACCESS_BY_SLOT` / `isAttributeAllowedForStoneFunctionInSlot`; `tests/artifact-rules.test.ts` | Alle sieben Attribute auf jedem Slot (nur unbekannte Slots abgelehnt). | erledigt (unverändert korrekt). |
| **C4** | ✅ | `artifact-base-derive.ts` (Veil, Body Armor/Evade exklusiv); `echo-artifact-tree-builder.ts`; `general-artifacts.ts`; `tests/artifact-body-armor-progressions.test.ts`, `soul-sigil-silver-veil.test.ts` | Body **ein** Armor- **oder** Evade-Pfad; Heavy L1=13; Veil 0/+4 Evade; Ring/Amulett volle BV-Typen; intern `headArmor`/`minorArmorForLevel` als Legacy-Hilfsnamen. | erledigt (Step 8, `8516d30b`). |
| **C5** | ✅ | `baselineLevelForSlot` / `isBaseValueSlotUnlocked`; genutzt in `artifact-base-derive.ts`, Node Editor, Echo-Trees; `tests/artifact-rules.test.ts` | A@1 / B@4 / C@7 mit verschobener Tabellenstufe für B/C. | erledigt (Step 9, `47458bce`). |
| **C6** | ✅ | `scaleWeaponSpecial` / Special-Stack in Combat + Trees | Volle Progression; gleiche Special-IDs addieren. | erledigt (Step 11, `f1734ebe`). |
| **C7** | ✅ | `isBaseValueTypeAllowedForSlot` (kein neues `thrownRange`); `effectiveArtifactThrownRange` / Returning-Paarung; Legacy-`thrownRange` nur Derive/Migration | Thrown als Weapon-Property 4…24 m; Returning automatisch; `thrownRange` nicht wählbar. | erledigt (Steps 7 + 11, `2feb2c45`, `f1734ebe`). |
| **C8** | ✅ | Slot-BV-Whitelist; Ring/Amulett remapped Types; Legacy `minorFeature`/`thrownRange` in Typen + Echo-Remap | Neue Picks ohne `minorFeature`/`thrownRange`; Tunneling über Movement/notizen. | erledigt (Steps 7 + 11, `2feb2c45`, `f1734ebe`). |
| **C9** | ✅ | `tunnelingMetersForLevel` `Math.ceil`; halbierte Movement-Baselines `Math.ceil` in `artifact-base-derive.ts` | Halbierte Artifact-Werte aufrunden (Tunneling, Minor-Movement). | erledigt (Step 11, `f1734ebe`). |
| **C10** | ✅ | Penetration in `weapons.ts` / combat; Dragon Claws; kein Summon Token Generator (nur Legacy-Cleanup-Kommentare); D1 MR≥2 | Brutal Impact + Token Generator aus Runtime entfernt; Empowerment über Stone-Power-Support-Picks. | erledigt (Steps 2 + 11, `f1734ebe`). MR1-Tabellen in Compendia: D1 + Step 13. |

Regelwerk-Check: Function Budget `10089–10099`; Slot Power Access `10104–10106`; Thrown `10165–10182`; Body/Veil `10280–10377`; Base Value B `9975–9980`; Rounding `10733`; Waffen Penetration `5711–5718`.

---

## D. Power Compendium

| ID | Status | Fundstellen (Datei:Zeile) | Was im Code steht | Was zu tun ist |
|---|---|---|---|---|
| **D1** | ✅ | `reaction.ts` Attack Reflection (MR≥2, PL 1–16); `reaction-eligibility.ts`; `docs/Rules/Canonical/Reactions.md` (Step 13); `tests/attack-reflection.test.ts` | MR-Gate ≥2; Uses nach MR-Tabelle; Canonical ohne MR1-Zeile für Reflection. | erledigt (Step 12 + 13, `91f89f2c`, `3580717c`). |

---

## E. Neu (12.12.2026) — Nachtrag

| ID | Status | Fundstellen (Datei:Zeile) | Was im Code steht | Was zu tun ist |
|---|---|---|---|---|
| **E1** | ⚠️ | `generic.powerWeaving` `stone-powers.ts` ~411; `weave-*`; Powers-Tab Presets; radial; `attack-executor` / `attack-roll-handler`; `damage-dialog` specials-before-damage; Alias `movementEnhancement`→`powerWeaving` | Stone Ability + Tiers + Presets + ein Angriffswurf + shared Raise-Pool + Specials vor Damage: **ja**. Movement Enhancement Katalog-Eintrag: **weg**. | **Rest:** (1) gleiche Ziele / Standard Attack als Weave-Teil; (2) Raise-Text Memories explizit; (3) ME-Reste in Canonical `Passives.md`/`Movement.md` + Testnamen; (4) Journals schon Power Weaving, Canonical Actives teils sync. |
| **E2** | ❌ | `src/rules/memories.ts` (`used`, `memoriesEligibleForCheck` **blocks combat** ~187); skill-dialog OOC; attack card Free Raises = Intellect pool only (`attack-executor` ~1591+, `consumeFreeRaises`); Safe Haven `clearAllMemoryUsed` | Memories + USED + Safe Haven Clear **fertig**. Memory Free Raises **nur** trainierte Profession/Ritual **außerhalb** Kampf. | **Neu:** Eligibility Kampf öffnen; Attack/Casting-Karte Memory-Auswahl; vor dem Wurf binden (+0 TN), bei Miss verbraucht; Chat zeigt Memory-Namen; stapeln; faded = 0. |

### E1 — Detailprüfung

| Thema | Befund |
|---|---|
| Movement Enhancement | Live-Ability entfernt; Alias bleibt. Packs/Journals: Power Weaving. Stale: `docs/Rules/Canonical/Passives.md:1545`, `Movement.md:125`; Testtitel `movement-reduction` / `passive-expanded`. `extraMoveMeters` bleibt für andere Boni (z. B. Regeneration). |
| Stone-Powers-Dialog | Generics → General-Karten; Tiers aus `power.tiers` (1·2 / 1·3 / 1·4 / every·4). Kein Sonder-UI nötig. |
| Ein Wurf | Ein Attack Card / Primary-Power; Specials gemerged; ein Roll. |
| Raises Gewebe | Ein `raiseContext` / ein Pool fürs ganze Gewebe — passt zur Regel „einmal fürs Gewebe“. Memory-Free-Raises auf der Karte fehlen (E2). |
| Presets | `system.weavePresets` + Powers-Tab; daneben nur `powerFavorites` (Einzelpowers). |
| Lücken vs. Nachtrag-E1 | **gleiche Ziele**; **Standard Attack** zählt als Weave-Teil; Support ohne Trefferwurf; Canonical ME-Cleanup. |

### E2 — Detailprüfung

| Thema | Befund |
|---|---|
| Speicher | `system.memories[]` (`id`, `kind`, `title`, `text`, `used`, `state`) |
| USED | `used: boolean`; Clear in Safe Haven Rest |
| OOC | Skill-/Ritual-Dialog mit Memory-Checkboxen |
| Kampf-Gate | `memoriesEligibleForCheck` → `actorInActiveCombat` = false |
| Attack Free Raises | Intellect/Shared Stone-Pool; Spieler-Input Free Raises oft disabled/auto |
| Chat | Memory-Name auf Attack-Karte: fehlt |

Regelwerk-Check (Homebrewery `(6)`): Memories combat `3020–3028`; Power Weaving `7656–7665` (same targets, Standard Attack, Raises once); Combat Raises Intellect **or Memories** `6162`.

---

## 1. Weitere Fundstellen alter Begriffe

Suche im Projekt (ohne `node_modules`, `dist`, `dist-release`, Agent-Transcripts). **Step-14-Re-Check:** `src/` und `docs/Rules/Canonical/` haben **keine** aktiven Regel-Falschbegriffe mehr zu Colorless Recovery (Ability), Brutal Impact, Summon Token Generator, `SLOT_POWER_ACCESS`, permanent Colorless 1:1, oder wählbarem `thrownRange` BV — nur Legacy-Migration/Kommentare (`colorless-recovery.ts`, `thrownRange`/`minorFeature` in Typen für Echo-Remap). Packs unter `src/packs/` ebenfalls sauber. Historische Tabellen unten = Snapshot vor Steps 1–13.

Meta-Dateien `Regelaenderungen_fuer_Foundry.md` und `CHANGELOG.md` nur wo relevant erwähnt.

### Colorless Recovery

| Datei | Zeile(n) |
|---|---|
| `src/stones/stone-powers.ts` | 1035 |
| `src/stones/colorless-recovery.ts` | 2, 231 |
| `src/stones/colorless-stones.ts` | 8, 18, 219 |
| `src/stones/stone-powers-dialog.ts` | 2441, 2443, 2446, 2450, 2455, 3473 |
| `src/combat/action-economy.ts` | 2501 |
| `src/packs/rules-core/journal_combat-core_WAuygHnI7h0u6hel.json` | 120, 288 |
| `src/packs/rules-core/journal_stones-progression_gwMsbERZl0cECCA9.json` | 15 |
| `src/packs/rules-quickref/journal_stones-quick-reference_v7fXECAVHPDCPssG.json` | 15 |
| `src/packs/rules-quickref/journal_player-cheat-sheets_Tkn16Bi7Ot5BzzaI.json` | 15, 36 |
| `tests/character-print-basics.test.ts` | 232 |
| `tests/stone-powers.test.ts` | 1026, 1036 |
| `tests/colorless-recovery.test.ts` | 82 |
| `docs/Rules/Canonical/Players_Handbook.md` | 1595, 6549, 6560, 6565, 6573, 6620, 6621, 6622, 6756, 6761, 7286, 8508, 10318, 10372 |
| `docs/Rules/Canonical/Passives.md` | 1046, 1051 |
| `docs/Rules/Canonical/ActiveBuffs.md` | 547 |
| `CHANGELOG.md` | 1471, 1663 |
| `Regelaenderungen_fuer_Foundry.md` | 18, 26 |

Weitere Legacy-Kopien unter `docs/Rules/_incoming*`, `docs/Rules/Destroyed_Faith_*`, `docs/audits/`, `scripts/_batch9-artifact-dump.json`.

`Destroyed_Faith_Regelwerk_Homebrewery.txt`: **0** Treffer (bereits Inspire).

### Minor Armor

| Datei | Zeile(n) |
|---|---|
| `src/documents/actor.ts` | 1189 |
| `src/utils/artifact-rules.ts` | 567 |
| `src/utils/artifact-base-values.ts` | 77, 268 |
| `src/utils/artifact-base-derive.ts` | 199 |
| `docs/Rules/Canonical/Artifacts.md` | 317, 415, 795, 815, 944, 965 |
| `Regelaenderungen_fuer_Foundry.md` | 61 |

Plus Legacy unter `docs/Rules/_incoming*`, `docs/audits/*`.

### Minor Slot Feature

| Datei | Zeile(n) |
|---|---|
| `src/utils/artifact-rules.ts` | 387 |
| `docs/Rules/Canonical/Artifacts.md` | 322 |
| `Regelaenderungen_fuer_Foundry.md` | 91 |

Plus Legacy `_incoming*` / audits.

### Thrown Range

| Datei | Zeile(n) |
|---|---|
| `src/utils/artifact-rules.ts` | 379, 540 |
| `src/utils/artifact-base-derive.ts` | 262 |
| `src/artifacts/echo-artifact-tree-builder.ts` | 563 |
| `docs/Rules/Canonical/Artifacts.md` | 320, 483, 1623 |
| `Destroyed_Faith_Regelwerk_Homebrewery.txt` | 10169 (Tabellenüberschrift der Property-Range; kein BV-Typ mehr) |
| `Regelaenderungen_fuer_Foundry.md` | 91 |

### Brutal Impact

| Datei | Zeile(n) |
|---|---|
| `src/utils/special-effects.ts` | 418 |
| `src/utils/weapons.ts` | 71, 103, 111, 127 |
| `src/dice/damage-dialog.ts` | 3973, 4001, 4002, 4271, 4331, 4339 |
| `src/dice/mark-floor.ts` | 32 |
| `src/combat/large-damage-pool.ts` | 6, 27 |
| `src/combat/autofire-shared-damage.ts` | 45 |
| `src/combat/aoe-melee-resolution.ts` | 287 |
| `src/artifacts/echo-artifact-tree-builder.ts` | 89, 286, 290 |
| `src/artifacts/node-editor.ts` | 1763 |
| `src/utils/echo-artifacts.ts` | 948 |
| `src/utils/artifact-rules.ts` | 324, 606 |
| `src/utils/artifact-base-derive.ts` | 61 |
| `src/packs/echo-artifacts/item_dragon_claws_level_7_1_oPq8mBZ2EHoBIA3r.json` | 34 |
| `src/packs/echo-artifacts/item_dragon_claws_level_8_1_Ti2qUEi5diTEzxp7.json` | 34 |
| `src/packs/echo-artifacts/item_dragon_claws_level_9_1_M2jKTB7e8SUBsHXb.json` | 34 |
| `src/packs/echo-artifacts/item_dragon_claws_level_10_1_GsYR4D1UxZ5DkclA.json` | 34 |
| `src/packs/rules-core/journal_combat-core_WAuygHnI7h0u6hel.json` | 141, 309 |
| `src/packs/rules-quickref/journal_combat-quick-reference_dBFecDsYqVbD9Q2u.json` | 78 |
| `src/packs/rules-core/journal_equipment-magic-powers_BLoRfQiPJehabihw.json` | 36 |
| `src/packs/rules-world/journal_dragonborn_PtRWDDeG3NCDtdeF.json` | 15 |
| `tests/large-damage-pool.test.ts` | 33, 38 |
| `tests/autofire-shared-damage.test.ts` | 83 |
| `tests/weapon-specials.test.ts` | 25 |
| `tests/mark-floor.test.ts` | 80 |
| `Regelaenderungen_fuer_Foundry.md` | 97 |

`Destroyed_Faith_Regelwerk_Homebrewery.txt`: **0** (Waffen dort Penetration).

### Exceptional

Kein Artifact-Rang. Nur Profession-TN / Fluff:

| Datei | Zeile(n) |
|---|---|
| `Destroyed_Faith_Regelwerk_Homebrewery.txt` | 2580, 11717 |
| `docs/Rules/Canonical/Players_Handbook.md` | 2579, 10480 |
| `src/packs/rules-core/journal_character-creation_59olICKXQdHCbPc2.json` | 120 |
| `src/packs/rules-core/journal_advanced-optional_djQw0Ds61nzD9yDD.json` | 15 |

### Divine Relic

Exact `Divine Relic`: **0**.

Klein geschrieben „divine relic(s)“ (Lore, kein Rank):

| Datei | Zeile(n) |
|---|---|
| `Destroyed_Faith_Regelwerk_Homebrewery.txt` | 1192, 9011, 9015 |
| `docs/Rules/Canonical/Players_Handbook.md` | 1161, 9096, 9101 |
| `src/packs/rules-core/journal_rituals-summons-artifacts_zZ7boExiTnTKKLmi.json` | 15 |
| `src/packs/rules-world/journal_world-setting_wkm1AChNBACCS0ZI.json` | 141 |

### attributeAccess / slotPowerAccess

Exact camelCase: **0**.

Verwandte Konstanten:

| Symbol | Datei:Zeile |
|---|---|
| `ATTRIBUTE_ACCESS_BY_SLOT` | `src/utils/artifact-rules.ts:425`, `735`; `src/utils/echo-artifacts.ts:77`; `tests/artifact-rules.test.ts:10,70,71,75,77` |
| `SLOT_POWER_ACCESS` | **entfernt** (Step 10); Hinweis jetzt `getSlotPowerAccessHint` |

### MR1-Zeilen (relevant)

| Fundstelle | Inhalt |
|---|---|
| `docs/Rules/Canonical/Reactions.md:1523` | Uses-Text „1 use at MR 1–3“ |
| `docs/Rules/Canonical/Reactions.md:1527` | Tabellenzeile Mastery Rank **1** für Attack Reflection |
| `docs/audits/golden/mechanics-breakdown.json:1451` | `reaction-parry-reflection` rank 1 |
| `src/utils/powers/templates/reaction.ts:509–517` | PL-1-Zeile für Reflection (`+1d8`) |
| Diverse `Math.max(1, masteryRank)` | Floor, kein Tabellen-MR1 (z. B. Sheets, Skill-Checks) |

MR1 als **Charakter-Start** ist laut Homebrewery abgeschafft (Start MR 2); Foundry-Clamps erlauben weiterhin 1.

---

## 2. Offene Fragen

1. **Inspire — Timing im Round-Ablauf.** Homebrewery `6761`: Vergabe „During Preparation“, Stones sofort Ready inklusive derselben Preparation Phase. Unklar für die Implementierung: vor oder nach Absorption-Ready-Eingang (`6588`), vor/nach Confirm der Stone-Abilities, und ob der Geber Inspire und andere Influence-Abilities in derselben Preparation kombinieren darf. Text sagt nicht „once per combat“ (im Gegensatz zur alten Colorless Recovery).

2. **Attack Reflection / D1 Quelle.** Im Homebrewery-Kern gibt es keinen Eintrag „Attack Reflection“ (Reactions verweisen auf separates Power Compendium, `6977`). Canonical `Reactions.md` hat noch MR1. Welche Tabelle gilt für Foundry — Compendium-MR-Tabelle ab MR 2, oder das aktuelle PL-1–16-Modell in `reaction.ts`?

3. **Colorless 2:1 vs. Creation-Kurztext.** Homebrewery Core Chain `6543–6544` = 2:1; Character-Creation Step-1-Kasten `1844` sagt noch „at 1:1“. Welcher Satz gilt für Foundry/UI-Texte?

4. **Bound Stones in Recovery.** Regel: Sealed und Bound kehren nicht über Recovery zurück. Code reserviert `sustained + sealed + burned` (`action-economy.ts` Stone-Pool-Reserved). Ob Bound-Attribute-Steine denselben Room-Abzug brauchen, ist im Recovery-Code nicht klar ausgewiesen.

5. **Summon Special Caps „4 / 8 / 8“.** B1 nennt die Zahlen; Homebrewery mappt sie auf MR 2–3 / 4–5 / 6+ (`9588`). Ist das die verbindliche Band-Zuordnung?

6. **C10 „kein eigenes Active Buff Empowerment“.** Homebrewery Echo-Artefakte (z. B. Stonebound `3366`) nutzen ausdrücklich *Stone Power Support* für Active Buff Empowerment — das ist erlaubt. Unklar, ob Foundry-Felder wie `getActiveBuffEmpowermentUsesPerRest` / `empower-buff-*`-Picks als verbotenes „eigenes“ Empowerment oder als erlaubter Support gelten.

7. **Divinity-Katalog.** Regel: acht Divinities existieren. Im Code kein Katalog — welche acht IDs/Items gehören dazu, bevor Cap-1 durchsetzbar ist?

### Nachtrag E — offene Fragen (nicht raten)

8. **Standard Attack im Weave.** Zählt „Standard Attack“ als synthetischer Teil ohne Power-Item (Martial/Spell Standard)? Darf ein Preset „Hex + Standard Attack“ speichern, und wie wird der Standard-Teil im Radial/Dialog gewählt?

9. **Gleiche Ziele.** Bei Single-Target klar. Bei Instant AoE / Split / Autofire: muss die Zielmenge **identisch** sein (kein Weave mit unterschiedlichen AoE-Fußabdrücken), und blocken wir Split/Autofire im Weave vorerst?

10. **Support ohne Trefferwurf.** Wenn alle Teile willige Allies/Support ohne Attack Roll sind: überspringen wir die Attack Card ganz und gehen direkt zu Effects? Welche Teile sind „needsAttackRoll=false“?

11. **E2 + Intellect Free Raises.** Addieren Memory- und Intellect-Free-Raises auf derselben Attack Card? Reihenfolge der UI (Stone auto-fill vs. Memory-Picker)? Wer darf Memory wählen — Owner only?

12. **E2 Chat / Narration.** Reicht Memory-**Titel** auf der Chat-Karte, oder Pflichtfeld für den Ein-Satz-Flavour („I think of the burning house“)?

13. **E2 Profession-Checks im Kampf.** Eligibility heute: kein Memory, sobald der Actor in Active Combat ist — auch für OOC-artige Profession Checks während Combat. Soll E2 **nur** Attack/Casting öffnen, oder auch Profession/Ritual **während** Combat?

---

## Umsetzungsplan

### Historisch A–D (erledigt in 0.9.901)

Kleine, testbare Schritte zuerst. Pro Schritt betroffene Dateien.

1. **A2 permanente Colorless 2:1**  
   `src/progression/v099-rules.ts`, `v099-respec-dialog.ts`, `v099-respec-flow.ts`, Character-Sheet Stone-UI, `documents/actor.ts`, `tests/v099-stone-ranks.test.ts`, Import-Validierung.  
   *Test:* Convert braucht 2 unassigned; Cap = floor((total−2)/2).

2. **C10 Brutal Impact → Penetration (Daten)**  
   `src/utils/weapons.ts`, `special-effects.ts` (Eintrag entfernen/ersetzen), Dragon Claws Builder + Echo-Packs, `echo-artifacts.ts`, Equipment-Journale.  
   *Test:* Waffenkatalog und Claws matchen Homebrewery-Penetration-Zahlen.

3. **B1 Summon-Special-Whitelist + Kosten 4×X + Caps**  
   `summon-bond-rules.ts`, `summon-bond-dialog.ts`, `summon-bond-bind.ts`, `summon-bond.hbs`, `summon-bond-workflow.test.ts`.  
   *Test:* nur 7 Specials; Challenge(6)=24 Tokens; Cap nach MR-Band.

4. **B1 Push/Pull Bond-Wahl**  
   Dieselben Bond-Dateien + `familiar-actor-factory.ts` + Combat-Apply für Push/Pull.  
   *Test:* Bond speichert `push` oder `pull`; X = Meter.

5. **A1 Recovery-Punkteökonomie (ohne Inspire)**  
   `stone-recovery.ts`, `action-economy.ts` (`applyStoneRegenAllocation`), `stone-powers-dialog.ts`, `stone-powers.hbs`, `stone-regen-allocation.test.ts`.  
   Colorless kostet 2 Punkte; alle Colorless-Quellen ohne Designation.  
   *Test:* MR 3 → max 1 Colorless + 1 Attribut oder 3 Attribute.

6. **A3 Inspire + Inspired Ledger; Colorless Recovery entfernen**  
   `stone-powers.ts`, neu/ersetzt `colorless-recovery.ts`, Dialog, Combat-Cleanup, Tests `colorless-recovery.test.ts` → Inspire-Tests.  
   *Test:* Ally erhält Ready Inspired; Recovery bietet sie nicht; Kampfende weg.

7. **C8/C7 BV-Typen streichen; Thrown Property**  
   `artifact-rules.ts`, `artifact-base-derive.ts`, `types/item.d.ts`, Node Editor, Frostbound Tree, Aggregation.  
   *Test:* kein `thrownRange`/`minorFeature`; Thrown-Range-Tabelle 4…24; Returning auto.

8. **C4 Armor/Evade-Baselines + Veil**  
   `artifact-base-derive.ts`, Body-Tree-Builder, `actor.ts` Minor-Armor-Pfad, `general-artifacts.ts`, `artifact-body-armor-progressions.test.ts`.  
   *Test:* Heavy L1 Armor-Pfad = 13; Veil-Profil; Body nur Armor **oder** Evade.

9. **C5 zentrale B/C-Verschiebung**  
   Helper + Derive/Editor/Trees/Tests.  
   *Test:* BV B auf L4 = Tabellen-L1-Wert.

10. **C2 Slot-Power-Hints entfernen; C1 Rank/Budget**  
    `SLOT_POWER_ACCESS`, Node Editor, Item-Schema Rank, Validierung Relic/Divinity, Actor-Cap Divinity.  
    *Test:* beliebige Power auf jedem Slot; Divinity max 1.

11. **C6 Stack-Audit + C9 Aufrunden + C10 Rest**  
    Special-Merge in Combat; Tunneling `Math.ceil`; Summon Token Generator entfernen; Empowerment-API bereinigen.  

12. **D1 Attack Reflection**  
    Nach Klärung Offene Frage 2: Template/Gate/Uses; Canonical `Reactions.md`; golden audit.  

13. **Docs/Packs-Sync** — ✅ (Step 13): Canonical `Artifacts.md`, `Passives.md`, `ActiveBuffs.md`, `Reactions.md`, `agent.md`; `npm run build:rules-journals` aus Homebrewery.

14. **Regression** — ✅ (Step 14, 11.12.2026): Gezielte Vitest-Batches Steps 1–12 (16 Dateien, **592** Tests, alle grün): Stones/Inspire/Regen, Summon-Bond, Artifacts/Weapon-Specials, Reactions/Parry, K9-Pack-Identity. `Foundry-Analyse` Statusspalte aktualisiert; `src/`/`docs/Rules/Canonical/` ohne Regel-Falschbegriffe (Legacy-Kommentare/Migration nur).

---

### Nachtrag E — vorgeschlagene Schritte (nach Freigabe)

Pro Schritt: Tests + ein Commit. Bei offenen Fragen 8–13 erst klären.

**E1 Rest**

15. **SoT/Docs schon ersetzt** — `Regelaenderungen_fuer_Foundry.md` + Homebrewery `(6)` im Root (Analyse-Vorbereitung). Nach Freigabe: `npm run build:rules-journals`; Canonical `Actives.md` an E1-Feinheiten; ME-Text aus `Passives.md` / `Movement.md` streichen.  
    *Test:* Journal-Inhalt enthält Power Weaving, kein Movement Enhancement; Canonical-Grep ME = 0 aktive Regeln.

16. **E1 gleiche Ziele + Standard Attack** (nach Klärung Q8–Q10)  
    `weave-eligibility.ts`, Preset-Dialog, radial option, ggf. synthetischer Standard-Attack-Teil.  
    *Test:* mismatched targets abgelehnt; Standard Attack als Teil zählt gegen Tier-Cap.

17. **E1 Raise/Support-Feinheiten**  
    Sicherstellen: shared Raises (bereits); Support-ohne-Roll-Pfad wenn freigegeben.  
    *Test:* Raise-Slots einmal pro Weave; optional no-roll Support weave.

**E2 Memory Free Raises im Kampf**

18. **Eligibility**  
    `memories.ts`: Combat-Gate lockern laut Q13; Module-Gate behalten.  
    *Test:* unused active Memories eligible on attack when in combat; faded excluded.

19. **Attack/Casting-Karte UI**  
    `attack-executor` Raise-Panel: „Memories einsetzen“ (Multi-Select unbenutzter aktiver Memories); Flags `memoryFreeRaiseIds` / count; Chat-Label mit Memory-Titeln (+ optional Flavour Q12).  
    *Test:* UI listet nur eligible; Spieler kann wählen.

20. **Spend on roll**  
    `attack-roll-handler`: Memory Free Raises zu `freeRaiseSlots` addieren; `markMemoriesUsed` auch bei Miss; mit Intellect-Pool kombinieren (Q11).  
    *Test:* Miss markiert USED; Safe Haven clears again; stack 2 Memories = 2 Free Raises.

21. **Regression E** — weave + memory combat tests; Foundry-Analyse E1/E2 Status aktualisieren.
