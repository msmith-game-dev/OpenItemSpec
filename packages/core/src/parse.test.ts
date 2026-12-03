import { describe, expect, it } from 'vitest';
import { parseAndValidate, validateValue } from './index.js';

const MINIMAL = {
  openitem: '0.1-draft',
  info: { title: 'Arcanus' },
  items: { 'fire-i': { name: 'Fire I', category: 'material' } },
};

describe('parseAndValidate — syntax', () => {
  it.each([
    ['an empty file', ''],
    ['truncated object', '{ "openitem": "0.1-draft"'],
    ['trailing comma', '{ "openitem": "0.1-draft", }'],
    ['single quotes', "{ 'openitem': '0.1-draft' }"],
    ['a comment, which JSON does not have', '{ // version\n "openitem": "0.1-draft" }'],
    ['YAML', 'openitem: 0.1-draft'],
  ])('rejects %s as not well-formed JSON', (_label, text) => {
    const result = parseAndValidate(text, { file: 'items/broken.json' });

    expect(result.ok).toBe(false);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.code).toBe('OIS0001');
    expect(result.diagnostics[0]?.layer).toBe('syntax');
    expect(result.diagnostics[0]?.pointer).toBe('');
  });

  it('says what the format is when the input is not JSON', () => {
    const result = parseAndValidate('{ nope', { file: 'items/broken.json' });
    expect(result.diagnostics[0]?.hint).toMatch(/Item documents are JSON/);
  });

  it('reports a document nested beyond the parser as too deep, not as malformed', () => {
    const value = `${'['.repeat(50_000)}${']'.repeat(50_000)}`;
    const result = parseAndValidate(
      `{"openitem":"0.1-draft","info":{"title":"Deep"},"items":{"a":{"name":"A","category":"material","x-deep":${value}}}}`,
      { file: 'items/deep.json' },
    );

    expect(result.ok).toBe(false);
    expect(result.diagnostics.map((d) => d.code)).toEqual(['OIS0007']);
  });

  it('records the file name on the location', () => {
    const result = parseAndValidate('{ nope', { file: 'items/arcanus.json' });
    expect(result.diagnostics[0]?.loc?.file).toBe('items/arcanus.json');
  });

  it('locates a schema error at the offending key, one-based', () => {
    const text = [
      '{',
      '  "openitem": "0.1-draft",',
      '  "info": { "title": "Arcanus" },',
      '  "items": {',
      '    "fire-i": {',
      '      "name": "Fire I",',
      '      "category": "material",',
      '      "weight": 2',
      '    }',
      '  }',
      '}',
    ].join('\n');

    const result = parseAndValidate(text, { file: 'items/arcanus.json' });
    const diagnostic = result.diagnostics[0];

    expect(diagnostic?.code).toBe('OIS0002');
    expect(diagnostic?.pointer).toBe('/items/fire-i/weight');
    expect(diagnostic?.loc).toEqual({ line: 8, column: 7, file: 'items/arcanus.json' });
  });
});

describe('validateValue', () => {
  it('accepts an already-parsed document', () => {
    const result = validateValue(MINIMAL);

    expect(result.ok).toBe(true);
    expect(result.diagnostics).toEqual([]);
  });

  it('omits loc entirely, because there was no text to locate anything in', () => {
    const result = validateValue({ ...MINIMAL, rarity: 'rare' });

    expect(result.ok).toBe(false);
    expect(result.diagnostics[0]?.pointer).toBe('/rarity');
    expect(result.diagnostics[0]?.loc).toBeUndefined();
  });

  it.each([
    ['null', null],
    ['an array', []],
    ['a string', 'openitem'],
    ['a number', 7],
  ])('rejects %s without throwing', (_label, value) => {
    const result = validateValue(value);

    expect(result.ok).toBe(false);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });
});
