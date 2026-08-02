// Keel Dom commit host — DomOp/DomPatch from engine (ADR-0013).
// A11y focus ring + SSR hydrate are first-class (no dual layout SSOT).

const FOCUS_STYLE_ID = "keel-dom-focus-style";

/**
 * Host recover surface (W-ERR panic catch residual).
 * Products/wasm call after present_frame_recovering; wasm panic hook install is explicit.
 */

/** Product set_hook install plan (mirrors plan_wasm_panic_set_hook_product_install L0). */

/** Evaluate set_hook execution receipt (mirrors evaluate_wasm_panic_set_hook_execution L0). */
function keelEvaluateWasmPanicSetHookExecution(plan, browserHookInstalled, stdSetHookCalled, consoleErrorPanicHookCalled) {
  plan = plan || (typeof keelPlanWasmPanicSetHookProductInstall === "function"
    ? keelPlanWasmPanicSetHookProductInstall("recommended")
    : { profile: "recommended", install_std_set_hook: true, install_console_error_panic_hook: true, after_browser_hook: true });
  var ok = true;
  if (plan.after_browser_hook && plan.install_std_set_hook) ok = ok && !!browserHookInstalled;
  if (plan.install_std_set_hook) ok = ok && !!stdSetHookCalled;
  if (plan.install_console_error_panic_hook) ok = ok && !!consoleErrorPanicHookCalled;
  if (plan.profile === "none") ok = true;
  return {
    profile: plan.profile || "recommended",
    browser_hook_installed: !!browserHookInstalled,
    std_set_hook_called: !!stdSetHookCalled,
    console_error_panic_hook_called: !!consoleErrorPanicHookCalled,
    engine_set_hook: false,
    pass: ok,
    note: ok
      ? "set_hook execution receipt PASS against install plan"
      : "fail set_hook execution receipt",
    residual: "live_product_wasm_entry_set_hook",
  };
}

function keelRunWasmPanicSetHookExecutionMock(plan, allPass) {
  plan = plan || (typeof keelPlanWasmPanicSetHookProductInstall === "function"
    ? keelPlanWasmPanicSetHookProductInstall("recommended")
    : { profile: "recommended", install_std_set_hook: true, install_console_error_panic_hook: true, after_browser_hook: true });
  if (plan.profile === "none") {
    return keelEvaluateWasmPanicSetHookExecution(plan, true, false, false);
  }
  if (allPass) {
    return keelEvaluateWasmPanicSetHookExecution(
      plan,
      true,
      !!plan.install_std_set_hook,
      !!plan.install_console_error_panic_hook
    );
  }
  return keelEvaluateWasmPanicSetHookExecution(plan, false, false, false);
}

function keelPlanWasmPanicSetHookProductInstall(profile) {
  profile = String(profile || "recommended").trim().toLowerCase();
  if (profile === "none" || profile === "skip" || profile === "off") {
    return {
      profile: "none",
      install_std_set_hook: false,
      install_console_error_panic_hook: false,
      cargo_feature: "",
      after_browser_hook: true,
      hook_id: "keel-wasm-panic-hook",
      engine_set_hook: false,
      residual: "product_ci_must_execute_set_hook_if_rust_stacks_needed",
      note: "skip product set_hook; browser hook may still capture JS/wasm runtime errors",
      checklist: [
        "keelInstallWasmPanicHook() for browser surface",
        "omit std::panic::set_hook unless Rust panic strings required",
      ],
    };
  }
  if (profile === "minimal") {
    return {
      profile: "minimal",
      install_std_set_hook: true,
      install_console_error_panic_hook: false,
      cargo_feature: "",
      after_browser_hook: true,
      hook_id: "keel-wasm-panic-hook",
      engine_set_hook: false,
      residual: "product_ci_must_execute_set_hook_if_rust_stacks_needed",
      note: "product calls std::panic::set_hook once at wasm boot after browser hook",
      checklist: [
        "keelInstallWasmPanicHook() first",
        "std::panic::set_hook once in product wasm entry (not in keel engine)",
        "forward panic payload to console.error + optional keel:wasm-panic event",
      ],
    };
  }
  return {
    profile: "recommended",
    install_std_set_hook: true,
    install_console_error_panic_hook: true,
    cargo_feature: "console_error_panic_hook",
    after_browser_hook: true,
    hook_id: "keel-wasm-panic-hook",
    engine_set_hook: false,
    residual: "product_ci_must_execute_set_hook_if_rust_stacks_needed",
    note: "product enables console_error_panic_hook + set_hook after keelInstallWasmPanicHook",
    checklist: [
      "Cargo feature: console_error_panic_hook (product crate)",
      "keelInstallWasmPanicHook() first (browser surface)",
      "console_error_panic_hook::set_once() or std::panic::set_hook in product wasm entry",
      "do not call set_hook inside keel-app/keel-ui engine crates",
      "verify stack strings appear under data-keel-wasm-panic / keel:wasm-panic",
    ],
  };
}

function keelPlanWasmPanicHook() {
  return {
    hook_id: "keel-wasm-panic-hook",
    console_error: true,
    dispatch_event: "keel:wasm-panic",
    recover_attr: "data-keel-wasm-panic",
    message_prefix: "keel wasm panic: ",
    capture_window_error: true,
    capture_unhandled_rejection: true,
    capture_console_error: true,
    engine_set_hook: false,
  };
}

function keelIsWasmPanicLikeMessage(message) {
  const m = String(message || "").toLowerCase();
  return (
    m.indexOf("panic") >= 0 ||
    m.indexOf("runtimeerror") >= 0 ||
    m.indexOf("unreachable") >= 0 ||
    m.indexOf("aborted") >= 0 ||
    m.indexOf("memory access out of bounds") >= 0 ||
    m.indexOf("table index is out of bounds") >= 0 ||
    m.indexOf("call_indirect") >= 0 ||
    m.indexOf("__rust_start_panic") >= 0 ||
    m.indexOf("wasm-function") >= 0
  );
}

function keelFormatWasmPanicEvent(message, source) {
  return JSON.stringify({
    hook_id: "keel-wasm-panic-hook",
    source: String(source || "unknown"),
    message: String(message || ""),
  });
}

function keelHostRecover(mount, message) {
  mount =
    mount ||
    (typeof document !== "undefined"
      ? document.getElementById("keel-root") || document.body
      : null);
  if (!mount || typeof document === "undefined") return;
  const msg = String(message || "host present panic");
  mount.setAttribute("data-keel-host-recover", "1");
  mount.setAttribute("data-keel-host-recover-message", msg);
  let banner = mount.querySelector("[data-keel-host-recover-banner]");
  if (!banner) {
    banner = document.createElement("div");
    banner.setAttribute("data-keel-host-recover-banner", "1");
    banner.setAttribute("role", "alert");
    banner.setAttribute("data-keel-surface", "error-boundary");
    banner.style.cssText =
      "padding:12px;margin:8px 0;border:1px solid #c44;background:#2a1010;color:#fdd;font:14px/1.4 system-ui,sans-serif";
    mount.insertBefore(banner, mount.firstChild);
  }
  banner.textContent = "Host recovered: " + msg;
  try {
    mount.dispatchEvent(
      new CustomEvent("keel:host-recover", { detail: { message: msg }, bubbles: true })
    );
  } catch (_) {}
}

/**
 * Complete browser/wasm panic hook install (mirrors plan_wasm_panic_hook).
 * Idempotent; residual: Rust set_hook still product-owned.
 */
function keelInstallWasmPanicHook(opts) {
  const plan = Object.assign(keelPlanWasmPanicHook(), opts || {});
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { ok: false, reason: "no-window" };
  }
  if (window.__keelWasmPanicHookInstalled) {
    document.documentElement.setAttribute(plan.recover_attr, "already");
    return { ok: true, already: true, plan: plan };
  }
  window.__keelWasmPanicHookInstalled = true;
  window.__keelWasmPanicHookPlan = plan;

  function report(message, source) {
    const msg = String(message || "wasm panic");
    const prefixed = plan.message_prefix + msg;
    try {
      document.documentElement.setAttribute(plan.recover_attr, "1");
      document.documentElement.setAttribute(plan.recover_attr + "-message", msg);
      document.documentElement.setAttribute(plan.recover_attr + "-source", String(source || ""));
      document.documentElement.setAttribute(
        plan.recover_attr + "-event",
        keelFormatWasmPanicEvent(msg, source)
      );
    } catch (_) {}
    if (plan.console_error) {
      try {
        console.error(prefixed);
      } catch (_) {}
    }
    try {
      window.dispatchEvent(
        new CustomEvent(plan.dispatch_event, {
          detail: { message: msg, source: source, plan: plan },
          bubbles: true,
        })
      );
    } catch (_) {}
    const root =
      document.querySelector("[data-keel-host-recover-root]") ||
      document.getElementById("keel-root") ||
      document.body;
    if (root) keelHostRecover(root, prefixed);
  }

  if (plan.capture_window_error) {
    window.addEventListener("error", (ev) => {
      const m = (ev && (ev.message || (ev.error && ev.error.message))) || "window error";
      if (keelIsWasmPanicLikeMessage(m) || true) {
        // Always surface; product may filter via event listener.
        report(m, "window.error");
      }
    });
  }
  if (plan.capture_unhandled_rejection) {
    window.addEventListener("unhandledrejection", (ev) => {
      const r = ev && ev.reason;
      const m = (r && (r.message || String(r))) || "unhandledrejection";
      report(m, "unhandledrejection");
    });
  }
  if (plan.capture_console_error && typeof console !== "undefined") {
    try {
      const orig = console.error;
      console.error = function () {
        try {
          const parts = [];
          for (let i = 0; i < arguments.length; i++) parts.push(String(arguments[i]));
          const joined = parts.join(" ");
          if (keelIsWasmPanicLikeMessage(joined)) {
            report(joined, "console.error");
          }
        } catch (_) {}
        return orig.apply(console, arguments);
      };
    } catch (_) {}
  }

  document.documentElement.setAttribute(plan.recover_attr, "installed");
  document.documentElement.setAttribute("data-keel-wasm-panic-hook-id", plan.hook_id);
  return { ok: true, already: false, plan: plan };
}

if (typeof window !== "undefined") {
  window.keelHostRecover = keelHostRecover;
  window.keelPlanWasmPanicHook = keelPlanWasmPanicHook;
  window.keelPlanWasmPanicSetHookProductInstall = keelPlanWasmPanicSetHookProductInstall;
  window.keelEvaluateWasmPanicSetHookExecution = keelEvaluateWasmPanicSetHookExecution;
  window.keelRunWasmPanicSetHookExecutionMock = keelRunWasmPanicSetHookExecutionMock;
  window.keelInstallWasmPanicHook = keelInstallWasmPanicHook;
  window.keelIsWasmPanicLikeMessage = keelIsWasmPanicLikeMessage;
  window.keelFormatWasmPanicEvent = keelFormatWasmPanicEvent;
  // Auto-install once for pack dogfood (completeness residual).
  if (!window.__keelHostRecoverHook) {
    window.__keelHostRecoverHook = true;
    try {
      keelInstallWasmPanicHook();
    } catch (e) {
      // Fallback legacy listeners
      window.addEventListener("error", (ev) => {
        const m = (ev && ev.message) || "window error";
        const root =
          document.querySelector("[data-keel-host-recover-root]") ||
          document.getElementById("keel-root");
        if (root) keelHostRecover(root, m);
      });
      window.addEventListener("unhandledrejection", (ev) => {
        const m =
          (ev && ev.reason && (ev.reason.message || String(ev.reason))) || "unhandledrejection";
        const root =
          document.querySelector("[data-keel-host-recover-root]") ||
          document.getElementById("keel-root");
        if (root) keelHostRecover(root, m);
      });
    }
  }
}


function ensureFocusStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById(FOCUS_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = FOCUS_STYLE_ID;
  style.textContent = `[data-keel-focused="1"]{outline:2px solid #4c9ffe;outline-offset:2px}[tabindex]:focus{outline:2px solid #4c9ffe;outline-offset:2px}`;
  document.head.appendChild(style);
  if (!document.getElementById("keel-dom-layout-style")) {
    const l = document.createElement("style");
    l.id = "keel-dom-layout-style";
    l.textContent = `[data-keel-layout=stack]{display:flex;flex-direction:column}[data-keel-layout=row]{display:flex;flex-direction:row;flex-wrap:wrap;align-items:center}[data-keel-layout=wrap]{display:flex;flex-wrap:wrap;align-items:flex-start}[data-keel-layout=scroll]{overflow:auto}`;
    document.head.appendChild(l);
  if (!document.getElementById("keel-dom-selection-style")) {
    const s = document.createElement("style");
    s.id = "keel-dom-selection-style";
    s.textContent = `[data-keel-selected="1"],[aria-selected="true"]{outline:2px solid #6af;outline-offset:1px}`;
    document.head.appendChild(s);
  }

  }
}

function applyFocusState(el, focused) {
  if (!el) return;
  if (focused) {
    el.dataset.keelFocused = "1";
    el.setAttribute("aria-current", "true");
    try { el.focus({ preventScroll: true }); } catch (_) { try { el.focus(); } catch (_) {} }
  } else {
    delete el.dataset.keelFocused;
    el.removeAttribute("aria-current");
  }
}


/** HostDocument style IR (parity with Rust host_document_style_css / SSR emit). */
function rgbaCss(c) {
  if (!Array.isArray(c) || c.length < 3) return "";
  const r = Math.round(Math.max(0, Math.min(1, Number(c[0]) || 0)) * 255);
  const g = Math.round(Math.max(0, Math.min(1, Number(c[1]) || 0)) * 255);
  const b = Math.round(Math.max(0, Math.min(1, Number(c[2]) || 0)) * 255);
  const a = c.length > 3 ? Math.max(0, Math.min(1, Number(c[3]) || 1)) : 1;
  if (Math.abs(a - 1) < 0.001) return `rgb(${r},${g},${b})`;
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

function insetsCss(name, trbl) {
  if (!Array.isArray(trbl) || trbl.length < 4) return "";
  const t = Number(trbl[0]) || 0, r = Number(trbl[1]) || 0, b = Number(trbl[2]) || 0, l = Number(trbl[3]) || 0;
  if (t === r && r === b && b === l) return `${name}:${t}px`;
  if (t === b && l === r) return `${name}:${t}px ${r}px`;
  return `${name}:${t}px ${r}px ${b}px ${l}px`;
}

function applyHostDocumentStyle(el, op) {
  if (!el || !op) return;
  // Engine absolute layout path already sets left/top/width/height.
  if (op.x != null && op.y != null && op.w != null && op.h != null) return;
  const styles = [];
  if (op.gap != null && op.gap !== "") styles.push(`gap:${op.gap}px`);
  if (op.flex != null && Number(op.flex) > 0) styles.push(`flex:${op.flex} 1 0%`);
  if (op.opacity != null && op.opacity !== "") styles.push(`opacity:${op.opacity}`);
  if (op.width != null && op.width !== "") styles.push(`width:${op.width}px`);
  if (op.height != null && op.height !== "") styles.push(`height:${op.height}px`);
  if (op.min_height != null && op.min_height !== "") styles.push(`min-height:${op.min_height}px`);
  if (op.max_width != null && op.max_width !== "") styles.push(`max-width:${op.max_width}px`);
  if (op.font_size != null && op.font_size !== "") styles.push(`font-size:${op.font_size}px`);
  if (op.color) {
    const c = rgbaCss(op.color);
    if (c) styles.push(`color:${c}`);
  }
  if (op.padding) {
    const p = insetsCss("padding", op.padding);
    if (p) styles.push(p);
  }
  if (op.margin) {
    const m = insetsCss("margin", op.margin);
    if (m) styles.push(m);
  }
  if (op.radius != null && Number(op.radius) > 0) styles.push(`border-radius:${op.radius}px`);
  if (op.background) {
    const bg = rgbaCss(op.background);
    if (bg) styles.push(`background:${bg}`);
  }
  if (op.border_width != null && Number(op.border_width) > 0) {
    if (op.border_color) {
      const bc = rgbaCss(op.border_color);
      if (bc) styles.push(`border:${op.border_width}px solid ${bc}`);
      else styles.push(`border-width:${op.border_width}px`);
    } else styles.push(`border-width:${op.border_width}px`);
  }
  // W-LIST multi-header freeze panes + multi-lead freeze cols.
  const surf = op.surface != null ? String(op.surface) : "";
  let freezeTop = null;
  let freezeLeft = null;
  if (surf.startsWith("virtual-list-freeze-col-")) {
    const n = Number(surf.slice("virtual-list-freeze-col-".length));
    if (Number.isFinite(n)) freezeLeft = n;
  } else if (surf.startsWith("virtual-list-freeze-corner-")) {
    const n = Number(surf.slice("virtual-list-freeze-corner-".length));
    if (Number.isFinite(n)) freezeTop = n;
  } else if (surf.startsWith("virtual-list-freeze-")) {
    const n = Number(surf.slice("virtual-list-freeze-".length));
    if (Number.isFinite(n)) freezeTop = n;
  }
  if (freezeTop != null) {
    const z = Math.max(2, 5 - Math.floor(freezeTop / 48));
    styles.push(`position:sticky;top:${freezeTop}px;z-index:${z}`);
  }
  if (freezeLeft != null) {
    const z = Math.max(2, 4 - Math.floor(freezeLeft / 64));
    styles.push(`position:sticky;left:${freezeLeft}px;z-index:${z}`);
  }
  if (styles.length) el.setAttribute("style", styles.join(";"));
}

function applyOpenAttrs(el, op) {
  const tag = (op.tag || el.tagName || "div").toLowerCase();
  if (op.id) { el.id = String(op.id); el.dataset.keelId = String(op.id); }
  if (op.role) el.setAttribute("role", op.role); else el.removeAttribute("role");
  // W-A11Y-1
  if (op.aria_label) el.setAttribute("aria-label", String(op.aria_label));
  else el.removeAttribute("aria-label");
  if (op.aria_live) el.setAttribute("aria-live", String(op.aria_live));
  else el.removeAttribute("aria-live");
  if (op.aria_describedby) el.setAttribute("aria-describedby", String(op.aria_describedby));
  else el.removeAttribute("aria-describedby");
  if (op.aria_expanded != null && op.aria_expanded !== "")
    el.setAttribute("aria-expanded", String(op.aria_expanded));
  else el.removeAttribute("aria-expanded");
  if (op.aria_hidden === true || op.aria_hidden === "true") el.setAttribute("aria-hidden", "true");
  else el.removeAttribute("aria-hidden");
  if (op.aria_modal === true || op.aria_modal === "true") el.setAttribute("aria-modal", "true");
  else el.removeAttribute("aria-modal");
  if (op.aria_labelledby) el.setAttribute("aria-labelledby", String(op.aria_labelledby));
  else el.removeAttribute("aria-labelledby");
  if (op.aria_invalid === true || op.aria_invalid === "true") el.setAttribute("aria-invalid", "true");
  else if (op.aria_invalid === false || op.aria_invalid === "false") el.setAttribute("aria-invalid", "false");
  else el.removeAttribute("aria-invalid");
  if (op.aria_busy === true || op.aria_busy === "true") el.setAttribute("aria-busy", "true");
  else if (op.aria_busy === false || op.aria_busy === "false") el.setAttribute("aria-busy", "false");
  else el.removeAttribute("aria-busy");
  if (op.layout) el.setAttribute("data-keel-layout", String(op.layout));
  else el.removeAttribute("data-keel-layout");
  if (op.surface) el.setAttribute("data-keel-surface", String(op.surface));
  else el.removeAttribute("data-keel-surface");
  if (op.class_name) el.className = String(op.class_name);
  applyHostDocumentStyle(el, op);
  if (op.attrs && typeof op.attrs === "object") {
    for (const [k, v] of Object.entries(op.attrs)) {
      if (v == null || v === "") el.removeAttribute(k); else el.setAttribute(k, String(v));
    }
  }
  if (op.href != null && op.href !== "") el.setAttribute("href", String(op.href));
  else if (tag === "a") el.removeAttribute("href");
  if (op.src != null && op.src !== "") el.setAttribute("src", String(op.src));
  if (tag === "img" && op.text != null) el.setAttribute("alt", String(op.text));
  if (op.tabindex != null && op.tabindex !== "") el.setAttribute("tabindex", String(op.tabindex));
  else el.removeAttribute("tabindex");
  applyFocusState(el, !!op.focused);
  if (op.x != null && op.y != null && op.w != null && op.h != null) {
    el.style.position = "absolute";
    el.style.left = `${op.x}px`; el.style.top = `${op.y}px`;
    el.style.width = `${op.w}px`; el.style.height = `${op.h}px`;
    el.style.boxSizing = "border-box";
  } else if (tag === "a" || tag === "img" || /^h[1-6]$/.test(tag)) {
    el.style.boxSizing = "border-box";
  }
  if (op.text != null && (tag === "span" || tag === "button" || tag === "textarea" || tag === "a" || /^h[1-6]$/.test(tag))) {
    if (tag === "textarea") el.value = String(op.text); else el.textContent = String(op.text);
  }
}

export function applyDomOps(rootEl, ops, opts = {}) {
  if (!rootEl || !Array.isArray(ops)) return;
  ensureFocusStyles();
  const preserve = !!opts.preserveRoot;
  if (preserve) {
    const byId = new Map();
    rootEl.querySelectorAll("[data-keel-id]").forEach((el) => byId.set(el.getAttribute("data-keel-id"), el));
    if (byId.size > 0) {
      for (const op of ops) {
        if (!op || op.op !== "open" || !op.id) continue;
        const el = byId.get(String(op.id));
        if (el) applyOpenAttrs(el, op);
      }
      return;
    }
  }
  rootEl.replaceChildren();
  const stack = [rootEl];
  for (const op of ops) {
    if (!op || !op.op) continue;
    if (op.op === "open") {
      const tag = op.tag || "div";
      const el = document.createElement(tag);
      applyOpenAttrs(el, op);
      stack[stack.length - 1].appendChild(el);
      if (tag !== "img" && tag !== "br" && tag !== "hr" && tag !== "input") stack.push(el);
    } else if (op.op === "close") {
      if (stack.length > 1) stack.pop();
    }
  }
}

export function applyDomPatches(rootEl, patches) {
  if (!rootEl || !Array.isArray(patches)) return;
  ensureFocusStyles();
  for (const p of patches) {
    if (!p || !p.op) continue;
    if (p.op === "replace_all") { applyDomOps(rootEl, p.ops || []); continue; }
    // W-DOM-1 structural multi-commit
    if (p.op === "remove") {
      const el = rootEl.querySelector(`[data-keel-id="${cssEscape(p.id)}"]`);
      if (el && el.parentNode) el.parentNode.removeChild(el);
      continue;
    }
    if (p.op === "insert") {
      const parent =
        (p.parent_id && rootEl.querySelector(`[data-keel-id="${cssEscape(p.parent_id)}"]`)) ||
        rootEl;
      const tmp = document.createElement("div");
      applyDomOps(tmp, p.ops || []);
      const before = p.before_id
        ? rootEl.querySelector(`[data-keel-id="${cssEscape(p.before_id)}"]`)
        : null;
      while (tmp.firstChild) {
        if (before && before.parentNode === parent) parent.insertBefore(tmp.firstChild, before);
        else parent.appendChild(tmp.firstChild);
      }
      continue;
    }
    if (p.op === "replace_node") {
      const el = rootEl.querySelector(`[data-keel-id="${cssEscape(p.id)}"]`);
      if (!el || !el.parentNode) continue;
      const tmp = document.createElement("div");
      applyDomOps(tmp, p.ops || []);
      const next = tmp.firstChild;
      if (next) el.parentNode.replaceChild(next, el);
      // if ops produced multiple roots, append leftovers after
      while (tmp.firstChild) {
        if (next && next.parentNode) next.parentNode.insertBefore(tmp.firstChild, next.nextSibling);
      }
      continue;
    }
    if (p.op === "move") {
      const el = rootEl.querySelector(`[data-keel-id="${cssEscape(p.id)}"]`);
      const parent =
        (p.parent_id && rootEl.querySelector(`[data-keel-id="${cssEscape(p.parent_id)}"]`)) ||
        rootEl;
      if (!el || !parent) continue;
      const before = p.before_id
        ? rootEl.querySelector(`[data-keel-id="${cssEscape(p.before_id)}"]`)
        : null;
      if (before && before.parentNode === parent) parent.insertBefore(el, before);
      else parent.appendChild(el);
      continue;
    }
    const el = rootEl.querySelector(`[data-keel-id="${cssEscape(p.id)}"]`);
    if (!el) continue;
    if (p.op === "set_text") {
      // Image alt is carried as DomOp.text; multi-commit must set alt, not textContent.
      if (el.tagName === "IMG") el.setAttribute("alt", String(p.text ?? ""));
      else if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") el.value = String(p.text ?? "");
      else el.textContent = String(p.text ?? "");
    } else if (p.op === "set_rect") {
      el.style.position = "absolute";
      el.style.left = `${p.x}px`; el.style.top = `${p.y}px`;
      el.style.width = `${p.w}px`; el.style.height = `${p.h}px`;
      el.style.boxSizing = "border-box";
    } else if (p.op === "set_attr") {
      if (p.value == null || p.value === "") el.removeAttribute(p.name);
      else el.setAttribute(p.name, String(p.value));
    } else if (p.op === "set_focus") {
      applyFocusState(el, !!p.focused);
    }
  }
}

function cssEscape(id) {
  if (typeof CSS !== "undefined" && CSS.escape) return CSS.escape(String(id));
  return String(id).replace(/"/g, '\\"');
}

function bindFocusChrome(host, mount, tick) {
  const onKeyDown = (ev) => {
    if (ev.key !== "Tab") return;
    if (typeof host.product_focus_next === "function") {
      ev.preventDefault();
      host.product_focus_next(!!ev.shiftKey);
      tick();
    }
  };
  const onClickFocus = (ev) => {
    const el = ev.target && ev.target.closest ? ev.target.closest("[data-keel-id]") : null;
    if (!el || !mount.contains(el)) return;
    const id = el.getAttribute("data-keel-id");
    if (id && typeof host.product_focus_id === "function") host.product_focus_id(id);
  };
  mount.addEventListener("keydown", onKeyDown);
  mount.addEventListener("click", onClickFocus);
  if (!mount.hasAttribute("tabindex")) mount.setAttribute("tabindex", "-1");
  return () => {
    mount.removeEventListener("keydown", onKeyDown);
    mount.removeEventListener("click", onClickFocus);
  };
}

export function startDomCommitHost(host, opts = {}) {
  const hz = opts.hz ?? 30;
  ensureFocusStyles();
  let mount = opts.mount || document.getElementById("keel-dom-root");
  if (!mount) {
    mount = document.createElement("div");
    mount.id = "keel-dom-root";
    mount.style.position = "relative";
    mount.style.width = "100%";
    mount.style.height = "100%";
    mount.style.overflow = "auto";
    (document.getElementById("stage") || document.body).appendChild(mount);
  }
  const onPointer = (ev) => {
    if (typeof host.ui_pointer !== "function" && typeof host.hit_ui !== "function") return;
    const r = mount.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * (host.design_w?.() ?? r.width);
    const y = ((ev.clientY - r.top) / r.height) * (host.design_h?.() ?? r.height);
    if (typeof host.ui_pointer === "function") host.ui_pointer(ev.type, x, y);
    else if (ev.type === "pointerdown" && typeof host.hit_ui === "function") host.hit_ui(x, y);
  };
  mount.addEventListener("pointerdown", onPointer);
  mount.addEventListener("pointerup", onPointer);
  mount.addEventListener("pointermove", onPointer);

  const onClick = (ev) => {
    const a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (!a || !mount.contains(a)) return;
    const href = a.getAttribute("href") || "";
    if (!href || href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("//")) return;
    if (typeof host.product_navigate === "function") { ev.preventDefault(); host.product_navigate(href); tick(); }
    else if (typeof host.navigate === "function") { ev.preventDefault(); host.navigate(href); tick(); }
  };
  mount.addEventListener("click", onClick);

  let ssr = mount.getAttribute("data-keel-ssr") === "1";
  let first = true;
  let timer = null;
  const tick = () => {
    try {
      // Multi-commit Dom: prefer patches+report (ADR-0013 parity with paint canvas).
      // `dom_patches_report` marker for doctor floors.
      let patches = null;
      let report = null;
      if (typeof host.product_dom_patches_report_json === "function") {
        try {
          report = JSON.parse(host.product_dom_patches_report_json() || "{}") || {};
        } catch (e) {
          console.warn("dom_patches_report parse", e);
          report = {};
        }
        patches = Array.isArray(report.patches) ? report.patches : [];
        if (report.structure_stable === false) {
          mount.setAttribute("data-keel-structure-stable", "0");
        } else if (report.structure_stable === true) {
          mount.setAttribute("data-keel-structure-stable", "1");
        }
        if (report.content_only) mount.setAttribute("data-keel-content-only", "1");
        else mount.removeAttribute("data-keel-content-only");
        if (report.cache_hit) mount.setAttribute("data-keel-cache-hit", "1");
        else mount.removeAttribute("data-keel-cache-hit");
        // dirty:[x,y,w,h] available for host invalidate; surgical Dom applies by id.
        if (Array.isArray(report.dirty) && report.dirty.length === 4) {
          mount.setAttribute("data-keel-dirty", report.dirty.join(","));
        } else {
          mount.removeAttribute("data-keel-dirty");
        }
      } else if (typeof host.product_dom_patches_json === "function") {
        patches = JSON.parse(host.product_dom_patches_json() || "[]");
      }
      if (patches) {
        // Multi-commit / SSR hydrate: skip DOM thrash on cache_hit or empty patches.
        // Marker: dom_patches_skip_empty (doctor floor).
        const empty = !patches.length;
        const cacheHit = !!(report && report.cache_hit);
        if (cacheHit || empty) {
          if (first && ssr) {
            first = false;
            ssr = false;
            mount.removeAttribute("data-keel-ssr");
          } else {
            first = false;
          }
          return;
        }
        if (first && ssr) {
          first = false; ssr = false; mount.removeAttribute("data-keel-ssr");
          for (const p of patches) {
            if (p && p.op === "replace_all") applyDomOps(mount, p.ops || [], { preserveRoot: true });
            else applyDomPatches(mount, [p]);
          }
          return;
        }
        first = false;
        applyDomPatches(mount, patches);
      } else if (typeof host.product_dom_json === "function") {
        const raw = host.product_dom_json() || "[]";
        if (first && ssr) {
          first = false; ssr = false; mount.removeAttribute("data-keel-ssr");
          applyDomOps(mount, JSON.parse(raw), { preserveRoot: true });
          return;
        }
        first = false;
        applyDomOps(mount, JSON.parse(raw));
      }
    } catch (e) { console.warn("keel_dom_host", e); }
  };
  const unbindFocus = bindFocusChrome(host, mount, tick);
  const unbindForm = opts.bindForms === false ? () => {} : bindTextFieldHost(host, mount);
  tick();
  timer = setInterval(tick, Math.max(16, 1000 / hz));
  return {
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
      mount.removeEventListener("pointerdown", onPointer);
      mount.removeEventListener("pointerup", onPointer);
      mount.removeEventListener("pointermove", onPointer);
      mount.removeEventListener("click", onClick);
      unbindFocus();
      unbindForm();
    },
    mount,
    tick,
  };
}


/**
 * W-FORM-1: HostDocument TextField multi-commit.
 * Native textarea/input events → AppView activate/apply → DomPatch apply in place.
 * Host must expose activate/apply/blur + product_dom_patches_json (or aliases).
 */
export function bindTextFieldHost(host, mount, opts = {}) {
  if (!host || !mount) return () => {};
  const root = mount;

  function callHost(names, ...args) {
    for (const n of names) {
      if (typeof host[n] === "function") {
        try {
          return host[n](...args);
        } catch (e) {
          console.warn("keel form host call", n, e);
        }
      }
    }
    return undefined;
  }

  function pullAndApplyPatches() {
    const raw =
      callHost(["product_dom_patches_json", "commit_dom_patches_json", "form_dom_patches_json"]) ??
      null;
    if (raw == null) return;
    let patches;
    try {
      patches = typeof raw === "string" ? JSON.parse(raw || "[]") : raw;
    } catch (_) {
      return;
    }
    // commit_dom_patches_report_json shape: {patches:[...]}
    if (patches && !Array.isArray(patches) && Array.isArray(patches.patches)) {
      patches = patches.patches;
    }
    if (Array.isArray(patches) && patches.length) applyDomPatches(root, patches);
  }

  function fieldIdFromEvent(ev) {
    const el = ev.target && ev.target.closest ? ev.target.closest("textarea[data-keel-id], input[data-keel-id]") : null;
    if (!el || !root.contains(el)) return null;
    if (el.tagName !== "TEXTAREA" && el.tagName !== "INPUT") return null;
    return el.getAttribute("data-keel-id") || el.id || null;
  }

  const onFocusIn = (ev) => {
    const id = fieldIdFromEvent(ev);
    if (!id) return;
    callHost(
      ["activate_text_field", "product_activate_text_field", "form_activate_text_field"],
      id
    );
    pullAndApplyPatches();
  };

  const onInput = (ev) => {
    const id = fieldIdFromEvent(ev);
    if (!id) return;
    const val = ev.target && ev.target.value != null ? String(ev.target.value) : "";
    callHost(
      [
        "apply_text_input_changed",
        "text_input_changed",
        "product_apply_text_input_changed",
        "form_apply_text_input_changed",
      ],
      id,
      val
    );
    pullAndApplyPatches();
    root.setAttribute("data-keel-form", "live");
  };

  const onFocusOut = (ev) => {
    const id = fieldIdFromEvent(ev);
    if (!id) return;
    // relatedTarget still inside mount → keep focus chain
    const rt = ev.relatedTarget;
    if (rt && root.contains(rt) && rt.closest && rt.closest("textarea[data-keel-id], input[data-keel-id]")) {
      return;
    }
    callHost(["blur_text_fields", "product_blur_text_fields", "form_blur_text_fields"]);
    pullAndApplyPatches();
  };

  root.addEventListener("focusin", onFocusIn, true);
  root.addEventListener("input", onInput, true);
  root.addEventListener("focusout", onFocusOut, true);
  if (opts.mark !== false) root.setAttribute("data-keel-form-bound", "1");

  return () => {
    root.removeEventListener("focusin", onFocusIn, true);
    root.removeEventListener("input", onInput, true);
    root.removeEventListener("focusout", onFocusOut, true);
    root.removeAttribute("data-keel-form-bound");
  };
}


/**
 * W-HYDR-1: hydrate a HostDocument island without wiping SSR markup.
 * Seeds host Dom mirror (if provided), marks data-keel-ssr/island, binds forms.
 * Continuous rAF tick is opt-in (opts.tick === true) for product canvas style hosts.
 */
export function hydrateInteractiveIsland(host, mount, opts = {}) {
  if (!mount) return { stop() {}, mount: null };
  ensureFocusStyles();
  mount.setAttribute("data-keel-ssr", "1");
  mount.setAttribute("data-keel-island", opts.kind || "interactive");
  if (typeof host.seed_dom_mirror === "function") {
    try { host.seed_dom_mirror(); } catch (e) { console.warn("seed_dom_mirror", e); }
  } else if (typeof host.form_demo_seed_dom_mirror === "function") {
    try { host.form_demo_seed_dom_mirror(); } catch (_) {}
  }
  // Optional one-shot patch apply with preserveRoot (should be empty after seed).
  const raw =
    (typeof host.product_dom_patches_json === "function" && host.product_dom_patches_json()) ||
    (typeof host.form_demo_dom_patches_json === "function" && host.form_demo_dom_patches_json()) ||
    (typeof host.commit_dom_patches_json === "function" && host.commit_dom_patches_json()) ||
    null;
  if (raw) {
    try {
      let patches = typeof raw === "string" ? JSON.parse(raw || "[]") : raw;
      if (patches && patches.patches) patches = patches.patches;
      if (Array.isArray(patches) && patches.length) {
        for (const p of patches) {
          if (p && p.op === "replace_all") applyDomOps(mount, p.ops || [], { preserveRoot: true });
          else applyDomPatches(mount, [p]);
        }
      }
    } catch (e) {
      console.warn("island hydrate patches", e);
    }
  }
  mount.removeAttribute("data-keel-ssr");
  mount.setAttribute("data-keel-hydrated", "1");
  const unbindForm =
    opts.bindForms === false ? () => {} : bindTextFieldHost(host, mount);
  let ctrl = null;
  if (opts.tick) {
    ctrl = startDomCommitHost(host, { ...opts, mount, bindForms: false });
  }
  return {
    mount,
    stop() {
      unbindForm();
      if (ctrl && ctrl.stop) ctrl.stop();
    },
  };
}

/** Hydrate SSR Dom commit without first-frame wipe. */
export function hydrateDomCommitHost(host, opts = {}) {
  ensureFocusStyles();
  let mount = opts.mount || document.getElementById("keel-dom-root");
  if (!mount) {
    mount = document.createElement("div");
    mount.id = "keel-dom-root";
    document.body.appendChild(mount);
  }
  if (opts.ssr !== false) mount.setAttribute("data-keel-ssr", "1");
  return startDomCommitHost(host, { ...opts, mount });
}


/**
 * W-A11Y restore-focus stack + dialog focus trap (HostDocument).
 * - On modal bind: push previously focused element (same pathname).
 * - On Escape / explicit pop: restore if still in document.
 * - Soft-nav clears stack (elements are gone with the route).
 * Escape still dispatches keel:dialog-escape for product/AppView dismiss policy.
 */

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** @type {{ el: Element, dialogId: string|null, path: string }[]} */
const restoreFocusStack = [];

export function pushRestoreFocus(el, dialogId) {
  if (!el || typeof el.focus !== "function") return;
  if (el === document.body || el === document.documentElement) return;
  restoreFocusStack.push({
    el,
    dialogId: dialogId || null,
    path: location.pathname,
  });
}

export function popRestoreFocus(dialogId) {
  let entry = null;
  if (dialogId) {
    for (let i = restoreFocusStack.length - 1; i >= 0; i--) {
      if (restoreFocusStack[i].dialogId === dialogId) {
        entry = restoreFocusStack.splice(i, 1)[0];
        break;
      }
    }
  } else {
    entry = restoreFocusStack.pop() || null;
  }
  if (!entry) return false;
  if (entry.path !== location.pathname) return false;
  try {
    if (document.contains(entry.el)) {
      entry.el.focus({ preventScroll: true });
      return true;
    }
  } catch (_) {}
  return false;
}

/**
 * Inert siblings along the ancestor chain so only the modal dialog remains interactive.
 * Uses element.inert when available; falls back to aria-hidden + data-keel-inert-owner.
 */
/**
 * Optional portal host for modal dialogs (under #keel-root, out of document flow).
 * View IR remains SSOT; host reparents the committed DOM node for stacking/a11y.
 */
export function ensureModalPortalRoot() {
  const shell = document.getElementById("keel-root") || document.body;
  let portal = document.getElementById("keel-modal-root");
  if (!portal) {
    portal = document.createElement("div");
    portal.id = "keel-modal-root";
    portal.setAttribute("data-keel-surface", "modal-root");
    portal.setAttribute("data-keel-portal", "1");
    shell.appendChild(portal);
  }
  // W-A11Y residual: shadow isolation for portaled modals (open mode keeps AT/focus).
  ensureModalShadowHost(portal);
  return portal;
}

/**
 * Attach open ShadowRoot on modal portal and inject closed dialog chrome CSS.
 * Product View IR stays SSOT; isolation is host commit only (no dual UI framework).
 */
export function ensureModalShadowHost(portal) {
  if (!portal) portal = ensureModalPortalRootLight();
  if (!portal) return null;
  portal.setAttribute("data-keel-shadow", "open");
  if (typeof portal.attachShadow !== "function") {
    // Legacy engines: light portal only.
    portal._keelShadowHost = portal;
    return portal;
  }
  if (!portal.shadowRoot) {
    try {
      portal.attachShadow({ mode: "open" });
    } catch (_) {
      portal._keelShadowHost = portal;
      return portal;
    }
  }
  const root = portal.shadowRoot;
  if (!root) {
    portal._keelShadowHost = portal;
    return portal;
  }
  let style = root.querySelector("style[data-keel-modal-shadow-css]");
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("data-keel-modal-shadow-css", "1");
    // Minimal closed chrome — mirrors host_document dialog surfaces for isolated tree.
    style.textContent = `
:host {
  position: fixed;
  inset: 0;
  z-index: 1090;
  pointer-events: none;
  display: block;
}
[data-keel-shadow-host="1"] {
  pointer-events: none;
  position: fixed;
  inset: 0;
  z-index: 1090;
}
[data-keel-surface="dialog"], [role="dialog"] {
  pointer-events: auto;
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  max-width: min(28rem, 92vw);
  max-height: min(80vh, 40rem);
  overflow: auto;
  margin: 0;
  padding: 1rem 1.1rem;
  border-radius: 12px;
  border: 1px solid rgba(126,194,255,.22);
  background: rgba(14,18,28,.96);
  color: #e8eefc;
  box-shadow: 0 18px 50px rgba(0,0,0,.45);
}
[data-keel-modal-open="1"] {
  outline: 2px solid rgba(126,194,255,.35);
  outline-offset: 2px;
}
`;
    root.appendChild(style);
  }
  let host = root.getElementById("keel-modal-shadow-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "keel-modal-shadow-host";
    host.setAttribute("data-keel-shadow-host", "1");
    root.appendChild(host);
  }
  portal._keelShadowHost = host;
  return host;
}

function ensureModalPortalRootLight() {
  const shell = document.getElementById("keel-root") || document.body;
  let portal = document.getElementById("keel-modal-root");
  if (!portal) {
    portal = document.createElement("div");
    portal.id = "keel-modal-root";
    portal.setAttribute("data-keel-surface", "modal-root");
    portal.setAttribute("data-keel-portal", "1");
    shell.appendChild(portal);
  }
  return portal;
}

/** Climb out of open ShadowRoots to the light-DOM host element. */
export function lightDomHost(el) {
  let n = el;
  while (n) {
    const root = n.getRootNode && n.getRootNode();
    if (root && root !== document && root.host) {
      n = root.host;
      continue;
    }
    break;
  }
  return n;
}

export function portalModalDialog(dialogEl) {
  if (!dialogEl || dialogEl.dataset.keelPortaled === "1") return;
  const homeParent = dialogEl.parentNode;
  if (!homeParent) return;
  dialogEl._keelPortalHome = {
    parent: homeParent,
    next: dialogEl.nextSibling,
  };
  const portal = ensureModalPortalRoot();
  const host = ensureModalShadowHost(portal) || portal;
  host.appendChild(dialogEl);
  dialogEl.dataset.keelPortaled = "1";
  dialogEl.dataset.keelShadowIsolated = host !== portal ? "1" : "0";
}

export function unportalModalDialog(dialogEl) {
  if (!dialogEl || dialogEl.dataset.keelPortaled !== "1") return;
  const home = dialogEl._keelPortalHome;
  delete dialogEl.dataset.keelPortaled;
  delete dialogEl._keelPortalHome;
  if (home && home.parent && document.contains(home.parent)) {
    if (home.next && home.next.parentNode === home.parent) {
      home.parent.insertBefore(dialogEl, home.next);
    } else {
      home.parent.appendChild(dialogEl);
    }
  }
}

export function setModalBackdropInert(dialogEl, enable) {
  if (!dialogEl) return;
  const owner =
    dialogEl.id || dialogEl.getAttribute("data-keel-id") || "dialog";
  // When dialog lives in modal shadow, start inert walk from light portal host.
  let node = lightDomHost(dialogEl) || dialogEl;
  const root = document.getElementById("keel-root") || document.body;
  while (node && node !== root && node.parentElement) {
    const parent = node.parentElement;
    for (const child of Array.from(parent.children)) {
      if (child === node) continue;
      if (enable) {
        if (!child.hasAttribute("data-keel-inert-owner")) {
          child.setAttribute("data-keel-inert-owner", owner);
          try {
            child.inert = true;
          } catch (_) {
            child.setAttribute("inert", "");
          }
          child.setAttribute("aria-hidden", "true");
        }
      } else if (child.getAttribute("data-keel-inert-owner") === owner) {
        try {
          child.inert = false;
        } catch (_) {}
        child.removeAttribute("inert");
        child.removeAttribute("aria-hidden");
        child.removeAttribute("data-keel-inert-owner");
      }
    }
    node = parent;
    if (node === document.documentElement) break;
  }
}

export function clearAllModalBackdropInert() {
  document.querySelectorAll("[data-keel-inert-owner]").forEach((el) => {
    try {
      el.inert = false;
    } catch (_) {}
    el.removeAttribute("inert");
    el.removeAttribute("aria-hidden");
    el.removeAttribute("data-keel-inert-owner");
  });
}


/** Open modal stack (bottom → top). Top receives trap + highest z-index. */
const modalStack = [];

export function modalStackDepth() {
  return modalStack.length;
}

export function topModalDialog() {
  return modalStack.length ? modalStack[modalStack.length - 1] : null;
}

function reindexModalStack() {
  const base = 1100;
  modalStack.forEach((el, i) => {
    if (!el || !el.style) return;
    const z = base + i * 10;
    el.style.zIndex = String(z);
    el.setAttribute("data-keel-modal-depth", String(i));
    el.style.setProperty("--keel-modal-z", String(z));
    // Only the top modal is "open" for inert purposes; lower stay elevated but not inert owners.
    if (i === modalStack.length - 1) {
      el.setAttribute("data-keel-modal-open", "1");
    } else {
      el.removeAttribute("data-keel-modal-open");
    }
  });
}

export function pushModalStack(dialogEl) {
  if (!dialogEl) return;
  const i = modalStack.indexOf(dialogEl);
  if (i >= 0) modalStack.splice(i, 1);
  modalStack.push(dialogEl);
  reindexModalStack();
}

function scrubModalEl(el) {
  if (!el) return;
  el.removeAttribute("data-keel-modal-open");
  el.removeAttribute("data-keel-modal-depth");
  try {
    el.style.removeProperty("z-index");
    el.style.removeProperty("--keel-modal-z");
  } catch (_) {}
}

export function popModalStack(dialogEl) {
  if (!dialogEl) {
    const el = modalStack.pop();
    scrubModalEl(el);
    reindexModalStack();
    return el || null;
  }
  const i = modalStack.indexOf(dialogEl);
  if (i >= 0) modalStack.splice(i, 1);
  scrubModalEl(dialogEl);
  reindexModalStack();
  return dialogEl;
}

export function clearModalStack() {
  while (modalStack.length) {
    const el = modalStack.pop();
    if (!el) continue;
    el.removeAttribute("data-keel-modal-open");
    el.removeAttribute("data-keel-modal-depth");
    try {
      el.style.removeProperty("z-index");
      el.style.removeProperty("--keel-modal-z");
    } catch (_) {}
    unportalModalDialog(el);
  }
}


export function clearRestoreFocusStack() {
  restoreFocusStack.length = 0;
  clearAllModalBackdropInert();
  clearModalStack();
}

export function restoreFocusStackDepth() {
  return restoreFocusStack.length;
}

export function bindDialogFocusTrap(dialogEl, opts = {}) {
  if (!dialogEl || dialogEl.dataset.keelFocusTrap === "1") {
    return () => {};
  }
  const dialogId =
    dialogEl.id || dialogEl.getAttribute("data-keel-id") || null;
  const isModal =
    dialogEl.getAttribute("aria-modal") === "true" ||
    dialogEl.getAttribute("aria-modal") === "";
  const wantInert = opts.inertBackground !== false && isModal;

  dialogEl.dataset.keelFocusTrap = "1";
  if (!dialogEl.hasAttribute("tabindex")) dialogEl.setAttribute("tabindex", "-1");

  function focusables() {
    return Array.from(dialogEl.querySelectorAll(FOCUSABLE)).filter(
      (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
    );
  }

  let suppressActivate = false;

  function activateModal() {
    if (suppressActivate) return;
    if (dialogEl.dataset.keelModalActive === "1") {
      // Already open: only raise to top if covered by another modal.
      if (topModalDialog() !== dialogEl) {
        for (const el of modalStack.slice()) {
          if (el !== dialogEl) setModalBackdropInert(el, false);
        }
        pushModalStack(dialogEl);
        if (wantInert) setModalBackdropInert(dialogEl, true);
      }
      return;
    }
    const prev =
      document.activeElement && document.activeElement !== dialogEl
        ? document.activeElement
        : null;
    if (prev && !dialogEl.contains(prev)) {
      pushRestoreFocus(prev, dialogId);
    }
    // Lower modals release inert ownership; top re-applies.
    for (const el of modalStack.slice()) {
      if (el !== dialogEl) setModalBackdropInert(el, false);
    }
    if (wantInert && opts.portal !== false) {
      portalModalDialog(dialogEl);
    }
    pushModalStack(dialogEl);
    if (wantInert) {
      setModalBackdropInert(dialogEl, true);
    }
    dialogEl.dataset.keelModalActive = "1";
  }

  function deactivateModal() {
    if (dialogEl.dataset.keelModalActive !== "1") return;
    if (wantInert) setModalBackdropInert(dialogEl, false);
    popModalStack(dialogEl);
    if (wantInert && opts.portal !== false) {
      unportalModalDialog(dialogEl);
    }
    delete dialogEl.dataset.keelModalActive;
  }

  function restore() {
    if (opts.restoreOnEscape === false) return;
    popRestoreFocus(dialogId);
  }

  function onKeyDown(ev) {
    if (ev.key === "Escape") {
      // Only the top modal handles Escape (stack discipline).
      if (topModalDialog() && topModalDialog() !== dialogEl) return;
      document.dispatchEvent(
        new CustomEvent("keel:dialog-escape", {
          detail: { id: dialogId },
        })
      );
      if (opts.closeOnEscape !== false && typeof opts.onEscape === "function") {
        opts.onEscape(dialogEl);
      }
      deactivateModal();
      // Prevent restore-focus into a lower modal from immediately re-stacking this cycle.
      suppressActivate = true;
      restore();
      setTimeout(() => {
        suppressActivate = false;
      }, 0);
      return;
    }
    if (ev.key !== "Tab") return;
    if (!opts.trapWhenInactive) {
      if (dialogEl.dataset.keelModalActive !== "1") return;
      if (topModalDialog() && topModalDialog() !== dialogEl) return;
    }
    const list = focusables();
    if (!list.length) {
      ev.preventDefault();
      dialogEl.focus();
      return;
    }
    const first = list[0];
    const last = list[list.length - 1];
    const active = document.activeElement;
    if (ev.shiftKey) {
      if (active === first || !dialogEl.contains(active)) {
        ev.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      ev.preventDefault();
      first.focus();
    }
  }

  function onFocusIn() {
    activateModal();
  }

  function onFocusOut(ev) {
    const rt = ev.relatedTarget;
    if (rt && dialogEl.contains(rt)) return;
    // Moving focus into another modal in the stack must not dismiss this one.
    if (rt) {
      const other = rt.closest && rt.closest('[role="dialog"], [data-keel-surface="dialog"]');
      if (other && other !== dialogEl) return;
    }
    // True modals stay on the stack until Escape/unbind (React/Solid dialog discipline).
    // Non-modal / explicit dismissOnFocusOut may release.
    if (wantInert && opts.dismissOnFocusOut !== true) return;
    if (opts.inertWhileFocused !== false) {
      deactivateModal();
    }
  }

  dialogEl.addEventListener("keydown", onKeyDown);
  dialogEl.addEventListener("focusin", onFocusIn);
  dialogEl.addEventListener("focusout", onFocusOut);

  // Auto-focus only when explicitly requested (real modal open), not on page load bind.
  if (opts.autoFocus) {
    try {
      const list = focusables();
      (list[0] || dialogEl).focus({ preventScroll: true });
    } catch (_) {}
    activateModal();
  }

  return () => {
    dialogEl.removeEventListener("keydown", onKeyDown);
    dialogEl.removeEventListener("focusin", onFocusIn);
    dialogEl.removeEventListener("focusout", onFocusOut);
    deactivateModal();
    delete dialogEl.dataset.keelFocusTrap;
    if (opts.restoreOnUnbind) restore();
  };
}

export function bindModalDialogs(root = document, opts = {}) {
  const scope = root && root.querySelectorAll ? root : document;
  const sel =
    '[role="dialog"][aria-modal="true"], [data-keel-surface="dialog"][aria-modal="true"]';
  const list = [];
  scope.querySelectorAll(sel).forEach((el) => list.push(el));
  // Portaled modals live under open ShadowRoot on #keel-modal-root.
  const portal = document.getElementById("keel-modal-root");
  if (portal && portal.shadowRoot && portal.shadowRoot.querySelectorAll) {
    portal.shadowRoot.querySelectorAll(sel).forEach((el) => {
      if (list.indexOf(el) < 0) list.push(el);
    });
  }
  const unbinds = [];
  list.forEach((el) => {
    unbinds.push(bindDialogFocusTrap(el, opts));
  });
  return () => unbinds.forEach((u) => u && u());
}

/**
 * Host L0: forward pointer events to a pure session stepper (wasm/product).
 * Engine owns selection SSOT via plan_pointer_session_step; this only captures.
 * Residual: product-specific wasm intent queue / setPointerCapture policies.
 */
export function keelBindPointerSelectSession(rootEl, opts) {
  const o = opts || {};
  const root = rootEl || (typeof document !== "undefined" ? document.getElementById("keel-root") : null);
  if (!root || typeof root.addEventListener !== "function") return () => {};
  const designPoint = o.designPoint || ((ev) => ({ x: ev.offsetX, y: ev.offsetY }));
  const onStep = typeof o.onStep === "function" ? o.onStep : null;
  let session = o.session || null;
  const pointerIdOf = (ev) => (ev.pointerId != null ? ev.pointerId : 1);

  function emit(kind, ev, extra) {
    const p = designPoint(ev);
    const event = Object.assign(
      { kind, pointer_id: pointerIdOf(ev), x: p.x, y: p.y },
      extra || {}
    );
    if (onStep) {
      const plan = onStep(session, event, ev);
      if (plan && plan.session !== undefined) session = plan.session;
      if (plan && plan.patches && o.applyPatches) {
        try { o.applyPatches(plan.patches); } catch (_) {}
      }
      return plan;
    }
    try {
      root.dispatchEvent(
        new CustomEvent("keel:pointer-session", { detail: { session, event }, bubbles: true })
      );
    } catch (_) {}
    return null;
  }

  function onDown(ev) {
    try { root.setPointerCapture && root.setPointerCapture(ev.pointerId); } catch (_) {}
    emit("down", ev, { additive: !!(ev.shiftKey || ev.metaKey || ev.ctrlKey) });
  }
  function onMove(ev) {
    if (!session || !session.captured) return;
    emit("move", ev, {});
  }
  function onUp(ev) {
    emit("up", ev, {
      drop_parent_id: o.dropParentId || null,
      drop_before_id: o.dropBeforeId || null,
    });
    try { root.releasePointerCapture && root.releasePointerCapture(ev.pointerId); } catch (_) {}
  }
  function onCancel(ev) {
    emit("cancel", ev, {});
    try { root.releasePointerCapture && root.releasePointerCapture(ev.pointerId); } catch (_) {}
  }

  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerup", onUp);
  root.addEventListener("pointercancel", onCancel);
  return function keelUnbindPointerSelectSession() {
    root.removeEventListener("pointerdown", onDown);
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerup", onUp);
    root.removeEventListener("pointercancel", onCancel);
  };
}

/**
 * Host L0 wasm intent-queue bind for pointer session.
 * Collects ui.pointer.* intent envelopes for product/wasm drain.
 * Pair with PointerIntentBridge + handle_ui_pointer_intents on the engine side
 * (SSOT selection + default Dom Move apply from ui.pointer.drop).
 */
export function keelBindPointerSelectIntentQueue(rootEl, opts) {
  const o = opts || {};
  const queue = [];
  let session = o.session || null;
  const unbind = keelBindPointerSelectSession(rootEl, {
    session,
    designPoint: o.designPoint,
    dropParentId: o.dropParentId,
    dropBeforeId: o.dropBeforeId,
    applyPatches: o.applyPatches,
    onStep(sess, event, ev) {
      // Prefer product-provided pure stepper (wasm export wrapping plan_pointer_session_step /
      // PointerIntentBridge). Fallback: queue raw host events for later wasm drain.
      let plan = null;
      let intents = null;
      if (typeof o.stepBridge === "function") {
        const out = o.stepBridge(sess, event, ev);
        if (out) {
          plan = out.plan || out;
          session = out.session !== undefined ? out.session : (plan && plan.session) || sess;
          intents = out.intents || null;
        }
      } else if (typeof o.onStep === "function") {
        plan = o.onStep(sess, event, ev);
        if (plan && plan.session !== undefined) session = plan.session;
      } else {
        session = sess;
      }
      const envelope = {
        action: intents && intents.length ? intents[0].action : "ui.pointer." + String(event.kind || "move"),
        priority: "input",
        event,
        session,
        plan,
        intents: intents || [
          {
            action: "ui.pointer." + String(event.kind || "move"),
            priority: "input",
            payload: event,
            tick: 0,
          },
        ],
      };
      queue.push(envelope);
      if (typeof o.onIntent === "function") {
        try { o.onIntent(envelope); } catch (_) {}
      }
      if (plan && plan.patches && o.applyPatches) {
        try { o.applyPatches(plan.patches); } catch (_) {}
      }
      return plan ? Object.assign({}, plan, { session }) : { session };
    },
  });
  return {
    unbind: unbind || (() => {}),
    drain() {
      return queue.splice(0, queue.length);
    },
    peek() {
      return queue.slice();
    },
    get session() {
      return session;
    },
  };
}

/**
 * Host L0: same-origin multi-tab selection sync via BroadcastChannel.
 * Pair with plan_selection_sync_publish / apply_selection_sync_envelope (engine).
 * Residual: cross-origin COOP/COEP + SharedWorker selection broker.
 */
export function keelBindSelectionSyncChannel(opts) {
  const o = opts || {};
  const channelName = o.channel || "keel-ui-selection-sync";
  const originId =
    o.originId ||
    (typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : "tab-" + String(Math.random()).slice(2));
  let seq = Number(o.seq) || 0;
  let lastApplied = null; // { origin, seq }
  let bc = null;
  if (typeof BroadcastChannel === "function") {
    try {
      bc = new BroadcastChannel(channelName);
    } catch (_) {
      bc = null;
    }
  }
  const onRemote = typeof o.onRemote === "function" ? o.onRemote : null;
  if (bc) {
    bc.onmessage = function (ev) {
      const data = ev && ev.data;
      if (!data || typeof data !== "object") return;
      if (data.origin_id === originId) return;
      if (
        lastApplied &&
        lastApplied.origin === data.origin_id &&
        Number(data.seq) <= lastApplied.seq
      ) {
        return;
      }
      lastApplied = { origin: String(data.origin_id || ""), seq: Number(data.seq) || 0 };
      if (onRemote) {
        try {
          onRemote(data, { originId, lastApplied });
        } catch (_) {}
      }
    };
  }
  return {
    originId,
    channelName,
    available: !!bc,
    publish(federationOrEnvelope) {
      if (!bc) return { ok: false, reason: "no_broadcast_channel" };
      seq += 1;
      let envelope = federationOrEnvelope;
      if (envelope && envelope.federation == null && envelope.focused_surface != null) {
        // raw federation snapshot
        envelope = {
          origin_id: originId,
          seq,
          channel: channelName,
          federation: federationOrEnvelope,
        };
      } else if (envelope && typeof envelope === "object") {
        envelope = Object.assign({}, envelope, {
          origin_id: envelope.origin_id || originId,
          seq: envelope.seq != null ? envelope.seq : seq,
          channel: envelope.channel || channelName,
        });
        if (envelope.seq > seq) seq = envelope.seq;
      } else {
        return { ok: false, reason: "bad_payload" };
      }
      try {
        bc.postMessage(envelope);
        return { ok: true, envelope };
      } catch (e) {
        return { ok: false, reason: String(e && e.message ? e.message : e) };
      }
    },
    close() {
      try {
        if (bc) bc.close();
      } catch (_) {}
      bc = null;
    },
  };
}

/**
 * Host L0: cross-origin selection sync via window.postMessage.
 * Pair with plan_selection_post_message_publish / apply_selection_post_message_envelope.
 * Prefer BroadcastChannel for same-origin; use this when peers are cross-origin and
 * isolation headers from plan_selection_cross_origin_isolation are in effect.
 * Residual: live crossOriginIsolated proof + SharedWorker broker.
 */
export function keelPlanSelectionIsolationHeaders() {
  return {
    cross_origin_opener_policy: "same-origin",
    cross_origin_embedder_policy: "require-corp",
    cross_origin_resource_policy: "cross-origin",
    isolation_requested: true,
  };
}

export function keelBindSelectionPostMessageSync(opts) {
  const o = opts || {};
  const originId =
    o.originId ||
    (typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : "pm-" + String(Math.random()).slice(2));
  let seq = Number(o.seq) || 0;
  const allowed = Array.isArray(o.allowedOrigins) ? o.allowedOrigins.slice() : [];
  const peers = Array.isArray(o.peers) ? o.peers.slice() : []; // [{win, origin}]
  const onRemote = typeof o.onRemote === "function" ? o.onRemote : null;
  let lastApplied = null;
  function onMessage(ev) {
    const data = ev && ev.data;
    if (!data || typeof data !== "object") return;
    if (data.kind !== "keel.ui.selection.sync") return;
    if (allowed.length && allowed.indexOf(ev.origin) < 0) return;
    if (data.sync && data.sync.origin_id === originId) return;
    const s = data.sync || {};
    if (
      lastApplied &&
      lastApplied.origin === s.origin_id &&
      Number(s.seq) <= lastApplied.seq
    ) {
      return;
    }
    lastApplied = { origin: String(s.origin_id || ""), seq: Number(s.seq) || 0 };
    if (onRemote) {
      try {
        onRemote(data, { eventOrigin: ev.origin, originId, lastApplied });
      } catch (_) {}
    }
  }
  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("message", onMessage);
  }
  return {
    originId,
    isolation: keelPlanSelectionIsolationHeaders(),
    publish(federation, targetOrigin) {
      seq += 1;
      const envelope = {
        kind: "keel.ui.selection.sync",
        target_origin: targetOrigin || "*",
        sync: {
          origin_id: originId,
          seq,
          channel: "keel-ui-selection-sync",
          federation: federation,
        },
      };
      const list = peers.length
        ? peers
        : targetOrigin
          ? [{ win: null, origin: targetOrigin }]
          : [];
      let sent = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const win = p.win || (typeof window !== "undefined" ? window.opener || window.parent : null);
        if (!win || win === window) continue;
        try {
          win.postMessage(envelope, p.origin || targetOrigin || "*");
          sent++;
        } catch (_) {}
      }
      return { ok: sent > 0, sent, envelope };
    },
    close() {
      if (typeof window !== "undefined" && window.removeEventListener) {
        window.removeEventListener("message", onMessage);
      }
    },
  };
}

/**
 * Host L0: measure live isolation + SharedWorker availability for selection sync.
 * Does not claim production isolation soak; reports browser flags only.
 */
export function keelMeasureSelectionIsolation() {
  const g = typeof globalThis !== "undefined" ? globalThis : {};
  let coop = null;
  let coep = null;
  try {
    if (typeof document !== "undefined") {
      const mCoop = document.querySelector('meta[http-equiv="Cross-Origin-Opener-Policy" i]');
      const mCoep = document.querySelector('meta[http-equiv="Cross-Origin-Embedder-Policy" i]');
      if (mCoop) coop = mCoop.getAttribute("content");
      if (mCoep) coep = mCoep.getAttribute("content");
    }
  } catch (_) {}
  return {
    cross_origin_isolated: !!g.crossOriginIsolated,
    shared_array_buffer: typeof SharedArrayBuffer === "function",
    shared_worker: typeof SharedWorker === "function",
    broadcast_channel: typeof BroadcastChannel === "function",
    coop_effective: coop,
    coep_effective: coep,
    isolation: keelPlanSelectionIsolationHeaders(),
  };
}

/**
 * Host L0: SharedWorker selection broker bind (fallback: BroadcastChannel).
 * Worker script: /keel-shared-selection-worker.js
 */
export function keelBindSelectionSharedWorker(opts) {
  const o = opts || {};
  const originId =
    o.originId ||
    (typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : "sw-" + String(Math.random()).slice(2));
  let seq = Number(o.seq) || 0;
  const onRemote = typeof o.onRemote === "function" ? o.onRemote : null;
  let worker = null;
  let port = null;
  let mode = "none";
  const measure = keelMeasureSelectionIsolation();
  if (typeof SharedWorker === "function" && !o.forceBroadcast) {
    try {
      worker = new SharedWorker(
        o.worker_script_hint || "/keel-shared-selection-worker.js",
        { name: "keel-selection" }
      );
      port = worker.port;
      port.onmessage = function (ev) {
        const data = ev && ev.data;
        if (!data || typeof data !== "object") return;
        if (data.op === "remote" && data.envelope && onRemote) {
          try {
            onRemote(data.envelope, { from_client: data.from_client, mode: "shared_worker" });
          } catch (_) {}
        }
      };
      port.start && port.start();
      port.postMessage({ op: "hello", client_id: originId });
      mode = "shared_worker";
    } catch (e) {
      console.warn("keelBindSelectionSharedWorker", e);
      worker = null;
      port = null;
    }
  }
  let bcBind = null;
  if (mode === "none") {
    bcBind = keelBindSelectionSyncChannel({
      originId,
      channel: o.channel,
      onRemote: function (env, meta) {
        if (onRemote) onRemote(env, Object.assign({ mode: "broadcast" }, meta || {}));
      },
    });
    mode = bcBind.available ? "broadcast" : "none";
  }
  return {
    originId,
    mode,
    measure,
    sharedWorkerActive: mode === "shared_worker",
    publish(federation) {
      seq += 1;
      const envelope = {
        origin_id: originId,
        seq,
        channel: "keel-ui-selection-sync",
        federation: federation,
      };
      if (port) {
        try {
          port.postMessage({ op: "publish", client_id: originId, envelope: envelope });
          return { ok: true, mode: "shared_worker", envelope };
        } catch (e) {
          return { ok: false, reason: String(e && e.message ? e.message : e) };
        }
      }
      if (bcBind) return bcBind.publish(envelope);
      return { ok: false, reason: "no_transport" };
    },
    close() {
      try {
        if (port) port.close && port.close();
      } catch (_) {}
      if (bcBind && bcBind.close) bcBind.close();
    },
  };
}


/** W-DOM wall-clock harness plan (mirrors plan_dom_multicommit_wallclock_harness). */
export function keelPlanDomMulticommitWallclock(iterations) {
  const iters = Math.max(1, Math.min(500, Number(iterations) || 25));
  return {
    iterations: iters,
    scenarios: [
      "dom.wall.1k_set_text",
      "dom.wall.512_append",
      "dom.wall.remove_middle",
      "dom.wall.reorder_move",
    ],
    residual: "not_js_framework_benchmark_placement; host_apply plane is noise-dependent",
    plane: "host_apply",
  };
}

function wallclockMedian(xs) {
  if (!xs.length) return 0;
  const a = xs.slice().sort((x, y) => x - y);
  return a[Math.floor(a.length / 2)];
}

/**
 * Host-plane wall-clock: applyDomPatches on offscreen root.
 * Synthetic patches mirror structural oracle shapes (SetText/Insert/Remove/Move).
 * Not a krausest score — diagnostic only.
 */
export function keelRunDomMulticommitWallclockHost(opts) {
  opts = opts || {};
  const plan = opts.plan || keelPlanDomMulticommitWallclock(opts.iterations || 25);
  const iters = plan.iterations || 25;
  const root = document.createElement("div");
  root.setAttribute("data-keel-dom-wallclock", "1");
  root.style.cssText = "position:fixed;left:-10000px;top:0;width:400px;height:800px;opacity:0;pointer-events:none";
  document.documentElement.appendChild(root);

  function measure(fn) {
    const times = [];
    for (let i = 0; i < iters; i++) {
      const t0 = performance.now();
      fn();
      times.push(Math.round((performance.now() - t0) * 1e6)); // ns-ish via us*1000
    }
    return {
      iterations: iters,
      median_ns: wallclockMedian(times),
      min_ns: Math.min.apply(null, times),
      max_ns: Math.max.apply(null, times),
    };
  }

  const samples = [];

  // Seed 64-row list for host apply (smaller than 1k for browser cost honesty).
  function seedRows(n) {
    const ops = [{ op: "open", tag: "div", id: "list", layout: "stack" }];
    for (let i = 0; i < n; i++) {
      ops.push({ op: "open", tag: "button", id: "row-" + i, text: "v" + i, role: "button" });
      ops.push({ op: "close", tag: "button" });
    }
    ops.push({ op: "close", tag: "div" });
    applyDomPatches(root, [{ op: "replace_all", ops: ops }]);
  }

  seedRows(64);
  {
    const m = measure(() => {
      applyDomPatches(root, [{ op: "set_text", id: "row-7", text: "v7*" }]);
    });
    samples.push(Object.assign({
      id: "dom.wall.host_set_text",
      structural_pass: true,
      note: "Host plane: applyDomPatches SetText on 64-row seed",
    }, m));
  }
  {
    const m = measure(() => {
      applyDomPatches(root, [{
        op: "insert",
        parent_id: "list",
        ops: [
          { op: "open", tag: "button", id: "row-append", text: "append", role: "button" },
          { op: "close", tag: "button" },
        ],
      }]);
    });
    samples.push(Object.assign({
      id: "dom.wall.host_append_insert",
      structural_pass: true,
      note: "Host plane: applyDomPatches Insert",
    }, m));
  }
  {
    const m = measure(() => {
      applyDomPatches(root, [{ op: "remove", id: "row-3" }]);
      // re-seed row so next iter can remove again
      applyDomPatches(root, [{
        op: "insert",
        parent_id: "list",
        index: 3,
        ops: [
          { op: "open", tag: "button", id: "row-3", text: "v3", role: "button" },
          { op: "close", tag: "button" },
        ],
      }]);
    });
    samples.push(Object.assign({
      id: "dom.wall.host_remove",
      structural_pass: true,
      note: "Host plane: applyDomPatches Remove (+ reinsert restore)",
    }, m));
  }

  try { root.remove(); } catch (_) {}
  const report = {
    plan: plan,
    samples: samples,
    residual: plan.residual,
    plane: "host_apply",
  };
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.setAttribute(
      "data-keel-dom-wallclock",
      JSON.stringify({
        plane: "host_apply",
        n: samples.length,
        medians: samples.map((s) => s.median_ns),
      }).slice(0, 500)
    );
  }
  return report;
}

/** Mount dogfood controls on #dom_bench_oracles (website showcase). */
export function keelDomMulticommitWallclockMountControls(mount) {
  const el =
    mount ||
    document.getElementById("dom_bench_oracles") ||
    document.querySelector("[data-keel-dom-bench]");
  if (!el || el.dataset.keelDomWallMounted === "1") return null;
  el.dataset.keelDomWallMounted = "1";
  const bar = document.createElement("div");
  bar.id = "dom_wallclock_bar";
  bar.setAttribute("data-keel-layout", "row");
  bar.style.cssText = "gap:8px;flex-wrap:wrap;margin-top:8px";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Run host wall-clock";
  const out = document.createElement("pre");
  out.id = "dom_wallclock_out";
  out.setAttribute("aria-label", "Dom wall-clock samples");
  out.tabIndex = 0;
  out.style.cssText = "max-height:160px;overflow:auto;font-size:12px;opacity:.9";
  btn.addEventListener("click", () => {
    const report = keelRunDomMulticommitWallclockHost({ iterations: 20 });
    out.textContent = JSON.stringify(report, null, 0).slice(0, 1800);
    el.setAttribute("data-keel-dom-wallclock", "ran");
    el.setAttribute("data-keel-dom-wallclock-n", String((report.samples || []).length));
  });
  bar.appendChild(btn);
  el.appendChild(bar);
  el.appendChild(out);
  return { el, bar, out };
}

if (typeof window !== "undefined") {
  window.keelPlanDomMulticommitWallclock = keelPlanDomMulticommitWallclock;
  window.keelRunDomMulticommitWallclockHost = keelRunDomMulticommitWallclockHost;
  window.keelDomMulticommitWallclockMountControls = keelDomMulticommitWallclockMountControls;
  function bootWall() {
    try {
      keelDomMulticommitWallclockMountControls();
    } catch (e) {
      console.warn("dom wallclock mount", e);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootWall);
  else bootWall();
  document.addEventListener("keel:route", bootWall);
}
