# ADR-0005: Stats are flat additive contributions; percentage and conditional modifiers are excluded

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decided:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

"+10% fire damage while below half health" turns a data format into a rules engine: it needs an
evaluation order, a stacking policy between additive and multiplicative terms, conditions, and an
opinion on when a value is recomputed. The scaffold asked for that boundary to be crossed
deliberately or not at all.

Arcanus's real needs are additive: a wand's stats are its own plus each material's contribution, and
each level adds a fixed grant (`living_village.md` §1.2, §3.1). Its one percentage-like stat,
`cast-speed`, is stored as an integer percentage and summed like any other.

## Decision

- Every number in `stats` is a **flat contribution, combined by addition**. The format has no
  multiplicative term, no condition, no target selector and no evaluation order.
- Where this format combines stats itself, it adds: stats at a level are base stats plus every level
  grant up to it; a recipe with `combineStats` produces its output's stats plus each consumed
  ingredient's stats (multiplied by the quantity consumed).
- What a stat *does* — that `cast-speed: 5` means 5% faster — is the game's. A game that wants a
  percentage stat names one and interprets it.

## Alternatives considered

### A modifier object (`{ stat, op: add | multiply, value, when }`)

The common shape in moddable games. Rejected for 0.1-draft: it needs an evaluation order and a
condition vocabulary that no consumer has asked for, and an expression language would be the next
request. If a game pulls it, it is a new field in a later draft; flat `stats` stay valid.

### Leave combination entirely to the game

Rejected because the two combinations Arcanus needs (level grants, crafted stats) are exactly the
logic it would otherwise hand-write and get subtly different across call sites — the reason the
generator exists.

## Consequences

**Positive**

- Stat arithmetic is trivially deterministic and identical in every generator.
- Documents stay data; there is nothing to evaluate.

**Negative**

- **"+10% fire damage" is not expressible** except as a game-interpreted stat name. Games that rely on
  multiplicative stacking will find this format too thin.
- Addition is baked into the generated rules; a game that wants crafted stats averaged instead of
  summed cannot use `combineStats`.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The founding records were posted to the project
owner together (Guild Hall question `900d1375`) with acceptance as the stated fallback, on the owner's
standing instruction for this milestone: approve, and ask for changes after. A requested change is a
superseding record, not an edit here.
