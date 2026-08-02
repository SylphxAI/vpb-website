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

pub const ROWS: &[LeaderboardRow] = &[
    LeaderboardRow {
        rank: "1", system: "openai/gpt-5.6-luna", kind: "VLM mini", ver: "0.2.1 mini",
        vpi: "0.855", change: "0.795", text: "1.000",
        confusable: "0.417", count: "1.000", color: "1.000", size: "0.917",
        notes: "cheap major mini-split",
    },
    LeaderboardRow {
        rank: "2", system: "openai/gpt-5-nano", kind: "VLM mini", ver: "0.2.1 mini",
        vpi: "0.778", change: "0.000", text: "1.000",
        confusable: "0.667", count: "1.000", color: "1.000", size: "1.000",
        notes: "cheap major mini-split",
    },
    LeaderboardRow {
        rank: "3", system: "google/gemini-3.1-flash-lite-preview", kind: "VLM mini", ver: "0.2.1 mini",
        vpi: "0.736", change: "0.000", text: "1.000",
        confusable: "0.667", count: "0.917", color: "1.000", size: "0.833",
        notes: "cheap major mini-split",
    },
    LeaderboardRow {
        rank: "4", system: "meta-llama/llama-4-scout", kind: "VLM mini", ver: "0.2.1 mini",
        vpi: "0.704", change: "0.000", text: "0.904",
        confusable: "0.583", count: "1.000", color: "0.818", size: "0.917",
        notes: "cheap major mini-split",
    },
    LeaderboardRow {
        rank: "5", system: "google/gemini-3.5-flash-lite", kind: "VLM mini", ver: "0.2.1 mini",
        vpi: "0.702", change: "0.000", text: "0.959",
        confusable: "0.417", count: "1.000", color: "1.000", size: "0.833",
        notes: "cheap major mini-split",
    },
    LeaderboardRow {
        rank: "6", system: "google/gemini-2.5-flash-lite", kind: "VLM mini", ver: "0.2.1 mini",
        vpi: "0.694", change: "0.000", text: "1.000",
        confusable: "0.333", count: "1.000", color: "1.000", size: "0.833",
        notes: "cheap major mini-split",
    },
    LeaderboardRow {
        rank: "7", system: "google/gemini-2.5-flash", kind: "VLM mini", ver: "0.2.1 mini",
        vpi: "0.667", change: "0.000", text: "1.000",
        confusable: "0.417", count: "0.750", color: "1.000", size: "0.833",
        notes: "cheap major mini-split",
    },
    LeaderboardRow {
        rank: "—", system: "pixel_oracle", kind: "classical CV", ver: "0.2.1 full", vpi: "—",
        change: "0.692", text: "—", confusable: "—", count: "—", color: "—", size: "—",
        notes: "change n=128",
    },
    LeaderboardRow {
        rank: "—", system: "perfect_gt", kind: "scorer ceiling", ver: "0.2.1 full", vpi: "—",
        change: "1.000", text: "—", confusable: "—", count: "—", color: "—", size: "—",
        notes: "change n=128",
    },
    LeaderboardRow {
        rank: "—", system: "random", kind: "chance floor", ver: "0.2.1 full", vpi: "—",
        change: "0.000", text: "—", confusable: "—", count: "—", color: "—", size: "—",
        notes: "change n=128",
    },
];

pub const BENCHMARK_VERSION: &str = "0.2.1";
pub const TOTAL_CASES: &str = "535";
pub const TRACK_COUNT: &str = "6";
