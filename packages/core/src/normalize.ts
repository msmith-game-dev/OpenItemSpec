/**
 * Turns a validated document into the ItemDocument view model.
 *
 * Three things happen here that deliberately do not happen downstream.
 *
 * Keyed maps become arrays SORTED BY ID (codepoint order, never locale order).
 * The document carries no order for them (OQS ADR-0011), so encounter order is
 * whatever the parser produced; sorting here means no generator can get it
 * wrong. Stat maps and tag lists are sorted the same way. Arrays the author
 * ordered — loot entries, progression levels, an ingredient's item list —
 * keep their order: in those, order is data (loot entries roll in order, which
 * is what makes a seeded roll reproducible).
 *
 * Typed references lose their redundant qualifier (`item:fire-i` → `fire-i`),
 * so every consumer sees one spelling. Defaults the specification states are
 * applied: quantity 1, chance 1, stack 1, optional and mastered false.
 *
 * `x-` values are copied across untouched and never interpreted.
 */

import { bareId, readOpenReference, type OpenReference } from './references.js';

export type ExtensionValue = unknown;
export type Extensions = Readonly<Record<string, ExtensionValue>>;

export interface ItemDocument {
  readonly specVersion: string;
  readonly info: DocumentInfo;
  /** Each sorted by id. */
  readonly currencies: readonly Currency[];
  readonly items: readonly Item[];
  readonly recipes: readonly Recipe[];
  readonly lootTables: readonly LootTable[];
  readonly extensions: Extensions;
}

export interface DocumentInfo {
  readonly title: string;
  readonly version?: string;
  readonly description?: string;
}

/** A stat contribution. Lists of these are sorted by name. */
export interface Stat {
  readonly name: string;
  readonly value: number;
}

export interface Currency {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly extensions: Extensions;
}

export interface Price {
  readonly currency: string;
  readonly buy?: number;
  readonly sell?: number;
}

export interface Level {
  /** Experience from the previous level to this one. */
  readonly xp: number;
  readonly stats: readonly Stat[];
  /** Sorted. */
  readonly unlocks: readonly string[];
}

export interface Item {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly category: string;
  /** Sorted. */
  readonly tags: readonly string[];
  readonly tier?: number;
  readonly element?: string;
  /** 1 when the document gives none: the item does not stack. */
  readonly stack: number;
  readonly price?: Price;
  readonly stats: readonly Stat[];
  readonly materialSlot?: string;
  /** Levels above 1, in order. Empty when the item has no progression. */
  readonly levels: readonly Level[];
  readonly extensions: Extensions;
}

export interface Filter {
  readonly category?: string;
  readonly slot?: string;
  readonly element?: string;
  readonly minTier?: number;
  readonly maxTier?: number;
  /** Sorted. */
  readonly tags: readonly string[];
}

export interface Ingredient {
  /** The slot id, local to the recipe. */
  readonly id: string;
  readonly description?: string;
  /** Bare item ids in authored order; empty when the ingredient uses a filter. */
  readonly items: readonly string[];
  readonly filter?: Filter;
  readonly quantity: number;
  readonly optional: boolean;
  readonly mastered: boolean;
  readonly extensions: Extensions;
}

export interface Cost {
  readonly currency: string;
  readonly amount: number;
}

export interface Recipe {
  readonly id: string;
  readonly name?: string;
  readonly description?: string;
  readonly output: { readonly item: string; readonly quantity: number };
  /** Sorted by slot id. */
  readonly ingredients: readonly Ingredient[];
  /** Sorted by currency id. */
  readonly costs: readonly Cost[];
  readonly station?: OpenReference;
  readonly combineStats: boolean;
  readonly extensions: Extensions;
}

export type LootDropKind = 'item' | 'currency' | 'table';

export interface LootEntry {
  readonly kind: LootDropKind;
  /** Bare id of the item, currency or nested table. */
  readonly id: string;
  readonly description?: string;
  readonly chance: number;
  readonly minQuantity: number;
  readonly maxQuantity: number;
  readonly extensions: Extensions;
}

export interface LootTable {
  readonly id: string;
  readonly name?: string;
  readonly description?: string;
  /** Authored order: entries roll in this order. */
  readonly entries: readonly LootEntry[];
  readonly extensions: Extensions;
}

const EXTENSION_PREFIX = 'x-';

type Raw = Record<string, any>;

export function normalize(value: unknown): ItemDocument {
  const raw = value as Raw;

  return {
    specVersion: raw['openitem'] as string,
    info: {
      title: raw['info']['title'] as string,
      ...optionalString('version', raw['info']),
      ...optionalString('description', raw['info']),
    },
    currencies: byId(raw['currencies']).map(([id, currency]) => ({
      id,
      name: currency['name'] as string,
      ...optionalString('description', currency),
      extensions: extensionsOf(currency),
    })),
    items: byId(raw['items']).map(([id, item]) => normalizeItem(id, item)),
    recipes: byId(raw['recipes']).map(([id, recipe]) => normalizeRecipe(id, recipe)),
    lootTables: byId(raw['lootTables']).map(([id, table]) => normalizeLootTable(id, table)),
    extensions: extensionsOf(raw),
  };
}

function normalizeItem(id: string, raw: Raw): Item {
  const price = raw['price'] as Raw | undefined;
  const levels = (raw['progression']?.['levels'] as Raw[] | undefined) ?? [];

  return {
    id,
    name: raw['name'] as string,
    ...optionalString('description', raw),
    category: raw['category'] as string,
    tags: sorted((raw['tags'] as string[] | undefined) ?? []),
    ...optionalNumber('tier', raw),
    ...optionalString('element', raw),
    stack: (raw['stack'] as number | undefined) ?? 1,
    ...(price === undefined
      ? {}
      : {
          price: {
            currency: bareId(price['currency'] as string),
            ...optionalNumber('buy', price),
            ...optionalNumber('sell', price),
          },
        }),
    stats: statsOf(raw['stats']),
    ...(raw['material'] === undefined ? {} : { materialSlot: raw['material']['slot'] as string }),
    levels: levels.map((level) => ({
      xp: level['xp'] as number,
      stats: statsOf(level['stats']),
      unlocks: sorted((level['unlocks'] as string[] | undefined) ?? []),
    })),
    extensions: extensionsOf(raw),
  };
}

function normalizeRecipe(id: string, raw: Raw): Recipe {
  const station = raw['station'] as string | undefined;

  return {
    id,
    ...optionalString('name', raw),
    ...optionalString('description', raw),
    output: { item: bareId(raw['output']['item'] as string), quantity: (raw['output']['quantity'] as number | undefined) ?? 1 },
    ingredients: byId(raw['ingredients']).map(([slot, ingredient]) => normalizeIngredient(slot, ingredient)),
    costs: Object.keys((raw['costs'] as Raw | undefined) ?? {})
      .sort(compareIds)
      .map((currency) => ({ currency, amount: raw['costs'][currency] as number })),
    ...(station === undefined ? {} : { station: readOpenReference(station) }),
    combineStats: raw['combineStats'] === true,
    extensions: extensionsOf(raw),
  };
}

function normalizeIngredient(id: string, raw: Raw): Ingredient {
  const filter = raw['filter'] as Raw | undefined;

  return {
    id,
    ...optionalString('description', raw),
    items: ((raw['items'] as string[] | undefined) ?? []).map(bareId),
    ...(filter === undefined
      ? {}
      : {
          filter: {
            ...optionalString('category', filter),
            ...optionalString('slot', filter),
            ...optionalString('element', filter),
            ...optionalNumber('minTier', filter),
            ...optionalNumber('maxTier', filter),
            tags: sorted((filter['tags'] as string[] | undefined) ?? []),
          },
        }),
    quantity: (raw['quantity'] as number | undefined) ?? 1,
    optional: raw['optional'] === true,
    mastered: raw['mastered'] === true,
    extensions: extensionsOf(raw),
  };
}

function normalizeLootTable(id: string, raw: Raw): LootTable {
  return {
    id,
    ...optionalString('name', raw),
    ...optionalString('description', raw),
    entries: (raw['entries'] as Raw[]).map(normalizeEntry),
    extensions: extensionsOf(raw),
  };
}

function normalizeEntry(raw: Raw): LootEntry {
  const kind: LootDropKind = raw['item'] !== undefined ? 'item' : raw['currency'] !== undefined ? 'currency' : 'table';
  const quantity = raw['quantity'] as number | { min: number; max: number } | undefined;
  const [minQuantity, maxQuantity] =
    quantity === undefined ? [1, 1] : typeof quantity === 'number' ? [quantity, quantity] : [quantity.min, quantity.max];

  return {
    kind,
    id: bareId(raw[kind] as string),
    ...optionalString('description', raw),
    chance: (raw['chance'] as number | undefined) ?? 1,
    minQuantity,
    maxQuantity,
    extensions: extensionsOf(raw),
  };
}

function statsOf(raw: Raw | undefined): Stat[] {
  return Object.keys(raw ?? {})
    .sort(compareIds)
    .map((name) => ({ name, value: (raw as Raw)[name] as number }));
}

/** Sorted by id, never by encounter order. Codepoint comparison: locale-independent. */
function byId(collection: Raw | undefined): [string, Raw][] {
  return Object.entries(collection ?? {}).sort(([left], [right]) => compareIds(left, right)) as [string, Raw][];
}

function sorted(values: readonly string[]): string[] {
  return [...values].sort(compareIds);
}

export function compareIds(left: string, right: string): number {
  if (left < right) return -1;
  return left > right ? 1 : 0;
}

function extensionsOf(raw: Raw): Extensions {
  const entries = Object.entries(raw)
    .filter(([key]) => key.startsWith(EXTENSION_PREFIX))
    .sort(([left], [right]) => compareIds(left, right));

  return Object.fromEntries(entries);
}

function optionalString<K extends string>(key: K, raw: Raw): Record<K, string> | Record<string, never> {
  const value = raw[key];
  return typeof value === 'string' ? ({ [key]: value } as Record<K, string>) : {};
}

function optionalNumber<K extends string>(key: K, raw: Raw): Record<K, number> | Record<string, never> {
  const value = raw[key];
  return typeof value === 'number' ? ({ [key]: value } as Record<K, number>) : {};
}
