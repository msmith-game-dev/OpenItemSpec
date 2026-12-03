# ADR-0003: Stats, categories, elements and tags are open kebab-case vocabularies with recommended values

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decided:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

Every item format must decide whether `fire-damage` is a word the specification defines or a string
the game defines. A fixed vocabulary makes documents portable between games and tools able to explain
a stat; an open one makes the format usable by a game whose stats nobody anticipated.

Evidence from the one consumer: Arcanus's `ItemStat` has 31 fields, its materials already need a
`nature-damage` the enum lacks (its *Nature I* core falls through to magic damage because there is no
Earth/Nature case), and its design adds `crit-chance` and `cast-speed`. A fixed list written today
would be wrong for Arcanus within a month and wrong for the next game on day one.

The precedent: OpenQuestSpec 0.1-draft left objective and reward `type` as open kebab-case strings
with no vocabulary (its ADR-0012), on the argument that a vocabulary should be pulled by real
documents rather than guessed. That precedent is followed here, with one difference: items have
enough real data behind them (Arcanus's) to *recommend* values now.

## Decision

- **Stats** are a map from a kebab-case stat name to a finite number:
  `"stats": { "fire-damage": 5, "mana": 4 }`. Names are open; the specification lists a
  **recommended core set** (non-normative) — `magic-damage`, `fire-damage`, `ice-damage`,
  `lightning-damage`, `nature-damage`, `spell-damage`, `health`, `mana`, `armor`, `crit-chance`,
  `cast-speed`, `move-speed`, `magic-find` — so two games that mean the same thing are nudged to spell
  it the same way. A stat's unit is the game's (Arcanus's `cast-speed` is an integer percentage).
- **Category** (required on every item) is an open kebab-case string; recommended values `material`,
  `equipment`, `consumable`, `valuable`, `key`.
- **Element** (optional) and **tags** (optional, unique) are open kebab-case strings. Material
  **slot** (`base`, `core`, `augment`, `wand` recommended) is the same.
- Validators never reject an unrecommended value. Recommending is prose, not schema.

## Alternatives considered

### A closed enum of stats

Portable and self-describing. Rejected: it fails the first consumer today (see Context), and every new
stat would be a specification release — the cost OpenQuestSpec's ADR-0012 refused for objective types.

### Open strings with no recommendations

Maximally neutral. Rejected because it gives up the cheapest portability win available: most action
RPGs call fire damage the same thing, and saying so costs one table in the prose.

### Stats as an array of `{ stat, value }`

Allows the same stat twice. Rejected: a stat appearing twice has no defined meaning, and a map makes
uniqueness structural (as id-keyed maps do, OQS ADR-0011).

## Consequences

**Positive**

- Arcanus's 31 stats, and its missing `nature-damage`, are expressible with no specification change.
- Generated code carries stats as `(name, value)` data, so adding a stat needs no regeneration of
  rules.

**Negative**

- **Two games can disagree on what `armor` means** and nothing will tell them. Portability of stats
  is advisory only.
- **A typo is a new stat.** `fire-damge` validates. A game that wants its stats checked needs its own
  list — a closed-validation option is a candidate for a later draft.
- Tools cannot explain a stat ("+5 fire damage") without the game's help.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The founding records were posted to the project
owner together (Guild Hall question `900d1375`) with acceptance as the stated fallback, on the owner's
standing instruction for this milestone: approve, and ask for changes after. A requested change is a
superseding record, not an edit here.
