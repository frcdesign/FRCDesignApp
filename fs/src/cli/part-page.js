// The parts viewer's script (part-page.ts), run after three.js and its OrbitControls load
(function () {
  const $ = (id) => document.getElementById(id);
  const state = { index: -1, edges: true, mates: true, selected: -1, hovered: -1, data: null, view: "iso" };
  const stage = $("stage"), status = $("status");
  const fail = (message) => { status.hidden = false; status.textContent = message; };
  if (!window.THREE || !THREE.OrbitControls) { fail("three.js didn't load."); return; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  // The view cube draws over the part, so each frame clears once
  renderer.autoClear = false;
  stage.insertBefore(renderer.domElement, stage.firstChild);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100);
  camera.up.set(0, 0, 1);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.14;
  // Lit as Onshape lights a part: mostly from the viewer, a little above, so the faces toward you are brightest
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8c96a3, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 0.72);
  key.position.set(0.3, 0.6, 0);
  const fill = new THREE.DirectionalLight(0xffffff, 0.18);
  fill.position.set(-0.8, -0.5, 0);
  for (const light of [key, fill]) { light.target.position.set(0, 0, -1); camera.add(light, light.target); }
  scene.add(camera);
  let part = null, edges = null, mates = null, glyphs = [], size = 1, center = new THREE.Vector3();
  const ray = new THREE.Raycaster();

  const bytes = (b64) => { const s = atob(b64); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
  const floats = (b64) => new Float32Array(bytes(b64));
  const ints = (b64) => new Uint32Array(bytes(b64));

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    const aspect = w / Math.max(h, 1), half = size * 0.6;
    camera.left = -half * aspect; camera.right = half * aspect; camera.top = half; camera.bottom = -half;
    camera.near = -size * 50; camera.far = size * 50;
    camera.updateProjectionMatrix();
  }

  // A mate connector as Onshape draws one: a circle in its XY plane, filled, and a dot at its origin; selected, its
  // triad (X red, Y green, Z blue). Drawn over the part, the same size on screen at any zoom.
  const MATE_PX = 13;
  const INK = 0x343a40, HOVER = 0xf76707, SELECTED = 0x228be6;
  const AXES = [[[1, 0, 0], 0xe03131], [[0, 1, 0], 0x2f9e44], [[0, 0, 1], 0x1c7ed6]];
  function glyph(mc) {
    const g = new THREE.Group();
    const x = new THREE.Vector3(...mc.xAxis).normalize(), z = new THREE.Vector3(...mc.zAxis).normalize();
    const y = z.clone().cross(x);
    g.matrixAutoUpdate = false;
    g.userData = { origin: new THREE.Vector3(...mc.origin), basis: new THREE.Matrix4().makeBasis(x, y, z) };
    const flat = (geometry, color, opacity, order) => {
      const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, side: THREE.DoubleSide }));
      m.renderOrder = order;
      g.add(m);
      return m;
    };
    g.userData.disc = flat(new THREE.CircleGeometry(1, 40), 0xffffff, 0.82, 10);
    g.userData.ring = flat(new THREE.RingGeometry(0.8, 1, 40), INK, 1, 11);
    g.userData.dot = flat(new THREE.CircleGeometry(0.26, 20), INK, 1, 11);
    const triad = new THREE.Group();
    for (const [dir, color] of AXES) {
      const arrow = new THREE.ArrowHelper(new THREE.Vector3(...dir), new THREE.Vector3(), 3.4, color, 0.9, 0.5);
      arrow.traverse((m) => { if (m.material) { m.material.depthTest = false; m.material.transparent = true; } m.renderOrder = 12; });
      triad.add(arrow);
    }
    triad.visible = false;
    g.userData.triad = triad;
    g.add(triad);
    return g;
  }

  function placeGlyphs() {
    const world = (camera.top - camera.bottom) / camera.zoom / Math.max(stage.clientHeight, 1);
    const s = MATE_PX * world;
    for (const g of glyphs) {
      g.matrix.copy(g.userData.basis).scale(new THREE.Vector3(s, s, s)).setPosition(g.userData.origin);
      g.matrixWorldNeedsUpdate = true;
    }
  }

  // Selected, a connector is blue and shows its triad; under the pointer, orange, as Onshape highlights what it would pick
  function paintGlyphs() {
    glyphs.forEach((g, j) => {
      const on = j === state.selected;
      g.userData.triad.visible = on;
      const color = on ? SELECTED : j === state.hovered ? HOVER : INK;
      g.userData.ring.material.color.setHex(color);
      g.userData.dot.material.color.setHex(color);
    });
  }

  function select(i) {
    state.selected = state.selected === i ? -1 : i;
    paintGlyphs();
    document.querySelectorAll(".mate").forEach((b, j) => b.setAttribute("aria-pressed", String(j === state.selected)));
  }

  // Draws a cosmetic thread on its face (THREAD_SHADER, from cosmetic-thread.ts)
  function threaded(material, thread) {
    const vector = (v) => ({ value: new THREE.Vector3(...v) });
    const uniforms = { threadOrigin: vector(thread.origin), threadAxis: vector(thread.axis), threadXAxis: vector(thread.xAxis),
      threadPitch: { value: thread.pitch }, threadDepth: { value: thread.depth } };
    const after = (source, parts) => Object.entries(parts).reduce((code, [name, part]) => code.replace(`#include <${name}>`, (line) => `${line}\n${part}`), source);
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = after(shader.vertexShader, THREAD_SHADER.vertex);
      shader.fragmentShader = after(shader.fragmentShader, THREAD_SHADER.fragment);
    };
    return material;
  }

  function show(index) {
    const entries = state.data.parts;
    index = (index + entries.length) % entries.length;
    state.index = index;
    state.selected = -1;
    state.hovered = -1;
    notice(null);
    const entry = entries[index];
    document.querySelectorAll(".item").forEach((b) => b.setAttribute("aria-current", String(Number(b.dataset.index) === index)));
    const current = document.querySelector(`.item[data-index="${index}"]`);
    // Scrolled into the list's view (not with scrollIntoView, which scrolls the page, and a page around its frame)
    if (current) {
      const items = $("items"), box = items.getBoundingClientRect(), at = current.getBoundingClientRect();
      if (at.top < box.top) items.scrollTop -= box.top - at.top;
      else if (at.bottom > box.bottom) items.scrollTop += at.bottom - box.bottom;
    }
    $("step").textContent = `${index + 1} / ${entries.length}`;
    if (part) { scene.remove(part); part.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    part = new THREE.Group();
    const mesh = entry.mesh;
    for (const p of mesh.primitives) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(floats(p.positions), 3));
      geometry.setAttribute("normal", new THREE.BufferAttribute(floats(p.normals), 3));
      geometry.setIndex(new THREE.BufferAttribute(ints(p.indices), 1));
      const color = new THREE.Color().setRGB(p.color[0], p.color[1], p.color[2]).convertSRGBToLinear();
      const shine = mesh.metallic ? { specular: 0x5c5c5c, shininess: 48 } : { specular: 0x262626, shininess: 30 };
      const material = new THREE.MeshPhongMaterial({ color, ...shine,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide });
      part.add(new THREE.Mesh(geometry, p.thread ? threaded(material, p.thread) : material));
    }
    // What the feature's error, warning or info highlights: over the part, errors last. Each color's faces are measured on
    // their own first, so only its nearest surface is blended, as raster.ts does, and what's under it still shows.
    const highlights = mesh.highlights || { primitives: [], lines: [] };
    const over = (color) => ({ color: new THREE.Color().setRGB(color[0], color[1], color[2]).convertSRGBToLinear(), transparent: true });
    [...highlights.primitives].sort((a, b) => a.color[3] - b.color[3]).forEach((p, i) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(floats(p.positions), 3));
      geometry.setAttribute("normal", new THREE.BufferAttribute(floats(p.normals), 3));
      geometry.setIndex(new THREE.BufferAttribute(ints(p.indices), 1));
      const depth = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide }));
      depth.renderOrder = 1 + i;
      depth.onBeforeRender = (renderer) => {
        // WebGL clears no depth while writing it is off, as the last faces left it
        renderer.state.buffers.depth.setMask(true);
        renderer.clearDepth();
      };
      const faces = new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({ ...over(p.color), opacity: p.color[3], depthWrite: false, side: THREE.DoubleSide }));
      faces.renderOrder = 1.5 + i;
      part.add(depth, faces);
    });
    for (const line of highlights.lines) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(floats(line.edges), 3));
      const drawn = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ ...over(line.color), depthTest: false }));
      drawn.renderOrder = 1 + highlights.primitives.length + line.color[3];
      part.add(drawn);
    }
    edges = new THREE.Group();
    if (mesh.edges) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(floats(mesh.edges), 3));
      edges.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0x101010 })));
    }
    part.add(edges);
    mates = new THREE.Group();
    glyphs = mesh.mateConnectors.map(glyph);
    glyphs.forEach((g) => mates.add(g));
    part.add(mates);
    edges.visible = state.edges;
    mates.visible = state.mates;
    scene.add(part);
    const lo = new THREE.Vector3(...mesh.bounds[0]), hi = new THREE.Vector3(...mesh.bounds[1]);
    size = hi.clone().sub(lo).length() || 0.01;
    center = lo.clone().add(hi).multiplyScalar(0.5);
    controls.target.copy(center);
    view(state.view, { fit: true });
    sheet(entry);
    store.set("fs-render-config", entry.key);
  }

  // Where the camera looks from, Z up, as Onshape names its views: Front looks along +Y
  const VIEWS = {
    iso: [1, -1, 0.85], top: [0, -0.0001, 1], bottom: [0, 0.0001, -1],
    front: [0, -1, 0], back: [0, 1, 0], right: [1, 0, 0], left: [-1, 0, 0]
  };
  let turn = null;
  // Turns to a view: at once and fitted, for a new part or Home; otherwise swung round over a quarter second
  function view(name, options = {}) {
    state.view = name;
    const to = new THREE.Vector3(...VIEWS[name]).normalize();
    if (options.fit) {
      turn = null;
      camera.position.copy(controls.target).addScaledVector(to, size * 3);
      camera.zoom = 1;
      camera.lookAt(controls.target);
      controls.update();
      resize();
      return;
    }
    const from = camera.position.clone().sub(controls.target).normalize();
    turn = { from, rotation: new THREE.Quaternion().setFromUnitVectors(from, to), start: performance.now() };
  }

  function swing(now) {
    if (!turn) return;
    const t = Math.min(1, (now - turn.start) / 250), ease = 1 - (1 - t) ** 3;
    const d = turn.from.clone().applyQuaternion(new THREE.Quaternion().slerp(turn.rotation, ease));
    camera.position.copy(controls.target).addScaledVector(d, size * 3);
    camera.lookAt(controls.target);
    if (t === 1) turn = null;
  }

  // The view cube, top right, as Onshape's: a face turns the view to it, and its triad sits at the near bottom corner
  const CUBE_PX = 88, CUBE_MARGIN = 12;
  const cubeScene = new THREE.Scene();
  const cubeCamera = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0.1, 10);
  cubeCamera.up.set(0, 0, 1);
  // BoxGeometry's faces, in its order, built Y up and turned to stand Z up: +X, -X, +Z, -Z, -Y, +Y
  const CUBE_FACES = [["right", "Right"], ["left", "Left"], ["top", "Top"], ["bottom", "Bottom"], ["front", "Front"], ["back", "Back"]];
  function faceTexture(label) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const g = canvas.getContext("2d");
    g.fillStyle = "#f1f3f5";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#343a40";
    g.font = `600 30px ${getComputedStyle(document.body).fontFamily}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, 64, 66);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 4;
    return texture;
  }
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 1.45),
    CUBE_FACES.map(([, label]) => new THREE.MeshBasicMaterial({ map: faceTexture(label) })));
  cube.rotation.x = Math.PI / 2;
  cube.add(new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry), new THREE.LineBasicMaterial({ color: 0x868e96 })));
  cubeScene.add(cube);
  for (const [dir, color] of AXES) {
    cubeScene.add(new THREE.ArrowHelper(new THREE.Vector3(...dir), new THREE.Vector3(-0.725, -0.725, -0.725), 1.85, color, 0.28, 0.16));
  }
  let cubeHover = -1;
  function paintCube() {
    cube.material.forEach((m, i) => m.color.setHex(i === cubeHover ? 0xa5d8ff : 0xffffff));
  }

  // The cube's face under a point on the canvas, or -1
  function cubeFaceAt(cx, cy) {
    const w = stage.clientWidth, left = w - CUBE_MARGIN - CUBE_PX;
    if (cx < left || cx > left + CUBE_PX || cy < CUBE_MARGIN || cy > CUBE_MARGIN + CUBE_PX) return -1;
    ray.setFromCamera({ x: ((cx - left) / CUBE_PX) * 2 - 1, y: -((cy - CUBE_MARGIN) / CUBE_PX) * 2 + 1 }, cubeCamera);
    const hit = ray.intersectObject(cube, false)[0];
    return hit ? hit.face.materialIndex : -1;
  }

  // The mate connector under a point on the canvas, or -1
  function glyphAt(cx, cy) {
    if (!state.mates || !glyphs.length) return -1;
    ray.setFromCamera({ x: (cx / stage.clientWidth) * 2 - 1, y: -(cy / stage.clientHeight) * 2 + 1 }, camera);
    const hit = ray.intersectObjects(glyphs.map((g) => g.userData.disc))[0];
    return hit ? glyphs.findIndex((g) => g.userData.disc === hit.object) : -1;
  }

  function draw() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.clear();
    renderer.setViewport(0, 0, w, h);
    renderer.render(scene, camera);
    renderer.clearDepth();
    const d = camera.position.clone().sub(controls.target).normalize();
    cubeCamera.position.copy(d).multiplyScalar(4);
    cubeCamera.quaternion.copy(camera.quaternion);
    renderer.setScissorTest(true);
    renderer.setScissor(w - CUBE_MARGIN - CUBE_PX, h - CUBE_MARGIN - CUBE_PX, CUBE_PX, CUBE_PX);
    renderer.setViewport(w - CUBE_MARGIN - CUBE_PX, h - CUBE_MARGIN - CUBE_PX, CUBE_PX, CUBE_PX);
    renderer.render(cubeScene, cubeCamera);
    renderer.setScissorTest(false);
  }

  const mm = (m) => { const v = m * 1000; return (Math.abs(v) < 10 ? v.toFixed(2) : v.toFixed(1)).replace(/\.?0+$/, "") + " mm"; };
  const inch = (m) => (m / 0.0254).toFixed(3) + " in";

  function sheet(entry) {
    const p = entry.metadata.parts[0] || {};
    const b = entry.metadata.bounds.size;
    const rows = [];
    const row = (label, value) => { if (value) rows.push(`<dt>${label}</dt><dd>${value}</dd>`); };
    const link = p.description && /^https?:/.test(p.description) ? p.description : null;
    row("Vendor", p.vendor && esc(p.vendor));
    row("Part number", p.partNumber && (link ? `<a class="mono" href="${esc(link)}" target="_blank" rel="noopener">${esc(p.partNumber)} &#8599;</a>` : `<span class="mono">${esc(p.partNumber)}</span>`));
    if (!p.partNumber && link) row("Link", `<a href="${esc(link)}" target="_blank" rel="noopener">${esc(link.replace(/^https?:\/\/(www\.)?/, ""))}</a>`);
    row("Material", p.material && esc(p.material));
    row("Appearance", p.appearance && [p.appearance, ...(p.faceAppearances || [])].map((c) => `<span class="swatch" style="background:${esc(c)}"></span>`).join("") + `<span class="mono">${esc(p.appearance)}</span>`);
    row("Mass", p.mass != null && `${(p.mass * 1000).toFixed(2)} g <span class="alt">${(p.mass / 0.45359237 * 16).toFixed(3)} oz</span>`);
    row("Size", `${b.map(mm).join(" × ")}<br><span class="alt">${b.map(inch).join(" × ")}</span>`);
    row("Volume", p.volume != null && `${(p.volume * 1e9).toFixed(1)} mm³`);
    row("Threads", (p.threads || []).map((t) => `${esc(t.size)} <span class="alt">${t.external ? "external" : "internal"}${t.through ? ", through" : t.depth ? `, ${mm(t.depth)} deep` : ""}</span>`).join("<br>"));
    const chips = entry.choices.map(([k, v]) => `<span class="chip"><b>${esc(k)}</b>${esc(v)}</span>`).join("");
    const mcs = entry.metadata.mateConnectors;
    const mateList = mcs.length ? `<p class="section">Mate connectors</p><div class="mates">${mcs.map((m, i) =>
      `<button class="mate" type="button" data-mate="${i}" aria-pressed="false"><span class="glyph"></span><span class="mono">${esc(m.id)}</span><span class="where">z ${mm(m.origin[2])}</span></button>`).join("")}</div>
      <div class="axes"><span><i style="background:var(--x)"></i>X</span><span><i style="background:var(--y)"></i>Y</span><span><i style="background:var(--z)"></i>Z</span></div>` : "";
    const said = entry.mesh.status;
    const message = said ? `<p class="said ${esc(said.type.toLowerCase())}">${esc(said.message)}</p>` : "";
    $("sheet").innerHTML = `<div><p class="studio">${esc(entry.studio)}</p><h2>${esc(p.name || entry.label)}</h2></div>` + message
      + (chips ? `<div class="chips">${chips}</div>` : "") + `<dl>${rows.join("")}</dl>` + mateList;
    document.querySelectorAll(".mate").forEach((button) => button.addEventListener("click", () => {
      if (!state.mates) setToggle("mates", true);
      select(Number(button.dataset.mate));
    }));
  }

  function list(filter) {
    const entries = state.data.parts, words = filter.toLowerCase().split(/\s+/).filter(Boolean);
    const groups = new Map();
    entries.forEach((entry, i) => {
      const name = (entry.metadata.parts[0] && entry.metadata.parts[0].name) || entry.label;
      const text = `${name} ${entry.label} ${entry.studio} ${entry.choices.map((c) => c.join(" ")).join(" ")}`.toLowerCase();
      if (words.every((w) => text.includes(w))) {
        if (!groups.has(entry.studio)) groups.set(entry.studio, []);
        groups.get(entry.studio).push(`<button class="item" type="button" data-index="${i}" aria-current="${i === state.index}"><span class="name">${esc(name)}</span><span class="key">${esc(entry.label)}</span></button>`);
      }
    });
    const many = groups.size > 1;
    $("items").innerHTML = groups.size ? [...groups].map(([studio, items]) => (many ? `<div class="group">${esc(studio)}</div>` : "") + items.join("")).join("")
      : `<div class="empty">Nothing matches.</div>`;
  }

  function setToggle(name, on) {
    state[name] = on;
    $(name).setAttribute("aria-pressed", String(on));
    if (name === "edges" && edges) edges.visible = on;
    if (name === "mates" && mates) mates.visible = on;
    store.set("fs-render-" + name, on ? "1" : "0");
  }

  // Shows `data`'s parts (again, when a host sends new ones): the one shown before, if it's still there
  function load(data, key) {
    state.data = data;
    const n = data.parts.length;
    $("count").textContent = n;
    $("search").hidden = n < 8;
    $("app").classList.toggle("single", n < 2);
    list($("search").value || "");
    notice(null);
    if (!n) { fail(data.status || "No parts."); return; }
    const i = data.parts.findIndex((p) => p.key === (key || store.get("fs-render-config")));
    status.hidden = true;
    show(i >= 0 ? i : 0);
  }

  // A note over the viewer: why what's asked for isn't the part shown (dimmed meanwhile)
  function notice(html) {
    $("notice").hidden = !html;
    $("notice").innerHTML = html || "";
    stage.classList.toggle("stale", !!html);
  }

  // The configuration a configuration panel chose (every input's value): the part built for it, or a note saying
  // how to build it. The best match is the one agreeing on the most inputs, all its own.
  function showConfiguration(target, values) {
    if (!state.data) return;
    let best = -1, most = -1;
    state.data.parts.forEach((entry, i) => {
      if (entry.target !== target || !entry.configuration) return;
      const keys = Object.keys(entry.configuration);
      if (keys.every((k) => values[k] === entry.configuration[k]) && keys.length > most) { best = i; most = keys.length; }
    });
    if (best >= 0) { show(best); return; }
    const sets = Object.entries(values).map(([k, v]) => `--set ${k}=${v}`).join(" ");
    notice(`This configuration wasn't built for this page. To see it: <code>npm run fs -- render ${esc(target)} ${esc(sets)}</code>`);
  }

  window.addEventListener("message", (event) => {
    const message = event.data || {};
    if (message.fsShow) showConfiguration(message.fsShow.target, message.fsShow.values);
    if (message.fsParts) load(message.fsParts, message.fsParts.show);
    if (message.fsStatus !== undefined) notice(message.fsStatus ? esc(message.fsStatus) : null);
  });

  function start(data) {
    $("search").addEventListener("input", (e) => list(e.target.value));
    $("items").addEventListener("click", (e) => { const b = e.target.closest(".item"); if (b) show(Number(b.dataset.index)); });
    for (const name of ["edges", "mates"]) if (store.get("fs-render-" + name) === "0") setToggle(name, false);
    load(data);
    (function loop(now) { swing(now || performance.now()); controls.update(); placeGlyphs(); draw(); requestAnimationFrame(loop); })();
  }

  for (const name of ["edges", "mates"]) $(name).addEventListener("click", () => setToggle(name, !state[name]));
  $("home").addEventListener("click", () => { controls.target.copy(center); view("iso", { fit: true }); });
  $("prev").addEventListener("click", () => { if (state.data && state.data.parts.length) show(state.index - 1); });
  $("next").addEventListener("click", () => { if (state.data && state.data.parts.length) show(state.index + 1); });
  document.addEventListener("keydown", (e) => {
    if (!state.data || !state.data.parts.length || e.target.closest("input")) return;
    if (e.key === "ArrowDown" || e.key === "j") { show(state.index + 1); e.preventDefault(); }
    if (e.key === "ArrowUp" || e.key === "k") { show(state.index - 1); e.preventDefault(); }
  });
  // A tap on the view cube turns to its face; on a mate connector, selects it; elsewhere, clears the selection
  const down = { x: 0, y: 0 };
  const at = (e) => { const r = renderer.domElement.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  renderer.domElement.addEventListener("pointerdown", (e) => { down.x = e.clientX; down.y = e.clientY; });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    const face = cubeFaceAt(...at(e));
    if (face >= 0) { view(CUBE_FACES[face][0]); return; }
    const i = glyphAt(...at(e));
    if (i >= 0) select(i); else if (state.selected >= 0) select(state.selected);
  });
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (e.buttons) return;
    const face = cubeFaceAt(...at(e));
    const i = face >= 0 ? -1 : glyphAt(...at(e));
    if (face !== cubeHover) { cubeHover = face; paintCube(); }
    if (i !== state.hovered) { state.hovered = i; paintGlyphs(); }
    renderer.domElement.style.cursor = face >= 0 || i >= 0 ? "pointer" : "";
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    cubeHover = -1; state.hovered = -1; paintCube(); paintGlyphs();
  });
  new ResizeObserver(resize).observe(stage);

  const inline = $("parts-data");
  if (inline) start(JSON.parse(inline.textContent));
  else fetch("parts.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start).catch(() => fail("parts.json didn't load: publish it beside this page."));
})();
