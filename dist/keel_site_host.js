/**
 * Keel multi-page HostDocument soft-nav (pack host).
 * Products author View trees; this host preserves app-shell chrome and swaps #keel-outlet.
 *
 * W-NAV-1: same-origin HTML cache + pointer/focus prefetch + predictive prerender + optional View Transitions.
 * Not fine-grained DomPatch (that is AppView / W-DOM-*); multipage SEO remains SSOT.
 */
(function () {
  // W-ERR: eager Dom host module → keelInstallWasmPanicHook auto-install (ESM import).
  try { import("/keel_dom_host.js").catch(function () {}); } catch (_) {}


  /** Credentialed continuity analytics federation plan (mirrors plan_continuity_analytics_credentialed_federation L0). */
  function keelPlanContinuityAnalyticsCredentialedFederation(origins, credentialsMode) {
    credentialsMode = String(credentialsMode || "include").toLowerCase();
    if (credentialsMode === "same_origin") credentialsMode = "same-origin";
    if (credentialsMode !== "omit" && credentialsMode !== "same-origin") credentialsMode = "include";
    const originsNorm = (origins || []).map(function (o) { return String(o || "").replace(/\/$/, ""); }).filter(Boolean);
    return {
      origins: originsNorm,
      credentials_mode: credentialsMode,
      federation_channel: "post_message",
      sink: { channel_name: "keel-vt-continuity-analytics", storage_key: "keel.vt.continuity.soak.v1", max_window: 32, origin_id_header: "x-keel-continuity-origin" },
      require_credentialed: credentialsMode === "include",
      require_ack: true,
      note: "per-origin credentialed publish + merge soak + federation ack",
      residual: "live_cross_origin_credentialed_continuity_analytics_execution",
    };
  }

  function keelRunContinuityAnalyticsCredentialedFederationMock(plan, allPass) {
    plan = plan || keelPlanContinuityAnalyticsCredentialedFederation([], "include");
    const origin_results = (plan.origins || []).map(function (origin) {
      const pass = !!allPass;
      return {
        origin: origin,
        pass: pass,
        note: pass ? "credentialed continuity federation PASS for origin" : "fail mock",
      };
    });
    const pass = origin_results.length > 0 && origin_results.every(function (r) { return r.pass; });
    return {
      pass: pass,
      origin_results: origin_results,
      origins_planned: (plan.origins || []).length,
      credentials_mode: plan.credentials_mode || "include",
      note: pass ? "credentialed continuity analytics federation PASS" : "credentialed continuity analytics federation FAIL — see origin_results",
    };
  }

  function keelPlanVtChoreography(fromPath, toPath) {
    let table = null;
    try {
      const raw =
        document.documentElement.getAttribute("data-keel-vt-choreography-table") ||
        (document.getElementById("keel-vt-choreography-table") || {}).textContent;
      if (raw) table = JSON.parse(raw);
    } catch (_) {}
    const rules = (table && table.rules) || [];
    const defKind = (table && table.default_kind) || "morph";
    const defDur = (table && table.default_duration_ms) || 280;
    function norm(p) {
      p = String(p || "/");
      if (!p.startsWith("/")) p = "/" + p;
      if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
      return p || "/";
    }
    function depth(p) {
      p = norm(p);
      if (p === "/") return 0;
      return p.replace(/^\/|\/$/g, "").split("/").filter(Boolean).length;
    }
    function matchPref(path, pref) {
      if (pref === "*") return 0;
      path = norm(path);
      pref = norm(pref);
      if (pref === "/") return 1;
      if (path === pref || path.indexOf(pref + "/") === 0) return pref.length;
      return -1;
    }
    let best = null;
    let bestScore = -1;
    for (const r of rules) {
      const a = matchPref(fromPath, r.from_prefix || "*");
      const b = matchPref(toPath, r.to_prefix || "*");
      if (a < 0 || b < 0) continue;
      const wild = (r.from_prefix === "*" ? 1 : 0) + (r.to_prefix === "*" ? 1 : 0);
      const score = (a + b) * 10 - wild;
      if (score > bestScore) {
        bestScore = score;
        best = r;
      }
    }
    const kind = (best && best.kind) || defKind;
    const duration_ms = (best && best.duration_ms) || defDur;
    let direction_class = null;
    if (kind === "slide") {
      const deeper = depth(toPath) >= depth(fromPath);
      direction_class = deeper ? "keel-vt-dir-forward" : "keel-vt-dir-back";
    }
    const html_class =
      kind === "fade"
        ? "keel-vt-kind-fade"
        : kind === "slide"
          ? "keel-vt-kind-slide"
          : kind === "spring"
            ? "keel-vt-kind-spring"
            : kind === "flip"
              ? "keel-vt-kind-flip"
              : kind === "none"
                ? "keel-vt-kind-none"
                : "keel-vt-kind-morph";
    let spring = null;
    if (kind === "spring") {
      // Mirror plan_vt_spring_curve (critically-damped-ish cubic-bezier).
      const omega = Math.max(4, Math.min(40, Number((best && best.spring_omega) || 16)));
      const t = (omega - 4) / 36;
      const x1 = 0.12 + 0.08 * (1 - t);
      const y1 = 0.9 + 0.35 * t;
      const x2 = 0.08 + 0.22 * t;
      const y2 = 1.0;
      spring = {
        omega,
        duration_ms,
        cubic_bezier:
          "cubic-bezier(" +
          x1.toFixed(3) +
          "," +
          y1.toFixed(3) +
          "," +
          x2.toFixed(3) +
          "," +
          y2.toFixed(3) +
          ")",
      };
    }
    return {
      from_path: norm(fromPath),
      to_path: norm(toPath),
      kind,
      duration_ms,
      html_class,
      direction_class,
      morph_names: (best && best.morph_names) || [],
      use_view_transition: kind !== "none",
      spring,
      flip: kind === "flip",
    };
  }
  /** Pure FLIP invert (mirrors plan_vt_flip). */
  function keelPlanVtFlip(first, last) {
    first = first || {};
    last = last || {};
    const lw = Math.abs(Number(last.w) || 0) < 1e-3 ? 1 : Number(last.w) || 1;
    const lh = Math.abs(Number(last.h) || 0) < 1e-3 ? 1 : Number(last.h) || 1;
    const sx = Math.max(0.01, Math.min(100, (Number(first.w) || 0) / lw));
    const sy = Math.max(0.01, Math.min(100, (Number(first.h) || 0) / lh));
    const dx = (Number(first.x) || 0) - (Number(last.x) || 0);
    const dy = (Number(first.y) || 0) - (Number(last.y) || 0);
    return {
      dx: dx,
      dy: dy,
      sx: sx,
      sy: sy,
      invert_transform: "translate(" + dx.toFixed(3) + "px, " + dy.toFixed(3) + "px) scale(" + sx.toFixed(5) + ", " + sy.toFixed(5) + ")",
      play_transform: "none",
    };
  }

  /** Measure axis-aligned rect for FLIP (CSS px). */
  function measureVtRect(el) {
    if (!el || typeof el.getBoundingClientRect !== "function") return null;
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }

  /** Capture First rects for named VT elements before soft-nav DOM swap. */
  function measureVtFirsts(names) {
    const firsts = {};
    (names || []).forEach(function (name) {
      const el = document.querySelector('[data-keel-vt="' + name + '"]');
      const rect = measureVtRect(el);
      if (rect) firsts[name] = rect;
    });
    return firsts;
  }

  /**
   * WAAPI FLIP play (W-NAV residual): after DOM swap, Invert from First→Last then Play to identity.
   * Pure invert via keelPlanVtFlip; host owns measurement + animation.
   */
  var keelFlipAnims = []; // active WAAPI animations for multi-element cancel

  function keelCancelVtFlipPlay() {
    const n = keelFlipAnims.length;
    for (let i = 0; i < keelFlipAnims.length; i++) {
      try {
        if (keelFlipAnims[i] && typeof keelFlipAnims[i].cancel === "function") {
          keelFlipAnims[i].cancel();
        }
      } catch (_) {}
    }
    keelFlipAnims = [];
    try {
      document.documentElement.setAttribute("data-keel-vt-flip-cancel", String(n));
    } catch (_) {}
    return n;
  }

  function keelPlayVtFlip(firsts, names, opts) {
    opts = opts || {};
    keelCancelVtFlipPlay();
    const duration = Math.max(80, Number(opts.duration_ms) || 320);
    let easing = opts.easing || "";
    if (!easing && typeof getComputedStyle === "function") {
      try {
        easing = getComputedStyle(document.documentElement)
          .getPropertyValue("--keel-vt-spring")
          .trim();
      } catch (_) {}
    }
    if (!easing) easing = "cubic-bezier(0.2, 0.9, 0.2, 1)";
    const list = names && names.length ? names : Object.keys(firsts || {});
    const played = [];
    list.forEach(function (name) {
      const first = firsts && firsts[name];
      if (!first) return;
      let el = document.querySelector('[data-keel-vt="' + name + '"]');
      if (!el) return;
      const last = measureVtRect(el);
      if (!last) return;
      const plan = keelPlanVtFlip(first, last);
      const noop =
        Math.abs(plan.dx) < 0.5 &&
        Math.abs(plan.dy) < 0.5 &&
        Math.abs(plan.sx - 1) < 0.01 &&
        Math.abs(plan.sy - 1) < 0.01;
      if (noop) {
        el.setAttribute("data-keel-vt-flip-played", "noop");
        el.removeAttribute("data-keel-vt-flip-pending");
        return;
      }
      try {
        el.style.transformOrigin = "top left";
      } catch (_) {}
      if (typeof el.animate === "function") {
        try {
          const anim = el.animate(
            [{ transform: plan.invert_transform }, { transform: "none" }],
            { duration: duration, easing: easing, fill: "both" }
          );
          if (anim) keelFlipAnims.push(anim);
          if (anim && anim.finished && typeof anim.finished.then === "function") {
            anim.finished
              .then(function () {
                try {
                  el.style.transform = "";
                } catch (_) {}
              })
              .catch(function () {});
          }
        } catch (e) {
          console.warn("keelPlayVtFlip", e);
        }
      } else {
        el.style.transform = plan.invert_transform;
        void el.offsetWidth;
        el.style.transition = "transform " + duration + "ms " + easing;
        el.style.transform = "none";
      }
      el.setAttribute("data-keel-vt-flip-played", "1");
      el.removeAttribute("data-keel-vt-flip-pending");
      played.push({ name: name, dx: plan.dx, dy: plan.dy, sx: plan.sx, sy: plan.sy });
    });
    document.documentElement.setAttribute(
      "data-keel-vt-flip",
      played.length ? "played:" + played.length : "empty"
    );
    return played;
  }


  /**
   * Pure FLIP group plan (mirrors plan_vt_flip_group): linear stagger + invert per name.
   * entries: [{name, first:{x,y,w,h}, last:{x,y,w,h}}]
   */
  function keelPlanVtFlipGroup(entries, opts) {
    opts = opts || {};
    const duration = Math.max(80, Math.min(2000, Number(opts.duration_ms) || 320));
    const stagger = Math.max(0, Math.min(500, Number(opts.stagger_ms) || 32));
    let easing = opts.easing || "";
    if (!easing && typeof getComputedStyle === "function") {
      try {
        easing = getComputedStyle(document.documentElement)
          .getPropertyValue("--keel-vt-spring")
          .trim();
      } catch (_) {}
    }
    if (!easing) easing = "cubic-bezier(0.2, 0.9, 0.2, 1)";
    const members = [];
    const list = entries || [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i] || {};
      const name = String(e.name || "").trim();
      if (!name) continue;
      const plan = keelPlanVtFlip(e.first || {}, e.last || {});
      members.push({
        name: name,
        plan: plan,
        delay_ms: i * stagger,
      });
    }
    return {
      group_id: "flip-group-" + members.length,
      duration_ms: duration,
      stagger_ms: stagger,
      easing: easing,
      members: members,
    };
  }

  /**
   * Shared-element FLIP group timeline: measure lasts, plan group, play with stagger delays.
   * firsts: { name: {x,y,w,h} }; names order defines stagger order.
   */
  function keelPlayVtFlipGroup(firsts, names, opts) {
    opts = opts || {};
    keelCancelVtFlipPlay();
    const list = names && names.length ? names : Object.keys(firsts || {});
    const entries = [];
    for (let i = 0; i < list.length; i++) {
      const name = list[i];
      const first = firsts && firsts[name];
      if (!first) continue;
      const el = document.querySelector('[data-keel-vt="' + name + '"]');
      if (!el) continue;
      const last = measureVtRect(el);
      if (!last) continue;
      entries.push({ name: name, first: first, last: last });
    }
    const group = keelPlanVtFlipGroup(entries, opts);
    try {
      document.documentElement.setAttribute(
        "data-keel-vt-flip-group",
        JSON.stringify({
          group_id: group.group_id,
          n: group.members.length,
          stagger_ms: group.stagger_ms,
          duration_ms: group.duration_ms,
        })
      );
    } catch (_) {}
    const played = [];
    for (let i = 0; i < group.members.length; i++) {
      const m = group.members[i];
      const el = document.querySelector('[data-keel-vt="' + m.name + '"]');
      if (!el) continue;
      const plan = m.plan;
      const noop =
        Math.abs(plan.dx) < 0.5 &&
        Math.abs(plan.dy) < 0.5 &&
        Math.abs(plan.sx - 1) < 0.01 &&
        Math.abs(plan.sy - 1) < 0.01;
      if (noop) {
        el.setAttribute("data-keel-vt-flip-played", "noop");
        el.removeAttribute("data-keel-vt-flip-pending");
        continue;
      }
      try {
        el.style.transformOrigin = "top left";
      } catch (_) {}
      if (typeof el.animate === "function") {
        try {
          const anim = el.animate(
            [{ transform: plan.invert_transform }, { transform: "none" }],
            {
              duration: group.duration_ms,
              delay: m.delay_ms,
              easing: group.easing,
              fill: "both",
            }
          );
          if (anim) keelFlipAnims.push(anim);
          if (anim && anim.finished && typeof anim.finished.then === "function") {
            anim.finished
              .then(function () {
                try {
                  el.style.transform = "";
                } catch (_) {}
              })
              .catch(function () {});
          }
        } catch (e) {
          console.warn("keelPlayVtFlipGroup", e);
        }
      } else {
        el.style.transform = plan.invert_transform;
        void el.offsetWidth;
        el.style.transition =
          "transform " + group.duration_ms + "ms " + group.easing + " " + m.delay_ms + "ms";
        el.style.transform = "none";
      }
      el.setAttribute("data-keel-vt-flip-played", "1");
      el.setAttribute("data-keel-vt-flip-delay", String(m.delay_ms));
      el.removeAttribute("data-keel-vt-flip-pending");
      played.push({ name: m.name, delay_ms: m.delay_ms });
    }
    document.documentElement.setAttribute(
      "data-keel-vt-flip",
      played.length ? "group:" + played.length : "empty"
    );
    return { group: group, played: played };
  }


  function keelPlanSharedElementContinuity(fromPath, toPath, fromNames, toNames, preferred) {
    function norm(p) {
      p = String(p || "/");
      if (!p.startsWith("/")) p = "/" + p;
      if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
      return p || "/";
    }
    const from_path = norm(fromPath);
    const to_path = norm(toPath);
    const fromSet = {}, toSet = {}, all = {}, prefList = [];
    (fromNames || []).forEach(function (n) {
      n = String(n || "").trim();
      if (!n) return;
      fromSet[n] = true;
      all[n] = true;
    });
    (toNames || []).forEach(function (n) {
      n = String(n || "").trim();
      if (!n) return;
      toSet[n] = true;
      all[n] = true;
    });
    (preferred || []).forEach(function (n) {
      n = String(n || "").trim();
      if (!n) return;
      prefList.push(n);
      all[n] = true;
    });
    const elements = [];
    Object.keys(all).forEach(function (name) {
      const present_from = !!fromSet[name];
      const present_to = !!toSet[name];
      const isPref = prefList.indexOf(name) >= 0;
      let score = 0;
      if (present_from) score += 40;
      if (present_to) score += 40;
      if (isPref) score += 20;
      if (present_from && present_to) score += 10;
      if (score > 100) score = 100;
      elements.push({
        name: name,
        from_path: from_path,
        to_path: to_path,
        present_from: present_from,
        present_to: present_to,
        preferred: isPref,
        score: score,
      });
    });
    elements.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      const ia = prefList.indexOf(a.name);
      const ib = prefList.indexOf(b.name);
      const ra = ia < 0 ? 1e9 : ia;
      const rb = ib < 0 ? 1e9 : ib;
      if (ra !== rb) return ra - rb;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    const continuous_names = [];
    for (let i = 0; i < elements.length; i++) {
      if (elements[i].present_from && elements[i].present_to) continuous_names.push(elements[i].name);
    }
    return { from_path: from_path, to_path: to_path, elements: elements, continuous_names: continuous_names };
  }
  function collectVtNames(root) {
    const scope = root || document;
    const names = [], seen = {};
    const nodes = scope.querySelectorAll ? scope.querySelectorAll("[data-keel-vt]") : [];
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i].getAttribute("data-keel-vt");
      if (!n || seen[n]) continue;
      seen[n] = true;
      names.push(n);
    }
    return names;
  }

  /** Measured continuity score soak / analytics (mirrors keel-app ContinuityScoreSoak L0). */
  function keelPlanContinuityScoreSample(map, hopIndex, timestampMs) {
    map = map || {};
    const elements = Array.isArray(map.elements) ? map.elements : [];
    const continuous_names = Array.isArray(map.continuous_names) ? map.continuous_names.slice() : [];
    let mean = 0;
    let max = 0;
    let contMean = 0;
    if (elements.length) {
      let sum = 0;
      let contSum = 0;
      let contN = 0;
      for (let i = 0; i < elements.length; i++) {
        const sc = Number(elements[i].score) || 0;
        sum += sc;
        if (sc > max) max = sc;
        if (elements[i].present_from && elements[i].present_to) {
          contSum += sc;
          contN += 1;
        }
      }
      mean = Math.floor(sum / elements.length);
      contMean = contN ? Math.floor(contSum / contN) : 0;
    }
    return {
      from_path: map.from_path || "/",
      to_path: map.to_path || "/",
      continuous_count: continuous_names.length,
      element_count: elements.length,
      mean_score: mean,
      max_score: max,
      continuous_mean_score: contMean,
      continuous_names: continuous_names,
      hop_index: hopIndex || 0,
      timestamp_ms: timestampMs || 0,
    };
  }
  function keelContinuityScoreSoakNew(maxWindow) {
    let w = Number(maxWindow) || 32;
    if (w < 1) w = 1;
    if (w > 256) w = 256;
    return {
      samples: [],
      max_window: w,
      hop_count: 0,
      mean_of_means: 0,
      min_mean_score: 0,
      max_mean_score: 0,
      total_continuous_hits: 0,
      last_to_path: "",
    };
  }
  function keelRecomputeContinuityScoreSoak(soak) {
    if (!soak || !soak.samples || !soak.samples.length) {
      if (soak) {
        soak.mean_of_means = 0;
        soak.min_mean_score = 0;
        soak.max_mean_score = 0;
        soak.total_continuous_hits = 0;
      }
      return soak;
    }
    let sum = 0;
    let minM = Infinity;
    let maxM = 0;
    let hits = 0;
    for (let i = 0; i < soak.samples.length; i++) {
      const m = Number(soak.samples[i].mean_score) || 0;
      sum += m;
      if (m < minM) minM = m;
      if (m > maxM) maxM = m;
      hits += Number(soak.samples[i].continuous_count) || 0;
    }
    soak.mean_of_means = Math.floor(sum / soak.samples.length);
    soak.min_mean_score = minM === Infinity ? 0 : minM;
    soak.max_mean_score = maxM;
    soak.total_continuous_hits = hits;
    return soak;
  }
  function keelRecordContinuityScoreHop(soak, sample) {
    soak = soak || keelContinuityScoreSoakNew(32);
    if (!soak.max_window) soak.max_window = 32;
    if (!Array.isArray(soak.samples)) soak.samples = [];
    soak.hop_count = (Number(soak.hop_count) || 0) + 1;
    sample = sample || {};
    sample.hop_index = soak.hop_count - 1;
    soak.last_to_path = sample.to_path || "";
    soak.samples.push(sample);
    const maxW = soak.max_window;
    if (soak.samples.length > maxW) {
      soak.samples.splice(0, soak.samples.length - maxW);
    }
    return keelRecomputeContinuityScoreSoak(soak);
  }
  function keelContinuityScoreSoakSummary(soak) {
    soak = soak || keelContinuityScoreSoakNew(32);
    return {
      hop_count: soak.hop_count || 0,
      sample_window: (soak.samples && soak.samples.length) || 0,
      max_window: soak.max_window || 32,
      mean_of_means: soak.mean_of_means || 0,
      min_mean_score: soak.min_mean_score || 0,
      max_mean_score: soak.max_mean_score || 0,
      total_continuous_hits: soak.total_continuous_hits || 0,
      last_to_path: soak.last_to_path || "",
    };
  }
  function keelPlanContinuityAnalyticsEvent(sample, soak) {
    return {
      event: "keel.vt.continuity_hop",
      sample: sample || {},
      soak: keelContinuityScoreSoakSummary(soak),
    };
  }

  /** Multi-session continuity analytics sink (mirrors plan_continuity_analytics_sink L0). */
  function keelPlanContinuityAnalyticsSink() {
    return {
      channel_name: "keel-vt-continuity-analytics",
      storage_key: "keel.vt.continuity.soak.v1",
      max_window: 32,
      origin_id_header: "x-keel-continuity-origin",
    };
  }
  function keelContinuitySampleKey(s) {
    s = s || {};
    return String(s.from_path || "") + "|" + String(s.to_path || "") + "|" + String(s.timestamp_ms || 0) + "|" + String(s.hop_index || 0);
  }
  function keelContinuityAnalyticsMergeSoaks(local, remote) {
    local = local || keelContinuityScoreSoakNew(32);
    remote = remote || keelContinuityScoreSoakNew(32);
    let maxW = Math.max(Number(local.max_window) || 32, Number(remote.max_window) || 32);
    if (maxW < 1) maxW = 1;
    if (maxW > 256) maxW = 256;
    const map = {};
    const push = function (s) {
      if (!s) return;
      const k = keelContinuitySampleKey(s);
      const prev = map[k];
      if (!prev || Number(s.timestamp_ms || 0) >= Number(prev.timestamp_ms || 0)) map[k] = s;
    };
    (local.samples || []).forEach(push);
    (remote.samples || []).forEach(push);
    let samples = Object.keys(map).map(function (k) { return map[k]; });
    samples.sort(function (a, b) {
      const ta = Number(a.timestamp_ms || 0), tb = Number(b.timestamp_ms || 0);
      if (ta !== tb) return ta - tb;
      return Number(a.hop_index || 0) - Number(b.hop_index || 0);
    });
    if (samples.length > maxW) samples = samples.slice(samples.length - maxW);
    const soak = {
      samples: samples,
      max_window: maxW,
      hop_count: Math.max(Number(local.hop_count) || 0, Number(remote.hop_count) || 0, samples.length),
      mean_of_means: 0,
      min_mean_score: 0,
      max_mean_score: 0,
      total_continuous_hits: 0,
      last_to_path: (samples[samples.length - 1] && samples[samples.length - 1].to_path) || remote.last_to_path || local.last_to_path || "",
    };
    return keelRecomputeContinuityScoreSoak(soak);
  }
  function keelContinuityAnalyticsOriginId() {
    try {
      if (window.__keelContinuityOriginId) return window.__keelContinuityOriginId;
      const k = "keel.vt.continuity.origin";
      let id = null;
      try { id = localStorage.getItem(k); } catch (_) {}
      if (!id) {
        id = "tab-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
        try { localStorage.setItem(k, id); } catch (_) {}
      }
      window.__keelContinuityOriginId = id;
      return id;
    } catch (_) {
      return "tab-anon";
    }
  }
  function keelContinuityAnalyticsSinkBoot() {
    if (typeof window === "undefined") return null;
    if (window.__keelContinuityAnalyticsSink) return window.__keelContinuityAnalyticsSink;
    const cfg = keelPlanContinuityAnalyticsSink();
    const origin_id = keelContinuityAnalyticsOriginId();
    let transport = "local";
    let channel = null;
    // hydrate
    try {
      const raw = localStorage.getItem(cfg.storage_key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          window.__keelContinuitySoak = keelRecomputeContinuityScoreSoak(parsed);
        }
      }
    } catch (_) {}
    try {
      if (typeof BroadcastChannel === "function") {
        channel = new BroadcastChannel(cfg.channel_name);
        transport = "broadcast";
        channel.onmessage = function (ev) {
          try {
            const msg = ev && ev.data;
            if (!msg || msg.origin_id === origin_id) return;
            if (msg.kind === "request") {
              if (window.__keelContinuitySoak) {
                channel.postMessage({
                  kind: "snapshot",
                  origin_id: origin_id,
                  soak: window.__keelContinuitySoak,
                  summary: keelContinuityScoreSoakSummary(window.__keelContinuitySoak),
                });
              }
              return;
            }
            if ((msg.kind === "publish" || msg.kind === "snapshot") && msg.soak) {
              const local = window.__keelContinuitySoak || keelContinuityScoreSoakNew(cfg.max_window);
              window.__keelContinuitySoak = keelContinuityAnalyticsMergeSoaks(local, msg.soak);
              try {
                localStorage.setItem(cfg.storage_key, JSON.stringify(window.__keelContinuitySoak));
              } catch (_) {}
              const summary = keelContinuityScoreSoakSummary(window.__keelContinuitySoak);
              document.documentElement.setAttribute(
                "data-keel-vt-continuity-federation",
                JSON.stringify({
                  transport: transport,
                  origin_id: origin_id,
                  peers: "1+",
                  hop_count: summary.hop_count,
                  mean_of_means: summary.mean_of_means,
                  last_to_path: summary.last_to_path,
                })
              );
            }
          } catch (e) {
            console.warn("keel continuity federation", e);
          }
        };
        // request snapshot from peers
        try {
          channel.postMessage({ kind: "request", origin_id: origin_id });
        } catch (_) {}
      }
    } catch (e) {
      console.warn("keel continuity BC", e);
      transport = "local";
    }
    const sink = { cfg: cfg, origin_id: origin_id, transport: transport, channel: channel };
    window.__keelContinuityAnalyticsSink = sink;
    try {
      document.documentElement.setAttribute(
        "data-keel-vt-continuity-federation",
        JSON.stringify({ transport: transport, origin_id: origin_id, peers: "0", hop_count: 0 })
      );
    } catch (_) {}
    return sink;
  }
  function keelContinuityAnalyticsPublish(soak) {
    const sink = keelContinuityAnalyticsSinkBoot();
    if (!sink) return;
    soak = soak || window.__keelContinuitySoak;
    if (!soak) return;
    try {
      localStorage.setItem(sink.cfg.storage_key, JSON.stringify(soak));
    } catch (_) {}
    if (sink.channel) {
      try {
        sink.channel.postMessage({
          kind: "publish",
          origin_id: sink.origin_id,
          soak: soak,
          summary: keelContinuityScoreSoakSummary(soak),
        });
      } catch (_) {}
    }
    const summary = keelContinuityScoreSoakSummary(soak);
    try {
      document.documentElement.setAttribute(
        "data-keel-vt-continuity-federation",
        JSON.stringify({
          transport: sink.transport,
          origin_id: sink.origin_id,
          hop_count: summary.hop_count,
          mean_of_means: summary.mean_of_means,
          last_to_path: summary.last_to_path,
        })
      );
    } catch (_) {}
  }

  function keelRecordAndPublishContinuitySoak(map) {
    try {
      if (typeof window === "undefined") return null;
      if (!window.__keelContinuitySoak) {
        window.__keelContinuitySoak = keelContinuityScoreSoakNew(32);
      }
      const ts = Date.now ? Date.now() : 0;
      const hopIndex = window.__keelContinuitySoak.hop_count || 0;
      const sample = keelPlanContinuityScoreSample(map, hopIndex, ts);
      window.__keelContinuitySoak = keelRecordContinuityScoreHop(window.__keelContinuitySoak, sample);
      const summary = keelContinuityScoreSoakSummary(window.__keelContinuitySoak);
      const compact = {
        hop_count: summary.hop_count,
        mean_of_means: summary.mean_of_means,
        min_mean_score: summary.min_mean_score,
        max_mean_score: summary.max_mean_score,
        total_continuous_hits: summary.total_continuous_hits,
        last_to_path: summary.last_to_path,
        last_mean: sample.mean_score,
        last_continuous: sample.continuous_count,
      };
      document.documentElement.setAttribute("data-keel-vt-continuity-soak", JSON.stringify(compact));
      document.documentElement.setAttribute(
        "data-keel-vt-continuity-score",
        String(sample.continuous_mean_score || sample.mean_score || 0)
      );
      const ev = keelPlanContinuityAnalyticsEvent(sample, window.__keelContinuitySoak);
      try {
        document.dispatchEvent(new CustomEvent("keel:vt-continuity", { detail: ev, bubbles: true }));
      } catch (_) {}
      if (typeof window.keelOnContinuityAnalytics === "function") {
        try { window.keelOnContinuityAnalytics(ev); } catch (e) { console.warn("keelOnContinuityAnalytics", e); }
      }
      try {
        keelContinuityAnalyticsSinkBoot();
        keelContinuityAnalyticsPublish(window.__keelContinuitySoak);
      } catch (e) {
        console.warn("keel continuity publish", e);
      }
      return { sample: sample, soak: window.__keelContinuitySoak, event: ev };
    } catch (e) {
      console.warn("keel continuity soak", e);
      return null;
    }
  }
  if (typeof window !== "undefined") {
    window.keelPlanVtChoreography = keelPlanVtChoreography;
    window.keelPlanVtFlip = keelPlanVtFlip;
    window.keelPlayVtFlip = keelPlayVtFlip;
    window.keelPlayVtFlipGroup = keelPlayVtFlipGroup;
    window.keelPlanVtFlipGroup = keelPlanVtFlipGroup;
    window.keelCancelVtFlipPlay = keelCancelVtFlipPlay;
    window.keelMeasureVtFirsts = measureVtFirsts;
    window.keelCurrentDocumentPath = keelCurrentDocumentPath;
    window.keelCommitDocumentPath = keelCommitDocumentPath;
    window.keelPlanSoftNavHop = keelPlanSoftNavHop;
    window.keelPlanSharedElementContinuity = keelPlanSharedElementContinuity;
    window.keelCollectVtNames = collectVtNames;
    window.keelPlanContinuityScoreSample = keelPlanContinuityScoreSample;
    window.keelContinuityScoreSoakNew = keelContinuityScoreSoakNew;
    window.keelRecordContinuityScoreHop = keelRecordContinuityScoreHop;
    window.keelContinuityScoreSoakSummary = keelContinuityScoreSoakSummary;
    window.keelPlanContinuityAnalyticsEvent = keelPlanContinuityAnalyticsEvent;
    window.keelRecordAndPublishContinuitySoak = keelRecordAndPublishContinuitySoak;
    window.keelPlanContinuityAnalyticsSink = keelPlanContinuityAnalyticsSink;
    window.keelContinuityAnalyticsMergeSoaks = keelContinuityAnalyticsMergeSoaks;
    window.keelContinuityAnalyticsSinkBoot = keelContinuityAnalyticsSinkBoot;
    window.keelContinuityAnalyticsPublish = keelContinuityAnalyticsPublish;
  }
  function normalizePath(p) {
    if (!p) return "/";
    try { p = new URL(p, location.origin).pathname; } catch (_) {}
    p = String(p).replace(/\/+$/, "");
    return p || "/";
  }
  
  /** Soft-nav path SSOT: history.state → data-keel-path → location.pathname. */
  function keelCurrentDocumentPath() {
    try {
      if (history.state && history.state.path) {
        return normalizePath(history.state.path);
      }
    } catch (_) {}
    const attr =
      (document.documentElement && document.documentElement.getAttribute("data-keel-path")) ||
      (document.body && document.body.getAttribute("data-keel-path")) ||
      "";
    if (attr) return normalizePath(attr);
    return normalizePath(location.pathname + (location.search || ""));
  }

  /** Commit destination path as document SSOT after successful soft-nav. */
  function keelCommitDocumentPath(path) {
    const n = normalizePath(path || "/");
    try {
      document.documentElement.setAttribute("data-keel-path", n);
      if (document.body) document.body.setAttribute("data-keel-path", n);
    } catch (_) {}
    return n;
  }

  /** Pure hop planner input for choreography (prev → next). */
  function keelPlanSoftNavHop(prevPath, nextPath) {
    const prev = normalizePath(prevPath || keelCurrentDocumentPath());
    const next = normalizePath(nextPath || "/");
    return { prev_path: prev, next_path: next };
  }

  function fetchPathFor(path) {
    if (path === "/") return "/index.html";
    return path.endsWith("/") ? path + "index.html" : path + "/index.html";
  }
  function isInternalPath(href) {
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
    if (href.startsWith("http://") || href.startsWith("https://")) {
      try { return new URL(href).origin === location.origin; } catch (_) { return false; }
    }
    return href.startsWith("/");
  }
  function markActiveNav() {
    const path = normalizePath(location.pathname);
    // Closed surface tokens: nav-link | nav-link-active (no product class kit).
    document.querySelectorAll("[data-keel-surface='nav-link'], [data-keel-surface='nav-link-active']").forEach((a) => {
      const href = a.getAttribute("href") || "";
      if (!href.startsWith("/")) return;
      const on = normalizePath(href) === path;
      a.setAttribute("data-keel-surface", on ? "nav-link-active" : "nav-link");
      a.classList.remove("is-active");
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  /** W-A11Y-1 lite: polite route change announcement for soft-nav. */
  function ensureRouteLive() {
    let el = document.getElementById("keel-route-live");
    if (el) return el;
    el = document.createElement("div");
    el.id = "keel-route-live";
    el.setAttribute("aria-live", "polite");
    el.setAttribute("aria-atomic", "true");
    el.setAttribute("role", "status");
    // Visually hidden; still exposed to ATTs.
    el.style.cssText = "position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;";
    document.body.appendChild(el);
    return el;
  }
  function announceRoute(doc, path) {
    try {
      const live = ensureRouteLive();
      const h = document.querySelector("#keel-outlet h1, #keel-outlet h2");
      const title = (doc && doc.title) || document.title || "";
      const heading = h ? (h.textContent || "").trim() : "";
      const label = heading || title || path || "Page";
      // Clear then set so repeated navigations re-announce.
      live.textContent = "";
      void live.offsetWidth;
      live.textContent = label;
    } catch (_) { /* a11y assist is best-effort */ }
  }

  const cache = new Map();
  const inflight = new Map();
  /** Parsed Document cache for predictive prerender / instant soft-nav. */
  const docCache = new Map();
  let busy = false;

  function loadHtml(path) {
    const key = normalizePath(path);
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    if (inflight.has(key)) return inflight.get(key);
    const p = fetch(fetchPathFor(key), {
      headers: { Accept: "text/html" },
      credentials: "same-origin",
    })
      .then((res) => {
        if (!res.ok) throw new Error("nav " + res.status);
        return res.text();
      })
      .then((html) => {
        cache.set(key, html);
        inflight.delete(key);
        return html;
      })
      .catch((e) => {
        inflight.delete(key);
        throw e;
      });
    inflight.set(key, p);
    return p;
  }

  function prefetch(href) {
    if (!isInternalPath(href)) return;
    let url;
    try { url = new URL(href, location.origin); } catch (_) { return; }
    if (url.origin !== location.origin) return;
    const path = normalizePath(url.pathname);
    if (path === normalizePath(location.pathname)) return;
    if (cache.has(path) || inflight.has(path)) return;
    loadHtml(path).catch(function () { /* prefetch is best-effort */ });
  }

  /** Resolve HTML then parse once; reuse Document for soft-nav + prerender. */
  function loadDoc(path) {
    const key = normalizePath(path);
    if (docCache.has(key)) return Promise.resolve(docCache.get(key));
    return loadHtml(key).then(function (html) {
      if (docCache.has(key)) return docCache.get(key);
      const doc = new DOMParser().parseFromString(html, "text/html");
      docCache.set(key, doc);
      return doc;
    });
  }

  /**
   * W-NAV predictive prerender: warm parsed Document (beyond raw HTML prefetch).
   * Opt-out per-link: data-keel-prerender="off". Host may also honor Speculation Rules.
   */
  function prerender(href) {
    if (!isInternalPath(href)) return;
    let url;
    try { url = new URL(href, location.origin); } catch (_) { return; }
    if (url.origin !== location.origin) return;
    const path = normalizePath(url.pathname);
    if (path === normalizePath(location.pathname)) return;
    if (docCache.has(path)) {
      try {
        document.dispatchEvent(
          new CustomEvent("keel:prerender", { detail: { href: href || "", path: path, ready: true, cached: true } })
        );
      } catch (_) {}
      return;
    }
    loadDoc(path)
      .then(function () {
        try {
          document.dispatchEvent(
            new CustomEvent("keel:prerender", { detail: { href: href || "", path: path, ready: true, cached: false } })
          );
        } catch (_) {}
      })
      .catch(function () { /* prerender is best-effort */ });
  }

  /** Idle predictive prerender of declared paths + visible nav-links. */
  /**
   * Cross-doc scrap plan (pure mirror of plan_cross_doc_scrap).
   * Returns { current_path, budget, candidates:[{path,score,source}] }
   */
  function keelPlanCrossDocScrap(input) {
    const inp = input || {};
    const budget = Math.max(0, Number(inp.budget) || 6);
    const current = (function (p) {
      p = String(p || "/");
      if (!p.startsWith("/")) p = "/" + p;
      if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
      return p || "/";
    })(inp.current_path || (typeof location !== "undefined" ? location.pathname : "/"));
    const base = { nav: 100, prerender_attr: 90, sitemap: 50, outlink: 40, json_ld: 30 };
    const best = {};
    function norm(p) {
      p = String(p || "").trim();
      if (!p || p.charAt(0) === "#" || p.indexOf("mailto:") === 0 || p.indexOf("javascript:") === 0) return null;
      if (p.indexOf("http://") === 0 || p.indexOf("https://") === 0) {
        try {
          const u = new URL(p);
          p = u.pathname || "/";
        } catch (_) {
          return null;
        }
      }
      if (!p.startsWith("/")) p = "/" + p;
      p = p.split("?")[0].split("#")[0];
      if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
      return p || "/";
    }
    function consider(raw, source, bonus) {
      const path = norm(raw);
      if (!path || path === current) return;
      const score = (base[source] || 0) + (bonus || 0);
      if (!best[path] || score > best[path].score) {
        best[path] = { path, score, source };
      }
    }
    (inp.nav_hrefs || []).forEach(function (h, i) {
      consider(h, "nav", Math.max(0, 20 - i));
    });
    (inp.prerender_paths || []).forEach(function (h, i) {
      consider(h, "prerender_attr", Math.max(0, 15 - i));
    });
    (inp.sitemap_paths || []).forEach(function (h) {
      consider(h, "sitemap", 0);
    });
    (inp.outlinks || []).forEach(function (h) {
      consider(h, "outlink", 0);
    });
    (inp.json_ld_paths || []).forEach(function (h) {
      consider(h, "json_ld", 0);
    });
    const candidates = Object.keys(best)
      .map(function (k) {
        return best[k];
      })
      .sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.path < b.path ? -1 : 1;
      });
    return {
      current_path: current,
      budget: budget,
      candidates: budget ? candidates.slice(0, budget) : [],
    };
  }
  if (typeof window !== "undefined") window.keelPlanCrossDocScrap = keelPlanCrossDocScrap;

  /** CMS content graph helpers (mirror ContentGraph pure APIs). */
  function keelContentGraphFromJson(json) {
    let g = json;
    if (typeof json === "string") {
      try {
        g = JSON.parse(json);
      } catch (e) {
        throw new Error("content graph: bad json");
      }
    }
    const nodes = (g && g.nodes) || [];
    return {
      nodes: nodes,
      paths() {
        return nodes
          .map((n) => {
            let p = String((n && n.path) || "/");
            if (!p.startsWith("/")) p = "/" + p;
            if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
            return p || "/";
          })
          .filter(Boolean);
      },
      sitemapLocs(origin) {
        const base = String(origin || "").replace(/\/$/, "");
        return this.paths().map((p) => (p === "/" ? base + "/" : base + p));
      },
      jsonLdItemList(name) {
        const items = nodes.map((n, i) => {
          const typ =
            n.kind === "article" ? "Article" : n.kind === "collection" ? "CollectionPage" : "WebPage";
          return {
            "@type": "ListItem",
            position: i + 1,
            item: { "@type": typ, name: n.title || n.id || "", url: n.path || "/" },
          };
        });
        return {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: name || "Site",
          itemListElement: items,
        };
      },
      planScrap(current, budget) {
        const paths = this.paths();
        return keelPlanCrossDocScrap({
          current_path: current || "/",
          budget: budget || 6,
          sitemap_paths: paths,
          nav_hrefs: [],
          prerender_paths: [],
          outlinks: [],
          json_ld_paths: [],
        });
      },
    };
  }

  function keelParseRobotsTxt(txt) {
    const rules = { allow: [], disallow: [], sitemap: null, crawl_delay_ms: null };
    let inStar = true;
    String(txt || "")
      .split(/\r?\n/)
      .forEach((raw) => {
        let line = String(raw || "").split("#")[0].trim();
        if (!line) return;
        const lower = line.toLowerCase();
        if (lower.indexOf("user-agent:") === 0) {
          inStar = line.slice(11).trim() === "*";
          return;
        }
        if (lower.indexOf("sitemap:") === 0) {
          rules.sitemap = line.slice(8).trim() || null;
          return;
        }
        if (lower.indexOf("crawl-delay:") === 0) {
          const sec = parseInt(line.slice(12).trim(), 10);
          if (!isNaN(sec)) rules.crawl_delay_ms = sec * 1000;
          return;
        }
        if (!inStar) return;
        if (lower.indexOf("allow:") === 0) {
          const p = line.slice(6).trim();
          if (p) rules.allow.push(p);
        } else if (lower.indexOf("disallow:") === 0) {
          const p = line.slice(9).trim();
          if (p) rules.disallow.push(p);
        }
      });
    return rules;
  }

  function keelRobotsPathAllowed(rules, path) {
    rules = rules || {};
    path = String(path || "/");
    if (!path.startsWith("/")) path = "/" + path;
    function matchLen(rule) {
      rule = String(rule || "");
      if (rule === "/") return 1;
      if (path === rule || path.indexOf(rule) === 0) return rule.length;
      return 0;
    }
    let bestA = 0;
    let bestD = 0;
    (rules.allow || []).forEach((a) => {
      bestA = Math.max(bestA, matchLen(a));
    });
    (rules.disallow || []).forEach((d) => {
      bestD = Math.max(bestD, matchLen(d));
    });
    if (!bestA && !bestD) return true;
    if (bestA && !bestD) return true;
    if (!bestA && bestD) return false;
    return bestA >= bestD;
  }

  function keelPlanRobotsBudgetedScrap(plan, rules) {
    plan = plan || { candidates: [], budget: 0, current_path: "/" };
    const cands = (plan.candidates || []).filter((c) => keelRobotsPathAllowed(rules, c.path));
    const budget = Math.max(0, Number(plan.budget) || 0);
    return {
      current_path: plan.current_path || "/",
      budget: budget,
      candidates: budget > 0 ? cands.slice(0, budget) : [],
    };
  }


  /** Multi-origin crawl federation plan (mirrors plan_multi_origin_crawl_federation L0). */
  
  /** Multi-origin crawl host soak plan (mirrors plan_multi_origin_crawl_host_soak L0). */
  function keelPlanMultiOriginCrawlHostSoak(seeds, globalBudget, maxLatencyMs, requireRobotsOk) {
    globalBudget = Math.max(0, Number(globalBudget) || 0);
    maxLatencyMs = Math.max(0, Number(maxLatencyMs) || 5000);
    requireRobotsOk = requireRobotsOk !== false;
    const federation =
      typeof keelPlanMultiOriginCrawlFederation === "function"
        ? keelPlanMultiOriginCrawlFederation(seeds, globalBudget)
        : { grants: [], granted: 0, origin_count: 0, residual: "live_crawl_host_execution" };
    return {
      federation: federation,
      max_latency_ms: maxLatencyMs || 5000,
      require_robots_ok: !!requireRobotsOk,
      min_grant_success_ratio: 100,
      note: "host executes federation grants (fetch/HEAD); engine evaluates probes only",
      residual: "live_production_crawl_network_evidence",
    };
  }

  function keelRunMultiOriginCrawlHostSoakMock(plan, allPass) {
    plan = plan || keelPlanMultiOriginCrawlHostSoak([], 0, 1000, true);
    const grants = (plan.federation && plan.federation.grants) || [];
    const byOrigin = {};
    grants.forEach(function (g) {
      byOrigin[g.origin] = (byOrigin[g.origin] || 0) + 1;
    });
    const origin_results = Object.keys(byOrigin).sort().map(function (origin) {
      const n = byOrigin[origin];
      const pass = !!allPass;
      return {
        origin: origin,
        pass: pass,
        grants_fetched: pass ? n : 0,
        grants_failed: pass ? 0 : n,
        note: pass ? "crawl host soak PASS for origin" : "fail mock",
      };
    });
    const pass = origin_results.length > 0 && origin_results.every(function (r) { return r.pass; });
    return {
      pass: pass,
      origin_results: origin_results,
      grants_planned: grants.length,
      note: pass ? "multi-origin crawl host soak PASS" : "multi-origin crawl host soak FAIL — see origin_results",
    };
  }

  function keelPlanMultiOriginCrawlFederation(seeds, globalBudget) {
    globalBudget = Math.max(0, Number(globalBudget) || 0);
    seeds = seeds || [];
    function normPath(p) {
      p = String(p || "/");
      if (!p.startsWith("/")) p = "/" + p;
      if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
      return p || "/";
    }
    function pathForOrigin(origin, raw) {
      raw = String(raw || "").trim();
      if (raw.indexOf("http://") === 0 || raw.indexOf("https://") === 0) {
        try {
          const u = new URL(raw);
          if (u.origin !== origin) return null;
          return normPath(u.pathname || "/");
        } catch (e) {
          return null;
        }
      }
      return normPath(raw);
    }
    const queues = [];
    let rejectedRobots = 0;
    seeds.forEach(function (seed) {
      const origin = String((seed && seed.origin) || "").replace(/\/$/, "");
      if (!origin) return;
      const rules = keelParseRobotsTxt((seed && seed.robots_txt) || "");
      const delay = rules.crawl_delay_ms || 0;
      const seen = {};
      const q = [];
      (seed.paths || []).forEach(function (raw, i) {
        const path = pathForOrigin(origin, raw);
        if (!path || seen[path]) return;
        seen[path] = 1;
        if (!keelRobotsPathAllowed(rules, path)) {
          rejectedRobots++;
          return;
        }
        q.push({
          origin: origin,
          path: path,
          score: Math.max(0, 100 - i),
          crawl_delay_ms: delay,
        });
      });
      q.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
      });
      queues.push({ q: q, weight: Math.max(1, Number(seed.weight) || 1) });
    });
    const grants = [];
    let order = 0;
    let progress = true;
    while (grants.length < globalBudget && progress) {
      progress = false;
      for (let qi = 0; qi < queues.length; qi++) {
        const w = queues[qi].weight;
        for (let k = 0; k < w; k++) {
          if (grants.length >= globalBudget) break;
          if (queues[qi].q.length === 0) break;
          const c = queues[qi].q.shift();
          grants.push({
            origin: c.origin,
            path: c.path,
            score: c.score,
            crawl_delay_ms: c.crawl_delay_ms,
            order: order++,
          });
          progress = true;
        }
      }
    }
    return {
      grants: grants,
      origin_count: queues.length,
      global_budget: globalBudget,
      granted: grants.length,
      rejected_robots: rejectedRobots,
      residual: "live_network_crawl_host",
    };
  }

  function keelPlanOffsiteDiscovery(hrefs, budget) {
    budget = Math.max(0, Number(budget) || 0);
    const seen = {};
    const origins = [];
    (hrefs || []).forEach((h) => {
      h = String(h || "").trim();
      if (h.indexOf("http://") !== 0 && h.indexOf("https://") !== 0) return;
      try {
        const u = new URL(h);
        const origin = u.origin;
        if (!seen[origin]) {
          seen[origin] = 1;
          origins.push(origin);
        }
      } catch (_) {}
    });
    return {
      origins: budget > 0 ? origins.slice(0, budget) : [],
      budget: budget,
    };
  }

  if (typeof window !== "undefined") {
    window.keelContentGraphFromJson = keelContentGraphFromJson;

  function keelApplyCmsWebhook(graphJson, eventJson) {
    let g;
    try {
      g =
        typeof graphJson === "string"
          ? JSON.parse(graphJson || '{"nodes":[]}')
          : graphJson || { nodes: [] };
    } catch (e) {
      throw new Error("cms webhook graph: bad json");
    }
    if (!Array.isArray(g.nodes)) g.nodes = [];
    let ev;
    try {
      ev = typeof eventJson === "string" ? JSON.parse(eventJson) : eventJson;
    } catch (e) {
      throw new Error("cms webhook event: bad json");
    }
    const action = (ev && ev.action) || "upsert";
    function norm(p) {
      p = String(p || "/");
      if (!p.startsWith("/")) p = "/" + p;
      if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
      return p || "/";
    }
    let changed = false;
    let path = "/";
    let draft = false;
    if (action === "upsert") {
      let node = ev.node || {};
      if (ev.draft) node.draft = true;
      if (ev.revision) node.revision = ev.revision;
      path = norm(node.path || "/");
      node.path = path;
      draft = !!node.draft;
      const i = g.nodes.findIndex(
        (n) => n.id === node.id || norm(n.path) === path
      );
      if (i >= 0) g.nodes[i] = Object.assign({}, g.nodes[i], node);
      else g.nodes.push(node);
      changed = true;
    } else if (action === "delete") {
      path = norm((ev.path || (ev.node && ev.node.path) || "/"));
      const id = ev.id || (ev.node && ev.node.id);
      const before = g.nodes.length;
      g.nodes = g.nodes.filter((n) => !(norm(n.path) === path || (id && n.id === id)));
      changed = g.nodes.length !== before;
    } else if (action === "publish" || action === "unpublish") {
      path = norm((ev.path || (ev.node && ev.node.path) || "/"));
      const wantDraft = action === "unpublish";
      g.nodes.forEach((n) => {
        if (norm(n.path) === path) {
          if (!!n.draft !== wantDraft) {
            n.draft = wantDraft;
            changed = true;
          }
          if (ev.revision) n.revision = ev.revision;
        }
      });
      draft = wantDraft;
    }
    return {
      graph: g,
      report: {
        action: action,
        path: path,
        changed: changed,
        draft: draft,
        nodes: g.nodes.length,
      },
      json: JSON.stringify(g),
    };
  }

  function keelContentGraphPublished(graphJson) {
    const g =
      typeof graphJson === "string" ? JSON.parse(graphJson || '{"nodes":[]}') : graphJson || {};
    const nodes = (g.nodes || []).filter((n) => !n.draft);
    return { nodes: nodes };
  }

  function keelPlanCmsDraftPreview(graphJson, path) {
    const g =
      typeof graphJson === "string" ? JSON.parse(graphJson || '{"nodes":[]}') : graphJson || {};
    path = String(path || "/");
    if (!path.startsWith("/")) path = "/" + path;
    if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
    return (g.nodes || []).find((n) => n.draft && String(n.path || "") === path) || null;
  }

  if (typeof window !== "undefined") {
    window.keelApplyCmsWebhook = keelApplyCmsWebhook;
    window.keelContentGraphPublished = keelContentGraphPublished;
    window.keelPlanCmsDraftPreview = keelPlanCmsDraftPreview;
  }

    window.keelParseRobotsTxt = keelParseRobotsTxt;
    window.keelRobotsPathAllowed = keelRobotsPathAllowed;
    window.keelPlanRobotsBudgetedScrap = keelPlanRobotsBudgetedScrap;
    window.keelPlanOffsiteDiscovery = keelPlanOffsiteDiscovery;
    window.keelPlanMultiOriginCrawlFederation = keelPlanMultiOriginCrawlFederation;
    window.keelPlanMultiOriginCrawlHostSoak = keelPlanMultiOriginCrawlHostSoak;
    window.keelRunMultiOriginCrawlHostSoakMock = keelRunMultiOriginCrawlHostSoakMock;
  }


  /** Idle cross-doc scrap: plan + prerender top candidates (beyond declared nav). */
  function scheduleCrossDocScrap() {
    const run = function () {
      const nav = [];
      document
        .querySelectorAll(
          'a[href][data-keel-surface="nav-link"], a[href][data-keel-surface="nav-link-active"]'
        )
        .forEach(function (a) {
          nav.push(a.getAttribute("href") || "");
        });
      const root = document.getElementById("keel-static-root");
      const prerenderAttr =
        (root && root.getAttribute("data-keel-prerender-paths")) ||
        (document.body && document.body.getAttribute("data-keel-prerender-paths")) ||
        "";
      const prerender_paths = String(prerenderAttr)
        .split(",")
        .map(function (s) {
          return s.trim();
        })
        .filter(Boolean);
      const outlinks = [];
      document.querySelectorAll("a[href]").forEach(function (a) {
        const href = a.getAttribute("href") || "";
        if (isInternalPath(href)) outlinks.push(href);
      });
      const plan = keelPlanCrossDocScrap({
        current_path: location.pathname,
        nav_hrefs: nav,
        prerender_paths: prerender_paths,
        outlinks: outlinks,
        budget: 6,
      });
      try {
        document.documentElement.setAttribute(
          "data-keel-cross-doc-scrap-plan",
          JSON.stringify(plan)
        );
        const demoGraph = {
          nodes: [
            { id: "home", path: "/", title: "Home", summary: "", kind: "page" },
            { id: "docs", path: "/docs", title: "Docs", summary: "", kind: "page", parent_id: "home" },
          ],
        };
        const cg = keelContentGraphFromJson(demoGraph);
        document.documentElement.setAttribute(
          "data-keel-content-graph",
          String(cg.paths().length)
        );
        const wh = keelApplyCmsWebhook(
          { nodes: demoGraph.nodes.slice() },
          {
            action: "upsert",
            draft: true,
            node: {
              id: "draft1",
              path: "/blog/wip",
              title: "WIP",
              summary: "",
              kind: "article",
              draft: true,
            },
          }
        );
        document.documentElement.setAttribute(
          "data-keel-cms-webhook",
          wh.report.action + ":" + (wh.report.draft ? "draft" : "pub")
        );
        const prev = keelPlanCmsDraftPreview(wh.graph, "/blog/wip");
        document.documentElement.setAttribute(
          "data-keel-cms-draft-preview",
          prev ? prev.path : "none"
        );
        const robots = keelParseRobotsTxt("User-agent: *\nAllow: /\nDisallow: /admin\n");
        const filtered = keelPlanRobotsBudgetedScrap(plan, robots);
        document.documentElement.setAttribute(
          "data-keel-robots-budget",
          String((filtered.candidates || []).length)
        );
        const off = keelPlanOffsiteDiscovery(
          ["https://cdn.example/x", "https://api.example/y", "/local"],
          2
        );
        document.documentElement.setAttribute(
          "data-keel-offsite-discovery",
          (off.origins || []).join(",")
        );
      } catch (_) {}
      for (let i = 0; i < plan.candidates.length; i++) {
        prerender(plan.candidates[i].path);
      }
    };
    if (typeof window.requestIdleCallback === "function") {
      try {
        window.requestIdleCallback(run, { timeout: 4000 });
        return;
      } catch (_) {}
    }
    setTimeout(run, 120);
  }

  function schedulePredictivePrerender() {
    const run = function () {
      const paths = [];
      const seen = {};
      function add(p) {
        const n = normalizePath(p);
        if (!n || seen[n] || n === normalizePath(location.pathname)) return;
        seen[n] = true;
        paths.push(n);
      }
      const root = document.getElementById("keel-static-root");
      const attr =
        (root && root.getAttribute("data-keel-prerender-paths")) ||
        (document.body && document.body.getAttribute("data-keel-prerender-paths")) ||
        "";
      String(attr)
        .split(",")
        .map(function (s) { return s.trim(); })
        .filter(Boolean)
        .forEach(add);
      const links = document.querySelectorAll(
        'a[href][data-keel-surface="nav-link"], a[href][data-keel-surface="nav-link-active"], a[href][data-keel-prerender="1"]'
      );
      for (let i = 0; i < links.length; i++) {
        const a = links[i];
        if (a.getAttribute("data-keel-prerender") === "off") continue;
        if (a.getAttribute("data-keel-prefetch") === "off") continue;
        const href = a.getAttribute("href");
        if (isInternalPath(href)) add(href);
      }
      // Cap idle work — predictive, not exhaustive crawl.
      for (let i = 0; i < paths.length && i < 6; i++) {
        prerender(paths[i]);
      }
    };
    if (typeof window.requestIdleCallback === "function") {
      try {
        window.requestIdleCallback(run, { timeout: 2500 });
        return;
      } catch (_) {}
    }
    setTimeout(run, 50);
  }

  function upsertMeta(selector, attrName, attrValue, content) {
    let el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attrName, attrValue);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content || "");
  }

  /** Soft-nav head IR (W-HEAD-1): title + SEO/social meta from fetched multipage document. */
  function applyHeadFrom(doc) {
    if (doc.title) document.title = doc.title;
    const named = ["description", "robots", "theme-color", "twitter:card", "twitter:image"];
    for (let i = 0; i < named.length; i++) {
      const name = named[i];
      const el = doc.querySelector('meta[name="' + name + '"]');
      if (el) {
        upsertMeta('meta[name="' + name + '"]', "name", name, el.getAttribute("content") || "");
      }
    }
    const props = ["og:title", "og:description", "og:url", "og:image", "og:site_name", "og:type"];
    for (let j = 0; j < props.length; j++) {
      const prop = props[j];
      const el = doc.querySelector('meta[property="' + prop + '"]');
      if (el) {
        upsertMeta('meta[property="' + prop + '"]', "property", prop, el.getAttribute("content") || "");
      }
    }
    const nextCanon = doc.querySelector('link[rel="canonical"]');
    if (nextCanon) {
      let cur = document.head.querySelector('link[rel="canonical"]');
      if (!cur) {
        cur = document.createElement("link");
        cur.setAttribute("rel", "canonical");
        document.head.appendChild(cur);
      }
      cur.setAttribute("href", nextCanon.getAttribute("href") || "");
    }
  }

  /** Swap one outlet node (preserve id/surface; replace children). */

  /**
   * W-NAV-4: assign stable view-transition-name per outlet id (primary + nested).
   * Prefer data-keel-vt from Dom IR; fall back to sanitized id.
   */
  function vtNameForOutlet(el) {
    if (!el) return "";
    const fromAttr = el.getAttribute("data-keel-vt");
    if (fromAttr) return fromAttr;
    const id = el.id || "";
    if (!id) return "";
    return "keel-" + String(id).replace(/[^a-zA-Z0-9_-]+/g, "-");
  }
  function ensureOutletViewTransitionNames(root) {
    // W-NAV shared elements: also name [data-keel-shared-vt] / surface shared-vt-* / any data-keel-vt.
    ensureViewTransitionNames(root);
  }
  function ensureViewTransitionNames(root) {
    const scope = root || document;
    const nodes = scope.querySelectorAll
      ? scope.querySelectorAll(
          '[data-keel-outlet], [data-keel-surface="outlet"], #keel-outlet, [data-keel-shared-vt], [data-keel-surface^="shared-vt-"], [data-keel-vt]'
        )
      : [];
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      let name = vtNameForOutlet(el);
      if (!name) {
        const surf = el.getAttribute("data-keel-surface") || "";
        if (surf.indexOf("shared-vt-") === 0) {
          const token = surf.slice("shared-vt-".length) || "share";
          name = "keel-" + String(token).replace(/[^a-zA-Z0-9_-]+/g, "-");
        }
      }
      if (!name) continue;
      try {
        el.style.viewTransitionName = name;
      } catch (_) {
        /* older engines */
      }
      if (!el.getAttribute("data-keel-vt")) el.setAttribute("data-keel-vt", name);
      // Geometric morph opt-in for shared elements / outlets (CSS targets data attr + names).
      if (!el.getAttribute("data-keel-vt-morph")) {
        el.setAttribute("data-keel-vt-morph", "geometry");
      }
    }
  }

  /** W-NAV outlet morph plan (mirrors plan_soft_nav_outlet_morph). */
  function keelPlanSoftNavOutletMorph(mode) {
    var m = String(mode || "morph").toLowerCase();
    if (m === "replace" || m === "innerhtml") m = "wipe";
    if (m !== "wipe" && m !== "auto" && m !== "morph") m = "morph";
    return {
      mode: m,
      preserve_focus: true,
      preserve_scroll: true,
      id_attr: "data-keel-id",
      min_keyed_ratio: 40,
      residual:
        m === "wipe"
          ? "wipe discards focus/selection; prefer morph for Solid-class shell"
          : "morph L0 by stable ids; residual full DomPatch app-shell SSOT for interactive islands",
    };
  }

  function keelSoftNavMorphPolicy() {
    var forced =
      (document.documentElement && document.documentElement.getAttribute("data-keel-soft-nav-morph")) ||
      (document.body && document.body.getAttribute("data-keel-soft-nav-morph")) ||
      "";
    if (forced) return keelPlanSoftNavOutletMorph(forced);
    return keelPlanSoftNavOutletMorph("morph");
  }

  function keelCssEscape(s) {
    if (typeof CSS !== "undefined" && CSS.escape) return CSS.escape(String(s));
    return String(s).replace(/[^a-zA-Z0-9_-]/g, "\\$&");
  }

  function keelNodeStableKey(el, idAttr) {
    if (!el || el.nodeType !== 1) return null;
    var k = el.getAttribute && el.getAttribute(idAttr || "data-keel-id");
    if (k) return String(k);
    if (el.id) return "id:" + el.id;
    return null;
  }

  function keelKeyedChildRatio(parent, idAttr) {
    if (!parent || !parent.children || !parent.children.length) return 100;
    var n = parent.children.length;
    var keyed = 0;
    for (var i = 0; i < n; i++) {
      if (keelNodeStableKey(parent.children[i], idAttr)) keyed++;
    }
    return Math.round((keyed * 100) / n);
  }

  function keelCopyAttrs(fromEl, toEl) {
    if (!fromEl || !toEl) return;
    // Apply destination attributes onto live node (preserve node identity).
    var skip = { id: 1 };
    // Remove attrs missing on destination (except id if both keyed).
    if (fromEl.attributes) {
      var remove = [];
      for (var i = 0; i < fromEl.attributes.length; i++) {
        var a = fromEl.attributes[i];
        if (!a || !a.name) continue;
        if (skip[a.name]) continue;
        if (!toEl.hasAttribute(a.name)) remove.push(a.name);
      }
      for (var r = 0; r < remove.length; r++) fromEl.removeAttribute(remove[r]);
    }
    if (toEl.attributes) {
      for (var j = 0; j < toEl.attributes.length; j++) {
        var b = toEl.attributes[j];
        if (!b || !b.name) continue;
        if (skip[b.name]) continue;
        try {
          fromEl.setAttribute(b.name, b.value);
        } catch (_) {}
      }
    }
  }

  function morphOutletByStableIds(liveRoot, nextRoot, plan) {
    plan = plan || keelSoftNavMorphPolicy();
    var idAttr = plan.id_attr || "data-keel-id";
    function morphNode(live, next) {
      if (!live || !next) return;
      if (live.nodeType === 3 && next.nodeType === 3) {
        if (live.textContent !== next.textContent) live.textContent = next.textContent;
        return;
      }
      if (live.nodeType !== 1 || next.nodeType !== 1) {
        try {
          live.replaceWith(document.importNode(next, true));
        } catch (_) {}
        return;
      }
      // Tag mismatch → replace.
      if (String(live.tagName).toLowerCase() !== String(next.tagName).toLowerCase()) {
        var repl = document.importNode(next, true);
        live.replaceWith(repl);
        return;
      }
      keelCopyAttrs(live, next);
      // Text-only element (no element children): sync text.
      if (!next.children.length) {
        if (live.textContent !== next.textContent) live.textContent = next.textContent;
        return;
      }
      morphChildren(live, next);
    }
    function morphChildren(liveParent, nextParent) {
      var ratio = keelKeyedChildRatio(nextParent, idAttr);
      var minR = Number(plan.min_keyed_ratio) || 40;
      if (ratio < minR) {
        // Insufficient keys → surgical residual: wipe children only under this parent.
        liveParent.innerHTML = nextParent.innerHTML;
        return;
      }
      var liveMap = Object.create(null);
      var liveKids = Array.prototype.slice.call(liveParent.children || []);
      for (var i = 0; i < liveKids.length; i++) {
        var lk = keelNodeStableKey(liveKids[i], idAttr);
        if (lk) liveMap[lk] = liveKids[i];
      }
      var nextKids = Array.prototype.slice.call(nextParent.children || []);
      var used = Object.create(null);
      var ordered = [];
      for (var j = 0; j < nextKids.length; j++) {
        var nk = nextKids[j];
        var key = keelNodeStableKey(nk, idAttr);
        if (key && liveMap[key]) {
          var live = liveMap[key];
          morphNode(live, nk);
          ordered.push(live);
          used[key] = 1;
        } else {
          ordered.push(document.importNode(nk, true));
        }
      }
      // Remove unused keyed live children.
      for (var u = 0; u < liveKids.length; u++) {
        var dead = liveKids[u];
        var dk = keelNodeStableKey(dead, idAttr);
        if (dk && used[dk]) continue;
        if (dk && !used[dk]) {
          try {
            dead.remove();
          } catch (_) {}
          continue;
        }
        // Unkeyed live leftovers: drop (destination order wins).
        if (!dk) {
          try {
            dead.remove();
          } catch (_) {}
        }
      }
      for (var o = 0; o < ordered.length; o++) {
        liveParent.appendChild(ordered[o]);
      }
    }
    morphChildren(liveRoot, nextRoot);
    return { mode: "morph", keyed_ratio: keelKeyedChildRatio(nextRoot, idAttr) };
  }

  function captureOutletFocus(root) {
    var ae = document.activeElement;
    if (!ae || !root || !root.contains(ae)) return null;
    return {
      key: keelNodeStableKey(ae, "data-keel-id"),
      id: ae.id || null,
      tag: ae.tagName || null,
      selStart: typeof ae.selectionStart === "number" ? ae.selectionStart : null,
      selEnd: typeof ae.selectionEnd === "number" ? ae.selectionEnd : null,
    };
  }

  function restoreOutletFocus(root, snap) {
    if (!root || !snap) return false;
    var el = null;
    if (snap.key) {
      if (String(snap.key).indexOf("id:") === 0) {
        el = document.getElementById(String(snap.key).slice(3));
      } else {
        el = root.querySelector('[data-keel-id="' + keelCssEscape(String(snap.key)) + '"]');
      }
    }
    if (!el && snap.id) el = document.getElementById(snap.id) || root.querySelector("#" + keelCssEscape(snap.id));
    if (!el) return false;
    try {
      el.focus({ preventScroll: true });
      if (
        snap.selStart != null &&
        snap.selEnd != null &&
        typeof el.setSelectionRange === "function"
      ) {
        try {
          el.setSelectionRange(snap.selStart, snap.selEnd);
        } catch (_) {}
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function captureOutletScroll(root) {
    if (!root) return [];
    var out = [];
    var nodes = root.querySelectorAll("[data-keel-scroll-preserve], [data-keel-surface='panel'], main, section");
    for (var i = 0; i < nodes.length && out.length < 12; i++) {
      var n = nodes[i];
      if (!n || (n.scrollTop <= 0 && n.scrollLeft <= 0)) continue;
      var key = keelNodeStableKey(n, "data-keel-id") || (n.id ? "id:" + n.id : null);
      if (!key) continue;
      out.push({ key: key, top: n.scrollTop || 0, left: n.scrollLeft || 0 });
    }
    return out;
  }

  function restoreOutletScroll(root, snaps) {
    if (!root || !snaps || !snaps.length) return;
    for (var i = 0; i < snaps.length; i++) {
      var s = snaps[i];
      var el = null;
      if (String(s.key).indexOf("id:") === 0) el = document.getElementById(String(s.key).slice(3));
      else el = root.querySelector('[data-keel-id="' + keelCssEscape(String(s.key)) + '"]');
      if (!el) continue;
      try {
        el.scrollTop = s.top || 0;
        el.scrollLeft = s.left || 0;
      } catch (_) {}
    }
  }

  function swapOneOutlet(curOut, next, path) {
    if (!curOut || !next) return;
    var plan = keelSoftNavMorphPolicy();
    var focusSnap = plan.preserve_focus ? captureOutletFocus(curOut) : null;
    var scrollSnap = plan.preserve_scroll ? captureOutletScroll(curOut) : [];
    var mode = plan.mode;
    if (mode === "auto") {
      var ratio = keelKeyedChildRatio(next, plan.id_attr || "data-keel-id");
      mode = ratio >= (plan.min_keyed_ratio || 40) ? "morph" : "wipe";
    }
    var report = { mode: mode };
    if (mode === "morph") {
      try {
        report = morphOutletByStableIds(curOut, next, plan) || report;
        report.mode = "morph";
      } catch (e) {
        console.warn("keel soft-nav morph fallback wipe", e);
        curOut.innerHTML = next.innerHTML;
        report = { mode: "wipe", reason: "morph_error" };
      }
    } else {
      curOut.innerHTML = next.innerHTML;
      report = { mode: "wipe" };
    }
    curOut.setAttribute("data-keel-path", next.getAttribute("data-keel-path") || path);
    curOut.setAttribute("data-keel-soft-nav-swap", report.mode || mode);
    if (report.keyed_ratio != null) {
      curOut.setAttribute("data-keel-soft-nav-keyed-ratio", String(report.keyed_ratio));
    }
    if (plan.preserve_scroll) restoreOutletScroll(curOut, scrollSnap);
    if (plan.preserve_focus) restoreOutletFocus(curOut, focusSnap);
    curOut.classList.remove("is-route-enter");
    void curOut.offsetWidth;
    curOut.classList.add("is-route-enter");
    try {
      document.documentElement.setAttribute("data-keel-soft-nav-swap", report.mode || mode);
    } catch (_) {}
  }

  /**
   * W-NAV-2: soft-nav swaps every outlet by stable id.
   * Primary #keel-outlet plus nested [data-keel-outlet] / surface=outlet sections.
   */
  function swapOutlet(nextPrimary, path, doc) {
    const run = function () {
      let swapped = 0;
      // Prefer multi-outlet path when the fetched document exposes nested outlets.
      const nextList = doc
        ? doc.querySelectorAll('[data-keel-outlet], [data-keel-surface="outlet"]')
        : [];
      if (nextList && nextList.length) {
        for (let i = 0; i < nextList.length; i++) {
          const next = nextList[i];
          const id = next && next.id;
          if (!id) continue;
          const cur = document.getElementById(id);
          if (!cur) continue;
          swapOneOutlet(cur, next, path);
          swapped++;
        }
      }
      // Fallback: primary only (BC for documents without data-keel-outlet markers).
      if (!swapped) {
        const curOut = document.querySelector("#keel-outlet");
        if (!nextPrimary || !curOut) throw new Error("missing outlet");
        swapOneOutlet(curOut, nextPrimary, path);
      }
      // W-ISL multi-artifact: install in-document wasm manifest before island hosts boot.
  import("/keel_wasm_loader.js")
    .then((loader) => {
      if (typeof loader.installKeelWasmManifestFromDocument === "function") {
        loader.installKeelWasmManifestFromDocument(document);
      }
      if (typeof loader.loadKeelWasmManifest === "function") {
        loader.loadKeelWasmManifest("/keel_wasm_manifest.json").catch(() => {});
      }
    })
    .catch(() => {});
  ensureOutletViewTransitionNames(document);
    };
    // W-NAV per-route choreography: optional plan from data-keel-vt-choreography-table JSON
    // or data-keel-vt-plan on documentElement; pure mirror of plan_vt_choreography.

    // W-NAV-4 / geometric morph: View Transitions + host morph class for CSS group animations.
    if (typeof document.startViewTransition === "function") {
      try {
        // Destination is `path`; previous is document path SSOT (not location which may already match).
        const hop = keelPlanSoftNavHop(keelCurrentDocumentPath(), path);
        const prevP = hop.prev_path;
        const fromP = hop.next_path;
        // Cancel any in-flight multi-element FLIP before new soft-nav choreography.
        if (typeof keelCancelVtFlipPlay === "function") keelCancelVtFlipPlay();
        const choreo = keelPlanVtChoreography(prevP, fromP);
        document.documentElement.setAttribute("data-keel-vt-choreography-plan", JSON.stringify(choreo));
        const fromVtNames = typeof collectVtNames === "function" ? collectVtNames(document) : [];
        if (choreo.duration_ms) document.documentElement.style.setProperty("--keel-vt-duration", choreo.duration_ms + "ms");
        if (choreo.spring && choreo.spring.cubic_bezier) {
          document.documentElement.style.setProperty("--keel-vt-spring", choreo.spring.cubic_bezier);
          document.documentElement.setAttribute("data-keel-vt-spring", choreo.spring.cubic_bezier);
        }
        // WAAPI FLIP play: measure First before swap; play Invert→identity after.
        var flipFirsts = null;
        if (choreo.flip && Array.isArray(choreo.morph_names) && choreo.morph_names.length) {
          document.documentElement.setAttribute("data-keel-vt-flip", "pending");
          flipFirsts = measureVtFirsts(choreo.morph_names);
          try {
            choreo.morph_names.forEach(function (name) {
              var el = document.querySelector('[data-keel-vt="' + name + '"]');
              if (el) el.setAttribute("data-keel-vt-flip-pending", "1");
            });
          } catch (_) {}
        }

        function runThenFlip() {
          run();
          try {
            const toVtNames = collectVtNames(document);
            const cont = keelPlanSharedElementContinuity(
              prevP,
              fromP,
              fromVtNames || [],
              toVtNames,
              choreo.morph_names || []
            );
            document.documentElement.setAttribute(
              "data-keel-vt-continuity",
              JSON.stringify({
                from_path: cont.from_path,
                to_path: cont.to_path,
                continuous_names: cont.continuous_names,
                top: (cont.elements[0] && cont.elements[0].name) || null,
                n: cont.elements.length,
              })
            );
            if (typeof keelRecordAndPublishContinuitySoak === "function") {
              keelRecordAndPublishContinuitySoak(cont);
            }
          } catch (e) {
            console.warn("keel continuity", e);
          }
          if (flipFirsts) {
            requestAnimationFrame(function () {
              requestAnimationFrame(function () {
                var flipOpts = {
                  duration_ms: choreo.duration_ms,
                  easing: choreo.spring && choreo.spring.cubic_bezier,
                  stagger_ms: choreo.morph_names && choreo.morph_names.length > 1 ? 32 : 0,
                };
                if (choreo.morph_names && choreo.morph_names.length > 1 && typeof keelPlayVtFlipGroup === "function") {
                  keelPlayVtFlipGroup(flipFirsts, choreo.morph_names, flipOpts);
                } else {
                  keelPlayVtFlip(flipFirsts, choreo.morph_names, flipOpts);
                }
              });
            });
          }
        }

        document.documentElement.style.setProperty("--keel-vt-duration", (choreo.duration_ms || 280) + "ms");
        document.documentElement.classList.add("keel-vt-morph");
        document.documentElement.classList.add(choreo.html_class || "keel-vt-kind-morph");
        if (choreo.direction_class) document.documentElement.classList.add(choreo.direction_class);
        document.documentElement.setAttribute("data-keel-vt-morph", "geometry");
        if (choreo.use_view_transition === false || typeof document.startViewTransition !== "function") {
          runThenFlip();
          document.documentElement.classList.remove("keel-vt-morph", "keel-vt-kind-morph", "keel-vt-kind-fade", "keel-vt-kind-slide", "keel-vt-kind-spring", "keel-vt-kind-flip", "keel-vt-kind-none", "keel-vt-dir-forward", "keel-vt-dir-back");
          return Promise.resolve();
        }
        const vt = document.startViewTransition(runThenFlip);
        const clear = function () {
          try {
            document.documentElement.classList.remove("keel-vt-morph", "keel-vt-kind-morph", "keel-vt-kind-fade", "keel-vt-kind-slide", "keel-vt-kind-spring", "keel-vt-kind-flip", "keel-vt-kind-none", "keel-vt-dir-forward", "keel-vt-dir-back");
            document.documentElement.removeAttribute("data-keel-vt-morph");
          } catch (_) {}
        };
        if (vt && vt.finished && typeof vt.finished.then === "function") {
          return vt.finished.then(clear, clear);
        }
        clear();
        return Promise.resolve();
      } catch (_) {
        try {
          document.documentElement.classList.remove("keel-vt-morph", "keel-vt-kind-morph", "keel-vt-kind-fade", "keel-vt-kind-slide", "keel-vt-kind-spring", "keel-vt-kind-flip", "keel-vt-kind-none", "keel-vt-dir-forward", "keel-vt-dir-back");
          document.documentElement.removeAttribute("data-keel-vt-morph");
        } catch (_) {}
        run();
        return Promise.resolve();
      }
    }
    run();
    return Promise.resolve();
  }

  async function softNav(href, opts) {
    opts = opts || {};
    let url;
    try { url = new URL(href, location.origin); } catch (_) { location.assign(href); return; }
    if (url.origin !== location.origin) { location.assign(href); return; }
    const path = normalizePath(url.pathname);
    const cur = normalizePath(location.pathname);
    if (path === cur && !opts.force) { markActiveNav(); return; }
    if (busy) return;
    busy = true;
    try {
      document.dispatchEvent(new CustomEvent("keel:clear-restore-focus"));
      const doc = await loadDoc(path);
      const next = doc.querySelector("#keel-outlet");
      await swapOutlet(next, path, doc);
      applyHeadFrom(doc);
      const pretty = path === "/" ? "/" : path;
      if (opts.replace) history.replaceState({ path: pretty }, doc.title || "", pretty);
      else history.pushState({ path: pretty }, doc.title || "", pretty);
      keelCommitDocumentPath(pretty);
      window.scrollTo(0, 0);
      markActiveNav();
      const curOut = document.querySelector("#keel-outlet");
      const h = curOut && curOut.querySelector("h1, h2");
      if (h) {
        if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
        try { h.focus({ preventScroll: true }); } catch (_) {}
      }
      announceRoute(doc, pretty);
      document.dispatchEvent(new CustomEvent("keel:route", { detail: { path: pretty } }));
    } catch (e) {
      // W-NAV-5: signal route error before hard fallback so product View can render error UI.
      const msg = (e && e.message) ? e.message : String(e);
      try {
        document.dispatchEvent(
          new CustomEvent("keel:route-error", {
            detail: { path: path, href: href, error: msg },
          })
        );
      } catch (_) {}
      // Soft error chrome in outlet when present (no dual product HTML SSOT).
      const out = document.querySelector("#keel-outlet");
      if (out && !opts.hard) {
        out.setAttribute("data-keel-route-error", "1");
        out.innerHTML =
          '<section data-keel-surface="route-error" aria-live="assertive">' +
          "<h1>Navigation error</h1>" +
          "<p>" +
          String(msg).replace(/</g, "&lt;") +
          "</p>" +
          '<p><a href="/" data-keel-surface="nav-link">Home</a></p>' +
          "</section>";
        console.warn("keel softNav route-error", e);
      } else {
        console.warn("keel softNav fallback", e);
        location.assign(href);
      }
    } finally {
      busy = false;
    }
  }

  document.addEventListener("click", (ev) => {
    const a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const href = a.getAttribute("href");
    if (!isInternalPath(href)) return;
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
    let u; try { u = new URL(href, location.origin); } catch (_) { return; }
    if (u.origin !== location.origin) return;
    ev.preventDefault();
    softNav(href);
  }, true);

  // W-NAV-3: prefetch on intent (hover / keyboard focus). Opt-out: data-keel-prefetch="off".
  function onPrefetchIntent(ev) {
    const a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (!a) return;
    if (a.getAttribute("data-keel-prefetch") === "off") return;
    const href = a.getAttribute("href");
    prefetch(href);
    try {
      document.dispatchEvent(
        new CustomEvent("keel:prefetch", { detail: { href: href || "" } })
      );
    } catch (_) {}
  }
  document.addEventListener("pointerenter", onPrefetchIntent, true);
  document.addEventListener("focusin", onPrefetchIntent, true);

  // Stronger intent → predictive prerender (parse warm). Opt-out: data-keel-prerender="off".
  function onPrerenderIntent(ev) {
    const a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (!a) return;
    if (a.getAttribute("data-keel-prerender") === "off") return;
    if (a.getAttribute("data-keel-prefetch") === "off") return;
    const href = a.getAttribute("href");
    prerender(href);
  }
  document.addEventListener("pointerdown", onPrerenderIntent, true);

  window.addEventListener("popstate", () => softNav(location.pathname + location.search, { replace: true, force: true }));
  markActiveNav();
  ensureOutletViewTransitionNames(document);
    // Soft-nav path SSOT boot: stamp current location before any hop.
  try {
    keelCommitDocumentPath(location.pathname + (location.search || ""));
  } catch (_) {}
  schedulePredictivePrerender();
  window.keelSoftNav = softNav;
  window.keelPlanSoftNavOutletMorph = keelPlanSoftNavOutletMorph;
  window.keelSoftNavMorphPolicy = keelSoftNavMorphPolicy;
  window.keelPrefetch = prefetch;
  window.keelPrerender = prerender;
  window.keelSchedulePredictivePrerender = schedulePredictivePrerender;
  window.keelEnsureOutletViewTransitionNames = ensureOutletViewTransitionNames;
  window.keelEnsureViewTransitionNames = ensureViewTransitionNames;

  /** CMS content graph helpers (mirror ContentGraph pure APIs). */
  function keelContentGraphFromJson(json) {
    let g = json;
    if (typeof json === "string") {
      try {
        g = JSON.parse(json);
      } catch (e) {
        throw new Error("content graph: bad json");
      }
    }
    const nodes = (g && g.nodes) || [];
    return {
      nodes: nodes,
      paths() {
        return nodes
          .map((n) => {
            let p = String((n && n.path) || "/");
            if (!p.startsWith("/")) p = "/" + p;
            if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
            return p || "/";
          })
          .filter(Boolean);
      },
      sitemapLocs(origin) {
        const base = String(origin || "").replace(/\/$/, "");
        return this.paths().map((p) => (p === "/" ? base + "/" : base + p));
      },
      jsonLdItemList(name) {
        const items = nodes.map((n, i) => {
          const typ =
            n.kind === "article" ? "Article" : n.kind === "collection" ? "CollectionPage" : "WebPage";
          return {
            "@type": "ListItem",
            position: i + 1,
            item: { "@type": typ, name: n.title || n.id || "", url: n.path || "/" },
          };
        });
        return {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: name || "Site",
          itemListElement: items,
        };
      },
      planScrap(current, budget) {
        const paths = this.paths();
        return keelPlanCrossDocScrap({
          current_path: current || "/",
          budget: budget || 6,
          sitemap_paths: paths,
          nav_hrefs: [],
          prerender_paths: [],
          outlinks: [],
          json_ld_paths: [],
        });
      },
    };
  }

  function keelParseRobotsTxt(txt) {
    const rules = { allow: [], disallow: [], sitemap: null, crawl_delay_ms: null };
    let inStar = true;
    String(txt || "")
      .split(/\r?\n/)
      .forEach((raw) => {
        let line = String(raw || "").split("#")[0].trim();
        if (!line) return;
        const lower = line.toLowerCase();
        if (lower.indexOf("user-agent:") === 0) {
          inStar = line.slice(11).trim() === "*";
          return;
        }
        if (lower.indexOf("sitemap:") === 0) {
          rules.sitemap = line.slice(8).trim() || null;
          return;
        }
        if (lower.indexOf("crawl-delay:") === 0) {
          const sec = parseInt(line.slice(12).trim(), 10);
          if (!isNaN(sec)) rules.crawl_delay_ms = sec * 1000;
          return;
        }
        if (!inStar) return;
        if (lower.indexOf("allow:") === 0) {
          const p = line.slice(6).trim();
          if (p) rules.allow.push(p);
        } else if (lower.indexOf("disallow:") === 0) {
          const p = line.slice(9).trim();
          if (p) rules.disallow.push(p);
        }
      });
    return rules;
  }

  function keelRobotsPathAllowed(rules, path) {
    rules = rules || {};
    path = String(path || "/");
    if (!path.startsWith("/")) path = "/" + path;
    function matchLen(rule) {
      rule = String(rule || "");
      if (rule === "/") return 1;
      if (path === rule || path.indexOf(rule) === 0) return rule.length;
      return 0;
    }
    let bestA = 0;
    let bestD = 0;
    (rules.allow || []).forEach((a) => {
      bestA = Math.max(bestA, matchLen(a));
    });
    (rules.disallow || []).forEach((d) => {
      bestD = Math.max(bestD, matchLen(d));
    });
    if (!bestA && !bestD) return true;
    if (bestA && !bestD) return true;
    if (!bestA && bestD) return false;
    return bestA >= bestD;
  }

  function keelPlanRobotsBudgetedScrap(plan, rules) {
    plan = plan || { candidates: [], budget: 0, current_path: "/" };
    const cands = (plan.candidates || []).filter((c) => keelRobotsPathAllowed(rules, c.path));
    const budget = Math.max(0, Number(plan.budget) || 0);
    return {
      current_path: plan.current_path || "/",
      budget: budget,
      candidates: budget > 0 ? cands.slice(0, budget) : cands.slice(0, 0),
    };
  }

  function keelPlanOffsiteDiscovery(hrefs, budget) {
    budget = Math.max(0, Number(budget) || 0);
    const seen = {};
    const origins = [];
    (hrefs || []).forEach((h) => {
      h = String(h || "").trim();
      if (h.indexOf("http://") !== 0 && h.indexOf("https://") !== 0) return;
      try {
        const u = new URL(h);
        const origin = u.origin;
        if (!seen[origin]) {
          seen[origin] = 1;
          origins.push(origin);
        }
      } catch (_) {}
    });
    return {
      origins: budget > 0 ? origins.slice(0, budget) : [],
      budget: budget,
    };
  }

  if (typeof window !== "undefined") {
    window.keelContentGraphFromJson = keelContentGraphFromJson;
    window.keelParseRobotsTxt = keelParseRobotsTxt;
    window.keelRobotsPathAllowed = keelRobotsPathAllowed;
    window.keelPlanRobotsBudgetedScrap = keelPlanRobotsBudgetedScrap;
  }

  function keelDogfoodContentGraphRobots() {
    try {
      const demoGraph = JSON.stringify({
        nodes: [{ id: "home", path: "/", title: "Home" }, { id: "about", path: "/about", title: "About" }],
        edges: [{ from: "home", to: "about" }],
      });
      const plan = { candidates: [{ path: "/" }, { path: "/about" }, { path: "/admin" }] };
      const root = document.documentElement;
      const cg = keelContentGraphFromJson(demoGraph);
      root.setAttribute("data-keel-content-graph", String((cg && cg.nodes && cg.nodes.length) || 0));
      const robots = keelParseRobotsTxt("User-agent: *\nAllow: /\nDisallow: /admin\n");
      const filtered = keelPlanRobotsBudgetedScrap(plan, robots);
      root.setAttribute(
        "data-keel-robots-budget",
        String((filtered && filtered.candidates && filtered.candidates.length) || 0),
      );
    } catch (e) {
      /* honesty residual */
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", keelDogfoodContentGraphRobots);
  } else {
    keelDogfoodContentGraphRobots();
  }


  try {
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
          try { keelContinuityAnalyticsSinkBoot(); } catch (_) {}
        });
      } else {
        try { keelContinuityAnalyticsSinkBoot(); } catch (_) {}
      }
    }
  } catch (_) {}


})();
