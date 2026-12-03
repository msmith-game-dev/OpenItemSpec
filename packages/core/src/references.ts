/**
 * References between entities, per OpenGameSpec ADR-0004 (adopted by ADR-0008).
 *
 * Two jobs live here:
 *
 * - Reading a reference string: `[kind ":"] id-path`. A typed slot already
 *   knows its kind, so a qualifier there is redundant and only stripped (the
 *   schema has already rejected a qualifier naming another kind). An open slot
 *   may hold anything; how it is treated depends on what its kind is.
 * - Knowing where each kind lives in a document. That comes from the published
 *   exports declaration, imported rather than restated, so the declaration is
 *   exercised by every validation run instead of sitting beside the schema
 *   untested.
 */

import exportsDeclaration from '@openitem/schema/0.1-draft/exports' with { type: 'json' };

/** The kinds this specification defines, in declaration order. */
export type OwnKind = 'currency' | 'item' | 'recipe' | 'loot-table';

interface ExportsDeclaration {
  readonly kinds: Readonly<Record<string, { readonly maps: readonly string[] }>>;
}

const DECLARATION = exportsDeclaration as ExportsDeclaration;

export const OWN_KINDS: readonly OwnKind[] = Object.keys(DECLARATION.kinds) as OwnKind[];

export function isOwnKind(kind: string): kind is OwnKind {
  return (OWN_KINDS as readonly string[]).includes(kind);
}

/**
 * The top-level member holding a kind's map. 0.1-draft only declares
 * top-level maps (`/items`), so a pointer of one token is all this needs; a
 * nested map in a later draft is a change here, flagged by the throw.
 */
export function mapMemberOf(kind: OwnKind): string {
  const maps = DECLARATION.kinds[kind]?.maps ?? [];
  const [pointer] = maps;
  if (maps.length !== 1 || pointer === undefined || !/^\/[A-Za-z]+$/.test(pointer)) {
    throw new Error(`Exports declaration for '${kind}' is not a single top-level map`);
  }
  return pointer.slice(1);
}

/** A typed slot's value with any (already schema-checked) qualifier removed. */
export function bareId(value: string): string {
  const colon = value.indexOf(':');
  return colon === -1 ? value : value.slice(colon + 1);
}

/**
 * How an open-slot value is treated (OpenGameSpec ADR-0004 §1, §5):
 *
 * - `opaque`  — no qualifier: host data no family tool interprets
 * - `vendor`  — `x-<vendor>-<kind>:`: never resolved by family tools
 * - `own`     — a kind this specification defines: resolved in the catalogue
 * - `foreign` — any other family kind: this tool has no exports for it, so
 *               the reference is unchecked (an error only in a closed run)
 */
export type OpenReference =
  | { readonly form: 'opaque'; readonly raw: string }
  | { readonly form: 'vendor'; readonly raw: string; readonly kind: string; readonly id: string }
  | { readonly form: 'own'; readonly raw: string; readonly kind: OwnKind; readonly id: string }
  | { readonly form: 'foreign'; readonly raw: string; readonly kind: string; readonly id: string };

export function readOpenReference(raw: string): OpenReference {
  const colon = raw.indexOf(':');
  if (colon === -1) return { form: 'opaque', raw };

  const kind = raw.slice(0, colon);
  const id = raw.slice(colon + 1);
  if (kind.startsWith('x-')) return { form: 'vendor', raw, kind, id };
  if (isOwnKind(kind)) return { form: 'own', raw, kind, id };
  return { form: 'foreign', raw, kind, id };
}
