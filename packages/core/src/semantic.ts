/**
 * The rules JSON Schema cannot express (SPECIFICATION.md, SEM-1 to SEM-5),
 * checked across a catalogue: the set of documents given in one run
 * (ADR-0008, OpenGameSpec ADR-0004 §3). A single document is a catalogue of
 * one.
 *
 * Documents violating these PASS schema validation. That is the boundary the
 * specification draws, and this pass is the only thing on the correct side of
 * it. It runs only once every document in the catalogue has validated
 * structurally, so the shapes relied on here are guaranteed by the schema.
 *
 * Every map lookup is an own-key lookup (`Object.hasOwn` / a Map built from
 * `Object.keys`). Ids are kebab-case and `constructor` matches that pattern, so
 * an index lookup would find Object.prototype members and resolve references
 * to entities that do not exist.
 */

import { createDiagnostic, joinPointer, type Diagnostic, type DiagnosticCode } from './diagnostic.js';
import type { PositionIndex } from './parse.js';
import { bareId, mapMemberOf, OWN_KINDS, readOpenReference, type OwnKind } from './references.js';

export interface CatalogueMember {
  readonly value: unknown;
  readonly positions: PositionIndex;
  readonly file?: string | undefined;
}

/** A reference this tool could not check: its kind belongs to another specification. */
export interface UncheckedReference {
  /** Index of the document in the catalogue, in input order. */
  readonly document: number;
  readonly file?: string;
  readonly pointer: string;
  readonly kind: string;
  readonly id: string;
  readonly reference: string;
}

export interface SemanticOutcome {
  /** One array per catalogue member, in input order. */
  readonly diagnostics: readonly Diagnostic[][];
  readonly unchecked: readonly UncheckedReference[];
}

interface RawRange {
  readonly min: number;
  readonly max: number;
}

interface RawFilter {
  readonly category?: string;
  readonly slot?: string;
  readonly element?: string;
  readonly minTier?: number;
  readonly maxTier?: number;
  readonly tags?: readonly string[];
}

interface RawIngredient {
  readonly items?: readonly string[];
  readonly filter?: RawFilter;
  readonly mastered?: boolean;
}

interface RawRecipe {
  readonly output: { readonly item: string };
  readonly ingredients: Readonly<Record<string, RawIngredient>>;
  readonly costs?: Readonly<Record<string, number>>;
  readonly station?: string;
}

interface RawItem {
  readonly category: string;
  readonly tags?: readonly string[];
  readonly tier?: number;
  readonly element?: string;
  readonly price?: { readonly currency: string };
  readonly material?: { readonly slot: string };
  readonly progression?: unknown;
}

interface RawEntry {
  readonly item?: string;
  readonly currency?: string;
  readonly table?: string;
  readonly quantity?: number | RawRange;
}

interface RawLootTable {
  readonly entries: readonly RawEntry[];
}

type RawDocument = Readonly<Record<string, Readonly<Record<string, unknown>> | undefined>>;

/** Where an entity was first defined. */
interface Definition {
  readonly member: number;
  readonly value: unknown;
}

const NOUN: Readonly<Record<OwnKind, string>> = {
  currency: 'currency',
  item: 'item',
  recipe: 'recipe',
  'loot-table': 'loot table',
};

export function checkCatalogue(members: readonly CatalogueMember[]): SemanticOutcome {
  const diagnostics: Diagnostic[][] = members.map(() => []);
  const unchecked: UncheckedReference[] = [];
  const index = new Map<OwnKind, Map<string, Definition>>(OWN_KINDS.map((kind) => [kind, new Map()]));

  const report = (member: number, code: DiagnosticCode, pointer: string, message: string, hint?: string): void => {
    const source = members[member] as CatalogueMember;
    const loc = source.positions.locate(pointer);
    (diagnostics[member] as Diagnostic[]).push(
      createDiagnostic({ code, message, pointer, ...(loc ? { loc } : {}), ...(hint ? { hint } : {}) }),
    );
  };

  // Index every entity, reporting the second definition of an id (SEM-3).
  members.forEach((member, memberIndex) => {
    for (const kind of OWN_KINDS) {
      const map = mapOf(member.value, kind);
      const known = index.get(kind) as Map<string, Definition>;
      for (const id of Object.keys(map)) {
        const first = known.get(id);
        if (first === undefined) {
          known.set(id, { member: memberIndex, value: map[id] });
          continue;
        }
        const where = members[first.member]?.file;
        report(
          memberIndex,
          'OIS0010',
          joinPointer(`/${mapMemberOf(kind)}`, id),
          `${NOUN[kind]} ${id} is already defined${where === undefined ? ' in another document' : ` in ${where}`}`,
          'An id is unique per kind across every document validated together (ADR-0008)',
        );
      }
    }
  });

  const has = (kind: OwnKind, id: string): boolean => (index.get(kind) as Map<string, Definition>).has(id);
  const items = index.get('item') as Map<string, Definition>;

  const resolve = (member: number, kind: OwnKind, raw: string, pointer: string): boolean => {
    const id = bareId(raw);
    if (has(kind, id)) return true;
    report(
      member,
      'OIS0008',
      pointer,
      `No ${NOUN[kind]} ${id} is defined in the catalogue`,
      'Check the spelling, or validate this document together with the one that defines it',
    );
    return false;
  };

  members.forEach((member, m) => {
    const document = member.value as RawDocument;

    for (const [itemId, item] of entriesOf<RawItem>(document['items'])) {
      if (item.price !== undefined) {
        resolve(m, 'currency', item.price.currency, joinPointer('/items', itemId, 'price', 'currency'));
      }
    }

    for (const [recipeId, recipe] of entriesOf<RawRecipe>(document['recipes'])) {
      const base = joinPointer('/recipes', recipeId);
      resolve(m, 'item', recipe.output.item, joinPointer(base, 'output', 'item'));

      for (const currencyId of Object.keys(recipe.costs ?? {})) {
        resolve(m, 'currency', currencyId, joinPointer(base, 'costs', currencyId));
      }

      if (recipe.station !== undefined) {
        const pointer = joinPointer(base, 'station');
        const reference = readOpenReference(recipe.station);
        if (reference.form === 'own') resolve(m, reference.kind, reference.id, pointer);
        if (reference.form === 'foreign') {
          unchecked.push({
            document: m,
            ...(member.file === undefined ? {} : { file: member.file }),
            pointer,
            kind: reference.kind,
            id: reference.id,
            reference: reference.raw,
          });
        }
      }

      for (const [slotId, ingredient] of entriesOf<RawIngredient>(recipe.ingredients)) {
        const slot = joinPointer(base, 'ingredients', slotId);
        let allResolved = true;
        (ingredient.items ?? []).forEach((raw, i) => {
          allResolved = resolve(m, 'item', raw, joinPointer(slot, 'items', i)) && allResolved;
        });

        const filter = ingredient.filter;
        if (filter?.minTier !== undefined && filter.maxTier !== undefined && filter.minTier > filter.maxTier) {
          report(
            m,
            'OIS0011',
            joinPointer(slot, 'filter'),
            `minTier ${filter.minTier} is greater than maxTier ${filter.maxTier}, so the filter accepts nothing`,
          );
          continue;
        }

        // SEM-1 already explains an unresolved item; a second error saying the
        // slot cannot be filled would report one mistake twice.
        if (!allResolved) continue;
        if (!isSatisfiable(ingredient, items)) {
          report(
            m,
            'OIS0012',
            slot,
            ingredient.mastered === true
              ? `No item this ingredient accepts has progression, so none can be mastered`
              : `No item in the catalogue matches this ingredient's filter`,
            'Check the filter values for spelling; an empty match makes the recipe impossible to craft',
          );
        }
      }
    }

    for (const [tableId, table] of entriesOf<RawLootTable>(document['lootTables'])) {
      table.entries.forEach((entry, i) => {
        const at = joinPointer('/lootTables', tableId, 'entries', i);
        if (entry.item !== undefined) resolve(m, 'item', entry.item, joinPointer(at, 'item'));
        if (entry.currency !== undefined) resolve(m, 'currency', entry.currency, joinPointer(at, 'currency'));
        if (entry.table !== undefined) resolve(m, 'loot-table', entry.table, joinPointer(at, 'table'));

        const quantity = entry.quantity;
        if (typeof quantity === 'object' && quantity.min > quantity.max) {
          report(
            m,
            'OIS0011',
            joinPointer(at, 'quantity'),
            `Quantity min ${quantity.min} is greater than max ${quantity.max}`,
          );
        }
      });
    }
  });

  checkLootAcyclic(index.get('loot-table') as Map<string, Definition>, report);

  return { diagnostics, unchecked };
}

function mapOf(value: unknown, kind: OwnKind): Readonly<Record<string, unknown>> {
  const map = (value as RawDocument)[mapMemberOf(kind)];
  return map ?? {};
}

function entriesOf<T>(map: Readonly<Record<string, unknown>> | undefined): [string, T][] {
  return Object.entries(map ?? {}) as [string, T][];
}

/** SEM-5 — some item in the catalogue can fill the slot. */
function isSatisfiable(ingredient: RawIngredient, items: ReadonlyMap<string, Definition>): boolean {
  const candidates: RawItem[] =
    ingredient.items !== undefined
      ? ingredient.items.map((raw) => items.get(bareId(raw))?.value as RawItem)
      : [...items.values()].map((definition) => definition.value as RawItem).filter((item) => matches(ingredient.filter ?? {}, item));

  return candidates.some((item) => ingredient.mastered !== true || item.progression !== undefined);
}

/** Every property present on the filter holds (SPECIFICATION.md, *Recipes*). */
export function matches(filter: RawFilter, item: RawItem): boolean {
  if (filter.category !== undefined && item.category !== filter.category) return false;
  if (filter.slot !== undefined && item.material?.slot !== filter.slot) return false;
  if (filter.element !== undefined && item.element !== filter.element) return false;
  if (filter.minTier !== undefined && (item.tier === undefined || item.tier < filter.minTier)) return false;
  if (filter.maxTier !== undefined && (item.tier === undefined || item.tier > filter.maxTier)) return false;
  if (filter.tags !== undefined && !filter.tags.every((tag) => item.tags?.includes(tag) === true)) return false;
  return true;
}

type Report = (member: number, code: DiagnosticCode, pointer: string, message: string, hint?: string) => void;

interface Frame {
  readonly id: string;
  readonly phase: 'enter' | 'leave';
  /** The entry that led here, for reporting: table id and entry index. */
  readonly via?: { readonly table: string; readonly entry: number };
}

/**
 * SEM-2 — loot tables do not nest into a cycle, across the whole catalogue.
 *
 * Explicit stack, not recursion: depth is bounded by heap, not call stack
 * (the defect OpenQuestSpec QA found in its own `requires` traversal). A table
 * reached twice by different paths (a diamond) is not a cycle. A self-nesting
 * table is one, and no special case is made for it. Edges to tables that do
 * not exist are SEM-1's problem and are skipped here.
 */
function checkLootAcyclic(tables: ReadonlyMap<string, Definition>, report: Report): void {
  const state = new Map<string, 'visiting' | 'done'>();
  const reported = new Set<string>();
  const ids = [...tables.keys()].sort();

  const edges = (id: string): { target: string; entry: number }[] => {
    const table = tables.get(id)?.value as RawLootTable;
    return table.entries
      .map((entry, index) => ({ target: entry.table === undefined ? '' : bareId(entry.table), entry: index }))
      .filter((edge) => edge.target !== '' && tables.has(edge.target));
  };

  for (const root of ids) {
    const stack: Frame[] = [{ id: root, phase: 'enter' }];
    const path: string[] = [];

    while (stack.length > 0) {
      const frame = stack.pop() as Frame;

      if (frame.phase === 'leave') {
        state.set(frame.id, 'done');
        path.pop();
        continue;
      }

      const visited = state.get(frame.id);
      if (visited === 'done') continue;
      if (visited === 'visiting') {
        const via = frame.via as { table: string; entry: number };
        if (!reported.has(via.table)) {
          reported.add(via.table);
          const cycle = [...path.slice(path.indexOf(frame.id)), frame.id];
          const definition = tables.get(via.table) as Definition;
          report(
            definition.member,
            'OIS0009',
            joinPointer('/lootTables', via.table, 'entries', via.entry, 'table'),
            cycle.length === 2 && cycle[0] === cycle[1]
              ? `Loot table ${frame.id} nests itself`
              : `Loot tables nest in a cycle: ${cycle.join(' -> ')}`,
            'Rolling a table in a cycle never terminates, however small the chances',
          );
        }
        continue;
      }

      state.set(frame.id, 'visiting');
      path.push(frame.id);
      stack.push({ id: frame.id, phase: 'leave' });

      const out = edges(frame.id);
      for (let i = out.length - 1; i >= 0; i -= 1) {
        const edge = out[i] as { target: string; entry: number };
        stack.push({ id: edge.target, phase: 'enter', via: { table: frame.id, entry: edge.entry } });
      }
    }
  }
}
