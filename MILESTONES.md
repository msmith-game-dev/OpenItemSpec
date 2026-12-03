# Milestones

## Decide what an item document is

> Before a schema can be written, four questions need answers with reasons attached. This milestone
> produces those answers as accepted ADRs — not a schema.

Promoted from the OpenGameSpec initiative backlog. This repository exists because the family needs a
second and third specification; it is empty because the family has not yet decided the things they
depend on.

**The stakes are higher here than for any other specification in the family.** Items are what
everything else points at, so a mistake in this format is inherited by every specification that
references it. The usual argument for shipping something rough and iterating does not apply: the cost
of a bad early decision is paid by documents and formats that do not exist yet and cannot be
consulted.

### Acceptance Criteria

- [ ] An accepted ADR on **definition versus instance** — whether "the iron sword in slot 3 with 47
      durability" is in scope at all. This is the first fork, and a format that conflates the two
      cannot describe a save file
- [ ] An accepted ADR on **stat vocabulary**: fixed set or open strings, with the precedent from
      OpenQuestSpec's objective types addressed rather than ignored
- [ ] An accepted ADR on **inventory semantics** — stacking, weight, slots, equip rules — stating for
      each whether it is data or game design, because every one included narrows the format's reach
- [ ] An accepted ADR on **modifiers**, or an explicit decision to exclude them. "+10% fire damage"
      turns a data format into a rules engine, and that boundary should be crossed deliberately
- [ ] Each ADR states whether it adopts or diverges from the family conventions in `README.md`

### Tasks

- [ ] Draft the four ADRs as `Proposed`
- [ ] Review them, and record what changed
- [ ] Only then: open a milestone for the `0.1-draft` schema

### Blocked on

The **cross-specification reference** decision in
[OpenGameSpec](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/initiative-backlog.md).

This is a real blocker rather than a courtesy. Items are the thing other specifications refer to, so
if this format settles first, the family's reference design gets reverse-engineered from whatever
this repository happened to choose. The dependency runs in that direction and not the other.

**2026-12-03: a proposal exists, and the block stands until it is accepted.** OpenGameSpec
[ADR-0004](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/adr/0004-cross-specification-references.md)
is **Proposed**. If accepted as written, it asks three things of this specification and nothing else
about its structure:

- **Name the kinds it defines** — at least `item` — and have them allocated in the family registry.
- **Keep referenceable entities in id-keyed maps** and ship an **exports declaration** beside the
  schema saying where each kind's ids live, so a quest or dialogue tool can index an item document
  without understanding it.
- **Decide whether loot tables are its kind or another specification's.** Arcanus Legends, which
  pulled the record, needs loot tables, shop stock and wand-recipe materials to point at items; the
  record deliberately leaves the owner open.

The first four ADRs above can start once ADR-0004 is accepted; each should say how it uses it.

---

## The 0.1-draft schema

> Not started, and deliberately not specified. Its shape depends on every decision above.

Blocked on the milestone above.

---
