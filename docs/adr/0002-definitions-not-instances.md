# ADR-0002: An item document describes item definitions, never item instances

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decided:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

The scaffold named this the first fork and the one with the largest blast radius: is "the Flame Wand
in slot 3 at level 2 with 47 XP" in scope? If it is, the format holds mutable state, needs a save
concept, a second document type, and rules for migrating instances when definitions change.

Arcanus Legends, which drives this draft, separates the two already. Its definitions are content
(`ScriptableObjects/Items`); its instances are save data (`WandItem` with `Level`, `Experience`,
rolled `Stats`), written by Easy Save under its own five-slot save system. Its quest generator made
the same split: OpenQuestSpec documents describe quests, and the emitted code owns the save format.
What Arcanus needs from this format is the content: what a Flame Wand *is*, what it takes to craft,
how much XP each level needs, and what a level grants.

## Decision

An OpenItemSpec document holds **definitions only**: currencies, items, recipes and loot tables, all
immutable content. Nothing in it describes a particular copy of an item, a player's inventory, or a
quantity owned.

- Fields that only make sense per copy — current level, current XP, durability, charges, the rolled
  stats of a crafted item — are **not** fields of this format.
- Where a definition depends on instance state, it says what the state must be and leaves holding it
  to the game: progression lists XP thresholds, never a current XP; a recipe ingredient may require a
  *mastered* item, and the game says whether the copy offered is.
- Generated code may **compute** over instance state the host passes in (level from XP, stats at a
  level, whether offered items satisfy a recipe) — pure functions of definition plus host state. It
  never stores instance state and emits no save format.

## Alternatives considered

### Definitions and instances in one format, two document types

Lets the format describe a save file and a starting inventory. Rejected for 0.1-draft: it doubles the
schema and the toolchain, puts this format in charge of save migration — the hardest compatibility
problem in game data — and Arcanus would not use it, because its saves are its own and are being
migrated on its own schedule. If a second game needs portable instances, that is a new document type
in a later draft or a separate specification (OpenGameSpec's idea backlog already lists OpenSaveSpec).

### Starting inventories only

A tempting middle ground. Rejected because it is an instance list under another name, and the first
"starting inventory with one pre-levelled wand" reintroduces everything above.

## Consequences

**Positive**

- The document is pure content: diffable, reviewable, regenerated, never written by the game.
- Generated code has no save format, so this format never forces a consumer's save migration.
- The id is the only thing an instance needs to point at its definition, which is exactly what
  OpenGameSpec ADR-0004's version-free references provide.

**Negative**

- **The format cannot describe a save or a starting inventory.** A game needs its own representation
  for both, and two games cannot exchange inventories through this format.
- **Instance rules leak into definitions anyway**: "mastered" is an instance condition expressed in a
  recipe. Each such leak has to be argued; a format drifting into instance state one flag at a time is
  the failure this record exists to prevent.
- Shipped ids become permanent (OpenGameSpec ADR-0004 §7): saves store them, so renaming an item is a
  breaking change for every game that saved it.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The founding records were posted to the project
owner together (Guild Hall question `900d1375`) with acceptance as the stated fallback, on the owner's
standing instruction for this milestone: approve, and ask for changes after. A requested change is a
superseding record, not an edit here.
