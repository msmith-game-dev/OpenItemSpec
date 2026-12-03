# OpenItemSpec — 0.1-draft

> ## ⚠ This is a draft. Nothing here is stable.
>
> **No compatibility is promised between draft versions.** Fields may be renamed, removed, or change
> meaning without a migration path. Documents written today may not validate tomorrow. Semantic
> versioning begins at 1.0 (OpenQuestSpec ADR-0006, adopted by ADR-0001).

---

## What this is

OpenItemSpec describes **item content**: the currencies a game counts, the items it defines, the
recipes that turn items into other items, and the loot tables that drop them. It describes
**definitions only** — what a Flame Wand *is* — never a particular copy of one, an inventory or a
save (ADR-0002).

An item document is **JSON**. YAML and comments are not supported.

## Normative artifacts

```
openitem-0.1-draft.schema.json    the schema — structural validity
openitem-0.1-draft.exports.json   where each kind's ids live (OpenGameSpec ADR-0004)
$id: https://raw.githubusercontent.com/msmith-game-dev/OpenItemSpec/main/packages/schema/openitem-0.1-draft.schema.json
```

The schema is **JSON Schema 2020-12**. Any conforming validator can check an item document without
OpenItemSpec tooling. Where this prose and the schema disagree about structural validity, **the
schema wins** and this document is wrong.

## Document structure

```json
{
  "openitem": "0.1-draft",
  "info": { "title": "Arcanus Legends — items" },
  "currencies": { "magic-crystal": { "name": "Magic Crystal" } },
  "items": {
    "fire-i": {
      "name": "Fire I", "category": "material", "tier": 1, "element": "fire", "stack": 99,
      "material": { "slot": "core" }, "stats": { "fire-damage": 5 },
      "price": { "currency": "magic-crystal", "sell": 3 }
    },
    "flame-wand": {
      "name": "Flame Wand", "category": "equipment", "tier": 1, "element": "fire",
      "stats": { "magic-damage": 8 },
      "progression": { "levels": [ { "xp": 80, "stats": { "fire-damage": 2 } },
                                   { "xp": 160, "unlocks": ["augment-slot"] } ] }
    }
  },
  "recipes": {
    "flame-wand": {
      "output": { "item": "flame-wand" },
      "ingredients": { "core": { "items": ["fire-i"], "quantity": 2 } },
      "costs": { "magic-crystal": 25 },
      "station": "x-arcanus-station:forge",
      "combineStats": true
    }
  },
  "lootTables": {
    "imp": { "entries": [ { "item": "fire-i", "chance": 0.35 },
                          { "currency": "magic-crystal", "chance": 0.7, "quantity": { "min": 1, "max": 3 } } ] }
  }
}
```

A complete document is [`examples/arcanus-legends.json`](../../examples/arcanus-legends.json).

### Root

| Field | | |
|---|---|---|
| `openitem` | required | The specification version, `"0.1-draft"`. A validator that does not implement the declared version **must reject** the document. |
| `info` | required | `title` (required), `version` (the content's version, not the specification's), `description`. No `x-` fields. |
| `currencies`, `items`, `recipes`, `lootTables` | at least one | Maps keyed by id. A document may hold any subset: a document of loot tables alone is valid, and resolves its items against the other documents it is validated with (*Catalogues*). |

**Ids** are kebab-case (`^[a-z0-9]+(-[a-z0-9]+)*$`) and never begin with `x-`. They are map keys,
not fields (OpenQuestSpec ADR-0011). Shipped ids are **permanent**: saves and references store them,
so renaming one is a breaking content change for every game that shipped it (OpenGameSpec ADR-0004
§7).

### Kinds

Each map holds one **kind**, allocated to this specification in the OpenGameSpec registry:

| Kind | Map |
|---|---|
| `currency` | `/currencies` |
| `item` | `/items` |
| `recipe` | `/recipes` |
| `loot-table` | `/lootTables` |

### Currencies

`name` (required), `description`. Something counted rather than carried (ADR-0004). Currency amounts
everywhere in this format are **whole numbers**.

### Items

| Field | | Meaning |
|---|---|---|
| `name` | required | Player-facing name |
| `category` | required | Open vocabulary (ADR-0003). Recommended: `material`, `equipment`, `consumable`, `valuable`, `key` |
| `description` | | Authored intent or flavour |
| `tags` | | Unique open-vocabulary words, matched by recipe filters |
| `tier` | | Whole number ≥ 0 |
| `element` | | Open vocabulary |
| `stack` | | Maximum stack size, ≥ 1. **Absent means 1: the item does not stack** |
| `price` | | `{ currency, buy?, sell? }`, at least one of `buy`/`sell`. **`buy` is what a merchant charges the player; `sell` is what a merchant pays the player.** Base prices only — discounts and stock are the merchant's business. Absent means not traded (ADR-0004) |
| `stats` | | Map of stat name → number. Flat contributions, combined by **addition** only (ADR-0005). For a material, what it contributes to a `combineStats` recipe |
| `material` | | `{ slot }` — marks a crafting material and the slot it fills. Recommended slots: `base`, `core`, `augment`, `wand` |
| `progression` | | `{ levels: [...] }` — see below |

Weight, equip slots, durability, rarity and modifiers are **not** in this format (ADR-0004, ADR-0005).
Use an `x-` field.

**Recommended stat names** (non-normative; validators never reject others): `magic-damage`,
`fire-damage`, `ice-damage`, `lightning-damage`, `nature-damage`, `spell-damage`, `health`, `mana`,
`armor`, `crit-chance`, `cast-speed`, `move-speed`, `magic-find`. A stat's unit is the game's.

### Progression

```json
"progression": { "levels": [ { "xp": 80, "stats": { "mana": 4 } }, { "xp": 160, "unlocks": ["augment-slot"] } ] }
```

- An item with progression starts at **level 1**. `levels[i]` describes level `i + 2`.
- `xp` is the experience needed to go **from the previous level to this one** — per level, not
  cumulative.
- `stats` are **added** to the item's stats on reaching the level; stats at level *n* are the item's
  stats plus every grant from level 2 to *n*.
- `unlocks` are open-vocabulary feature names the game interprets.
- The **maximum level** is `levels.length + 1`. An item at its maximum level is **mastered**. Experience
  beyond the last threshold has no effect.
- A level is computed from total experience by walking the table: while the experience left reaches
  the next level's `xp`, subtract it and advance. One award can cross several levels.

How experience is earned is the game's (ADR-0007).

### Recipes

| Field | | Meaning |
|---|---|---|
| `output` | required | `{ item, quantity? }`, quantity default 1 |
| `ingredients` | required | Map of **slot id** → ingredient. Slot ids are local to the recipe |
| `costs` | | Map of currency id → whole amount ≥ 1 |
| `station` | | An **open-slot reference** (below) naming where it is crafted |
| `name`, `description` | | |
| `combineStats` | | Default false. When true, the crafted item's stats are the output item's stats plus, for every ingredient consumed, that item's `stats` times the quantity consumed |

An **ingredient** has exactly one of:

- `items` — a non-empty list of accepted items, or
- `filter` — every property present must hold: `category`, `slot` (the item's material slot),
  `element`, `minTier`, `maxTier` (inclusive; an item with no tier fails either), `tags` (the item
  carries all of them).

plus `quantity` (default 1, consumed from one offered stack), `optional` (default false) and
`mastered` (default false: when true, the offered copy must be at its maximum level, so only items with
progression qualify).

### Loot tables

`entries` (required, non-empty, **ordered**), `name`, `description`. Each entry drops **exactly one**
of `item`, `currency` or `table`, with:

- `chance` in (0, 1], default 1;
- `quantity`: a whole number ≥ 1, or `{ "min", "max" }` rolled uniformly, both inclusive. Default 1.

Rolling a table:

1. Entries are processed **in order**, and **each rolls independently**: one entry's success says
   nothing about another's. A table is a list of independent chances, not a weighted pick (ADR-0006).
2. An entry drops when a uniform draw in [0, 1) is below its chance. An entry whose chance is 1 always
   drops.
3. A dropped `item` or `currency` yields its quantity. A dropped `table` is rolled **quantity times**,
   each roll following these same rules.

Magic find, luck, scaling and who receives the drop are the game's. Where the randomness comes from
is the game's: an implementation takes the random source from its caller and never creates one.

## References

Following OpenGameSpec ADR-0004 (adopted by ADR-0008):

- **Typed slots** hold the bare id of the kind the field names: a recipe output's `item`, an
  ingredient's `items`, a loot entry's `item` / `currency` / `table`, a price's `currency`. The id may
  carry its own kind as a redundant qualifier (`item:fire-i`), which is accepted; any other qualifier
  is a schema error. Cost **keys** are bare ids only.
- **Open slots** — in 0.1-draft only a recipe's `station` — hold `[kind ":"] id-path`:
  - no colon: opaque host data, never interpreted (`"village forge"`);
  - a vendor kind `x-<vendor>-<kind>:` followed by any id: never resolved (`x-arcanus-station:forge`);
  - a kind this specification defines (`item:anvil`): resolved like a typed reference (SEM-1);
  - any other family kind followed by an id-path of kebab-case ids (`npc-service:ysolde/temper`):
    **unchecked** — an implementation that has no exports for that kind reports it as unchecked and
    does not fail, unless the run is *closed*.

  A host string containing a colon must be written as a vendor kind.

## Catalogues

A **catalogue** is the set of item documents validated together in one run. A single document is a
catalogue of one. Within a catalogue:

- an id is unique **per kind** across every document (SEM-3) — two kinds may share an id;
- typed references and own-kind open references resolve against every document (SEM-1);
- loot tables nest across documents, and SEM-2 applies across them.

References never name a file.

## Extensions

Fields whose names begin `x-` are **vendor extensions** (OpenQuestSpec ADR-0010, adopted by
ADR-0001). They are permitted on the document root, a currency, an item, a recipe, an ingredient, a
loot table and a loot entry — nowhere else. Their values may be any JSON and are never interpreted.
Every other unrecognised field is rejected: silently ignoring it would turn a typo into data loss.

## The boundary: schema validity vs semantic validity

The schema checks structure. Five rules cannot be expressed in JSON Schema — they compare values
across a document or across documents. **A document breaking one passes schema validation and is
still invalid.** An implementation claiming specification conformance must check all five.

### SEM-1 — references resolve

Every typed reference, every cost key, and every open-slot reference qualified with a kind this
specification defines names an entity of that kind in the catalogue.

### SEM-2 — loot tables are acyclic

No loot table reaches itself through `table` entries, directly or through others. Rolling a table in a
cycle never terminates, however small the chances. A table reached by two paths is not a cycle.

### SEM-3 — ids are unique per kind across the catalogue

Each document's keys are unique by construction; two documents in one catalogue may not define the
same id for the same kind. (The corpus is single-document, so this rule is covered by
implementation tests, not corpus cases.)

### SEM-4 — ranges are ordered

A quantity range's `min` is at most its `max`; a filter's `minTier` is at most its `maxTier`.

### SEM-5 — every ingredient can be satisfied

At least one item in the catalogue is accepted by each ingredient — by its list or its filter — and,
when the ingredient requires `mastered`, at least one such item has progression. A recipe with an
impossible slot is a recipe nobody can craft, and is nearly always a misspelling.

### What is *not* a semantic rule

- Whether a price, chance or XP table is *sensible* — that is tuning.
- Whether a recipe's output appears in any loot table, or an item is ever obtainable — content may be
  granted by the game.
- Whether a stat or category name is recommended — vocabularies are open (ADR-0003).

## Conformance

Conformance is self-certified against the corpus in [`corpus/`](corpus/index.json) (OpenQuestSpec
ADR-0013, adopted by ADR-0001). Each case records `expect`, and for invalid cases `layer` (`schema` or
`semantic`) and for semantic cases the `rule` it breaks. Two levels:

- **Schema-conformant** — accepts every `valid` case and rejects every `schema` case. Any stock JSON
  Schema 2020-12 validator is this.
- **Specification-conformant** — additionally rejects every `semantic` case, for the rule recorded.

Adding a corpus case can invalidate a claim someone has already made, so corpus changes are
announced.

## Deliberately absent from 0.1-draft

- Item instances, inventories, starting inventories, saves (ADR-0002).
- Weighted "pick one of" loot tables (ADR-0006). A table of independent entries is all there is.
- Percentage, multiplicative and conditional modifiers (ADR-0005).
- Prices in more than one currency (ADR-0004).
- Consumable effects (healing, buffs) — the game's, or an `x-` field.
- Generating one catalogue from several documents: the toolchain validates catalogues but generates
  from one document at a time.
