const ASK_ROUTE = (() => {
  const SOURCE = `
    uniform vec4 core; uniform vec4 edge; uniform float limit; uniform float hidden; uniform float hot; uniform float thin;
    in float v_width; in float v_polylineAngle;
    mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    czm_material czm_getMaterial(czm_materialInput m) {
      czm_material mat = czm_getDefaultMaterial(m);
      if (m.st.s > limit) discard;
      float px = abs(m.st.t - 0.5) * v_width / czm_pixelRatio / thin;
      float half_ = hot > 0.5 ? 11.0 : hidden > 0.5 ? 6.0 : 7.5, inner = hot > 0.5 ? 6.5 : hidden > 0.5 ? 2.8 : 4.2;
      if (px > half_) discard;
      vec4 c = px > inner ? edge : core;
      if (hidden > 0.5) {
        vec2 p = turn(v_polylineAngle) * gl_FragCoord.xy;
        if (fract(p.x / (16.0 * czm_pixelRatio)) > 0.62) c = edge;
      }
      c = czm_gammaCorrect(c);
      mat.emission = c.rgb; mat.alpha = 1.0;
      return mat;
    }`;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const material = hidden => new Cesium.Material({ translucent: true, fabric: { type: "AskRoute", source: SOURCE, uniforms: {
    core: Cesium.Color.fromCssColorString(css("--route")), edge: Cesium.Color.fromCssColorString(css("--route-edge")),
    limit: 0, hidden, hot: 0, thin: thin() } } });
  const thin = () => matchMedia("(max-width: 760px)").matches ? 0.6 : 1;
  const load = async route => ({ legs: route.legs, length_m: route.length_m, levels: [...new Set(route.legs.flatMap(g => [g.level, g.to]).filter(lv => lv && lv !== "out"))] });
  const SHORT_M = 5;
  function steps(legs, view) {
    const short = x => (x || "").split(" · ")[0], out = legs.map((g, i) => {
      const { names, notes } = view.legs[i], ends = [i === 0 && short(view.origin), i === legs.length - 1 && short(view.end)];
      const fixed = g.kind === "connector" || g.status === "assumed" || notes.some(n => n !== "manual"), plain = g.kind === "rooms" && names.every(n => !n || ends.includes(n));
      return { at: fixed ? "row" : g.length_m < 0.5 ? "none" : plain && g.length_m < SHORT_M && (i === legs.length - 1 || view.legs[i + 1].from) ? "stop" : "row", m: g.length_m === null ? null : Math.floor(g.length_m) };
    });
    const seen = out.map((x, i) => i).filter(i => out[i].at !== "none" && out[i].m !== null).sort((i, j) => legs[j].length_m % 1 - legs[i].length_m % 1);
    let left = Math.round(view.length_m) - seen.reduce((n, i) => n + out[i].m, 0);
    for (let k = 0; seen.length && left > 0; k++, left--) out[seen[k % seen.length]].m++;
    return out;
  }
  let drawn = [], timer = 0;
  function clear() {
    cancelAnimationFrame(timer);
    for (const g of drawn) for (const x of g.both) scene.primitives.remove(x.prim);
    drawn = [];
  }
  function points(p) {
    const v = Cesium.Cartesian3.fromDegreesArrayHeights(p), out = [v[0]];
    for (let i = 1; i < v.length; i++) {
      const n = Math.max(1, Math.ceil(Cesium.Cartesian3.distance(v[i - 1], v[i]) / 6));
      for (let k = 1; k <= n; k++) out.push(Cesium.Cartesian3.lerp(v[i - 1], v[i], k / n, new Cesium.Cartesian3()));
    }
    return out.filter((q, i) => !i || !Cesium.Cartesian3.equalsEpsilon(q, out[i - 1], 0, 0.01));
  }
  function draw(plan, still) {
    clear();
    plan.legs.forEach((leg, i) => {
      const pts = points(leg.parts.flat());
      if (pts.length < 2) return;
      const line = (mat, func, weight) => ({ mat, prim: scene.primitives.add(new Cesium.Primitive({ asynchronous: false,
        geometryInstances: Array.from({ length: weight }, () => new Cesium.GeometryInstance({ id: { askLeg: i }, geometry: new Cesium.PolylineGeometry({ positions: pts, width: 24 * thin(),
          arcType: Cesium.ArcType.NONE, vertexFormat: Cesium.PolylineMaterialAppearance.VERTEX_FORMAT }) })),
        appearance: new Cesium.PolylineMaterialAppearance({ material: mat, translucent: true, renderState: { depthTest: { enabled: true, func }, depthMask: false, blending: Cesium.BlendingState.ALPHA_BLEND } }) })) });
      const seen = line(material(0), Cesium.DepthFunction.LESS_OR_EQUAL, 6), under = line(material(1), Cesium.DepthFunction.GREATER, 60);
      drawn[i] = { seen, both: [seen, under], leg, n: pts.length, pts, sphere: Cesium.BoundingSphere.fromPoints(pts) };
    });
    levels();
    const all = drawn.filter(Boolean), total = all.reduce((s, g) => s + g.n, 0), t0 = performance.now(), ms = Math.min(2600, 900 + total * 6);
    const step = () => {
      let at = still ? total : total * Math.min(1, (performance.now() - t0) / ms), done = at >= total;
      for (const g of all) { const f = Math.max(0, Math.min(1, at / g.n)); for (const x of g.both) x.mat.uniforms.limit = f >= 1 ? 2 : f; at -= g.n; }
      scene.requestRender();
      if (!done) timer = requestAnimationFrame(step);
    };
    step();
  }
  function levels() {
    for (const g of drawn) if (g) g.seen.mat.uniforms.hidden = g.leg.level === "out" || visibleLevels.has(g.leg.level) || visibleLevels.has(g.leg.to) ? 0 : 1;
    scene.requestRender();
  }
  function hot(i) {
    drawn.forEach((g, k) => { if (g) for (const x of g.both) x.mat.uniforms.hot = k === i ? 1 : 0; });
    scene.requestRender();
  }
  return { load, steps, draw, clear, levels, hot, points: () => drawn.filter(Boolean).flatMap(g => g.pts), spheres: i => i === undefined ? drawn.filter(Boolean).map(g => g.sphere) : drawn[i] ? [drawn[i].sphere] : [] };
})();
