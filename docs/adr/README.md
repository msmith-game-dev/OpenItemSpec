# Architecture Decision Records

Why the architecture is the way it is. Each record is immutable once accepted — a changed
decision means a new ADR that supersedes the old one, never an edit to the original.

Status: **Proposed** (awaiting `/adr-review`) · **Accepted** · **Rejected** · **Superseded** · **Deprecated**

| # | Title | Status | Date |
|---|---|---|---|
| [0001](0001-adopt-openquestspec-conventions.md) | Adopt OpenQuestSpec's format and toolchain conventions, recorded one by one | **Accepted** | 2026-12-03 |
| [0002](0002-definitions-not-instances.md) | An item document describes item definitions, never item instances | **Accepted** | 2026-12-03 |
| [0003](0003-open-stat-vocabulary.md) | Stats, categories, elements and tags are open vocabularies with recommended values | **Accepted** | 2026-12-03 |
| [0004](0004-inventory-semantics.md) | Stack size, prices and currencies are data; weight, equip slots and durability are not | **Accepted** | 2026-12-03 |
| [0005](0005-no-modifiers.md) | Stats are flat additive contributions; modifiers are excluded | **Accepted** | 2026-12-03 |
| [0006](0006-recipes-and-loot-tables-in-scope.md) | Recipes and loot tables are kinds of this specification, with independent loot rolls | **Accepted** | 2026-12-03 |
| [0007](0007-progression-is-data.md) | Item progression is data; earning XP is the game's | **Accepted** | 2026-12-03 |
| [0008](0008-adopt-family-references.md) | Adopt OpenGameSpec ADR-0004 — kinds, typed references, exports, a catalogue | **Accepted** | 2026-12-03 |

## What belongs here

Decisions binding **this** specification. Decisions binding the whole family belong in
[OpenGameSpec](https://github.com/msmith-game-dev/OpenGameSpec/tree/main/docs/adr).

The family conventions listed in [README.md](../../README.md) are **observed, not binding** — they
were decided in OpenQuestSpec's own records, which bind OpenQuestSpec and nothing else. This
repository adopting one of them is a decision worth recording here. So is diverging from one.

Read [OpenQuestSpec's ADRs](https://github.com/msmith-game-dev/OpenQuestSpec/tree/main/docs/adr)
before proposing anything: several of the arguments this repository will need have already been had
there, and repeating them without reference wastes the reasoning.

## Where things live

| File | Question it answers |
|---|---|
| `docs/adr/` | **Why** the architecture is the way it is, and what was rejected |
| `ARCHITECTURE.md` | **What** the resulting rules are, stated prescriptively |
| `MILESTONES.md` | What is being built next, and how it will be known to be done |
