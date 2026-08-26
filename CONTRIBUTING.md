# Contributing to OpenItemSpec

## Sign off your commits

Every commit must carry a `Signed-off-by:` trailer:

```bash
git commit -s -m "Your message"
```

Sign-off is a **Developer Certificate of Origin** — it certifies you have the right to submit the
work under this project's licence. It transfers nothing: you keep copyright in your contribution,
and the project holds an Apache 2.0 licence to it like everyone else.

The full DCO text is at <https://developercertificate.org/>. In short, you certify that the work is
yours to give, or that you received it under a compatible licence and are passing it on with its
history intact.

CI checks this. An unsigned commit fails the build — a rule nobody enforces is a rule nobody follows,
and a provenance record with gaps in it is worse than none, because it looks complete.

## What is useful right now

**There is no schema.** The most useful contribution is not code — it is an argument about one of the
open questions in [README.md](README.md), written as an ADR in [`docs/adr/`](docs/adr/).

Pull requests that add a item document format without addressing those questions will be asked to become an
ADR first. That is not bureaucracy: the questions are the hard part, and a schema that answers them
by accident is the specific failure this repository was set up empty to avoid.

## Where things belong

| You want to change | Go to |
|---|---|
| A rule in the items format | here, once one exists |
| Something binding the whole family | [OpenGameSpec](https://github.com/msmith-game-dev/OpenGameSpec) |
| The overview page shown on the website | OpenGameSpec, `docs/openitem/README.md` |

## Decisions

Anything expensive to reverse, or that constrains more than one package, gets an Architecture
Decision Record in [`docs/adr/`](docs/adr/). Records are written as `Proposed` and reviewed
separately; nothing is binding until accepted.

If you find yourself arguing for a change in a pull request thread, the argument probably belongs in
an ADR instead — that is where it survives being scrolled past.
