# Why a separate website repo?

## Short answer

**Both monorepo and multi-repo are valid.**  
We split `vpb-website` from `spot-diff-bench` because Keel’s product boundary (ADR-0008 / `docs/WEBSITE.md`) treats **engine consumers** as pure `fn → View` apps that pin an engine revision. That pattern matches `keel-website` ↔ `keel`.

It is **not** a claim that benchmarks must always use two GitHub repos.

## Industry practice

| Pattern | Examples | Pros | Cons |
| --- | --- | --- | --- |
| **Monorepo (bench + site)** | Many eval harnesses keep `docs/`, `leaderboard/`, static pages in one repo; scores + site co-version | One clone, one release, simple | Site deploy pipeline couples to Python/data churn |
| **Separate site/product** | `keel-website` vs `keel`; marketing sites vs core libs | Clean dependency pin; deploy only site; engine dogfood without bench noise | Two repos to link |
| **Separate domain product** | DeepSWE site vs task data repos | Public brand surface independent of harness internals | More ops |

## When monorepo is better for VPB

- You want `git tag v0.2.1` to freeze **data + scores + site** together  
- Small team / high velocity  
- Platform deploy should track the same commit as the benchmark freeze  

## When separate is better

- Site is a **Keel consumer** and must pin engine revisions cleanly  
- Avoid rebuilding/redeploying the site on every dataset regen  
- Different access/reviewers for marketing vs eval harness  

## Decision for Sylphx now

1. **Current:** separate `vpb-website` (Keel-correct consumer boundary).  
2. **Allowed alternative:** move `site/` into `spot-diff-bench` monorepo later if product prefers single-repo ops — still pure View trees, still no dual framework.  
3. **Neither is “wrong”.** Wrong is dual React stack, or product HTML SSOT bypassing Keel.

## Deploy target

Platform native hostname pattern is `{slug}.sylphx.app` (see Platform user guide).  
`*.sylphx.ai` is a custom-domain choice if DNS/zone is configured; not the default platform wildcard.
