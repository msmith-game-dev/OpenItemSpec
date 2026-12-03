/**
 * Authored ids → C# identifiers.
 *
 * The conversion is INJECTIVE by construction, so two distinct ids can never
 * produce the same identifier and no collision check is needed:
 *
 * - an id is `^[a-z0-9]+(-[a-z0-9]+)*$` — lowercase letters and digits in
 *   hyphen-separated segments;
 * - a segment starting with a letter has that letter upper-cased;
 * - a segment starting with a digit is prefixed with `_` (which also keeps an
 *   identifier from starting with a digit).
 *
 * Everything else in a segment is lowercase or a digit, so each upper-case
 * letter and each `_` marks exactly one segment boundary and the id can be read
 * back unambiguously. `a-1` → `A_1` and `a1` → `A1` stay distinct, which naive
 * PascalCase (`A1` for both) does not.
 *
 * No result can be a C# keyword: keywords are all lowercase, and every result
 * starts with an upper-case letter or `_`.
 */

export function pascalFromId(id: string): string {
  return id
    .split('-')
    .map((segment) => (/^[0-9]/.test(segment) ? `_${segment}` : segment.charAt(0).toUpperCase() + segment.slice(1)))
    .join('');
}

/**
 * Members a static class inherits from `object`. A generated member with one
 * of these names would hide it, which C# reports as a warning — and warnings
 * are errors in the compile harness and noise in every Unity console.
 */
const INHERITED_MEMBERS = new Set(['Equals', 'GetHashCode', 'GetType', 'ToString', 'ReferenceEquals', 'MemberwiseClone', 'Finalize']);

/**
 * Every type name the generated data classes mention. Inside `Items`, a field
 * named `ItemIds` or `Array` would shadow the type of that name, and the next
 * `ItemIds.FireI` or `Array.Empty<T>()` in the same class would stop compiling.
 * Keep in step with the templates: `golden.test.ts` compiles nothing, but the
 * opt-in dotnet test compiles a document using every one of these as an id.
 */
export const RESERVED_TYPE_NAMES: ReadonlySet<string> = new Set([
  'Array', 'Currencies', 'CurrencyCost', 'CurrencyData', 'CurrencyIds', 'EntityRef', 'IngredientData',
  'IngredientFilter', 'ItemCatalog', 'ItemData', 'ItemExtension', 'ItemIds', 'ItemLevel', 'ItemPrice',
  'ItemProgression', 'ItemStat', 'Items', 'LootDrop', 'LootDropKind', 'LootEntryData', 'LootRoller',
  'LootTableData', 'LootTableIds', 'LootTables', 'RecipeCheck', 'RecipeCheckStatus', 'RecipeData',
  'RecipeIds', 'RecipeRules', 'Recipes', 'SlotOffer', 'System',
]);

/**
 * The C# member for an id inside a generated class: `fire-i` → `FireI` on
 * `Items` and on `ItemIds`.
 *
 * A member may not share its enclosing type's name (CS0542), hide an
 * inherited member, or shadow a type the generated code names, so those get a
 * trailing `_`. That keeps the mapping
 * injective: `pascalFromId` never ends a name with `_` (an underscore only
 * ever precedes a digit), so `Items_` cannot be another id's name.
 */
export function memberName(id: string, enclosingType: string): string {
  const name = pascalFromId(id);
  return name === enclosingType || INHERITED_MEMBERS.has(name) || RESERVED_TYPE_NAMES.has(name) ? `${name}_` : name;
}

export const DEFAULT_UNITY_NAMESPACE = 'OpenItem.Generated';

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Reserved C# keywords. Contextual keywords are legal identifiers and are not listed. */
const CSHARP_KEYWORDS = new Set([
  'abstract', 'as', 'base', 'bool', 'break', 'byte', 'case', 'catch', 'char', 'checked', 'class',
  'const', 'continue', 'decimal', 'default', 'delegate', 'do', 'double', 'else', 'enum', 'event',
  'explicit', 'extern', 'false', 'finally', 'fixed', 'float', 'for', 'foreach', 'goto', 'if',
  'implicit', 'in', 'int', 'interface', 'internal', 'is', 'lock', 'long', 'namespace', 'new', 'null',
  'object', 'operator', 'out', 'override', 'params', 'private', 'protected', 'public', 'readonly',
  'ref', 'return', 'sbyte', 'sealed', 'short', 'sizeof', 'stackalloc', 'static', 'string', 'struct',
  'switch', 'this', 'throw', 'true', 'try', 'typeof', 'uint', 'ulong', 'unchecked', 'unsafe',
  'ushort', 'using', 'virtual', 'void', 'volatile', 'while',
]);

/** A dotted C# namespace: identifier segments, none of them a keyword. ASCII only. */
export function isValidNamespace(namespace: string): boolean {
  const segments = namespace.split('.');
  return segments.every((segment) => IDENTIFIER.test(segment) && !CSHARP_KEYWORDS.has(segment));
}
