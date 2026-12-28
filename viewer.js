"use strict";
  const TILESET_URL = "./tiles/hbf_lod2_1km/tileset.json";
  const BRIDGES_URL = "./tiles/hbf_bridges/tileset.json";
  const STRUCT_URL = "./tiles/hbf_structures/tileset.json";
  const STRUCT_DATA_URL = "./data/hbf_structures.json";
  const TEX_URL = "./tiles/hbf_lod3_textured/tileset.json";
  const TEX_DATA_URL = "./data/hbf_lod3_textured.json";
  const GROUND_URL = "./tiles/hbf_ground_alkis/tileset.json";
  const TREES_URL = "./tiles/hbf_trees/tileset.json";
  const BRIDGE_MASK_URL = "./data/hbf_bridges_footprints.geojson";
  const BRIDGE_MASK_COLOR = "#6f6a64";
  const TERRAIN_URL = "./terrain/hbf_dgm1_draw";
  const TERRAIN_PATCH_URL = "./data/hbf_terrain_patch.json";
  const HBF = { lon: 10.0069, lat: 53.5530 };
  const HBF_ELLIPSOIDAL_H = 14.0 + GEOID_OFFSET_M;
  const HBF_GLASS_ALPHA = 0.15;
  let hbfGlass = false;
  const LGV = "Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung (LGV)";
  const DL_DE_BY = '<a href="https://www.govdata.de/dl-de/by-2-0" target="_blank" rel="noopener">dl-de/by-2.0</a>';
  const OSM_ATTR = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors (ODbL)';
  const OSM_TILE_POLICY = '<a href="https://operations.osmfoundation.org/policies/tiles/" target="_blank" rel="noopener">OSM tile usage policy</a>';
  const BKG_ATTR = 'Quasigeoid GCG2016: © Bundesamt für Kartographie und Geodäsie (BKG), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>';
  const LABELS_URL = "./data/hbf_labels.geojson";
  const TILE_VERSIONS = fetch("./tiles/versions.json", { cache: "no-store" })
    .then(r => r.ok ? r.json() : {}).catch(() => ({}));
  async function vurl(url) {
    const m = url.match(/tiles\/([^/]+)\//);
    const v = m ? (await TILE_VERSIONS)[m[1]] : undefined;
    return v ? `${url}${url.includes("?") ? "&" : "?"}v=${v}` : url;
  }
  const terrain = new Cesium.Terrain(Cesium.CesiumTerrainProvider.fromUrl(
    TILE_VERSIONS.then(v => new Cesium.Resource({ url: TERRAIN_URL,
      queryParameters: v[`terrain/${TERRAIN_URL.split("/").pop()}`] ? { tv: v[`terrain/${TERRAIN_URL.split("/").pop()}`] } : {} })),
    { requestVertexNormals: true }));
  let terrainPatch = null;
  vurl(TERRAIN_PATCH_URL).then(fetchJson).then(j => { terrainPatch = j; }).catch(() => {});
  function inTerrainPatch(lon, lat) {
    if (!terrainPatch) return false;
    const inRing = r => {
      let ins = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [xi, yi] = r[i], [xj, yj] = r[j];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) ins = !ins;
      }
      return ins;
    };
    return terrainPatch.polygons.some(p => inRing(p[0]) && !p.slice(1).some(inRing));
  }
  const viewer = new Cesium.Viewer("cesium", {
    baseLayer: false,
    terrain,
    baseLayerPicker: false,
    geocoder: false,
    homeButton: false,
    sceneModePicker: false,
    navigationHelpButton: false,
    animation: false,
    timeline: false,
    fullscreenButton: false,
    selectionIndicator: false,
    ...(window.ASK_DEMO ? { skyBox: false } : {}),
    infoBox: false,
    creditContainer: "credits-text",
    shadows: false,
  });
  const scene = viewer.scene;
  const FOV = viewer.camera.frustum.fov;
  function freeSize() {
    const c = document.getElementById("cesium"), pw = -c.offsetLeft, ph = -c.offsetTop;
    return [Math.max(1, innerWidth - pw), Math.max(1, innerHeight - ph)];
  }
  scene.preUpdate.addEventListener(() => {
    const [w, h] = freeSize(), c = scene.canvas, f = 2 * Math.atan(Math.tan(FOV / 2) * Math.max(c.clientWidth, c.clientHeight) / Math.max(w, h));
    if (Math.abs(viewer.camera.frustum.fov - f) > 1e-6) viewer.camera.frustum.fov = f;
  });
  {
    const box = document.getElementById("credits"), open = document.getElementById("sources-open");
    const show = on => { box.hidden = !on; open.setAttribute("aria-expanded", String(on)); (on ? document.getElementById("credits-close") : open).focus(); };
    open.onclick = () => show(box.hidden);
    document.getElementById("credits-close").onclick = () => show(false);
    box.addEventListener("keydown", e => { if (e.key === "Escape") show(false); });
    const logo = document.querySelector("#credits-text .cesium-credit-logoContainer");
    if (logo) document.getElementById("cesium-logo").append(logo);
  }
  scene.globe.enableLighting = false;
  scene.globe.depthTestAgainstTerrain = true;
  scene.globe.showGroundAtmosphere = false;
  scene.fog.enabled = false;
  scene.highDynamicRange = false;
  viewer.shadowMap.enabled = false;
  const osmLayer = viewer.imageryLayers.addImageryProvider(new Cesium.UrlTemplateImageryProvider({
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    maximumLevel: 19,
    credit: new Cesium.Credit(`${OSM_ATTR} · ${OSM_TILE_POLICY}`, true),
  }));
  const dopLayer = viewer.imageryLayers.addImageryProvider(new Cesium.WebMapServiceImageryProvider({
    url: "https://geodienste.hamburg.de/wms_dop_zeitreihe_belaubt",
    layers: "dop_zeitreihe_belaubt",
    parameters: { format: "image/jpeg", transparent: false, version: "1.3.0", time: "2024", styles: "" },
    tilingScheme: new Cesium.WebMercatorTilingScheme(),
    rectangle: Cesium.Rectangle.fromDegrees(9.70, 53.39, 10.33, 53.97),
    maximumLevel: 20,
    credit: new Cesium.Credit(`Aerial photo DOP 2024: © ${LGV}, ${DL_DE_BY}`, true),
  }));
  osmLayer.show = !window.ASK_DEMO;
  const SKY_STATE = { skyBox: scene.skyBox?.show, skyAtmosphere: scene.skyAtmosphere?.show,
                      sun: scene.sun?.show, moon: scene.moon?.show, background: scene.backgroundColor.clone() };
  const NO_MAP_BACKGROUND = Cesium.Color.fromCssColorString("#d9d9d6");
  let baseMap = "dop";
  function setBase(which) {
    baseMap = which;
    const none = which === "none";
    dopLayer.show = which === "dop";
    osmLayer.show = !window.ASK_DEMO || which !== "dop";
    scene.globe.show = !none;
    if (scene.skyBox) scene.skyBox.show = none ? false : SKY_STATE.skyBox;
    if (scene.skyAtmosphere) scene.skyAtmosphere.show = none ? false : SKY_STATE.skyAtmosphere;
    if (scene.sun) scene.sun.show = none ? false : SKY_STATE.sun;
    if (scene.moon) scene.moon.show = none ? false : SKY_STATE.moon;
    scene.backgroundColor = none ? NO_MAP_BACKGROUND : SKY_STATE.background;
    for (const b of ["dop", "osm", "none"])
      document.getElementById("base-" + b).setAttribute("aria-pressed", String(which === b));
    scene.requestRender();
  }
  document.getElementById("base-dop").onclick = () => setBase("dop");
  document.getElementById("base-osm").onclick = () => setBase("osm");
  document.getElementById("base-none").onclick = () => setBase("none");
  for (const html of [
    `Buildings LoD2-DE 2026, terrain DGM1 2022, bridges (outline ALKIS, height bDOM 2022), streets, surfaces and water (ALKIS, height DGM1), names of squares ALKIS; data changed: © ${LGV}, ${DL_DE_BY}`,
    `Bridge names; data changed: © Freie und Hansestadt Hamburg, Landesbetrieb Straßen, Brücken und Gewässer (LSBG), ${DL_DE_BY}`,
    `3D street trees (models, and heights from ALS 2022); data changed: © ${LGV}, ${DL_DE_BY}`,
    `Street tree register; data changed: © Freie und Hansestadt Hamburg, Behörde für Umwelt, Klima, Energie und Agrarwirtschaft (BUKEA), ${DL_DE_BY}`,
    `Inside of the station, places and walking network: ${OSM_ATTR}`,
    `Street names: ${OSM_ATTR}`,
    BKG_ATTR,
  ]) viewer.creditDisplay.addStaticCredit(new Cesium.Credit(html, true));
  let STATUS_MSG = ["", null];
  function showStatus(msg) { if (/^(No se pud|Error)/.test(msg)) mapFailed("part", msg); }
  const aoToggle = document.getElementById("ao-toggle");
  const ao = scene.postProcessStages.ambientOcclusion;
  function disableAo(reason) {
    try { ao.enabled = false; } catch (e) {  }
    aoToggle.checked = false;
    aoToggle.disabled = true;
    aoToggle.parentElement.title = reason;
    showStatus("Oclusión ambiental desactivada: {x}", { x: reason });
    console.warn("AO desactivada:", reason);
  }
  function setAo(on) {
    try {
      if (on) {
        Object.assign(ao.uniforms, {
          intensity: 1.5, bias: 1.2, lengthCap: 0.4,
          directionCount: 8, stepCount: 32,
          frustumLength: 1000.0, ambientOcclusionOnly: false, delta: 1.0, sigma: 4.0, blurStepSize: 0.86,
        });
      }
      ao.enabled = on;
      scene.requestRender();
      ;
    } catch (err) {
      disableAo(err.message || String(err));
    }
  }
  if (Cesium.PostProcessStageLibrary.isAmbientOcclusionSupported(scene)) {
    aoToggle.onchange = () => setAo(aoToggle.checked);
  } else {
    disableAo("este navegador no la admite");
  }
  viewer.cesiumWidget.showRenderLoopErrors = false;
  scene.renderError.addEventListener((_scene, err) => {
    console.error("Error de render:", err);
    if (ao.enabled) {
      disableAo(err && err.message ? err.message : "error durante el render");
      viewer.useDefaultRenderLoop = true;
    } else if (window.mapFailed) mapFailed("map", err);
    else {
      showStatus(`Error de render: ${err && err.message ? err.message : err}`);
    }
  });
  if (new URLSearchParams(location.search).get("ao") === "0") aoToggle.checked = false;
  if (aoToggle.checked && !aoToggle.disabled) setAo(true);
  terrain.errorEvent.addEventListener(err => {
    console.error(err);
    showStatus(`No se pudo cargar el terreno ${TERRAIN_URL}: ${err.message || err}`);
  });
  function flyToHbf(duration = 2) {
    const target = Cesium.Cartesian3.fromDegrees(HBF.lon, HBF.lat, HBF_ELLIPSOIDAL_H);
    viewer.camera.flyToBoundingSphere(new Cesium.BoundingSphere(target, 0), {
      offset: new Cesium.HeadingPitchRange(Cesium.Math.toRadians(-45), Cesium.Math.toRadians(-35), document.body.matches(".ask-side:not(.ask-hidden)") ? 450 : 600),
      duration,
    });
  }
  const DECL = { items: [], last: 0, ctx: document.createElement("canvas").getContext("2d"), hidden: 0, moved: 0 };
  function declRegister(ent, prio, { ground = false } = {}) {
    const t = Cesium.JulianDate.now();
    const off = ent.label && ent.label.pixelOffset ? ent.label.pixelOffset.getValue(t) : undefined;
    ent._decl = { prio, ground, base: off ? Cesium.Cartesian2.clone(off) : new Cesium.Cartesian2(0, 0), dy: 0 };
    DECL.items.push(ent);
    return ent;
  }
  function declBox(e, t, camPos) {
    const d = e._decl;
    let pos = e.position && e.position.getValue(t);
    if (!pos) return null;
    if (d.ground) {
      const c = Cesium.Cartographic.fromCartesian(pos), h = scene.globe.getHeight(c);
      if (h === undefined || !(h > -100 && h < 500)) return null;
      pos = Cesium.Cartesian3.fromRadians(c.longitude, c.latitude, h + c.height);
    }
    const dist = Cesium.Cartesian3.distance(camPos, pos);
    const g = e.label || e.billboard;
    const ddc = g.distanceDisplayCondition && g.distanceDisplayCondition.getValue(t);
    if (ddc && (dist < ddc.near || dist > ddc.far)) return null;
    const win = Cesium.SceneTransforms.worldToWindowCoordinates(scene, pos);
    if (!win) return null;
    const sbd = g.scaleByDistance && g.scaleByDistance.getValue(t);
    const sc = !sbd ? 1 : sbd.near >= dist ? sbd.nearValue : dist >= sbd.far ? sbd.farValue
      : sbd.nearValue + (sbd.farValue - sbd.nearValue) * (dist - sbd.near) / (sbd.far - sbd.near);
    let w, h, vo;
    if (e.label) {
      const font = e.label.font ? e.label.font.getValue(t) : "30px sans-serif";
      DECL.ctx.font = font;
      const px = Number((/(\d+)px/.exec(font) || [0, 14])[1]);
      const bg = e.label.showBackground && e.label.showBackground.getValue(t);
      const pad = bg ? (e.label.backgroundPadding ? e.label.backgroundPadding.getValue(t) : new Cesium.Cartesian2(7, 5))
                     : new Cesium.Cartesian2(3, 2);
      w = (DECL.ctx.measureText(e.label.text.getValue(t)).width + 2 * pad.x) * sc;
      h = (px * 1.2 + 2 * pad.y) * sc;
      vo = e.label.verticalOrigin ? e.label.verticalOrigin.getValue(t) : Cesium.VerticalOrigin.CENTER;
    } else {
      w = g.width.getValue(t) * sc; h = g.height.getValue(t) * sc; vo = Cesium.VerticalOrigin.CENTER;
    }
    const x = win.x + d.base.x - w / 2;
    const yb = win.y + d.base.y + (vo === Cesium.VerticalOrigin.BOTTOM ? 0 : vo === Cesium.VerticalOrigin.TOP ? h : h / 2);
    return { e, dist, x0: x, x1: x + w, y0: yb - h, y1: yb };
  }
  function declutter() {
    const now = performance.now();
    if (now - DECL.last < 120) return;
    DECL.last = now;
    const t = viewer.clock.currentTime, camPos = viewer.camera.positionWC;
    const boxes = [];
    for (const e of DECL.items) {
      if (!e.isShowing) continue;
      const b = declBox(e, t, camPos);
      if (b) boxes.push(b);
    }
    boxes.sort((a, b) => a.e._decl.prio - b.e._decl.prio || a.dist - b.dist);
    const placed = [];
    const hit = (b, dy) => placed.some(p => b.x0 < p.x1 + 3 && b.x1 > p.x0 - 3 && b.y0 + dy < p.y1 + 2 && b.y1 + dy > p.y0 - 2);
    let hidden = 0, moved = 0, changed = false;
    for (const b of boxes) {
      const d = b.e._decl;
      const tries = d.prio === 0 ? [0] : d.prio === 1 ? [0, -22] : [0, -22, 22, -44];
      const dy = d.prio === 0 ? 0 : tries.find(v => !hit(b, v));
      const show = dy !== undefined;
      if (show) placed.push({ x0: b.x0, x1: b.x1, y0: b.y0 + dy, y1: b.y1 + dy });
      else hidden++;
      if (show && dy) moved++;
      if (b.e.label) {
        if (b.e.label.show === undefined || b.e.label.show.getValue(t) !== show) { b.e.label.show = show; changed = true; }
        if (show && d.dy !== dy) {
          d.dy = dy;
          b.e.label.pixelOffset = new Cesium.Cartesian2(d.base.x, d.base.y + dy);
          changed = true;
        }
      }
    }
    DECL.hidden = hidden; DECL.moved = moved;
    if (changed) scene.requestRender();
  }
  scene.postRender.addEventListener(declutter);
  function addLabel(l) {
    return declRegister(viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(l.lon, l.lat, l.above ?? 3),
      label: {
        text: l.text,
        font: l.above ? "600 15px -apple-system, 'Segoe UI', Roboto, sans-serif"
                      : "500 13px -apple-system, 'Segoe UI', Roboto, sans-serif",
        fillColor: Cesium.Color.fromCssColorString("#2b2a28"),
        outlineColor: Cesium.Color.fromCssColorString("#faf9f6"),
        outlineWidth: 4,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(300, 1.0, 3000, 0.6),
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 6000),
      },
    }), 4, { ground: true });
  }
  (async () => {
    try {
      const gj = await fetchJson(LABELS_URL);
      for (const ft of gj.features) {
        const [lon, lat] = ft.geometry.coordinates;
        addLabel({ text: ft.properties.name, lon, lat, above: ft.properties.above_m });
      }
      console.log(`Etiquetas: ${gj.features.length}`);
    } catch (err) {
      console.error(err);
      showStatus("No se pudieron cargar las etiquetas ({url}): {x}", { url: LABELS_URL, x: err.message });
    }
  })();
  const css = s => { const c = Cesium.Color.fromCssColorString(s); return new Cesium.Cartesian3(c.red, c.green, c.blue); };
  const SUN_GLSL = `
        vec3 eastWC = normalize(cross(vec3(0.0, 0.0, 1.0), upWC));
        vec3 northWC = cross(upWC, eastWC);
        vec3 sunWC = normalize(upWC * 0.574 + (eastWC * -0.707 + northWC * -0.707) * 0.819);
        float light = 0.60 + 0.25 * (0.5 + 0.5 * up) + 0.30 * max(dot(nWC, sunWC), 0.0);`;
  const USE_GROUPS = {
    vivienda:   { label: "vivienda", color: "#ecd9b0" },
    comercio:   { label: "comercio y oficinas", color: "#c3d3e8" },
    publico:    { label: "público", color: "#dcc5e0" },
    transporte: { label: "transporte", color: "#c4dcc6" },
    otros:      { label: "otros", color: null },
  };
  function useGroup(code) {
    const m = /^31001_(\d{4})$/.exec(code || "");
    if (!m) return "otros";
    const n = Number(m[1]);
    if (n === 3091 || (n >= 2400 && n < 2500)) return "transporte";
    if (n >= 1000 && n < 2000) return "vivienda";
    if (n >= 2000 && n < 2400) return "comercio";
    if (n >= 3000 && n < 4000) return "publico";
    return "otros";
  }
  const useTexture = (rgba, width) => new Cesium.TextureUniform({
    typedArray: rgba, width, height: 1,
    minificationFilter: Cesium.TextureMinificationFilter.NEAREST,
    magnificationFilter: Cesium.TextureMagnificationFilter.NEAREST,
  });
  const USE_TEXTURE_EMPTY = useTexture(new Uint8Array([0, 0, 0, 0]), 1);
  const makeBuildingShader = translucent => new Cesium.CustomShader({
    lightingModel: Cesium.LightingModel.UNLIT,
    translucencyMode: translucent ? Cesium.CustomShaderTranslucencyMode.TRANSLUCENT
                                  : Cesium.CustomShaderTranslucencyMode.OPAQUE,
    uniforms: {
      u_hbfAlpha: { type: Cesium.UniformType.FLOAT, value: translucent ? HBF_GLASS_ALPHA : 1.0 },
      u_ctxAlpha: { type: Cesium.UniformType.FLOAT, value: 1.0 },
      u_ctxShow:  { type: Cesium.UniformType.FLOAT, value: 1.0 },
      u_wall:     { type: Cesium.UniformType.VEC3,  value: css("#e2ddd5") },
      u_roof:     { type: Cesium.UniformType.VEC3,  value: css("#b5aca1") },
      u_useOn:    { type: Cesium.UniformType.FLOAT, value: 0.0 },
      u_useTex:   { type: Cesium.UniformType.SAMPLER_2D, value: USE_TEXTURE_EMPTY },
      u_useN:     { type: Cesium.UniformType.FLOAT, value: 1.0 },
      u_hbf:      { type: Cesium.UniformType.VEC3,  value: css("#c8642d") },
      u_sel:      { type: Cesium.UniformType.VEC3,  value: css("#f2b33d") },
      u_hbfId:    { type: Cesium.UniformType.FLOAT, value: -1 },
      u_selId:    { type: Cesium.UniformType.FLOAT, value: -1 },
      u_valOn:    { type: Cesium.UniformType.FLOAT, value: 0.0 },
      u_valCol:   { type: Cesium.UniformType.VEC3,  value: css("#2563c9") },
      u_hideOn:   { type: Cesium.UniformType.FLOAT, value: 0.0 },
      u_hideTex:  { type: Cesium.UniformType.SAMPLER_2D, value: USE_TEXTURE_EMPTY },
      u_hideN:    { type: Cesium.UniformType.FLOAT, value: 1.0 },
      u_texOn:    { type: Cesium.UniformType.FLOAT, value: 0.0 },
      u_askTex:   { type: Cesium.UniformType.SAMPLER_2D, value: USE_TEXTURE_EMPTY },
      u_askHot:   { type: Cesium.UniformType.FLOAT, value: -1.0 },
      u_askN:     { type: Cesium.UniformType.FLOAT, value: 0.0 },
    },
    fragmentShaderText: `
      void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
        vec3 nWC = normalize(czm_inverseViewRotation * normalize(fsInput.attributes.normalEC));
        vec3 upWC = normalize(fsInput.attributes.positionWC);
        float up = dot(nWC, upWC);
        bool roof = up > 0.45;
        vec3 base = roof ? u_roof : u_wall;
        float fid = float(fsInput.featureIds.featureId_0);
        if (u_ctxShow < 0.5 && abs(fid - u_hbfId) >= 0.5) discard;
        vec4 hz = texture(u_hideTex, vec2((fid + 0.5) / u_hideN, 0.5));
        if (u_hideOn > 0.5 && hz.a > 0.5) discard;
        if (u_texOn > 0.5 && hz.r > 0.5) discard;
        bool glass = abs(fid - u_hbfId) < 0.5 || hz.g > 0.5;
        if (u_useOn > 0.5) {
          vec4 tint = texture(u_useTex, vec2((fid + 0.5) / u_useN, 0.5));
          if (tint.a > 0.5) base = roof ? tint.rgb * 0.82 : tint.rgb;
        }
        if (abs(fid - u_hbfId) < 0.5) base = mix(base, u_hbf, roof ? 0.7 : 0.85);
        if (u_valOn > 0.5) base = roof ? u_valCol * 0.85 : u_valCol;
        ${SUN_GLSL}
        vec3 col = min(base * light, vec3(1.0));
        if (u_askN > 0.5 && texture(u_askTex, vec2((fid + 0.5) / u_askN, 0.5)).r > 0.5) {
          bool hot = abs(fid - u_askHot) < 0.5;
          col = roof != hot ? vec3(1.0) : vec3(0.043, 0.106, 0.227) * (0.7 + 0.5 * light);
        }
        if (abs(fid - u_selId) < 0.5) col = mix(col, u_sel, 0.55);
        material.diffuse = col;
        material.alpha = glass ? u_hbfAlpha : u_ctxAlpha;
      }`,
  });
  const OUTLINE_COLOR = Cesium.Color.fromCssColorString("#3f3c39").withAlpha(0.85);
  let useOn = false;
  function setUse(on) {
    useOn = on;
    buildingShader.setUniform("u_useOn", on ? 1.0 : 0.0);
    document.getElementById("use-legend").style.display = on ? "flex" : "none";
    document.getElementById("bld-legend").style.display = on ? "none" : "flex";
    scene.requestRender();
  }
  document.getElementById("use-toggle").onchange = e => setUse(e.target.checked);
  const buildingShaderOpaque = makeBuildingShader(false);
  const buildingShaderGlass = makeBuildingShader(true);
  const buildingShader = {
    setUniform(name, value) { buildingShaderOpaque.setUniform(name, value); buildingShaderGlass.setUniform(name, value); },
  };
  let buildingsTileset = null;
  const structShaderOpaque = makeBuildingShader(false);
  const structShaderGlass = makeBuildingShader(true);
  const structShader = {
    setUniform(name, value) { structShaderOpaque.setUniform(name, value); structShaderGlass.setUniform(name, value); },
  };
  const STRUCT = { data: null, byId: {}, tileset: null, on: true, hide: new Set(), trustTex: null, n: 1 };
  const makeTexShader = translucent => new Cesium.CustomShader({
    lightingModel: Cesium.LightingModel.UNLIT,
    translucencyMode: translucent ? Cesium.CustomShaderTranslucencyMode.TRANSLUCENT
                                  : Cesium.CustomShaderTranslucencyMode.OPAQUE,
    uniforms: {
      u_hbfAlpha: { type: Cesium.UniformType.FLOAT, value: translucent ? HBF_GLASS_ALPHA : 1.0 },
      u_ctxAlpha: { type: Cesium.UniformType.FLOAT, value: 1.0 },
      u_ctxShow:  { type: Cesium.UniformType.FLOAT, value: 1.0 },
    },
    fragmentShaderText: `
      void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
        bool glass = fsInput.attributes.aed_glass > 0.5;
        if (u_ctxShow < 0.5 && !glass) discard;
        material.alpha = glass ? u_hbfAlpha : u_ctxAlpha;
      }`,
  });
  const texShaderOpaque = makeTexShader(false);
  const texShaderGlass = makeTexShader(true);
  const TEX = { data: null, tileset: null, on: true, replaced: new Set(), glass: new Set(), credit: null };
  const STRUCT_SYNC = new Set(["u_ctxShow", "u_wall", "u_roof"]);
  const _bsSet = buildingShader.setUniform;
  buildingShader.setUniform = (name, value) => {
    _bsSet(name, value);
    if (STRUCT_SYNC.has(name)) structShader.setUniform(name, value);
    if (name === "u_ctxShow") { texShaderOpaque.setUniform(name, value); texShaderGlass.setUniform(name, value); }
  };
  const makeBridgeShader = translucent => new Cesium.CustomShader({
    lightingModel: Cesium.LightingModel.UNLIT,
    translucencyMode: translucent ? Cesium.CustomShaderTranslucencyMode.TRANSLUCENT
                                  : Cesium.CustomShaderTranslucencyMode.OPAQUE,
    uniforms: {
      u_alpha: { type: Cesium.UniformType.FLOAT, value: 1.0 },
      u_color: { type: Cesium.UniformType.VEC3,  value: css("#6e7177") },
      u_sel:   { type: Cesium.UniformType.VEC3,  value: css("#f2b33d") },
      u_selId: { type: Cesium.UniformType.FLOAT, value: -1 },
      u_valOn:  { type: Cesium.UniformType.FLOAT, value: 0.0 },
      u_valCol: { type: Cesium.UniformType.VEC3,  value: css("#f08a24") },
    },
    fragmentShaderText: `
      void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
        vec3 nWC = normalize(czm_inverseViewRotation * normalize(fsInput.attributes.normalEC));
        vec3 upWC = normalize(fsInput.attributes.positionWC);
        float up = dot(nWC, upWC);
        ${SUN_GLSL}
        vec3 col = min((u_valOn > 0.5 ? u_valCol : u_color) * light, vec3(1.0));
        if (abs(float(fsInput.featureIds.featureId_0) - u_selId) < 0.5) col = mix(col, u_sel, 0.55);
        material.diffuse = col;
        material.alpha = u_alpha;
      }`,
  });
  const bridgeShaderOpaque = makeBridgeShader(false);
  const bridgeShaderGlass = makeBridgeShader(true);
  const bridgeShader = {
    setUniform(name, value) { bridgeShaderOpaque.setUniform(name, value); bridgeShaderGlass.setUniform(name, value); },
  };
  let bridgesTileset = null;
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function showPanel(heading, rows, extraHtml = "") {
    document.querySelector("#info h2").textContent = heading;
    document.getElementById("info-table").innerHTML = rows
      .map(([k, v]) => `<tr><td>${escapeHtml(tr(k))}</td><td>${escapeHtml(v ?? "—")}</td></tr>`).join("");
    document.getElementById("info-extra").innerHTML = extraHtml;
    document.getElementById("info").style.display = "block";
  }
  let CARD = null;
  const pointRows = point => heightRows(point).map(([k, v]) => [`Punto pulsado: ${k}`, v]);
  function clearSelection() {
    CARD = null;
    buildingShader.setUniform("u_selId", -1);
    bridgeShader.setUniform("u_selId", -1);
    treeShader.setUniform("u_selId", -1);
    if (groundSelId) { groundSelId = null; applyGroundStyle(); }
    if (typeof setIndoorSelection === "function") setIndoorSelection(null);
    document.getElementById("info").style.display = "none";
  }
  function heightRows(cartesian) {
    if (!cartesian) return [["altura", tr("no se pudo leer el punto (prueba a acercarte)")]];
    const c = Cesium.Cartographic.fromCartesian(cartesian);
    return [
      ["lon, lat", `${Cesium.Math.toDegrees(c.longitude).toFixed(6)}, ${Cesium.Math.toDegrees(c.latitude).toFixed(6)}`],
      ["altura elipsoidal", `${c.height.toFixed(2)} m`],
      ["altura DHHN2016", `${(c.height - GEOID_OFFSET_M).toFixed(2)} m (${tr("elipsoidal")} − ${GEOID_OFFSET_M})`],
    ];
  }
  const FUNCTION_NAMES = {"31001_2010": "Gebäude für Handel und Dienstleistungen", "31001_1010": "Wohnhaus", "31001_1120": "Wohngebäude mit Handel und Dienstleistungen", "51009_1610": "Überdachung", "31001_2070": "Gebäude für Beherbergung", "31001_2460": "Gebäude zum Parken", "31001_2140": "Gebäude für Vorratshaltung", "31001_3020": "Gebäude für Bildung und Forschung", "31001_2420": "Betriebsgebäude für Schienenverkehr", "31001_2050": "Geschäftsgebäude", "31001_2080": "Gebäude für Bewirtung", "31001_2100": "Gebäude für Gewerbe und Industrie", "31001_3040": "Gebäude für religiöse Zwecke", "31001_2500": "Gebäude zur Versorgung", "31001_3050": "Gebäude für Gesundheitswesen", "31001_2310": "Gebäude für Handel und Dienstleistung mit Wohnen", "31001_3030": "Gebäude für kulturelle Zwecke", "31001_3060": "Gebäude für soziale Zwecke", "31001_3010": "Verwaltungsgebäude", "31001_2020": "Bürogebäude", "31001_3091": "Bahnhofsgebäude", "31001_1020": "Wohnheim", "31001_3210": "Gebäude für Sportzwecke", "31001_3070": "Gebäude für Sicherheit und Ordnung", "31001_2071": "Hotel, Motel, Pension", "31001_2600": "Gebäude zur Entsorgung", "31001_2090": "Freizeit- und Vergnügungsstätte", "31001_2463": "Garage", "31001_3021": "Allgemein bildende Schule", "31001_2130": "Tankstelle", "31001_2462": "Parkdeck", "31001_1110": "Wohngebäude mit Gemeinbedarf", "31001_2440": "Betriebsgebäude für Schiffsverkehr", "31001_3051": "Krankenhaus", "31001_2131": "Waschstraße, Waschanlage, Waschhalle", "31001_1130": "Wohngebäude mit Gewerbe und Industrie", "31001_3074": "Schutzbunker", "31001_1100": "Gemischt genutztes Gebäude mit Wohnen", "31001_2612": "Toilette", "31001_2410": "Betriebsgebäude für Straßenverkehr", "31001_2520": "Gebäude zur Elektrizitätsversorgung", "51009_1750": "Denkmal", "31001_3290": "Touristisches Informationszentrum", "31001_2320": "Gebäude für Gewerbe und Industrie mit Wohnen", "31001_2590": "Gebäude zur Versorgungsanlage", "31001_2461": "Parkhaus", "31001_1310": "Gebäude zur Freizeitgestaltung", "31001_2700": "Gebäude für Land- und Forstwirtschaft", "31001_2620": "Gebäude zur Abfallbehandlung", "31001_2560": "Gebäude an unterirdischen Leitungen", "51003_1205": "Tank", "51002_1290": "Schornstein"};
  const fmtNum = (v, d = 1, l) => (typeof v === "number" && isFinite(v))
    ? v.toLocaleString(tr.locale(l), { minimumFractionDigits: d, maximumFractionDigits: d }) : null;
  function featureRows(feature) {
    const has = p => typeof feature.hasProperty === "function" && feature.hasProperty(p);
    const get = p => (has(p) ? feature.getProperty(p) : undefined);
    if (!has("id")) {
      return [["feature id", feature.featureId], ["atributos", tr("este tileset no trae tabla de propiedades")]];
    }
    const id = get("id"), code = get("function_code");
    const fname = FUNCTION_NAMES[code] || get("function_name");
    const street = get("address_street"), num = get("address_house_number"), nAddr = get("address_count");
    const address = street ? `${street}${num ? " " + num : ""}` +
      (nAddr > 1 ? ` (+${nAddr - 1} ${tr(nAddr - 1 === 1 ? "dirección más" : "direcciones más")})` : "") : null;
    const rows = [];
    const name = get("gml_name");
    if (name && name !== id) rows.push(["Nombre", name]);
    rows.push(["Función", fname ? `${fname} (${code})` : code]);
    rows.push(["Altura medida", get("measured_height") != null ? `${fmtNum(get("measured_height"))} m` : null]);
    rows.push(["Plantas sobre rasante", get("storeys_above_ground") != null ? fmtNum(get("storeys_above_ground"), 0) : "—"]);
    rows.push(["Dirección", address]);
    rows.push(["Tipo de tejado", get("roof_type_name")]);
    rows.push(["Superficie en planta", get("footprint_area") != null ? `${fmtNum(get("footprint_area"), 0)} m²` : null]);
    rows.push(["Cota de la base", get("ground_z") != null ? `${fmtNum(get("ground_z"), 2)} m DHHN2016` : null]);
    rows.push(["gml:id", id]);
    rows.push(["Fuente", get("source")]);
    return rows;
  }
  function bridgeRows(feature) {
    const get = p => (feature.hasProperty && feature.hasProperty(p) ? feature.getProperty(p) : undefined);
    const deck = parseFloat(get("aed_deck_height_m"));
    const rows = [
      ["Nombre", get("gml_name") || tr("sin nombre en el inventario del LSBG")],
      ["Año de construcción", get("lsbg_baujahr")],
      ["Número de obra (LSBG)", get("lsbg_bauwerksnummer")],
    ];
    if (!get("gml_name")) rows.push(["Obra del LSBG más cercana", get("lsbg_nearest") || tr("ninguna a menos de 30 m")]);
    rows.push(["Cota del tablero", isFinite(deck) ? `${fmtNum(deck, 2)} m DHHN2016 (${tr("mediana bDOM 2022")})` : null]);
    rows.push(["Supuesto", get("aed_assumption")]);
    rows.push(["Planta (ALKIS)", get("alkis_footprint_id")]);
    return rows;
  }
  function rawAttributesHtml() { return ""; }
  new Cesium.ScreenSpaceEventHandler(scene.canvas).setInputAction(click => {
    let picked = scene.pick(click.position);
    ;
    if (ASKUI.pick(picked)) return;
    ;
    ;
    ;
    ;
    if (picked && aedPin && picked.id === aedPin) {
      if (!visibleLevels.has(aedInfo.storey || "0")) { setLevels([...visibleLevels, aedInfo.storey || "0"]); ASKUI.several(); }
      picked = aedFeature() || picked;
    }
    if (indoorVisible() && !(picked instanceof Cesium.Cesium3DTileFeature && isIndoorTileset(picked.tileset))) {
      const hit = scene.drillPick(click.position, 8).find(p => p instanceof Cesium.Cesium3DTileFeature && isIndoorTileset(p.tileset));
      if (hit) picked = hit;
    }
    clearSelection();
    let point = scene.pickPositionSupported ? scene.pickPosition(click.position) : undefined;
    if (!point) {
      const ray = viewer.camera.getPickRay(click.position);
      point = ray ? scene.globe.pick(ray, scene) : undefined;
    }
    const card = () => {
    if (picked instanceof Cesium.Cesium3DTileFeature && isIndoorTileset(picked.tileset)) {
      setIndoorSelection(picked.getProperty("id"));
      const kind = picked.getProperty("kind");
      showPanel(INDOOR_TITLES[kind] ? INDOOR_TITLES[kind](picked) : tr("Interior"),
                [...indoorRows(picked), ...pointRows(point)],
                rawAttributesHtml(picked));
    } else if (picked instanceof Cesium.Cesium3DTileFeature && groundTileset && picked.tileset === groundTileset) {
      groundSelId = picked.getProperty("id");
      applyGroundStyle();
      showPanel(picked.getProperty("gml_name") || tr("Superficie (ALKIS)"),
                [...groundRows(picked), ...pointRows(point)],
                rawAttributesHtml(picked));
    } else if (picked instanceof Cesium.Cesium3DTileFeature && treesTileset && picked.tileset === treesTileset) {
      treeShader.setUniform("u_selId", picked.featureId);
      showPanel(tr("Árbol de calle"), [...treeRows(picked), ...pointRows(point)],
                rawAttributesHtml(picked));
    } else if (picked instanceof Cesium.Cesium3DTileFeature && STRUCT.tileset && picked.tileset === STRUCT.tileset) {
      structPanel(picked);
    } else if (picked instanceof Cesium.Cesium3DTileFeature && TEX.tileset && picked.tileset === TEX.tileset) {
      showPanel(tr("Edificio (fachadas LoD3.0-HH)"), [
        ["gml:id", picked.getProperty("id")],
        ["Fuente del dibujo", picked.getProperty("source")],
        ["Geometría que decide", String(picked.getProperty("source")).includes("Area4")
          ? tr("ALKIS (el LoD3.0-HH 2025 sin texturas del Area 4 solo sirve para comprobar que la geometría dibujada es idéntica; las texturas son solo dibujo)")
          : tr("LoD3.0-HH 2025 sin texturas y ALKIS (las texturas son solo dibujo; geometría idéntica comprobada)")],
        ["Atribución", `${TEX.data.attribution.text}, dl-de/by-2.0`],
        ...pointRows(point)]);
    } else if (picked instanceof Cesium.Cesium3DTileFeature && bridgesTileset && picked.tileset === bridgesTileset) {
      bridgeShader.setUniform("u_selId", picked.featureId);
      showPanel(tr("Puente"), [...bridgeRows(picked), ...pointRows(point)],
                rawAttributesHtml(picked));
    } else if (picked instanceof Cesium.Cesium3DTileFeature) {
      buildingShader.setUniform("u_selId", picked.featureId);
      const isHbf = picked.hasProperty && picked.hasProperty("id") && picked.getProperty("id") === HBF_BUILDING_ID;
      showPanel(isHbf ? "Hamburg Hauptbahnhof" : tr("Edificio"),
                [...featureRows(picked), ...pointRows(point)],
                rawAttributesHtml(picked));
    } else {
      const cg = point ? Cesium.Cartographic.fromCartesian(point) : null;
      const interp = cg && inTerrainPatch(Cesium.Math.toDegrees(cg.longitude), Cesium.Math.toDegrees(cg.latitude));
      showPanel(tr(interp ? "Suelo (terreno de dibujo, interpolado)" : "Suelo (terreno DGM1)"), [
        ...heightRows(point),
        ["Fuente", tr(interp
          ? "Interpolada (supuesto, no dato oficial): sobre un paso inferior peatonal (ALKIS 1870) el DGM1 baja al suelo del paso; aquí el terreno toma la altura de la calle, interpolada igual que las superficies de calle. El DGM1 2022 original no cambia"
          : "DGM1 2022 (LGV, dl-de/by-2.0), terreno sin edificios")],
      ]);
    }
    };
    card();
    CARD = (card);
    ASKUI.picked(picked);
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  document.getElementById("info-close").onclick = () => { clearSelection(); ASKUI.unselect(); };
  document.getElementById("home").onclick = () => flyToHbf(1.5);
  (async () => {
    showStatus("Cargando edificios…");
    flyToHbf(0);
    try {
      STRUCT.data = await (await fetch(await dataUrl(STRUCT_DATA_URL), { cache: "no-store" })).json();
      STRUCT.data.structures.forEach(c => { STRUCT.byId[c.id] = c; });
      STRUCT.hide = new Set(STRUCT.data.hide_lod2);
    } catch (err) { console.warn("Estructuras no disponibles:", err.message); }
    try {
      TEX.data = await (await fetch(await dataUrl(TEX_DATA_URL), { cache: "no-store" })).json();
      TEX.replaced = new Set(TEX.data.replaces_lod2);
      TEX.glass = new Set(TEX.data.glass_lod2);
    } catch (err) { console.warn("Fachadas texturizadas no disponibles:", err.message); }
    try {
      const tileset = await Cesium.Cesium3DTileset.fromUrl(await vurl(TILESET_URL), {
        shadows: Cesium.ShadowMode.DISABLED, showOutline: true, outlineColor: OUTLINE_COLOR });
      tileset.customShader = ctxGlass() ? buildingShaderGlass : buildingShaderOpaque;
      buildingsTileset = tileset;
      scene.primitives.add(tileset);
      tileset.tileLoad.addEventListener(tile => {
        const content = tile.content;
        const n = content.featuresLength;
        const rgba = new Uint8Array(Math.max(n, 1) * 4);
        const hide = new Uint8Array(Math.max(n, 1) * 4);
        const counts = {};
        for (let i = 0; i < n; i++) {
          const f = content.getFeature(i);
          const fidStr = f.hasProperty && f.hasProperty("id") ? f.getProperty("id") : null;
          if (fidStr) ASK.featureOf[fidStr] = f.featureId;
          if (STRUCT.hide.has(fidStr)) hide[f.featureId * 4 + 3] = 255;
          if (TEX.replaced.has(fidStr)) hide[f.featureId * 4] = 255;
          if (TEX.glass.has(fidStr)) hide[f.featureId * 4 + 1] = 255;
          if (f.hasProperty && f.hasProperty("id") && f.getProperty("id") === HBF_BUILDING_ID) {
            buildingShader.setUniform("u_hbfId", f.featureId);
            ;
          }
          const g = useGroup(f.hasProperty && f.hasProperty("function_code") ? f.getProperty("function_code") : null);
          counts[g] = (counts[g] || 0) + 1;
          const col = USE_GROUPS[g].color;
          if (col) {
            const c = Cesium.Color.fromCssColorString(col);
            rgba.set([c.red * 255, c.green * 255, c.blue * 255, 255], f.featureId * 4);
          }
        }
        buildingShader.setUniform("u_useTex", useTexture(rgba, Math.max(n, 1)));
        buildingShader.setUniform("u_useN", Math.max(n, 1));
        buildingShader.setUniform("u_hideTex", useTexture(hide, Math.max(n, 1)));
        buildingShader.setUniform("u_hideN", Math.max(n, 1));
        buildingShader.setUniform("u_hideOn", STRUCT.on && STRUCT.tileset ? 1.0 : 0.0);
        buildingShader.setUniform("u_texOn", TEX.on && TEX.tileset ? 1.0 : 0.0);
        window.USE_COUNTS = counts;
        ;
      });
      showStatus("");
      await loadStructures();
      await loadTextured();
      if (tileset.extras?.pykci?.geoid_offset_m === 0) {
        showStatus("Aviso: tileset con geoid_offset_m = 0 — los edificios quedarán ~40 m bajo el elipsoide.");
      }
    } catch (err) {
      console.error(err);
      showStatus(`No se pudo cargar ${TILESET_URL}: ${err.message}`);
    }
  })();
  async function loadStructures() {
    if (!STRUCT.data) return;
    try {
      const ts = await Cesium.Cesium3DTileset.fromUrl(await vurl(STRUCT_URL), {
        shadows: Cesium.ShadowMode.DISABLED, showOutline: true, outlineColor: OUTLINE_COLOR });
      ts.customShader = ctxGlass() ? structShaderGlass : structShaderOpaque;
      structShader.setUniform("u_ctxShow", contextShown ? 1.0 : 0.0);
      ts.tileLoad.addEventListener(tile => {
        const c = tile.content, n = c.featuresLength, rgba = new Uint8Array(Math.max(n, 1) * 4);
        for (let i = 0; i < n; i++) {
          const f = c.getFeature(i);
          const col = Cesium.Color.fromCssColorString(TRUST_COLORS[f.getProperty("aed_trust")] || "#888888");
          rgba.set([col.red * 255, col.green * 255, col.blue * 255, 255], f.featureId * 4);
        }
        structShader.setUniform("u_useTex", useTexture(rgba, Math.max(n, 1)));
        structShader.setUniform("u_useN", Math.max(n, 1));
      });
      STRUCT.tileset = scene.primitives.add(ts);
      lastCtxAlpha = -1;
      updateContextAlpha();
      applyValColors();
      setStructures(document.getElementById("struct-toggle").checked);
      ;
    } catch (err) {
      console.error(err);
      showStatus(`No se pudo cargar ${STRUCT_URL}: ${err.message}`);
    }
  }
  function setStructures(on) {
    STRUCT.on = on;
    if (STRUCT.tileset) STRUCT.tileset.show = on;
    buildingShader.setUniform("u_hideOn", on && STRUCT.tileset ? 1.0 : 0.0);
    scene.requestRender();
  }
  document.getElementById("struct-toggle").onchange = e => setStructures(e.target.checked);
  async function loadTextured() {
    if (!TEX.data) return;
    await ASK.stage("textures");
    try {
      const ts = await Cesium.Cesium3DTileset.fromUrl(await vurl(TEX_URL), {
        shadows: Cesium.ShadowMode.DISABLED, cacheBytes: 256 * 1024 * 1024 });
      ts.customShader = ctxGlass() ? texShaderGlass : texShaderOpaque;
      for (const sh of [texShaderOpaque, texShaderGlass]) sh.setUniform("u_ctxShow", contextShown ? 1.0 : 0.0);
      TEX.tileset = scene.primitives.add(ts);
      const t0 = performance.now();
      ts.allTilesLoaded.addEventListener(() => {
        if (TEX.loadMs == null && TEX.on) {
          TEX.loadMs = Math.round(performance.now() - t0);
          ;
        }
      });
      lastCtxAlpha = -1;
      updateContextAlpha();
      setTextures(TEX.on);
      ;
    } catch (err) {
      console.error(err);
      showStatus(`No se pudo cargar ${TEX_URL}: ${err.message}`);
    }
  }
  function setTextures(on) {
    TEX.on = on;
    document.getElementById("tex-toggle").checked = on;
    if (TEX.tileset) TEX.tileset.show = on;
    buildingShader.setUniform("u_texOn", on && TEX.tileset ? 1.0 : 0.0);
    if (TEX.data) {
      if (!TEX.credit) TEX.credit = new Cesium.Credit(`Façade textures LoD3.0-HH; data changed: © ${TEX.data.attribution.text}, ${DL_DE_BY}`, true);
      if (on && TEX.tileset) viewer.creditDisplay.addStaticCredit(TEX.credit);
      else viewer.creditDisplay.removeStaticCredit(TEX.credit);
    }
    scene.requestRender();
  }
  document.getElementById("tex-toggle").onchange = e => setTextures(e.target.checked);
  const TRUST_ES = { official: "oficial", osm: "OSM", rule: "regla", manual: "manual", procedural: "procedimental" };
  const structText = t => { const m = /^Dibujo según (regla \([^)]*\) con forma supuesta|.*); el LoD2 oficial no cambia\.$/.exec(t);
    return m ? tr("Dibujo según {x}; el LoD2 oficial no cambia.", { x: /^regla/.test(m[1]) ? tr(m[1]) : m[1] }) : t; };
  function structPanel(feature) {
  const c = STRUCT.byId[feature.getProperty("lod2_id")];
  if (!c) return false;
  showPanel(tr("Estructura"), [["LoD2", c.id], ["Función (AdV)", c.function_text], ["Altura (LoD2)", `${c.height_m} m`], ["Fuente", "LGV Hamburg: LoD2-DE, LoD3.0-HH, ALKIS (dl-de/by-2.0)"]]);
  return true;
}
  (async () => {
    try {
      const gj = await fetchJson(BRIDGE_MASK_URL);
      const color = Cesium.Color.fromCssColorString(BRIDGE_MASK_COLOR);
      const ring = coords => Cesium.Cartesian3.fromDegreesArray(coords.flat());
      for (const f of gj.features) {
        const [outer, ...holes] = f.geometry.coordinates;
        viewer.entities.add({
          name: `Máscara bajo ${f.properties.name || f.properties.id}`,
          polygon: {
            hierarchy: new Cesium.PolygonHierarchy(ring(outer), holes.map(h => new Cesium.PolygonHierarchy(ring(h)))),
            material: color,
            classificationType: Cesium.ClassificationType.TERRAIN,
          },
        });
      }
      ;
    } catch (err) {
      console.error(err);
      showStatus(`No se pudieron cargar las plantas de los puentes (${BRIDGE_MASK_URL}): ${err.message}`);
    }
  })();
  const GROUND_COLORS = [
    ["${alkis_objektart} === 'AX_Strassenverkehr' && ${alkis_funktion} !== undefined && ${alkis_funktion} !== '2315' && ${alkis_funktion} !== '5130'", "#f4f2ee"],
    ["${alkis_objektart} === 'AX_Strassenverkehr'", "#6e7177"],
    ["${alkis_objektart} === 'AX_Weg'", "#e8dcc2"],
    ["${alkis_objektart} === 'AX_Platz'", "#d6cfc2"],
    ["${alkis_objektart} === 'AX_Bahnverkehr'", "#8f8275"],
    ["${alkis_objektart} === 'AX_SportFreizeitUndErholungsflaeche'", "#86b46c"],
    ["${alkis_objektart} === 'AX_Fliessgewaesser' || ${alkis_objektart} === 'AX_StehendesGewaesser' || ${alkis_objektart} === 'AX_Hafenbecken'", "#7fb2d6"],
    ["${alkis_objektart} === 'AX_SonstigesBauwerkOderSonstigeEinrichtung'", "#4a4d52"],
  ];
  const GROUND_OBJEKTART = {
    AX_Strassenverkehr: "Straßenverkehr (calle)", AX_Weg: "Weg (camino)", AX_Platz: "Platz (plaza)",
    AX_Bahnverkehr: "Bahnverkehr (suelo ferroviario)",
    AX_SportFreizeitUndErholungsflaeche: "Sport-, Freizeit- und Erholungsfläche (zona verde)",
    AX_Fliessgewaesser: "Fließgewässer (agua)", AX_StehendesGewaesser: "Stehendes Gewässer (agua)",
    AX_Hafenbecken: "Hafenbecken (agua)",
    AX_SonstigesBauwerkOderSonstigeEinrichtung: "Sonstiges Bauwerk (boca de escalera real)",
  };
  let groundTileset = null, groundShown = true, groundSelId = null, groundAlpha = 1.0;
  function applyGroundStyle() {
    if (!groundTileset) return;
    const a = groundAlpha.toFixed(2);
    const conds = [];
    if (groundSelId) conds.push([`\${id} === '${groundSelId}'`, `color('#f2b33d', ${a})`]);
    ;
    for (const [c, col] of GROUND_COLORS) conds.push([c, `color('${col}', ${a})`]);
    conds.push(["true", `color('#b8b4ad', ${a})`]);
    groundTileset.style = new Cesium.Cesium3DTileStyle({ color: { conditions: conds } });
    scene.requestRender();
  }
  function setGround(on) {
    groundShown = on;
    if (groundTileset) groundTileset.show = on;
    document.getElementById("ground-legend").style.opacity = on ? "1" : "0.45";
    updateTerrainMode();
    refreshValidator();
  }
  document.getElementById("ground-toggle").onchange = e => setGround(e.target.checked);
  function groundRows(feature) {
    const get = p => (feature.hasProperty && feature.hasProperty(p) ? feature.getProperty(p) : undefined);
    const fn = get("alkis_funktion"), label = get("alkis_funktion_label"), area = parseFloat(get("aed_area_m2"));
    const deck = get("aed_deck_fill"), opening = get("aed_opening");
    const ids = v => v.split(";").map(x => x.replace("urn:adv:oid:", "")).join(", ");
    return [
      ["Nombre", get("gml_name") || tr("— (ALKIS no trae nombre para este objeto)")],
      ["Tipo ALKIS", GROUND_OBJEKTART[get("alkis_objektart")] ? tr(GROUND_OBJEKTART[get("alkis_objektart")]) : get("alkis_objektart")],
      ["Función ALKIS", fn ? (label ? `${label} (${fn})` : fn) : tr("sin funktion en ALKIS")],
      ["Clase CityGML 3.0", get("feature_type")],
      ["Superficie modelada", isFinite(area) ? `${fmtNum(area, 0)} m²` : null],
      ["Objeto ALKIS", get("alkis_id")],
      ["Planta", get("aed_source_footprint")],
      ["Altura", deck ? tr("Interpolada (supuesto, no dato oficial): junto a {x} (ALKIS Bauwerk im Verkehrsbereich, falta en el DGM1, que baja en un foso), la calle sigue su pendiente natural, interpolada desde puntos de la misma calle no afectados por el foso; en el resto, DGM1 2022", { x: ids(deck) }) : opening ? tr("Ilustrativa: borde a la altura de la calle, paredes verticales y suelo inclinado hasta el fondo que se ve en el DGM1 2022") : get("aed_source_height")],
      ["Boca real", opening ? tr("Escalera de ALKIS (Treppe 1620): huella oficial, forma ilustrativa (sin peldaños ni barandilla); junto a {x}", { x: ids(opening.split("urn:adv:oid:").pop()) }) : null],
      ["Confianza", get("aed_trust")],
      ["Supuestos", get("aed_assumption")],
    ].filter(([k, v]) => k !== "Boca real" || v);
  }
  (async () => {
    await ASK.stage("ground");
    try {
      groundTileset = await Cesium.Cesium3DTileset.fromUrl(await vurl(GROUND_URL), { shadows: Cesium.ShadowMode.DISABLED });
      groundTileset.colorBlendMode = Cesium.Cesium3DTileColorBlendMode.REPLACE;
      groundTileset.show = groundShown;
      applyGroundStyle();
      scene.primitives.add(groundTileset);
      updateTerrainMode();
      ;
    } catch (err) {
      console.error(err);
      showStatus("No se pudieron cargar las superficies de ALKIS ({url}): {x}", { url: GROUND_URL, x: err.message });
    }
  })();
  const makeTreeShader = translucent => new Cesium.CustomShader({
    lightingModel: Cesium.LightingModel.UNLIT,
    translucencyMode: translucent ? Cesium.CustomShaderTranslucencyMode.TRANSLUCENT
                                  : Cesium.CustomShaderTranslucencyMode.OPAQUE,
    uniforms: {
      u_alpha: { type: Cesium.UniformType.FLOAT, value: 1.0 },
      u_color: { type: Cesium.UniformType.VEC3,  value: css("#5f8f4e") },
      u_sel:   { type: Cesium.UniformType.VEC3,  value: css("#f2b33d") },
      u_selId: { type: Cesium.UniformType.FLOAT, value: -1 },
    },
    fragmentShaderText: `
      void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
        vec3 nWC = normalize(czm_inverseViewRotation * normalize(fsInput.attributes.normalEC));
        vec3 upWC = normalize(fsInput.attributes.positionWC);
        float up = dot(nWC, upWC);
        ${SUN_GLSL}
        vec3 col = min(material.diffuse * light, vec3(1.0));
        if (abs(float(fsInput.featureIds.instanceFeatureId_0) - u_selId) < 0.5) col = mix(col, u_sel, 0.55);
        material.diffuse = col;
        material.alpha = u_alpha * material.alpha;
      }`,
  });
  const treeShaderOpaque = makeTreeShader(false);
  const treeShaderGlass = makeTreeShader(true);
  const treeShader = {
    setUniform(name, value) { treeShaderOpaque.setUniform(name, value); treeShaderGlass.setUniform(name, value); },
  };
  const TREE_GENUS_COLORS = [
    ["Tilia", "#6f9a3e", "Tilo"], ["Acer", "#9fbf4a", "Arce"], ["Quercus", "#3f6b2f", "Roble"],
    ["Platanus", "#86a96a", "Plátano"], ["Robinia", "#b5c97a", "Robinia"], ["Carpinus", "#4f8a4a", "Carpe"],
    ["Corylus", "#7fae8c", "Avellano"], ["Gleditsia", "#c4d18f", "Gleditsia"], ["Fraxinus", "#5c7f3c", "Fresno"],
  ];
  const TREE_OTHER_COLOR = "#8aa07a";
  const renderTreeLegend = () => document.getElementById("tree-legend").innerHTML =
    [...TREE_GENUS_COLORS.map(([, c, n]) => [c, n]), [TREE_OTHER_COLOR, "otros árboles"]]
      .map(([c, n]) => `<span><span class="sw" style="background:${c}"></span>${tr(n)}</span>`).join("");
  renderTreeLegend();
  const treeStyle = new Cesium.Cesium3DTileStyle({ color: { conditions: [
    ...TREE_GENUS_COLORS.map(([g, c]) => [`\${gattung_latein} === '${g}'`, `color('${c}')`]),
    ["true", `color('${TREE_OTHER_COLOR}')`],
  ] } });
  let treesTileset = null, treesShown = true;
  function setTrees(on) {
    treesShown = on;
    if (treesTileset) treesTileset.show = on;
    document.getElementById("tree-legend").style.opacity = on ? "1" : "0.45";
    refreshValidator();
    scene.requestRender();
  }
  document.getElementById("trees-toggle").onchange = e => setTrees(e.target.checked);
  function treeRows(feature) {
    const get = p => (feature.hasProperty && feature.hasProperty(p) ? feature.getProperty(p) : undefined);
    const num = (p, d = 1) => { const v = parseFloat(get(p)); return isFinite(v) ? `${fmtNum(v, d)} m` : null; };
    const addr = get("strasse") ? `${get("strasse")}${get("hausnummer") ? " " + get("hausnummer") : ""}` : null;
    return [
      ["Especie", [get("gml_name"), get("art_latein") ? `(${get("art_latein")})` : ""].join(" ").trim() || null],
      ["Género", [get("gattung_deutsch"), get("gattung_latein") ? `(${get("gattung_latein")})` : ""].join(" ").trim() || null],
      ["Altura", num("height")],
      ["Base de la altura", get("aed_height_basis") ? tr(valLabel("height." + get("aed_height_basis"))) : null],
      ["Altura bDOM (comprobación)", treeBdomText(get("id"), get("aed_height_bdom_m"))],
      ["Diámetro de copa", num("crown_diameter")],
      ["Diámetro del tronco", num("trunk_diameter", 2)],
      ["Año de plantación", get("pflanzjahr")],
      ["Calle (catastro)", addr],
      ["Nº de árbol / id", [get("baumnummer"), get("baum_id")].filter(Boolean).join(" · ")],
      ["Posición", get("aed_source_position")],
      ["Fuente de la altura", get("aed_source_height")],
      ["Modelo 3D", get("aed_source_geometry")],
      ["Árbol del LGV", get("aed_lgv_gml_id") ? `${get("aed_lgv_gml_id")} · ${get("aed_lgv_baumnummer") || ""} (${get("aed_lgv_match")}, ${fmtNum(parseFloat(get("aed_lgv_match_dist_m")), 2)} m)` : tr("— (no está en el producto del LGV)")],
      ["Confianza", get("aed_trust")],
      ["Supuestos", get("aed_assumption")],
    ];
  }
  (async () => {
    await ASK.stage("trees");
    try {
      treesTileset = await Cesium.Cesium3DTileset.fromUrl(await vurl(TREES_URL), { shadows: Cesium.ShadowMode.DISABLED });
      treesTileset.colorBlendMode = Cesium.Cesium3DTileColorBlendMode.REPLACE;
      treesTileset.style = (treeStyle);
      treesTileset.customShader = ctxGlass() ? treeShaderGlass : treeShaderOpaque;
      treesTileset.show = treesShown;
      scene.primitives.add(treesTileset);
      ;
    } catch (err) {
      console.error(err);
      showStatus("No se pudieron cargar los árboles ({url}): {x}", { url: TREES_URL, x: err.message });
    }
  })();
  (async () => {
    await ASK.stage("bridges");
    try {
      bridgesTileset = await Cesium.Cesium3DTileset.fromUrl(await vurl(BRIDGES_URL), {
        shadows: Cesium.ShadowMode.DISABLED, showOutline: true, outlineColor: OUTLINE_COLOR });
      bridgesTileset.customShader = ctxGlass() ? bridgeShaderGlass : bridgeShaderOpaque;
      bridgesTileset.show = typeof contextShown === "undefined" ? true : contextShown;
      scene.primitives.add(bridgesTileset);
      ;
    } catch (err) {
      console.error(err);
      showStatus(`No se pudieron cargar los puentes (${BRIDGES_URL}): ${err.message}`);
    }
  })();
const TRUST_COLORS = {}, VAL_NEUTRAL_MAX_ALPHA = 1, OFFICIAL_ALPHA = 1;
const valNeutralCtx = () => false, valColored = () => false;
function refreshValidator() {}
function applyValColors() { applyContextShaders(); lastCtxAlpha = -1; updateContextAlpha(); applyIndoorStyles(); }
const LABELS = {"height.lgv_3d_trees_als_2022":"Oficial del LGV: láser aéreo (ALS) 2022","height.bdom_max_crown_radius_minus_dgm1":"Nuestra: máximo del bDOM 2022 en el radio de copa − DGM1","height.fallback_1.5x_crown":"Supuesta: 1,5 × diámetro de copa (mínimo 3 m)","bdom.not_detected":"No detectado en el bDOM (árbol joven o bajo)","bdom.missing":"Sin medida del bDOM"};
const valLabel = c => LABELS[c] || c;
function treeBdomText(id, raw) {
  const x = parseFloat(raw);
  return isFinite(x) && x >= 0.05 ? `${fmtNum(x, 1)} m` : tr(valLabel("bdom.not_detected"));
}
async function dataUrl(url) {
  const v = (await TILE_VERSIONS)[url.replace(/^\.\//, "")];
  return v ? `${url}?v=${v}` : url;
}
function showLayers(on) {
  document.getElementById("title").hidden = !on;
  document.getElementById("layers-open").setAttribute("aria-expanded", String(on));
}
document.getElementById("layers-open").onclick = () => showLayers(document.getElementById("title").hidden);
  const INDOOR_BASE = "./tiles/hbf_indoor/";
  const INDOOR_INDEX_URL = INDOOR_BASE + "index.json";
  const INDOOR_CLIP_URL = "./data/hbf_indoor_clip.geojson";
  const PARAMS = new URLSearchParams(location.search);
  const CLIP_MODE = PARAMS.get("recorte") === "1";
  let CLIP_LEVELS = new Set(["-0.5", "-1", "-2", "-3"]);
  const LEVEL_ALPHA = 0.9;
  const C_DOOR = "#0047FF", C_AED = "#D62828", C_CONNECTOR = "#8F8F8F", CONNECTOR_ALPHA = 1.0, C_ENTRANCE = "#12A150",
        C_OUTLINE = "#1B2633", C_SEL = "#E83FD1";
  const TYPE_COLORS = { room: "#F0B04A", roomWall: "#C07A1E", corridor: "#E9E4D8", platform: "#7F93AB" };
  const CTX_ALPHA_NEAR = 0.10, CTX_ALPHA_FAR = 0.80, CTX_H_NEAR = 80, CTX_H_FAR = 900;
  let byType = false;
  let indoorSelectedId = null;
  const elevStatusText = st =>
    tr({ measured: "medida", estimated: "estimada", assumed: "supuesta" }[st && st.aed_elevation_status] || "sin estado");
  const fmtElev = v => Number(v).toLocaleString(tr.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 2 }).replace("-", "−");
  const lvText = lv => { const n = LEVEL_NAMES[lv] || lv; return tr.lang === "en" ? n.replace(",", ".") : n; };
  const zoneName = st => !st ? "" : st.building === "hbfin_ubn_building"
    ? (/^U-Bahn/.test(st.name || "") ? st.name : `U-Bahn Hauptbahnhof Nord · ${st.name}`) : "Hauptbahnhof";
  const levelShown = st => st.display || st;
  const levelElevText = st => st.multiple_elevations ? "varias cotas" : `${fmtElev(levelShown(st).elevation_dhhn2016_m)} m`;
  const levelZonesText = st => (st.zones || []).map(z => `${zoneName(z)} ${fmtElev(z.elevation_dhhn2016_m)} m (${elevStatusText(z)})`).join("; ");
  const isIndoorTileset = t => !!t && (t === indoor.connectors || Object.values(indoor.levels).some(l => l.tileset === t));
  const indoorVisible = () => visibleLevels.size > 0;
  const levelPattern = lv => lv.replace(".", "[.]");
  const col = (c, a = 1) => `color('${c}', ${a})`;
  function styleFor(lv) {
    const conds = [];
    if (indoorSelectedId) conds.push([`\${id} === '${indoorSelectedId}'`, col(C_SEL)]);
    conds.push(...askConds(true));
    ;
    conds.push(["${kind} === 'aed'", col(C_AED)], ["${kind} === 'door'", col(C_DOOR)],
               ["${kind} === 'entrance'", col(C_ENTRANCE)]);
    if (byType) {
      conds.push(["${kind} === 'wall'", col(TYPE_COLORS.roomWall, 0.55)],
                 ["${room_kind} === 'room'", col(TYPE_COLORS.room)],
                 ["${room_kind} === 'platform'", col(TYPE_COLORS.platform)],
                 ["true", col(TYPE_COLORS.corridor)]);
    } else {
      const t = levelTones(lv);
      conds.push(["${kind} === 'wall'", col(t.wall, LEVEL_ALPHA)],
                 ["${room_kind} === 'platform'", col(t.platform, LEVEL_ALPHA)],
                 ["${room_kind} === 'corridor' || ${room_kind} === 'area'", col(t.corridor, LEVEL_ALPHA)],
                 ["true", col(t.room, LEVEL_ALPHA)]);
    }
    return new Cesium.Cesium3DTileStyle({ color: { conditions: conds } });
  }
  function levelTones(lv) {
    const c = Cesium.Color.fromCssColorString(LEVEL_COLORS[lv] || "#94A3B8");
    const mix = (k, to) => Cesium.Color.lerp(c, to, k, new Cesium.Color()).toCssHexString();
    return { room: c.toCssHexString(), platform: mix(0.30, Cesium.Color.WHITE),
             corridor: mix(0.55, Cesium.Color.WHITE), wall: mix(0.28, Cesium.Color.BLACK) };
  }
  function connectorStyle() {
    const lv = [...visibleLevels].map(levelPattern).join("|") || "none";
    const conds = [];
    if (indoorSelectedId) conds.push([`\${id} === '${indoorSelectedId}'`, col(C_SEL)]);
    conds.push(...askConds(false));
    ;
    conds.push(["true", col(C_CONNECTOR, CONNECTOR_ALPHA)]);
    return new Cesium.Cesium3DTileStyle({
      show: `\${aed_levels} !== undefined && regExp('(^|;)(${lv})(;|$)').test(\${aed_levels})`,
      color: { conditions: conds },
    });
  }
  function applyIndoorStyles() {
    for (const [lv, l] of Object.entries(indoor.levels)) if (l.tileset) l.tileset.style = styleFor(lv);
    if (indoor.connectors) indoor.connectors.style = connectorStyle();
    renderLegend();
    scene.requestRender();
  }
  function setIndoorSelection(id) {
    if (indoorSelectedId === id) return;
    indoorSelectedId = id;
    applyIndoorStyles();
  }
  function renderLegend() {
    const sw = (c, t) => `<span><span class="sw" style="background:${c}"></span>${tr(t)}</span>`;
    const fixed = sw(C_DOOR, "puertas") + sw(C_CONNECTOR, "escaleras y ascensores (forma ilustrativa)") + sw(C_ENTRANCE, "entradas") + sw(C_AED, "DEA");
    document.getElementById("indoor-legend").innerHTML = byType
      ? sw(TYPE_COLORS.room, "salas") + sw(TYPE_COLORS.corridor, "pasillos y áreas") + sw(TYPE_COLORS.platform, "andenes") + fixed
      : LEVEL_ORDER.filter(lv => indoor.levels[lv] && (visibleLevels.size === 0 || visibleLevels.has(lv))).map(lv => {
          const t = levelTones(lv);
          return `<span title="${tr("salas · andenes · pasillos y áreas")}">` +
                 [t.room, t.platform, t.corridor].map(c => `<span class="sw" style="background:${c};margin-right:1px"></span>`).join("") +
                 ` ${tr("planta {l}", { l: lvText(lv) })}</span>`;
        }).join("") + `<span class="small" style="flex-basis:100%">${tr("tono pleno: salas · intermedio: andenes · claro: pasillos y áreas")}</span>` + fixed;
  }
  (() => {
    const up = Cesium.Cartesian3.normalize(Cesium.Cartesian3.fromDegrees(HBF.lon, HBF.lat, 0), new Cesium.Cartesian3());
    const east = Cesium.Cartesian3.normalize(Cesium.Cartesian3.cross(Cesium.Cartesian3.UNIT_Z, up, new Cesium.Cartesian3()), new Cesium.Cartesian3());
    const dir = Cesium.Cartesian3.add(Cesium.Cartesian3.negate(up, new Cesium.Cartesian3()),
                                      Cesium.Cartesian3.multiplyByScalar(east, 0.35, new Cesium.Cartesian3()), new Cesium.Cartesian3());
    scene.light = new Cesium.DirectionalLight({ direction: Cesium.Cartesian3.normalize(dir, dir), intensity: 2.2 });
  })();
  let clipCollection = null;
  if (CLIP_MODE) {
    scene.globe.undergroundColor = Cesium.Color.fromCssColorString("#3a3835");
    (async () => {
      try {
        const gj = await fetchJson(INDOOR_CLIP_URL);
        const polygons = gj.features.map(f => new Cesium.ClippingPolygon({
          positions: Cesium.Cartesian3.fromDegreesArray(f.geometry.coordinates[0].slice(0, -1).flat()) }));
        clipCollection = new Cesium.ClippingPolygonCollection({ polygons, enabled: false });
        scene.globe.clippingPolygons = clipCollection;
        ;
        updateTerrainMode();
      } catch (err) {
        console.error(err);
        showStatus("No se pudo cargar el polígono de recorte ({url}): {x}", { url: INDOOR_CLIP_URL, x: err.message });
      }
    })();
  }
  function updateTerrainMode() {
    if (CLIP_MODE) {
      const clipOn = [...visibleLevels].some(lv => CLIP_LEVELS.has(lv));
      if (clipCollection) clipCollection.enabled = clipOn;
      scene.globe.backFaceCulling = !clipOn;
      scene.globe.depthTestAgainstTerrain = true;
    } else {
      scene.globe.depthTestAgainstTerrain = !indoorVisible() && !(groundShown && groundTileset);
    }
    const a = groundAlphaPct / 100;
    const tr = scene.globe.translucency;
    tr.enabled = indoorVisible() && a > 0;
    tr.frontFaceAlpha = 1 - a;
    tr.backFaceAlpha = 1 - a;
    document.getElementById("ground-alpha").disabled = !indoorVisible();
    document.getElementById("ground-note").style.display = indoorVisible() && groundShown ? "" : "none";
    document.getElementById("ground-alpha-row").style.opacity = indoorVisible() ? "1" : "0.5";
    scene.screenSpaceCameraController.enableCollisionDetection = !indoorVisible();
    if (typeof updateUndergroundWarning === "function") updateUndergroundWarning();
    scene.requestRender();
  }
  let groundAlphaPct = 0;
  document.getElementById("ground-alpha").oninput = e => {
    groundAlphaPct = Number(e.target.value);
    document.getElementById("ground-alpha-val").textContent = `${groundAlphaPct} %`;
    updateTerrainMode();
  };
  let contextShown = true;
  function setContext(on) {
    contextShown = on;
    buildingShader.setUniform("u_ctxShow", on ? 1.0 : 0.0);
    if (bridgesTileset) bridgesTileset.show = on;
    refreshValidator();
    scene.requestRender();
  }
  document.getElementById("ctx-toggle").onchange = e => setContext(e.target.checked);
  let lastCtxAlpha = -1;
  const ctxGlass = () => indoorVisible() || (false);
  function applyContextShaders() {
    const g = ctxGlass();
    if (buildingsTileset) buildingsTileset.customShader = g ? buildingShaderGlass : buildingShaderOpaque;
    if (STRUCT.tileset) STRUCT.tileset.customShader = g ? structShaderGlass : structShaderOpaque;
    if (TEX.tileset) TEX.tileset.customShader = g ? texShaderGlass : texShaderOpaque;
    if (bridgesTileset) bridgesTileset.customShader = g ? bridgeShaderGlass : bridgeShaderOpaque;
    if (treesTileset) treesTileset.customShader = g ? treeShaderGlass : treeShaderOpaque;
  }
  function updateContextAlpha() {
    let a = indoorVisible()
      ? Math.round((CTX_ALPHA_NEAR + (CTX_ALPHA_FAR - CTX_ALPHA_NEAR) *
          Cesium.Math.clamp((viewer.camera.positionCartographic.height - HBF_ELLIPSOIDAL_H - CTX_H_NEAR) /
                            (CTX_H_FAR - CTX_H_NEAR), 0, 1)) * 100) / 100
      : 1.0;
    if (valNeutralCtx() && indoorVisible()) a = Math.min(a, VAL_NEUTRAL_MAX_ALPHA);
    let aBld = a;
    ;
    if (a === lastCtxAlpha) return;
    lastCtxAlpha = a;
    buildingShaderGlass.setUniform("u_ctxAlpha", aBld);
    structShaderGlass.setUniform("u_ctxAlpha", aBld);
    buildingShaderGlass.setUniform("u_hbfAlpha", indoorVisible() ? HBF_GLASS_ALPHA : aBld);
    texShaderGlass.setUniform("u_ctxAlpha", aBld);
    texShaderGlass.setUniform("u_hbfAlpha", indoorVisible() ? HBF_GLASS_ALPHA : aBld);
    bridgeShaderGlass.setUniform("u_alpha", a);
    treeShaderGlass.setUniform("u_alpha", a);
    groundAlpha = a;
    applyGroundStyle();
    scene.requestRender();
  }
  viewer.camera.percentageChanged = 0.01;
  viewer.camera.changed.addEventListener(updateContextAlpha);
  function setLevels(levels, { fly = false, updateUrl = true } = {}) {
    visibleLevels = new Set(levels.filter(lv => indoor.index ? indoor.index.storeys.some(st => st.level === lv) : LEVEL_ORDER.includes(lv)));
    for (const inp of document.querySelectorAll("#levels input")) inp.checked = visibleLevels.has(inp.value);
    const all = LEVEL_ORDER.every(lv => !indoor.levels[lv] || visibleLevels.has(lv)) && visibleLevels.size > 0;
    document.getElementById("lv-all").setAttribute("aria-pressed", String(all));
    document.getElementById("lv-ext").setAttribute("aria-pressed", String(visibleLevels.size === 0));
    const interior = indoorVisible();
    for (const [lv, l] of Object.entries(indoor.levels)) {
      const on = visibleLevels.has(lv);
      if (l.tileset) l.tileset.show = on;
      if (l.outlines) l.outlines.show = on;
      if (l.label) l.label.show = on;
    }
    if (indoor.connectors) indoor.connectors.show = interior;
    hbfGlass = interior;
    applyContextShaders();
    updateTerrainMode();
    lastCtxAlpha = -1;
    updateContextAlpha();
    applyIndoorStyles();
    refreshValidator();
    ASKUI.levels();
    if (fly && interior) frameLevels();
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set("planta", visibleLevels.size === 0 ? "exterior" : all ? "all" : [...visibleLevels].join(","));
      history.replaceState(null, "", url);
    }
  }
  function frameLevels(duration = 1.5) {
    const spheres = [...visibleLevels].map(lv => indoor.levels[lv]?.tileset?.boundingSphere).filter(Boolean);
    if (!spheres.length) { flyToHbf(duration); return; }
    const bs = Cesium.BoundingSphere.fromBoundingSpheres(spheres);
    viewer.camera.flyToBoundingSphere(bs, {
      offset: new Cesium.HeadingPitchRange(Cesium.Math.toRadians(-45), Cesium.Math.toRadians(-45),
                                           Math.max(bs.radius * 2.3, 120)),
      duration,
    });
  }
  document.getElementById("lv-all").onclick = () => setLevels(LEVEL_ORDER.slice());
  document.getElementById("lv-ext").onclick = () => setLevels([]);
  for (const id of ["lv-frame", "nav-frame"]) document.getElementById(id).onclick = () => frameLevels();
  document.getElementById("nav-open").onclick = e => { const on = document.getElementById("nav").classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", String(on)); };
  document.getElementById("by-type").onchange = e => { byType = e.target.checked; applyIndoorStyles(); };
  function buildLevelControls() {
    const box = document.getElementById("levels");
    box.innerHTML = "";
    for (const st of indoor.index.storeys.slice().sort((a, b) => Number(b.level) - Number(a.level))) {
      const lv = st.level;
      const el = document.createElement("label");
      el.className = "lvl";
      el.title = st.multiple_elevations
        ? `Planta ${LEVEL_NAMES[lv] || lv}: varias cotas (DHHN2016): ${levelZonesText(st)}`
        : `Planta ${LEVEL_NAMES[lv] || lv}: ${fmtElev(levelShown(st).elevation_dhhn2016_m)} m DHHN2016, ` +
          elevStatusText(levelShown(st)) + ((st.zones || []).length > 1 ? `. Zonas: ${levelZonesText(st)}` : "");
      el.innerHTML = `<span class="n"><input type="checkbox" value="${lv}" />` +
                     `<span class="dot" style="background:${LEVEL_COLORS[lv] || "#94A3B8"}"></span>${LEVEL_NAMES[lv] || lv}</span>` +
                     `<span class="z">${levelElevText(st)}</span>`;
      el.querySelector("input").onchange = () => {
        const sel = [...box.querySelectorAll("input")].filter(i => i.checked).map(i => i.value);
        setLevels(sel);
      };
      box.appendChild(el);
    }
  }
  const NAV = { MIN_DIST: 20, MAX_H: 5000, PAN_DECAY_MS: 120, ROT_RAD_PER_PX: 0.005,
                PITCH_MIN: Cesium.Math.toRadians(-89.5), PITCH_MAX: Cesium.Math.toRadians(-2) };
  const sscc = scene.screenSpaceCameraController;
  sscc.rotateEventTypes = [];
  sscc.translateEventTypes = [];
  sscc.lookEventTypes = [];
  sscc.tiltEventTypes = [];
  sscc.zoomEventTypes = [];
  sscc.inertiaSpin = 0.5; sscc.inertiaTranslate = 0.5; sscc.inertiaZoom = 0.5;
  sscc.minimumZoomDistance = NAV.MIN_DIST;
  sscc.maximumZoomDistance = NAV.MAX_H;
  viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  const canvas = scene.canvas;
  const ellipsoid = Cesium.Ellipsoid.WGS84;
  const canvasPos = e => { const r = canvas.getBoundingClientRect(); return new Cesium.Cartesian2(e.clientX - r.left, e.clientY - r.top); };
  const upAt = p => ellipsoid.geodeticSurfaceNormal(p, new Cesium.Cartesian3());
  const planeThrough = p => Cesium.Plane.fromPointNormal(p, upAt(p));
  const groundPlane = () => {
    const c = Cesium.Cartesian3.fromDegrees(HBF.lon, HBF.lat, HBF_ELLIPSOIDAL_H);
    return Cesium.Plane.fromPointNormal(c, upAt(c));
  };
  function rayPlane(pos, plane) {
    const ray = viewer.camera.getPickRay(pos);
    if (!ray) return undefined;
    const hit = Cesium.IntersectionTests.rayPlane(ray, plane);
    if (!hit) return undefined;
    const d = Cesium.Cartesian3.distance(viewer.camera.positionWC, hit);
    return d < 20000 ? hit : undefined;
  }
  function refPoint(pos) {
    let p;
    if (scene.pickPositionSupported) {
      try { p = scene.pickPosition(pos); } catch { p = undefined; }
      if (p && !(Cesium.Cartesian3.distance(p, viewer.camera.positionWC) < 20000)) p = undefined;
    }
    return p || rayPlane(pos, groundPlane());
  }
  const viewCenter = () => new Cesium.Cartesian2(canvas.clientWidth / 2, canvas.clientHeight / 2);
  function centerPoint() {
    const p = refPoint(viewCenter());
    if (p) return p;
    const c = viewer.camera;
    return Cesium.Cartesian3.add(c.positionWC, Cesium.Cartesian3.multiplyByScalar(c.directionWC, 300, new Cesium.Cartesian3()), new Cesium.Cartesian3());
  }
  const heightOf = p => ellipsoid.cartesianToCartographic(p).height;
  function moveCamera(delta) {
    const c = viewer.camera;
    c.lookAtTransform(Cesium.Matrix4.IDENTITY);
    c.position = Cesium.Cartesian3.add(c.position, delta, new Cesium.Cartesian3());
  }
  function hprAround(p) {
    const c = viewer.camera;
    const inv = Cesium.Matrix4.inverseTransformation(Cesium.Transforms.eastNorthUpToFixedFrame(p), new Cesium.Matrix4());
    const v = Cesium.Matrix4.multiplyByPointAsVector(inv, Cesium.Cartesian3.subtract(p, c.positionWC, new Cesium.Cartesian3()), new Cesium.Cartesian3());
    const range = Cesium.Cartesian3.magnitude(v);
    return { heading: Math.atan2(v.x, v.y), pitch: Math.asin(Cesium.Math.clamp(v.z / range, -1, 1)), range };
  }
  function setAround(p, h, pitch, range) {
    viewer.camera.lookAt(p, new Cesium.HeadingPitchRange(h, pitch, range));
    viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
  }
  function flyAround(p, h, pitch, range, duration = 0.8) {
    viewer.camera.flyToBoundingSphere(new Cesium.BoundingSphere(p, 0), {
      offset: new Cesium.HeadingPitchRange(h, pitch, range), duration });
  }
  let drag = null;
  let inertia = null;
  const activePointers = new Set();
  function stopMotion() { inertia = null; viewer.camera.cancelFlight(); }
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  canvas.addEventListener("pointerdown", e => {
    if (e.pointerType === "touch") return;
    activePointers.add(e.pointerId);
    if (activePointers.size > 1) { drag = null; return; }
    stopMotion();
    const pos = canvasPos(e);
    const orbit = e.button === 2 || e.button === 1 || (e.button === 0 && (e.metaKey || e.shiftKey));
    if (e.button === 0 && e.ctrlKey && !e.metaKey && !e.shiftKey) return;
    const p = refPoint(pos);
    if (!p) return;
    if (orbit) {
      const a = hprAround(p);
      drag = { mode: "orbit", pivot: p, last: pos, heading: a.heading, pitch: a.pitch, range: a.range };
    } else {
      drag = { mode: "pan", anchor: p, plane: planeThrough(p), samples: [] };
    }
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (!drag || e.pointerType === "touch" || activePointers.size > 1) return;
    const pos = canvasPos(e);
    ASK.moved = true;
    if (drag.mode === "pan") panTo(pos);
    else {
      const dx = pos.x - drag.last.x, dy = pos.y - drag.last.y;
      drag.last = pos;
      drag.heading += dx * NAV.ROT_RAD_PER_PX;
      drag.pitch = Cesium.Math.clamp(drag.pitch - dy * NAV.ROT_RAD_PER_PX, NAV.PITCH_MIN, NAV.PITCH_MAX);
      setAround(drag.pivot, drag.heading, drag.pitch, drag.range);
    }
    scene.requestRender();
  });
  function panTo(pos) {
    const hit = rayPlane(pos, drag.plane);
    if (!hit) return;
    const delta = Cesium.Cartesian3.subtract(drag.anchor, hit, new Cesium.Cartesian3());
    const lim = 3 * Cesium.Cartesian3.distance(viewer.camera.positionWC, drag.anchor);
    if (Cesium.Cartesian3.magnitude(delta) > lim) return;
    moveCamera(delta);
    const now = performance.now();
    drag.samples.push({ t: now, d: delta });
    while (drag.samples.length && now - drag.samples[0].t > 80) drag.samples.shift();
  }
  function endDrag(e) {
    if (e.pointerType === "touch") return;
    activePointers.delete(e.pointerId);
    coast();
  }
  function coast() {
    if (drag && drag.mode === "pan" && drag.samples.length > 1) {
      const s = drag.samples, dt = s[s.length - 1].t - s[0].t;
      if (dt > 0 && performance.now() - s[s.length - 1].t < 60) {
        const sum = s.slice(1).reduce((acc, x) => Cesium.Cartesian3.add(acc, x.d, acc), new Cesium.Cartesian3());
        inertia = { v: Cesium.Cartesian3.divideByScalar(sum, dt, new Cesium.Cartesian3()), t: performance.now() };
      }
    }
    drag = null;
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  scene.preUpdate.addEventListener(() => {
    if (!inertia) return;
    const now = performance.now(), dt = now - inertia.t;
    inertia.t = now;
    Cesium.Cartesian3.multiplyByScalar(inertia.v, Math.exp(-dt / NAV.PAN_DECAY_MS), inertia.v);
    if (Cesium.Cartesian3.magnitude(inertia.v) < 0.0005) { inertia = null; return; }
    moveCamera(Cesium.Cartesian3.multiplyByScalar(inertia.v, dt, new Cesium.Cartesian3()));
  });
  const zoomAt = (pos, factor) => zoomTo(refPoint(pos), factor);
  function zoomTo(p, factor) {
    if (!p) return;
    ASK.moved = true;
    const c = viewer.camera;
    c.lookAtTransform(Cesium.Matrix4.IDENTITY);
    const d = Cesium.Cartesian3.distance(c.positionWC, p);
    let nd = Math.max(d * factor, NAV.MIN_DIST);
    const off = Cesium.Cartesian3.subtract(c.positionWC, p, new Cesium.Cartesian3());
    const hp = heightOf(p), hc = heightOf(c.positionWC);
    if (factor > 1 && hc > hp) nd = Math.min(nd, Math.max(d, d * (HBF_ELLIPSOIDAL_H + NAV.MAX_H - hp) / (hc - hp)));
    const next = Cesium.Cartesian3.add(p, Cesium.Cartesian3.multiplyByScalar(off, nd / d, new Cesium.Cartesian3()), new Cesium.Cartesian3());
    if (Math.abs(nd - d) < 1e-3) return;
    c.position = next;
    scene.requestRender();
  }
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    stopMotion();
    let dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    const k = e.ctrlKey ? 0.01 : 0.0015;
    zoomAt(canvasPos(e), Math.exp(Cesium.Math.clamp(dy * k, -0.5, 0.5)));
  }, { passive: false });
  let gestureScale = 1;
  canvas.addEventListener("gesturestart", e => { e.preventDefault(); gestureScale = 1; });
  canvas.addEventListener("gesturechange", e => {
    e.preventDefault();
    if (touch) return;
    const f = gestureScale / e.scale; gestureScale = e.scale;
    zoomAt(canvasPos(e), f);
  });
  canvas.addEventListener("gestureend", e => e.preventDefault());
  let touch = null, lastTap = null;
  const fingers = e => [...e.targetTouches].slice(0, 2).map(canvasPos);
  const between = (a, b) => new Cesium.Cartesian2((a.x + b.x) / 2, (a.y + b.y) / 2), apart = (a, b) => Math.hypot(b.x - a.x, b.y - a.y), angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  function touchPoint(pos) {
    const p = refPoint(pos);
    return p && Math.abs(heightOf(p) - HBF_ELLIPSOIDAL_H) < 200 ? p : rayPlane(pos, groundPlane()) || centerPoint();
  }
  function hold(f) {
    drag = null;
    if (!f.length) { touch = null; return; }
    const p = touchPoint(f.length > 1 ? between(...f) : f[0]);
    if (f.length === 1) drag = { mode: "pan", anchor: p, plane: planeThrough(p), samples: [] };
    touch = { p, from: f, last: f, mode: null, turn: 0, t: performance.now(), many: f.length > 1 || !!touch?.many, moved: !!touch?.moved };
  }
  function turnAround(p, axis, a) {
    const c = viewer.camera, R = Cesium.Matrix3.fromQuaternion(Cesium.Quaternion.fromAxisAngle(axis, a)), by = v => Cesium.Matrix3.multiplyByVector(R, v, new Cesium.Cartesian3());
    c.lookAtTransform(Cesium.Matrix4.IDENTITY);
    c.setView({ destination: Cesium.Cartesian3.add(p, by(Cesium.Cartesian3.subtract(c.positionWC, p, new Cesium.Cartesian3())), new Cesium.Cartesian3()), orientation: { direction: by(c.directionWC), up: by(c.upWC) } });
  }
  function twoFingers([a, b]) {
    const [a1, b1] = touch.last, [a0, b0] = touch.from, p = touch.p;
    if (!touch.mode) {
      const da = apart(a0, a), db = apart(b0, b), ya = a.y - a0.y, yb = b.y - b0.y;
      if (Math.max(da, db) < 8 || Math.min(da, db) < 4 && Math.max(da, db) < 20) return;
      touch.mode = ya * yb > 0 && Math.min(Math.abs(ya), Math.abs(yb)) > 1.7 * Math.max(Math.abs(a.x - a0.x), Math.abs(b.x - b0.x)) && Math.abs(apart(a, b) - apart(a0, b0)) < 0.35 * Math.min(Math.abs(ya), Math.abs(yb)) ? "tilt" : "free";
    }
    touch.last = [a, b];
    if (touch.mode === "tilt") {
      const now = viewer.camera.pitch, want = Cesium.Math.clamp(now - ((a.y - a1.y) + (b.y - b1.y)) / 2 * NAV.ROT_RAD_PER_PX, NAV.PITCH_MIN, Cesium.Math.toRadians(-8));
      return turnAround(p, viewer.camera.rightWC, want - now);
    }
    const turn = Cesium.Math.negativePiToPi(angle(a, b) - angle(a1, b1));
    touch.turn += turn;
    if (touch.turning ||= Math.abs(touch.turn) > 0.12) turnAround(p, upAt(p), turn);
    if (apart(a, b) > 1) zoomTo(p, apart(a1, b1) / apart(a, b));
    const hit = rayPlane(between(a, b), planeThrough(p));
    if (!hit) return;
    const delta = Cesium.Cartesian3.subtract(p, hit, new Cesium.Cartesian3());
    if (Cesium.Cartesian3.magnitude(delta) < Cesium.Cartesian3.distance(viewer.camera.positionWC, p)) moveCamera(delta);
  }
  canvas.addEventListener("touchstart", e => {
    e.preventDefault();
    if (e.targetTouches.length === 1) touch = null;
    stopMotion();
    hold(fingers(e));
  }, { passive: false });
  canvas.addEventListener("touchmove", e => {
    e.preventDefault();
    const f = fingers(e);
    if (!f.length) return;
    if (!touch || touch.from.length !== f.length) hold(f);
    if (!touch.moved && f.length === 1 && apart(touch.from[0], f[0]) < 5) return;
    touch.moved = ASK.moved = true;
    if (f.length === 1) panTo(f[0]); else twoFingers(f);
    scene.requestRender();
  }, { passive: false });
  const release = e => {
    if (e.cancelable) e.preventDefault();
    const f = fingers(e), was = touch;
    if (f.length) return hold(f);
    if (was?.moved) coast();
    hold([]);
    const now = performance.now();
    if (!was || was.moved || was.many || e.type === "touchcancel" || now - was.t > 300) { lastTap = null; return; }
    if (lastTap && now - lastTap.t < 350 && apart(lastTap.at, was.from[0]) < 30) {
      const a = hprAround(was.p);
      ASK.moved = true; lastTap = null;
      flyAround(was.p, a.heading, Cesium.Math.clamp(a.pitch, NAV.PITCH_MIN, NAV.PITCH_MAX), Math.max(a.range * 0.6, NAV.MIN_DIST * 2), 0.6);
    } else lastTap = { t: now, at: was.from[0] };
  };
  canvas.addEventListener("touchend", release, { passive: false });
  canvas.addEventListener("touchcancel", release, { passive: false });
  canvas.addEventListener("dblclick", e => {
    const p = refPoint(canvasPos(e));
    if (!p) return;
    const a = hprAround(p);
    flyAround(p, a.heading, Cesium.Math.clamp(a.pitch, NAV.PITCH_MIN, NAV.PITCH_MAX), Math.max(a.range * 0.6, NAV.MIN_DIST * 2), 1.0);
  });
  function viewAroundCenter(fn) {
    ASK.moved = true;
    stopMotion();
    const p = centerPoint();
    const a = hprAround(p);
    const t = fn(a);
    flyAround(p, t.heading, t.pitch, t.range);
  }
  document.getElementById("rot-left").onclick = () => viewAroundCenter(a =>
    ({ heading: a.heading - Math.PI / 4, pitch: Math.min(a.pitch, NAV.PITCH_MAX), range: a.range }));
  document.getElementById("rot-right").onclick = () => viewAroundCenter(a =>
    ({ heading: a.heading + Math.PI / 4, pitch: Math.min(a.pitch, NAV.PITCH_MAX), range: a.range }));
  document.getElementById("view-top").onclick = () => viewAroundCenter(a =>
    ({ heading: a.heading, pitch: NAV.PITCH_MIN, range: a.range }));
  document.getElementById("view-oblique").onclick = () => viewAroundCenter(a =>
    ({ heading: a.heading, pitch: Cesium.Math.toRadians(-45), range: a.range }));
  const ugBox = document.getElementById("underground");
  function groundHeightAtCamera() {
    const carto = viewer.camera.positionCartographic;
    const h = scene.globe.getHeight(carto);
    return h !== undefined ? h : HBF_ELLIPSOIDAL_H;
  }
  function cameraUnderground() {
    return viewer.camera.positionCartographic.height < groundHeightAtCamera() - 0.5;
  }
  function updateUndergroundWarning() {
    const show = indoorVisible() && cameraUnderground();
    ugBox.style.display = show ? "flex" : "none";
  }
  viewer.camera.changed.addEventListener(updateUndergroundWarning);
  viewer.camera.moveEnd.addEventListener(updateUndergroundWarning);
  document.getElementById("go-up").onclick = () => {
    stopMotion();
    const p = centerPoint();
    const a = hprAround(p);
    const pitch = Cesium.Math.toRadians(-45);
    const ground = groundHeightAtCamera();
    const need = (ground + 30 - heightOf(p)) / Math.sin(Math.PI / 4);
    flyAround(p, a.heading, pitch, Math.max(a.range, need, 80), 1.0);
  };
  const KIND_NAMES = { floor: "suelo", wall: "paredes", door: "puerta", stairs: "escalera",
                       escalator: "escalera mecánica", elevator: "ascensor", entrance: "entrada", aed: "DEA" };
  const ROOM_KIND_NAMES = { room: "sala", corridor: "pasillo", area: "área de paso", platform: "andén" };
  const INDOOR_TITLES = {
    floor: f => `${tr("Suelo de " + (ROOM_KIND_NAMES[f.getProperty("room_kind")] || "sala"))}${f.getProperty("name") ? ": " + f.getProperty("name") : ""}`,
    wall: f => `${tr("Paredes de sala")}${f.getProperty("name") ? ": " + f.getProperty("name") : ""}`,
    door: () => tr("Puerta"), stairs: () => tr("Escalera"), escalator: () => tr("Escalera mecánica"),
    elevator: () => tr("Ascensor"), entrance: () => tr("Entrada"), aed: () => tr("DEA (desfibrilador)"),
  };
  const TRUST_NAMES = { osm: "OSM sin cambios", manual: "manual (validación)", rule: "regla del conversor", adjusted: "OSM ajustado" };
  const levelText = v => (v || "").split(";").filter(Boolean).map(lvText).join(", ");
  function indoorRows(f) {
    const get = p => { const v = f.hasProperty(p) ? f.getProperty(p) : undefined; return v === "" ? undefined : v; };
    const st = (indoor.index?.storeys_all || []).find(x => x.id === get("storey_id")) ||
               indoor.index?.storeys.find(x => x.level === get("storey"));
    const rows = [
      ["Tipo", KIND_NAMES[get("kind")] ? tr(KIND_NAMES[get("kind")]) : get("kind")],
      ["Planta", levelText(get("storey"))],
      ["Zona", st ? `${zoneName(st)} · ${fmtElev(st.elevation_dhhn2016_m)} m (${elevStatusText(st)})` : null],
      ["Base de la cota", st ? st.aed_elevation_basis : null],
    ];
    if (get("aed_levels")) rows.push(["Plantas que une", levelText(get("aed_levels"))]);
    if (get("name")) rows.push([get("kind") === "door" ? "Sala" : "Nombre", get("name")]);
    if (get("room_kind")) rows.push(["Espacio", ROOM_KIND_NAMES[get("room_kind")] ? tr(ROOM_KIND_NAMES[get("room_kind")]) : get("room_kind")]);
    rows.push(["Clase / función", [get("class"), get("function")].filter(Boolean).join(" / ") || null]);
    rows.push(["Confianza (aed_trust)", get("aed_trust") ? `${TRUST_NAMES[get("aed_trust")] ? tr(TRUST_NAMES[get("aed_trust")]) : ""} (${get("aed_trust")})` : null]);
    const inAbout = window.ASK_DEMO && get("kind") === "aed";
    if (get("aed_provisional") === "true" && !inAbout) rows.push(["Provisional", tr("sí, pendiente de visita")]);
    rows.push(["Origen", get("aed_origin")]);
    if (!inAbout) rows.push(["Supuestos", get("aed_assumption") ? get("aed_assumption").split(";").join(", ") : tr("ninguno")]);
    rows.push(["OSM", get("aed_osm_id")]);
    if (get("aed_door_id")) rows.push(["Puerta (aed_door_id)", get("aed_door_id")]);
    if (get("aed_geometry") === "procedural")
      rows.push(["Forma 3D", tr("procedural (ilustrativa, no es un dato): peldaños, cristal y pasamanos generados a partir del eje OSM y las cotas")]);
    rows.push(["id", get("id")]);
    return rows;
  }
  function flyToAed() {
    if (!aedInfo) { showStatus("El interior aún no se ha cargado."); return; }
    setLevels([aedInfo.storey || "0"]);
    const target = Cesium.Cartesian3.fromDegrees(aedInfo.lon, aedInfo.lat, aedInfo.top_ellipsoidal_m);
    viewer.camera.flyToBoundingSphere(new Cesium.BoundingSphere(target, 0), {
      offset: new Cesium.HeadingPitchRange(Cesium.Math.toRadians(-30), Cesium.Math.toRadians(-40), 70),
      duration: 1.5,
    });
  }
  document.getElementById("to-aed").onclick = flyToAed;
  let aedPin = null, aedLabel = null;
  function aedPinImage() {
    const c = document.createElement("canvas"); c.width = c.height = 68;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(214,40,40,0.28)"; g.beginPath(); g.arc(34, 34, 33, 0, 2 * Math.PI); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(34, 34, 22, 0, 2 * Math.PI); g.fill();
    g.fillStyle = C_AED; g.beginPath(); g.arc(34, 34, 19, 0, 2 * Math.PI); g.fill();
    g.fillStyle = "#ffffff"; g.fillRect(30, 21, 8, 26); g.fillRect(21, 30, 26, 8);
    return c;
  }
  function aedFeature() {
    const c = indoor.levels[aedInfo?.storey || "0"]?.tileset?.root?.content;
    if (!c) return null;
    for (let i = 0; i < c.featuresLength; i++) if (c.getFeature(i).getProperty("kind") === "aed") return c.getFeature(i);
    return null;
  }
  async function loadOutlines(st) {
    const data = await fetchJson(INDOOR_BASE + st.outlines);
    const pc = new Cesium.PolylineCollection();
    const material = Cesium.Material.fromType("Color", { color: Cesium.Color.fromCssColorString(C_OUTLINE) });
    for (const ring of data.rings)
      pc.add({ positions: Cesium.Cartesian3.fromDegreesArrayHeights(ring.flat()), width: 1.5, material });
    pc.show = visibleLevels.has(st.level);
    return scene.primitives.add(pc);
  }
  const levelLabelText = st => ASKUI.state.on ? tr("Planta {l}", { l: lvText(st.level) }) : `${tr("Planta {l}", { l: lvText(st.level) })} · ` + (st.multiple_elevations ? tr("varias cotas")
    : `${fmtElev(levelShown(st).elevation_dhhn2016_m)} m · ${elevStatusText(levelShown(st))}`);
  function addLevelLabel(st) {
    const c = Cesium.Color.fromCssColorString(LEVEL_COLORS[st.level] || "#94A3B8");
    return declRegister(viewer.entities.add({
      name: `Planta ${st.level}`,
      show: visibleLevels.has(st.level),
      position: Cesium.Cartesian3.fromDegrees(st.label_anchor.lon, st.label_anchor.lat, st.label_anchor.h_ellipsoidal_m),
      label: {
        text: levelLabelText(st),
        font: "600 13px -apple-system, 'Segoe UI', Roboto, sans-serif",
        fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.fromCssColorString(C_OUTLINE), outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE, showBackground: true, backgroundColor: c.withAlpha(0.92),
        backgroundPadding: new Cesium.Cartesian2(7, 4),
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER, verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, (LEVEL_ORDER.indexOf(st.level) - 2) * 24),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 5000),
      },
    }), 3);
  }
  function countFeatures(tileset, tag) {
    tileset.tileLoad.addEventListener(tile => {
      const n = tile.content.featuresLength, byKind = {};
      for (let i = 0; i < n; i++) {
        const k = tile.content.getFeature(i).getProperty("kind");
        byKind[k] = (byKind[k] || 0) + 1;
      }
      ;
    });
  }
  const askSafeId = id => /^[\w.-]+$/.test(id);
  function askConds(walls) {
    const any = l => l.filter(askSafeId).map(i => i.replace(/\./g, "[.]")).join("|"), c = [];
    const add = (ids, main, wall) => {
      if (!ids) return;
      c.push([`regExp('^(${ids})$').test(\${id})`, col(main)]);
      if (walls) c.push([`\${kind} === 'floor' && regExp('^(${ids})$').test(\${room_id})`, col(main)],
                        [`\${kind} === 'wall' && regExp('^(${ids})$').test(\${room_id})`, col(wall)]);
    };
    add(any([...ASK.hot]), "#0b1b3a", "#ffffff");
    add(any([...ASK.ids]), "#ffffff", "#0b1b3a");
    return c;
  }
  function askBuildings(ids) {
    const n = Math.max(0, ...Object.values(ASK.featureOf)) + 1, on = ids.filter(i => i in ASK.featureOf);
    if (on.length) {
      const px = new Uint8Array(n * 4);
      for (const i of on) px[ASK.featureOf[i] * 4] = 255;
      buildingShader.setUniform("u_askTex", useTexture(px, n));
    }
    buildingShader.setUniform("u_askN", on.length ? n : 0.0);
    buildingShader.setUniform("u_askHot", ASK.featureOf[on.find(i => ASK.hot.has(i))] ?? -1.0);
  }
  const TEXT_OF = new WeakMap();
  function translate(box) {
    const one = (get, set, store, key) => { const o = store[key] ??= get(), t = o.trim().replace(/\s+/g, " "); if (/\p{L}/u.test(t)) set(o.replace(/^(\s*)[^]*?(\s*)$/, (_, a, b) => a + tr(t) + b)); };
    const walk = n => {
      if (n.nodeType === 3) { if (!TEXT_OF.has(n)) TEXT_OF.set(n, {}); return one(() => n.data, v => { n.data = v; }, TEXT_OF.get(n), "text"); }
      if (n.nodeType !== 1 || n.matches("[data-own-text], script")) return;
      if (!TEXT_OF.has(n)) TEXT_OF.set(n, {});
      for (const a of ["title", "aria-label"]) if (n.hasAttribute(a)) one(() => n.getAttribute(a), v => n.setAttribute(a, v), TEXT_OF.get(n), a);
      n.childNodes.forEach(walk);
    };
    walk(box);
  }
  function retext() {
    document.documentElement.lang = tr.lang;
    for (const id of ["bar", "title", "nav-open", "nav", "underground", "info-close", "sources", "credits"]) translate(document.getElementById(id));
    renderTreeLegend();
    renderLegend();
    for (const l of Object.values(indoor.levels)) if (l.label) l.label.label.text = levelLabelText(l.info);
    if (aedLabel) aedLabel.label.text = tr("DEA");
    if (STATUS_MSG[0]) document.getElementById("status").textContent = tr(...STATUS_MSG);
    if (CARD) { try { CARD(); } catch (e) { console.warn("La ficha abierta ya no está cargada:", e.message); clearSelection(); } }
    scene.requestRender();
  }
  ASK.map = true;
  ASKUI.init();
  (async () => {
    try {
      indoor.index = await fetchJson(INDOOR_INDEX_URL);
      const ix = indoor.index;
      aedInfo = ix.aed || null;
      if (Array.isArray(ix.clip_levels)) CLIP_LEVELS = new Set(ix.clip_levels);
      const req = PARAMS.get("planta");
      const initial = !req ? ["0"] : req === "all" ? LEVEL_ORDER.slice() : req === "exterior" ? [] : req.split(",");
      visibleLevels = new Set(initial);
      buildLevelControls();
      const opts = { shadows: Cesium.ShadowMode.DISABLED };
      await Promise.all(ix.storeys.map(async st => {
        const tileset = await Cesium.Cesium3DTileset.fromUrl(await vurl(INDOOR_BASE + st.uri), opts);
        tileset.show = false;
        countFeatures(tileset, `planta ${st.level}`);
        indoor.levels[st.level] = { info: st, tileset: scene.primitives.add(tileset) };
        indoor.levels[st.level].outlines = await loadOutlines(st);
        indoor.levels[st.level].label = addLevelLabel(st);
      }));
      indoor.connectors = scene.primitives.add(await Cesium.Cesium3DTileset.fromUrl(await vurl(INDOOR_BASE + ix.connectors.uri), opts));
      countFeatures(indoor.connectors, "conectores");
      if (aedInfo) {
        aedPin = viewer.entities.add({
          name: "DEA (pin)",
          position: Cesium.Cartesian3.fromDegrees(aedInfo.lon, aedInfo.lat, aedInfo.top_ellipsoidal_m + 0.5),
          billboard: {
            image: aedPinImage(), width: 34, height: 34,
            verticalOrigin: Cesium.VerticalOrigin.CENTER,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            scaleByDistance: new Cesium.NearFarScalar(100, 1.0, 3000, 0.7),
          },
        });
        declRegister(aedPin, 0);
        aedLabel = declRegister(viewer.entities.add({
          name: "DEA",
          position: Cesium.Cartesian3.fromDegrees(aedInfo.lon, aedInfo.lat, aedInfo.top_ellipsoidal_m + 1.5),
          label: {
            text: tr("DEA"), font: "bold 15px sans-serif",
            fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.fromCssColorString("#8f1414"), outlineWidth: 3,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE, showBackground: true,
            backgroundColor: Cesium.Color.fromCssColorString(C_AED),
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -20),
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
        }), 0);
      }
      setLevels([...visibleLevels], { fly: !!req && req !== "exterior" });
      ASKUI.several();
      if (CLIP_MODE) showStatus("Modo comparación ?recorte=1: terreno recortado bajo las plantas.");
      ;
    } catch (err) {
      console.error(err);
      showStatus("No se pudo cargar el interior ({url}): {x}", { url: INDOOR_INDEX_URL, x: err.message });
    }
  })();
