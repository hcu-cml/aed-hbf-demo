const ASKUI = (() => {
  const FEATURES = { followUp: false };
  const DEMO = window.ASK_DEMO || null, PREPARED = !!DEMO || new URLSearchParams(location.search).get("preguntas") === "preparadas";
  const narrow = matchMedia("(max-width: 760px)"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const side = matchMedia("(pointer: coarse) and (max-height: 500px) and (orientation: landscape)"), sheet = () => !!DEMO && (narrow.matches || side.matches);
  const MAX = 300, FIRST_ROWS = 15, MAX_MARKS = 60;
  const HEART = "M32 56C14 43 6 33 6 21 6 12 12 7 19 7c6 0 10 3 13 8 3-5 7-8 13-8 7 0 13 5 13 14 0 12-8 22-26 35z";
  const PICS = {
    aed: `<path d="${HEART}" fill="currentColor"/><path d="M36 16 23 35h8l-3 14 14-20h-8z" fill="var(--hole)"/>`,
    aedMaybe: `<path d="${HEART}" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="9 6"/>`,
    toilets: '<g fill="currentColor"><circle cx="17" cy="10" r="6"/><path d="M9 19h16v19h-3v20H12V38H9z"/><rect x="31" y="4" width="3" height="56"/><circle cx="48" cy="10" r="6"/><path d="M43 19h10l7 23h-7v16h-4V42h-2v16h-4V42h-7z"/></g>',
    elevator: '<path d="M8 4h48v56H8z" fill="none" stroke="currentColor" stroke-width="5"/><path d="M32 14l11 14H21zM32 50 21 36h22z" fill="currentColor"/>',
    escalator: '<path d="M4 54h14L46 18h14" fill="none" stroke="currentColor" stroke-width="9"/>',
    stairs: '<path d="M4 56h14V42h14V28h14V14h14" fill="none" stroke="currentColor" stroke-width="7"/>',
    building: '<path d="M6 60V26h18v34zM28 60V6h20v54zM52 60V34h8v26z" fill="currentColor"/>',
    pharmacy: '<path d="M23 5h18v18h18v18H41v18H23V41H5V23h18z" fill="currentColor"/>',
    platform: '<path d="M14 6h36q6 0 6 6v32q0 6-6 6H14q-6 0-6-6V12q0-6 6-6z" fill="currentColor"/><path d="M15 14h34v15H15z" fill="var(--hole)"/><circle cx="19" cy="40" r="4" fill="var(--hole)"/><circle cx="45" cy="40" r="4" fill="var(--hole)"/><path d="M18 50 10 61M46 50l8 11" stroke="currentColor" stroke-width="5"/>',
    room: '<path d="M5 10h54v44H5z" fill="none" stroke="currentColor" stroke-width="6"/><path d="M27 10v18M27 40v14M27 34h32" stroke="currentColor" stroke-width="6" fill="none"/>',
    entrance: '<path d="M12 58V6h40v52" fill="none" stroke="currentColor" stroke-width="6"/><path d="M20 14h24v44H20z" fill="currentColor"/><circle cx="38" cy="37" r="3" fill="var(--hole)"/>',
    luggage_locker: '<path d="M8 20h48v36H8z" fill="currentColor"/><path d="M23 20V9h18v11" fill="none" stroke="currentColor" stroke-width="6"/><path d="M28 32h8v12h-8z" fill="var(--hole)"/>',
    warn: '<path d="M32 6 60 56H4z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M32 24v16M32 45v5" stroke="currentColor" stroke-width="6"/>',
    send: '<path d="M8 32h46M34 12l20 20-20 20" fill="none" stroke="currentColor" stroke-width="8"/>',
    stop: '<path d="M14 14h36v36H14z" fill="currentColor"/>',
    down: '<path d="M10 22l22 22 22-22" fill="none" stroke="currentColor" stroke-width="8"/>',
    cross: '<path d="M12 12l40 40M52 12 12 52" stroke="currentColor" stroke-width="8"/>',
  };
  const GLYPHS = {
    measured: '<circle cx="8" cy="8" r="7" fill="currentColor"/>',
    estimated: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor"/>',
    assumed: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.6"/>',
    unknown: '<path d="M2 8h12" stroke="currentColor" stroke-width="2.5"/>',
  };
  function svg(cls, size, inner) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", `0 0 ${size} ${size}`); s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true");
    s.innerHTML = inner;
    return s;
  }
  const pic = k => svg("pic", 64, PICS[k] || PICS.room);
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith("on")) e[k] = v; else if (k === "style") e.style.cssText = v; else e.setAttribute(k, v === true ? "" : v);
    }
    if (tag === "button" && !e.hasAttribute("type")) e.type = "button";
    e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false).map(x => typeof x === "string" ? x.replaceAll(" · ", " ·\u2002") : x));
    return e;
  }
  const LANGS = { es: "Español", en: "English", de: "Deutsch" };
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {  } } };
  let lang = [new URLSearchParams(location.search).get("idioma"), store.get("ask-lang"), "es", ...Object.keys(ASK_TEXTS)].find(l => l in ASK_TEXTS);
  tr.lang = lang;
  const T = l => ASK_TEXTS[l || lang];
  const num = (v, l, max = 1, min = 0) => Number(v).toLocaleString({ es: "es-ES", en: "en-GB", de: "de-DE" }[l || lang], { maximumFractionDigits: max, minimumFractionDigits: min }).replace("-", "−");
  const lvl = (lv, l) => { const n = LEVEL_NAMES[lv] || lv; return (l || lang) === "en" ? n.replace(",", ".") : n; };
  const mins = s => { const m = Math.floor(Math.round(s) / 60), r = Math.round(s) % 60; return m ? `${m} min ${r} s` : `${r} s`; };
  const mark = (s, l) => h("span", { class: "mark" }, `${T(l).status[s] || T(l).status.unknown} `, svg("g", 16, GLYPHS[s] || GLYPHS.unknown));
  const words = (list, l) => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + T(l).and + list[list.length - 1];
  const S = { open: true, on: true, obj: null, text: "", answer: null, run: null, message: null, problem: null, known: null, past: [], menu: false, several: false, ready: {}, all: false, tip: false, typing: null, sheet: "half", view: null };
  const root = document.getElementById("ask"), tabBox = document.getElementById("ask-tab"), floorBox = document.getElementById("floors"), layerBox = document.getElementById("ask-levels");
  const live = h("div", { class: "sr", role: "status" });
  let ui = {};
  const cut = q => { const i = q.indexOf(": "); return [q.slice(0, i), q.slice(i + 2)]; };
  function floorObject(lv, note) {
    const qs = S.known?.floors?.[lv]?.q?.[lang] || [];
    return { kind: "levels", level: lv, prefix: qs.length ? cut(qs[0])[0] : null, name: T().floors.floor(lvl(lv)), questions: qs.map(q => cut(q)[1]), note: note || (qs.length ? null : T().object.none) };
  }
  function objectOf(sel) {
    if (!sel) return null;
    const K = S.known || {}, O = T().object;
    if (sel.kind === "building") {
      const [name, b] = Object.entries(K.buildings || {}).find(([, x]) => x.ids.includes(sel.id)) || [];
      const qs = b?.q?.[lang] || [];
      if (!qs.length) return { kind: "building", prefix: null, name: name || sel.id, questions: T().tabs.around[1], note: O.building };
      return { kind: "building", prefix: cut(qs[0])[0], name: cut(qs[0])[0], questions: qs.map(q => cut(q)[1]), note: b.ids.length > 1 ? O.repeated(b.ids.length, name) : null };
    }
    if (sel.kind === "aed") return { kind: "aed", prefix: null, name: T().aed, questions: [T().tabs.trust[1][0], T().tabs.reach[1][0], T().tabs.reach[1][2]], note: null };
    if (sel.kind === "entrance") {
      const d = K.doors?.[sel.osm], qs = d?.q?.[lang] || [];
      if (qs.length) return { kind: "entrance", prefix: cut(qs[0])[0], name: cut(qs[0])[0], questions: qs.map(q => cut(q)[1]), note: null };
    }
    if (sel.kind === "room" && sel.name) {
      const r = K.rooms?.[sel.name], qs = r?.q?.[lang] || [];
      if (qs.length) return { kind: "room", prefix: sel.name, name: sel.name, questions: qs.map(q => cut(q)[1]), note: r.ids.length > 1 ? O.repeated(r.ids.length, sel.name) : null };
      return floorObject(sel.levels[0], O.untestedRoom(sel.name));
    }
    return floorObject(sel.levels.find(l => visibleLevels.has(l)) || sel.levels[0], sel.kind === "room" ? O.unnamedRoom : O.other);
  }
  function describe(picked) {
    if (!(picked instanceof Cesium.Cesium3DTileFeature)) return picked && aedPin && picked.id === aedPin ? { kind: "aed", id: aedInfo.id, levels: [aedInfo.storey] } : null;
    const get = p => { const v = picked.hasProperty(p) ? picked.getProperty(p) : undefined; return v === "" ? undefined : v; };
    if (isIndoorTileset(picked.tileset)) {
      const kind = get("kind"), levels = (get("aed_levels") || get("storey") || "0").split(";");
      if (kind === "floor" || kind === "wall") return { kind: "room", id: get("room_id"), name: get("name"), levels };
      if (kind === "door" && get("name") && get("room_id")) return { kind: "room", id: get("room_id"), name: get("name"), levels };
      return { kind, id: get("id"), osm: get("aed_osm_id"), levels };
    }
    if (picked.tileset === buildingsTileset || (TEX.tileset && picked.tileset === TEX.tileset)) return { kind: "building", id: get("id"), levels: [] };
    return null;
  }
  function select(sel) {
    S.sel = sel;
    S.obj = (null);
    if (S.obj) { S.text = ""; S.menu = false; }
    paint();
  }
  function dropObject(focus) {
    const had = S.sel;
    S.sel = S.obj = null;
    if (had) clearSelection();
    paint();
    if (focus) ui.q?.focus();
  }
  const name = () => (T().prepared);
  const known = q => !!S.ready[lang]?.[q];
  function header() {
    const t = T();
    if (sheet()) return h("header", { class: "a-head" }, grip(), h("h2", { id: "ask-title" }, name().title), h("p", { class: "a-brief" }),
      h("button", { class: "a-icon", id: "ask-hide", onclick: () => setSheet(S.sheet === "min" ? "half" : "min") }, pic("down")));
    return h("header", { class: "a-head" }, h("h2", { id: "ask-title" }, name().title),
      Object.keys(ASK_TEXTS).length > 1 && h("select", { class: "a-lang", "aria-label": t.language, title: t.language, onchange: e => setLang(e.target.value) }, Object.entries(LANGS).map(([k, n]) => h("option", { value: k, lang: k, "aria-label": n, selected: k === lang }, k.toUpperCase()))),
      h("button", { class: "a-icon", id: "ask-hide", "aria-label": t.hide, title: t.hide, onclick: () => setOpen(false, true) }, pic("cross")));
  }
  function grip() {
    let from = null, moved = false;
    const top = () => innerHeight - 72, half = () => innerHeight * 0.45, heights = () => ({ min: 104, half: half(), full: top() });
    const end = e => {
      if (!from) return;
      const H = root.offsetHeight - (e.timeStamp - from.t < 100 ? from.v : 0) * 250, k = heights();
      const to = Object.keys(k).reduce((a, b) => Math.abs(k[b] - H) < Math.abs(k[a] - H) ? b : a);
      from = null; S.dragging = false;
      if (moved) setSheet(to, true);
    };
    return h("button", { class: "a-grip",
      onpointerdown: e => { if (side.matches) return; from = { y: e.clientY, h: root.offsetHeight, last: e.clientY, t: e.timeStamp, v: 0 }; moved = false; e.currentTarget.setPointerCapture?.(e.pointerId); },
      onpointermove: e => {
        if (!from || !moved && Math.abs(e.clientY - from.y) < 6) return;
        if (!moved) { moved = S.dragging = true; root.classList.remove("min", "half", "full"); root.classList.add("drag"); }
        const dt = e.timeStamp - from.t; if (dt > 0) from.v = dt > 60 ? 0 : 0.6 * (e.clientY - from.last) / dt + 0.4 * from.v;
        from.last = e.clientY; from.t = e.timeStamp;
        root.style.height = `${Math.max(88, Math.min(top(), from.h + from.y - e.clientY))}px`;
      },
      onpointerup: end, onpointercancel: end, onlostpointercapture: end,
      onclick: () => { if (moved) moved = false; else setSheet({ min: "half", half: "full", full: "half" }[S.sheet]); } });
  }
  function setSheet(k, force) {
    if (!sheet() || k === S.sheet && !force) return;
    S.sheet = k;
    markSheet(); moreBelow(); fit(); reframe();
  }
  function markSheet() {
    root.style.height = "";
    root.classList.remove("min", "half", "full", "drag");
    if (!sheet()) return;
    root.classList.add(S.sheet);
    const t = T().sheet, set = (e, text) => { if (e) { e.title = text; e.setAttribute("aria-label", text); } };
    set(root.querySelector(".a-grip"), t[S.sheet]); set(root.querySelector("#ask-hide"), S.sheet === "min" ? t.min : t.less);
  }
  function reframe() { if (sheet() && S.sheet !== "full" && ASK.map && !ASK.moved && S.answer?.shown && S.view) fitView(S.view.items, S.view.min); }
  function brief(p) {
    const e = root.querySelector(".a-brief"), a = S.answer?.a, r = p.result;
    if (!e || !r) return;
    const text = s => r.querySelector(s)?.textContent.replace(/\s+/g, " ").trim();
    e.append(h("b", null, a.view.type === "route" ? `${mins(a.view.time_s)} · ${text(".a-metric b")}` : [text(".a-num"), text(".a-say")].filter(Boolean).join(" ")), h("span", null, S.answer.q));
  }
  const rows = (list, go) => h("ul", { class: "a-offers" }, list.map(q => h("li", null, h("button", { onclick: () => go(q) }, q))));
  function past() {
    const t = T().history;
    return h("section", { class: "a-past", "aria-label": t.title },
      h("div", { class: "a-past-head" }, h("h3", null, t.title), h("button", { class: "a-icon", "aria-label": t.close, title: t.close, onclick: () => { S.menu = false; paint(); document.getElementById("ask-past").focus(); } }, pic("cross"))),
      h("p", { class: "a-note" }, t.note),
      h("ul", { class: "a-offers" }, S.past.map(x => h("li", null, h("button", { lang: x.a.lang, onclick: () => { cancel(); clear3d(); S.answer = x; show(); } }, h("span", null, h("span", { class: "a-was" }, x.q), h("small", { lang }, answerParts(x).say)))))));
  }
  function choose(q, id, ends) {
    if (S.sel) { S.sel = S.obj = null; clearSelection(); }
    S.place = id || ends ? { q, id, ends } : null;
    ask(q);
  }
  const offers = list => h("ul", { class: "a-offers" }, list.filter(([, q]) => known(q)).map(([label, q, id, ends, low]) => h("li", null, h("button", { onclick: () => choose(q, id, ends) }, h("span", null, label, low && h("small", null, low))))));
  const chip = () => S.answer || S.run ? null : S.obj?.prefix;
  const whole = () => (chip() ? `${chip()}: ` : "") + S.text.trim();
  function field() {
    const t = T(), prefix = chip(), busy = !!S.run;
    const size = () => {
      const left = MAX - whole().length, v = q.value.trim(), same = !!S.answer && (!v || v === S.answer.q);
      foot.hidden = left >= 60 || same || busy; foot.textContent = foot.hidden ? "" : t.remaining(left);
      send.disabled = false; send.hidden = busy || same; fresh.hidden = busy || !same;
      if (!CSS.supports("field-sizing", "content")) { q.style.height = "auto"; q.style.height = `${q.scrollHeight}px`; }
    };
    const q = h("textarea", { id: "ask-q", rows: "1", maxlength: String(MAX), "aria-label": t.label, "aria-describedby": "ask-help", placeholder: prefix ? t.placeholderObject : t.placeholder, readonly: true, inputmode: "none", enterkeyhint: "send",
      onclick: tip, onpaste: tip,
      oninput: () => { S.text = q.value; S.place = null; size(); },
      onkeydown: e => {
        { if (!e.metaKey && !e.ctrlKey && !e.altKey && (e.key.length === 1 || ["Enter", "Backspace", "Delete"].includes(e.key))) { e.preventDefault(); tip(); } return; }
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
        if (e.key === "Escape") { e.preventDefault(); if (S.run) cancel(); else if (S.answer) backToAnswer(); }
      } });
    q.value = S.text;
    const foot = h("p", { id: "ask-help", class: "a-left", role: "status" });
    const send = h("button", { class: "a-icon a-send", type: "submit", "aria-label": t.send, title: t.send }, pic("send"));
    const fresh = h("button", { class: "a-icon new", "aria-label": t.another, title: t.another, onclick: () => { home(); ((root.querySelector(".a-offers button"))).focus(); } }, pic("cross"));
    const form = h("form", { class: "a-field", onsubmit: e => { e.preventDefault(); tip(); } },
      prefix && h("span", { class: "a-chip" }, h("span", null, `${prefix}:`), h("button", { class: "a-icon", "aria-label": t.object.remove(prefix), title: t.object.remove(prefix), onclick: () => dropObject(true) }, pic("cross"))),
      h("div", { class: "a-line" }, q, send, fresh, busy && h("button", { class: "a-icon a-cancel", "aria-label": t.cancel, title: t.cancel, onclick: cancel }, pic("stop"))), foot);
    ui.q = q;
    ui.size = size;
    size();
    return form;
  }
  function start() {
    const t = T(), o = S.obj;
    {
      const p = t.prepared, groups = DEMO?.groups || Object.values(t.tabs), list = qs => rows(qs, q => choose(q));
      return h("div", { class: "a-start" }, S.tip && h("p", { class: "a-tip" }, p.tip),
        S.all ? groups.map(([title, qs]) => h("section", { class: "a-group" }, h("h3", { class: "a-zone" }, title), list(qs))) : list(DEMO?.featured || t.examples),
        h("button", { class: "a-link", id: "ask-all", "aria-expanded": String(S.all), onclick: () => { S.all = !S.all; paint(); root.querySelector(S.all ? ".a-offers button" : "#ask-all").focus(); } }, S.all ? p.less : p.more));
    }
    return h("div", { class: "a-start" },
      o ? h("div", { role: "group", "aria-label": t.object.about }, !o.prefix && h("h3", null, `${t.object.selected}: ${o.name}`), o.note && h("p", { class: "a-note" }, o.note), rows(o.questions, x => { S.place = null; if (o.prefix) ask(`${o.prefix}: ${x}`); else choose(x); }))
        : h("div", { role: "group", "aria-label": t.examplesTitle }, rows(t.examples, q => choose(q))),
      !o && S.past.length > 0 && h("button", { class: "a-link", id: "ask-past", onclick: () => { S.menu = true; paint(); root.querySelector(".a-past .a-icon").focus(); } }, t.history.open(S.past.length)));
  }
  function tip() {
    S.typing = null;
    if (S.tip) return;
    S.sheet = "half";
    S.tip = true; S.text = S.answer?.q || "";
    paint();
    live.textContent = T().prepared.tip;
  }
  function follow() {
    const t = T().follow, q = h("input", { id: "ask-more", maxlength: String(MAX), autocomplete: "off", placeholder: t.placeholder });
    return h("form", { class: "a-field", onsubmit: e => { e.preventDefault(); if (q.value.trim()) ask(q.value.trim()); } }, h("label", { for: "ask-more" }, t.label), h("div", { class: "a-line" }, q, h("button", { class: "a-icon a-send", type: "submit", "aria-label": t.send }, pic("send"))));
  }
  const sos = () => h("p", { class: "a-sos" }, T().emergency, DEMO && [" · ", h("a", { href: "./about.html" }, T().prepared.about)]);
  const storeys = () => (indoor.index?.storeys || []).slice().sort((a, b) => Number(b.level) - Number(a.level));
  const aedLevel = () => !DEMO && aedInfo &&
    aedInfo.provisional === "true" ? aedInfo.storey : null;
  function elevation(st, l, tight) {
    const t = T(l);
    if (!st.multiple_elevations) { const d = levelShown(st); return [h("span", { class: "hgt" }, `${num(d.elevation_dhhn2016_m, l, 2)} m`), h("span", { class: "sts" }, mark(d.aed_elevation_status, l))]; }
    const all = [...new Set((st.zones || []).map(z => z.aed_elevation_status))];
    return [h("span", { class: "hgt" }, t.floors.several), h("span", { class: "sts" }, all.map((s, i) => [i ? tight ? " " : t.and : "", mark(s, l)]))];
  }
  const floorColor = lv => lv === "out" ? "var(--line)" : LEVEL_COLORS[lv] || "#94A3B8";
  const zone = (lv, l) => [lv !== "out" && h("i", { class: "sw", style: `--floor:${floorColor(lv)}` }), lv === "out" ? T(l).floors.outside : T(l).floors.floor(lvl(lv, l))];
  const allOn = () => visibleLevels.size > 0 && LEVEL_ORDER.every(lv => !indoor.levels[lv] || visibleLevels.has(lv));
  const many = () => visibleLevels.size > 1 && !allOn();
  const several = () => { S.several ||= many(); markFloors(); };
  function press(lv, e) {
    if (!S.several && !e.metaKey && !e.ctrlKey) return setLevels([lv]);
    if (!visibleLevels.has(lv)) setLevels([...visibleLevels, lv]);
    else if (visibleLevels.size > 1) setLevels([...visibleLevels].filter(x => x !== lv));
  }
  function paintFloors() {
    const t = T().floors, all = storeys();
    floorBox.hidden = !S.on || !all.length;
    if (!all.length) return;
    const b = (key, text, label, go, color) => h("button", { "data-only": key, title: label, "aria-label": label, style: color ? `--floor:${color}` : null, onclick: go }, text);
    floorBox.setAttribute("aria-label", t.title);
    floorBox.replaceChildren(b("all", t.all, t.allLong, () => setLevels(LEVEL_ORDER.slice())),
      ...all.map(st => b(st.level, lvl(st.level), t.only(lvl(st.level)), e => press(st.level, e), floorColor(st.level))),
      b("out", h("span", null, h("span", { class: "long" }, t.outside), h("span", { class: "short" }, t.outsideShort)), t.onlyOutside, () => { S.several = false; setLevels([]); }),
      h("button", { "data-several": "", title: t.multiLong, "aria-label": `${t.multi}: ${t.multiLong}`, onclick: () => { S.several = !S.several; markFloors(); } }, svg("g", 16, '<path class="box" d="M2 2h12v12H2z" fill="none" stroke="currentColor" stroke-width="2"/><path class="tick" d="M4.5 8l2.5 2.5L11.5 5.5" fill="none" stroke="currentColor" stroke-width="2"/>'), t.multi));
    const head = [h("b", null, t.several_), h("small", null, t.scheme)];
    layerBox.replaceChildren(...head, ...all.map(st => { const lv = st.level;
      return h("label", { class: "a-level", "data-lv": lv, title: (st.zones || []).length > 1 ? levelZonesText(st) : null, style: `--floor:${floorColor(lv)}` },
        h("input", { type: "checkbox", "data-tog": lv, onchange: e => { const next = e.target.checked ? [...visibleLevels, lv] : [...visibleLevels].filter(x => x !== lv); S.several ||= next.length > 1; setLevels(next); } }), h("b", null, lvl(lv)),
        h("span", { class: "tags" }, lv === aedLevel() && [pic("aedMaybe"), t.aed]), elevation(st, null, true)); }));
    markFloors();
  }
  function markFloors() {
    const me = S.answer && !S.run ? S.answer : null, answer = me ? answerLevels(me) : [];
    const t = T().floors;
    floorBox.querySelector("[data-several]")?.setAttribute("aria-pressed", String(S.several));
    for (const e of floorBox.querySelectorAll("[data-only]")) {
      const k = e.dataset.only, mine = answer.includes(k);
      e.setAttribute("aria-pressed", String(k === "all" ? allOn() : k === "out" ? !visibleLevels.size : visibleLevels.has(k)));
      e.classList.toggle("mine", mine); e.classList.toggle("route", mine && !!me.a.route);
      if (LEVEL_ORDER.includes(k)) { const x = lvl(k), on = visibleLevels.has(k), say = !S.several ? t.only(x) : !on ? t.add(x) : visibleLevels.size > 1 ? t.remove(x) : t.last(x); e.title = say; e.setAttribute("aria-label", say); }
      e.setAttribute("aria-description", mine ? T().floors.answerLong : "");
    }
    for (const e of layerBox.querySelectorAll("[data-tog]")) e.checked = visibleLevels.has(e.dataset.tog);
  }
  function notice() {
    const box = root.querySelector(".a-notice");
    if (!box || !ASK.map) return;
    const t = T().floors, hidden = S.answer?.shown ? answerLevels(S.answer).filter(lv => !visibleLevels.has(lv)) : [];
    const c = viewer.camera, [W, H] = freeSize(), view = new Cesium.PerspectiveFrustum({ fov: FOV, aspectRatio: W / H, near: 1, far: 5e8 }).computeCullingVolume(c.positionWC, c.directionWC, c.upWC);
    const away = !hidden.length && visibleLevels.size > 0 && !!indoor.connectors && [...visibleLevels].every(lv => {
      const b = indoor.levels[lv]?.tileset?.boundingSphere;
      return b && view.computeVisibility({ intersectPlane: p => Cesium.BoundingSphere.intersectPlane(b, p) }) === Cesium.Intersect.OUTSIDE;
    });
    const names = l => words(l.map(lv => lvl(lv))), key = JSON.stringify([lang, hidden, away && [...visibleLevels]]);
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.replaceChildren(...(hidden.length ? [h("span", null, t.hiddenAnswer(names(hidden), hidden.length)), h("button", { class: "a-link", onclick: backToView }, t.backToView)]
      : away ? [h("span", null, t.away(names([...visibleLevels]), visibleLevels.size)), h("button", { class: "a-link", onclick: () => frameLevels() }, t.frame)] : []));
  }
  function backToView() { S.several = answerLevels(S.answer).length > 1; setLevels(answerLevels(S.answer)); frameAnswer(S.answer); toResult(); }
  const toResult = () => root.querySelector(".a-result")?.focus({ preventScroll: true });
  function levels() {
    if (indoor.index && !floorBox.children.length) paint();
    markFloors();
    for (const e of ASK.marks) e.show = !e._levels.length || e._levels.some(lv => visibleLevels.has(lv));
    ASK_ROUTE.levels();
    notice();
    if (S.on && S.answer?.waiting && indoor.connectors) { const me = S.answer; me.waiting = false; setTimeout(() => revive(me)); }
  }
  async function revive(me) {
    if (me.a.route) me.plan ||= await ASK_ROUTE.load(me.a.route).catch(e => { console.error(e); return null; });
    if (S.answer !== me) return;
    if (!S.run) paint();
    await show3d(me).catch(e => console.error(e));
  }
  function paintTab() {
    tabBox.hidden = !S.on || S.open;
    if (!tabBox.hidden) tabBox.replaceChildren(h("button", { id: "ask-open", onclick: () => setOpen(true, true) }, name().open), sos());
  }
  function inLang(a) {
    const x = a.texts?.[lang];
    return x ? { ...a, ...x, lang, objects: a.objects.map((o, i) => ({ ...o, ...x.objects[i] })) } : a;
  }
  const link = (kind, key, attrs, ...kids) => h("button", { ...attrs, [`data-${kind}`]: key,
    onmouseenter: () => light(kind, key), onmouseleave: () => light(), onfocus: () => light(kind, key), onblur: () => light(), onclick: () => (kind === "obj" && openCard(key)) || goTo(kind, key) }, ...kids);
  function openCard(id) {
    const me = S.answer, q = me && inLang(me.a).cards?.[id];
    if (!q || !known(q) || me.a.view.type === "place" || S.run) return false;
    choose(q, id);
    if (S.run) S.run.back = me;
    return true;
  }
  const goButton = a => a.go && known(a.go.question) && h("button", { class: "a-main a-go", onclick: () => choose(a.go.question, undefined, a.go.ends) }, T(a.lang).go);
  const backButton = me => me.back && h("button", { class: "a-link", onclick: () => { clear3d(); S.answer = me.back; show(); } }, T().backToList);
  function light(kind, key) {
    const keys = kind ? [].concat(key).map(String) : [], now = JSON.stringify([kind, keys]);
    if (S.hot === now) return;
    S.hot = now;
    for (const e of root.querySelectorAll(".hot")) e.classList.remove("hot");
    if (kind) for (const e of root.querySelectorAll(`[data-${kind}]`)) if (keys.includes(e.getAttribute(`data-${kind}`))) e.classList.add("hot");
    ASK_ROUTE.hot(kind === "leg" ? key : -1);
    hotObjects(kind === "obj" ? keys : []);
  }
  function statusLine(a) {
    const s = a.statuses, l = a.lang;
    if (!s.length) return h("p", { class: "a-note" }, mark("unknown", l));
    if (s.length === 1) return h("p", { class: "a-note" }, `${T(l).statusAll(s[0].count, T(l).status[s[0].status] || T(l).status.unknown)} `, svg("g", 16, GLYPHS[s[0].status] || GLYPHS.unknown));
    return h("p", { class: "a-note" }, s.map((x, i) => [i ? " · " : "", `${x.count} `, mark(x.status, l)]));
  }
  function source(me, a, extra) {
    const t = T(a.lang);
    if (!a.used && !a.objects.length) return null;
    return h("details", { class: "a-source", open: !!me.sourceOpen, ontoggle: e => { if (e.target.isConnected) me.sourceOpen = e.target.open; } }, h("summary", null, t.source), h("div", { class: "a-more-info" }, statusLine(a), extra, a.flags.includes("access") && h("p", null, t.accessNote), in3d(me, true), a.used && h("pre", null, a.used),
      a.objects.length > 0 && [h("p", null, t.objects(a.objects.length)), h("ul", null, a.objects.slice(0, 60).map(o => h("li", null, `${o.id} · ${o.provenance}`)), a.objects.length > 60 && h("li", null, `… +${a.objects.length - 60}`))]));
  }
  const QUIET = new Set(["hidden", "hiddenFacades"]);
  const note3d = (me, low) => (me.note || []).filter(([k]) => QUIET.has(k) === !!low).map(([k, n]) => n === undefined ? T().in3d[k] : T().in3d[k](n)).join(" ");
  const in3d = (me, low) => { const x = note3d(me, low); return h("p", { class: low ? "a-3d low" : "a-3d a-note", hidden: !x }, x); };
  const statusOf = (a, id) => a.objects.find(o => o.id === id)?.status;
  function figure(v, l, unit, cls) {
    const s = num(v, l, 2), m = /^(.*?)([.,]\d+)?$/.exec(s);
    return h("p", { class: `a-num ${cls || ""}` }, m[1], h("small", null, (m[2] || "") + (unit ? `${m[2] ? " " : ""}${unit}` : "")));
  }
  function rowNodes(a, rows, from) {
    const l = a.lang, v = a.view, mixed = a.statuses.length > 1;
    return rows.map((r, i) => {
      const n = from + i + 1, right = r.number != null ? `${num(r.number, l, 2)} m` : r.length_m != null ? `${num(r.length_m, l, 0)} m` : r.distance_m != null ? r.distance_m < 1 && !v.within_m ? T(l).beside : `${num(r.distance_m, l, 1)} m` : null;
      const low = [r.floor, r.time_s != null ? mins(r.time_s) : null, r.step_free ? r.inside === false ? T(l).stepFreeStreet : T(l).stepFree : null, r.sub, ...(r.extra || []), mixed && statusOf(a, r.id) === "assumed" && T(l).status.assumed].filter(Boolean);
      return h("li", null, link("obj", r.id, { class: "a-row" }, h("i", null, String(n)), h("span", null, r.title, low.length > 0 && h("small", null, low.join(" · ")), r.access?.length > 0 && h("small", { class: "a-access" }, upper(r.access.join(" · ")))), h("em", null, r.elevation || right || "")));
    });
  }
  function rowList(me, a, rows, from) {
    const ul = h("ul", { class: "a-rows" }, rowNodes(a, me.all ? rows : rows.slice(0, FIRST_ROWS), from)), rest = me.all ? 0 : rows.length - FIRST_ROWS;
    const more = rest > 0 && h("button", { class: "a-more", onclick: () => { me.all = true; more.remove(); ul.append(...rowNodes(a, rows.slice(FIRST_ROWS), from + FIRST_ROWS)); ul.children[FIRST_ROWS].firstChild.focus(); } }, T(a.lang).more(rest));
    return [ul, more];
  }
  const levelsOf = x => (x.levels || "").split(";").filter(lv => LEVEL_NAMES[lv]);
  function routeAnswer(me, a) {
    const plan = me.plan, t = T(a.lang), v = a.view, l = a.lang, ol = h("ol", { class: "a-thread" }), legs = plan ? plan.legs : [];
    const li = (attrs, ...n) => ol.append(h("li", attrs, ...n)), short = x => x.split(" · ")[0], names = [];
    const lifts = v.connectors || [], there = v.access || [];
    const steps = ASK_ROUTE.steps(legs, v), metres = k => k && k.m ? `${num(k.m, l, 0)} m` : "";
    const stop = (cls, text, zone_, i) => {
      const way = steps[i]?.at === "stop", kids = [h("span", null, text, zone_ && h("span", { class: "a-zone" }, zone_)), way && h("em", null, metres(steps[i]))];
      li({ class: `a-stop ${cls}` }, h("i"), way ? link("leg", i, { class: "a-leg" }, kids) : kids);
    };
    legs.forEach((leg, i) => {
      const g = { ...leg, ...v.legs[i] }, before = legs[i - 1], other = !i || g.level !== before.level, floor = g.level === "out" ? before?.level : g.level;
      if (!i) stop("first", short(v.origin), floor && zone(floor, l));
      else if (g.from) stop("", "door" in g.from ? g.from.door ? t.door(g.from.door) : t.streetDoor : t.doorOf(g.from.doorOf || t.unnamed), other && floor && floor !== "out" && zone(floor, l), i - 1);
      const own = [...new Set(g.names.filter(Boolean))];
      names[i] = g.kind === "street" ? t.street : g.kind === "connector" ? `${t.connector[g.connector || "stairs"]} ${t.to(lvl(g.to || g.level, l))}` : own.length ? words(own, l) : t.corridor;
      const known = g.notes.filter(n => n !== "manual"), doubt = known.length ? known.map(n => t.legNotes[n]) : g.status === "assumed" && !(DEMO && v.to_aed && i === legs.length - 1) ? [t.legNotes.leg] : [];
      if (steps[i].at === "row") li(null, link("leg", i, { class: "a-leg" }, h("span", null, g.kind === "connector" && pic(g.connector || "stairs"), upper(names[i]), doubt.map(x => h("small", null, x))), h("em", null, metres(steps[i]))));
      if (i === legs.length - 1) stop(`last${v.to_aed ? " to-aed" : ""}`, v.to_aed ? t.aed : short(v.end), v.to_aed && aedLevel() && t.aedProvisional, i);
    });
    const time = mins(v.time_s), dist = `${num(Math.round(v.length_m), l, 0)} m`, ends = `${short(v.origin)} → ${v.to_aed ? t.aed : short(v.end)}`;
    const letter = v.entrance?.split(" ").pop(), told = !v.entrance || v.entrance === short(v.origin) || legs.length > 0 && v.legs.some(g => g.from?.door === letter);
    const by = told ? "" : `${t.via} ${l === "de" ? v.entrance : v.entrance[0].toLowerCase() + v.entrance.slice(1)}`;
    const where = [v.to_aed ? t.untilAed : t.until(short(v.end)), ...lifts, by].filter(Boolean).join(" · ");
    const facts = [h("p", null, t.computed), h("ul", null, legs.map((g, i) => h("li", null, `${upper(names[i])}: ${num(g.length_m, l, 1, 1)} m · `, mark(g.status, l), v.legs[i].notes.map(n => ` · ${t.legNotes[n]}`)))),
      v.large.length > 0 && h("p", null, t.large(words(v.large.map(short), l))), plan && profile(plan, l)];
    return { say: `${time} ${t.walk}, ${dist}${v.step_free ? `, ${t.stepFree}` : ""}. ${ends}${[...lifts, by].filter(Boolean).map(x => ` · ${x}`).join("")}${there.length ? `. ${short(v.end)}: ${there.join(", ")}` : ""}`,
      result: h("section", { class: "a-result a-route", tabindex: "-1" },
        h("div", { class: "a-metric" }, h("p", { class: "a-num" }, time.split(" ").map((x, i) => i % 2 ? h("small", null, ` ${x} `) : x)), h("p", null, h("b", null, dist), h("small", null, [t.walk, v.step_free && t.stepFree].filter(Boolean).join(" · ")))),
        h("p", null, legs.length ? where : `${ends}${lifts.map(x => ` · ${x}`).join("")}`), there.length > 0 && h("p", { class: "a-note a-access" }, `${short(v.end)}: ${there.join(" · ")}`), v.of > 1 && h("p", { class: "a-note" }, t.nearest(v.of)), v.picked > 1 && h("p", { class: "a-note" }, t.nearestOf(v.picked))),
      warn: [v.closed && t.closedNote(short(v.end)), v.aed && t.aedNote, v.stale && t.stale],
      detail: detail([legs.length > 0 && ol, in3d(me), source(me, a, facts)]) };
  }
  function profile(plan, l) {
    const pts = [];
    let d = 0, prev = null;
    for (const g of plan.legs) for (const p of g.parts) for (let i = 0; i < p.length; i += 3) {
      const c = [p[i] * 111320 * Math.cos(p[1] * Math.PI / 180), p[i + 1] * 111320, p[i + 2]];
      if (prev) d += Math.hypot(c[0] - prev[0], c[1] - prev[1], c[2] - prev[2]);
      prev = c; pts.push([d, p[i + 2] - GEOID_OFFSET_M - 0.35]);
    }
    const zs = pts.map(p => p[1]), lo = Math.min(...zs), hi = Math.max(...zs), a = Math.min(lo, (lo + hi) / 2 - 2), b = Math.max(hi, (lo + hi) / 2 + 2), W = narrow.matches ? 334 : 440, H = 112;
    const x = v => 40 + v / d * (W - 48), y = z => 10 + (b - z) / (b - a) * (H - 32), path = "M" + pts.map(p => `${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join("L");
    const text = T(l).profileText(num(lo, l, 1), num(hi, l, 1), num(plan.length_m, l, 0));
    const s = svg("prof", 1, `<path d="M40 ${y(a)}H${W - 8}" stroke="currentColor" opacity=".4"/><path d="${path}" fill="none" stroke="var(--route-edge)" stroke-width="7" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="var(--route)" stroke-width="3.5" stroke-linejoin="round"/>` +
      `<g font-size="14" fill="currentColor"><text x="34" y="${y(b) + 8}" text-anchor="end">${num(b, l, 1)}</text><text x="34" y="${y(a)}" text-anchor="end">${num(a, l, 1)}</text><text x="40" y="${H - 4}">0 m</text><text x="${W - 8}" y="${H - 4}" text-anchor="end">${num(plan.length_m, l, 0)} m</text></g>`);
    s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.removeAttribute("aria-hidden"); s.setAttribute("role", "img"); s.setAttribute("aria-label", text);
    return h("div", null, h("b", null, T(l).profile), s, h("p", { class: "a-note" }, text));
  }
  const ORDER = ["1", "out", "0", "-0.5", "-1", "-2", "-3"];
  function byFloor(rows, floorOf, outFirst) {
    const by = new Map();
    for (const x of rows) by.set(floorOf(x), [...(by.get(floorOf(x)) || []), x]);
    return (outFirst ? ["out", ...ORDER.filter(k => k !== "out")] : ORDER).filter(k => by.has(k)).map(k => [k, by.get(k)]);
  }
  function listAnswer(me, a) {
    const v = a.view, t = T(a.lang), l = a.lang, floors = v.levels_table ? [["1", v.rows]] : byFloor(v.rows, x => v.kind === "building" ? "out" : levelsOf(x)[0] || "out"), one = floors[0][0];
    const where = v.within_m ? t.within(num(v.within_m, l, 0)) : v.step_free_total != null ? (v.only_step_free ? t.entrancesOnlyFree : t.entrancesFree(v.n, v.step_free_total)) : v.kind === "storey" ? "" : floors.length > 1 ? t.onFloors : one === "out" ? "" : t.onFloor(lvl(one, l));
    me.rows = floors.flatMap(f => f[1]);
    if (v.levels_table) for (const r of v.rows) { const st = storeys().find(s => s.level === r.levels); r.elevation = st ? elevation(st, l)[0].textContent : null; }
    const plain = floors.length === 1;
    let from = 0;
    if (v.wheel) { me.rows = v.rows; if (!plain) for (const r of v.rows) r.floor = levelsOf(r).length > 0 && t.floors.floor(lvl(levelsOf(r)[0], l)); }
    const wheel = v.wheel && [[t.wheelFirst, v.rows.slice(0, v.wheel.n)], [v.wheel.n ? t.wheelRest : null, v.rows.slice(v.wheel.n)]].filter(x => x[1].length);
    const say = `${v.noun} ${where}`.trim();
    return { say: `${v.n} ${say}${v.wheel ? `. ${v.wheel.text}` : ""}`,
      result: result(h("p", { class: "a-num" }, num(v.n, l, 0)), h("p", { class: "a-say" }, say), v.wheel && [h("p", null, v.wheel.text), v.wheel.note && h("p", { class: "a-note" }, v.wheel.note)], v.step_free_total > 0 && h("p", null, t.stepFreeWays(v.step_free_inside, v.step_free_total - v.step_free_inside)), a.flags.includes("cut") && h("p", { class: "a-note" }, t.cut)),
      warn: [v.kind === "entrance" && t.aedNote],
      detail: detail([wheel ? wheel.map(([title, rows]) => { const g = h("section", { class: "a-group" }, title && h("h3", { class: "a-zone" }, title), rowList(me, a, rows, from)); from += rows.length; return g; }) : floors.map(([lv, rows]) => { const g = plain ? h("section", { class: "a-group" }, rowList(me, a, rows, from)) : group(lv, l, rowList(me, a, rows, from)); from += rows.length; return g; }), in3d(me),
        source(me, a, [v.levels_table && h("p", null, t.levelsNote), v.roofs ? h("p", null, t.roofs(v.roofs)) : null, a.flags.includes("near") && h("p", null, t.near)])]) };
  }
  function countAnswer(me, a) {
    const v = a.view, t = T(a.lang), l = a.lang, n = num(v.n, l, 0), say = v.noun ? `${v.noun} ${v.between ? t.between(lvl(v.between[0], l), lvl(v.between[1], l)) : ""}`.trim() : t.result;
    const all = a.objects.length > 1 && a.objects.length === v.n ? a.objects : [], groups = new Map();
    for (const o of all) { const k = levelsOf(o).join(";"); groups.set(k, [...(groups.get(k) || []), o]); }
    me.rows = [...groups.values()].flat();
    let i = 0;
    const cells = os => h("ul", { class: "a-cells" }, os.map(o => { i++; return h("li", null, link("obj", o.id, { "aria-label": `${i}. ${o.text}`, title: o.text }, String(i))); }));
    return { say: `${n} ${say}`,
      result: result(h("p", { class: "a-num" }, n), h("p", { class: "a-say" }, say), v.where && h("p", null, v.where), v.wheel && h("p", null, v.wheel.text), a.flags.includes("cut") && h("p", { class: "a-note" }, t.cut)),
      warn: [v.kind === "aed" && t.aedNote], top: goButton(a) && h("div", { class: "a-acts" }, goButton(a)),
      detail: detail([[...groups].map(([k, os]) => { const lv = k.split(";").sort((x, y) => Number(y) - Number(x));
          return groups.size < 2 ? h("section", { class: "a-group" }, cells(os)) : lv.length < 2 ? group(lv[0] || "out", l, cells(os)) : h("section", { class: "a-group" }, h("h3", { class: "a-zone" }, upper(t.between(lvl(lv[1], l), lvl(lv[0], l)))), cells(os)); }),
        in3d(me), source(me, a, v.with_room ? h("p", null, t.withRoom(v.with_room)) : null)]) };
  }
  function cardAnswer(me, a) {
    const v = a.view, t = T(a.lang), l = a.lang, lv = levelsOf(v), floor = lv.length > 0 && `${t.floorWord} ${lv.map(x => lvl(x, l)).join(" / ")}`;
    return { say: `${v.title}${v.sub ? `, ${v.sub}` : ""}. ${floor || ""} ${v.facts.map(f => `${f.what}: ${f.value}.`).join(" ")}`,
      result: result(floor && h("p", { class: "a-num" }, h("small", { class: "pre" }, t.floorWord), lv.map(x => lvl(x, l)).join(" / ")), h("p", { class: "a-say" }, v.title), v.sub && h("p", null, v.sub)),
      warn: [v.closed && t.closedNote(v.title)],
      top: (goButton(a) || me.back) && h("div", { class: "a-acts" }, goButton(a), backButton(me)),
      detail: detail([h("dl", { class: "a-facts" }, v.facts.map(f => [h("dt", null, f.what), h("dd", null, f.value)])), in3d(me), v.unknown && h("p", { class: "a-note" }, v.unknown), source(me, a, h("ul", null, v.facts.map(f => h("li", null, `${f.what}: ${f.source}`))))]) };
  }
  function contentsAnswer(me, a) {
    const v = a.view, t = T(a.lang), l = a.lang, say = `${t.places(v.n)} ${t.onFloor(lvl(v.level, l))}`;
    me.rows = v.groups.flatMap(g => g.rows);
    let from = 0;
    const kinds = v.groups.map(g => { const at = from; from += g.rows.length;
      return h("details", { class: "a-kind", open: !!me.kinds?.[g.kind], ontoggle: e => { if (e.target.isConnected) (me.kinds ||= {})[g.kind] = e.target.open; } }, h("summary", { onmouseenter: () => light("obj", g.rows.map(r => r.id)), onmouseleave: () => light(), onfocus: () => light("obj", g.rows.map(r => r.id)), onblur: () => light() }, h("span", null, upper(g.noun)), h("em", null, String(g.n))), h("ul", { class: "a-rows" }, rowNodes(a, g.rows, at))); });
    return { say: `${v.n} ${say}. ${v.groups.map(g => `${g.n} ${g.noun}`).join(", ")}`,
      result: result(h("p", { class: "a-num" }, num(v.n, l, 0)), h("p", { class: "a-say" }, say), v.links.length > 0 && h("p", null, `${t.upDown}: ${v.links.map(x => `${x.n} ${x.noun}`).join(", ")}`)),
      detail: detail([kinds, in3d(me), source(me, a, v.unnamed > 0 && h("p", null, t.unnamedToo(v.unnamed)))]) };
  }
  function nearAnswer(me, a) {
    const v = a.view, t = T(a.lang), walk = v.rows.filter(r => !r.line), line = v.rows.filter(r => r.line), first = v.rows[0];
    const parts = (v.wheel && v.wheel.n ? [[t.wheelFirst, r => r.first], [t.wheelRest, r => !r.first]] : [[null, () => true]]).flatMap(([title, is]) => [[title || t.onFoot, walk.filter(is)], [title ? `${title} · ${t.straight}` : t.straight, line.filter(is)]]).filter(x => x[1].length);
    me.rows = parts.flatMap(x => x[1]);
    let from = 0;
    return { say: `${v.title}. ${v.wheel ? `${v.wheel.text} ` : ""}${[first.title, first.sub, ...(first.access || [])].filter(Boolean).join(", ")}`,
      result: result(null, h("p", { class: "a-say" }, v.title), v.step_free && h("p", null, t.stepFree), v.wheel && [h("p", null, v.wheel.text), v.wheel.note && h("p", { class: "a-note" }, v.wheel.note)]), top: me.back && h("div", { class: "a-acts" }, backButton(me)),
      detail: detail([parts.map(([title, rows]) => { const g = h("section", { class: "a-group" }, h("h3", { class: "a-zone" }, title), rowList(me, a, rows, from)); from += rows.length; return g; }),
        in3d(me), source(me, a, v.notes.map(x => h("p", null, x)))]) };
  }
  function oneAnswer(me, a) {
    const v = a.view, t = T(a.lang), l = a.lang, r = v.row, near = a.flags.includes("near") && h("p", null, t.near);
    const low = r && [r.sub, ...(r.extra || [])].filter(Boolean).join(" · "), more = [low && h("p", null, low), r?.access?.length > 0 && h("p", { class: "a-access" }, upper(r.access.join(" · ")))];
    if (v.type === "aed") {
      const say = `${t.floorWord} ${lvl(v.level, l)}, ${t.inRoom(v.room)}`;
      return { say, warn: [t.aedNote], result: result(h("p", { class: "a-num" }, h("small", { class: "pre" }, t.floorWord), lvl(v.level, l)), h("p", { class: "a-say" }, `${t.aed}, ${t.inRoom(v.room)}`), h("p", null, t.aedProvisional)), top: goButton(a) && h("div", { class: "a-acts" }, goButton(a)),
        detail: detail([h("h3", null, t.aedAssumed), h("ul", { class: "a-list" }, t.aedList.map(x => h("li", null, x))), v.hours && h("p", null, t.aedHours(v.hours)), in3d(me), source(me, a)]) };
    }
    if (v.type === "place") {
      const lv = levelsOf(r), floor = `${t.floorWord} ${lv.map(x => lvl(x, l)).join(" / ")}`;
      const facts = lv.map(x => storeys().find(s => s.level === x)).filter(Boolean).map(st => h("p", null, t.floors.scheme, lv.length > 1 && ` (${lvl(st.level, l)})`, ": ", elevation(st, l).map((x, i) => [i ? " · " : "", x])));
      return { say: `${floor}. ${[r.title, ...(r.access || [])].join(", ")}`, result: result(h("p", { class: "a-num" }, h("small", { class: "pre" }, t.floorWord), lv.map(x => lvl(x, l)).join(" / ")), h("p", { class: "a-say" }, r.title), more), top: goButton(a) && h("div", { class: "a-acts" }, goButton(a)), detail: detail([in3d(me), source(me, a, [facts, near])]) };
    }
    if (v.type === "value") {
      const floor = v.what === "floor" ? a.levels[0] : null, words_ = floor ? t.floorHeight : v.what === "distance" ? t.toStation : t.height;
      return { say: `${num(v.number, l, 2)} m ${words_}`, result: result(figure(v.number, l, "m"), h("p", { class: "a-say" }, floor ? t.floors.floor(lvl(floor, l)) : r ? r.title : words_), (floor || r) && h("p", null, words_), more, statusLine(a)), detail: detail([in3d(me), source(me, a, near)]) };
    }
    return { say: a.answer, result: result(null, h("p", { class: "a-say" }, t.result)), detail: detail([h("p", { class: "a-text" }, a.answer), in3d(me), source(me, a, near)]) };
  }
  function chooseAnswer(me, a) {
    const v = a.view, t = T(a.lang), l = a.lang, c = t.choose, from = v.role === "from", title = from ? c.from : c.to;
    const list = h("div", { class: "a-choices" }), none = h("p", { class: "a-note", role: "status" });
    const plainText = x => x.toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");
    const fill = () => {
      const w = plainText(me.filter || ""), found = v.options.filter(o => !w || plainText(o.label).includes(w));
      list.replaceChildren(...byFloor(found, o => o.level || "out", from).map(([lv, os]) => group(lv, l, offers(os.map(o => [upper(o.label.split(" · ").filter((x, i) => !i || i > 1 || !o.level).join(" · ")), v.ask.replace("{}", o.phrase), null, { ...v.ends, [v.role]: o.place }, upper([...(o.access || []), o.cut && c.cut].filter(Boolean).join(" · "))])))));
      none.textContent = w ? c.found(found.length, v.n) : c.count(v.n);
    };
    fill();
    const many = v.n > 12, q = many && h("input", { id: "ask-filter", autocomplete: "off", spellcheck: "false", placeholder: c.filter, "aria-label": c.filter, value: me.filter || "", oninput: e => { me.filter = e.target.value; fill(); } });
    const other = v.near ? upper(v.near) : v.aed ? `${t.aed}: ${t.floorWord.toLowerCase()} ${lvl(v.aed.level, l)}, ${t.inRoom(v.aed.room)}` : v.other && `${from ? c.goal : c.start}: ${v.other}`;
    return { say: `${title} ${other || ""} ${c.count(v.n)}`,
      result: result(null, h("p", { class: "a-say" }, title), other && h("p", null, other)), warn: [v.aed && t.aedNote], top: h("div", { class: "a-filter" }, q, none),
      detail: detail([list, v.wide && !v.near && h("p", { class: "a-note" }, v.step_free ? c.onlyFree : c.only)]) };
  }
  function noneAnswer(me, a) {
    if (a.view.reason === "not_prepared") {
      const t = T().prepared, all = DEMO?.featured || Object.values(T().tabs).map(x => x[1].find(q => q !== me.q));
      return { say: t.missing, result: result(null, h("p", { class: "a-say" }, t.missingTitle), h("p", null, t.missing)), detail: detail([h("p", { class: "a-note" }, t.try), rows(all, q => choose(q))]) };
    }
    const v = a.view, t = T(a.lang), n = t.none, l = a.lang, read = v.reason === "changes_data";
    const reason = v.reason === "unknown_origin" && v.name ? "origin_name" : v.reason, fromHere = ["unknown_origin", "unknown_condition"].includes(v.reason);
    const why = reason === "origin_name" ? n.origin_name : ["which_place", "place_not_found", "no_fact", "no_route_building"].includes(v.reason) ? n[v.reason](v.name) : v.reason === "no_way" ? v.only_free ? n.no_way_free(v.end || v.name) : n.no_way(v.name) : ["not_held", "none_of_kind"].includes(v.reason) ? n[v.reason](v.what) : v.reason === "no_hours" ? n.no_hours + (v.hours ? ` ${n.loungeHours(v.hours)}` : "") : v.reason === "too_far" ? n.too_far(num(v.max_m, l, 0)) : v.reason === "no_connection" ? n.no_connection(v.noun, lvl(v.levels[0], l), lvl(v.levels[1], l)) : n[v.reason] || n.not_in_graph;
    const chosen = ["which_place", "place_not_found", "no_way", "which_level"].includes(v.reason), offer = chosen ? a.offers.map(o => [o.label, o.question, o.place, o.ends]) : fromHere ? a.origins.map(o => [upper(o), n.from(o, v.step_free, v.to_aed === false ? v.to : null)]) : t.examples.map(q => [q, q]);
    const title = read ? n.readTitle : v.reason === "which_level" ? n.whichLevel : v.reason === "none_of_kind" ? n.noneTitle : v.reason === "which_place" ? n.whichTitle : v.reason === "place_not_found" ? n.notFound(v.name) : reason === "origin_name" ? n.noRoutesFrom(v.name) : v.reason === "unknown_condition" ? n.notUsed(v.name) : ["no_way", "no_route_building"].includes(v.reason) ? n.noWayTitle : n.title;
    return { say: `${title}. ${why}`, result: result(null, h("p", { class: "a-say" }, title), h("p", null, why)),
      detail: detail([!fromHere && !["which_place", "no_way", "which_level"].includes(v.reason) && offer.length > 0 && h("p", { class: "a-note" }, chosen ? n.similar : n.have), offers(!chosen ? (DEMO?.featured || t.examples).map(q => [q, q]) : offer), fromHere && h("p", { class: "a-note" }, n.elsewhere)]) };
  }
  const upper = x => x && x[0].toUpperCase() + x.slice(1);
  const result = (big, ...say) => h("section", { class: "a-result", tabindex: "-1" }, big, h("div", { class: "a-text2" }, say));
  const detail = nodes => h("div", { class: "a-view" }, h("div", { class: "a-scroll", onscroll: moreBelow }, nodes));
  function moreBelow() {
    const s = root.querySelector(".a-scroll");
    s?.parentElement.classList.toggle("more", s.scrollHeight - s.clientHeight - s.scrollTop > 8);
  }
  const watch = new ResizeObserver(() => { moreBelow(); fit(); });
  const group = (lv, l, ...nodes) => h("section", { class: "a-group" }, h("h3", { class: "a-zone" }, zone(lv, l)), nodes);
  function answerParts(me) {
    const a = inLang(me.a), make = { route: routeAnswer, list: listAnswer, count: countAnswer, card: cardAnswer, contents: contentsAnswer, near: nearAnswer, none: noneAnswer, choose: chooseAnswer }[a.view.type] || oneAnswer;
    const p = { ...make(me, a), lang: a.lang };
    if (a.understood && a.view.type !== "none") { const t = `${T(a.lang).follow.understood} ${a.understood}`; p.result.querySelector(".a-text2").append(h("p", { class: "a-understood" }, t)); p.say = `${t}. ${p.say}`; }
    return p;
  }
  function problemBand() {
    const t = T().problem;
    return h("section", { class: "a-problem" }, h("h3", { class: "a-say" }, t.title), h("p", null, t.rest),
      h("button", { class: "a-main", onclick: async () => { await status(); paint(); (S.problem ? root.querySelector(".a-main") : ui.q)?.focus(); } }, t.retry),
      h("details", { class: "a-source" }, h("summary", null, t.how), h("div", { class: "a-more-info" }, S.problem.map(([k, cmd]) => [h("p", null, t[k]), h("pre", null, cmd)]))));
  }
  function paint() {
    if (!S.on) return;
    const answered = !!S.answer && !S.run, other = false;
    const p = answered ? answerParts(S.answer) : {}, problem = !S.run && !!S.problem && (!answered || other), t = T();
    const keep = document.activeElement?.id === "ask-q" ? [ui.q.selectionStart, ui.q.selectionEnd] : null;
    root.lang = lang; root.className = answered ? "has-answer" : "";
    if (answered && !S.tip) root.classList.add("answered");
    root.setAttribute("aria-label", name().title);
    const note = h("p", { class: "a-state" }, S.message ? S.message() : "");
    ui.state = note;
    const warn = [...(p.warn || []), answered && inLang(S.answer.a).beyond].filter(Boolean);
    const body = answered && !problem && !S.tip && h("div", { class: "a-answer", lang: p.lang }, p.result, warn.length > 0 && h("div", { class: "a-fixed" }, warn.map(x => h("p", null, pic("warn"), x))), p.top, p.detail);
    root.replaceChildren(...[header(), field(), note,
      FEATURES.followUp && answered && h("p", { class: "a-note" }, `${t.follow.understood} ${S.answer.a.understood || S.answer.q}`),
      (other || answered && S.tip) && h("button", { class: "a-link", onclick: backToAnswer }, t.back),
      problem ? problemBand() : (!answered || S.tip) && !S.run && (S.menu ? past() : start()), body,
      answered && S.obj && h("div", { class: "a-picked" }, h("span", null, `${t.object.selected}: ${S.obj.name}`), h("button", { class: "a-link", onclick: () => { const o = S.sel; home(true); select(o); ui.q.focus(); } }, t.object.ask)),
      h("div", { class: "a-notice", role: "status" }), FEATURES.followUp && answered && follow(), sos(), live].filter(Boolean));
    if (keep && ui.q?.isConnected) { ui.q.focus(); ui.q.setSelectionRange(...keep); }
    markSheet(); if (answered) brief(p);
    ui.size();
    if (S.answer?.pinned) markRow(S.answer.pinned, false);
    paintFloors(); notice();
    paintTab(); fit();
    watch.disconnect();
    for (const e of [root, ...root.querySelectorAll(".a-scroll, .a-scroll > *")]) watch.observe(e);
    moreBelow();
    return p;
  }
  function fit() {
    if (S.dragging) return;
    const box = S.open ? root : tabBox, tall = sheet() && S.sheet === "full";
    const ph = !S.on || !narrow.matches || sheet() && side.matches ? "0px" : tall ? `${Math.round(innerHeight * 0.45)}px` : `${box.offsetHeight}px`;
    if (document.body.style.getPropertyValue("--ph") !== ph) { document.body.style.setProperty("--ph", ph); redraw(); }
  }
  function backToAnswer() { S.text = S.answer.q; S.message = null; S.tip = false; paint(); toResult(); }
  function home(keep3dSelection) {
    clear3d();
    Object.assign(S, { sheet: "half", answer: null, text: "", message: null, hot: null, menu: false, tip: false, typing: null });
    S.several = many();
    if (!keep3dSelection) { S.sel = S.obj = null; unpick(); }
    paint();
  }
  function setLang(k) {
    lang = k; store.set("ask-lang", k);
    viewLang();
    S.obj = objectOf(S.sel);
    const at = root.querySelector(".a-scroll")?.scrollTop, p = paint();
    if (at) root.querySelector(".a-scroll").scrollTop = at;
    live.textContent = p?.say || "";
    root.querySelector(".a-lang").focus();
  }
  function viewLang() { tr.lang = S.on ? lang : "es"; if (ASK.map) retext(); }
  const redraw = () => { if (ASK.map) scene.requestRender(); }, unpick = () => { if (ASK.map) clearSelection(); };
  function setOpen(on, focus) {
    S.open = on;
    layout();
    if (on) { paint(); ; }
    if (focus) (on ? document.getElementById("ask-hide") : document.getElementById("ask-open"))?.focus();
  }
  function layout() {
    root.hidden = !S.on || !S.open;
    document.body.classList.toggle("ask-side", S.on);
    document.body.classList.toggle("ask-hidden", !S.open);
    document.body.classList.toggle("sheet", sheet());
    document.body.classList.toggle("sheet-side", sheet() && side.matches);
    paintTab(); paintFloors(); fit();
    redraw();
  }
  const chosenEnds = q => S.place?.ends && q === S.place.q ? S.place.ends : {};
  const placeId = q => S.place?.id && q.startsWith(S.place.q) ? S.place.id : S.obj?.prefix && q.startsWith(`${S.obj.prefix}: `) ? S.sel?.id : undefined;
  const post = (null);
  async function status() {
    return null;
  }
  function cancel() {
    return;
  }
  async function ask(q) {
    if (!q || S.run || q.length > MAX) return;
    return askPrepared(q);
  }
  let loading = null;
  const prepared = () => loading ||= fetchJson("./data/ask_prepared.json").then(d => { S.ready = d; }).catch(e => console.error(e));
  async function type(q) {
    const me = S.typing = {}, box = ui.q, t0 = performance.now(), ms = still.matches ? 0 : Math.min(700, 14 * q.length);
    for (let n = 0; n < q.length;) {
      n = ms ? Math.min(q.length, Math.ceil(q.length * (performance.now() - t0) / ms)) : q.length;
      box.value = q.slice(0, n); ui.size();
      if (ms) await new Promise(r => setTimeout(r, n < q.length ? 16 : 120));
      if (S.typing !== me) return false;
    }
    return true;
  }
  async function askPrepared(q) {
    if (S.answer || S.tip) home();
    const ready = prepared();
    if (!await type(q)) return;
    await ready;
    const a = S.ready[lang]?.[q] || { state: "refused", lang, answer: "", view: { type: "none", reason: "not_prepared" }, objects: [], statuses: [], levels: [], flags: [], origins: [], route: null, used: null };
    clear3d();
    S.answer = { q, a, plan: null };
    S.past = [S.answer, ...S.past.filter(x => x.q !== q)].slice(0, 20);
    await show();
  }
  async function show() {
    const me = S.answer, a = me.a;
    Object.assign(S, { sheet: "half", text: me.q, message: null, sel: null, obj: null, menu: false, tip: false, typing: null });
    unpick();
    if (a.route) { try { me.plan ||= await ASK_ROUTE.load(a.route); } catch (e) { console.error(e); } }
    if (S.answer !== me) return;
    const p = paint();
    live.textContent = p?.say || "";
    toResult();
    await show3d(me).catch(e => console.error(e));
  }
  const INSIDE = new Set(["Room", "BuildingInstallation", "Opening", "BuildingFurniture"]);
  function badge(text, hot) {
    const c = document.createElement("canvas"), k = 2, w = text ? 30 : hot ? 24 : 15;
    c.width = c.height = w * k;
    const x = c.getContext("2d");
    x.scale(k, k);
    const night = "#0b1b3a", [bg, fg] = hot ? ["#ffffff", night] : [night, "#ffffff"];
    x.fillStyle = bg; x.strokeStyle = fg; x.lineWidth = text ? 2 : hot ? 5 : 2.5;
    if (text) { x.fillRect(0, 0, w, w); x.strokeRect(1, 1, w - 2, w - 2); x.fillStyle = fg; x.font = `700 ${text.length > 1 ? 16 : 20}px Overpass, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, w / 2 + 2); }
    else { x.beginPath(); x.arc(w / 2, w / 2, w / 2 - x.lineWidth / 2 - .5, 0, 7); x.fill(); x.stroke(); }
    return c;
  }
  function clear3d() {
    ASK.seq++;
    S.view = null;
    ASK_ROUTE.clear();
    endPeek();
    if (S.answer) { S.answer.shown = S.answer.waiting = false; }
    notice();
    if (!ASK.saved) return;
    const s = ASK.saved;
    ASK.saved = null; ASK.ids = new Set(); ASK.hot = new Set(); S.hot = null;
    askBuildings([]);
    for (const e of ASK.marks) viewer.entities.remove(e);
    ASK.marks = [];
    if (s.tex && !TEX.on) setTextures(true);
    applyIndoorStyles();
    scene.requestRender();
  }
  function hotObjects(ids) {
    if (!ASK.saved || !ids.length && !ASK.hot.size) return;
    const old = ASK.hot, hot = ASK.hot = new Set(ids);
    for (const e of ASK.marks) if (e._ask && hot.has(e._ask) !== old.has(e._ask)) {
      const on = hot.has(e._ask);
      if (e._line) { e.polyline.width = on ? 13 : 7; continue; }
      e.billboard.image = badge(e._dot && !on ? "" : e._text, on);
      if (e._dot) e.billboard.eyeOffset = new Cesium.Cartesian3(0, 0, on ? -5 : 0);
    }
    askBuildings(ASK.buildings || []);
    const base = peek ? peek.before : [...visibleLevels], hidden = S.answer.a.objects.filter(o => hot.has(o.id) && o.label !== "Building").map(o => (o.levels || "").split(";").filter(lv => indoor.levels[lv])).filter(lv => lv.length && !lv.some(x => base.includes(x)));
    if (!peekAt(hidden.map(lv => lv[0]))) applyIndoorStyles();
    scene.requestRender();
  }
  let peek = null, peekEnd = 0;
  function peekAt(levels_) {
    clearTimeout(peekEnd);
    if (levels_.length) {
      peek ||= { before: [...visibleLevels] };
      const now = [...new Set([...peek.before, ...levels_])];
      peek.now = String(now);
      if (String([...visibleLevels]) === peek.now) return false;
      setLevels(now, { updateUrl: false });
      return true;
    }
    if (peek) peekEnd = setTimeout(endPeek, 250);
    return false;
  }
  function endPeek() {
    clearTimeout(peekEnd);
    const p = peek;
    peek = null;
    if (p && String([...visibleLevels]) === p.now) setLevels(p.before, { updateUrl: false });
  }
  const sphereOf = o => new Cesium.BoundingSphere(Cesium.Cartesian3.fromDegrees(o.place.lon, o.place.lat, o.place.z + GEOID_OFFSET_M), o.place.radius);
  function fitView(items, min) {
    const views = [-30, 60, -120].map(k => fitAt(items, min, k)), best = views.reduce((a, b) => b.z > a.z ? b : a), kept = views.find(v => v.heading === S.view.heading);
    const v = kept || (best.z * 1.25 > views[0].z ? best : views[0]);
    S.view.heading = v.heading;
    viewer.camera.flyTo({ destination: v.to, orientation: { direction: v.dir, up: v.up }, duration: still.matches ? 0 : 1.2 });
  }
  function fitAt(items, min, heading) {
    const [W, H] = freeSize(), box = id => { const e = document.getElementById(id); return e.checkVisibility() ? e.getBoundingClientRect() : null; };
    const below = ["sources", "floors"].map(box).filter(Boolean).map(r => r.top), several_ = floorBox.querySelector("[data-several]")?.getBoundingClientRect();
    const top = Math.max(0, ...["bar", "nav-open"].map(box).filter(Boolean).map(r => r.bottom)) + 40, bottom = Math.min(H, ...below, several_?.top || H) - 14;
    const per = 2 * Math.tan(FOV / 2) / Math.max(W, H), left = 32, right = W - 32, safe = Math.max(60, bottom - top), mid = (top + bottom) / 2;
    const L = (left - W / 2) * per, R = (right - W / 2) * per, U = (H / 2 - (mid - safe / 2)) * per, D = (H / 2 - (mid + safe / 2)) * per;
    const at = Cesium.BoundingSphere.fromPoints(items.map(x => x.p)).center, m = Cesium.Transforms.eastNorthUpToFixedFrame(at), a = Cesium.Math.toRadians(heading), b = Cesium.Math.toRadians(-50);
    const world = (x, y, z) => Cesium.Matrix4.multiplyByPointAsVector(m, new Cesium.Cartesian3(x, y, z), new Cesium.Cartesian3());
    const dir = world(Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)), up = world(-Math.sin(a) * Math.sin(b), -Math.cos(a) * Math.sin(b), Math.cos(b)), side_ = Cesium.Cartesian3.cross(dir, up, new Cesium.Cartesian3());
    const P = items.map(({ p, r }) => { const v = Cesium.Cartesian3.subtract(p, at, new Cesium.Cartesian3()), dot = w => Cesium.Cartesian3.dot(v, w); return { x: dot(side_), y: dot(up), z: dot(dir), r: r || 0 }; });
    const most = f => Math.max(...P.map(f)), least = f => Math.min(...P.map(f));
    const xr = most(q => q.x + q.r - R * q.z), xl = least(q => q.x - q.r - L * q.z), yu = most(q => q.y + q.r - U * q.z), yd = least(q => q.y - q.r - D * q.z);
    const z = Math.min((xl - xr) / (R - L), (yd - yu) / (U - D), least(q => q.z) - 20, -min), x = (xr + R * z + xl + L * z) / 2, y = (yu + U * z + yd + D * z) / 2;
    const to = [[side_, x], [up, y], [dir, z]].reduce((c, [w, k]) => Cesium.Cartesian3.add(c, Cesium.Cartesian3.multiplyByScalar(w, k, new Cesium.Cartesian3()), c), Cesium.Cartesian3.clone(at));
    return { heading, z, to, dir, up };
  }
  function frame(spheres, min, points) {
    if (!spheres.length) return;
    S.view = { min, items: points?.length ? points.map(p => ({ p })) : spheres.map(s => ({ p: s.center, r: s.radius })) };
    ASK.moved = false;
    if (sheet()) return fitView(S.view.items, min);
    const bs = Cesium.BoundingSphere.fromBoundingSpheres(spheres), [W, H] = freeSize();
    const half = Math.tan(FOV / 2) * Math.min(1, W / H, H / W);
    flyAround(bs.center, Cesium.Math.toRadians(-30), Cesium.Math.toRadians(-50), Math.max(min, (narrow.matches ? 1.9 : 1.5) * bs.radius / half), still.matches ? 0 : 1.5);
  }
  function goTo(kind, key) {
    if (!ASK.map) return;
    if (S.sheet === "full" && narrow.matches) setSheet("half");
    const st = kind === "obj" && S.answer?.a.objects.find(o => o.id === key && o.label === "Storey");
    if (st) { setLevels([st.levels]); return frameLevels(); }
    if (!S.answer?.shown) return;
    if (peek) { peek = null; setLevels([...visibleLevels]); several(); }
    if (kind === "leg") {
      const g = S.answer.plan.legs[key], want = g.level === "out" ? null : g.level;
      if (want && !visibleLevels.has(want)) { setLevels([...visibleLevels, want]); several(); }
      return frame(ASK_ROUTE.spheres(key), 45);
    }
    const o = S.answer.a.objects.find(x => x.id === key);
    if (!o?.place) return;
    const lv = (o.levels || "").split(";").filter(x => indoor.levels[x]);
    if (o.label !== "Building" && lv.length && !lv.some(x => visibleLevels.has(x))) { setLevels([...visibleLevels, lv[0]]); several(); }
    frame([sphereOf(o)], o.label === "Building" ? 160 : 70);
  }
  function markRow(key, scroll = true) {
    const [kind, id] = key;
    S.answer.pinned = key;
    for (const e of root.querySelectorAll("[aria-current]")) e.removeAttribute("aria-current");
    if (scroll && kind === "obj" && ![...root.querySelectorAll("[data-obj]")].some(e => e.dataset.obj === id)) root.querySelector(".a-more")?.click();
    const e = [...root.querySelectorAll(`[data-${kind}]`)].find(x => x.getAttribute(`data-${kind}`) === String(id));
    if (!e) return false;
    e.setAttribute("aria-current", "true");
    if (scroll) { e.scrollIntoView({ block: "nearest" }); e.focus({ preventScroll: true }); }
    return true;
  }
  function pick(picked) {
    if (!S.on || !S.answer?.shown || !picked) return false;
    if (picked.id && picked.id.askLeg !== undefined) return markRow(["leg", picked.id.askLeg]);
    if (picked.id instanceof Cesium.Entity && picked.id._ask) return markRow(["obj", picked.id._ask]);
    return false;
  }
  function picked3d(picked) {
    if (!S.on) return;
    const d = describe(picked);
    if (d && S.answer?.shown && S.answer.a.objects.some(o => o.id === d.id) && markRow(["obj", d.id])) return;
    if (!d) { if (S.sel) { S.sel = S.obj = null; paint(); } return; }
    return;
  }
  const asks = a => a.view.type === "choose" && a.objects.length > 0;
  function answerLevels(me) {
    const a = me.a;
    if (a.state !== "answered" && !asks(a)) return [];
    const l = a.route && me.plan ? me.plan.levels : a.view.kind === "entrance" ? ["0"] : a.view.type === "list" || a.view.type === "place" ? a.objects.flatMap(o => (o.levels || "").split(";").slice(0, 1)) : a.levels;
    return LEVEL_ORDER.filter(lv => l.includes(lv) && storeys().some(s => s.level === lv));
  }
  function frameAnswer(me) {
    const a = me.a, blds = a.objects.filter(o => o.label === "Building");
    if (a.view.levels_table) return frameLevels();
    const all = [...a.objects, ...(a.also || [])], near = all.filter(o => !o.outline);
    frame(a.route ? ASK_ROUTE.spheres() : (a.also?.length && near.length ? near : all).filter(o => o.place && !(a.view.type === "list" && a.view.kind === "building" && o.id === HBF_BUILDING_ID && blds.length < 3)).map(sphereOf), blds.length ? 220 : 60, a.route && ASK_ROUTE.points());
  }
  async function show3d(me, keepView) {
    const a = me.a;
    clear3d();
    if (a.state !== "answered" && !asks(a) || (!a.objects.length && !a.route)) return;
    const say = (...x) => { me.note = x.filter(Boolean); if (S.answer === me) for (const e of root.querySelectorAll(".a-3d")) { e.textContent = note3d(me, e.classList.contains("low")); e.hidden = !e.textContent; } };
    if (ASK.failed) return say(["noMap"]);
    if (!indoor.connectors) { me.waiting = true; return say(["loading"]); }
    const seq = ++ASK.seq;
    ASK.saved = { tex: false };
    me.shown = true;
    const inside = a.route ? [] : a.objects.filter(o => INSIDE.has(o.label)), blds = a.objects.filter(o => o.label === "Building"), other = a.route ? [] : a.objects.filter(o => !INSIDE.has(o.label) && o.label !== "Building" && o.label !== "Storey");
    const show = answerLevels(me);
    const also = a.route ? [] : a.also || [], wide = [...inside, ...also].filter(o => o.outline);
    ASK.ids = new Set([...inside, ...also].filter(o => !o.outline).map(o => o.id));
    for (const o of wide) for (const ring of o.outline) {
      const up = ring.map((v, i) => i % 3 === 2 ? v + GEOID_OFFSET_M + 0.3 : v), e = viewer.entities.add({ name: "Respuesta", polyline: { positions: Cesium.Cartesian3.fromDegreesArrayHeights(up), width: 7, arcType: Cesium.ArcType.NONE,
        material: new Cesium.PolylineOutlineMaterialProperty({ color: Cesium.Color.WHITE, outlineColor: Cesium.Color.fromCssColorString("#0b1b3a"), outlineWidth: 2 }) } });
      e._ask = o.id; e._line = true; e._levels = (o.levels || "").split(";").filter(Boolean);
      ASK.marks.push(e);
    }
    for (const o of also) if (o.place && o.label === "Opening") {
      const e = viewer.entities.add({ name: "Respuesta", position: Cesium.Cartesian3.fromDegrees(o.place.lon, o.place.lat, o.place.z + GEOID_OFFSET_M), billboard: { image: badge("", false), scale: 0.5, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
      e._levels = (o.levels || "").split(";").filter(Boolean);
      ASK.marks.push(e);
    }
    ASK.buildings = blds.map(o => o.id).filter(id => a.view.type !== "list" || id !== HBF_BUILDING_ID);
    if (blds.length && TEX.on && blds.some(o => TEX.replaced.has(o.id))) { ASK.saved.tex = true; setTextures(false); }
    if (!keepView) { S.several = show.length > 1; setLevels(show); }
    askBuildings(ASK.buildings);
    const rows = (me.rows || []).slice(0, a.view.type === "count" ? MAX_MARKS : FIRST_ROWS).map(r => r.id), nearPin = q => aedInfo && Cesium.Cartesian3.distance(Cesium.Cartesian3.fromDegrees(q.lon, q.lat), Cesium.Cartesian3.fromDegrees(aedInfo.lon, aedInfo.lat)) < 3;
    if (!a.route) for (const o of [...inside, ...(blds.length <= FIRST_ROWS + 1 ? blds : [])]) if (o.place && !nearPin(o.place) && (!me.rows || o.id !== HBF_BUILDING_ID) && !(a.view.kind === "entrance" && !me.rows.some(r => r.id === o.id))) {
      const i = rows.indexOf(o.id), text = i >= 0 && (a.view.type === "list" || a.view.type === "count") ? String(i + 1) : "", dot = a.view.type === "count";
      const e = viewer.entities.add({ name: "Respuesta", position: Cesium.Cartesian3.fromDegrees(o.place.lon, o.place.lat, o.place.z + GEOID_OFFSET_M),
        billboard: { image: badge(dot ? "" : text, false), scale: 0.5, pixelOffset: new Cesium.Cartesian2(0, text && !dot ? -26 : 0), disableDepthTestDistance: Number.POSITIVE_INFINITY } });
      e._ask = o.id; e._text = text; e._dot = dot; e._levels = o.label === "Building" ? [] : (o.levels || "").split(";").filter(Boolean);
      ASK.marks.push(e);
    }
    if (a.route && me.plan) ASK_ROUTE.draw(me.plan, still.matches);
    levels();
    if (!keepView) frameAnswer(me);
    if (a.route) return say([me.plan ? "hidden" : "noRoute"]);
    const sets = [...show.map(lv => indoor.levels[lv].tileset), indoor.connectors].filter(Boolean), drawn = new Set();
    let ready = !inside.length;
    for (let i = 0; i < 60 && !ready; i++) {
      await new Promise(r => setTimeout(r, 250));
      if (seq !== ASK.seq) return;
      ready = sets.every(s => s.root && s.root.contentReady);
    }
    const walk = tile => {
      for (let i = 0; tile.content && i < tile.content.featuresLength; i++) { const f = tile.content.getFeature(i); drawn.add(f.getProperty("id")); if (f.getProperty("kind") === "floor") drawn.add(f.getProperty("room_id")); }
      tile.children.forEach(walk);
    };
    if (ready) for (const s of sets) if (s.root) walk(s.root);
    const missing = (ready ? inside.filter(o => !drawn.has(o.id)).length : 0) + blds.filter(o => !(o.id in ASK.featureOf) || STRUCT.on && STRUCT.hide.has(o.id)).length + other.length;
    say(!ready && ["loading"], missing && ["missing", missing], ASK.saved?.tex && ["hiddenFacades"]);
  }
  function mode(validator) {
    if (validator === !S.on) return;
    if (validator) { cancel(); clear3d(); }
    S.on = !validator; S.sel = S.obj = null;
    layout(); viewLang();
    if (S.on) { S.several ||= many(); paint(); if (S.answer) show3d(S.answer, true).catch(e => console.error(e)); }
  }
  addEventListener("keydown", e => {
    return;
  });
  addEventListener("keydown", e => { if (!e.metaKey && !e.ctrlKey && !e.altKey) document.documentElement.classList.add("keys"); }, true);
  addEventListener("pointerdown", () => document.documentElement.classList.remove("keys"), true);
  addEventListener("pagehide", cancel);
  for (const q of [narrow, side]) q.addEventListener("change", () => { if (S.view) S.view.heading = null; layout(); paint(); });
  let turned = 0;
  addEventListener("resize", () => { clearTimeout(turned); turned = setTimeout(() => { fit(); reframe(); }, 200); });
  let begun = false;
  async function init() {
    layout(); viewLang();
    if (ASK.map) viewer.camera.moveEnd.addEventListener(notice);
    if (begun) return;
    begun = true;
    paint();
    const [data] = await Promise.allSettled([(null), (prepared())]);
    if (data.status === "fulfilled") S.known = data.value;
    S.obj = objectOf(S.sel);
    if (!S.run) paint();
  }
  const failed = () => { const me = S.answer; if (me) show3d(me).catch(e => console.error(e)); };
  return { init, failed, levels, several, pick, picked: picked3d, unselect: () => { if (S.sel) { S.sel = S.obj = null; paint(); } }, mode, state: S, ask, paint, setLang, answerLevels, FEATURES };
})();
