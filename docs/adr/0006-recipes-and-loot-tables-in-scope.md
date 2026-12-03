# ADR-0006: Recipes and loot tables are kinds of this specification, with independent loot rolls

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decided:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

OpenGameSpec ADR-0004 left one question to this specification: whether loot tables are its kind or
another's. The family idea backlog lists *OpenLootSpec* and *OpenCraftSpec* as candidates; neither
exists. Arcanus needs both now (`living_village.md` §2): wand recipes with base, core, augment and
wand slots, quantities and crystal costs; loot tables on creatures, chests and bosses with
**independent** rolls — its current single-roll implementation makes a 10% entry drop only together
with every ≥ 10% entry, which is a bug it is about to fix.

Recipes and loot tables are almost nothing *but* references to items. Every rule that makes them
checkable — "this ingredient names an item that exists", "this table drops an item that exists" —
needs the item document anyway.

## Decision

OpenItemSpec 0.1-draft defines four referenceable kinds, each an id-keyed map:

| Kind | Map | What it is |
|---|---|---|
| `currency` | `/currencies` | something counted rather than carried (ADR-0004 here) |
| `item` | `/items` | an item definition (ADR-0002) |
| `recipe` | `/recipes` | turns ingredients and currency into an output item |
| `loot-table` | `/lootTables` | what a source drops |

**Recipes.** An output item and quantity; ingredients keyed by slot id, each accepting either a list of
item ids or a **filter** (category, material slot, element, tier range, tags, mastered) with a
quantity and an `optional` flag; currency costs keyed by currency id; an optional `station` naming
where it is crafted (an open-slot reference — the station belongs to the game or a future NPC
specification); optional `combineStats` (ADR-0005).

**Loot tables.** A list of entries, each dropping exactly one of an item, a currency, or a nested
table, with a `chance` in (0, 1] and a quantity (fixed or a min–max range).

- **Every entry rolls independently.** One entry's success says nothing about another's. A table is
  a list of independent chances, not a weighted pick.
- A nested table entry that succeeds rolls the nested table `quantity` times.
- Tables may not nest into a cycle (a semantic rule).
- **Magic find, luck, level scaling and who receives the drop are the game's.** The format holds base
  chances; generated code takes a chance multiplier from the host if it wants one.
- Randomness is the host's: generated code takes the random source as an argument and never creates
  one, so a seeded source reproduces a roll exactly.

Weighted "pick one of" tables are excluded from 0.1-draft — Arcanus does not use them — and are an
additive change later (a `pick` mode on a table).

## Alternatives considered

### Separate OpenCraftSpec and OpenLootSpec now

Cleanest ownership. Rejected: two more repositories, registries and toolchains for documents that
cannot be validated without this one, pulled by one game. OpenGameSpec ADR-0004 makes a later split
cheap — references name kinds, not specifications, so `loot-table:imp` keeps working if the kind moves.

### Loot tables owned by the game (`x-`)

Rejected: loot tables are the main *consumer* of item references, and the family's point is that such
references are checkable.

### A single roll per table (Arcanus today)

Rejected as the semantics: correlated drops are the bug Arcanus is fixing.

## Consequences

**Positive**

- Arcanus's recipes and loot tables live in the same document as the items they name, validated
  together, generated together.
- Independent-roll semantics are specified once and implemented once, in generated code.

**Negative**

- **The specification is bigger than "items"**, and a game that only wants loot tables must adopt
  the item format too.
- **Weighted tables are missing**; many games use them, and their absence will be the first complaint.
- If crafting later moves to its own specification, `recipe` moves with it and this format has to
  deprecate a kind — a content migration for every adopter, paid once.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The founding records were posted to the project
owner together (Guild Hall question `900d1375`) with acceptance as the stated fallback, on the owner's
standing instruction for this milestone: approve, and ask for changes after. A requested change is a
superseding record, not an edit here.
