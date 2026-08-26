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

---

## The 0.1-draft schema

> Not started, and deliberately not specified. Its shape depends on every decision above.

Blocked on the milestone above.

---
