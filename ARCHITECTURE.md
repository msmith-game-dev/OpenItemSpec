# Architecture

> Last updated: 2026-12-03

OpenItemSpec is two products in one repository, following the pattern
[OpenQuestSpec](https://github.com/msmith-game-dev/OpenQuestSpec) established — and, per
[ADR-0001](docs/adr/0001-adopt-openquestspec-conventions.md), its rules. Where this file is silent,
OpenQuestSpec's `ARCHITECTURE.md` describes the rule this repository copied.

1. **The specification** — a versioned, language-agnostic format for item content. Its normative
   artifacts are a JSON Schema and an exports declaration anyone can use without running our code.
2. **The toolchain** — parser, validator and template-based code generator.

The specification must be able to outlive any implementation of the toolchain.

**ADR numbering.** `ADR-00NN` means this repository's records. `OQS ADR-00NN` means an OpenQuestSpec
record — adopted here by ADR-0001 unless stated. `OpenGameSpec ADR-00NN` means a family record.

## Build status

| Package | Status | What is there |
|---|---|---|
| `packages/schema` | **Shipped** 2026-12-03 | Schema 2020-12, exports declaration, `SPECIFICATION.md`, 39-case corpus |
| `packages/core` | **Shipped** 2026-12-03 | Parse, schema, SEM-1..5 across a catalogue, open/closed references, normalize. Pure |
| `packages/generators` | **Shipped** 2026-12-03 | Unity target. Golden files; opt-in compile-and-run test |
| `packages/cli` | **Shipped** 2026-12-03 | `openitem validate [--closed] [--format json]`, `openitem generate unity` |

## Place in the OpenGameSpec family

Authority runs one way: this repository is authoritative for every rule about item documents; the
umbrella's `docs/openitem/README.md` describes and never defines. **A release here is not finished
until `docs/specs.json` and `docs/openitem/README.md` in `../OpenGameSpec` are updated in one
commit** — a stale registry entry fails no build, it publishes something false.

The kinds this specification defines — `currency`, `item`, `recipe`, `loot-table` — are allocated to
it in the registry (OpenGameSpec ADR-0004). Adding a kind is a registry change as well as a schema
change.

## Folder structure

```
packages/
  schema/      openitem-0.1-draft.schema.json, openitem-0.1-draft.exports.json,
               SPECIFICATION.md, corpus/. ZERO dependencies, no TypeScript.
  core/        Parse -> schema -> semantic (catalogue) -> normalize. PURE.
  generators/  templates/unity/*.hbs + src/unity/ (view model, naming, literals).
               golden/ — committed output for every valid corpus case;
               test/dotnet/ — the C# behaviour harness.
  cli/         argv, files, terminal output, exit codes. The only package
               permitted fs, process and console.
examples/      arcanus-legends.json and its committed generated output
scripts/       corpus runner, schema meta-check, core purity, legal files.
               No validation logic of their own
docs/adr/      eight records, all accepted
```

Dependency direction is strictly one-way: `cli → generators → core → schema`.

## Layer rules

As OpenQuestSpec (OQS ADR-0003, 0005, 0007, 0008), with these specifics:

- **`schema`** holds the exports declaration beside the schema. `core` imports it to find where each
  kind lives, so the declaration is exercised by every run rather than published untested.
- **`core`** validates a **catalogue** — a list of documents — not a single document
  (`validateCatalogue`; `parseAndValidate` is a catalogue of one). Semantic rules run only once every
  document has passed the schema, so no reference is reported as dangling because of an unrelated
  schema error elsewhere. Unchecked references (kinds of other specifications) are returned as data;
  `closed: true` turns them into `OIS0013` diagnostics. That decision lives in `core`, not in the
  CLI.
- **`generators`** make every choice in the view model (`src/unity/view-model.ts`), including list
  separators and the one multi-line layout helper; templates only place and iterate.
- **`cli`** passes every readable file to `core` as one catalogue. `generate` takes exactly one
  document in 0.1-draft.

## Determinism

As OpenQuestSpec: identical input gives byte-identical output; no timestamps, paths or user names; keyed
collections sorted by id (codepoint order) in `core`; authored arrays — loot entries, progression
levels, an ingredient's item list — keep authored order, because in them order is data; `\n` line
endings; files sorted by path. Verified by `golden.test.ts`, including reversing every key in the
example.

## Naming conventions

| Thing | Convention | Example |
|---|---|---|
| Packages | `@openitem/<name>` | `@openitem/core` |
| Diagnostic codes | `OIS` + four digits, permanent (OQS ADR-0015) | `OIS0008` |
| Ids (authored) | kebab-case, never `x-`; map keys | `fire-i`, `flame-wand` |
| Vocabulary terms | kebab-case, open (ADR-0003) | `fire-damage`, `augment-slot` |
| Spec fields | camelCase | `lootTables`, `combineStats` |
| Generated C# members | PascalCase from id; `_` suffix on a collision | `fire-i` → `ItemIds.FireI`, `items` → `Items.Items_` |
| Environment variables | `OPENITEM_` prefix | `OPENITEM_NO_COLOR`, `OPENITEM_DOTNET`, `OPENITEM_UPDATE_GOLDEN` |

## Error handling

`core` never throws for user input; it returns diagnostics with `severity`, `layer`
(`syntax` · `schema` · `semantic`), `code`, `message`, `pointer`, and `loc` when parsed from text.
The ledger is `DIAGNOSTIC_CATALOGUE` in `packages/core/src/diagnostic.ts` (OIS0001–OIS0013). CLI exit
codes: 0 valid (unchecked references do not fail an open run), 1 invalid, 2 usage, 70 internal.

## Testing strategy

```bash
pnpm run check         # corpus:meta, corpus (Ajv), purity, legal, typecheck, test — what CI runs
pnpm test              # build, then every unit, conformance, golden and CLI test
OPENITEM_UPDATE_GOLDEN=1 pnpm test        # regenerate golden files after a template change; review the diff
OPENITEM_DOTNET=<dotnet 6+> pnpm test     # also compile emitted C# 9 and run the behaviour harness
```

- **Corpus** — single-document cases with `expect`, `layer`, `rule`. Run through Ajv (`pnpm run
  corpus`) and through `core` (`conformance.test.ts`). SEM-3 needs two documents and is covered by
  `semantic.test.ts`.
- **Contract tests** — every diagnostic has a pointer, a location and an honest layer, across hostile
  input; a ten-thousand-deep loot-table chain and a twenty-thousand-item document validate without
  exhausting the stack.
- **Golden files** — `examples/generated/unity/arcanus-legends/` and
  `packages/generators/golden/unity/corpus/<case>/`.
- **Compile tests (opt-in, not in CI)** — the Arcanus output compiles at C# 9 with warnings as errors
  and runs `test/dotnet/Harness.cs` (progression, recipe checks, crafted stats, loot independence,
  seeded determinism); every valid corpus case compiles side by side; ids named after every generated
  type compile. Seven deliberate mutations of the emitted rules were each caught when the harness was
  written. **Compiling inside Unity is a manual step, recorded in `MILESTONES.md`.**

## Emitted code

See [`packages/generators/README.md`](packages/generators/README.md) for the Unity target's files,
naming, and the rule semantics the specification leaves to implementations (draw order of loot
rolls, recipe check order). Emitted code uses no `UnityEngine` API, allocates nothing in the
per-evaluation path except where documented, never reads a clock, and takes all randomness from the
caller. There is no emitted save format (ADR-0002).

## Decision records

| ADR | Status | Decision |
|---|---|---|
| [0001](docs/adr/0001-adopt-openquestspec-conventions.md) | **Accepted** | Adopt OpenQuestSpec's format and toolchain conventions, one by one; no `params` bag |
| [0002](docs/adr/0002-definitions-not-instances.md) | **Accepted** | Definitions only, never instances |
| [0003](docs/adr/0003-open-stat-vocabulary.md) | **Accepted** | Open vocabularies with recommended values |
| [0004](docs/adr/0004-inventory-semantics.md) | **Accepted** | Stacking, prices, currencies are data; weight, slots, durability are not |
| [0005](docs/adr/0005-no-modifiers.md) | **Accepted** | Flat additive stats; no modifiers |
| [0006](docs/adr/0006-recipes-and-loot-tables-in-scope.md) | **Accepted** | Recipes and loot tables are kinds here; independent rolls |
| [0007](docs/adr/0007-progression-is-data.md) | **Accepted** | Progression is data; earning XP is the game's |
| [0008](docs/adr/0008-adopt-family-references.md) | **Accepted** | Adopt OpenGameSpec ADR-0004 |

All eight were accepted on 2026-12-03 without a line-by-line review, on the owner's instruction to
approve and ask for changes later. A change is a superseding record.

## Not applicable

Database, HTTP server, authentication: none — this is a format and a toolchain. Network access: none
in any package.
