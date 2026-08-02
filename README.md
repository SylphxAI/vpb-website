# vpb-website

Public **Vision Precision Bench** site — DeepSWE-simple marketing + leaderboard, built as a **Keel consumer**.

## Live intent

Static multipage HostDocument site:

| Path | Purpose |
| --- | --- |
| `/` | Hero, why multi-track, freeze stats |
| `/leaderboard` | Ranking table (engine `<table>` IR) |
| `/tracks` | Six constructs |
| `/methodology` | Versioning, scoring, contamination |
| `/pilot` | Grok 4.5 harness sanity |

## Boundary

| Repo | Role |
| --- | --- |
| `SylphxAI/keel` | Engine (View, HostDocument, SSR pack hosts) |
| `SylphxAI/spot-diff-bench` | Benchmark SSOT (data, metrics, harness) |
| **this repo** | Product routes + copy + presentation Views |

**No** product HTML/CSS/JS structure SSOT.  
**No** React/Solid dual tree.  
**No** bypass: engine gaps → fix Keel, don’t invent a second site stack.

## Export

```bash
# from this repo; uses path dep on ../keel
cargo run --release --bin export-pages -- dist
```

Opens: `dist/index.html`, `dist/leaderboard/index.html`, …

Pack hosts are copied from the engine (`keel_host_document.css`, `keel_site_host.js`).

## Pin

See `KEEL_PIN` for the intended engine revision. Local `Cargo.toml` uses `path = "../keel/crates/..."`.
