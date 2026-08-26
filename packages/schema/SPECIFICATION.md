# OpenItemSpec Specification

**Not written.** There is no version, no schema, and no normative text.

This file exists so the specification has a fixed home, and so nobody has to guess where it will
live. Its contents wait on the decisions recorded in [`MILESTONES.md`](../../MILESTONES.md) — see
[README.md](../../README.md) for what those are and why they come first.

When it is written, this document describes the schema rather than competing with it. **The schema is
normative**: where prose and schema disagree about structural validity, the schema wins and the prose
is a bug.

It will also need a section stating the boundary between schema validity and semantic validity —
rules a stock JSON Schema validator cannot express, which a document can break while still passing
validation. OpenQuestSpec has two such rules and
[documents the boundary explicitly](https://github.com/msmith-game-dev/OpenQuestSpec/blob/main/packages/schema/SPECIFICATION.md);
a item document format with conditions and references will almost certainly have more.
