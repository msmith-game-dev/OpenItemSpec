# Architecture

> Last updated: 2026-08-25
>
> **Not designed yet.** This records the shape the repository takes and the constraints already
> accepted. It does not describe code, because there is none. Re-run `/architecture` once the schema
> milestone produces decisions to reconcile against.

OpenItemSpec is intended to be two products in one repository, following the pattern
[OpenQuestSpec](https://github.com/msmith-game-dev/OpenQuestSpec) established:

1. **The specification** — a versioned, language-agnostic format for describing game items. Its
   normative artifact is a JSON Schema anyone can validate against without running our code.
2. **The toolchain** — a parser, validator, and template-based code generator. Neither exists.

The specification must be able to outlive any particular implementation of the toolchain. That is
the difference between publishing a format and publishing a tool.

**One constraint is specific to this repository:** items are what other specifications reference. A
quest reward, a loot drop, a shop entry, and a dialogue check all point at an item. That makes this
format's stability a dependency for the rest of the family, and it is the reason the schema milestone
is blocked rather than merely unstarted.

---

## Folder structure

```
packages/
  schema/       The normative JSON Schema and specification prose.
                ZERO runtime dependencies, so third parties can validate documents in
                any language without our toolchain.
                Contains no TypeScript logic — only .json schemas, .md prose, and the
                conformance corpus.
                Currently: SPECIFICATION.md as a placeholder, and an empty corpus.

  <future>/     A pure core, then generators. Neither has a milestone yet, because
                both depend on a schema that does not exist.

docs/adr/       Why this specification is the way it is. Empty.
examples/       Complete, valid documents. Empty.
```

`tsconfig.base.json` is present and the pnpm workspace is wired, so the first package to arrive needs
no build archaeology. There is deliberately **no root `tsconfig.json` and no `typecheck` script**: a
solution file with no references is not a valid TypeScript project, and a typecheck that inspects
nothing would report green while proving nothing. Both return with the first package.

---

## Constraints already accepted

Not open questions. These come from the family or from the licence, and changing one is an ADR.

| Constraint | Consequence |
|---|---|
| Apache 2.0 | Third parties may implement this without asking. The express patent grant is the point. |
| DCO sign-off | Enforced in CI. Retrofitting provenance onto existing contributors is the expensive path. |
| The schema is normative | Prose describes the schema. Where they disagree, the prose is the bug. |
| The corpus is part of the specification | Adding a case can invalidate someone's conformance claim, so corpus changes get announced rather than slipped in. |

The remaining family conventions — JSON serialization, `N.M-draft` versioning, `x-` extensions — are
**observed, not binding**. They were decided in OpenQuestSpec's records, which bind OpenQuestSpec
alone. Adopting one here is a decision worth recording; so is diverging.

---

## Open questions

These decide the architecture, and none has an answer. Stated here so the gap is a recorded fact
rather than something rediscovered mid-implementation. `README.md` explains why each matters.

- Item definition versus item instance
- Fixed stat vocabulary versus open string keys
- How much inventory semantics is in scope
- Modifiers, and whether the format computes anything at all

The first has the largest blast radius. If instances are in scope, the format acquires mutable state,
save-file concerns, and a second document type — and the toolchain roughly doubles. If they are not,
the format cannot describe a save, and something else has to.

---

## Testing strategy

**Nothing to test yet.** Written now so it is not decided under deadline later.

- **The corpus is the primary test artifact**, and it is a published one. Every rule the
  specification states gets at least one case, and every case records its expected outcome and its
  layer.
- **The schema/semantic boundary is tested explicitly.** Cases that pass schema validation while
  being invalid are the ones that catch an implementation claiming more conformance than it has.
- **Cross-document cases are likely needed here and not elsewhere** — a reference from another
  specification resolving to an item that exists. That cannot be tested until references are
  designed, which is another consequence of the blocker.
- **Unit tests** for any implementation package, colocated as `packages/*/src/**/*.test.ts`.

---

## Not applicable

Recorded so their absence is a decision rather than an oversight.

- **Database, HTTP server, authentication** — this is a format and a toolchain. None applies.
- **Runtime error handling** — the toolchain returns diagnostics rather than throwing, following
  OpenQuestSpec's pure-core pattern. Applicable once code exists.
