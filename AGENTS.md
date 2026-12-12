# Mastery System — Agent Guidance

### Authoritative Rules

The authoritative game rules for Destroyed Faith are:

- **Core / Player's Handbook (Single Source of Truth):** `Destroyed_Faith_Regelwerk_Homebrewery.txt` (project root)
- **Power catalogues / progression tables (Single Source of Truth):** `Destroyed_Faith_Power_Compendium_Homebrewery.txt` (project root)

`docs/Rules/Canonical/*` are **derived tooling copies** only (parity tests, generators, legacy comments). They must never override the two Homebrewery files. When they disagree with the Power Compendium or Regelwerk, fix or regenerate the Canonical copy — do not invent rules from it.

`docs/Rules/Canonical/Players_Handbook.md` is a pointer only; it must not be treated as a second rulebook.

`docs/Rules/agent.md` is the derivative balance framework; it explains and audits the rulebooks but never overrides them.

Before implementing or changing any game mechanic, locate and verify its definition in the authoritative rulebooks.

Do not invent powers, power levels, stone abilities, artifact abilities, costs, effects, or mechanical exceptions.

If the rulebooks contain conflicting or incomplete definitions, report the conflict instead of creating a new rule.

Explicitly approved subsequent rule changes must be incorporated into the corresponding authoritative rulebook (Homebrewery for Core/PH; the Power Compendium Homebrewery for catalogue progression tables). Keep Canonical copies in sync afterward if tooling still reads them.

### Visual Effects and Shaders

Third-party shaders (for example from Shadertoy) are only a rough visual reference. Never copy or adapt their code, including helper functions such as hashes or noise; write every shader from scratch. Do not add source links, author credits or license notes for such references to the UI, docs or code.
