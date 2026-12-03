import { describe, expect, it } from 'vitest';
import { parseAndValidate, validateCatalogue, validateValue } from './index.js';

const doc = (rest: Record<string, unknown>) => ({ openitem: '0.1-draft', info: { title: 'Test' }, ...rest });

const wood = { name: 'Wood', category: 'material', tier: 1, material: { slot: 'base' } };
const core = { name: 'Core', category: 'material', tier: 1, element: 'fire', material: { slot: 'core' } };
const wand = {
  name: 'Wand',
  category: 'equipment',
  tier: 1,
  progression: { levels: [{ xp: 80 }, { xp: 160 }] },
};

const codes = (value: unknown) => validateValue(value).diagnostics.map((d) => d.code);

describe('SEM-1 — references resolve', () => {
  it('accepts a recipe whose items exist, bare or qualified', () => {
    expect(
      codes(doc({ items: { wood, wand }, recipes: { r: { output: { item: 'item:wand' }, ingredients: { b: { items: ['wood'] } } } } })),
    ).toEqual([]);
  });

  it.each([
    ['output item', { output: { item: 'staff' }, ingredients: { b: { items: ['wood'] } } }, '/recipes/r/output/item'],
    ['ingredient item', { output: { item: 'wand' }, ingredients: { b: { items: ['wood', 'item:bark'] } } }, '/recipes/r/ingredients/b/items/1'],
    ['cost currency', { output: { item: 'wand' }, ingredients: { b: { items: ['wood'] } }, costs: { gold: 1 } }, '/recipes/r/costs/gold'],
    ['own-kind station', { output: { item: 'wand' }, ingredients: { b: { items: ['wood'] } }, station: 'recipe:anvil' }, '/recipes/r/station'],
  ])('reports a dangling %s at its pointer', (_label, recipe, pointer) => {
    const result = validateValue(doc({ items: { wood, wand }, recipes: { r: recipe } }));
    expect(result.diagnostics.map((d) => [d.code, d.pointer])).toEqual([['OIS0008', pointer]]);
  });

  it('reports a dangling price currency', () => {
    const result = validateValue(doc({ items: { wood: { ...wood, price: { currency: 'gold', buy: 1 } } } }));
    expect(result.diagnostics.map((d) => d.pointer)).toEqual(['/items/wood/price/currency']);
  });

  it('does not resolve ids through Object.prototype', () => {
    const result = validateValue(
      doc({ items: { wood }, lootTables: { t: { entries: [{ item: 'constructor' }, { table: 'to-string' }] } } }),
    );
    expect(result.diagnostics.map((d) => d.code)).toEqual(['OIS0008', 'OIS0008']);
  });

  it('leaves opaque and vendor stations alone, and counts a foreign kind as unchecked', () => {
    const recipe = (station: string) => ({ output: { item: 'wand' }, ingredients: { b: { items: ['wood'] } }, station });
    const result = validateValue(
      doc({
        items: { wood, wand },
        recipes: { a: recipe('the forge'), b: recipe('x-arcanus-station:Forge'), c: recipe('npc-service:ysolde/temper') },
      }),
    );
    expect(result.ok).toBe(true);
    expect(result.unchecked).toEqual([
      { document: 0, pointer: '/recipes/c/station', kind: 'npc-service', id: 'ysolde/temper', reference: 'npc-service:ysolde/temper' },
    ]);
  });

  it('turns an unchecked reference into an error in a closed run', () => {
    const value = doc({
      items: { wood, wand },
      recipes: { c: { output: { item: 'wand' }, ingredients: { b: { items: ['wood'] } }, station: 'quest:forge-quest' } },
    });
    const closed = validateValue(value, { closed: true });
    expect(closed.ok).toBe(false);
    expect(closed.diagnostics.map((d) => [d.code, d.layer])).toEqual([['OIS0013', 'semantic']]);
  });
});

describe('SEM-2 — loot tables are acyclic', () => {
  it('accepts a diamond', () => {
    expect(
      codes(
        doc({
          items: { wood },
          lootTables: {
            a: { entries: [{ table: 'b' }, { table: 'c' }] },
            b: { entries: [{ table: 'd' }] },
            c: { entries: [{ table: 'd' }] },
            d: { entries: [{ item: 'wood' }] },
          },
        }),
      ),
    ).toEqual([]);
  });

  it('reports a cycle once, at the entry that closes it', () => {
    const result = validateValue(
      doc({ items: { wood }, lootTables: { a: { entries: [{ table: 'b' }] }, b: { entries: [{ item: 'wood' }, { table: 'a' }] } } }),
    );
    expect(result.diagnostics.map((d) => [d.code, d.pointer, d.message])).toEqual([
      ['OIS0009', '/lootTables/b/entries/1/table', 'Loot tables nest in a cycle: a -> b -> a'],
    ]);
  });

  it('reports a self-nesting table', () => {
    const result = validateValue(doc({ items: { wood }, lootTables: { a: { entries: [{ table: 'loot-table:a', chance: 0.01 }] } } }));
    expect(result.diagnostics.map((d) => d.message)).toEqual(['Loot table a nests itself']);
  });

  it('finds a cycle spanning two documents', () => {
    const result = validateCatalogue([
      { file: 'a.json', text: JSON.stringify(doc({ lootTables: { a: { entries: [{ table: 'b' }] } } })) },
      { file: 'b.json', text: JSON.stringify(doc({ lootTables: { b: { entries: [{ table: 'a' }] } } })) },
    ]);
    expect(result.ok).toBe(false);
    expect(result.documents.flatMap((d) => d.diagnostics.map((x) => x.code))).toEqual(['OIS0009']);
  });
});

describe('SEM-3 — identity across a catalogue', () => {
  it('resolves a reference into another document', () => {
    const result = validateCatalogue([
      { file: 'items.json', text: JSON.stringify(doc({ items: { wood } })) },
      { file: 'loot.json', text: JSON.stringify(doc({ lootTables: { tree: { entries: [{ item: 'wood' }] } } })) },
    ]);
    expect(result.ok).toBe(true);
    expect(result.documents.map((d) => d.document?.lootTables.length ?? d.document?.items.length)).toEqual([0, 1]);
  });

  it('reports an id defined twice, on the second definition, naming the first file', () => {
    const result = validateCatalogue([
      { file: 'tier1.json', text: JSON.stringify(doc({ items: { wood } })) },
      { file: 'tier2.json', text: JSON.stringify(doc({ items: { wood } })) },
    ]);
    expect(result.documents[0]?.diagnostics).toEqual([]);
    const [diagnostic] = result.documents[1]?.diagnostics ?? [];
    expect(diagnostic?.code).toBe('OIS0010');
    expect(diagnostic?.message).toBe('item wood is already defined in tier1.json');
    expect(diagnostic?.loc?.file).toBe('tier2.json');
  });

  it('lets two kinds share an id', () => {
    expect(codes(doc({ items: { wand }, recipes: { wand: { output: { item: 'wand' }, ingredients: { w: { items: ['wand'] } } } } }))).toEqual([]);
  });

  it('runs no semantic rule while any document fails the schema', () => {
    const result = validateCatalogue([
      { file: 'bad.json', text: JSON.stringify(doc({ items: { wood: { name: 'Wood' } } })) },
      { file: 'loot.json', text: JSON.stringify(doc({ lootTables: { tree: { entries: [{ item: 'wood' }] } } })) },
    ]);
    expect(result.documents[0]?.diagnostics.map((d) => d.layer)).toEqual(['schema']);
    expect(result.documents[1]?.diagnostics).toEqual([]);
    expect(result.documents[1]?.document).toBeNull();
  });
});

describe('SEM-4 — ranges', () => {
  it('accepts min equal to max', () => {
    expect(codes(doc({ items: { wood }, lootTables: { t: { entries: [{ item: 'wood', quantity: { min: 2, max: 2 } }] } } }))).toEqual([]);
  });

  it('rejects an inverted tier filter without also calling it unsatisfiable', () => {
    const result = validateValue(
      doc({ items: { wood, wand }, recipes: { r: { output: { item: 'wand' }, ingredients: { b: { filter: { minTier: 2, maxTier: 1 } } } } } }),
    );
    expect(result.diagnostics.map((d) => d.code)).toEqual(['OIS0011']);
  });
});

describe('SEM-5 — every ingredient can be satisfied', () => {
  const recipe = (ingredient: unknown) => doc({ items: { wood, core, wand }, recipes: { r: { output: { item: 'wand' }, ingredients: { x: ingredient } } } });

  it.each([
    ['slot', { filter: { slot: 'core' } }],
    ['element', { filter: { element: 'fire' } }],
    ['tier range', { filter: { minTier: 1, maxTier: 1 } }],
    ['category and tags', { filter: { category: 'material' } }],
    ['mastered list', { items: ['wand'], mastered: true }],
    ['mastered filter', { filter: { category: 'equipment' }, mastered: true }],
  ])('accepts a satisfiable %s', (_label, ingredient) => {
    expect(codes(recipe(ingredient))).toEqual([]);
  });

  it.each([
    ['misspelt element', { filter: { slot: 'core', element: 'fier' } }],
    ['tier nobody has', { filter: { minTier: 5 } }],
    ['tag nobody carries', { filter: { tags: ['rare'] } }],
    ['mastered without progression', { items: ['wood', 'core'], mastered: true }],
    ['mastered filter matching only materials', { filter: { category: 'material' }, mastered: true }],
  ])('rejects a %s', (_label, ingredient) => {
    expect(codes(recipe(ingredient))).toEqual(['OIS0012']);
  });

  it('matches filters against items in other documents', () => {
    const result = validateCatalogue([
      { text: JSON.stringify(doc({ items: { core, wand } })) },
      { text: JSON.stringify(doc({ recipes: { r: { output: { item: 'wand' }, ingredients: { c: { filter: { element: 'fire' } } } } } })) },
    ]);
    expect(result.ok).toBe(true);
  });

  it('does not report an unresolved item list twice', () => {
    expect(codes(recipe({ items: ['bark'] }))).toEqual(['OIS0008']);
  });
});

describe('collects rather than stops', () => {
  it('reports every semantic problem in one run', () => {
    const result = parseAndValidate(
      JSON.stringify(
        doc({
          items: { wood },
          lootTables: {
            a: { entries: [{ item: 'bark' }, { item: 'wood', quantity: { min: 3, max: 1 } }, { table: 'a' }] },
          },
        }),
      ),
    );
    expect(result.diagnostics.map((d) => d.code).sort()).toEqual(['OIS0008', 'OIS0009', 'OIS0011']);
  });
});
