# ADR-0008: Adopt OpenGameSpec ADR-0004 — kinds, typed references, an exports declaration, a catalogue

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decided:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

OpenGameSpec ADR-0004 (Accepted 2026-12-03) decides how family documents reference each other: kinds
allocated family-wide, bare ids in typed slots and qualified ids in open slots, identity per kind
across a catalogue, an exports declaration per specification, three validation layers with a missing
document reported as unchecked, and generators emitting foreign references as kind + id strings. It
asks this specification to name its kinds, key its entities by id, and ship an exports declaration.

This is the first specification written *after* that record, so it is also the record's first test.

## Decision

- **Kinds:** `currency`, `item`, `recipe`, `loot-table` (ADR-0006 here), allocated in OpenGameSpec's
  `docs/specs.json` when this draft is registered.
- **Typed slots hold bare ids** — a recipe output's `item`, an ingredient's `items`, a loot entry's
  `item` / `currency` / `table`, cost keys, a price's `currency`. A redundant matching qualifier
  (`item:fire-i` in an item slot) is **accepted**, as the family record recommends; a qualifier naming
  another kind is a schema error.
- **Open slots hold references in the family grammar**: in 0.1-draft only a recipe's `station`.
  Unqualified values are opaque; `x-<vendor>-<kind>:` values are never resolved; a qualified family
  kind this specification defines is resolved; any other family kind is **unchecked**.
- **Catalogue:** core validates a *set* of item documents together. An id is unique per kind across
  the set; typed references resolve across it. A single document is a catalogue of one.
- **Exports declaration:** `packages/schema/openitem-0.1-draft.exports.json`, zero dependencies,
  mapping each kind to the map that holds it. Core indexes documents by reading it, so the
  declaration is tested by use.
- **Closed runs:** the CLI's `--closed` flag turns unchecked references into errors.
- **Generated code** emits typed constants for its own ids and a station reference as
  `EntityRef(kind, id)` strings, never another generator's symbol.

## Alternatives considered

### Validate one document at a time, resolve nothing across documents

What OpenQuestSpec 0.1-draft does. Rejected: the family record defines identity across a catalogue,
and a game splitting items into several files (one per dungeon tier is the obvious split for Arcanus)
would otherwise see every cross-file reference as dangling.

### Typed slots accept only bare ids

Simpler grammar. Rejected because the family record says tools *should* accept a redundant qualifier,
and diverging in the first specification to implement it would teach authors two dialects.

## Consequences

**Positive**

- Every item reference in an item document is checked, including across files.
- The exports declaration has a real consumer from day one (core itself).

**Negative**

- **The validator is now a catalogue validator**: `validate a.json b.json` means "these belong
  together", unlike OpenQuestSpec's CLI where files are independent. A user validating unrelated item
  documents in one run will see duplicate-id errors between them.
- `generate` still takes one document in 0.1-draft — emitting one catalogue from several documents is
  deferred — so a game splitting its items gets one generated catalogue per file.
- Accepting `item:` in typed slots is a second way to write the same thing.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The founding records were posted to the project
owner together (Guild Hall question `900d1375`) with acceptance as the stated fallback, on the owner's
standing instruction for this milestone: approve, and ask for changes after. A requested change is a
superseding record, not an edit here.
