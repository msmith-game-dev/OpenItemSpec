# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm install
pnpm run check         # corpus:meta, corpus, purity, legal, typecheck, test — what CI runs
pnpm test              # builds first, then vitest — unit, conformance, golden, CLI
OPENITEM_UPDATE_GOLDEN=1 pnpm test      # after a template change; commit and REVIEW the regenerated files
OPENITEM_DOTNET=<dotnet 6+> pnpm test   # also compile emitted C# and run test/dotnet/Harness.cs
```

Requires Node 22+ and pnpm 9 (local development has been on Node 20.12, which warns). On this machine
the only modern .NET SDK is Unity's: `D:/Unity/Editor/7000.0.0a10/Editor/Data/DotNetSdk/dotnet.exe`.

## What this repository is

**OpenItemSpec** — a format for item content (currencies, items, recipes, loot tables) and the
toolchain that validates it and generates engine code. Same architecture as OpenQuestSpec, adopted
record by record in ADR-0001; read `ARCHITECTURE.md` first. `OQS ADR-00NN` in comments means an
OpenQuestSpec record; bare `ADR-00NN` means this repository's.

## Rules worth knowing before changing anything

1. **`core` is pure, and it is checked** (`pnpm run purity`). Reading files belongs in `cli`.
2. **The schema is normative.** Change `SPECIFICATION.md` in the same commit as the schema.
3. **The corpus is published.** Adding a case can invalidate someone's conformance claim — announce it.
4. **Diagnostic codes are permanent** (`DIAGNOSTIC_CATALOGUE`, OIS0001–OIS0013). Never reuse.
5. **Validation is per catalogue.** Files validated together are one catalogue (ADR-0008); ids are
   unique per kind across them. Unchecked foreign references are data, not errors, unless `closed`.
6. **Generated output is committed.** A template change fails the golden tests until regenerated.
   Golden files prove nothing changed; only the opt-in dotnet test proves the C# is right.
7. **Kinds are allocated in OpenGameSpec.** A new referenceable map means a new kind in
   `../OpenGameSpec/docs/specs.json`, the exports declaration, and the schema — together.

## Traps

- Test files are not type-checked (`tsconfig.json` excludes them).
- A generated member name colliding with a type the templates use breaks compilation in the class
  that holds it — `RESERVED_TYPE_NAMES` in `src/unity/naming.ts` must list every type name a template
  mentions. The dotnet test compiles a document using all of them as ids.
- The harness's own method names must not equal generated class names (`Recipes()` shadowed `Recipes`).
- Do not put build output under `test/dotnet/` (`obj/` is gitignored; it holds machine paths).

## Family obligations

A version change here also updates `../OpenGameSpec/docs/specs.json` and `docs/openitem/README.md` in
one commit there. Commit with `git commit -s` (DCO). Arcanus Legends consumes this via a pinned
toolchain — see its milestone *Items from OpenItemSpec*.
