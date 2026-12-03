# Milestones

Driven by Arcanus Legends' item content (its `docs/game_design/living_village.md` §2, §3, §7.4, §7.5),
tracked there as *[OpenItemSpec] Item Document Decisions, 0.1-draft & Unity Generator* (Guild quest
`ois-v01`). Unblocked 2026-12-03 when OpenGameSpec ADR-0004 (cross-specification references) was
accepted.

---

## Decide what an item document is [COMPLETED]

> **Completed:** 2026-12-03

> Before a schema can be written, four questions need answers with reasons attached. This milestone
> produces those answers as accepted ADRs — not a schema.

### Acceptance Criteria

- [x] An accepted ADR on **definition versus instance** — [ADR-0002](docs/adr/0002-definitions-not-instances.md):
      definitions only; instances, inventories and saves are the game's
- [x] An accepted ADR on **stat vocabulary**, with the OpenQuestSpec precedent addressed —
      [ADR-0003](docs/adr/0003-open-stat-vocabulary.md): open kebab-case names, recommended core set
- [x] An accepted ADR on **inventory semantics**, rule by rule — [ADR-0004](docs/adr/0004-inventory-semantics.md):
      stack size, prices, currencies in; weight, equip slots, durability, rarity out
- [x] An accepted ADR on **modifiers** — [ADR-0005](docs/adr/0005-no-modifiers.md): excluded; flat additive stats
- [x] Each ADR states whether it adopts or diverges from the family conventions —
      [ADR-0001](docs/adr/0001-adopt-openquestspec-conventions.md) records every adoption and the one
      divergence (no `params` bag)
- [x] (added) Scope: recipes and loot tables are kinds here — [ADR-0006](docs/adr/0006-recipes-and-loot-tables-in-scope.md);
      progression — [ADR-0007](docs/adr/0007-progression-is-data.md); family references —
      [ADR-0008](docs/adr/0008-adopt-family-references.md)

### Tasks

- [x] Draft the ADRs as `Proposed`
- [x] Review them, and record what changed — posted to the owner as one question (Guild Hall
      `900d1375`) with acceptance as the fallback, on the owner's standing instruction to approve and
      ask for changes later. **No line-by-line review changed the text**; each record says so.
- [x] Only then: open a milestone for the `0.1-draft` schema

---

## The 0.1-draft schema [COMPLETED]

> **Completed:** 2026-12-03

> A normative schema, prose and corpus for item documents, and the pure core and CLI that validate
> them — OpenQuestSpec's layout (ADR-0001).

### Acceptance Criteria

- [x] `openitem-0.1-draft.schema.json` (JSON Schema 2020-12) valid against the meta-schema and green
      under Ajv for every corpus case
- [x] `openitem-0.1-draft.exports.json` — the OpenGameSpec ADR-0004 exports declaration, used by core
- [x] `SPECIFICATION.md` describes every field, the reference rules, catalogues, and the five semantic
      rules with the schema/semantic boundary
- [x] Corpus: 39 cases (10 valid, 19 schema-invalid, 10 semantic-invalid covering SEM-1, 2, 4, 5);
      SEM-3 needs two documents and is covered by core's tests
- [x] `@openitem/core`: pure, catalogue validation, references resolved across documents, loot cycles
      found with an explicit stack, open/closed handling of foreign references, normalized view model
- [x] `@openitem/cli`: `validate` (text/JSON, `--closed`), exit codes 0/1/2/70
- [x] A document describing Arcanus's items validates — [`examples/arcanus-legends.json`](examples/arcanus-legends.json)
      (today's items plus the planned T1/T2 roster, wand XP tables, recipes, loot tables)

---

## Unity generator [COMPLETED]

> **Completed:** 2026-12-03

> Self-contained C# from an item document: the data and the rules Arcanus would otherwise hand-write —
> level from XP, recipe matching, loot rolls.

### Acceptance Criteria

- [x] `openitem generate unity <file> --out <dir> [--namespace <ns>]`; validation runs first and
      blocks generation
- [x] Logic-less templates over a typed view model (OQS ADR-0003); deterministic output
- [x] Emits `ItemData`, `ItemRules` (progression, recipe checks, crafted stats, independent loot rolls
      with a caller-supplied `System.Random`), `ItemCatalog`, and ids + data per kind
- [x] Golden files for the example and every valid corpus case
- [x] Opt-in dotnet compile harness: the Arcanus output compiles at C# 9 with warnings as errors and
      passes a 123-check behaviour harness; corpus outputs compile side by side; hostile ids compile
- [x] Compile the generated output with Unity's own compiler invocation, record the result (below)

#### Unity compile record

**2026-12-03 — Unity 7000.0.0a10, Windows 11, Arcanus Legends `master`.** The output of
`openitem generate unity examples/arcanus-legends.json --namespace Arcanus.Items.Generated` (7 files),
plus a probe class calling `LootRoller.Roll`, `ItemProgression.LevelForXp` and `RecipeRules.Check`,
was added to the `Arcanus.Content` compilation and compiled with the editor's own compiler invocation:
the Bee response file Unity generated for that assembly (`Library/Bee/artifacts/1900b0aEDbg.dag/
Arcanus.Content.rsp`, output paths redirected to a scratch folder) — same `csc.dll` (DotNetSdk 10.0.303
Roslyn), same 336 references, analyzers and defines, `-langversion:9.0`. **Result: exit 0, no errors,
no warnings from generated or probe code** (the 8 warnings are Arcanus's own, including Unity 7's
`UAL0010/UAL0013` static-cleanup analyzer on Arcanus types — it raised nothing on the generated static
classes). Done outside the editor process: this proves compilation, not runtime behaviour in Unity;
the dotnet harness covers behaviour.

#### QA outcome

Self-QA by the implementing session (Arcanus Guild, Tamsin), not an independent pass. 410 tests plus 3
opt-in dotnet tests, all passing. Seven mutations of the emitted rules (level loop stopping after one
level, a single shared loot roll, crafted stats ignoring quantity, mastery unchecked, optional slots
treated as required, an exclusive range maximum, `maxTier` ignored) were each caught by the harness.
The `check-jsonschema` cross-validator CI job was ported but **not run locally** (no network for
`pip`); it runs in CI.

---

## Next

- Arcanus Legends: *Items from OpenItemSpec* — author `content/items/arcanus.items.json`, pin this
  toolchain, generate into `Scripts/Content/Item/Generated/`, migrate saves to ids.
- Generating one catalogue from several documents (deferred by ADR-0008).
- Weighted loot tables (deferred by ADR-0006), when a game pulls them.
