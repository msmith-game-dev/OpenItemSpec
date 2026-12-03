# OpenItemSpec

A specification for describing game item content — currencies, item definitions, recipes and loot
tables — and a toolchain that validates it and generates engine code from it.

Part of [OpenGameSpec](https://opengamespec.com). The model is OpenAPI: a versioned format with a
**normative JSON Schema**, so anyone can validate an item document in any language without installing
this project's tooling.

> ## ⚠ 0.1-draft
>
> **No compatibility is promised between draft versions.** Fields may be renamed or removed without a
> migration path. The format was written against one game (Arcanus Legends); a second game will find
> things it got wrong, and the draft phase exists so they can be fixed.

## What it describes

```json
{
  "openitem": "0.1-draft",
  "info": { "title": "Arcanus Legends — items" },
  "currencies": { "magic-crystal": { "name": "Magic Crystal" } },
  "items": {
    "fire-i": { "name": "Fire I", "category": "material", "tier": 1, "element": "fire",
                "stack": 99, "material": { "slot": "core" }, "stats": { "fire-damage": 5 } }
  },
  "recipes": { "...": "output, ingredient slots (item lists or filters), costs, station" },
  "lootTables": { "imp": { "entries": [ { "item": "fire-i", "chance": 0.35 } ] } }
}
```

- **Definitions only** — never a copy of an item, an inventory or a save (ADR-0002).
- **Open vocabularies** for stats, categories, elements and tags, with recommended values (ADR-0003).
- **Stacking, prices and currencies** are data; weight, equip slots and durability are not (ADR-0004).
- **Flat, additive stats** — no modifiers (ADR-0005).
- **Recipes and loot tables** with independent loot rolls (ADR-0006).
- **Progression**: per-level XP, stat grants, unlocks, and mastery at the last level (ADR-0007).
- **References** to other specifications follow OpenGameSpec ADR-0004 (ADR-0008).

The rules are in [`packages/schema/SPECIFICATION.md`](packages/schema/SPECIFICATION.md); the schema
is [`openitem-0.1-draft.schema.json`](packages/schema/openitem-0.1-draft.schema.json). A complete
example is [`examples/arcanus-legends.json`](examples/arcanus-legends.json).

## Toolchain

```sh
openitem validate items.json loot.json            # one catalogue: ids unique, references resolve across both
openitem validate items.json --closed             # foreign references (quests, NPC services) fail instead of being counted
openitem generate unity items.json --out Generated --namespace MyGame.Items
```

| Package | Version | What it is |
|---|---|---|
| `@openitem/schema` | 0.1.0-draft.0 | Normative schema, exports declaration, prose, 39-case conformance corpus. Zero dependencies |
| `@openitem/core` | 0.1.0-draft.0 | Parse → schema → five semantic rules across a catalogue → normalized view model. Pure |
| `@openitem/generators` | 0.1.0-draft.0 | Unity target: self-contained C# 9 — data plus progression, recipe and loot rules. See its [README](packages/generators/README.md) |
| `@openitem/cli` | 0.1.0-draft.0 | `openitem validate` / `openitem generate unity` |

Not yet published to npm.

## Family conventions

OpenItemSpec adopts OpenQuestSpec's conventions one by one in [ADR-0001](docs/adr/0001-adopt-openquestspec-conventions.md):
JSON with a normative schema, `N.M-draft` versioning, a self-certified corpus, `x-` extensions,
Apache 2.0, DCO sign-off — and the toolchain shape (pure core, logic-less templates, self-contained
Unity output). It diverges in one place: no unconstrained `params` object.

## Contributing

Contributions require a [DCO](https://developercertificate.org/) sign-off — commit with `git commit -s`.
See [CONTRIBUTING.md](CONTRIBUTING.md). Development: `pnpm install`, then `pnpm run check`.

## Licence

Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
