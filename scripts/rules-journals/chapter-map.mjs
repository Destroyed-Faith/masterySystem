/**
 * Chapter → pack / journal / page mapping for the Player's Guide.
 *
 * `start` is a regex matched against a heading line (including # markers).
 * Content runs until the next mapped section start (or EOF).
 *
 * Packs:
 *   rules-core      — Core Rules
 *   rules-world     — World & Echoes
 *   rules-quickref  — Quick Reference
 *
 * Excluded from Phase 1: Power Catalogues, Minor Expressions Catalogue.
 */

/** @typedef {{ pack: string, journal: string, page: string, start: RegExp, gmOnly?: boolean, exclude?: boolean }} ChapterSpec */

/** @type {ChapterSpec[]} */
export const CHAPTER_SPECS = [
  // ── Part I · Start Here (Regelwerk 2026-12-21) ───────────────────
  { pack: 'rules-core', journal: 'Start Here', page: 'Is Destroyed Faith for You?', start: /^## Is Destroyed Faith for You\?/ },
  { pack: 'rules-core', journal: 'Start Here', page: 'The World in Brief', start: /^## The World in Brief/ },
  { pack: 'rules-core', journal: 'Start Here', page: 'The Role of the Players', start: /^## The Role of the Players/ },
  { pack: 'rules-core', journal: 'Start Here', page: 'How the Game Works', start: /^## How the Game Works/ },
  { pack: 'rules-core', journal: 'Start Here', page: 'Build Your Character', start: /^## Build Your Character\s*$/ },
  { pack: 'rules-core', journal: 'Start Here', page: 'Your First Fight', start: /^## Your First Fight/ },
  { pack: 'rules-core', journal: 'Start Here', page: 'What Comes Later', start: /^## What Comes Later/ },
  { pack: 'rules-core', journal: 'Start Here', page: 'Character Concepts at a Glance', start: /^## Character Concepts at a Glance/ },

  // ── World & Echoes ──────────────────────────────────────────────
  { pack: 'rules-world', journal: 'World & Setting', page: 'Tyhra', start: /^## Tyhra\s*$/ },
  { pack: 'rules-world', journal: 'World & Setting', page: 'The Eight Laws', start: /^>\s*## The Eight Laws/ },
  { pack: 'rules-world', journal: 'World & Setting', page: 'The Three Moons', start: /^## The Three Moons/ },
  { pack: 'rules-world', journal: 'World & Setting', page: 'The Veil Days', start: /^## The Veil Days/ },
  { pack: 'rules-world', journal: 'World & Setting', page: 'The Triune Alignment', start: /^## The Triune Alignment/ },
  { pack: 'rules-world', journal: 'World & Setting', page: 'The Archangels of Creation', start: /^## The Archangels of Creation/ },
  { pack: 'rules-world', journal: 'World & Setting', page: 'The History of Tyhra', start: /^# The History of Tyhra/ },
  { pack: 'rules-world', journal: 'World & Setting', page: 'The Realms of the Nine', start: /^#{2,4}\s+The Realms of the Nine/ },

  // ── Character Creation (Core) ───────────────────────────────────
  { pack: 'rules-core', journal: 'Character Creation', page: 'Attributes', start: /^## Attributes\s*$/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Starting Attributes', start: /^### Starting Attributes/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Example: Attributes', start: /^## Example: Alaris Chooses Her Attributes/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Professions', start: /^## Professions\s*$/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Choosing Powers', start: /^## Choose your Powers/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Example: Powers', start: /^## Example: Alaris Chooses Her Powers/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Languages', start: /^## Choose a Language/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Schticks', start: /^## Schticks/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Example: Languages and Schticks', start: /^#{2,4}\s+Example: Alaris Chooses Languages and Schticks/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Challenge Rolls', start: /^## Challenge Rolls\s*$/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Challenge Rolls — Examples', start: /^## Challenge Rolls(?: [—-]|:) Examples/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Disadvantages', start: /^## Disadvantages/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Example: Disadvantages', start: /^## Example: Alaris Chooses Disadvantages/ },
  { pack: 'rules-core', journal: 'Character Creation', page: 'Finished Character: Alaris', start: /^## The Finished Character: Alaris/ },

  // ── Echoes (World) — intro + each Echo (Echo Decks retired from PG) ──
  { pack: 'rules-world', journal: 'Playable Echoes', page: 'Overview', start: /^## Playable Echoes/ },
  { pack: 'rules-world', journal: 'Playable Echoes', page: 'Example: Choosing an Echo', start: /^## Example: Alaris Chooses Her Echo/ },
  { pack: 'rules-world', journal: 'Playable Echoes', page: 'Echo Artifacts', start: /^### Echo Artifacts/ },
  { pack: 'rules-world', journal: 'Humans', page: 'Overview', start: /^### Humans\s*$/ },
  { pack: 'rules-world', journal: 'Halflings', page: 'Overview', start: /^### Halflings\s*$/ },
  { pack: 'rules-world', journal: 'Halflings', page: 'Artifacts', start: /^#### Ringchain of Kept Names/ },
  { pack: 'rules-world', journal: 'Dwarves', page: 'Overview', start: /^### Dwarves\s*$/ },
  { pack: 'rules-world', journal: 'Dwarves', page: 'Artifacts', start: /^#### Stonebound Soles/ },
  { pack: 'rules-world', journal: 'Lyrians', page: 'Overview', start: /^### \*\*Lyrians\*\*/ },
  { pack: 'rules-world', journal: 'Lyrians', page: 'Artifacts', start: /^#### Lyrian Stride/ },
  { pack: 'rules-world', journal: 'Sentinels', page: 'Overview', start: /^### \*\*Sentinels\*\*/ },
  { pack: 'rules-world', journal: 'Sentinels', page: 'Echo Artifacts', start: /^## Sentinel Echo Artifacts/ },
  { pack: 'rules-world', journal: 'Titanborn', page: 'Overview', start: /^### \*\*Titanborn\*\*/ },
  { pack: 'rules-world', journal: 'Titanborn', page: 'Artifacts', start: /^#### Titan Scars/ },
  { pack: 'rules-world', journal: 'Dragonborn', page: 'Overview', start: /^### Dragonborn\s*$/ },
  { pack: 'rules-world', journal: 'Unbound', page: 'Overview', start: /^### Unbound\s*$/ },
  { pack: 'rules-world', journal: 'Deathless', page: 'Overview', start: /^## Deathless\s*$/ },

  // ── Stones & Progression ────────────────────────────────────────
  { pack: 'rules-core', journal: 'Stones & Progression', page: 'Stone Abilities', start: /^## Stone Abilities/ },
  { pack: 'rules-core', journal: 'Stones & Progression', page: 'Types of Powers', start: /^## Types of Powers/ },
  { pack: 'rules-core', journal: 'Stones & Progression', page: 'Progression (XP)', start: /^## Progression \(XP\)/ },
  { pack: 'rules-core', journal: 'Stones & Progression', page: 'Mastery Rank Progression', start: /^## Mastery Rank Progression/ },

  // ── Combat Core ─────────────────────────────────────────────────
  { pack: 'rules-core', journal: 'Combat Core', page: 'Dice and Rolls', start: /^## Dice and Rolls\s*$/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Raises', start: /^#{3,4} Raises\s*$/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Combat Senses', start: /^## Combat Senses/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Stealth, Hidden, and Invisibility', start: /^## Stealth, Hidden, and Invisibility/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Round Structure', start: /^### Round Structure/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Initiative', start: /^## Initiative/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Attacks', start: /^## Attacks\s*$/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Armor and Shields', start: /^## Armor and Shields/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Opposed Attribute Contests', start: /^## Opposed Attribute Contests/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Advantage and Disadvantage', start: /^## Advantage and Disadvantage/ },
  // Health / Maneuvers / Rest live as ### under Advantage section region in the source
  { pack: 'rules-core', journal: 'Combat Core', page: 'Health & Fear', start: /^### Health & Fear/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Combat Maneuvers', start: /^### Combat Maneuvers/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Tactical Choices', start: /^### Tactical Choices\b/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Rest & Recovery', start: /^### Rest & Recovery/ },
  { pack: 'rules-core', journal: 'Combat Core', page: 'Special Effects Reference', start: /^### Special Effects Reference/ },

  // ── Equipment, Magic & Powers (general only) ────────────────────
  { pack: 'rules-core', journal: 'Equipment, Magic & Powers', page: 'Equipment', start: /^## Equipment\s*$/ },
  { pack: 'rules-core', journal: 'Equipment, Magic & Powers', page: 'Weapons', start: /^## Weapons\s*$/ },
  { pack: 'rules-core', journal: 'Equipment, Magic & Powers', page: 'Magic', start: /^## Magic: Spell Delivery/ },
  // Powers overview lives under Stones & Progression (`## Types of Powers`).

  // ── Rituals, Summons, Artifacts ─────────────────────────────────
  { pack: 'rules-core', journal: 'Rituals, Summons & Artifacts', page: 'Rituals', start: /^## Rituals\s*$/ },
  { pack: 'rules-core', journal: 'Rituals, Summons & Artifacts', page: 'Summons', start: /^## Summons\s*$/ },
  { pack: 'rules-core', journal: 'Rituals, Summons & Artifacts', page: 'Summon Examples', start: /^## Summon Examples/ },
  { pack: 'rules-core', journal: 'Rituals, Summons & Artifacts', page: 'Minor Magic Items', start: /^## Minor Magic Items/ },
  { pack: 'rules-core', journal: 'Rituals, Summons & Artifacts', page: 'Artifacts', start: /^## Artifacts\s*$/ },

  // ── Advanced (GM-leaning) ───────────────────────────────────────
  { pack: 'rules-core', journal: 'Advanced & Optional', page: 'Game System Details', start: /^## Game System Details/ },
  { pack: 'rules-core', journal: 'Advanced & Optional', page: 'Limited Damage Powers', start: /^### Limited Damage Powers/ },
  { pack: 'rules-core', journal: 'Advanced & Optional', page: 'Glossary', start: /^## Glossary\s*$/ },
  { pack: 'rules-core', journal: 'Advanced & Optional', page: 'Special Descriptions', start: /^### Appendix: Special Descriptions/ },
  // GM-only journal: one gmOnly page makes its whole journal GM-only.
  { pack: 'rules-core', journal: 'Running Enemies (GM)', page: 'Running Enemies', start: /^## Appendix: Running Enemies/, gmOnly: true },
  { pack: 'rules-core', journal: 'Running Enemies (GM)', page: 'Bestiary: The Red Priests of Myrial', start: /^## Bestiary: The Red Priests of Myrial/, gmOnly: true },

  // ── Character Concepts (examples, not classes) — after Appendices ──
  { pack: 'rules-core', journal: 'Character Concepts', page: 'Build Your Own Legend', start: /^## (?:Appendix: )?Character Concepts\s*(—.*)?$/ },

  // ── Quick Reference (cheat sheets live in the PG appendix) ──────
  { pack: 'rules-quickref', journal: 'Player Cheat Sheets', page: 'Core Flow', start: /^#### \*\*Player Cheat Sheet: Core Flow\*\*/ },
  { pack: 'rules-quickref', journal: 'Player Cheat Sheets', page: 'Defense & Resources', start: /^#### \*\*Player Cheat Sheet: Defense & Resources\*\*/ },

  // Compact topic pages (same source text as Core; separate journal for browsing)
  { pack: 'rules-quickref', journal: 'Combat Quick Reference', page: 'Round Structure', start: /^### Round Structure/ },
  { pack: 'rules-quickref', journal: 'Combat Quick Reference', page: 'Health & Fear', start: /^### Health & Fear/ },
  { pack: 'rules-quickref', journal: 'Combat Quick Reference', page: 'Special Effects Reference', start: /^### Special Effects Reference/ },
  { pack: 'rules-quickref', journal: 'Combat Quick Reference', page: 'Raises', start: /^#{3,4} Raises\s*$/ },
  { pack: 'rules-quickref', journal: 'Stones Quick Reference', page: 'Stone Abilities', start: /^## Stone Abilities/ },
  { pack: 'rules-quickref', journal: 'Core Terms', page: 'Core Terms', start: /^>\s*## Core Terms/ },
];

export const PACK_META = {
  'rules-core': {
    name: 'rules-core',
    label: 'Destroyed Faith: Core Rules',
    type: 'JournalEntry',
  },
  'rules-world': {
    name: 'rules-world',
    label: 'Destroyed Faith: World & Echoes',
    type: 'JournalEntry',
  },
  'rules-quickref': {
    name: 'rules-quickref',
    label: 'Destroyed Faith: Quick Reference',
    type: 'JournalEntry',
  },
};
