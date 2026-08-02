//! Leaderboard presentation data. Score SSOT: spot-diff-bench.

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

/// Public-preview rows. Full multi-model ranking not claimed yet.
pub const ROWS: &[LeaderboardRow] = &[
    LeaderboardRow {
        rank: "—",
        system: "x-ai/grok-4.5",
        kind: "VLM pilot (mini)",
        ver: "0.2.x mini",
        vpi: "0.736",
        change: "0.000*",
        text: "0.873",
        confusable: "0.625†",
        count: "1.000",
        color: "1.000",
        size: "0.917",
        notes: "Harness sanity only — not full freeze rank",
    },
    LeaderboardRow {
        rank: "—",
        system: "pixel_oracle",
        kind: "classical CV",
        ver: "0.2.1 full",
        vpi: "—",
        change: "0.692",
        text: "—",
        confusable: "—",
        count: "—",
        color: "—",
        size: "—",
        notes: "change_spot n=128 baseline",
    },
    LeaderboardRow {
        rank: "—",
        system: "perfect_gt",
        kind: "scorer ceiling",
        ver: "0.2.1 full",
        vpi: "—",
        change: "1.000",
        text: "—",
        confusable: "—",
        count: "—",
        color: "—",
        size: "—",
        notes: "change_spot n=128",
    },
    LeaderboardRow {
        rank: "—",
        system: "random",
        kind: "chance floor",
        ver: "0.2.1 full",
        vpi: "—",
        change: "0.000",
        text: "—",
        confusable: "—",
        count: "—",
        color: "—",
        size: "—",
        notes: "change_spot n=128",
    },
];

pub const BENCHMARK_VERSION: &str = "0.2.1";
pub const TOTAL_CASES: &str = "535";
pub const TRACK_COUNT: &str = "6";
