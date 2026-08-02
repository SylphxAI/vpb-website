# VPB Website

**Consumer product** of SylphxAI/keel for Vision Precision Bench public marketing + leaderboard.

## Boundary (ADR-0008 style)

| Repo | Owns |
| --- | --- |
| [SylphxAI/keel](https://github.com/SylphxAI/keel) | View IR, HostDocument, app_shell, SSR packaging, pack hosts |
| [SylphxAI/spot-diff-bench](https://github.com/SylphxAI/spot-diff-bench) | Benchmark data, harness, metrics SSOT |
| **this repo** | Routes, copy, brand, leaderboard presentation Views only |

**Forbidden:** product HTML/CSS/JS structure SSOT · dual React/Solid · HTML inject · forking host CSS without engine PR.

**Feature gaps:** file engine issues against keel; do not bypass in this product.

Keel pin: see `KEEL_PIN` (local path override for dev builds).
