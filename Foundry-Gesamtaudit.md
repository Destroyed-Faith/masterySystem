# Foundry-Gesamtaudit

**Stand:** 12.12.2026 abends · **SoT:** `Destroyed_Faith_Regelwerk_Homebrewery.txt` · **Powers:** Power Compendium  
**Methode:** nur lesen; Canonical/`docs/Rules/Canonical/` und andere Kopien sind keine Quelle (Abweichung = Befund).

---

## Übersicht

| Kapitel | ✅ | ⚠️ | ❌ | ➖ | Wichtigster Befund |
|---|:---:|:---:|:---:|:---:|---|
| 1 Mastery / Glossar (S. 36–44) | 1 | 1 | 0 | 0 | Pool/Keep korrekt; Glossar nicht als Sheet-Tooltips |
| 2 Charaktererschaffung (S. 45–75) | 6 | 0 | 0 | 0 | Startpaket MR 2 / Stones / Memories / Professions stimmen |
| 3 Playable Echoes (S. 75–125) | 1 | 1 | 0 | 0 | Dragon Claws Pen/Precision korrekt; Lyrian→Elorian-Naming |
| 4 Powers / Passives / Starter (S. 126–133) | 3 | 1 | 0 | 0 | PL-Cap und Passive Slots OK; Technical Name nicht sichtbar |
| 5 Schticks / Disadv. / Sprachen (S. 133–147) | 2 | 0 | 1 | 0 | Sprachenliste weicht ab (Mustelic fehlt; Infernal/Elorian) |
| 6 Ausrüstung (S. 147–161) | 8 | 1 | 2 | 0 | Waffen/Pen OK; Two-Weapon und Fahrzeug-Speed fehlen |
| 7 Würfe und Proben (S. 164–173) | 5 | 1 | 0 | 0 | Profession Crit refresht Tyhran Day statt Safe Haven |
| 8 Stone Abilities (S. 174–184) | 14 | 1 | 0 | 0 | Recovery/2:1/Inspire/Weaving OK; Absorption-Legacy-Pfad |
| 9 Powers und Angriffe (S. 185–216) | 10 | 0 | 1 | 0 | **Standard Attack** nicht als freie Radial-Option |
| 10 Specials / Manöver (S. 217–225) | 4 | 1 | 0 | 0 | Mark/Hex/Corrode+Pen/All-Out OK; Reckless vs All-Out |
| 11 Health / Fear / Tod / Rast (S. 226–237) | 3 | 3 | 0 | 0 | Death Moves OK; Incapacitated als 6. Bar; Exposure manuell |
| 12 Progression (S. 238–244) | 2 | 1 | 0 | 0 | XP→MR-Tabelle OK; MR1 weiterhin speicherbar |
| 13 Rituale (S. 245–262) | 4 | 0 | 0 | 0 | 16 Core Rituals + Raises/Memory Free Raises |
| 14 Summons (S. 263–267) | 4 | 1 | 2 | 0 | Specials/4×X OK; Shared Defense & Band-Caps fehlen |
| 15 Artefakte (S. 268–314) | 14 | 1 | 0 | 0 | BV/Budget/Thrown/Body/Veil weitgehend SoT; Divinity-Katalog dünn |
| 16 Spickzettel / Anhang (S. 315–331) | 3 | 1 | 0 | 0 | Journals aus SoT; keine eigenen Table-Cards-Journals |

---

## 1. Mastery System, Glossar (S. 36–44)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 1.1 | Pool = Attribut, Keep = MR (Attribute k MR; S. 39/165) | ✅ | `src/dice/roll-handler.ts:1289+`; `src/rules/skill-check.ts:559-560`; `src/sheets/character-sheet.ts:4674` | — | — |
| 1.2 | Glossarbegriffe in Tooltips/Journals = Glossar S. 39–44 | ⚠️ | `src/packs/rules-quickref/journal_core-terms_4mZjjBpPyrkBa2M0.json:15`; Sheet-Tooltips generisch | Quickref fasst Kernterme; kein volles Glossar und keine durchgängigen Glossar-Tooltips am Sheet | C |

---

## 2. Charaktererschaffung (S. 45–75)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 2.1 | Start MR 2 (S. 45/242) | ✅ | `src/utils/mastery-rank-sync.ts:12-33`; `src/utils/constants.ts:184-185` | 0 Lifetime XP → MR 2 | — |
| 2.2 | Attribute 4/4/3/3/2/2/2 (S. 60) | ✅ | `src/utils/constants.ts:58-59`; `src/progression/v099-rules.ts:46-48`; Tower-Wizard-Validation | — | — |
| 2.3 | 2 Start-Stones, nur Attribute, kein Colorless (S. 60/174) | ✅ | `src/progression/v099-rules.ts:207-210,266-282`; `tower-wizard-validation.ts:61-62` | Cap bei 2 Stones = 0 Colorless | — |
| 2.4 | Echo Imprints ≤ MR, Attr 4+ (S. 62) | ✅ | `src/rules/echo-imprints.ts`; `src/rules/data/echo-imprints-data.ts` (28) | — | — |
| 2.5 | Vier Professionen Rang 2 (S. 64) | ✅ | `src/utils/constants.ts:63-64`; `src/rules/specializations.ts:238-248` | — | — |
| 2.6 | Memories: Background first; `system.memories[]`; 1×/Safe Haven; faded; Free Raises Profession + Kampf (S. 73–74) | ✅ | `src/rules/memories.ts`; `src/utils/safe-haven-rest.ts:214-217`; Attack Card Free Raises `attack-roll-handler.ts` | Optional-Modul-Flag; sonst SoT | — |

---

## 3. Playable Echoes (S. 75–125)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 3.1 | Echo-Daten / Imprints / Artifacts wie gedruckt | ⚠️ | `src/utils/echo-artifacts.ts`; Packs `src/packs/echo-artifacts/`; Journals `rules-world` | Spot-Check: Struktur und Kataloge vorhanden. Systematisches Rename SoT **Lyrian** → Code **Elorian**. Kein vollständiger Zeilenabgleich aller Echo-Artifacts in diesem Audit | B (Naming) / C (Rest) |
| 3.2 | Dragon Claws: Pen B L4:2 / L7:4 / L10:6; Precision C | ✅ | `src/artifacts/echo-artifact-tree-builder.ts:85-93,307-310` | Deckungsgleich SoT | — |

---

## 4. Powers wählen, Passives, Starter Powers (S. 126–133)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 4.1 | Martial oder Spell (S. 127) | ✅ | `tower-wizard-guided.ts`; `item.d.ts` `isSpell` / Casting-Attribute | — | — |
| 4.2 | Passive Slots nach MR (S. 129/244) | ✅ | `src/powers/passives.ts:15-49`; `tests/passive-slots.test.ts` | MR2–8 matchen SoT; Code erlaubt zusätzlich MR1→1 Slot | — |
| 4.3 | PL-Grenze = MR × 2 (S. 126/243) | ✅ | `src/utils/calculations.ts:491-497`; Sheet-Enforce | Cap 2…16 | — |
| 4.4 | Spielerbenannte Powers: technischer Name = Regelreferenz | ⚠️ | Rename nur `item.name` (`character-sheet.ts:5890+`); Mechanik über `templateId`/`templateName` | Technical Reference in Daten, auf dem Sheet nicht neben dem Display-Namen sichtbar | C |

---

## 5. Schticks, Disadvantages, Sprachen (S. 133–147)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 5.1 | Schticks: 1 pro MR, kosmetisch, auf Sheet (S. 134) | ✅ | `character-sheet.ts:1271-1283`; `character-sheet.hbs` Schticks-Tab | Stale Kommentar in `schticks.ts` zu Mastery Points | C (Kommentar) |
| 5.2 | Disadvantages ≤ 8 DP → Reroll Points (S. 138) | ✅ | `constants.ts:68-71`; Sheet-Tab; `system/disadvantages.ts` | min=0 / max=8 wie SoT „up to 8“ | — |
| 5.3 | Languages: SoT-Liste Common + Arcane, Demonic, Celestial, Dwarvish, The First, Lyrian, Draconic, Mustelic (S. 133) | ❌ | `src/utils/languages.ts:26-84` | **Mustelic fehlt**; Sentinels → `celestial` statt Mustelic; **Demonic** → Infernal; **Lyrian** → Elorian | B |

---

## 6. Ausrüstung (S. 147–161)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 6.1 | Battleaxe Pen(3), Corrode(2) (S. 150) | ✅ | `src/utils/weapons.ts:67-71` | — | — |
| 6.2 | Glaive Pen(4) | ✅ | `weapons.ts:99-103` | — | — |
| 6.3 | Greataxe Pen(4), Corrode(2) | ✅ | `weapons.ts:107-111` | — | — |
| 6.4 | Maul Pen(3), Push(2) | ✅ | `weapons.ts:123-127` | — | — |
| 6.5 | Kein Brutal Impact | ✅ | `src/` ohne Brutal Impact; Katalog Penetration | — | — |
| 6.6 | Heavy −10 Init (−5 Balanced); Finesse; Reach; Thrown; Load | ✅ | `equipment-modifiers.ts`; `weapon-properties.ts`; Targeting/Radial | Thrown: Katalog + Range-Check; kein eigenes Throw/Retrieve-UI | C (Thrown-UX) |
| 6.7 | Kampf mit zwei Waffen: ½ andere Waffe, aufrunden (S. 151) | ❌ | SoT `:5754-5761`; **kein** `twoWeapon`/`dualWield` in `src/` | Regel fehlt — manuell rechnen | B |
| 6.8 | Rüstungen/Schilde Grundwerte + Mali (S. 152) | ✅ | `src/utils/equipment.ts:40-107` | — | — |
| 6.9 | Fahrzeug-Speed ¼/½, aufrunden (S. 153) | ❌ | SoT `:5852`; keine Vehicle/Draft-Speed-Logik | Regel fehlt — manuell rechnen | B |
| 6.10 | Whip Schaden | ⚠️ | SoT `:5729` **2d8** vs `weapons.ts` **1d8** | Katalogabweichung | A |

---

## 7. Würfe und Proben (S. 164–173)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 7.1 | Profession Advantage Rerolls nach Rang (S. 64/165) | ✅ | `src/rules/skill-advantage.ts:22-43` | — | — |
| 7.2 | Paid Raises +4 TN (S. 165) | ✅ | `src/rules/skill-raises.ts:74-76`; Sheet-Dialoge | — | — |
| 7.3 | Profession Crit (S. 64) | ⚠️ | Allowance `skill-advantage.ts:46-51`; Refresh **Tyhran Day** (`:11-12`) | SoT: Refresh nach **Safe Haven Rest** | B |
| 7.4 | Advantage / Disadvantage | ✅ | `src/dice/roll-handler.ts:121-133,304-326,680-706` | — | — |
| 7.5 | Opposed Attribute Contests (S. 168) | ✅ | `src/contests/opposed-attribute-contest.ts` | — | — |
| 7.6 | Challenge Rolls: 4 Raises → 2. Erfolg (S. 172) | ✅ | `src/rules/challenge-rolls.ts:10-14` | — | — |

---

## 8. Stone Abilities (S. 174–184)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 8.1 | Alle 20 Lifetime XP ein Stone (S. 174) | ✅ | `v099-rules.ts:207-210` | — | — |
| 8.2 | Höchstens MR × 2 Stones pro Attribut | ✅ | `v099-rules.ts:228-238` | — | — |
| 8.3 | Permanente Colorless 2:1 | ✅ | `v099-rules.ts:266-282`; Sheet-Label 2:1 | — | — |
| 8.4 | Tier-Kosten normal 1/3/7/15, Premium 2/6/12/20 | ✅ | `stone-powers.ts:72-74,160-174` | — | — |
| 8.5 | Recovery: MR Punkte; Attr=1, Colorless=2 (S. 176) | ✅ | `stone-recovery.ts:14-18` | — | — |
| 8.6 | Inspired nie über Recovery | ✅ | `stone-recovery.ts`; Inspire-Copy | — | — |
| 8.7 | Sealed/Bound nicht über Recovery | ✅ | `stone-recovery.ts:10,26` | — | — |
| 8.8 | Extra Attack (Premium), Extra Movement, Extra Reaction, Power Weaving | ✅ | `stone-powers.ts:344-411+` | — | — |
| 8.9 | Kein Movement Enhancement | ✅ | Alias `movementEnhancement` → `powerWeaving` (`stone-powers.ts:100`) | Legacy-Alias nur | — |
| 8.10 | Influence Inspire 1/2/4/8 in 8/16/24/32 m, Prep | ✅ | `inspire.ts`; `stone-powers.ts:1068-1082` | — | — |
| 8.11 | Raises 2/4/6/8 | ✅ | `stone-powers.ts:819-824` | — | — |
| 8.12 | Active Buff Empowerment | ✅ | `stone-powers.ts:909-968` | — | — |
| 8.13 | Initiative Exchange 4×MR | ✅ | `colorless-stones.ts:66-68` | — | — |
| 8.14 | Absorption Colorless (Scarred → nächste Prep) | ⚠️ | Scar-Pfad `absorption.ts:140-149`; Legacy-HP-Pfad `:192-206` | Legacy-Pfad spricht noch von anderem Timing vs SoT End-of-Combat | B |

---

## 9. Powers und Angriffe (S. 185–216)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 9.1 | Typen Actives/Passives/Buffs/Reactions/Movement | ✅ | `src/utils/powers/templates/*` | — | — |
| 9.2 | Standard Attack ohne Power Damage Dice, freie Attack Action (S. 186) | ❌ | SoT `:6823-6836`; Radial-Kommentar `options.ts:1293-1294` entfernt Basic/Standard Attack; nur Weave-Sentinel `STANDARD_ATTACK_PART_ID` | Ohne gelernte Attack Power / Weave keine Standard Attack im Radial | A |
| 9.3 | Runde: Prep / Initiative / Zug / Round End (S. 193) | ✅ | Stone-Powers-Dialog, Action Economy, Initiative | — | — |
| 9.4 | Raises vor Wurf, Zuteilung nach Treffer; Damage Raise +MR d8 (AoE ceil(MR/2)) | ✅ | `raise-resolution.ts:258-261`; Attack/Chat-Pipeline | — | — |
| 9.5 | Autofire / Split / AoE | ✅ | `attack-roll-handler.ts`; `attack-executor.ts`; `aoe-melee-resolution.ts` | — | — |
| 9.6 | Power Weaving (S. 211): gleiche Delivery/Range/Area/Ziele; Standard zählt; Effekt 1×; ein Wurf; Specials dann Schaden; eine Reaktion; Raises 1×; Support ohne Wurf; Presets | ✅ | `src/power-weaving/*`; `damage-dialog.ts` Specials-before-dmg; Support `weave-support-resolve.ts` | — | — |
| 9.7 | Magic: Spell Delivery, Casting TN, Spell Resistance (S. 212) | ✅ | `attack-executor.ts:1034-1079`; Actor SR-Totals | — | — |

---

## 10. Specials, Manöver (S. 217–225)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 10.1 | Mark erst ab nächstem Treffer nutzbar (S. 217) | ✅ | Spend bestehendes Mark in Damage Card; Apply danach (`damage-dialog.ts`) | — | — |
| 10.2 | Hex zählt Stacks vor diesem Treffer | ✅ | Rider liest Pre-Apply (`damage-dialog.ts:3967+`) | — | — |
| 10.3 | Corrode + Penetration addieren (Floor 0) | ✅ | Pen `damage-dialog.ts:4155+`; Armor `damage-mitigation.ts:52-66`; Corrode auf Sheet | — | — |
| 10.4 | All-Out Attack −4 Armor / −2 Evade → +1d8 (S. 220) | ✅ | `tactical-options.ts:22-25,165+` | — | — |
| 10.5 | Weitere Manöver (Grapple, Dash, Flee, …) | ⚠️ | Maneuver-Katalog im Radial/Combat | Reckless Attack noch gelistet; All-Out ist die SoT-Prep-Wahl. Counterattack retired (kein Basic Attack) | B |

---

## 11. Health, Fear, Tod, Rast (S. 226–237)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 11.1 | Health Bars, Scarred; Incapacitated | ⚠️ | SoT fünf Bars (`:8157+`); Foundry 6. Bar `Incapacitated` max 1 (`calculations.ts:63-72`) | Zustand als Bar modelliert | B |
| 11.2 | Death Moves: Auslöser Broken Health Bar scarred (S. 229) | ✅ | `death-moves.ts`; Sheet Scar-Hook | — | — |
| 11.3 | Hold Fast; Exposure tötet auch nach Hold Fast | ⚠️ | Hold Fast ✅ (`death-moves.ts`); Exposure in Journals | Keine Exposure-Stage-Runtime gefunden | B |
| 11.4 | Memories verblassen, nie verloren; Returning Character | ⚠️ | Hold Fast → `faded` ✅; Tod setzt teils `'lost'` + UI „lost“ | SoT: nie verloren; Recovery möglich, Label weicht ab | B |
| 11.5 | Safe Haven Rest Aufladung (S. 233) | ✅ | `src/utils/safe-haven-rest.ts` | — | — |

---

## 12. Progression (S. 238–244)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 12.1 | XP-Schwellen MR 0/100/250/500/900/1400/2000 | ✅ | `constants.ts:184-192` | — | — |
| 12.2 | Upgrade Steps | ✅ | Sheet / Respec-Flows | — | — |
| 12.3 | Kein MR1 für Spielercharaktere | ⚠️ | Default/Start 2 (`mastery-rank-sync.ts:12-23`); Clamp erlaubt stored MR1 (`:61-62`) | MR1 speicherbar | B |

---

## 13. Rituale (S. 245–262)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 13.1 | 16 Core Rituals | ✅ | `src/rules/data/core-rituals-data.ts` (16 IDs) | — | — |
| 13.2 | Ritual-Raises +4 TN | ✅ | `src/rules/ritual-tn.ts:13-15` | — | — |
| 13.3 | Memory Free Raises +0 TN | ✅ | `ritual-roll-handler.ts` | — | — |
| 13.4 | Base TN = 4×max(3, Task Level) | ✅ | `ritual-tn.ts:7-9` | Stale Kommentar in `constants.ts` zu alter Ritual-TN-Formel | C |

---

## 14. Summons (S. 263–267)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 14.1 | Bond; 8 Tokens pro Bound Stone | ✅ | `summon-bond-rules.ts:74-75,209-212` | — | — |
| 14.2 | Passive Summon Tokens 2×PL (= 4×MR bei max PL) | ✅ | `passives.ts:147-148,1186-1190`; SoT `:9590,:9685` | — | — |
| 14.3 | MR-Bänder; Upgrade-Kosten und Caps (S. 263) | ❌ | Special-Cap 4/8/8 ✅ (`:104-112`); **HP/Armor/Evade/Attack/Damage-Caps nicht enforced** in `computeSummonBond` | Band-Caps fehlen → manuell prüfen | A |
| 14.4 | Shared Defense = Armor+(Evade−4) | ❌ | SoT `:9612`; Journal-Text ja; **keine Prüfung** in Bond-Rules/Spend | Fehlt | A |
| 14.5 | Sieben Specials; Kosten 4×X; Caps; Push **oder** Pull am Bond | ✅ | `summon-bond-rules.ts:82-134` | — | — |
| 14.6 | Kein Summon Token Generator | ✅ | Legacy-Cleanup `summon-bond-bind.ts:729` | — | — |
| 14.7 | Nur Walking oder Flying | ⚠️ | SoT `:9614-9616`; Code erlaubt auch Swim/Climb (`summon-bond-rules.ts:9-23`) | Extra Modi | B |
| 14.8 | Summons kaufen keine Catalogue Powers | ❌ | SoT `:9640`; `powerTokenCosts` noch in Bond-Compute (`:192-193,392-399`) | Alte Kaufspur | B |

---

## 15. Minor Magic Items, Artefakte (S. 268–314)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 15.1 | Level 1–10; XP 8/8/16/16/16/32/32/32/64 | ✅ | `constants.ts:148-159` | — | — |
| 15.2 | Mindest-MR; max 4 gebunden | ✅ | `artifact-actor-rules.ts:67-86` | — | — |
| 15.3 | Function Budget Artifact/Relic/Divinity (max 1 Divinity); Stone Functions zählen | ✅ | `artifact-rules.ts:591-635` | `DIVINITY_ARTIFACT_CATALOG_KEYS` nur `lanternOfTheHollowStar` — Cap-1 greift nur bekannte Keys | B |
| 15.4 | BV B ab L4 = L1-Wert; C ab L7; je Wert einmal; Ring/Amulett alles | ✅ | `BASE_VALUE_SLOT_UNLOCK` / `baselineLevelForSlot` | — | — |
| 15.5 | Kein Minor Slot Feature / Thrown Range als BV | ✅ | Allow-List ohne beide; Typen nur Legacy-Remap | Packs Stonebound Soles noch `minorFeature`-Rows (Legacy-Daten) | C |
| 15.6 | Slot Power Access: jede Power jeder Slot; Passive Reinforcement nur Ring/Amulett | ✅ | `artifact-rules.ts:642-669` | — | — |
| 15.7 | Keine Attributbindung an Slots | ✅ | `ATTRIBUTE_ACCESS_BY_SLOT` = alle 7 überall | Canonical `Artifacts.md:1403` hat noch alte Slot-Whitelist → Befund Canonical | C |
| 15.8 | Damage = Grundwaffe + Level d8; Specials stapeln | ✅ | Derive + Combat-Merge | — | — |
| 15.9 | Thrown Property 4…20, L10=24; higher of base; Returning auto | ✅ | `ARTIFACT_THROWN_RANGE_BY_LEVEL` (`artifact-rules.ts:686-702`) | — | — |
| 15.10 | Body Armor +1/Level; Evade nur Light+Veil; Med/Heavy nur Armor; Veil 0/+4 | ✅ | `bodyArtifactEvadePathAllowedError`; Veil-Profile | — | — |
| 15.11 | Schild: Grundschild bleibt; Armor/Evade +1/Level | ✅ | Derive / Tree-Builder | — | — |
| 15.12 | Head/Feet Armor and Evade Baseline (+1 alle 2 Level), auch Ring/Amulett | ✅ | `getMinorArmorBaseline` / `minorArmorForLevel` | Funktionsnamen noch „minorArmor“ (Legacy-Ident) | C |
| 15.13 | Halbierte Bewegung (Graben/Fliegen) aufrunden | ⚠️ | Tunneling `Math.ceil` in Trees; generischer Half-Helper nicht zentral | Spot-Check OK für Echo-Tunnel; nicht alle Pfade belegt | C |
| 15.14 | Stone Functions Support/Pool/Refresh/Battery; Passive Reinforcement; Special Investment; Awakening | ✅ | `artifact-rules.ts` + Node Editor | — | — |
| 15.15 | Beispiele: Soul Sigil Relic Veil; Lantern Divinity; Frostbound Slow auf B; Heartseeker / Staff of the Dark / Moonlight verschobenes B | ✅ | `general-artifacts.ts`; Tree-Builder BV-B-Shift | — | — |

---

## 16. Spickzettel, Table Cards, Anhang (S. 315–331)

| # | Regel (kurz, mit Seite) | Status | Fundstelle (Datei:Zeile) | Abweichung / was fehlt | Schwere |
|---|---|---|---|---|---|
| 16.1 | Player Cheat Sheet = SoT (S. 315) | ✅ | `src/packs/rules-quickref/journal_player-cheat-sheets_*.json` | Journals aus SoT-Rebuild | — |
| 16.2 | Table Cards (S. 317) | ⚠️ | SoT `:11589` | Kein eigenes Table-Cards-Journal-Pack; Inhalt ggf. in Quickrefs | C |
| 16.3 | Appendix Specials (S. 320) | ✅ | Combat Quickref Specials-Seite | — | — |
| 16.4 | Echo Imprint Catalogue (S. 331) | ✅ | `echo-imprints-data.ts` (28); Daten, kein separates Catalogue-Journal | — | — |

---

## 1. Alte Begriffe

Suche ohne `node_modules` / `dist` / `dist-release` / `.git`. Lore „divine relic(s)“ und Profession-TN „Exceptional“ sind **keine** Fehler.

### Colorless Recovery
- **src/tests (Legacy-Kommentare / Dateinamen / Cleanup):** `src/stones/colorless-recovery.ts:24,271`; `src/stones/colorless-stones.ts:24+`; `src/stones/inspire.ts:12,37,231`; `src/stones/stone-powers.ts:110`; `src/stones/stone-powers-dialog.ts` (mehrere); `src/stones/stone-recovery.ts:65`; `src/combat/action-economy.ts:2577,2667`; Tests `tests/colorless-recovery.test.ts`, `tests/stone-regen-allocation.test.ts`, `tests/stone-resolution.test.ts`
- **packs:** keine aktiven Ability-Texte
- **meta:** `CHANGELOG.md`, `Regelaenderungen_fuer_Foundry.md`, `Foundry-Analyse.md`
- **legacy docs:** `docs/Rules/Destroyed_Faith_Players_Guide_*_2026-10-24.md`, `_incoming*`, `docs/audits/*`, `scripts/_batch9-artifact-dump.json`

### Minor Armor
- `src/utils/artifact-base-values.ts:90,316` (Kommentar / Ident)
- `src/documents/actor.ts:1159+`; `src/utils/artifact-base-derive.ts:221+`; `src/utils/artifact-rules.ts:16,722+`
- `docs/Rules/artifactRules.json`; legacy `_incoming` / audits; `Regelaenderungen_fuer_Foundry.md:61`

### Minor Slot Feature
- `src/utils/artifact-rules.ts:388` (Label); Typ `minorFeature` Legacy in `artifact-rules.ts`, `item.d.ts`, `artifact-base-derive.ts`, `echo-artifact-tree-builder.ts`, `echo-artifacts.ts`
- Packs: `src/packs/echo-artifacts/item_stonebound_soles_level_{4–10}_*.json:27`
- Tests + meta + legacy docs

### Thrown Range (als Base Value) / `thrownRange`
- Legacy-Typ: `src/types/item.d.ts:892,925`; `artifact-rules.ts:367,380`; `artifact-base-derive.ts:284,316-317`; `artifact-base-values.ts:364`; Tests blocken neue Picks
- Phrase auch als Property-Tabelle (SoT/Journals) — das ist **kein** BV-Fehler
- `docs/Rules/artifactRules.json:227,1649`

### Brutal Impact
- **src/packs/tests:** keine Treffer
- meta/CHANGELOG/Regelaenderungen; legacy Players Guides und `_incoming` Artifact-Dateien

### Movement Enhancement
- `src/stones/stone-powers.ts:100` (Alias → Power Weaving)
- `docs/Rules/Canonical/Actives.md:117` (Removal-Note)
- Tests `power-weaving.test.ts`, `movement-reduction.test.ts`, …
- legacy Players Guides

### Exceptional Artifact
- **0 Treffer**

### Divine Relic
- Exact Rank-Begriff: **0**
- Lore „divine relic(s)“: SoT `:1192,:9033,:9037`; Journals world/rituals — **ausgeschlossen**

### Attribute Access by Slot / `ATTRIBUTE_ACCESS_BY_SLOT`
- `src/utils/artifact-rules.ts:426,930` (jetzt alle 7 Attribute überall)
- `src/utils/echo-artifacts.ts:77`; Tests
- **Canonical-Befund:** `docs/Rules/Canonical/Artifacts.md:1403` noch alte Slot-Whitelist (Body = Vitality/Might …)

### `SLOT_POWER_ACCESS`
- Symbol entfernt; nur noch Meta in `Foundry-Analyse.md`
- camel `slotPowerAccess` in `docs/Rules/artifactRules.json:152`

### Summon Token Generator
- `src/stones/summon-bond-bind.ts:729` (@deprecated cleanup)
- `src/utils/catalog-rules-audit.ts:457`; Test
- legacy Artifact-Docs

### Head / Feet Evade Baseline · Head / Feet Armor Baseline
- Alte Namen nur in legacy `_incoming` / audits / `artifactRules.json` Alias-Notizen
- Aktueller SoT-Name **Head / Feet Armor and Evade Baseline** in Code/Journals/Canonical verwendet

### MR1-Tabellenzeilen
- Attack Reflection: Canonical **ohne** MR1 (`Reactions.md:4,1528+`); Template `minMasteryRank: 2`
- Andere Canonical-MR1-Zeilen: `Passives.md:121` (Passive Slots); `Artifacts.md:167,750` (Attune/Level)

### Colorless-Umtausch „1:1“
- **Aktive Packs / SoT / Canonical:** keine (2:1)
- Stale: legacy Players Guides `:1409,:4578,:6416` (beide Kopien); historisch `CHANGELOG.md:1694`

---

## 2. Seitenverweise

Power-Compendium-Verweise sind ausgenommen.

**Ergebnis:** Journals unter `src/packs/rules-core/` und `rules-quickref/` sowie UI-Kommentare (`weave-types.ts` p. 177/211) wurden gegen das SoT-Inhaltsverzeichnis gestichprobenartig geprüft. **Keine TOC-Mismatch-Fundstellen** für Kern-Kapitel (Creation, Stones, Combat, Rituals, Summons, Artifacts, Cheat Sheet, Appendix). Mid-Seiten (z. B. 144, 171, 188, 223, …) liegen in den korrekten Kapitelbändern.

**Verwandter Nicht-Seiten-Befund:** Canonical `Artifacts.md:1403` „Attribute Access by Slot“ ist inhaltlich veraltet (siehe Kap. 15 / Alte Begriffe).

---

## 3. Offene Fragen

Nur Stellen, an denen das Regelwerk für die Umsetzung **nicht eindeutig** ist — ohne zu raten.

1. **Inspire-Reihenfolge in Preparation.** SoT verlangt Vergabe in Preparation (Stones sofort Ready). Relative Reihenfolge zu Absorption-Eingang, Confirm anderer Stone Abilities und Mehrfach-Influence in derselben Prep ist nicht satzweise fixiert.
2. **Divinity-Katalog.** Regel: höchstens 1 Divinity; SoT nennt Beispiele, aber keine verbindliche Liste aller acht IDs für Foundry-Cap-Enforcement.
3. **Echo-Vollkatalog.** Ob jedes Echo-Artifact-Level 1:1 dem Druck entspricht, ist ohne Seiten-für-Seiten-Abgleich aller Trees nicht entschieden (nur Spot-Checks + Dragon Claws).
4. **Table Cards in Foundry.** SoT hat eigene Table Cards (S. 317); ob sie als eigenes Journal existieren müssen oder in Cheat/Quickref aufgehen dürfen, ist nicht vorgeschrieben.
5. **Exposure nach Hold Fast.** SoT beschreibt Exposure-Stufen; welche Automatisierung Foundry leisten soll vs. Architect-Narration, ist nicht als technische Pflicht spezifiziert.
6. **Summon Swim/Climb.** SoT nennt Walking oder Flying; ob andere Modi als Hausregel/UI-Erweiterung gelten oder verboten sind, steht nicht als Soft-Ban im Bond-Kapitel.
7. **Canonical vs Homebrewery.** AGENTS.md erklärt Canonical Power-Kataloge als Authority für Progressionstabellen; für Core/PH gilt nur Homebrewery. Wie Foundry mit Canonical-Zeilen umgehen soll, die Core-MR1-Tabellen noch führen (`Passives.md`, `Artifacts.md`), ist nicht in den Core-Seiten geklärt.

---

## 4. Priorisierte Liste (⚠️ / ❌)

Sortiert A → C; Aufwand geschätzt.

### Schwere A

| Befund | Kap. | Aufwand | Umgesetzt in Commit |
|---|---|---|---|
| ❌ Standard Attack fehlt als freie Radial-/Action-Option (nur Weave) | 9 | groß | `0ac61247` |
| ❌ Summon Shared Defense nicht enforced | 14 | mittel | `14b921a9` (+ Caps `2277a594`) |
| ❌ Summon MR-Band-Caps (HP/Armor/Evade/Attack/Damage) nicht enforced | 14 | mittel | `2277a594` |
| ⚠️ Whip 1d8 im Katalog statt SoT 2d8 | 6 | klein | `6fda59a3` |

### Schwere B

| Befund | Kap. | Aufwand | Umgesetzt in Commit |
|---|---|---|---|
| ❌ Two-Weapon Fighting (½ Dice, aufrunden) nicht implementiert | 6 | mittel | `a168625d` |
| ❌ Fahrzeug-Speed ¼/½ aufrunden nicht implementiert | 6 | klein | `dddf2874` |
| ❌ Sprachen: Mustelic fehlt; Demonic→Infernal; Lyrian→Elorian; Sentinel-Lock | 5 | klein | `a41ed3ef` |
| ❌ Summon `powerTokenCosts` / Catalogue-Powers noch kaufbar | 14 | mittel | `fcd6ed1a` / `b5d5ccf6` / `b2f01b6f` |
| ⚠️ Profession Crit Refresh = Tyhran Day statt Safe Haven Rest | 7 | klein | `9ddcf7f5` |
| ⚠️ Absorption Legacy-Expiry-Pfad vs SoT | 8 | klein | `f50416a3` |
| ⚠️ Echo Naming Lyrian→Elorian (+ ggf. weitere Label-Drifts) | 3 | mittel | `fa424285` |
| ⚠️ Health: 6. Incapacitated-Bar vs SoT fünf Bars + Zustand | 11 | mittel | `f50416a3` |
| ⚠️ Exposure nach Hold Fast nicht automatisiert | 11 | mittel | ➖ bewusst manuell (Architect) |
| ⚠️ Memory-State `'lost'` / UI „lost“ vs „fade, never lost“ | 11 | klein | `f50416a3` |
| ⚠️ MR1 weiterhin speicherbar | 12 | klein | `f50416a3` |
| ⚠️ Summon Movement Swim/Climb zusätzlich | 14 | klein | `f50416a3` |
| ⚠️ Maneuver-Katalog: Reckless vs All-Out; Counterattack retired | 10 | klein | `9ddcf7f5` |
| ⚠️ Divinity-Katalog unvollständig für Cap-1 | 15 | mittel | `9ddcf7f5` (Cap über `rank = divinity`) |

### Schwere C

| Befund | Kap. | Aufwand | Umgesetzt in Commit |
|---|---|---|---|
| ⚠️ Glossar nicht als Sheet-Tooltips | 1 | mittel | ➖ später |
| ⚠️ Technical Reference neben Player-Namen nicht sichtbar | 4 | klein | `3628ca53` |
| ⚠️ Thrown-UX ohne Throw/Retrieve-Flow | 6 | mittel | ➖ später |
| ⚠️ Table Cards ohne eigenes Journal-Pack | 16 | klein | ➖ Quickrefs reichen |
| ⚠️ Legacy-Idents `minorArmor` / `minorFeature` / `thrownRange` / `ATTRIBUTE_ACCESS_BY_SLOT`-Name | 15 / Alte Begriffe | mittel | `3628ca53` (sichtbare Labels; interne Keys belassen) |
| ⚠️ Canonical `Artifacts.md` Attribute-Access-Tabelle veraltet; `Passives.md` MR1-Zeile | Canonical-Befund | klein | `0c0cbbb8` |
| ⚠️ Stale Kommentare (`schticks.ts`, Ritual-TN in `constants.ts`) | 5/13 | klein | `3628ca53` |
| ⚠️ Halbierte Artifact-Movement nicht überall zentral belegt | 15 | klein | `3628ca53` (`halfMovementMetersCeil`) |

---

## Umsetzung (12.12.2026)

| Schritt | Commit |
|---|---|
| SoT sync | `ee8ca495` |
| A1 Standard Attack | `0ac61247` |
| A2 Summon Band-Caps | `2277a594` |
| A3 Shared Defense UI | `14b921a9` |
| A4 Whip 2d8 | `6fda59a3` |
| B5 Two-Weapon Fighting | `a168625d` |
| B6 Fahrzeug-Speed | `dddf2874` |
| B7 Sprachen | `a41ed3ef` |
| B8 Lyrian-Rename | `fa424285` |
| B9 keine Summon-Catalogue-Powers | `fcd6ed1a` … `b2f01b6f` |
| B10 Crit / B15 Reckless / B16 Divinity | `9ddcf7f5` |
| B11–B14 Absorption, 5 Bars, Memories, MR≥2, Walk/Fly | `f50416a3` |
| C17–C20 Labels / Tech-Name / Kommentare / Half-Move | `3628ca53` |
| Canonical / AGENTS Power Compendium | `0c0cbbb8` |

*Nicht umgesetzt (bewusst):* Glossar-Sheet-Tooltips; Thrown Throw/Retrieve-Flow; Exposure-Automatisierung; eigenes Table-Cards-Journal; volles Echo-Artefakt-Audit.

*Ende Foundry-Gesamtaudit — Umsetzung A/B/C (ohne die bewusst offenen Punkte) abgeschlossen.*
