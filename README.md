# OpenItemSpec

A specification for describing game items — their identity, their stats, and their inventory
semantics — and, in time, a code generator that turns an item document into engine-specific source.

Part of [OpenGameSpec](https://opengamespec.com). The model is OpenAPI: a versioned format with a
**normative JSON Schema**, so anyone can validate an item document in any language without installing
this project's tooling.

> ## ⚠ Nothing here yet
>
> **There is no schema, no prose, and no version.** This repository is scaffolding: licence,
> contribution rules, and the shape the work will take. It exists so the work has somewhere to
> start, not because it has started.
>
> Do not build against this. There is nothing to build against.

## What exists today

```
packages/schema/     where the normative schema and SPECIFICATION.md will live
  corpus/            where the conformance corpus will live — empty
docs/adr/            why the architecture is the way it is — empty
MILESTONES.md        the first milestone: decide what an item document is
idea-backlog.md      open questions, one line each
```

Everything above is a directory with a name and no contents. That is deliberate — see below.

## Why this is empty, and why it matters more here

Items are the family's shared vocabulary. A quest reward is an item. A loot table drops items. A shop
sells them, a recipe consumes them, a dialogue check requires one.

That makes OpenItemSpec **the format everything else points at**, and the one whose mistakes
propagate furthest: a bad decision here is inherited by every specification that references it rather
than staying local. It is also the strongest argument for not rushing. A widely-referenced format
designed early, from one game's assumptions, is the most expensive thing this family could ship.

There is a hard dependency, too. Until the family decides **how one specification references
another's entities**, designing the thing being referenced means the reference design gets derived
from whatever this repository happened to do first. That is the wrong order, and it is tracked as an
initiative in
[OpenGameSpec](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/initiative-backlog.md).

## What has to be decided first

- **Item definition versus item instance.** "Iron Sword" the type and "the iron sword in slot 3 with
  47 durability" are different things. Formats that conflate them cannot describe a save file, and
  whether instances are in scope at all is the first fork in the road.
- **Whether stats are a fixed vocabulary or open strings.** Damage and weight generalise; *stagger
  resistance* does not. OpenQuestSpec chose open strings for objective types and deferred the
  vocabulary — the same tension, and the same choice is available.
- **How much inventory semantics belong in an item format** — stacking, weight, slots, equip rules.
  These are game-design decisions wearing data's clothing, and every one included narrows how many
  games can use the format.
- **Modifiers and derived values.** The moment an item can carry "+10% fire damage", the format needs
  an opinion on evaluation and stacking, which is a rules engine rather than a data format.

## Family conventions

Conventions observed by [OpenQuestSpec](https://github.com/msmith-game-dev/OpenQuestSpec), the one
specification in the family that exists. They are **not yet binding** — no record ratifies them
family-wide — and this repository is expected to either adopt them or say in an ADR why it does not.

| Convention | Rule |
|---|---|
| Serialization | JSON, with a normative JSON Schema. The schema is the authority; prose describes it. |
| Versioning | `N.M-draft` until 1.0, no compatibility promised between drafts. |
| Conformance | A corpus in this repository, self-certified — no registry, no approval. |
| Extensions | `x-` prefixed fields, carried through as opaque data, never interpreted. |
| Licence | Apache 2.0, for the express patent grant. |
| Provenance | DCO sign-off on every commit. |

## Contributing

Contributions require a [DCO](https://developercertificate.org/) sign-off — commit with `git commit -s`.
See [CONTRIBUTING.md](CONTRIBUTING.md).

The most useful contribution right now is not code. It is an argument about one of the four open
questions above, written as an ADR.

## Licence

[Apache License 2.0](LICENSE).

The short version: you may implement this specification, build tooling for it, and ship products
using it, without asking. Apache 2.0 was chosen over MIT for its **express patent grant**, which is
the question a studio's legal review asks before committing a content pipeline to someone else's
format.

Copyright 2026 Arctic Flame Games Ltd — see [NOTICE](NOTICE).
