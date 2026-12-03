# ADR-0004: Stack size, prices and currencies are data; weight, equip slots and durability are not

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decided:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

Inventory semantics are game design wearing data's clothing. Every rule the format takes in narrows
the games that can use it; every rule it leaves out is something each game re-invents. The scaffold
asked for a decision per rule, stating whether it is data or design.

Arcanus's needs (`living_village.md` §2): materials and consumables stack, wands do not; magic
crystals are a currency that recipes cost and loot drops; the merchant sells potions and T1 bases and
buys surplus materials at a few crystals each. It has no weight, no equip-slot system beyond "the
wand", and no durability.

## Decision

| Rule | Verdict | Form |
|---|---|---|
| **Stacking** | data | `stack`: the maximum stack size, an integer ≥ 1. Absent means 1: the item does not stack |
| **Currencies** | data, and a referenceable kind | a `currencies` map keyed by id; a currency is not an item (it has no stack, no slot, and is counted, not carried) |
| **Prices** | data | `price`: `{ currency, buy?, sell? }` — what a merchant charges (`buy`) and pays (`sell`), in one currency. Absent means the item is not traded |
| Weight, encumbrance | design | not in the format; `x-` if a game needs it |
| Equip slots, equip rules | design | not in the format; `category` and tags are the hook |
| Durability, charges, expiry | instance state | excluded by ADR-0002 |
| Rarity | presentation | not in the format in 0.1-draft; a tag (`rare`) or `x-` |

Prices are base prices. Discounts, reputation, rotating stock and haggling are a merchant's
behaviour, which belongs to whatever describes the merchant (an NPC specification, or the game).

## Alternatives considered

### Currencies as items with a `currency` category

One collection fewer. Rejected because currency behaves differently in every rule that matters — it
is never stacked, slotted or crafted from — and a recipe cost or loot drop of "an item that happens
to be currency" would make every consumer special-case it. A separate kind also gives
OpenGameSpec ADR-0004 a clean target: `currency:magic-crystal`.

### A single `value` field

The minimum. Rejected because Arcanus already has two prices — what the merchant charges and what it
pays — and deriving one from the other with a fixed ratio is a design decision a data format should
not hard-code.

### Prices in several currencies

Real games do it. Deferred: one currency per price covers Arcanus, and an array of prices is an
additive change in a later draft.

## Consequences

**Positive**

- Arcanus's crystals, stacking and merchant prices are all expressible without `x-`.
- Recipes and loot tables can reference a currency with the same typed-reference rules as items.

**Negative**

- **Games with weight-based inventories get nothing from this format** for that rule.
- One currency per price will not survive a game with gold *and* tokens on the same item.
- `buy` and `sell` are named from the player's side of the counter; some readers will read them the
  other way. The prose defines them and the generated code documents them.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The founding records were posted to the project
owner together (Guild Hall question `900d1375`) with acceptance as the stated fallback, on the owner's
standing instruction for this milestone: approve, and ask for changes after. A requested change is a
superseding record, not an edit here.
