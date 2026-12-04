// The parts viewer's script (part-page.ts), run after three.js and its OrbitControls load
(function () {
  const $ = (id) => document.getElementById(id);
  const state = { index: -1, edges: true, threads: true, mates: true, selected: -1, data: null, view: "iso" };
  const stage = $("stage"), status = $("status");
  const fail = (message) => { status.hidden = false; status.textContent = message; };
  if (!window.THREE || !THREE.OrbitControls) { fail("three.js didn't load."); return; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  stage.insertBefore(renderer.domElement, stage.firstChild);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100);
  camera.up.set(0, 0, 1);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.14;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7d8794, 0.8));
  const key = new THREE.DirectionalLight(0xffffff, 0.8);
  key.position.set(0.5, 1, 1.2);
  const fill = new THREE.DirectionalLight(0xffffff, 0.3);
  fill.position.set(-1, -0.3, 0.6);
  camera.add(key, fill);
  scene.add(camera);
  let part = null, edges = null, threads = null, mates = null, glyphs = [], size = 1;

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
    g.userData.ring = flat(new THREE.RingGeometry(0.8, 1, 40), 0x39414c, 1, 11);
    g.userData.dot = flat(new THREE.CircleGeometry(0.26, 20), 0x39414c, 1, 11);
    const triad = new THREE.Group();
    for (const [dir, color] of [[[1, 0, 0], 0xd6453d], [[0, 1, 0], 0x2f9e5b], [[0, 0, 1], 0x2563d9]]) {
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

  function select(i) {
    state.selected = state.selected === i ? -1 : i;
    glyphs.forEach((g, j) => {
      const on = j === state.selected;
      g.userData.triad.visible = on;
      const color = on ? 0x2563d9 : 0x39414c;
      g.userData.ring.material.color.setHex(color);
      g.userData.dot.material.color.setHex(color);
    });
    document.querySelectorAll(".mate").forEach((b, j) => b.setAttribute("aria-pressed", String(j === state.selected)));
  }

  function show(index) {
    const entries = state.data.parts;
    index = (index + entries.length) % entries.length;
    state.index = index;
    state.selected = -1;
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
      part.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, metalness: mesh.metallic * 0.8, roughness: 0.42,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide })));
    }
    edges = new THREE.Group();
    if (mesh.edges) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(floats(mesh.edges), 3));
      edges.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0x14181d })));
    }
    part.add(edges);
    threads = new THREE.Group();
    if (mesh.threads) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(floats(mesh.threads), 3));
      threads.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0x545961 })));
    }
    part.add(threads);
    mates = new THREE.Group();
    glyphs = mesh.mateConnectors.map(glyph);
    glyphs.forEach((g) => mates.add(g));
    part.add(mates);
    edges.visible = state.edges;
    threads.visible = state.threads;
    mates.visible = state.mates;
    scene.add(part);
    const lo = new THREE.Vector3(...mesh.bounds[0]), hi = new THREE.Vector3(...mesh.bounds[1]);
    size = hi.clone().sub(lo).length() || 0.01;
    controls.target.copy(lo.clone().add(hi).multiplyScalar(0.5));
    view(state.view);
    sheet(entry);
    store.set("fs-render-config", entry.key);
  }

  const VIEWS = { iso: [1, -1, 0.85], top: [0, -0.0001, 1], front: [0, -1, 0], right: [1, 0, 0] };
  function view(name) {
    state.view = name;
    document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === name)));
    const d = new THREE.Vector3(...VIEWS[name]).normalize().multiplyScalar(size * 3);
    camera.position.copy(controls.target).add(d);
    camera.zoom = 1;
    camera.lookAt(controls.target);
    controls.update();
    resize();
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
    $("sheet").innerHTML = `<div><p class="studio">${esc(entry.studio)}</p><h2>${esc(p.name || entry.label)}</h2></div>`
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
    if (name === "threads" && threads) threads.visible = on;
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
    for (const name of ["edges", "threads", "mates"]) if (store.get("fs-render-" + name) === "0") setToggle(name, false);
    load(data);
    (function loop() { controls.update(); placeGlyphs(); renderer.render(scene, camera); requestAnimationFrame(loop); })();
  }

  for (const name of ["edges", "threads", "mates"]) $(name).addEventListener("click", () => setToggle(name, !state[name]));
  document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => view(b.dataset.view)));
  $("prev").addEventListener("click", () => { if (state.data && state.data.parts.length) show(state.index - 1); });
  $("next").addEventListener("click", () => { if (state.data && state.data.parts.length) show(state.index + 1); });
  document.addEventListener("keydown", (e) => {
    if (!state.data || !state.data.parts.length || e.target.closest("input")) return;
    if (e.key === "ArrowDown" || e.key === "j") { show(state.index + 1); e.preventDefault(); }
    if (e.key === "ArrowUp" || e.key === "k") { show(state.index - 1); e.preventDefault(); }
  });
  // A tap on a mate connector selects it; a tap elsewhere clears it
  const ray = new THREE.Raycaster(), down = { x: 0, y: 0 };
  renderer.domElement.addEventListener("pointerdown", (e) => { down.x = e.clientX; down.y = e.clientY; });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5 || !state.mates || !glyphs.length) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera);
    const hit = ray.intersectObjects(glyphs.map((g) => g.userData.disc))[0];
    const i = hit ? glyphs.findIndex((g) => g.userData.disc === hit.object) : -1;
    if (i >= 0) select(i); else if (state.selected >= 0) select(state.selected);
  });
  new ResizeObserver(resize).observe(stage);

  const inline = $("parts-data");
  if (inline) start(JSON.parse(inline.textContent));
  else fetch("parts.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start).catch(() => fail("parts.json didn't load: publish it beside this page."));
})();
