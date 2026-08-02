//! Leaderboard presentation data. Source of truth for *scores* remains spot-diff-bench.
//! This module is a frozen presentation snapshot for the public site.

#[derive(Clone, Copy)]
pub struct LeaderboardRow {
    pub rank: &'static str,
    pub system: &'static str,
    pub kind: &'static str,
    pub ver: &'static str,
    pub vpi: &'static str,
    pub change: &'static str,
    pub text: &'static str,
    pub confusable: &'static str,
    pub count: &'static str,
    pub color: &'static str,
    pub size: &'static str,
    pub notes: &'static str,
}

/// Official public-preview rows (v0.2.0). Mini pilot marked explicitly.
pub const ROWS: &[LeaderboardRow] = &[
    LeaderboardRow {
        rank: "—",
        system: "x-ai/grok-4.5",
        kind: "VLM pilot",
        ver: "0.2.0 mini",
        vpi: "0.736",
        change: "0.000*",
        text: "0.873",
        confusable: "0.625",
        count: "1.000",
        color: "1.000",
        size: "0.917",
        notes: "OpenRouter pilot; *strict F1@0.5 localization",
    },
    LeaderboardRow {
        rank: "—",
        system: "pixel_oracle",
        kind: "classical CV",
        ver: "0.2.0",
        vpi: "—",
        change: "~0.64",
        text: "—",
        confusable: "—",
        count: "—",
        color: "—",
        size: "—",
        notes: "change_spot reference only",
    },
    LeaderboardRow {
        rank: "—",
        system: "perfect_gt",
        kind: "scorer ceiling",
        ver: "0.2.0",
        vpi: "—",
        change: "1.000",
        text: "—",
        confusable: "—",
        count: "—",
        color: "—",
        size: "—",
        notes: "change_spot GT cheat",
    },
    LeaderboardRow {
        rank: "—",
        system: "random",
        kind: "chance floor",
        ver: "0.2.0",
        vpi: "—",
        change: "0.000",
        text: "—",
        confusable: "—",
        count: "—",
        color: "—",
        size: "—",
        notes: "change_spot random boxes",
    },
];

pub const BENCHMARK_VERSION: &str = "0.2.0";
pub const TOTAL_CASES: &str = "511";
pub const TRACK_COUNT: &str = "6";
