const re = () => typeof crypto < "u" && typeof crypto.randomUUID == "function" ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;
class ie {
  constructor() {
    this.pending = /* @__PURE__ */ new Map(), this.subscribers = /* @__PURE__ */ new Map(), this.handleMessage = (t) => {
      const e = t.data;
      if (!(!e || typeof e != "object")) {
        if (e.kind === "response") {
          this.handleResponse(e);
          return;
        }
        e.kind === "push" && this.handlePush(e);
      }
    }, self.addEventListener("message", this.handleMessage);
  }
  call(t, e) {
    const s = re(), i = { kind: "request", id: s, method: t, params: e };
    return new Promise((a, c) => {
      this.pending.set(s, { resolve: a, reject: c }), self.postMessage(i);
    });
  }
  emit(t, e) {
    const s = { kind: "event", method: t, params: e };
    self.postMessage(s);
  }
  subscribe(t, e) {
    let s = this.subscribers.get(t);
    return s || (s = /* @__PURE__ */ new Set(), this.subscribers.set(t, s)), s.add(e), () => {
      s?.delete(e);
    };
  }
  handleResponse(t) {
    const e = this.pending.get(t.id);
    e && (this.pending.delete(t.id), t.ok ? e.resolve(t.result) : e.reject(new Error(t.error ?? "RPC call failed.")));
  }
  handlePush(t) {
    const e = this.subscribers.get(t.channel);
    if (e?.size)
      for (const s of [...e])
        s(t.payload);
  }
}
let M = null;
const ne = () => (M || (M = new ie()), M), ae = (r) => String(r ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;"), N = /* @__PURE__ */ new Set(), k = (r, t) => {
  try {
    return r.run(t);
  } catch (e) {
    return N.has(r.source) || (N.add(r.source), console.warn(`[DisplayDuck] Template expression failed: {{ ${r.source} }}`, e)), "";
  }
}, U = (r, t) => {
  let e = "";
  for (const s of r) {
    if (s.type === "text") {
      e += s.value;
      continue;
    }
    if (s.type === "expr") {
      e += ae(k(s, t));
      continue;
    }
    if (s.type === "if") {
      k(s, t) && (e += U(s.children, t));
      continue;
    }
    const i = k(s, t);
    if (Array.isArray(i))
      for (const a of i) {
        const c = Object.create(t);
        c.__item = a, e += U(s.children, c);
      }
  }
  return e;
}, oe = (r, t) => U(r, t), le = (r) => {
  if (typeof r != "function")
    return !1;
  const t = r;
  return t._isSignal === !0 && typeof t.set == "function" && typeof t.subscribe == "function";
}, v = (r) => {
  let t = r;
  const e = /* @__PURE__ */ new Set(), s = (() => t);
  return s._isSignal = !0, s.set = (i) => {
    if (!Object.is(t, i)) {
      t = i;
      for (const a of e)
        a(t);
    }
  }, s.update = (i) => {
    s.set(i(t));
  }, s.subscribe = (i) => (e.add(i), () => e.delete(i)), s;
}, ce = /* @__PURE__ */ new Set([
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
]), de = () => {
  const r = self;
  for (const t of Object.getOwnPropertyNames(r))
    if (!ce.has(t))
      try {
        delete r[t];
      } catch {
      }
};
de();
const he = (r, t) => {
  const e = [];
  for (const s of Object.keys(r)) {
    const i = r[s];
    le(i) && e.push(i.subscribe(() => t()));
  }
  return () => {
    for (const s of e)
      s();
  };
}, ue = (r, t) => new Proxy(
  { payload: t },
  {
    get(e, s) {
      if (typeof s != "string")
        return;
      if (s in e)
        return e[s];
      const i = r[s];
      return typeof i == "function" ? i.bind(r) : i;
    },
    has(e, s) {
      return typeof s != "string" ? !1 : s in e || s in r;
    }
  }
), z = "{{ASSETS}}", fe = /\{\{pack-install-path\}\}\/([^"')\s]+)/g, $ = (r, t) => {
  const e = t.trim().replace(/^\.\/+/, "").replace(/^\/+/, "");
  return !r || !e ? t : `${r.replace(/\/+$/, "")}/${e}`;
}, j = (r, t) => {
  if (!t)
    return r;
  let e = r;
  return e.includes(z) && (e = e.replaceAll(z, t)), e.replace(fe, (s, i) => $(t, i));
};
class me {
  constructor(t, e) {
    this.rpc = t, this.selector = e;
  }
  setText(t) {
    this.rpc.emit("dom.setText", { selector: this.selector, text: t });
  }
  setAttribute(t, e) {
    this.rpc.emit("dom.setAttribute", { selector: this.selector, name: t, value: e });
  }
  removeAttribute(t) {
    this.rpc.emit("dom.removeAttribute", { selector: this.selector, name: t });
  }
  setStyle(t, e) {
    this.rpc.emit("dom.setStyle", { selector: this.selector, property: t, value: e });
  }
  addClass(...t) {
    this.rpc.emit("dom.addClass", { selector: this.selector, names: t });
  }
  removeClass(...t) {
    this.rpc.emit("dom.removeClass", { selector: this.selector, names: t });
  }
  toggleClass(t, e) {
    this.rpc.emit("dom.toggleClass", { selector: this.selector, name: t, on: e });
  }
  async getRect() {
    return this.rpc.call("dom.getRect", { selector: this.selector });
  }
}
let ge = class {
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
  on(t, e, s) {
    return this._onRegister(t, e, s);
  }
  /** Pushed by the host's real ResizeObserver on the mount element -- a
   * worker can't do a synchronous getBoundingClientRect() read cheaply
   * (every read would be a round-trip), so this is push, not pull. */
  onResize(t) {
    return this._onResizeRegister(t);
  }
  /** Internal: called once by createWidgetClass() right after construction. */
  _attach(t) {
    this.dom = t.dom, this.assets = t.assets, this.network = t.network, this.media = t.media, this.audio = t.audio, this.metrics = t.metrics, this.storage = t.storage, this.permissions = t.permissions, this.app = t.app, this._getConfig = t.getConfig, this._getPayload = t.getPayload, this._onRegister = t.onRegister, this._onResizeRegister = t.onResizeRegister;
  }
};
const pe = (r, t) => {
  const e = ne();
  let s = null, i = {}, a = {}, c = "", m = [], w = [], u = !1, p = !1, T = () => {
  };
  const x = /* @__PURE__ */ new Map();
  let P = null;
  const W = (n, o, l) => {
    let d = x.get(n);
    d || (d = /* @__PURE__ */ new Map(), x.set(n, d));
    let f = d.get(o);
    return f || (f = /* @__PURE__ */ new Set(), d.set(o, f), e.emit("on.register", { eventName: n, selector: o })), f.add(l), P ??= e.subscribe("dom-event", (C) => {
      const g = C, S = x.get(g.eventName)?.get(g.selector);
      if (S)
        for (const se of [...S])
          se(g);
    }), () => {
      f?.delete(l);
    };
  }, E = /* @__PURE__ */ new Set();
  let F = null;
  const V = (n) => (E.add(n), F ??= e.subscribe("resize", (o) => {
    const l = o;
    for (const d of [...E])
      d(l);
  }), () => {
    E.delete(n);
  }), B = {
    fetch: (n) => e.call("network.fetch", { url: n }),
    fetchAsDataUrl: (n) => e.call("network.fetchAsDataUrl", { url: n }),
    checkIframeEmbeddable: (n) => e.call("app.checkIframeEmbeddable", { url: n }),
    request: (n, o) => e.call("network.request", {
      url: n,
      method: o?.method ?? "GET",
      headers: o?.headers,
      body: o?.body
    })
  }, G = {
    get: (n) => e.call("storage.get", { key: n }),
    set: (n, o) => e.call("storage.set", { key: n, value: o }),
    remove: (n) => e.call("storage.remove", { key: n })
  }, I = /* @__PURE__ */ new Map();
  let D = null;
  const K = {
    playHls: (n) => e.call("media.playHls", { url: n }),
    stop: () => e.call("media.stop"),
    setVolume: (n) => e.call("media.setVolume", { volume: n }),
    setMuted: (n) => e.call("media.setMuted", { muted: n }),
    on: (n, o) => {
      let l = I.get(n);
      return l || (l = /* @__PURE__ */ new Set(), I.set(n, l)), l.add(o), D ??= e.subscribe("media-event", (d) => {
        const { eventName: f, detail: C } = d, g = I.get(f);
        if (g)
          for (const S of [...g])
            S(C);
      }), () => {
        l?.delete(o);
      };
    }
  }, J = {
    listDevices: (n) => e.call("audio.listDevices", { vendor: n }),
    setVolume: (n, o, l) => e.call("audio.setVolume", { vendor: n, deviceId: o, volumePercent: l }),
    setMuted: (n, o, l) => e.call("audio.setMuted", { vendor: n, deviceId: o, muted: l })
  };
  let L = null, y = null;
  const X = {
    subscribe: (n, o) => (y = o, L ??= e.subscribe("metrics-update", (l) => {
      y?.(l);
    }), e.call("metrics.subscribe", { intervalMs: n }), () => {
      y = null, e.call("metrics.unsubscribe").catch(() => {
      });
    })
  }, Z = {
    has: (n) => m.includes(n),
    get requested() {
      return w;
    }
  }, Y = {
    setLoading: (n) => e.emit("app.setLoading", { loading: n }),
    focusView: () => e.call("app.focusView"),
    setRequireFocus: (n) => e.call("app.setRequireFocus", { required: n }),
    isViewFocused: () => e.call("app.isViewFocused"),
    switchView: (n) => e.call("app.switchView", { viewNumber: n })
  }, Q = {
    query: (n) => new me(e, n)
  }, ee = {
    resolve: (n) => $(c, n)
  }, A = () => {
    if (u = !1, !s || p)
      return;
    const n = ue(s, i), o = j(oe(t.template, n), c), l = j(t.styles, c);
    e.emit("render", { html: o, styles: l }), s.afterRender?.();
  }, te = () => {
    u || p || (u = !0, queueMicrotask(() => {
      !p && u && A();
    }));
  };
  e.subscribe("init", (n) => {
    const o = n;
    i = o.payload ?? {}, a = o.config ?? {}, c = o.assetsBaseUrl ?? "", m = o.grantedPermissions ?? [], w = o.requestedPermissions ?? [], s = new r(), s._attach({
      dom: Q,
      assets: ee,
      network: B,
      media: K,
      audio: J,
      metrics: X,
      storage: G,
      permissions: Z,
      app: Y,
      getConfig: () => a,
      getPayload: () => i,
      onRegister: W,
      onResizeRegister: V
    }), T = he(s, te), s.onInit?.(), A();
  }), e.subscribe("payload-update", (n) => {
    const o = n;
    i = o.payload ?? {}, a = o.config ?? {}, s?.onUpdate?.(i), A();
  }), e.subscribe("destroy", () => {
    p = !0, u = !1, T(), P?.(), F?.(), D?.(), L?.(), y && (y = null, e.call("metrics.unsubscribe").catch(() => {
    })), s?.onDestroy?.();
  }), e.emit("ready");
}, ye = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }, q = (r) => r.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (t, e) => {
  if (e[0] !== "#")
    return ye[e.toLowerCase()] ?? t;
  const s = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return s > 0 && s <= 1114111 ? String.fromCodePoint(s) : t;
}), b = (r, t) => (r.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}\\s*>`, "i"))?.[1] ?? "").split(/(<!\[CDATA\[[\s\S]*?\]\]>)/).map((s) => s.startsWith("<![CDATA[") ? s.slice(9, -3) : q(s)).join("").trim(), _ = (r, t) => q(r.match(new RegExp(`\\s${t}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, "i"))?.[2] ?? "").trim(), R = (r, t, e) => {
  for (const [s] of r.matchAll(new RegExp(`<(?:\\w+:)?${t}\\s[^>]*>`, "gi"))) {
    const i = _(s, e);
    if (i)
      return i;
  }
  return "";
}, ve = (r, t) => {
  const e = r.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, ""), s = [...e.matchAll(/<enclosure\s[^>]*>/gi)].map(([i]) => i).find((i) => _(i, "type").toLowerCase().startsWith("image/"));
  return R(e, "content", "url") || R(e, "thumbnail", "url") || R(e, "image", "href") || (s ? _(s, "url") : "") || (t.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ?? "");
}, be = (r) => {
  const t = /<item(?:\s[^>]*)?>[\s\S]*?<\/item\s*>/gi, e = b(r.replace(t, "").match(/<image(?:\s[^>]*)?>[\s\S]*?<\/image\s*>/i)?.[0] ?? "", "url");
  return (r.match(t) ?? []).map((s) => {
    const i = b(s, "description");
    return {
      title: b(s, "title"),
      link: b(s, "link"),
      description: i,
      pubDate: b(s, "pubDate"),
      imageUrl: ve(s, i) || e
    };
  });
}, H = "feed-cache", we = 3e5;
let Se = class extends ge {
  constructor() {
    super(), this.refreshTimerId = null, this.lastAppliedUrl = "", this.lastAppliedInterval = 0, this.lastAppliedMaxItems = 5, this.lastAppliedSkipItems = 0, this.effectiveInterval = 0, this.effectiveMaxItems = 5, this.effectiveSkipItems = 0, this.shadows = v(!1), this.alignment = v("left"), this.feedEntriesState = v([]), this.errorMessageState = v(null), this.fetchingState = v(!1), this.imageCache = /* @__PURE__ */ new Map(), this.feedEntries = this.feedEntriesState, this.errorMessage = this.errorMessageState, this.fetching = this.fetchingState;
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
  getConfig(t, e) {
    return this.config[t] ?? e;
  }
  applyInputs() {
    const t = String(this.getConfig("url", "") ?? "").trim(), e = Number(this.getConfig("refreshInterval", 0)), s = Number.isFinite(e) ? Math.max(0, Math.floor(e)) : 0, i = Number(this.getConfig("maxItems", 5)), a = Number.isFinite(i) ? Math.max(1, Math.min(5, Math.floor(i))) : 5, c = Number(this.getConfig("skipItems", 0)), m = Number.isFinite(c) ? Math.max(0, Math.floor(c)) : 0, w = !!this.getConfig("shadow", !1), u = String(this.getConfig("alignment", "left"));
    this.shadows.set(w), this.alignment.set(u), (t !== this.lastAppliedUrl || s !== this.lastAppliedInterval || a !== this.lastAppliedMaxItems || m !== this.lastAppliedSkipItems) && (this.lastAppliedUrl = t, this.lastAppliedInterval = s, this.lastAppliedMaxItems = a, this.lastAppliedSkipItems = m, this.effectiveInterval = s, this.effectiveMaxItems = a, this.effectiveSkipItems = m, this.configureRefreshTimer(), this.fetchFeed());
  }
  configureRefreshTimer() {
    if (this.refreshTimerId && (clearInterval(this.refreshTimerId), this.refreshTimerId = null), this.effectiveInterval <= 0)
      return;
    const t = this.effectiveInterval * 6e4;
    this.refreshTimerId = setInterval(() => {
      this.fetchFeed();
    }, t);
  }
  async fetchFeed() {
    const t = this.lastAppliedUrl;
    if (!t) {
      this.updateEntries([]), this.errorMessageState.set("No RSS URL provided");
      return;
    }
    try {
      new URL(t);
    } catch {
      this.updateEntries([]), this.errorMessageState.set("Invalid RSS URL");
      return;
    }
    if (!this.permissions.has("network")) {
      this.updateEntries([]), this.errorMessageState.set("Enable network access in widget settings.");
      return;
    }
    const e = this.feedEntries().length > 0 || await this.restoreCache(t);
    e || (this.fetchingState.set(!0), this.app.setLoading(!0)), this.errorMessageState.set(null);
    try {
      const s = await this.network.fetch(t), i = be(s).slice(this.effectiveSkipItems, this.effectiveSkipItems + this.effectiveMaxItems);
      this.updateEntries(await this.loadImages(i)), this.saveCache(t, i);
    } catch (s) {
      this.logFeedFetchError(t, s), e || (this.updateEntries([]), this.errorMessageState.set(this.buildUserFacingFetchError(s)));
    } finally {
      this.fetchingState.set(!1), this.app.setLoading(!1);
    }
  }
  async loadImages(t) {
    const e = /* @__PURE__ */ new Map(), s = await Promise.all(t.map(async (i) => {
      const a = i.imageUrl;
      if (!/^https?:\/\//i.test(a))
        return i;
      const c = e.get(a) ?? (this.imageCache.get(a) || await this.network.fetchAsDataUrl(a).catch(() => ""));
      return e.set(a, c), { ...i, imageUrl: c };
    }));
    return this.imageCache = e, s;
  }
  withCachedImages(t) {
    return t.map((e) => /^https?:\/\//i.test(e.imageUrl) ? { ...e, imageUrl: this.imageCache.get(e.imageUrl) ?? "" } : e);
  }
  async restoreCache(t) {
    try {
      const e = JSON.parse(await this.storage.get(H) ?? "null");
      return !e || e.url !== t || e.skip !== this.effectiveSkipItems || e.max !== this.effectiveMaxItems || !Array.isArray(e.entries) || !e.entries.length ? !1 : (this.imageCache = new Map(e.images), this.updateEntries(this.withCachedImages(e.entries)), !0);
    } catch {
      return !1;
    }
  }
  async saveCache(t, e) {
    const s = [...this.imageCache].filter(([, a]) => a && a.length <= we), i = { url: t, skip: this.effectiveSkipItems, max: this.effectiveMaxItems, entries: e, images: s };
    await this.storage.set(H, JSON.stringify(i)).catch(() => {
    });
  }
  updateEntries(t) {
    this.areEntriesEqual(this.feedEntries(), t) || this.feedEntriesState.set(t);
  }
  areEntriesEqual(t, e) {
    if (t.length !== e.length)
      return !1;
    for (let s = 0; s < t.length; s += 1) {
      const i = t[s], a = e[s];
      if (i.title !== a.title || i.link !== a.link || i.description !== a.description || i.pubDate !== a.pubDate || i.imageUrl !== a.imageUrl)
        return !1;
    }
    return !0;
  }
  logFeedFetchError(t, e) {
    const s = e && typeof e == "object" ? Object.getOwnPropertyNames(e) : [];
    if (e instanceof Error) {
      console.error("Failed to fetch RSS feed", {
        url: t,
        message: e.message,
        name: e.name,
        stack: e.stack,
        ownProps: s,
        raw: e
      });
      return;
    }
    console.error("Failed to fetch RSS feed", {
      url: t,
      ownProps: s,
      error: e
    });
  }
  buildUserFacingFetchError(t) {
    const e = "Failed to fetch RSS feed", s = t instanceof Error ? t.message : typeof t == "string" ? t : "";
    if (!s)
      return e;
    const i = s.match(/\((\d{3}\s+[^)]+)\)/);
    if (i?.[1])
      return `${e} (${i[1].trim()})`;
    const a = s.match(/\bHTTP\s+(\d{3}(?:\s+[A-Za-z][A-Za-z\s-]*)?)/i);
    return a?.[1] ? `${e} (${a[1].trim()})` : e;
  }
};
const h = (r, t) => t in r ? r : globalThis, xe = [
  { type: "text", value: '<div class="rss ' },
  { type: "expr", source: "feedClass()", run: (r) => h(r, "feedClass").feedClass() },
  { type: "text", value: " " },
  { type: "expr", source: "alignmentClass()", run: (r) => h(r, "alignmentClass").alignmentClass() },
  { type: "text", value: `">\r
  ` },
  { type: "if", source: "showEntries()", run: (r) => h(r, "showEntries").showEntries(), children: [
    { type: "text", value: `\r
    ` },
    { type: "each", source: "entries()", run: (r) => h(r, "entries").entries(), children: [
      { type: "text", value: `\r
      <div class="feed-item">\r
        ` },
      { type: "if", source: "this.imageUrl", run: (r) => r.__item.imageUrl, children: [
        { type: "text", value: `\r
          <div class="image">\r
            <img src="` },
        { type: "expr", source: "this.imageUrl", run: (r) => r.__item.imageUrl },
        { type: "text", value: `" alt="Feed Image">\r
          </div>\r
        ` }
      ] },
      { type: "text", value: `\r
        <div class="item ` },
      { type: "if", source: "this.imageUrl", run: (r) => r.__item.imageUrl, children: [
        { type: "text", value: "has-image" }
      ] },
      { type: "text", value: `">\r
          <div class="title ` },
      { type: "if", source: "shadowsEnabled()", run: (r) => h(r, "shadowsEnabled").shadowsEnabled(), children: [
        { type: "text", value: "shadows" }
      ] },
      { type: "text", value: '">' },
      { type: "expr", source: "this.title", run: (r) => r.__item.title },
      { type: "text", value: `</div>\r
        </div>\r
      </div>\r
    ` }
    ] },
    { type: "text", value: `\r
  ` }
  ] },
  { type: "text", value: `\r
\r
  ` },
  { type: "if", source: "showFetchingState()", run: (r) => h(r, "showFetchingState").showFetchingState(), children: [
    { type: "text", value: `\r
    <div class="status-view">\r
      <div class="icon spinner">\r
        <i class="fas fa-rss"></i>\r
      </div>\r
      <div class="message">Loading feed...</div>\r
    </div>\r
  ` }
  ] },
  { type: "text", value: `\r
\r
  ` },
  { type: "if", source: "showErrorState()", run: (r) => h(r, "showErrorState").showErrorState(), children: [
    { type: "text", value: `\r
    <div class="status-view">\r
      <div class="icon">\r
        <i class="fas fa-rss"></i>\r
      </div>\r
      <div class="message">` },
    { type: "expr", source: "errorMessage()", run: (r) => h(r, "errorMessage").errorMessage() },
    { type: "text", value: `</div>\r
    </div>\r
  ` }
  ] },
  { type: "text", value: `\r
</div>\r
` }
], Ee = ".rss{display:flex;flex-direction:column;align-items:stretch;justify-content:center;width:100%;height:100%;color:var(--color-text);overflow:hidden;font-size:clamp(.5em,var(--host-width) / 35,1em)}.rss.feed-items-1 .feed-item{height:100%}.rss.feed-items-2 .feed-item{height:50%}.rss.feed-items-3 .feed-item{height:33%}.rss.feed-items-4 .feed-item{height:25%}.rss.feed-items-5 .feed-item{height:20%}.rss .feed-item{display:flex;gap:.5em;padding:.25em;min-height:0;overflow:hidden}.rss.align-right .feed-item{flex-direction:row-reverse}.rss .image{--forced-item-width: calc(var(--host-width, 300px) / 5);width:var(--forced-item-width);min-width:var(--forced-item-width);max-width:var(--forced-item-width);border-radius:.25em;overflow:hidden;border:max(.15em,5px) solid rgba(255,255,255,.12)}.rss .image img{width:100%;height:100%;object-fit:cover;object-position:center center;display:block}.rss .item{flex:1 1 auto;min-width:0;display:flex;align-items:center;justify-content:flex-start;overflow:hidden}.rss.align-right .item{justify-content:flex-end}.rss .title{font-size:clamp(1em,var(--host-width) / 25,1em);line-height:1.1em;width:100%;overflow:hidden;display:-webkit-box;line-clamp:2;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-align:left}.rss.align-right .title{text-align:right}.rss .shadows{filter:drop-shadow(-1px 1px 1px #000000)}.rss .status-view{display:flex;width:100%;height:100%;flex-direction:column;justify-content:center;align-items:center;gap:.5em;text-align:center}.rss .icon{font-size:clamp(2rem,var(--host-width, 300px) / 8,4rem);opacity:.8}.rss .spinner{animation:rss-spin 1.2s linear infinite}.rss .message{max-width:90%;font-size:1rem;line-height:1.3}@keyframes rss-spin{0%{transform:rotate(0)}to{transform:rotate(360deg)}}", O = pe(Se, { template: xe, styles: Ee }), Ie = O, Me = { DisplayDuckWidget: O, Widget: Ie };
export {
  O as DisplayDuckWidget,
  Ie as Widget,
  Me as default
};
