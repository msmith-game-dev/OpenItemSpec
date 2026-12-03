# Idea Backlog

> Raw ideas for OpenItemSpec, one line each. Not prioritised, not committed to.
> Ideas that span the family belong in
> [OpenGameSpec](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/idea-backlog.md).
> Nothing is deleted — dropped ideas keep their line and gain a reason.

## Open

### Identity and structure

- Item definition versus item instance as separate document types
- Item categories or tags as open strings rather than a fixed enum
- Variants: the same item at different tiers, without duplicating the definition
- Sets and collections, where wearing several items grants something extra
- Whether an item can reference another item — components, contained items, bundles

### Stats and modifiers

- Units: does weight mean kilograms, or whatever the game says
- Modifiers as data versus a rules engine, and where that line sits
- Stacking rules for two modifiers touching the same stat
- Derived values, and whether the format computes anything at all

### Inventory semantics

- Stack size, and whether stacking is a property of the item or the inventory
- Equip slots as an open vocabulary
- Weight and encumbrance as optional fields
- Durability, charges, and expiry — state that belongs to instances, not definitions

### Economy

- Base value versus contextual price, and whether the format touches prices at all
- Rarity as a first-class field, given it drives presentation in most games

### Localization and presentation

- Externalize display names and descriptions by key
- Icon and model asset ids as `x-` extensions versus first-class fields

### Tooling

- Inventory browser rendering a document — the Swagger UI analogue
- Importer from a Unity ScriptableObject item database
- Browser playground for editing and validating with nothing installed

## Promoted

<!-- Move here when an idea becomes a milestone. Record the date. -->

- 2026-12-03 — Items keyed by id, following OpenQuestSpec's choice over arrays → ADR-0001, 0.1-draft
- 2026-12-03 — Fixed stat vocabulary versus open string keys → ADR-0003 (open, with recommendations)
- 2026-12-03 — Whether loot tables live here or in a separate specification → ADR-0006 (here)
- 2026-12-03 — Cross-document validation: a quest reward naming an item that exists → ADR-0008, catalogue validation in core (item references; quest-side checking is OpenQuestSpec's adoption)

## Dropped

<!-- Move here rather than deleting. Record the date and the reason. -->

_None yet._
