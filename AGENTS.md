# Mastery System — Agent Guidance

### Authoritative Rules

The authoritative game rules for Destroyed Faith are:

- **Core / Player's Handbook (Single Source of Truth):** `Destroyed_Faith_Regelwerk_Homebrewery.txt` (project root; DF Core Version v0.9.9.8, 2026-12-06)
- `docs/Rules/Canonical/Actives.md`
- `docs/Rules/Canonical/ActiveBuffs.md`
- `docs/Rules/Canonical/Passives.md`
- `docs/Rules/Canonical/Reactions.md`
- `docs/Rules/Canonical/Movement.md`
- `docs/Rules/Canonical/Artifacts.md`

`docs/Rules/Canonical/Players_Handbook.md` is a **pointer only**; it must not be treated as a second rulebook. The Homebrewery file above is the sole Core/PH authority.

The Power catalogues in `docs/Rules/Canonical/` remain the authority for catalogue progression tables (Actives, Active Buffs, Passives, Reactions, Movement Powers). `docs/Rules/agent.md` is the derivative balance framework; it explains and audits the rulebooks but never overrides them.

Before implementing or changing any game mechanic, locate and verify its definition in the authoritative rulebooks.

Do not invent powers, power levels, stone abilities, artifact abilities, costs, effects, or mechanical exceptions.

If the rulebooks contain conflicting or incomplete definitions, report the conflict instead of creating a new rule.

Explicitly approved subsequent rule changes must be incorporated into the corresponding authoritative rulebook (Homebrewery for Core/PH; the matching catalogue file for Power Compendium entries).

### Visual Effects and Shaders

Third-party shaders (for example from Shadertoy) are only a rough visual reference. Never copy or adapt their code, including helper functions such as hashes or noise; write every shader from scratch. Do not add source links, author credits or license notes for such references to the UI, docs or code.
