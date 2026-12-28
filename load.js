var mapFailed;
(() => {
  const phone = matchMedia("(max-width: 760px), (pointer: coarse) and (max-height: 500px)").matches, box = document.getElementById("map-state"), sleep = ms => new Promise(r => setTimeout(r, ms));
  const TEXT = { loading: "Loading the 3D map. You can already choose a question.", slow: "The 3D map is taking a while. The questions and answers already work.",
    map: "The 3D map could not be loaded. The questions and answers still work.", part: "Part of the 3D map could not be loaded. The questions and answers still work.",
    photo: "The aerial photo could not be loaded. The station, the routes and the answers still work." };
  let said = null;
  function say(key) {
    if (said === "map") return;
    said = key;
    box.hidden = !key;
    document.body.classList.toggle("map-failed", key === "map");
    if (!key) return;
    const text = document.createElement("span"), wait = key === "loading" || key === "slow", button = document.createElement("button");
    text.textContent = TEXT[key];
    box.className = wait ? "panel wait" : key === "map" ? "panel fatal" : "panel";
    button.type = "button"; button.textContent = wait || key === "map" ? "Try again" : "Close";
    button.onclick = () => key === "map" ? location.reload() : say(null);
    box.replaceChildren(text, ...(wait ? [] : [button]));
  }
  const failed = (key, e) => { console.warn(TEXT[key], e?.message || e || ""); if (key === "map") { ASK.failed = true; ASKUI.failed(); } say(key); };
  mapFailed = failed;
  let done = {}; const when = Object.fromEntries(["station", "ground", "textures", "trees"].map(k => [k, new Promise(r => { done[k] = r; })]));
  ASK.stage = name => ({ ground: when.station, bridges: when.station, trees: phone ? when.trees : when.ground, textures: when.textures })[name];
  const ready = t => !!t?.root && (t.root.contentReady || t.root.children.some(x => x.contentReady));
  const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
  async function start() {
    say("loading");
    const late = setTimeout(() => said === "loading" && say("slow"), 25000);
    try {
      await script("./cesium/Cesium.js");
      const from = Cesium.Cesium3DTileset.fromUrl;
      Cesium.Cesium3DTileset.fromUrl = async (...a) => { const t = await from.apply(Cesium.Cesium3DTileset, a); t.tileFailed.addEventListener(e => failed("part", new Error(e.url))); return t; };
      await script("./viewer.js");
      if (!ASK.map) throw new Error("the map did not start");
    } catch (e) { clearTimeout(late); return failed("map", e); }
    const levels = ASKUI.levels;
    ASKUI.levels = () => { levels(); if (ASK.map && !visibleLevels.size && !phone) done.textures(); };
    for (const [id, k] of [["tex-toggle", "textures"], ["trees-toggle", "trees"]]) document.getElementById(id).addEventListener("change", e => e.target.checked && done[k]());
    if (phone) { setTextures(false); setTrees(false); document.getElementById("trees-toggle").checked = false; aoToggle.checked = false; setAo(false); scene.globe.maximumScreenSpaceError = 3; sharp(); }
    scene.globe.baseColor = Cesium.Color.fromCssColorString("#bdb9b1");
    scene.canvas.addEventListener("webglcontextlost", e => failed("map", e));
    photo();
    for (let i = 0; !(indoor.connectors && buildingsTileset && ready(buildingsTileset) && [...visibleLevels].every(lv => ready(indoor.levels[lv]?.tileset)) && (!visibleLevels.size || ready(indoor.connectors))); i++) {
      if (said === "map") return;
      if (said === "part" || i > 1200) break;
      await sleep(100);
    }
    clearTimeout(late);
    document.body.classList.add("map-ready");
    if (said === "loading" || said === "slow") say(null);
    done.station();
    for (let i = 0; !(groundTileset && ready(groundTileset) && groundTileset.tilesLoaded) && said !== "part" && i < 300; i++) await sleep(100);
    done.ground();
  }
  function sharp() {
    const steps = [2, 1.5, 1].map(x => Math.min(x, devicePixelRatio)); let last = 0, slow = 0, n = 0;
    viewer.resolutionScale = steps.shift();
    scene.postRender.addEventListener(() => {
      const now = performance.now(), dt = now - last; last = now;
      if (dt > 400 || !document.body.classList.contains("map-ready")) return;
      n++; if (dt > 45) slow++;
      if (n < 40) return;
      if (slow > 26 && steps.length) viewer.resolutionScale = steps.shift();
      n = slow = 0;
    });
  }
  function photo() {
    const p = dopLayer.imageryProvider, ask = p.requestImage.bind(p); let good = 0, bad = 0;
    p.requestImage = (...a) => { const r = ask(...a); r?.then(() => { good++; }, () => { if (++bad === 4 && !good) failed("photo"); }); return r; };
    p.errorEvent.addEventListener(() => {});
  }
  start();
})();
