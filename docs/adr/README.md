# Architecture Decision Records

Why the architecture is the way it is. Each record is immutable once accepted — a changed
decision means a new ADR that supersedes the old one, never an edit to the original.

Status: **Proposed** (awaiting `/adr-review`) · **Accepted** · **Rejected** · **Superseded** · **Deprecated**

| # | Title | Status | Date |
|---|---|---|---|

_No records yet._

## What belongs here

Decisions binding **this** specification. Decisions binding the whole family belong in
[OpenGameSpec](https://github.com/msmith-game-dev/OpenGameSpec/tree/main/docs/adr).

The family conventions listed in [README.md](../../README.md) are **observed, not binding** — they
were decided in OpenQuestSpec's own records, which bind OpenQuestSpec and nothing else. This
repository adopting one of them is a decision worth recording here. So is diverging from one.

Read [OpenQuestSpec's ADRs](https://github.com/msmith-game-dev/OpenQuestSpec/tree/main/docs/adr)
before proposing anything: several of the arguments this repository will need have already been had
there, and repeating them without reference wastes the reasoning.

## Where things live

| File | Question it answers |
|---|---|
| `docs/adr/` | **Why** the architecture is the way it is, and what was rejected |
| `ARCHITECTURE.md` | **What** the resulting rules are, stated prescriptively |
| `MILESTONES.md` | What is being built next, and how it will be known to be done |
