# Foundry-Gesamtaudit 2 (Kontroll-Audit)

**Stand:** 12.12.2026 · **SoT:** `Destroyed_Faith_Regelwerk_Homebrewery.txt` (21:50) · **Powers:** `Destroyed_Faith_Power_Compendium_Homebrewery.txt` · **Regeländerungen:** `Regelaenderungen_fuer_Foundry.md` (E1)  
**Methode:** nur lesen; Canonical/`docs/Rules/Canonical/` und andere Kopien sind keine Quelle (Abweichung = Befund).  
**Bezug:** [Foundry-Gesamtaudit.md](Foundry-Gesamtaudit.md) (Audit 1) + Umsetzung A/B/C + E1 Power Weaving Premium.

---

## Übersicht

| Kapitel | ✅ | ⚠️ | ❌ | ➖ | Wichtigster Befund | Änderung seit Audit 1 |
|---|:---:|:---:|:---:|:---:|---|---|
| 1 Mastery / Glossar (S. 36–44) | 1 | 1 | 0 | 0 | Pool/Keep OK; Glossar-Tooltips am Sheet fehlen weiter | gleich (Glossar ➖ später) |
| 2 Charaktererschaffung (S. 45–75) | 6 | 0 | 0 | 0 | Startpaket MR 2 / Stones / Memories / Professions | gleich ✅ |
| 3 Playable Echoes (S. 75–125) | 2 | 0 | 0 | 0 | Lyrian-Naming umgesetzt; Dragon Claws OK | ⚠️→✅ Naming |
| 4 Powers / Passives / Starter (S. 126–133) | 4 | 0 | 0 | 0 | PL-Cap / Slots OK; Technical Name neben Display-Name | ⚠️→✅ Tech-Name |
| 5 Schticks / Disadv. / Sprachen (S. 133–147) | 3 | 0 | 0 | 0 | Sprachenliste SoT inkl. Mustelic / Demonic / Lyrian | ❌→✅ Sprachen |
| 6 Ausrüstung (S. 147–161) | 10 | 0 | 0 | 1 | Whip 2d8; TWF; Fahrzeug-Speed; Thrown-UX ➖ später | ❌/⚠️→✅ (Thrown bleibt ➖) |
| 7 Würfe und Proben (S. 164–173) | 6 | 0 | 0 | 0 | Profession Crit refresht Safe Haven Rest | ⚠️→✅ Crit |
| 8 Stone Abilities (S. 174–184) | 15 | 0 | 0 | 0 | Absorption Scar-only; **Power Weaving Premium + Optionen** | ⚠️→✅ Abs.; Weaving neu ✅ |
| 9 Powers und Angriffe (S. 185–216) | 11 | 0 | 0 | 0 | Standard Attack Radial/Action; Weaving-Regeln | ❌→✅ Standard Attack |
| 10 Specials / Manöver (S. 217–225) | 5 | 0 | 0 | 0 | All-Out Attack; Reckless entfernt | ⚠️→✅ |
| 11 Health / Fear / Tod / Rast (S. 226–237) | 5 | 0 | 0 | 1 | Fünf Bars; Memories faded; Exposure manuell ➖ | ⚠️→✅ (Exposure ➖) |
| 12 Progression (S. 238–244) | 3 | 0 | 0 | 0 | PC-MR-Untergrenze 2; NSC darf MR1 | ⚠️→✅ MR |
| 13 Rituale (S. 245–262) | 4 | 0 | 0 | 0 | 16 Core Rituals + Raises/Memory Free Raises | gleich ✅ |
| 14 Summons (S. 263–267) | 7 | 0 | 0 | 0 | Band-Caps; Shared Defense; Walk/Fly; keine Catalogue Powers | ❌/⚠️→✅ |
| 15 Artefakte (S. 268–314) | 15 | 0 | 0 | 0 | Divinity-Cap über `rank = divinity`; Half-Move ceil | ⚠️→✅ |
| 16 Spickzettel / Anhang (S. 315–331) | 3 | 0 | 0 | 1 | Journals/Quickrefs; Table Cards ➖ bewusst | ⚠️→➖ (kein eigenes Pack) |

---

## Prüfung der Audit-1-Umsetzungspunkte

### Schwere A

| Punkt | Status jetzt | Fundstelle | Hinweis |
|---|---|---|---|
| Standard Attack als feste Option | ✅ | `weave-radial-option.ts` `buildStandardAttackRadialOptions`; Radial/Action | Keine gelernte Power; `STANDARD_ATTACK_PART_ID` |
| Summon-Obergrenzen nach MR-Band | ✅ | `summon-bond-rules.ts` `SUMMON_BAND_CAPS` / Band-Clamp | HP/Armor/Evade/Attack/Damage/Move |
| Shared Defense | ✅ | `sharedDefenseOf` + Cap in Bond/Spend/Dialog | Armor + (Evade − 4) |
| Whip 2d8 | ✅ | `weapons.ts` Whip `weaponDamage: '2d8'` | — |

### Schwere B

| Punkt | Status jetzt | Fundstelle | Hinweis |
|---|---|---|---|
| Kampf mit zwei Waffen | ✅ | `two-weapon-fighting.ts` | Hälfte Weapon-Damage-Würfel, ceil |
| Fahrzeuggeschwindigkeit | ✅ | `mounts-vehicles.ts` `vehicleCombatSpeedM` | ¼ / ½, ceil |
| Sprachen + Lyrian | ✅ | `languages.ts`; Echo Lyrian-Rename | Mustelic / Demonic / Lyrian; Sentinel→Mustelic |
| Keine Catalogue Powers für Summons | ✅ | Bond-Spend reject `powerTokenCosts` | Kaufspur entfernt / Ritual-Reject |
| Profession Crit pro Safe Haven Rest | ✅ | `safe-haven-rest.ts`; `skill-advantage.ts` | nicht mehr Tyhran Day |
| Absorption | ✅ | `absorption.ts` Scar-Pfad; Legacy-Flags nur clear | kein HP-Akkumulator-Pfad |
| Fünf Health Bars; Incapacitated = Zustand | ✅ | `constants.ts` `HEALTH_BARS_COUNT = 5`; Actor-Migration | — |
| Memories nie „lost“ | ✅ | `memories.ts` `active` \| `faded`; UI „faded“ | Legacy `lost`→`faded` |
| MR1 | ✅ | Actor/Sheet/Import: PC-Floor 2 | NSC darf MR1 |
| Reckless Attack | ✅ | entfernt; All-Out Attack bleibt | Maneuver-Katalog |
| Divinity über Rang-Feld | ✅ | `getArtifactRank(...) === 'divinity'` Cap 1 | kein Katalog-Key-Set |

### Power Weaving (E1 / SoT S. 177 + 211) — neu geprüft

| Regel | Status | Fundstelle |
|---|---|---|
| Premium-Kosten 2 / 6 / 12 / 20 | ✅ | `PREMIUM_STONE_POWER_IDS` inkl. `generic.powerWeaving`; `cumulativeStoneCostForRank` |
| Premium-Liste enthält Power Weaving | ✅ | Regelwerk-Liste + Code-Premium-Set |
| Tier-Optionen Angriffe × Powers | ✅ | `POWER_WEAVING_OPTIONS_BY_TIER` (1×2 … 4×2) |
| Angriffe + Powers = Tier + 2; max 4 Powers | ✅ | Tests in `power-weaving.test.ts` |
| Kein „jeder Angriff dieser Runde“ | ✅ | `powerWeavingAllAttacks` deprecated; Migration → Option |
| Prep: nach Tier Option wählen | ✅ | `weave-option-prompt.ts` + Stone-Powers-Dialog |
| Option in Round State (wovenAttacks + maxParts + charges) | ✅ | `applyPowerWeavingTier` / `readPowerWeavingRound` |
| Beim Angriff: Charge-Zähler; Presets über Limit grau | ✅ | Radial `Verwobene Angriffe: x / y`; `disabled` + Tooltip |
| Übrige Weaving-Regeln (Delivery/Range/Area/Ziele, Standard Attack, ein Effekt, ein Wurf, Specials→Schaden, eine Reaktion, Raises einmal, Support ohne Wurf) | ✅ | unverändert in `weave-eligibility` / Executor / Chat |

---

## Kapitel-Kurzbefunde (Stichproben)

### 1–2 Mastery / Creation
- Pool/Keep und Startpaket unverändert ✅.
- Glossar weiter nicht als durchgängige Sheet-Tooltips ⚠️/➖ (bewusst später).

### 3 Echoes
- Lyrian statt Elorian in Sprachen/Echo-System ✅. Volles Echo-Artefakt-Zeilen-Audit weiter ➖ (eigenes Audit).

### 4 Powers
- Technical Name (`system.templateName`) klein neben Display-Name ✅.

### 5 Sprachen / Schticks
- SoT-Liste inkl. Mustelic ✅. Schtick-Kommentar bereinigt ✅.

### 6 Ausrüstung
- Whip / TWF / Fahrzeug ✅. Thrown Throw/Retrieve-Flow ➖ später.

### 7–8 Würfe / Stones
- Profession Crit Safe Haven ✅. Absorption Scar-only ✅. Inspire-Reihenfolge (Abs→Inspire→Confirm) laut Modulkommentar ✅.
- Power Weaving Premium + Optionen ✅ (siehe oben).

### 9–10 Angriffe / Manöver
- Standard Attack fest ✅. Reckless weg / All-Out ✅.

### 11–12 Health / Progression
- Fünf Bars; Memories faded; PC MR≥2 ✅. Exposure manuell ➖.

### 13–14 Rituale / Summons
- Rituale unverändert ✅. Summon Caps / Shared Defense / Walk|Fly / keine Catalogue Powers ✅.

### 15–16 Artefakte / Spickzettel
- Divinity-Cap über Rank ✅. Half-Move `halfMovementMetersCeil` ✅. Table Cards = Quickrefs ➖.

### Canonical / AGENTS
- Power Compendium ist Authority für Progressionstabellen (`AGENTS.md`) ✅. Canonical = abgeleitete Tooling-Kopien; MR1-Zeilen / Attribute-Access bereinigt ✅.

---

## 4. Priorisierte Liste der noch offenen Punkte (A → C)

### Schwere A
*Keine offenen A-Punkte.*

### Schwere B
*Keine offenen B-Punkte aus Audit-1-Umsetzung.*

### Schwere C / bewusst später

| Befund | Kap. | Aufwand | Status |
|---|---|---|---|
| Glossar nicht als Sheet-Tooltips | 1 | mittel | ➖ später |
| Thrown-UX ohne Throw/Retrieve-Flow | 6 | mittel | ➖ später |
| Exposure nach Hold Fast nicht automatisiert | 11 | mittel | ➖ bewusst manuell (Architect) |
| Eigenes Table-Cards-Journal | 16 | klein | ➖ Quickrefs reichen |
| Volles Echo-Artefakt-Zeilen-Audit | 3 | groß | ➖ eigenes Audit |
| Interne Legacy-Idents (`minorArmor` / `minorFeature` / `thrownRange`) | 15 | klein | ➖ Labels OK; Keys bewusst belassen |

### Neu seit E1 (Weaving)
*Keine offenen Weaving-Befunde bei dieser Stichprobe.* (UI-Feinschliff: Option-Segmente sitzen im Confirm-Dialog nach Tier-Zahlung; Inline-Segmente auf der Power-Card wären kosmetisch, nicht regelpflichtig.)

---

## Bezug Commits (Weaving E1)

| Schritt | Commit |
|---|---|
| SoT sync (E1 Texte) | `407b0dcf` |
| Premium + Option-Modell | `04af3022` |
| Dialog-Option / Zähler / Grey-out | `333c3228` |

---

*Ende Foundry-Gesamtaudit 2 — nur lesen; kein Code geändert in Teil 2.*
