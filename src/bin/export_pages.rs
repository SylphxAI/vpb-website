//! Export static multipage site via engine packaging only (no product HTML SSOT).

use std::fs;
use std::path::PathBuf;

use keel_ui::{
    hostdocument_a11y_ci_gate, json_ld_breadcrumb_list, json_ld_graph, json_ld_organization,
    json_ld_web_page, json_ld_website, ssr_site_document_html, SiteDocumentMeta,
};
use vpb_website::site::{
    chrome_nav, document_root, page_title, site_router, tree_for, ORIGIN,
};
use keel_ui::app_shell;
use vpb_website::site::chrome_foot;

const W: f32 = 1280.0;
const H: f32 = 900.0;

fn route_json_ld(path: &str, title: &str, description: &str) -> String {
    let url = if path == "/" {
        format!("{ORIGIN}/")
    } else {
        format!("{ORIGIN}{}/", path.trim_end_matches('/'))
    };
    let site = json_ld_website(
        "Vision Precision Bench",
        &format!("{ORIGIN}/"),
        "Multi-track fine-grained vision accuracy for VLMs and agents.",
    );
    let org = json_ld_organization("SylphxAI", "https://github.com/SylphxAI", None);
    let page = json_ld_web_page(title, &url, description, Some(&format!("{ORIGIN}/")));
    let crumbs: Vec<(&str, String)> = if path == "/" {
        vec![("Home", format!("{ORIGIN}/"))]
    } else {
        vec![
            ("Home", format!("{ORIGIN}/")),
            (title.split('·').next().unwrap_or(title).trim(), url.clone()),
        ]
    };
    let crumb_refs: Vec<(&str, &str)> = crumbs.iter().map(|(n, u)| (*n, u.as_str())).collect();
    let breadcrumb = json_ld_breadcrumb_list(&crumb_refs);
    json_ld_graph(&[&site, &org, &page, &breadcrumb])
}

fn main() {
    let out = std::env::args()
        .nth(1)
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("dist"));
    fs::create_dir_all(&out).expect("mkdir dist");

    let mut router = site_router();
    let paths = ["/", "/leaderboard", "/tracks", "/methodology", "/pilot"];
    let prefetch: Vec<String> = paths
        .iter()
        .map(|p| {
            if *p == "/" {
                "/".into()
            } else {
                format!("{}/", p.trim_end_matches('/'))
            }
        })
        .collect();

    for path in paths {
        router.replace(path);
        let title = page_title(&router);
        let root = document_root(&router);
        let body_probe = keel_ui::commit_view_body_html(&root, W, H);
        assert!(body_probe.contains("<h1"), "export {path} missing h1");
        assert!(
            body_probe.contains("data-keel-layout") || body_probe.contains("data-keel-surface"),
            "export {path} missing layout/surface IR"
        );
        assert!(
            body_probe.contains("id=\"keel-outlet\""),
            "export {path} missing app_shell outlet"
        );

        let canon = if path == "/" {
            format!("{ORIGIN}/")
        } else {
            format!("{ORIGIN}{}/", path.trim_end_matches('/'))
        };
        let description =
            "Vision Precision Bench — multi-track fine-grained vision accuracy for VLMs and agents.";
        let meta = SiteDocumentMeta::new(title.clone(), path)
            .description(description)
            .json_ld(route_json_ld(path, &title, description))
            .canonical(canon)
            .stylesheets(["/keel_host_document.css"])
            .scripts(["/keel_site_host.js", "/keel_dom_host.js"])
            .prefetch_paths(prefetch.clone());

        let html = ssr_site_document_html(&meta, &root, W, H);
        let file = if path == "/" {
            out.join("index.html")
        } else {
            let dir = out.join(path.trim_start_matches('/'));
            fs::create_dir_all(&dir).expect("mkdir page");
            dir.join("index.html")
        };
        fs::write(&file, &html).expect("write html");
        let gate = hostdocument_a11y_ci_gate(&html);
        assert!(
            gate.pass,
            "a11y CI gate failed for {path}: gaps={:?}",
            gate.html_gaps
        );
        println!("wrote {} ({} bytes) a11y_gate=pass", file.display(), html.len());
    }

    // 404
    router.replace("/missing");
    let root404 = app_shell(chrome_nav("home"), tree_for(&router), chrome_foot());
    let meta404 = SiteDocumentMeta::new("Not found | VPB", "/404")
        .description("Not found")
        .stylesheets(["/keel_host_document.css"])
        .scripts(["/keel_site_host.js"]);
    fs::write(
        out.join("404.html"),
        ssr_site_document_html(&meta404, &root404, W, H),
    )
    .ok();

    // Engine pack hosts only — never product CSS/JS SSOT
    let pack_candidates = [
        std::env::var_os("KEEL_PACK_STATIC").map(PathBuf::from),
        Some(PathBuf::from("../keel/crates/keel-pack/src/static_host")),
        Some(PathBuf::from("/home/codex/src/github.com/SylphxAI/keel/crates/keel-pack/src/static_host")),
    ];
    let pack = pack_candidates
        .into_iter()
        .flatten()
        .find(|p| p.join("keel_host_document.css").exists());
    if let Some(pack) = pack {
        for name in [
            "keel_host_document.css",
            "keel_site_host.js",
            "keel_dom_host.js",
        ] {
            let src = pack.join(name);
            if src.exists() {
                fs::copy(&src, out.join(name)).ok();
                println!("copied pack host {name}");
            }
        }
    } else {
        eprintln!("error: keel pack static_host not found; set KEEL_PACK_STATIC");
        std::process::exit(2);
    }

    // robots + sitemap via simple product strings (not a second framework)
    let robots = format!("User-agent: *\nAllow: /\nSitemap: {ORIGIN}/sitemap.xml\n");
    fs::write(out.join("robots.txt"), robots).ok();
    let mut sm = String::from("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
    for p in paths {
        let loc = if p == "/" {
            format!("{ORIGIN}/")
        } else {
            format!("{ORIGIN}{}/", p.trim_end_matches('/'))
        };
        sm.push_str(&format!("  <url><loc>{loc}</loc></url>\n"));
    }
    sm.push_str("</urlset>\n");
    fs::write(out.join("sitemap.xml"), sm).ok();

    println!("export-pages: ok -> {}", out.display());
}
