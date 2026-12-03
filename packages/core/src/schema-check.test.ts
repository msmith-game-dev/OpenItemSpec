import { describe, expect, it } from 'vitest';
import { validateValue } from './index.js';

const doc = (rest: Record<string, unknown>) => ({ openitem: '0.1-draft', info: { title: 'Test' }, ...rest });
const wood = { name: 'Wood', category: 'material' };

const diagnostics = (value: unknown) => validateValue(value).diagnostics.map((d) => [d.code, d.pointer, d.message]);

describe('schema diagnostics', () => {
  it('reports an unrecognised field at the field, with a hint about x-', () => {
    const result = validateValue(doc({ items: { wood: { ...wood, weight: 1 } } }));
    expect(result.diagnostics.map((d) => [d.code, d.pointer])).toEqual([['OIS0002', '/items/wood/weight']]);
    expect(result.diagnostics[0]?.hint).toMatch(/x-/);
  });

  it('says where extensions are allowed when one is misplaced', () => {
    const result = validateValue(doc({ items: { wood: { ...wood, material: { slot: 'base', 'x-a': 1 } } } }));
    expect(result.diagnostics[0]?.hint).toMatch(/currency, an item, a recipe/);
  });

  it('reports a missing required field at its own pointer', () => {
    expect(diagnostics(doc({ items: { wood: { name: 'Wood' } } }))).toEqual([
      ['OIS0003', '/items/wood/category', 'Required field category is missing'],
    ]);
  });

  it('names the version it understands', () => {
    const result = validateValue({ ...doc({ items: { wood } }), openitem: '9.9-draft' });
    expect(result.diagnostics.map((d) => d.code)).toEqual(['OIS0004']);
    expect(result.diagnostics[0]?.message).toMatch(/0\.1-draft/);
  });

  it('reports a bad id once, at the key', () => {
    expect(diagnostics(doc({ items: { Fire_I: wood } })).map(([code, pointer]) => [code, pointer])).toEqual([
      ['OIS0005', '/items/Fire_I'],
    ]);
  });

  it('explains a document with no collections in its own terms', () => {
    expect(diagnostics(doc({}))).toEqual([
      ['OIS0006', '', 'A document defines at least one of currencies, items, recipes or lootTables'],
    ]);
  });

  it.each([
    ['nothing', {}],
    ['two drops', { item: 'wood', currency: 'gold' }],
  ])('explains a loot entry with %s once', (_label, entry) => {
    const value = doc({ currencies: { gold: { name: 'Gold' } }, items: { wood }, lootTables: { t: { entries: [entry] } } });
    expect(diagnostics(value)).toEqual([
      ['OIS0006', '/lootTables/t/entries/0', 'A loot entry drops exactly one of item, currency or table'],
    ]);
  });

  it('explains an ingredient with both items and filter once', () => {
    const value = doc({ items: { wood }, recipes: { r: { output: { item: 'wood' }, ingredients: { a: { items: ['wood'], filter: { slot: 'base' } } } } } });
    expect(diagnostics(value)).toEqual([
      ['OIS0006', '/recipes/r/ingredients/a', 'An ingredient accepts exactly one of items or filter'],
    ]);
  });

  it('explains a price with neither buy nor sell once', () => {
    const value = doc({ currencies: { gold: { name: 'Gold' } }, items: { wood: { ...wood, price: { currency: 'gold' } } } });
    expect(diagnostics(value)).toEqual([['OIS0006', '/items/wood/price', 'A price names at least one of buy or sell']]);
  });

  it('keeps a real error inside a quantity range', () => {
    const value = doc({ items: { wood }, lootTables: { t: { entries: [{ item: 'wood', quantity: { min: 0, max: 2 } }] } } });
    const codes = validateValue(value).diagnostics.map((d) => d.pointer);
    expect(codes).toContain('/lootTables/t/entries/0/quantity/min');
  });

  it.each([
    ['another kind as qualifier', 'currency:wood'],
    ['a reserved id', 'item:x-wood'],
    ['a non-kebab id', 'Wood'],
  ])('rejects a typed reference with %s', (_label, ref) => {
    const value = doc({ items: { wood }, lootTables: { t: { entries: [{ item: ref }] } } });
    expect(validateValue(value).diagnostics.every((d) => d.layer === 'schema')).toBe(true);
    expect(validateValue(value).ok).toBe(false);
  });

  it.each([
    ['an opaque string', 'village forge #2', true],
    ['a vendor kind with an opaque id', 'x-arcanus-station:Forge Anvil', true],
    ['a foreign family kind with an id path', 'npc-service:ysolde/temper', true],
    ['a host string with a colon', 'Village: Forge', false],
    ['a family kind with a bad id', 'npc:Ysolde', false],
    ['an empty string', '', false],
  ])('station: %s', (_label, station, ok) => {
    const value = doc({ items: { wood }, recipes: { r: { output: { item: 'wood' }, ingredients: { a: { items: ['wood'] } }, station } } });
    const result = validateValue(value);
    expect(result.diagnostics.some((d) => d.layer === 'schema')).toBe(!ok);
  });
});
