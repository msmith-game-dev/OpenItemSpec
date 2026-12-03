# ADR-0001: Adopt OpenQuestSpec's format and toolchain conventions, recorded one by one

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decided:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)
- **Driven by:** Arcanus Legends, which generates its quest code from OpenQuestSpec and wants its items,
  materials, wands, recipes and loot tables authored and generated the same way

## Context

OpenGameSpec lists six conventions every family member follows today — JSON with a normative schema,
`N.M-draft` versioning, a self-certified corpus, `x-` extensions, Apache 2.0, DCO sign-off — and says
they are **observed, not binding**: they were decided in OpenQuestSpec's records, which bind
OpenQuestSpec alone. A second specification adopting them is the evidence the family is waiting for,
and adopting one *silently* is the thing the umbrella forbids.

OpenQuestSpec also made toolchain decisions the umbrella does not list: TypeScript on Node, a pure
`core`, one combined `generators` package, logic-less Handlebars templates, self-contained Unity
output, id-keyed collections, flat diagnostic codes. Arcanus asked for this specification to follow
that architecture "exactly", and the person maintaining both repositories is the same.

The cost of following it is that every mistake in OpenQuestSpec's choices is now made twice. The cost
of not following it is a second toolchain shape for one maintainer and one consumer.

## Decision

OpenItemSpec adopts each of the following **as its own decision**, citing the OpenQuestSpec record
whose argument it accepts. A future divergence is a superseding record here, not an edit there.

| Convention | Adopted as | OQS record |
|---|---|---|
| Toolchain in TypeScript on Node, distributed via npm, ESM only | as is | 0001 |
| JSON only, with a **normative JSON Schema 2020-12**; prose describes the schema, where they disagree the prose is the bug | as is | 0002 |
| Generation from logic-less Handlebars templates (`strict`, `noEscape`); every decision in a typed view model | as is | 0003 |
| Workspace `schema` → `core` → `generators` → `cli`; all engine targets in one `generators` package | as is | 0005 |
| `N.M-draft` versions, no compatibility promised between drafts; **unknown fields rejected** | as is | 0006 |
| `core` is pure: no fs, process, console, network; invalid input yields diagnostics, never exceptions | as is | 0007 |
| Unity output is fully self-contained: rules generated beside the data, no runtime package | as is | 0008 |
| Apache 2.0 | as is | 0009 |
| `x-` vendor extension fields, carried and never interpreted | as is, at the locations the schema lists | 0010 |
| Referenceable entities are **maps keyed by id** | as is — and now also required by the family (OpenGameSpec ADR-0004) | 0011 |
| Conformance self-certified against a published corpus that records `expect`, `layer`, `rule` | as is | 0013 |
| DCO sign-off on every commit | as is | 0014 |
| Flat, permanent diagnostic codes, class in a `layer` field | as is, prefix **`OIS`** | 0015 |

One OpenQuestSpec record is **not** adopted: ADR-0012's unconstrained `params` object. Items have a
known shape — that is the point of this format — so type-specific data is typed fields, not an open
bag. The open parts of this format (stats, categories, tags) are open *vocabularies* with a closed
*structure* (ADR-0003 here).

## Alternatives considered

### Adopt only the six family conventions, design the toolchain fresh

Defensible for a format nobody consumes yet. Rejected because the one consumer has already wired its
build around OpenQuestSpec's CLI, pin and stamp pattern (`tools/quests/generate.sh`); a second shape
doubles that work for no gain anyone has named.

### A shared toolchain package for the family

One `core` parameterised by schema. Rejected for now: two specifications are not enough to know what
is shared, and OpenGameSpec ADR-0004 already says the first resolver lives in a specification's core
"until a second specification makes a shared package worthwhile". This record is that second
specification; the extraction is a follow-up, not a precondition.

## Consequences

**Positive**

- The family's conventions gain their second adopter, which is what OpenGameSpec needs before it can
  ratify any of them family-wide.
- Arcanus consumes items exactly as it consumes quests: pinned CLI, `generate unity`, a stamp check.
- Every argument already had in OpenQuestSpec's records is reused rather than re-litigated.

**Negative**

- **Mistakes are inherited.** Strict rejection of unknown fields, for one, means an older toolchain
  cannot read a newer item document at all — the same accepted cost OpenQuestSpec carries.
- **Duplicated code.** Parsing, schema mapping, the CLI shell and the emitted-file plumbing are copied
  from OpenQuestSpec and will drift. Each fix may need making twice until a shared package exists.
- The `OIS` code space starts at `OIS0001` and is permanent from the first release.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The founding records were posted to the project
owner together (Guild Hall question `900d1375`) with acceptance as the stated fallback, on the owner's
standing instruction for this milestone: approve, and ask for changes after. A requested change is a
superseding record, not an edit here.
