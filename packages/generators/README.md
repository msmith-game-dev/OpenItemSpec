# @openitem/generators

Code generators for OpenItemSpec item documents. One target today: **Unity**, self-contained C#
(OpenQuestSpec ADR-0008, adopted by ADR-0001) — the data *and* the rules are generated into your
project, and there is no runtime package to install.

```sh
openitem generate unity content/items/arcanus.items.json --out Assets/Scripts/Items/Generated --namespace Arcanus.Items.Generated
```

## What the Unity target emits

| File | Contents |
|---|---|
| `ItemData.cs` | Immutable data types: `ItemData`, `CurrencyData`, `RecipeData`, `IngredientData`, `LootTableData`, `LootEntryData`, `ItemStat`, `ItemPrice`, `ItemLevel`, `CurrencyCost`, `ItemExtension`, `EntityRef` |
| `ItemRules.cs` | `ItemProgression` (level from XP, stats and unlocks at a level, mastery), `RecipeRules` (per-slot check, affordability, crafted stats), `LootRoller` (independent rolls) |
| `ItemCatalog.cs` | Document info, `x-` metadata, `AllItems` / `AllCurrencies` / `AllRecipes` / `AllLootTables`, and `Find*` lookups by id |
| `Items.cs`, `Currencies.cs`, `Recipes.cs`, `LootTables.cs` | Per kind: an `…Ids` class of `const string` ids and a class of `static readonly` data, one member per entity |

Every file is emitted even when its collection is empty, so the file set never depends on content.

## Conventions

- **C# 9, no `UnityEngine`.** Compiles in Unity 2021.2+ and outside an editor (the opt-in dotnet
  test compiles it with warnings as errors). Verified inside Unity only on 7000.0.0a10.
- **Names.** `fire-i` → `ItemIds.FireI` and `Items.FireI`. The mapping is injective (OpenQuestSpec's
  `pascalFromId`). A name that would equal its class, a type the generated code uses (`Array`,
  `ItemIds`, …) or an inherited `object` member gets a trailing `_` (`items` → `Items.Items_`).
- **Own references are constants.** A recipe's output, ingredient items, costs, prices and loot
  entries name `ItemIds.X` / `CurrencyIds.X` / `LootTableIds.X`, so removing an item breaks the
  generated code's own build. A station — an open-slot reference to another specification or to the
  game — is an `EntityRef(kind, id, raw)` of strings (OpenGameSpec ADR-0004 §6).
- **Order.** Collections, stats and tags are sorted by id/name; loot entries, levels and ingredient
  item lists keep authored order.
- **`x-` values** are carried as canonical JSON text in `Extensions` and never interpreted.

## Rule semantics the specification leaves to implementations

- **Loot rolls** take a `System.Random` from the caller and never create one. Entries roll in order.
  An entry whose effective chance (chance × multiplier) is ≥ 1 draws no number, and a fixed quantity
  draws none, so a guaranteed entry never shifts another entry's outcome under the same seed. A
  quantity range draws `min + floor(u × (max − min + 1))`. Nested tables are rolled in place and never
  returned. The optional multiplier is the hook for magic find; the format holds base chances only.
- **Recipe checks are per slot.** The game passes what the player put in each slot
  (`SlotOffer(slot, item, stack size, level)`), so there is no search. Failures are reported in a
  fixed order: unknown slot, duplicate slot, unknown item, not accepted, not enough, not mastered,
  missing required slot.
- **Crafted stats** are the output's stats plus, when `combineStats`, each offered item's stats
  times the quantity its slot consumes. Ingredient levels do not affect them.
- **Allocation.** `LevelForXp`, `StatAt`, `HasUnlock`, `Check`, `CanAfford` and `Roll` allocate
  nothing beyond the drops appended; `StatsAt` and `CraftedStats` allocate their result.

## Not emitted

No save format: instances are the game's (ADR-0002). No `UnityEngine` types, no ScriptableObjects,
no icons — presentation stays in the game, keyed by id.
