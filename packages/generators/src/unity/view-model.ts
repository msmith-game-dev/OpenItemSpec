/**
 * ItemDocument → the typed view models the Unity templates render.
 *
 * Every decision about WHAT to emit is made here, in TypeScript, where it is
 * typed and unit-tested (OQS ADR-0003, adopted by ADR-0001). Templates receive
 * finished C# expressions and lists to iterate; they never choose between
 * alternatives.
 *
 * Ordering is inherited from `core`, which sorts every keyed collection, stat
 * list and tag list by id and keeps authored arrays (loot entries, levels, an
 * ingredient's item list) in authored order. Nothing is re-sorted here.
 *
 * `x-` values are never interpreted: they become canonical JSON text and are
 * emitted as opaque metadata.
 */

import type { Currency, Extensions, Ingredient, Item, ItemDocument, LootEntry, LootTable, OpenReference, Recipe, Stat } from '@openitem/core';
import { canonicalJson, csArray, csArrayBlock, csBool, csDouble, csInt, csString, csStringArray, docLines } from './csharp.js';
import { memberName } from './naming.js';

export interface HeaderView {
  readonly specVersion: string;
  readonly generatorVersion: string;
}

/** Shared by every template: the header partial and the namespace. */
export interface FileView {
  readonly header: HeaderView;
  readonly namespace: string;
}

/** One id constant and the data object for it. */
export interface EntityView {
  /** The member on the data class (`Items.FireI`). */
  readonly memberName: string;
  /** The constant on the id class (`ItemIds.FireI`); differs only where a name collides with its class. */
  readonly idMemberName: string;
  readonly idLiteral: string;
  readonly summaryLines: readonly string[];
  /** The constructor arguments, one per line, already formatted and separated: `name: "Fire I",`. */
  readonly arguments: readonly string[];
}

export interface CollectionFileView extends FileView {
  readonly entities: readonly EntityView[];
}

export interface CatalogView {
  readonly specVersionLiteral: string;
  readonly generatorVersionLiteral: string;
  readonly titleLiteral: string;
  readonly versionLiteral: string;
  readonly descriptionLiteral: string;
  readonly summaryLines: readonly string[];
  readonly extensionsLiteral: string;
  readonly currencies: readonly string[];
  readonly items: readonly string[];
  readonly recipes: readonly string[];
  readonly lootTables: readonly string[];
}

export interface CatalogFileView extends FileView {
  readonly catalog: CatalogView;
}

/** The column constructor arguments start at in `collection.cs.hbs`. */
const ARGUMENT_INDENT = 12;

/**
 * A reference to an id this document defines, emitted as its generated
 * constant (`ItemIds.FireI`) rather than a string: a renamed or removed item
 * then breaks the build of the generated code itself. core has already proved
 * the id exists (SEM-1), and `generate` takes one document, so the constant is
 * always emitted beside it.
 */
function idRef(idClass: string, id: string): string {
  return `${idClass}.${memberName(id, idClass)}`;
}

export const CLASS = {
  currencies: 'Currencies',
  currencyIds: 'CurrencyIds',
  items: 'Items',
  itemIds: 'ItemIds',
  recipes: 'Recipes',
  recipeIds: 'RecipeIds',
  lootTables: 'LootTables',
  lootTableIds: 'LootTableIds',
} as const;

/** The member name an id gets in its data class; the id class uses the same name unless it collides there. */
function entity(id: string, dataClass: string, idClass: string, summary: readonly (string | undefined)[], args: readonly string[]): EntityView {
  const idMember = memberName(id, idClass);
  return {
    memberName: memberName(id, dataClass),
    idMemberName: idMember,
    idLiteral: csString(id),
    summaryLines: docLines(...summary),
    // Separators are placed here so the template only iterates (OQS ADR-0003).
    arguments: [`id: ${idClass}.${idMember}`, ...args].map((arg, i, all) => (i < all.length - 1 ? `${arg},` : arg)),
  };
}

export function currencyView(currency: Currency): EntityView {
  return entity(currency.id, CLASS.currencies, CLASS.currencyIds, [currency.name, currency.description], [
    `name: ${csString(currency.name)}`,
    `description: ${csString(currency.description)}`,
    `extensions: ${extensionsLiteral(currency.extensions)}`,
  ]);
}

export function itemView(item: Item): EntityView {
  return entity(item.id, CLASS.items, CLASS.itemIds, [`${item.name} (${item.category})`, item.description], [
    `name: ${csString(item.name)}`,
    `description: ${csString(item.description)}`,
    `category: ${csString(item.category)}`,
    `tags: ${csStringArray(item.tags)}`,
    `hasTier: ${csBool(item.tier !== undefined)}`,
    `tier: ${csInt(item.tier ?? 0)}`,
    `element: ${csString(item.element)}`,
    `stack: ${csInt(item.stack)}`,
    `price: ${
      item.price === undefined
        ? 'null'
        : `new ItemPrice(${idRef(CLASS.currencyIds, item.price.currency)}, ${csBool(item.price.buy !== undefined)}, ${csInt(item.price.buy ?? 0)}, ${csBool(item.price.sell !== undefined)}, ${csInt(item.price.sell ?? 0)})`
    }`,
    `stats: ${statsLiteral(item.stats)}`,
    `materialSlot: ${csString(item.materialSlot)}`,
    `levels: ${csArrayBlock(
      'ItemLevel',
      item.levels.map((level) => `new ItemLevel(${csInt(level.xp)}, ${statsLiteral(level.stats)}, ${csStringArray(level.unlocks)})`),
      ARGUMENT_INDENT,
    )}`,
    `extensions: ${extensionsLiteral(item.extensions)}`,
  ]);
}

export function recipeView(recipe: Recipe): EntityView {
  return entity(recipe.id, CLASS.recipes, CLASS.recipeIds, [recipe.name ?? `Makes ${recipe.output.item}`, recipe.description], [
    `name: ${csString(recipe.name)}`,
    `description: ${csString(recipe.description)}`,
    `outputItem: ${idRef(CLASS.itemIds, recipe.output.item)}`,
    `outputQuantity: ${csInt(recipe.output.quantity)}`,
    `ingredients: ${csArrayBlock('IngredientData', recipe.ingredients.map(ingredientLiteral), ARGUMENT_INDENT)}`,
    `costs: ${csArray('CurrencyCost', recipe.costs.map((cost) => `new CurrencyCost(${idRef(CLASS.currencyIds, cost.currency)}, ${csInt(cost.amount)})`))}`,
    `station: ${stationLiteral(recipe.station)}`,
    `combineStats: ${csBool(recipe.combineStats)}`,
    `extensions: ${extensionsLiteral(recipe.extensions)}`,
  ]);
}

export function lootTableView(table: LootTable): EntityView {
  return entity(table.id, CLASS.lootTables, CLASS.lootTableIds, [table.name ?? table.id, table.description], [
    `name: ${csString(table.name)}`,
    `description: ${csString(table.description)}`,
    `entries: ${csArrayBlock('LootEntryData', table.entries.map(lootEntryLiteral), ARGUMENT_INDENT)}`,
    `extensions: ${extensionsLiteral(table.extensions)}`,
  ]);
}

export function catalogView(document: ItemDocument, generatorVersion: string): CatalogView {
  const refs = (dataClass: string, ids: readonly { id: string }[]) => ids.map(({ id }) => `${dataClass}.${memberName(id, dataClass)}`);
  return {
    specVersionLiteral: csString(document.specVersion),
    generatorVersionLiteral: csString(generatorVersion),
    titleLiteral: csString(document.info.title),
    versionLiteral: csString(document.info.version),
    descriptionLiteral: csString(document.info.description),
    summaryLines: docLines(document.info.title, document.info.description),
    extensionsLiteral: extensionsLiteral(document.extensions),
    currencies: refs(CLASS.currencies, document.currencies),
    items: refs(CLASS.items, document.items),
    recipes: refs(CLASS.recipes, document.recipes),
    lootTables: refs(CLASS.lootTables, document.lootTables),
  };
}

function ingredientLiteral(ingredient: Ingredient): string {
  const filter = ingredient.filter;
  const filterLiteral =
    filter === undefined
      ? 'null'
      : `new IngredientFilter(${[
          csString(filter.category),
          csString(filter.slot),
          csString(filter.element),
          csBool(filter.minTier !== undefined),
          csInt(filter.minTier ?? 0),
          csBool(filter.maxTier !== undefined),
          csInt(filter.maxTier ?? 0),
          csStringArray(filter.tags),
        ].join(', ')})`;

  return `new IngredientData(${[
    csString(ingredient.id),
    csString(ingredient.description),
    csArray('string', ingredient.items.map((id) => idRef(CLASS.itemIds, id))),
    filterLiteral,
    csInt(ingredient.quantity),
    csBool(ingredient.optional),
    csBool(ingredient.mastered),
    extensionsLiteral(ingredient.extensions),
  ].join(', ')})`;
}

const ID_CLASS: Readonly<Record<LootEntry['kind'], string>> = {
  item: CLASS.itemIds,
  currency: CLASS.currencyIds,
  table: CLASS.lootTableIds,
};

const DROP_KIND: Readonly<Record<LootEntry['kind'], string>> = {
  item: 'LootDropKind.Item',
  currency: 'LootDropKind.Currency',
  table: 'LootDropKind.Table',
};

function lootEntryLiteral(entry: LootEntry): string {
  return `new LootEntryData(${[
    DROP_KIND[entry.kind],
    idRef(ID_CLASS[entry.kind], entry.id),
    csString(entry.description),
    csDouble(entry.chance),
    csInt(entry.minQuantity),
    csInt(entry.maxQuantity),
    extensionsLiteral(entry.extensions),
  ].join(', ')})`;
}

/**
 * A station is emitted as data — kind and id strings — never as another
 * generator's symbol (OpenGameSpec ADR-0004 §6). An opaque string has no kind.
 */
function stationLiteral(station: OpenReference | undefined): string {
  if (station === undefined) return 'EntityRef.None';
  if (station.form === 'opaque') return `new EntityRef(null, ${csString(station.raw)}, ${csString(station.raw)})`;
  return `new EntityRef(${csString(station.kind)}, ${csString(station.id)}, ${csString(station.raw)})`;
}

function statsLiteral(stats: readonly Stat[]): string {
  return csArray('ItemStat', stats.map((stat) => `new ItemStat(${csString(stat.name)}, ${csDouble(stat.value)})`));
}

export function extensionsLiteral(extensions: Extensions): string {
  const entries = Object.entries(extensions).sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  return csArray(
    'ItemExtension',
    entries.map(([key, value]) => `new ItemExtension(${csString(key)}, ${csString(canonicalJson(value))})`),
  );
}
