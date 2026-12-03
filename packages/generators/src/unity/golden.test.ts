/**
 * Golden files, determinism, and the rules every emitted file must keep.
 *
 * Golden files are load-bearing (OQS ADR-0008): the emitted state machine is real
 * logic, and this is what makes every change to it visible in review. Output
 * for every example document and every valid corpus case is committed; any
 * difference fails, including a file appearing or disappearing.
 *
 * After a deliberate template change, regenerate and review the diff:
 *
 *   OPENITEM_UPDATE_GOLDEN=1 pnpm test
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAndValidate, type ItemDocument } from '@openitem/core';
import { describe, expect, it } from 'vitest';
import { generate, GENERATOR_VERSION, type EmittedFile } from '../index.js';
import { loadTemplates } from '../templates.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const PACKAGE_DIR = resolve(HERE, '../..');
const REPO_ROOT = resolve(PACKAGE_DIR, '../..');
const CORPUS_DIR = resolve(REPO_ROOT, 'packages/schema/corpus');
const UPDATE = process.env['OPENITEM_UPDATE_GOLDEN'] === '1';

interface GoldenCase {
  readonly name: string;
  readonly source: string;
  readonly goldenDir: string;
}

const corpusManifest = JSON.parse(readFileSync(resolve(CORPUS_DIR, 'index.json'), 'utf8')) as {
  cases: { file: string; expect: string }[];
};

const CASES: readonly GoldenCase[] = [
  {
    name: 'examples/arcanus-legends.json',
    source: resolve(REPO_ROOT, 'examples/arcanus-legends.json'),
    goldenDir: resolve(REPO_ROOT, 'examples/generated/unity/arcanus-legends'),
  },
  ...corpusManifest.cases
    .filter((testCase) => testCase.expect === 'valid')
    .map((testCase) => ({
      name: `corpus/${testCase.file}`,
      source: resolve(CORPUS_DIR, testCase.file),
      goldenDir: resolve(PACKAGE_DIR, 'golden/unity/corpus', testCase.file.replace(/^valid\//, '').replace(/\.json$/, '')),
    })),
];

function load(path: string): ItemDocument {
  const result = parseAndValidate(readFileSync(path, 'utf8'), { file: path });
  if (!result.ok) throw new Error(`${path} is not valid: ${JSON.stringify(result.diagnostics)}`);
  return result.document;
}

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split('\\').join('/'))
    .sort();
}

function writeGolden(dir: string, files: readonly EmittedFile[]): void {
  rmSync(dir, { recursive: true, force: true });
  for (const file of files) {
    const path = resolve(dir, file.path);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file.contents, 'utf8');
  }
}

describe('golden files', () => {
  it('cover the example and every valid corpus case', () => {
    expect(CASES.length).toBe(1 + corpusManifest.cases.filter((c) => c.expect === 'valid').length);
    expect(CASES.length).toBeGreaterThan(1);
  });

  describe.each(CASES)('$name', (testCase) => {
    const files = generate('unity', load(testCase.source));
    if (UPDATE) writeGolden(testCase.goldenDir, files);

    it('emits exactly the committed set of files', () => {
      expect(files.map((file) => file.path)).toEqual(listFiles(testCase.goldenDir));
    });

    it.each(files.map((file) => [file.path, file] as const))('%s matches its golden file', (_, file) => {
      expect(file.contents).toBe(readFileSync(resolve(testCase.goldenDir, file.path), 'utf8'));
    });
  });
});

describe('determinism', () => {
  const arcanus = resolve(REPO_ROOT, 'examples/arcanus-legends.json');

  it('is byte-identical across two runs in one process', () => {
    expect(generate('unity', load(arcanus))).toEqual(generate('unity', load(arcanus)));
  });

  it('is byte-identical in a fresh process', () => {
    // Runs the BUILT package, as a consumer would; `pnpm test` builds first.
    const script = `
      import { readFileSync } from 'node:fs';
      import { parseAndValidate } from '@openitem/core';
      import { generate } from '@openitem/generators';
      const result = parseAndValidate(readFileSync(process.argv[1], 'utf8'));
      process.stdout.write(JSON.stringify(generate('unity', result.document)));
    `;
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', script, arcanus], {
      cwd: resolve(REPO_ROOT, 'packages/cli'),
      encoding: 'utf8',
    });
    expect(run.status, run.stderr).toBe(0);
    expect(JSON.parse(run.stdout)).toEqual(generate('unity', load(arcanus)));
  });

  it('does not depend on key order anywhere in the document', () => {
    const reversed = reverseKeys(JSON.parse(readFileSync(arcanus, 'utf8')));
    const result = parseAndValidate(JSON.stringify(reversed));
    if (!result.ok) throw new Error('reversed document should still be valid');

    expect(generate('unity', result.document)).toEqual(generate('unity', load(arcanus)));
  });

  it('does not depend on key order inside x- extensions', () => {
    const doc = (extension: object): ItemDocument =>
      validValue({ openitem: '0.1-draft', info: { title: 't' }, items: { a: { name: 'A', category: 'c', 'x-meta': extension } } });

    expect(generate('unity', doc({ d: 1, c: [1], b: { y: 1, x: 2 } }))).toEqual(generate('unity', doc({ b: { x: 2, y: 1 }, c: [1], d: 1 })));
  });
});

describe('every emitted file', () => {
  const files = CASES.flatMap((testCase) => generate('unity', load(testCase.source)));

  it('carries the generated-code header with the spec and generator versions', () => {
    for (const file of files) {
      expect(file.contents.startsWith('// <auto-generated>\n'), file.path).toBe(true);
      expect(file.contents).toContain(`@openitem/generators ${GENERATOR_VERSION} (target: unity)`);
      expect(file.contents).toContain('OpenItemSpec 0.1-draft document');
      expect(file.contents).toContain('changes will be overwritten');
    }
  });

  it('contains no timestamp, absolute path or user name', () => {
    for (const file of files) {
      expect(file.contents, file.path).not.toMatch(/\b20\d\d-\d\d-\d\d\b/);
      expect(file.contents, file.path).not.toMatch(/\b[A-Za-z]:\\|\/(home|Users|tmp)\//);
      expect(file.contents, file.path).not.toContain(REPO_ROOT);
    }
  });

  it('uses \\n line endings and ends with exactly one newline', () => {
    for (const file of files) {
      expect(file.contents, file.path).not.toContain('\r');
      expect(file.contents.endsWith('\n') && !file.contents.endsWith('\n\n'), file.path).toBe(true);
    }
  });

  it('has no trailing whitespace', () => {
    for (const file of files) {
      expect(file.contents, file.path).not.toMatch(/[ \t]+\n/);
    }
  });

  it('references nothing but the C# base library — no runtime package, no UnityEngine (OQS ADR-0008)', () => {
    for (const file of files) {
      const usings = [...file.contents.matchAll(/^using ([\w.]+);$/gm)].map((match) => match[1]);
      for (const namespace of usings) {
        expect(namespace, file.path).toMatch(/^System(\.|$)/);
      }
      expect(file.contents, file.path).not.toMatch(/UnityEngine|UnityEditor/);
    }
  });

  it('is returned sorted by path', () => {
    for (const testCase of CASES) {
      const paths = generate('unity', load(testCase.source)).map((file) => file.path);
      expect(paths).toEqual([...paths].sort());
    }
  });
});

describe('x- extensions are carried, never interpreted (OQS ADR-0010)', () => {
  const base = { openitem: '0.1-draft', info: { title: 't' }, items: { a: { name: 'A', category: 'c' } } };

  it('changing only an extension value changes only that value in the output', () => {
    const withValue = (value: unknown): EmittedFile[] => generate('unity', validValue({ ...base, 'x-studio-flag': value }));

    const before = withValue({ mode: 'alpha' });
    const after = withValue({ mode: 'omega' });
    const changed = before.filter((file, i) => file.contents !== after[i]?.contents);

    expect(changed.map((file) => file.path)).toEqual(['ItemCatalog.cs']);
    expect(changed[0]?.contents.replace('alpha', 'omega')).toBe(after.find((file) => file.path === 'ItemCatalog.cs')?.contents);
  });
});

describe('content reaches the emitted data', () => {
  const files = generate(
    'unity',
    validValue({
      openitem: '0.1-draft',
      info: { title: 't' },
      currencies: { gold: { name: 'Gold' } },
      items: {
        items: { name: 'Collides with its class', category: 'c' },
        'to-string': { name: 'Collides with object', category: 'c' },
        ore: { name: 'Ore', category: 'material', tier: 0, stats: { 'fire-damage': -1.5 }, price: { currency: 'gold', buy: 4 } },
      },
      recipes: { smelt: { output: { item: 'items' }, ingredients: { a: { items: ['ore'] } }, station: 'the furnace' } },
      lootTables: { rock: { entries: [{ item: 'ore', chance: 0.125, quantity: { min: 1, max: 2 } }, { currency: 'gold' }] } },
    }),
  );
  const text = (path: string): string => files.find((file) => file.path === path)?.contents ?? '';

  it('keeps generated member names off their class and off object members', () => {
    expect(text('Items.cs')).toContain('public const string Items_ = "items";');
    expect(text('Items.cs')).toContain('public static readonly ItemData Items_ = new ItemData(');
    expect(text('Items.cs')).toContain('public const string ToString_ = "to-string";');
    expect(text('ItemCatalog.cs')).toContain('Items.Items_,');
  });

  it('emits references to the document\'s own ids as generated constants', () => {
    expect(text('Recipes.cs')).toContain('outputItem: ItemIds.Items_,');
    expect(text('Recipes.cs')).toContain('new string[] { ItemIds.Ore }');
    expect(text('LootTables.cs')).toContain('new LootEntryData(LootDropKind.Item, ItemIds.Ore, null, 0.125d, 1, 2, Array.Empty<ItemExtension>())');
    expect(text('LootTables.cs')).toContain('new LootEntryData(LootDropKind.Currency, CurrencyIds.Gold, null, 1d, 1, 1,');
    expect(text('Items.cs')).toContain('price: new ItemPrice(CurrencyIds.Gold, true, 4, false, 0),');
  });

  it('distinguishes tier 0 from no tier, and keeps negative and fractional stats', () => {
    expect(text('Items.cs')).toContain('hasTier: true,\n            tier: 0,');
    expect(text('Items.cs')).toContain('new ItemStat("fire-damage", -1.5d)');
  });

  it('emits an opaque station with no kind, and none as EntityRef.None', () => {
    expect(text('Recipes.cs')).toContain('station: new EntityRef(null, "the furnace", "the furnace"),');
  });

  it('emits every file even for an empty collection', () => {
    expect(files.map((file) => file.path)).toEqual([
      'Currencies.cs', 'ItemCatalog.cs', 'ItemData.cs', 'ItemRules.cs', 'Items.cs', 'LootTables.cs', 'Recipes.cs',
    ]);
  });
});

describe('templates', () => {
  it('fail loudly on a field the view model does not have, rather than rendering it empty', () => {
    const templates = loadTemplates('unity', ['collection.cs'], ['header.cs']);
    expect(() => templates.render('collection.cs', { header: { specVersion: 'x', generatorVersion: 'y' } })).toThrow();
  });

  it('refuse a namespace that is not C#', () => {
    expect(() => generate('unity', load(resolve(REPO_ROOT, 'examples/arcanus-legends.json')), { namespace: 'a b' })).toThrow();
  });
});

function validValue(value: unknown): ItemDocument {
  const result = parseAndValidate(JSON.stringify(value));
  if (!result.ok) throw new Error(`fixture is not valid: ${JSON.stringify(result.diagnostics)}`);
  return result.document;
}

function reverseKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reverseKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).reverse().map(([key, item]) => [key, reverseKeys(item)]));
}
