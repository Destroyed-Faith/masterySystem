# Foundry-Analyse — Regeländerungen (Stand 11.12.2026)

Stand nach Implementierung Steps 0–13 (Docs/Packs-Sync in Step 13).

Quellen:

- `Regelaenderungen_fuer_Foundry.md` (Prüfpunkte A1–D1)
- `Destroyed_Faith_Regelwerk_Homebrewery.txt` (maßgeblich bei Unklarheiten)
- Foundry-Code unter `src/`, `templates/`, `tests/`, Packs unter `src/packs/`

Hinweis: `docs/Rules/Canonical/*` (Power Compendia) und Foundry-Rules-Journale wurden in Step 13 an Homebrewery angeglichen, soweit die Regeländerungen A1–D1 betreffen. Wo verbleibende Abweichungen bestehen, gilt Homebrewery.

---

## A. Stones und Stone Abilities

| ID | Status | Fundstellen (Datei:Zeile) | Was im Code steht | Was zu tun ist |
|---|---|---|---|---|
| **A1** | ✅ | `src/stones/stone-recovery.ts:72–82`; `src/combat/action-economy.ts:2498–2553`, `2600–2637`; `src/stones/stone-powers-dialog.ts:2057–2161`; `src/stones/colorless-recovery.ts`; `templates/dialogs/stone-powers.hbs:318–323`; `tests/stone-regen-allocation.test.ts:53–61` | Budget = Mastery Rank; 1 Stein = 1 Budgetpunkt für Attribute **und** designierte Colorless. Colorless nur über Influence Colorless Recovery erholbar. Ungenutzte Punkte verfallen. Kampfende: permanente Stones → Ready; Initiative-/Absorption-Tempsteine werden bereinigt. Inspired existiert nicht. | Recovery auf **Punkte** umstellen: Attribut = 1, Colorless = 2 (alle Quellen außer Inspired). Colorless-Recovery-Designation entfernen. Inspired-Ledger ausschließen. UI/Tests/Templates anpassen. |
| **A2** | ✅ | `src/progression/v099-rules.ts:266–327` (`1:1`, Cap `total−2`, Convert braucht 1 unassigned); `src/progression/v099-respec-dialog.ts:342–344`; `src/documents/actor.ts:252–273`; Start-Slots Attribut-only: `v099-respec-flow.ts` / Character-Sheet `index >= 2` | Permanente Colorless **1:1**. Start-2-Stones bleiben Attribut (**passt**). Colorless schalten keine Attribute-Abilities frei (**passt**). | Buchhaltung auf **2:1** (`cap = floor((total−2)/2)`, Convert braucht 2 unassigned, `unassigned`/`assignmentsAreLegal`). Respec-UI, Migration, Tests (`v099-stone-ranks.test.ts` behauptet teils 2:1, prüft 1:1). |
| **A3** | ✅ | `src/stones/stone-powers.ts:107`, `1033–1050`; `src/stones/colorless-recovery.ts:18–19`, `339–382`; `src/stones/stone-powers-dialog.ts:1999–2043`, `3470–3473`; `tests/colorless-recovery.test.ts` | Vollständige **Colorless Recovery** (once/combat, Kapazität 2/4/8/16, Kosten 1/3/7/15). Kein `influence.inspire`, kein Inspired-Stone-Typ. | Ability ersetzen: Inspire 1/2/4/8 Stones an Allies in 8/16/24/32 m als Ready Inspired Colorless; nicht erholbar; Kampfende weg; Geber-Steine Exhausted. Alte Designation-Pipeline entfernen. |

Regelwerk-Check (Homebrewery): Stone Recovery `6632–6635`; 2:1 Colorless `6543–6544`, `6566–6575`; Inspire `6756`, `6761`.

---

## B. Summons

| ID | Status | Fundstellen (Datei:Zeile) | Was im Code steht | Was zu tun ist |
|---|---|---|---|---|
| **B1** | ✅ | `src/stones/summon-bond-rules.ts:63–84`, `105–121`, `151–157`, `321–397`; `templates/dialogs/summon-bond.hbs:301–325`; `src/stones/summon-bond-dialog.ts:405–416`; `src/stones/summon-bond-bind.ts:464–472`; `src/stones/familiar-actor-factory.ts:374–376`; `tests/summon-bond-workflow.test.ts:82–101` | 14 Attack-Specials (inkl. Hex/Root/…); Mark/Corrode vorhanden; **kein** Push/Pull. Kosten: Special Access 4 + je +1 für 2 Tokens; Cap fest Special(4). | Whitelist auf 7 (Challenge, Lacerate, Slow, Blight, Mark, Corrode, Push/Pull). Kosten **4×X**. MR-Caps **4 / 8 / 8** (MR 2–3 / 4–5 / 6+ laut Homebrewery `9585–9588`, `9596–9610`). Bond-Wahl Push vs Pull; X = Meter. Docs/Tests/Packs. |

---

## C. Artefakte

| ID | Status | Fundstellen (Datei:Zeile) | Was im Code steht | Was zu tun ist |
|---|---|---|---|---|
| **C1** | ⚠️ teilweise (Rank/Budget im Code; Divinity-Katalog unvollständig) | `src/types/item.d.ts:955–972`; `src/utils/artifact-stone-functions.ts:77–98`; `src/utils/artifact-rules.ts:394–406`; `src/utils/artifact-actor-rules.ts:218–219` | Drei Progression-Picks (Power/Stone Function). Vier Stone-Function-Arten vorhanden. **Kein** Rank Artifact/Relic/Divinity, kein Function-Budget-Validator, kein Divinity-Cap 1/Charakter. Echo-Einträge können Budget überschreiten (laut Regel erlaubt). | Rank-Feld + Validierung: Artifact 2P+1SF oder 3P; Relic 2SF+1P; Divinity ≤3 SF, max 1/Charakter, Katalog der acht. Passive Reinforcement nicht mitzählen. |
| **C2** | ✅ | `src/utils/artifact-rules.ts:487–528` (`SLOT_POWER_ACCESS`); `src/artifacts/node-editor.ts:665–667`; `docs/Rules/Canonical/Artifacts.md:406–416`; `tests/artifact-rules.test.ts:119–127` | Alte Slot→Power-Matrix noch als Hint im Node Editor. Picker filtert faktisch kaum. Passive Reinforcement weiter an Ring/Amulett in der Matrix. | `SLOT_POWER_ACCESS` entfernen/ersetzen. Nur Passive Reinforcement auf Ring/Amulett beschränken. Canonical + Packs + Tests. |
| **C3** | ✅ passt | `src/utils/artifact-rules.ts:419–434`; `src/artifacts/node-editor.ts:108–117`; `tests/artifact-rules.test.ts:67–81`; Kommentar `src/utils/echo-artifacts.ts:77` | Jeder Slot akzeptiert alle sieben Attribute für Stone Functions. | Optional nur Umbenennen von `ATTRIBUTE_ACCESS_BY_SLOT` (Name suggeriert noch eine Slot-Tabelle). |
| **C4** | ⚠️ teilweise (Canonical Step 13; Code nutzt noch `minorArmor`-Hilfsnamen) | `src/utils/artifact-base-derive.ts:110–127`, `199–202`; `src/artifacts/echo-artifact-tree-builder.ts:221–244`; `src/documents/actor.ts:1149–1189`; `src/utils/artifact-rules.ts:567–572`, `718–720`; `src/utils/general-artifacts.ts:125–145`; `tests/artifact-body-armor-progressions.test.ts` | „Minor Armor“; Body trägt Armor **und** Evade auf Slot A; alte Paarband-Tabellen (Heavy L1=12, nicht 13); kein Rüstungstyp **Veil**; Ring/Amulett nur `minorFeature`. Soul Sigil = „Silver Veil“ mit Light+Evade-Dualpfad. | Body: **ein** BV Armor **oder** Evade, +1/Level auf Typ-Basis (Heavy 13→22). Head/Feet/Ring/Amulett: +1 alle 2 Level. Veil-Profil 0 Armor / +4 Evade. Ring/Amulett: Damage, Armor, Evade, Movement, Weapon Special. Minor-Armor-Pfad entfernen/umbenennen. |
| **C5** | ⚠️ teilweise | Unlock: `src/artifacts/node-editor.ts:291–307`; `src/utils/artifact-base-values.ts:188–190`; Shift nur teilweise: `getMinorMovementBaselineB` `artifact-rules.ts:581–588`; Editor `node-editor.ts:688–711` nutzt Roh-Level | Unlock A@1 / B@4 / C@7 ist da. Verschobene Tabellenwerte für B/C fehlen zentral (B startet mit L1-Wert bei Artifact-L4 usw.). | Zentral `baselineLevelForSlot(slot, level)`; in Derive, Editor, Tree-`valueAt`, Tests nutzen. |
| **C6** | ✅ | `src/utils/artifact-base-derive.ts:36–77` (`scaleWeaponSpecial`); Heartseeker-Stack `echo-artifact-tree-builder.ts:741–754`; Brutal Impact noch in Baseline/Dragon Claws | Volle Progression pro Special; gleiches Special kann addieren (Beispiel vorhanden). Alte „ein voll / weitere reduziert“-Logik nicht gefunden. Brutal Impact noch als Special. | Combat-Pipeline auf Addieren gleicher Special-IDs prüfen. Brutal Impact → Penetration (siehe C10). |
| **C7** | ⚠️ teilweise (Thrown-Property; Legacy-`thrownRange` in Typen) | `src/utils/artifact-rules.ts:363–388`, `540–544`; `src/utils/artifact-base-derive.ts:262–265` (6…15 m); `echo-artifact-tree-builder.ts:391–400`; `artifact-node-options.ts:146–158` (Thrown nicht als Free Trait) | `thrownRange` ist Base Value; Range-Tabelle falsch; Returning nicht automatisch an Thrown gekoppelt. | BV-Typ entfernen. Thrown als Weapon Property mit 4…24 m; `max(base, artifact)`; Returning immer dabei. Frostbound migrieren. |
| **C8** | ⚠️ teilweise (Legacy-`minorFeature`/`thrownRange` remap only) | `artifact-rules.ts:374`, `387`, `710`, `720`; `types/item.d.ts:890–898`; `echo-artifact-tree-builder.ts:260–265`; `tests/artifact-rules.test.ts:99–104` | `minorFeature` („Minor Slot Feature“) und `thrownRange` existieren und werden genutzt. | Typen löschen/remappen (Tunneling → Movement; Spell Focus → `spellFocus`; Returning über Thrown-Property). |
| **C9** | ⚠️ teilweise | Homebrewery `10733`; Code: `echo-artifact-tree-builder.ts:95–99` (`Math.floor` für Tunneling); kein generelles Artifact-Half-Round-Up | Regel: halbierte Werte immer aufrunden. Tunneling rundet ab. | Halbierte Artifact-Bewegung (Graben/Flug/Fahrzeug) mit `Math.ceil`; Tests. |
| **C10** | ✅ (Penetration, Token Generator entfernt; MR1-Tabellenzeilen in Powers prüfen Step 14) | Brutal Impact: `weapons.ts:71,103,111,127`; `special-effects.ts:418`; Dragon Claws `echo-artifact-tree-builder.ts:89–93,286–290`; Summon Token Generator: `summon-bond-rules.ts:73–77`; Empowerment: `artifact-rules.ts:627–630`, Echo-Picks mit `empower-buff-*`; MR1-Clamps überall `Math.max(1, …)` | Waffenkatalog und Dragon Claws noch Brutal Impact (Regelwerk: Penetration). Summon Token Generator noch referenziert. Active-Buff-Empowerment-Support über Stone Power Support im Regelwerk erlaubt; separates Artifact-Empowerment-API prüfen. MR1 als Charakter-Rank in Formeln noch als Floor. | Waffen/Specials → Penetration. Token Generator entfernen. Artifact-Empowerment nur als Stone Power Support belassen. MR1-Zeilen in Tabellen/Powers entfernen (Spielstart bleibt MR 2). |

Regelwerk-Check: Function Budget `10089–10099`; Slot Power Access `10104–10106`; Thrown `10165–10182`; Body/Veil `10280–10377`; Base Value B `9975–9980`; Rounding `10733`; Waffen Penetration `5711–5718`.

---

## D. Power Compendium

| ID | Status | Fundstellen (Datei:Zeile) | Was im Code steht | Was zu tun ist |
|---|---|---|---|---|
| **D1** | ✅ (MR≥2 Gate, Uses-Tabelle; Canonical Reactions.md MR 2+) | Foundry: `src/utils/powers/templates/reaction.ts:498–517` (PL 1–16, `+lvl d8`); Canonical noch MR1: `docs/Rules/Canonical/Reactions.md:1523`, `1527`; Eligibility: `src/combat/reaction-eligibility.ts:324–356` | Reaction als Power-Level-Tabelle ab PL 1, kein `minMasteryRank: 2`, keine MR-Uses/Combat-Caps aus der MR-Tabelle. Passive Parry / Stone Parry / Riposte sind eigene Systeme. | Gegen Power Compendium / D1: MR1-Zeile streichen, Start MR 2; Foundry-Gate und Uses-Modell an die maßgebliche Tabelle anbinden (siehe Offene Fragen — Reflection steht nicht im Homebrewery-Kern). |

---

## 1. Weitere Fundstellen alter Begriffe

Suche im Projekt (ohne `node_modules`, `dist`, `dist-release`). Meta-Dateien `Regelaenderungen_fuer_Foundry.md` und `CHANGELOG.md` nur wo relevant erwähnt.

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
| `SLOT_POWER_ACCESS` | `src/utils/artifact-rules.ts:487`; `src/artifacts/node-editor.ts:51,665,1158`; `tests/artifact-rules.test.ts:13,122` |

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

---

## Umsetzungsplan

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

14. **Regression**  
    Bestehende Stone-/Artifact-/Summon-/Weapon-Tests grün; gezielte Playtests: Recovery MR3 mit Colorless, Inspire in Preparation, Bond Push, Body Armor L1/L10, Thrown Returning.
