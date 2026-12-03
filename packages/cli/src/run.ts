/**
 * Orchestration: argv in, text out, exit code returned.
 *
 * This module decides NOTHING about whether a document is valid — `core` does
 * that, and the layer rule is explicit that validation logic here would be in
 * the wrong package. What it does decide is the process contract: which stream
 * output goes to, and which exit code the caller gets.
 */

import type { Diagnostic, ItemDocument, UncheckedReference } from '@openitem/core';
import { validateCatalogue } from '@openitem/core';
import { generate } from '@openitem/generators';
import { HELP_TEXT, parseCommand, type Environment, type GenerateCommand } from './args.js';
import { renderGenerated } from './report-generate.js';
import { writeEmittedFiles } from './write.js';
import { readDocument, type FileReadFailure } from './read.js';
import { renderJson } from './report-json.js';
import { renderText } from './report-text.js';
import {
  EXIT_INTERNAL,
  EXIT_INVALID_DOCUMENT,
  EXIT_OK,
  EXIT_USAGE,
} from './exit-codes.js';

export interface FileOutcome {
  readonly file: string;
  readonly diagnostics: readonly Diagnostic[];
  /** The validated document, or null when it — or its catalogue — is invalid. */
  readonly document: ItemDocument | null;
}

export interface RunSummary {
  readonly outcomes: readonly FileOutcome[];
  readonly unreadable: readonly FileReadFailure[];
  /** References to kinds no document in the catalogue defines. Not failures in an open run. */
  readonly unchecked: readonly UncheckedReference[];
  readonly totals: {
    readonly files: number;
    readonly invalid: number;
    readonly diagnostics: number;
  };
}

export interface RunResult {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number;
}

export interface RunOptions {
  readonly argv: readonly string[];
  readonly env: Environment;
  /**
   * A thunk, not a string, so that reading it happens INSIDE the try below.
   *
   * Passing an already-computed version meant the read ran as an argument
   * expression — before `run` was entered, and therefore outside the only thing
   * that turns a failure into EXIT_INTERNAL (an OpenQuestSpec QA finding, kept
   * here): a broken install would exit 1, telling a build script the user's
   * document is invalid.
   */
  readonly version: () => string;
  readonly isTty: boolean;
}

export async function run(options: RunOptions): Promise<RunResult> {
  try {
    return await execute(options);
  } catch (error) {
    // `core` treats its own exceptions as programmer error, so an escape here
    // is a defect in this project rather than a statement about the document.
    // Saying so plainly matters: the user should not go looking at their file.
    return {
      stdout: '',
      stderr:
        `openitem: internal error — this is a defect, not a problem with your document.\n` +
        `Please report it at https://github.com/msmith-game-dev/OpenItemSpec/issues\n\n` +
        `${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
      exitCode: EXIT_INTERNAL,
    };
  }
}

async function execute(options: RunOptions): Promise<RunResult> {
  const command = parseCommand(options.argv, options.env, options.isTty);

  if (command.kind === 'help') {
    return { stdout: HELP_TEXT, stderr: '', exitCode: EXIT_OK };
  }
  if (command.kind === 'version') {
    return { stdout: `${options.version()}\n`, stderr: '', exitCode: EXIT_OK };
  }
  if (command.kind === 'usage-error') {
    return {
      stdout: '',
      stderr: `openitem: ${command.message}\n\nRun 'openitem --help' for usage.\n`,
      exitCode: EXIT_USAGE,
    };
  }

  if (command.kind === 'generate') return executeGenerate(command);

  const summary = await validateAll(command.files, command.closed);
  const rendered =
    command.format === 'json' ? `${renderJson(summary)}\n` : `${renderText(summary, command.color)}\n`;

  return { stdout: rendered, stderr: '', exitCode: exitCodeFor(summary) };
}

/**
 * Validate, then generate, then write — and nothing is written unless the
 * document is valid. An invalid document is reported exactly as `validate`
 * reports it, with the same exit code, because it is the same fact.
 */
async function executeGenerate(command: GenerateCommand): Promise<RunResult> {
  const summary = await validateAll([command.file], command.closed);
  const outcome = summary.outcomes[0];
  if (outcome === undefined || outcome.document === null) {
    return { stdout: `${renderText(summary, command.color)}\n`, stderr: '', exitCode: exitCodeFor(summary) };
  }

  const files = generate(command.target, outcome.document, { namespace: command.namespace });
  const written = await writeEmittedFiles(command.outDir, files);
  const report = renderGenerated(command, written.writes);

  if (!written.ok) {
    return {
      stdout: report,
      stderr: `openitem: cannot write ${written.path} in ${command.outDir} — ${written.reason}\n`,
      exitCode: EXIT_USAGE,
    };
  }
  return { stdout: report, stderr: '', exitCode: EXIT_OK };
}

/**
 * Every file is read, then every readable file is validated as ONE catalogue
 * (ADR-0008): ids unique per kind across them, references resolved across
 * them. Stopping at the first failure would be the mistake `core` deliberately
 * avoids: an author fixing problems one run at a time abandons the format.
 *
 * An unreadable file is left out of the catalogue, and its absence can make a
 * reference in another file dangle. That is accepted: the run already exits 2
 * for the unreadable path, which the user must fix first.
 */
async function validateAll(files: readonly string[], closed: boolean): Promise<RunSummary> {
  const sources: { file: string; text: string }[] = [];
  const unreadable: FileReadFailure[] = [];

  for (const file of files) {
    const outcome = await readDocument(file);
    if (!outcome.ok) {
      unreadable.push(outcome.failure);
      continue;
    }
    sources.push({ file: outcome.read.file, text: outcome.read.text });
  }

  const result = validateCatalogue(sources, { closed });
  const outcomes: FileOutcome[] = result.documents.map((document, i) => ({
    file: sources[i]?.file ?? '',
    diagnostics: document.diagnostics,
    document: document.document,
  }));

  const invalid = outcomes.filter((outcome) => outcome.diagnostics.length > 0).length;
  const diagnostics = outcomes.reduce((total, outcome) => total + outcome.diagnostics.length, 0);

  return { outcomes, unreadable, unchecked: result.unchecked, totals: { files: outcomes.length, invalid, diagnostics } };
}

/**
 * An unreadable path is a usage error and outranks a document error: the user
 * asked for something that is not there, which they must fix before the
 * validity of anything else is worth reporting.
 *
 * Failure is decided by severity, not by the presence of diagnostics. `core`
 * emits only `error` today, so the warning path is unreachable — but the policy
 * of what a warning does to a build belongs to the specification, not to this
 * file, and encoding it here as "any diagnostic fails" would be inventing it.
 */
function exitCodeFor(summary: RunSummary): number {
  if (summary.unreadable.length > 0) return EXIT_USAGE;

  const hasError = summary.outcomes.some((outcome) =>
    outcome.diagnostics.some((diagnostic) => diagnostic.severity === 'error'),
  );

  return hasError ? EXIT_INVALID_DOCUMENT : EXIT_OK;
}
