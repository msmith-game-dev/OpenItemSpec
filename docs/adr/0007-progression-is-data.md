# ADR-0007: Item progression is data — XP thresholds, per-level grants and mastery; earning XP is the game's

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decided:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

Arcanus wands level: each tier has an XP table (T1: 80, 160; T2: 120, 220, 340), each level above 1
grants element damage and mana, level 3 opens an augment slot, and the last level is **Mastered** —
a mastered wand is an ingredient of the next tier's recipe (`living_village.md` §3). Today those tables
live in ScriptableObjects and the rules in hand-written code with a known off-by-one history.

Where XP comes from (kills, bosses, first clears, puzzles), how it is shared in co-op, and what a level
looks like on screen are the game's design and change weekly.

## Decision

An item may carry `progression`:

```json
"progression": {
  "levels": [
    { "xp": 80,  "stats": { "fire-damage": 2, "mana": 4 } },
    { "xp": 160, "stats": { "fire-damage": 2, "mana": 4 }, "unlocks": ["augment-slot"] }
  ]
}
```

- Every item that has progression starts at **level 1**. `levels[i]` describes level `i + 2`: `xp` is
  the experience needed to go from the previous level to it (per-level, not cumulative); `stats` are
  **added** on reaching it (ADR-0005); `unlocks` are open kebab-case feature names the game
  interprets (`augment-slot`).
- The **maximum level** is `levels.length + 1`, and an item at its maximum level is **mastered**.
  There is no separate cap field — Arcanus's unused `maxLevel` field disagreeing with its XP table is
  the bug this avoids.
- A recipe ingredient may require a mastered item (`"mastered": true`), which only items with
  progression can satisfy.
- How XP is earned, split or lost is not in the format. Generated code computes level from total XP
  (looping, so one large award can cross several levels), XP to the next level, stats at a level and
  unlocks at a level — from definition plus the XP the host passes in.

## Alternatives considered

### Cumulative thresholds (`[80, 240]`)

Reads as "XP at which you reach level N". Rejected because designers tune the step, not the total
(Arcanus's tables are written as steps), and a step table cannot be non-monotonic by mistake.

### A level-up formula (`base × level²`)

Compact. Rejected: it is an expression language, and Arcanus's tables are hand-tuned per tier.

### Progression on a separate kind referenced by items

Lets tiers share a table. Rejected for 0.1-draft: one indirection for a saving of a few lines per
wand. Revisit if a game has hundreds of levelled items sharing tables.

## Consequences

**Positive**

- The cap cannot disagree with the table: it is derived from it.
- "Mastered" has one definition, shared by the item and the recipe that consumes it.

**Negative**

- **Tables are repeated** for items of the same tier.
- Per-level grants are explicit even when identical every level — verbose for long tables.
- Progression that is not XP-shaped (upgrade by materials only) is not expressible except through
  recipes.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The founding records were posted to the project
owner together (Guild Hall question `900d1375`) with acceptance as the stated fallback, on the owner's
standing instruction for this milestone: approve, and ask for changes after. A requested change is a
superseding record, not an edit here.
