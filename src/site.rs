//! Vision Precision Bench public site — pure `fn → View` on Keel.
//!
//! Boundary:
//! - Product owns routes, copy, leaderboard presentation.
//! - Engine owns packaging (ssr_site_document_html, app_shell, HostDocument, pack hosts).
//! - No product HTML/CSS/JS structure SSOT (React/Solid competitors: one semantic tree).

use keel_app::{AppRoute, AppRouter};
use keel_ui::{
    app_shell, column, heading, link, row, section, table, table_row, td, text, th, Tone, View,
};

use crate::leaderboard::{self, LeaderboardRow, BENCHMARK_VERSION, TOTAL_CASES, TRACK_COUNT};

pub const ORIGIN: &str = "https://vpb.sylphx.com";

pub fn routes() -> Vec<AppRoute> {
    vec![
        AppRoute::new("/", "home").with_title("VPB — Vision Precision Bench"),
        AppRoute::new("/leaderboard", "leaderboard").with_title("Leaderboard · VPB"),
        AppRoute::new("/tracks", "tracks").with_title("Tracks · VPB"),
        AppRoute::new("/methodology", "methodology").with_title("Methodology · VPB"),
        AppRoute::new("/pilot", "pilot").with_title("Pilot · VPB"),
    ]
}

pub fn site_router() -> AppRouter {
    AppRouter::with_routes(routes())
}

pub fn page_title(router: &AppRouter) -> String {
    router
        .routes
        .iter()
        .find(|r| r.page == router.current_page)
        .map(|r| r.title.clone().unwrap_or_else(|| "VPB".into()))
        .unwrap_or_else(|| "VPB".into())
}

fn btn(id: &str, label: &str, href: &str, primary: bool) -> View {
    let v = link(id, label, href).text_size(15.0);
    if primary {
        v.surface("btn-primary").tone(Tone::OnPrimary)
    } else {
        v.surface("btn-ghost").tone(Tone::Default)
    }
}

fn card(id: &str, title: &str, body: &str) -> View {
    section(id)
        .surface("card")
        .child(
            heading(format!("{id}_t"), 2, title)
                .text_size(17.0)
                .tone(Tone::Default),
        )
        .child(
            text(format!("{id}_b"), body)
                .text_size(14.0)
                .tone(Tone::Muted)
                .max_width(340.0),
        )
}

fn metric(id: &str, value: &str, label: &str) -> View {
    section(id)
        .surface("metric")
        .child(text(format!("{id}_v"), value).surface("metric-value").text_size(28.0))
        .child(text(format!("{id}_l"), label).text_size(13.0).tone(Tone::Muted))
}

pub fn chrome_nav(active: &str) -> View {
    let item = |id: &str, label: &str, href: &str, page: &str| {
        let l = link(id, label, href).text_size(14.0);
        if active == page {
            l.surface("nav-link-active")
        } else {
            l.surface("nav-link")
        }
    };
    row("nav")
        .surface("nav")
        .gap(14.0)
        .wrap(true)
        .child(link("brand", "VPB", "/").surface("brand").text_size(16.0))
        .child(item("n_home", "Home", "/", "home"))
        .child(item("n_lb", "Leaderboard", "/leaderboard", "leaderboard"))
        .child(item("n_tr", "Tracks", "/tracks", "tracks"))
        .child(item("n_me", "Methodology", "/methodology", "methodology"))
        .child(item("n_pi", "Pilot", "/pilot", "pilot"))
        .child(
            link("n_gh", "GitHub", "https://github.com/SylphxAI/spot-diff-bench")
                .surface("nav-link")
                .text_size(14.0),
        )
}

pub fn chrome_foot() -> View {
    row("foot")
        .surface("footer")
        .gap(12.0)
        .wrap(true)
        .child(
            text(
                "f1",
                format!("Vision Precision Bench v{BENCHMARK_VERSION} · SylphxAI"),
            )
            .text_size(12.0)
            .tone(Tone::Muted),
        )
        .child(
            link("f_gh", "spot-diff-bench", "https://github.com/SylphxAI/spot-diff-bench")
                .surface("nav-link")
                .text_size(12.0),
        )
        .child(
            link("f_keel", "Built on Keel", "https://github.com/SylphxAI/keel")
                .surface("nav-link")
                .text_size(12.0),
        )
}

fn shell(page: &str, body: impl IntoIterator<Item = View>) -> View {
    let mut col = column(page).gap(20.0);
    for child in body {
        col = col.child(child);
    }
    col
}

pub fn page_home() -> View {
    shell(
        "home",
        [
            section("hero")
                .surface("hero")
                .child(
                    text("eyebrow", "VISION PRECISION BENCH · PUBLIC PREVIEW · NOT A FULL RANKING YET")
                        .surface("shared-vt-hero")
                        .text_size(12.0)
                        .tone(Tone::Accent),
                )
                .child(
                    heading("h1", 1, "Did the model see it — or only sound fluent?")
                        .surface("shared-vt-title")
                        .text_size(42.0)
                        .max_width(920.0),
                )
                .child(
                    text(
                        "lead",
                        "VPB measures fine-grained visual accuracy across six tracks: change localization, text reading, confusable characters, counting, color, and relative size — then composes a transparent VPI.",
                    )
                    .surface("lead")
                    .text_size(18.0)
                    .tone(Tone::Muted)
                    .max_width(760.0),
                )
                .child(
                    row("cta")
                        .surface("cta-row")
                        .gap(10.0)
                        .wrap(true)
                        .child(btn("c1", "View leaderboard", "/leaderboard", true))
                        .child(btn("c2", "Tracks", "/tracks", false))
                        .child(btn(
                            "c3",
                            "GitHub",
                            "https://github.com/SylphxAI/spot-diff-bench",
                            false,
                        )),
                ),
            section("stats")
                .surface("band")
                .child(
                    row("metrics")
                        .surface("grid")
                        .gap(12.0)
                        .wrap(true)
                        .child(metric("m1", TOTAL_CASES, "frozen cases"))
                        .child(metric("m2", TRACK_COUNT, "tracks"))
                        .child(metric("m3", &format!("v{BENCHMARK_VERSION}"), "benchmark version"))
                        .child(metric("m4", "1", "transparent VPI")),
                ),
            section("why")
                .surface("band")
                .child(heading("wh", 2, "Why multi-track").text_size(28.0))
                .child(
                    row("cards")
                        .surface("grid")
                        .gap(14.0)
                        .wrap(true)
                        .child(card(
                            "w1",
                            "Not caption fluency",
                            "Models can describe a scene while missing micro changes, tiny text, or O vs 0.",
                        ))
                        .child(card(
                            "w2",
                            "Deterministic scores",
                            "Geometry, exact strings, integers. LLM-as-judge is not the primary bar.",
                        ))
                        .child(card(
                            "w3",
                            "Versioned freeze",
                            "v0.2.0 is a public preview freeze. Claims without a version are not VPB results.",
                        ))
                        .child(card(
                            "w4",
                            "Honest composite",
                            "VPI never hides a failed track. Per-track columns are mandatory.",
                        )),
                ),
            section("engine")
                .surface("panel")
                .child(heading("eh", 2, "This site is Keel IR").text_size(24.0))
                .child(
                    text(
                        "eb",
                        "Pages are pure fn → View. Packaging is engine ssr_site_document_html + app_shell HostDocument — the same class of document product React/Solid ship, without a dual product framework.",
                    )
                    .surface("body")
                    .tone(Tone::Muted)
                    .max_width(780.0),
                ),
        ],
    )
}

fn lb_header() -> View {
    table_row("lh")
        .child(th("h_rank", "Rank"))
        .child(th("h_sys", "System"))
        .child(th("h_kind", "Type"))
        .child(th("h_ver", "Ver"))
        .child(th("h_vpi", "VPI"))
        .child(th("h_ch", "Change"))
        .child(th("h_tx", "Text"))
        .child(th("h_cf", "Confusable"))
        .child(th("h_ct", "Count"))
        .child(th("h_cl", "Color"))
        .child(th("h_sz", "Size"))
}

fn lb_row(i: usize, r: &LeaderboardRow) -> View {
    table_row(format!("lr{i}"))
        .child(td(format!("r{i}"), r.rank))
        .child(td(format!("s{i}"), r.system))
        .child(td(format!("k{i}"), r.kind))
        .child(td(format!("v{i}"), r.ver))
        .child(td(format!("p{i}"), r.vpi))
        .child(td(format!("c{i}"), r.change))
        .child(td(format!("t{i}"), r.text))
        .child(td(format!("f{i}"), r.confusable))
        .child(td(format!("n{i}"), r.count))
        .child(td(format!("o{i}"), r.color))
        .child(td(format!("z{i}"), r.size))
}

pub fn page_leaderboard() -> View {
    let mut tbl = table("lb").surface("panel").child(lb_header());
    for (i, r) in leaderboard::ROWS.iter().enumerate() {
        tbl = tbl.child(lb_row(i, r));
    }
    shell(
        "leaderboard",
        [
            text("eyebrow", "LEADERBOARD")
                .surface("shared-vt-hero")
                .text_size(12.0)
                .tone(Tone::Accent),
            heading("h1", 1, "Public board").surface("shared-vt-title").text_size(36.0),
            text(
                "lead",
                format!(
                    "Benchmark v{BENCHMARK_VERSION} · {TOTAL_CASES} cases · equal-weight VPI + per-track columns. Mini pilot rows are labeled; full-matrix rows will mark split=full."
                ),
            )
            .surface("lead")
            .tone(Tone::Muted)
            .max_width(820.0),
            tbl,
            section("notes")
                .surface("card")
                .child(heading("nh", 2, "How to read").text_size(18.0))
                .child(
                    text(
                        "nb",
                        "Change uses strict F1@0.5 localization. Grok 4.5 often describes the correct difference but boxes poorly — dual loose-hit metrics exist in the harness. Do not treat mini pilot as full freeze ranking.",
                    )
                    .tone(Tone::Muted)
                    .text_size(14.0)
                    .max_width(800.0),
                ),
        ],
    )
}

pub fn page_tracks() -> View {
    shell(
        "tracks",
        [
            text("eyebrow", "TRACKS")
                .text_size(12.0)
                .tone(Tone::Accent),
            heading("h1", 1, "Six constructs").text_size(36.0),
            text(
                "lead",
                "Each track has its own primary metric. Difficulty is factorial (size, contrast, clutter, cardinality), not vibes.",
            )
            .tone(Tone::Muted)
            .max_width(760.0),
            row("grid")
                .surface("grid")
                .gap(14.0)
                .wrap(true)
                .child(card(
                    "t1",
                    "change_spot · 128",
                    "Find & localize differences. Primary F1@0.5; secondary loose/center hit.",
                ))
                .child(card(
                    "t2",
                    "text_read · 126",
                    "Read in-image text. Size ladder 24→6px · en/zh/ja/ko/mixed · contrast.",
                ))
                .child(card(
                    "t3",
                    "text_confusable · 128",
                    "O/0, I/l/1, 日/曰, emoji variants under size and contrast stress.",
                ))
                .child(card(
                    "t4",
                    "count · 48",
                    "Cardinality of shapes under clutter. Exact integer.",
                ))
                .child(card(
                    "t5",
                    "color · 33",
                    "Closed-set color naming: pure / noisy / small targets.",
                ))
                .child(card(
                    "t6",
                    "relative_size · 48",
                    "Which object is larger. Ratios from obvious to near-equal.",
                )),
        ],
    )
}

pub fn page_methodology() -> View {
    shell(
        "methodology",
        [
            text("eyebrow", "METHODOLOGY")
                .text_size(12.0)
                .tone(Tone::Accent),
            heading("h1", 1, "Reliable by construction").text_size(36.0),
            section("m1")
                .surface("panel")
                .child(heading("m1h", 2, "Versioning").text_size(22.0))
                .child(
                    text(
                        "m1b",
                        "SemVer for the public claim surface. v0.2.0 freezes 511 cases. Changing metrics or cases bumps the version — silent patch freezes are forbidden.",
                    )
                    .tone(Tone::Muted)
                    .max_width(780.0),
                ),
            section("m2")
                .surface("panel")
                .child(heading("m2h", 2, "Scoring").text_size(22.0))
                .child(
                    text(
                        "m2b",
                        "Primary metrics are deterministic (IoU match, exact string, integers). VPI is a disclosed weighted mean; missing tracks make VPI null.",
                    )
                    .tone(Tone::Muted)
                    .max_width(780.0),
                ),
            section("m3")
                .surface("panel")
                .child(heading("m3h", 2, "Contamination").text_size(22.0))
                .child(
                    text(
                        "m3b",
                        "Synthetic seed-locked SSOT for public preview. Real annotated packs are planned for 1.0 under the same schemas.",
                    )
                    .tone(Tone::Muted)
                    .max_width(780.0),
                ),
            section("m4")
                .surface("panel")
                .child(heading("m4h", 2, "Scale policy").text_size(22.0))
                .child(
                    text(
                        "m4b",
                        "~500 multi-track cases matches Lite/Verified-style public boards: enough cells for curves, cheap enough for multi-model runs. 0.3 targets 1k–1.5k; 1.0 targets ≥2k + real images.",
                    )
                    .tone(Tone::Muted)
                    .max_width(780.0),
                ),
        ],
    )
}

pub fn page_pilot() -> View {
    shell(
        "pilot",
        [
            text("eyebrow", "HARNESS SANITY")
                .text_size(12.0)
                .tone(Tone::Accent),
            heading("h1", 1, "Grok 4.5 pilot").text_size(36.0),
            text(
                "lead",
                "One frontier model on a stratified mini-split before mass ranking. Easy cells must not be zero if the harness is healthy.",
            )
            .tone(Tone::Muted)
            .max_width(760.0),
            row("grid")
                .surface("grid")
                .gap(12.0)
                .wrap(true)
                .child(metric("p1", "0.74", "VPI equal"))
                .child(metric("p2", "1.00", "count / color"))
                .child(metric("p3", "0.87", "text_read"))
                .child(metric("p4", "0.00*", "change F1@0.5")),
            section("read")
                .surface("card")
                .child(heading("rh", 2, "Interpretation").text_size(20.0))
                .child(
                    text(
                        "rb",
                        "PASS: easy color, count, large text, large size ratios. DISCRIMINATION: 6px text and confusable O/0 drop. METRIC SEVERITY: change_spot F1@0.5 alone under-rates models that see differences but localize loosely — dual metrics are required in the harness.",
                    )
                    .tone(Tone::Muted)
                    .max_width(800.0)
                    .text_size(14.0),
                ),
            btn(
                "src",
                "Read full pilot notes on GitHub",
                "https://github.com/SylphxAI/spot-diff-bench/blob/main/results/pilot/grok-4.5/PILOT_INTERPRETATION.md",
                true,
            ),
        ],
    )
}

pub fn page_not_found(path: &str) -> View {
    shell(
        "missing",
        [
            heading("h1", 1, "Not found").text_size(32.0),
            text("p", format!("No page for {path}"))
                .tone(Tone::Muted),
            btn("home", "Home", "/", true),
        ],
    )
}

pub fn tree_for(router: &AppRouter) -> View {
    match router.current_page.as_str() {
        "home" => page_home(),
        "leaderboard" => page_leaderboard(),
        "tracks" => page_tracks(),
        "methodology" => page_methodology(),
        "pilot" => page_pilot(),
        _ => page_not_found(&router.current_path),
    }
}

/// Root shell for SSR export (engine packaging).
pub fn document_root(router: &AppRouter) -> View {
    app_shell(
        chrome_nav(&router.current_page),
        tree_for(router),
        chrome_foot(),
    )
}
