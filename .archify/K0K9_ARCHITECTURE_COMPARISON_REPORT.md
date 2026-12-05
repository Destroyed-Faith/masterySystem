# K0–K9 Architecture Comparison Report

**Date:** 2026-11-05  
**BEFORE revision:** `cf315475a155c7e2853dccd26e792c01706bd7f2`  
**AFTER revision:** `afb11ca23b8a82f543125711be3e575a6eca48c7`  
**Scope:** Archify regeneration only — no application source, world, or mechanics changes.

## Diagram inventory

| Diagram | Original scope | Affected by K0–K9? | Action |
|---|---|---|---|
| Combat Resolver-Kette | Distributed combat resolution chain | **Yes — structurally** | Regenerated |
| Foundry Mastery System runtime | Client attack path + GM write gate | Citation / sublabel refresh | Regenerated (same topology) |
| Mastery System — Runtime-Übersicht | High-level Foundry client runtime | Citation / sublabel refresh | Regenerated (same topology) |

### Artifacts

**BEFORE baseline (preserved):** `.archify/BEFORE-baseline-20261103/`

**AFTER HTML:**

- [Combat Resolver-Kette (post K0–K9)](architecture-combat-resolvers-20261105-124040/combat-resolvers.html)
- [Foundry Mastery System runtime](architecture-foundry-runtime-20261105-124040/foundry-runtime.html)
- [Mastery System — Runtime-Übersicht](architecture-mastery-runtime-20261105-124040/mastery-runtime.html)

**Archify delta HTML:**

- [Combat resolvers delta](compare-combat-resolvers-20261105-124040/combat-resolvers-delta.html)
- [Foundry runtime delta](compare-foundry-runtime-20261105-124040/foundry-runtime-delta.html)
- [Mastery runtime delta](compare-mastery-runtime-20261105-124040/mastery-runtime-delta.html)

Metrics below come from `archify compare architecture` receipts (`proofLevel: revision-pinned`). Automated gates passed; perceptual visual review was not performed.

---

## 1. What fundamentally changed

K0–K9 did **not** replace the combat execution chain with a monolithic resolver. The same modules still own card creation, rolling, damage dialog, apply, mitigation, transfer, AoE, heal/cleanse, and movement.

What was added is an **Identity Plane** that sits *before and beside* classification and declaration:

| Concern | Module (AFTER evidence) |
|---|---|
| Canonical identity | `src/utils/power-identity.ts` → `resolvePowerIdentity` |
| Artifact overlays | `src/utils/artifact-functions.ts` → `ARTIFACT_FUNCTION_CONTRACT` |
| Catalog | `src/utils/power-catalog.ts` + flat `ALL_POWER_TEMPLATES` |
| Decision wrapper | `src/utils/identity-shadow.ts` → `compareIdentityDecision` (`prefer: 'identity'`) |
| Radial segment routing | `src/radial-menu/options.ts` → `getSegmentIdForOption` |
| Diagnostics | `identity-preflight` + `seedArtifactLibrary` hold gate |

Legacy text/name paths remain as **fail-open bridges** when structured IDs are missing. They are shown explicitly (Identity Shadow security-group), not hidden.

Primary hit path AFTER:

`Token Radial → Identity classify → Attack Executor → Chat card → Attack Roll → Reaction Window → Damage Dialog → applyDamageToTarget → MasteryActor`

---

## 2. Structural delta (Combat Resolver diagram)

From Archify compare summary:

| Metric | Count |
|---|---|
| Components added | **9** |
| Components removed | **0** |
| Components changed (semantic) | **2** (`executor`, `heal`) |
| Components evidence-only / moved | 8 evidence-changed, 2 moved |
| Connections added | **14** |
| Connections removed | **4** |
| Connections rerouted | **4** |
| Boundaries added | **2** (Identity Plane; Legacy bridges) |

### Components introduced (stable ids)

`radial`, `identity`, `contracts`, `catalog`, `shadow`, `preflight`, `reactions`, `specials`, `limited`

### Components that disappeared

**None** of the BEFORE resolver nodes were deleted (`chat`, `executor`, `roll`, `raise`, `dmgdlg`, `apply`, `mitigation`, `transfer`, `aoe`, `heal`, `move`, `actor` all remain).

### Dependencies removed (connection ids)

| Removed id | BEFORE meaning | AFTER replacement |
|---|---|---|
| `card-click` | Chat → Executor “Angriff” | `radial-exec` (Radial → Executor) |
| `exec-roll` | Executor → Roll direct | `exec-chat` + `chat-roll` (card surface explicit) |
| `chat-heal` | Chat → Heal | `radial-heal` (heal/cleanse classified at radial) |
| `roll-dmg` | Roll → Damage Dialog direct “Hit” | `roll-react` + `react-dmg` (reaction window inserted) |

### Dependencies that remain

Damage hub topology is intact: `dlg-apply`, `apply-mit`, `apply-xfer`, `apply-actor`, `aoe-branch`, `forced`, `xfer-actor`, `roll-raise`, heal→actor.

### Foundry / Mastery overview deltas

- **Foundry:** 0 added/removed components or connections; 4 semantic sublabel/source updates (token actions, executor, roll, damage) + evidence refreshes. Topology unchanged.
- **Mastery:** 0 added/removed components; combat/stones/packs/dice sublabels and sources updated; `stone-gate` label `round` → `identity`. Topology unchanged.

---

## 3. Answers to the ten comparison questions

1. **Which components disappeared?**  
   None from the BEFORE combat chain. Tree-based power maps are gone from *code* (`ALL_POWER_TEMPLATES` flat registry) but were never separate diagram nodes.

2. **Which components were introduced?**  
   Identity Plane (`identity`, `contracts`, `catalog`, `shadow`), entry `radial`, runtime `reactions` / `specials` / `limited`, diagnostic `preflight`.

3. **Which dependencies were removed?**  
   Four edges above — mostly replaced by more accurate routing (radial-first, chat as card surface, reactions before damage), not deleted capabilities.

4. **Which dependencies remain?**  
   Executor→damage apply hub, mitigation, transfer, AoE, forced move, heal→actor, raise, actor persistence. Foundry GM relay / encounter socket path unchanged.

5. **Were routing decisions centralized?**  
   **Partially.** Segment/Limited/Heal/Cleanse/Reaction-kind gates now prefer `resolvePowerIdentity` via `compareIdentityDecision`. Mechanics sanctioning (DR/Phasing) is centralized in `power-mechanics`. Execution remains distributed across modules — there is still no single Combat Resolver class.

6. **Were duplicate responsibilities eliminated?**  
   **Partially.** Flat catalog removed tree-map duplication. Name/text classification is demoted to bridges rather than deleted. Specials still retain a display-name bridge. Some heuristic paths (teleport tags, NPC/maneuver skips) remain outside the identity shadow.

7. **Has the Combat Resolver become easier to understand?**  
   **Yes at the classification layer** (one identity plane, explicit bridges). **The execution chain is longer to draw** (21 vs 12 nodes) because previously implicit radial/reactions/specials/limited are now visible. Understandability of *routing intent* improved; understandability of *end-to-end surface area* did not shrink.

8. **Is the execution path clearer?**  
   **Yes.** Radial → card → roll → reactions → damage → apply is closer to actual control flow than BEFORE’s Chat→Executor shortcut and Roll→Damage without reactions.

9. **Where does unnecessary complexity still exist?**  
   - Fail-open text bridges across many sites (executor, radial, heal/cleanse, reactions, specials, mechanics).  
   - `damage-dialog.ts` remains a large hub.  
   - Identity plane adds modules (`shadow`, `preflight`, migrations, seed hold) adjacent to combat.  
   - Overview diagrams still collapse combat into one box — detail lives only in the combat diagram.

10. **Has architectural complexity decreased, or merely moved?**  
    **Moved and partially reorganized — not net-reduced in diagram size.**  
    - Classification complexity moved from scattered name checks into identity + shadow + bridges.  
    - Execution complexity largely stayed in place.  
    - Diagram component count **increased** 12 → 21 (+75%).  
    - Measurable improvement is **centralization of routing preference**, not deletion of resolver modules.

---

## 4. What became simpler vs what remains complex

**Simpler**

- Power identity is one function with a hard rule: no name/description reads for resolution.
- Radial segment, Limited declaration, and heal/cleanse gates share one decision pattern (`prefer: 'identity'`).
- Artifact K2/K3 overlays have an explicit contract table instead of ad-hoc branching alone.
- DR/Phasing sanction lists are closed at the aggregator.

**Still complex**

- Distributed resolver chain (by design; never collapsed).
- Allowlisted legacy bridges required until migration coverage is complete.
- Damage dialog / apply hub size.
- Library seed + auto-refresh hold + preflight as operational complexity beside combat.

---

## 5. Did K0–K9 meet its architectural objectives?

Against the observed AFTER architecture (source-backed diagrams + compare receipts):

| Objective (from identity refactor intent) | Evidence-based verdict |
|---|---|
| Canonical ID-based power resolution | **Met** — `resolvePowerIdentity` + catalog/contracts |
| Centralize classification / routing preference | **Mostly met** — shared `compareIdentityDecision` at key gates |
| Keep legacy bridges visible / fail-open | **Met** — bridges remain in source and in the diagram |
| Simplify Combat Resolver into one orchestrator | **Not attempted / not met** — no such module exists; chain remains distributed |
| Reduce overall combat module surface | **Not demonstrated** — core resolver modules remain; identity modules added |

### Final assessment

**Yes — K0–K9 genuinely improved the architecture of power *identity and routing*, and made the Combat Resolver chain more honest and easier to reason about at classification time.**

It did **not** simplify the combat system into a smaller execution graph. Complexity was **reorganized**: identity concerns are now a visible plane with centralized preference, while execution hubs and legacy bridges remain. The biggest improvements are identity-primary gates and explicit bridge policy; the biggest remaining weaknesses are the still-large damage hub, residual text bridges, and operational identity tooling (preflight/seed/migration) living beside combat.

Ready for independent Fable review.
