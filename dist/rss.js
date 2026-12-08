const Q = () => typeof crypto < "u" && typeof crypto.randomUUID == "function" ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;
class Y {
  constructor() {
    this.pending = /* @__PURE__ */ new Map(), this.subscribers = /* @__PURE__ */ new Map(), this.handleMessage = (e) => {
      const t = e.data;
      if (!(!t || typeof t != "object")) {
        if (t.kind === "response") {
          this.handleResponse(t);
          return;
        }
        t.kind === "push" && this.handlePush(t);
      }
    }, self.addEventListener("message", this.handleMessage);
  }
  call(e, t) {
    const s = Q(), n = { kind: "request", id: s, method: e, params: t };
    return new Promise((o, c) => {
      this.pending.set(s, { resolve: o, reject: c }), self.postMessage(n);
    });
  }
  emit(e, t) {
    const s = { kind: "event", method: e, params: t };
    self.postMessage(s);
  }
  subscribe(e, t) {
    let s = this.subscribers.get(e);
    return s || (s = /* @__PURE__ */ new Set(), this.subscribers.set(e, s)), s.add(t), () => {
      s?.delete(t);
    };
  }
  handleResponse(e) {
    const t = this.pending.get(e.id);
    t && (this.pending.delete(e.id), e.ok ? t.resolve(e.result) : t.reject(new Error(e.error ?? "RPC call failed.")));
  }
  handlePush(e) {
    const t = this.subscribers.get(e.channel);
    if (t?.size)
      for (const s of [...t])
        s(e.payload);
  }
}
let U = null;
const ee = () => (U || (U = new Y()), U), te = (r) => String(r ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;"), D = /* @__PURE__ */ new Set(), C = (r, e) => {
  try {
    return r.run(e);
  } catch (t) {
    return D.has(r.source) || (D.add(r.source), console.warn(`[DisplayDuck] Template expression failed: {{ ${r.source} }}`, t)), "";
  }
}, T = (r, e) => {
  let t = "";
  for (const s of r) {
    if (s.type === "text") {
      t += s.value;
      continue;
    }
    if (s.type === "expr") {
      t += te(C(s, e));
      continue;
    }
    if (s.type === "if") {
      C(s, e) && (t += T(s.children, e));
      continue;
    }
    const n = C(s, e);
    if (Array.isArray(n))
      for (const o of n) {
        const c = Object.create(e);
        c.__item = o, t += T(s.children, c);
      }
  }
  return t;
}, se = (r, e) => T(r, e), re = (r) => {
  if (typeof r != "function")
    return !1;
  const e = r;
  return e._isSignal === !0 && typeof e.set == "function" && typeof e.subscribe == "function";
}, w = (r) => {
  let e = r;
  const t = /* @__PURE__ */ new Set(), s = (() => e);
  return s._isSignal = !0, s.set = (n) => {
    if (!Object.is(e, n)) {
      e = n;
      for (const o of t)
        o(e);
    }
  }, s.update = (n) => {
    s.set(n(e));
  }, s.subscribe = (n) => (t.add(n), () => t.delete(n)), s;
}, ie = /* @__PURE__ */ new Set([
  // Worker/message-channel plumbing the RPC layer itself needs.
  "self",
  "postMessage",
  "addEventListener",
  "removeEventListener",
  "dispatchEvent",
  "onmessage",
  "onmessageerror",
  "onerror",
  "onunhandledrejection",
  "onrejectionhandled",
  "name",
  "close",
  // Timers / scheduling.
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "queueMicrotask",
  // Pure computation / encoding -- no network, no storage, no cross-context reach.
  "crypto",
  "Crypto",
  "CryptoKey",
  "SubtleCrypto",
  "TextEncoder",
  "TextDecoder",
  "structuredClone",
  "atob",
  "btoa",
  "URL",
  "URLSearchParams",
  "AbortController",
  "AbortSignal",
  // Pure string -> detached-tree parsing, no network/storage/rendering side
  // effects (parsed <script> tags are inert) -- safe to keep in a worker.
  "DOMParser",
  "XMLSerializer",
  "console",
  "performance",
  "Performance",
  "PerformanceEntry",
  "PerformanceMark",
  "PerformanceMeasure",
  // Standard ECMAScript built-ins.
  "Object",
  "Array",
  "Function",
  "Boolean",
  "Symbol",
  "Error",
  "EvalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError",
  "AggregateError",
  "Number",
  "BigInt",
  "Math",
  "Date",
  "String",
  "RegExp",
  "JSON",
  "Promise",
  "Proxy",
  "Reflect",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "WeakRef",
  "FinalizationRegistry",
  "ArrayBuffer",
  "SharedArrayBuffer",
  "DataView",
  "Int8Array",
  "Uint8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Uint16Array",
  "Int32Array",
  "Uint32Array",
  "Float32Array",
  "Float64Array",
  "BigInt64Array",
  "BigUint64Array",
  "globalThis",
  "undefined",
  "NaN",
  "Infinity",
  "parseInt",
  "parseFloat",
  "isNaN",
  "isFinite",
  "encodeURIComponent",
  "decodeURIComponent",
  "encodeURI",
  "decodeURI"
]), ne = () => {
  const r = self;
  for (const e of Object.getOwnPropertyNames(r))
    if (!ie.has(e))
      try {
        delete r[e];
      } catch {
      }
};
ne();
const ae = (r, e) => {
  const t = [];
  for (const s of Object.keys(r)) {
    const n = r[s];
    re(n) && t.push(n.subscribe(() => e()));
  }
  return () => {
    for (const s of t)
      s();
  };
}, oe = (r, e) => new Proxy(
  { payload: e },
  {
    get(t, s) {
      if (typeof s != "string")
        return;
      if (s in t)
        return t[s];
      const n = r[s];
      return typeof n == "function" ? n.bind(r) : n;
    },
    has(t, s) {
      return typeof s != "string" ? !1 : s in t || s in r;
    }
  }
), q = "{{ASSETS}}", le = /\{\{pack-install-path\}\}\/([^"')\s]+)/g, z = (r, e) => {
  const t = e.trim().replace(/^\.\/+/, "").replace(/^\/+/, "");
  return !r || !t ? e : `${r.replace(/\/+$/, "")}/${t}`;
}, L = (r, e) => {
  if (!e)
    return r;
  let t = r;
  return t.includes(q) && (t = t.replaceAll(q, e)), t.replace(le, (s, n) => z(e, n));
};
class ce {
  constructor(e, t) {
    this.rpc = e, this.selector = t;
  }
  setText(e) {
    this.rpc.emit("dom.setText", { selector: this.selector, text: e });
  }
  setAttribute(e, t) {
    this.rpc.emit("dom.setAttribute", { selector: this.selector, name: e, value: t });
  }
  removeAttribute(e) {
    this.rpc.emit("dom.removeAttribute", { selector: this.selector, name: e });
  }
  setStyle(e, t) {
    this.rpc.emit("dom.setStyle", { selector: this.selector, property: e, value: t });
  }
  addClass(...e) {
    this.rpc.emit("dom.addClass", { selector: this.selector, names: e });
  }
  removeClass(...e) {
    this.rpc.emit("dom.removeClass", { selector: this.selector, names: e });
  }
  toggleClass(e, t) {
    this.rpc.emit("dom.toggleClass", { selector: this.selector, name: e, on: t });
  }
  async getRect() {
    return this.rpc.call("dom.getRect", { selector: this.selector });
  }
}
let de = class {
  get config() {
    return this._getConfig();
  }
  /** The full payload the host mounted this widget with (id, name,
   * directory, configuredWidgetId, config) -- most packs only need
   * `config`, but this is available for cases that need the widget's own
   * identity, e.g. distinguishing which manifest entry a shared bundle is
   * running as. */
  get payload() {
    return this._getPayload();
  }
  on(e, t, s) {
    return this._onRegister(e, t, s);
  }
  /** Pushed by the host's real ResizeObserver on the mount element -- a
   * worker can't do a synchronous getBoundingClientRect() read cheaply
   * (every read would be a round-trip), so this is push, not pull. */
  onResize(e) {
    return this._onResizeRegister(e);
  }
  /** Internal: called once by createWidgetClass() right after construction. */
  _attach(e) {
    this.dom = e.dom, this.assets = e.assets, this.network = e.network, this.media = e.media, this.audio = e.audio, this.metrics = e.metrics, this.storage = e.storage, this.permissions = e.permissions, this.app = e.app, this._getConfig = e.getConfig, this._getPayload = e.getPayload, this._onRegister = e.onRegister, this._onResizeRegister = e.onResizeRegister;
  }
};
const he = (r, e) => {
  const t = ee();
  let s = null, n = {}, o = {}, c = "", u = [], f = [], d = !1, h = !1, b = () => {
  };
  const m = /* @__PURE__ */ new Map();
  let x = null;
  const E = (i, a, l) => {
    let p = m.get(i);
    p || (p = /* @__PURE__ */ new Map(), m.set(i, p));
    let y = p.get(a);
    return y || (y = /* @__PURE__ */ new Set(), p.set(a, y), t.emit("on.register", { eventName: i, selector: a })), y.add(l), x ??= t.subscribe("dom-event", (R) => {
      const v = R, I = m.get(v.eventName)?.get(v.selector);
      if (I)
        for (const X of [...I])
          X(v);
    }), () => {
      y?.delete(l);
    };
  }, A = /* @__PURE__ */ new Set();
  let F = null;
  const j = (i) => (A.add(i), F ??= t.subscribe("resize", (a) => {
    const l = a;
    for (const p of [...A])
      p(l);
  }), () => {
    A.delete(i);
  }), H = {
    fetch: (i) => t.call("network.fetch", { url: i }),
    fetchAsDataUrl: (i) => t.call("network.fetchAsDataUrl", { url: i }),
    checkIframeEmbeddable: (i) => t.call("app.checkIframeEmbeddable", { url: i }),
    request: (i, a) => t.call("network.request", {
      url: i,
      method: a?.method ?? "GET",
      headers: a?.headers,
      body: a?.body
    })
  }, O = {
    get: (i) => t.call("storage.get", { key: i }),
    set: (i, a) => t.call("storage.set", { key: i, value: a }),
    remove: (i) => t.call("storage.remove", { key: i })
  }, M = /* @__PURE__ */ new Map();
  let _ = null;
  const W = {
    playHls: (i) => t.call("media.playHls", { url: i }),
    stop: () => t.call("media.stop"),
    setVolume: (i) => t.call("media.setVolume", { volume: i }),
    setMuted: (i) => t.call("media.setMuted", { muted: i }),
    on: (i, a) => {
      let l = M.get(i);
      return l || (l = /* @__PURE__ */ new Set(), M.set(i, l)), l.add(a), _ ??= t.subscribe("media-event", (p) => {
        const { eventName: y, detail: R } = p, v = M.get(y);
        if (v)
          for (const I of [...v])
            I(R);
      }), () => {
        l?.delete(a);
      };
    }
  }, $ = {
    listDevices: (i) => t.call("audio.listDevices", { vendor: i }),
    setVolume: (i, a, l) => t.call("audio.setVolume", { vendor: i, deviceId: a, volumePercent: l }),
    setMuted: (i, a, l) => t.call("audio.setMuted", { vendor: i, deviceId: a, muted: l })
  };
  let P = null, S = null;
  const V = {
    subscribe: (i, a) => (S = a, P ??= t.subscribe("metrics-update", (l) => {
      S?.(l);
    }), t.call("metrics.subscribe", { intervalMs: i }), () => {
      S = null, t.call("metrics.unsubscribe").catch(() => {
      });
    })
  }, B = {
    has: (i) => u.includes(i),
    get requested() {
      return f;
    }
  }, G = {
    setLoading: (i) => t.emit("app.setLoading", { loading: i }),
    focusView: () => t.call("app.focusView"),
    setRequireFocus: (i) => t.call("app.setRequireFocus", { required: i }),
    isViewFocused: () => t.call("app.isViewFocused"),
    switchView: (i) => t.call("app.switchView", { viewNumber: i })
  }, K = {
    query: (i) => new ce(t, i)
  }, Z = {
    resolve: (i) => z(c, i)
  }, k = () => {
    if (d = !1, !s || h)
      return;
    const i = oe(s, n), a = L(se(e.template, i), c), l = L(e.styles, c);
    t.emit("render", { html: a, styles: l }), s.afterRender?.();
  }, J = () => {
    d || h || (d = !0, queueMicrotask(() => {
      !h && d && k();
    }));
  };
  t.subscribe("init", (i) => {
    const a = i;
    n = a.payload ?? {}, o = a.config ?? {}, c = a.assetsBaseUrl ?? "", u = a.grantedPermissions ?? [], f = a.requestedPermissions ?? [], s = new r(), s._attach({
      dom: K,
      assets: Z,
      network: H,
      media: W,
      audio: $,
      metrics: V,
      storage: O,
      permissions: B,
      app: G,
      getConfig: () => o,
      getPayload: () => n,
      onRegister: E,
      onResizeRegister: j
    }), b = ae(s, J), s.onInit?.(), k();
  }), t.subscribe("payload-update", (i) => {
    const a = i;
    n = a.payload ?? {}, o = a.config ?? {}, s?.onUpdate?.(n), k();
  }), t.subscribe("destroy", () => {
    h = !0, d = !1, b(), x?.(), F?.(), _?.(), P?.(), S && (S = null, t.call("metrics.unsubscribe").catch(() => {
    })), s?.onDestroy?.();
  }), t.emit("ready");
};
let ue = class extends de {
  constructor() {
    super(), this.refreshTimerId = null, this.lastAppliedUrl = "", this.lastAppliedInterval = 0, this.lastAppliedMaxItems = 5, this.lastAppliedSkipItems = 0, this.effectiveInterval = 0, this.effectiveMaxItems = 5, this.effectiveSkipItems = 0, this.shadows = w(!1), this.alignment = w("left"), this.feedEntriesState = w([]), this.errorMessageState = w(null), this.fetchingState = w(!1), this.feedEntries = this.feedEntriesState, this.errorMessage = this.errorMessageState, this.fetching = this.fetchingState;
  }
  onInit() {
    this.applyInputs();
  }
  onUpdate() {
    this.applyInputs();
  }
  onDestroy() {
    this.refreshTimerId && (clearInterval(this.refreshTimerId), this.refreshTimerId = null);
  }
  entries() {
    return this.feedEntries();
  }
  feedClass() {
    return `feed-items-${Math.max(0, Math.min(5, this.entries().length))}`;
  }
  showEntries() {
    return !this.errorMessage() && !this.fetching() && this.entries().length > 0;
  }
  showFetchingState() {
    return this.fetching();
  }
  showErrorState() {
    return !this.fetching() && !this.showEntries();
  }
  shadowsEnabled() {
    return this.shadows();
  }
  alignmentClass() {
    return `align-${this.alignment()}`;
  }
  getConfig(e, t) {
    return this.config[e] ?? t;
  }
  applyInputs() {
    const e = String(this.getConfig("url", "") ?? "").trim(), t = Number(this.getConfig("refreshInterval", 0)), s = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0, n = Number(this.getConfig("maxItems", 5)), o = Number.isFinite(n) ? Math.max(1, Math.min(5, Math.floor(n))) : 5, c = Number(this.getConfig("skipItems", 0)), u = Number.isFinite(c) ? Math.max(0, Math.floor(c)) : 0, f = !!this.getConfig("shadow", !1), d = String(this.getConfig("alignment", "left"));
    this.shadows.set(f), this.alignment.set(d), (e !== this.lastAppliedUrl || s !== this.lastAppliedInterval || o !== this.lastAppliedMaxItems || u !== this.lastAppliedSkipItems) && (this.lastAppliedUrl = e, this.lastAppliedInterval = s, this.lastAppliedMaxItems = o, this.lastAppliedSkipItems = u, this.effectiveInterval = s, this.effectiveMaxItems = o, this.effectiveSkipItems = u, this.configureRefreshTimer(), this.fetchFeed());
  }
  configureRefreshTimer() {
    if (this.refreshTimerId && (clearInterval(this.refreshTimerId), this.refreshTimerId = null), this.effectiveInterval <= 0)
      return;
    const e = this.effectiveInterval * 6e4;
    this.refreshTimerId = setInterval(() => {
      this.fetchFeed();
    }, e);
  }
  async fetchFeed() {
    const e = this.lastAppliedUrl, t = this.feedEntries().length > 0;
    if (!e) {
      this.updateEntries([]), this.errorMessageState.set("No RSS URL provided");
      return;
    }
    try {
      new URL(e);
    } catch {
      this.updateEntries([]), this.errorMessageState.set("Invalid RSS URL");
      return;
    }
    if (!this.permissions.has("network")) {
      this.updateEntries([]), this.errorMessageState.set("Enable network access in widget settings.");
      return;
    }
    t || (this.fetchingState.set(!0), this.app.setLoading(!0)), this.errorMessageState.set(null);
    try {
      const s = await this.network.fetch(e), o = new DOMParser().parseFromString(s, "text/xml"), c = o.querySelector("channel > image > url")?.textContent?.trim() ?? "", u = o.querySelectorAll("item"), f = Array.from(u).map((d) => {
        const h = d.querySelector("title")?.textContent || "", b = d.querySelector("link")?.textContent || "", m = d.querySelector("description")?.textContent || "", x = d.querySelector("pubDate")?.textContent || "", E = this.extractItemImageUrl(d, m) || c;
        return { title: h, link: b, description: m, pubDate: x, imageUrl: E };
      }).slice(this.effectiveSkipItems, this.effectiveSkipItems + this.effectiveMaxItems);
      this.updateEntries(f);
    } catch (s) {
      this.logFeedFetchError(e, s), t || (this.updateEntries([]), this.errorMessageState.set(this.buildUserFacingFetchError(s)));
    } finally {
      this.fetchingState.set(!1), this.app.setLoading(!1);
    }
  }
  updateEntries(e) {
    this.areEntriesEqual(this.feedEntries(), e) || this.feedEntriesState.set(e);
  }
  areEntriesEqual(e, t) {
    if (e.length !== t.length)
      return !1;
    for (let s = 0; s < e.length; s += 1) {
      const n = e[s], o = t[s];
      if (n.title !== o.title || n.link !== o.link || n.description !== o.description || n.pubDate !== o.pubDate || n.imageUrl !== o.imageUrl)
        return !1;
    }
    return !0;
  }
  logFeedFetchError(e, t) {
    const s = t && typeof t == "object" ? Object.getOwnPropertyNames(t) : [];
    if (t instanceof Error) {
      console.error("Failed to fetch RSS feed", {
        url: e,
        message: t.message,
        name: t.name,
        stack: t.stack,
        ownProps: s,
        raw: t
      });
      return;
    }
    console.error("Failed to fetch RSS feed", {
      url: e,
      ownProps: s,
      error: t
    });
  }
  buildUserFacingFetchError(e) {
    const t = "Failed to fetch RSS feed", s = e instanceof Error ? e.message : typeof e == "string" ? e : "";
    if (!s)
      return t;
    const n = s.match(/\((\d{3}\s+[^)]+)\)/);
    if (n?.[1])
      return `${t} (${n[1].trim()})`;
    const o = s.match(/\bHTTP\s+(\d{3}(?:\s+[A-Za-z][A-Za-z\s-]*)?)/i);
    return o?.[1] ? `${t} (${o[1].trim()})` : t;
  }
  extractItemImageUrl(e, t) {
    const n = e.querySelector("media\\:content[url], content[url]")?.getAttribute("url")?.trim();
    if (n)
      return n;
    const c = e.querySelector("media\\:thumbnail[url], thumbnail[url]")?.getAttribute("url")?.trim();
    if (c)
      return c;
    const f = e.querySelector("itunes\\:image[href], image[href]")?.getAttribute("href")?.trim();
    if (f)
      return f;
    const d = e.querySelector("enclosure[url][type]"), h = d?.getAttribute("url")?.trim() ?? "", b = d?.getAttribute("type")?.toLowerCase() ?? "";
    if (h && b.startsWith("image/"))
      return h;
    const m = t.match(/<img[^>]+src=["']([^"']+)["']/i);
    return m?.[1] ? m[1] : "";
  }
};
const g = (r, e) => e in r ? r : globalThis, fe = [
  { type: "text", value: '<div class="rss ' },
  { type: "expr", source: "feedClass()", run: (r) => g(r, "feedClass").feedClass() },
  { type: "text", value: " " },
  { type: "expr", source: "alignmentClass()", run: (r) => g(r, "alignmentClass").alignmentClass() },
  { type: "text", value: `">
  ` },
  { type: "if", source: "showEntries()", run: (r) => g(r, "showEntries").showEntries(), children: [
    { type: "text", value: `
    ` },
    { type: "each", source: "entries()", run: (r) => g(r, "entries").entries(), children: [
      { type: "text", value: `
      <div class="feed-item">
        ` },
      { type: "if", source: "this.imageUrl", run: (r) => r.__item.imageUrl, children: [
        { type: "text", value: `
          <div class="image">
            <img src="` },
        { type: "expr", source: "this.imageUrl", run: (r) => r.__item.imageUrl },
        { type: "text", value: `" alt="Feed Image">
          </div>
        ` }
      ] },
      { type: "text", value: `
        <div class="item ` },
      { type: "if", source: "this.imageUrl", run: (r) => r.__item.imageUrl, children: [
        { type: "text", value: "has-image" }
      ] },
      { type: "text", value: `">
          <div class="title ` },
      { type: "if", source: "shadowsEnabled()", run: (r) => g(r, "shadowsEnabled").shadowsEnabled(), children: [
        { type: "text", value: "shadows" }
      ] },
      { type: "text", value: '">' },
      { type: "expr", source: "this.title", run: (r) => r.__item.title },
      { type: "text", value: `</div>
        </div>
      </div>
    ` }
    ] },
    { type: "text", value: `
  ` }
  ] },
  { type: "text", value: `

  ` },
  { type: "if", source: "showFetchingState()", run: (r) => g(r, "showFetchingState").showFetchingState(), children: [
    { type: "text", value: `
    <div class="status-view">
      <div class="icon spinner">
        <i class="fas fa-rss"></i>
      </div>
      <div class="message">Loading feed...</div>
    </div>
  ` }
  ] },
  { type: "text", value: `

  ` },
  { type: "if", source: "showErrorState()", run: (r) => g(r, "showErrorState").showErrorState(), children: [
    { type: "text", value: `
    <div class="status-view">
      <div class="icon">
        <i class="fas fa-rss"></i>
      </div>
      <div class="message">` },
    { type: "expr", source: "errorMessage()", run: (r) => g(r, "errorMessage").errorMessage() },
    { type: "text", value: `</div>
    </div>
  ` }
  ] },
  { type: "text", value: `
</div>
` }
], me = ".rss{display:flex;flex-direction:column;align-items:stretch;justify-content:center;width:100%;height:100%;color:var(--color-text);overflow:hidden;font-size:clamp(.5em,var(--host-width) / 35,1em)}.rss.feed-items-1 .feed-item{height:100%}.rss.feed-items-2 .feed-item{height:50%}.rss.feed-items-3 .feed-item{height:33%}.rss.feed-items-4 .feed-item{height:25%}.rss.feed-items-5 .feed-item{height:20%}.rss .feed-item{display:flex;gap:.5em;padding:.25em;min-height:0;overflow:hidden}.rss.align-right .feed-item{flex-direction:row-reverse}.rss .image{--forced-item-width: calc(var(--host-width, 300px) / 5);width:var(--forced-item-width);min-width:var(--forced-item-width);max-width:var(--forced-item-width);border-radius:.25em;overflow:hidden;border:max(.15em,5px) solid rgba(255,255,255,.12)}.rss .image img{width:100%;height:100%;object-fit:cover;object-position:center center;display:block}.rss .item{flex:1 1 auto;min-width:0;display:flex;align-items:center;justify-content:flex-start;overflow:hidden}.rss.align-right .item{justify-content:flex-end}.rss .title{font-size:clamp(1em,var(--host-width) / 25,1em);line-height:1.1em;width:100%;overflow:hidden;display:-webkit-box;line-clamp:2;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-align:left}.rss.align-right .title{text-align:right}.rss .shadows{filter:drop-shadow(-1px 1px 1px #000000)}.rss .status-view{display:flex;width:100%;height:100%;flex-direction:column;justify-content:center;align-items:center;gap:.5em;text-align:center}.rss .icon{font-size:clamp(2rem,var(--host-width, 300px) / 8,4rem);opacity:.8}.rss .spinner{animation:rss-spin 1.2s linear infinite}.rss .message{max-width:90%;font-size:1rem;line-height:1.3}@keyframes rss-spin{0%{transform:rotate(0)}to{transform:rotate(360deg)}}", N = he(ue, { template: fe, styles: me }), pe = N, be = { DisplayDuckWidget: N, Widget: pe };
export {
  N as DisplayDuckWidget,
  pe as Widget,
  be as default
};
