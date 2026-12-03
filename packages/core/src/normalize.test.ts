import { describe, expect, it } from 'vitest';
import { validateValue } from './index.js';
import type { ItemDocument } from './normalize.js';

const load = (value: unknown): ItemDocument => {
  const result = validateValue(value);
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  return result.document;
};

const DOC = {
  openitem: '0.1-draft',
  info: { title: 'Arcanus', version: '1', description: 'Items' },
  'x-root': { b: 1, a: 2 },
  currencies: { 'magic-crystal': { name: 'Magic Crystal' } },
  items: {
    'flame-wand': {
      name: 'Flame Wand',
      category: 'equipment',
      tags: ['wand', 'fire'],
      tier: 1,
      element: 'fire',
      stats: { 'magic-damage': 8, 'fire-damage': 1 },
      progression: { levels: [{ xp: 80, stats: { mana: 4, 'fire-damage': 2 } }, { xp: 160, unlocks: ['b-unlock', 'augment-slot'] }] },
    },
    'basic-wood': {
      name: 'Basic Wood',
      category: 'material',
      stack: 99,
      material: { slot: 'base' },
      price: { currency: 'currency:magic-crystal', sell: 2 },
    },
  },
  recipes: {
    'flame-wand': {
      output: { item: 'item:flame-wand' },
      ingredients: { core: { filter: { slot: 'base', tags: [] } }, base: { items: ['item:basic-wood'], quantity: 2, optional: true } },
      costs: { 'magic-crystal': 25 },
      station: 'x-arcanus-station:forge',
      combineStats: true,
    },
  },
  lootTables: {
    imp: {
      entries: [
        { item: 'basic-wood', chance: 0.35 },
        { currency: 'magic-crystal', quantity: { min: 1, max: 3 } },
        { table: 'loot-table:chest', quantity: 2 },
      ],
    },
    chest: { entries: [{ item: 'basic-wood' }] },
  },
};

describe('normalize', () => {
  const document = load(DOC);

  it('sorts every keyed collection by id', () => {
    expect(document.items.map((i) => i.id)).toEqual(['basic-wood', 'flame-wand']);
    expect(document.lootTables.map((t) => t.id)).toEqual(['chest', 'imp']);
    expect(document.recipes[0]?.ingredients.map((i) => i.id)).toEqual(['base', 'core']);
  });

  it('sorts stats, tags and unlocks; keeps levels and loot entries in authored order', () => {
    const wand = document.items[1];
    expect(wand?.stats).toEqual([
      { name: 'fire-damage', value: 1 },
      { name: 'magic-damage', value: 8 },
    ]);
    expect(wand?.tags).toEqual(['fire', 'wand']);
    expect(wand?.levels.map((l) => l.xp)).toEqual([80, 160]);
    expect(wand?.levels[1]?.unlocks).toEqual(['augment-slot', 'b-unlock']);
    expect(document.lootTables[1]?.entries.map((e) => e.kind)).toEqual(['item', 'currency', 'table']);
  });

  it('strips redundant qualifiers from typed references', () => {
    expect(document.items[0]?.price).toEqual({ currency: 'magic-crystal', sell: 2 });
    expect(document.recipes[0]?.output.item).toBe('flame-wand');
    expect(document.recipes[0]?.ingredients[0]?.items).toEqual(['basic-wood']);
    expect(document.lootTables[1]?.entries[2]?.id).toBe('chest');
  });

  it('applies the defaults the specification states', () => {
    expect(document.items[1]?.stack).toBe(1);
    expect(document.items[0]?.stack).toBe(99);
    expect(document.items[0]?.levels).toEqual([]);
    expect(document.recipes[0]?.output.quantity).toBe(1);
    expect(document.recipes[0]?.ingredients[1]).toMatchObject({ quantity: 1, optional: false, mastered: false });
    expect(document.lootTables[1]?.entries[0]).toMatchObject({ chance: 0.35, minQuantity: 1, maxQuantity: 1 });
    expect(document.lootTables[1]?.entries[1]).toMatchObject({ chance: 1, minQuantity: 1, maxQuantity: 3 });
    expect(document.lootTables[1]?.entries[2]).toMatchObject({ minQuantity: 2, maxQuantity: 2 });
  });

  it('reads the station as an open reference', () => {
    expect(document.recipes[0]?.station).toEqual({ form: 'vendor', raw: 'x-arcanus-station:forge', kind: 'x-arcanus-station', id: 'forge' });
  });

  it('carries x- values untouched and sorted by key', () => {
    expect(Object.keys(document.extensions)).toEqual(['x-root']);
    expect(document.extensions['x-root']).toEqual({ b: 1, a: 2 });
  });

  it('is independent of key order in the source', () => {
    const reversed = JSON.parse(JSON.stringify(DOC, (_key, value: unknown) =>
      value !== null && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value as Record<string, unknown>).reverse())
        : value,
    )) as unknown;
    // toEqual ignores object key order, which only x- values keep (they are untouched); every
    // array — the order a consumer emits in — must be identical.
    expect(load(reversed)).toEqual(document);
  });
});
