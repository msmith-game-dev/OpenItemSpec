/**
 * @openitem/core — parse, validate and normalize OpenItemSpec documents,
 * alone or as a catalogue validated together (ADR-0008).
 *
 * PURE (OQS ADR-0007, adopted by ADR-0001): no filesystem, no process, no
 * console, no network. Callers supply text or already-parsed values; this
 * package never goes and gets them.
 *
 * Invalid input produces diagnostics, never exceptions. An exception escaping
 * this package is a defect in this package, not a rejection of a document.
 */

import { createDiagnostic, type Diagnostic } from './diagnostic.js';
import { normalize, type ItemDocument } from './normalize.js';
import { emptyPositionIndex, parseDocument, type PositionIndex } from './parse.js';
import { checkAgainstSchema } from './schema-check.js';
import { checkCatalogue, type UncheckedReference } from './semantic.js';

export type {
  Diagnostic,
  DiagnosticCode,
  DiagnosticLayer,
  DiagnosticSeverity,
  SourceLocation,
} from './diagnostic.js';
export { DIAGNOSTIC_CATALOGUE } from './diagnostic.js';
export type {
  Cost,
  Currency,
  DocumentInfo,
  Extensions,
  Filter,
  Ingredient,
  Item,
  ItemDocument,
  Level,
  LootDropKind,
  LootEntry,
  LootTable,
  Price,
  Recipe,
  Stat,
} from './normalize.js';
export type { OpenReference, OwnKind } from './references.js';
export { OWN_KINDS } from './references.js';
export type { UncheckedReference } from './semantic.js';

export interface DocumentSource {
  readonly text: string;
  /** Recorded on diagnostics so a caller can report which document failed. */
  readonly file?: string;
}

export interface CatalogueOptions {
  /**
   * A closed run: the catalogue is declared complete, so a reference this tool
   * cannot check is an error rather than a count (OpenGameSpec ADR-0004 §5).
   */
  readonly closed?: boolean;
}

export interface DocumentResult {
  readonly file?: string;
  /** The validated document, or null when this document — or the catalogue — is invalid. */
  readonly document: ItemDocument | null;
  readonly diagnostics: readonly Diagnostic[];
}

export interface CatalogueResult {
  /** True when every document is valid. */
  readonly ok: boolean;
  /** One per source, in input order. */
  readonly documents: readonly DocumentResult[];
  /**
   * References whose kind belongs to another specification. Never an error in
   * an open run; in a closed run each one is also reported as a diagnostic.
   */
  readonly unchecked: readonly UncheckedReference[];
}

export type ValidationResult =
  | {
      readonly ok: true;
      readonly document: ItemDocument;
      readonly diagnostics: readonly Diagnostic[];
      readonly unchecked: readonly UncheckedReference[];
    }
  | {
      readonly ok: false;
      readonly document: null;
      readonly diagnostics: readonly Diagnostic[];
      readonly unchecked: readonly UncheckedReference[];
    };

export interface ParseOptions extends CatalogueOptions {
  readonly file?: string;
}

/** Validates one document's text — a catalogue of one. Diagnostics carry line and column. */
export function parseAndValidate(text: string, options: ParseOptions = {}): ValidationResult {
  const source: DocumentSource = options.file === undefined ? { text } : { text, file: options.file };
  return single(validateCatalogue([source], options));
}

/**
 * Validates an already-parsed value. Diagnostics carry pointers but no line or
 * column, because there was no text to locate them in.
 */
export function validateValue(value: unknown, options: CatalogueOptions = {}): ValidationResult {
  return single(validateMembers([{ value, positions: emptyPositionIndex() }], options));
}

/**
 * Validates several documents as one catalogue: ids are unique per kind across
 * all of them and references resolve across all of them (ADR-0008).
 *
 * Semantic rules run only when every document parsed and passed the schema. A
 * reference into a document that failed would otherwise be reported as
 * dangling — an error caused by a different error.
 */
export function validateCatalogue(sources: readonly DocumentSource[], options: CatalogueOptions = {}): CatalogueResult {
  const parsed = sources.map((source) => ({ source, outcome: parseDocument(source.text, source.file) }));

  if (parsed.some(({ outcome }) => !outcome.ok)) {
    return {
      ok: false,
      unchecked: [],
      documents: parsed.map(({ source, outcome }) => ({
        ...fileOf(source.file),
        document: null,
        diagnostics: outcome.ok ? [] : [outcome.diagnostic],
      })),
    };
  }

  return validateMembers(
    parsed.map(({ source, outcome }) => {
      const ok = outcome as { value: unknown; positions: PositionIndex };
      return { value: ok.value, positions: ok.positions, file: source.file };
    }),
    options,
  );
}

interface Member {
  readonly value: unknown;
  readonly positions: PositionIndex;
  readonly file?: string | undefined;
}

function validateMembers(members: readonly Member[], options: CatalogueOptions): CatalogueResult {
  const schema = members.map((member) => checkAgainstSchema(member.value, member.positions));

  if (schema.some((diagnostics) => diagnostics.length > 0)) {
    return {
      ok: false,
      unchecked: [],
      documents: members.map((member, i) => ({ ...fileOf(member.file), document: null, diagnostics: schema[i] ?? [] })),
    };
  }

  const semantic = checkCatalogue(members);
  const diagnostics = semantic.diagnostics.map((list) => [...list]);

  if (options.closed === true) {
    for (const reference of semantic.unchecked) {
      const index = reference.document;
      const member = members[index] as Member;
      const loc = member.positions.locate(reference.pointer);
      (diagnostics[index] as Diagnostic[]).push(
        createDiagnostic({
          code: 'OIS0013',
          message: `${reference.reference} names a ${reference.kind}, which this tool cannot check, in a closed run`,
          pointer: reference.pointer,
          ...(loc ? { loc } : {}),
          hint: 'Validate without --closed, or include a tool that understands this kind',
        }),
      );
    }
  }

  const ok = diagnostics.every((list) => list.length === 0);
  return {
    ok,
    unchecked: semantic.unchecked,
    documents: members.map((member, i) => ({
      ...fileOf(member.file),
      document: ok ? normalize(member.value) : null,
      diagnostics: diagnostics[i] ?? [],
    })),
  };
}

function single(result: CatalogueResult): ValidationResult {
  const only = result.documents[0] as DocumentResult;
  return only.document !== null && result.ok
    ? { ok: true, document: only.document, diagnostics: [], unchecked: result.unchecked }
    : { ok: false, document: null, diagnostics: only.diagnostics, unchecked: result.unchecked };
}

function fileOf(file: string | undefined): { file?: string } {
  return file === undefined ? {} : { file };
}
