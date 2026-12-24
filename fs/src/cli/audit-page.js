// The audit page's script (audit.ts): its dialogs are in frames, which post it what's chosen in them
(function () {
  const studios = [...document.querySelectorAll(".studio")];
  const parts = JSON.parse(document.getElementById("parts-data").textContent);
  const file = document.querySelector("main").dataset.file;
  // Each studio's part shown, and the values chosen in its dialog
  const shown = new Map(), values = new Map();

  const filter = document.querySelector(".table-filter");
  filter?.addEventListener("input", () => {
    const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean);
    for (const row of document.querySelectorAll(".lookup tbody tr")) {
      row.classList.toggle("hidden", !words.every((word) => row.dataset.text.includes(word)));
    }
  });

  const tabs = [...document.querySelectorAll(".studios button")];
  tabs.forEach((tab, index) => tab.addEventListener("click", () => {
    tabs.forEach((each, i) => each.setAttribute("aria-pressed", String(i === index)));
    studios.forEach((studio, i) => { studio.hidden = i !== index; });
    toApp({ type: "show", target: studios[index].dataset.target });
  }));

  // The part built with a panel's choices: every input it was built with agrees
  function builtWith(target, values) {
    return parts.find((part) => part.target === target && Object.entries(part.configuration).every(([id, option]) => values[id] === option));
  }

  function show(studio, part, view) {
    const stage = studio.querySelector(".stage"), image = stage.querySelector("img"), status = stage.querySelector(".status");
    shown.set(studio, part);
    stage.classList.remove("stale");
    status.hidden = !part.status;
    status.textContent = part.status?.message ?? "";
    status.dataset.type = part.status?.type ?? "";
    const buttons = [...studio.querySelectorAll(".views button")];
    const name = view || buttons.find((button) => button.getAttribute("aria-pressed") === "true").dataset.view;
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === name)));
    image.hidden = !part.pictures[name];
    if (part.pictures[name]) image.src = part.pictures[name];
    showFacts(studio.querySelector(".facts"), part);
  }

  function element(tag, text) {
    const made = document.createElement(tag);
    made.textContent = text;
    return made;
  }

  function showFacts(box, part) {
    const list = document.createElement("dl");
    for (const [label, value, link] of part.facts) {
      const detail = element("dd", link ? "" : value);
      if (link) detail.append(Object.assign(element("a", value), { href: link, target: "_blank", rel: "noopener" }));
      list.append(element("dt", label), detail);
    }
    box.replaceChildren(element("h2", part.name), list);
    box.classList.remove("stale");
  }

  // What to say in chat, for a page that can't save what's chosen
  function request(target, values) {
    return `Build ${target} with ${Object.entries(values).map(([id, value]) => `${id}=${value}`).join(", ")}`;
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Where a page can't write to the clipboard, the text is there to copy by hand
      return false;
    }
  }

  for (const studio of studios) {
    const target = studio.dataset.target;
    const first = parts.find((part) => part.target === target);
    if (!first) continue;
    show(studio, first);
    studio.querySelectorAll(".views button").forEach((button) => button.addEventListener("click", () => show(studio, shown.get(studio), button.dataset.view)));
    const ask = studio.querySelector(".request button");
    ask.addEventListener("click", async () => {
      const text = request(target, values.get(studio));
      studio.querySelector(".request span").textContent = (await copy(text)) ? "Copied. Paste it to Claude." : text;
    });
  }

  // Saves what's chosen, for Claude to read, where the page has a database (a published Artifact which declares one)
  let db = null;
  const unsaved = new Map();
  let saving = false;
  async function save() {
    if (!db || saving) return;
    saving = true;
    while (unsaved.size) {
      const [target, set] = unsaved.entries().next().value;
      unsaved.delete(target);
      try {
        await db.doc("choices/" + target.replace(/[^\w.-]+/g, "-")).set({ file, target, values: set, at: new Date().toISOString() });
      } catch {
        // Not allowed to save (someone else's page, say): back to copying
        db = null;
        break;
      }
    }
    saving = false;
    studios.forEach(note);
  }

  function note(studio) {
    const box = studio.querySelector(".request");
    if (!box) return;
    box.querySelector("span").textContent = db ? "Not built yet. Ask Claude to build it." : "Not built yet.";
    box.querySelector("button").hidden = !!db;
  }

  window.claude?.use?.("db").then((found) => { db = found; studios.forEach(note); save(); }, () => {});

  let timer;
  function saveSoon(target, set) {
    clearTimeout(timer);
    unsaved.set(target, set);
    timer = setTimeout(save, 500);
  }

  function chosen(studio, set) {
    const target = studio.dataset.target;
    values.set(studio, set);
    saveSoon(target, set);
    if (!shown.has(studio)) return;
    const part = builtWith(target, set);
    studio.querySelector(".request").hidden = !!part;
    if (part) show(studio, part);
    else {
      studio.querySelector(".stage").classList.add("stale");
      studio.querySelector(".facts").classList.add("stale");
      note(studio);
    }
  }

  window.addEventListener("message", (event) => {
    const studio = studios.find((each) => each.querySelector(".dialog-frame").contentWindow === event.source);
    if (!studio || !event.data) return;
    if (event.data.fsAuditHeight) studio.querySelector(".dialog-frame").style.height = Math.max(160, event.data.fsAuditHeight) + "px";
    if (event.data.fsChosen) chosen(studio, event.data.fsChosen);
  });
  for (const studio of studios) studio.querySelector(".dialog-frame").contentWindow.postMessage({ fsMeasure: true }, "*");

  // The app's insert menu, in a frame of its own: it builds whatever is chosen in it (see app-preview.ts)
  const bench = document.querySelector(".bench"), appData = document.getElementById("app-data");
  let appFrame = null;
  const target = () => studios.find((studio) => !studio.hidden).dataset.target;

  function toApp(message) {
    appFrame?.contentWindow.postMessage({ fsPreview: message }, "*");
  }

  async function unpack(packed) {
    const bytes = Uint8Array.from(atob(packed), (letter) => letter.charCodeAt(0));
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  }

  async function startApp() {
    const { page, data, kernel } = JSON.parse(appData.textContent);
    const [html, json, bytes] = await Promise.all([page, data, kernel].map(unpack));
    const text = (each) => new TextDecoder().decode(each);
    const isDark = getComputedStyle(document.documentElement).colorScheme === "dark";
    const facts = document.querySelector(".app .facts");
    window.addEventListener("message", (event) => {
      const message = event.source === appFrame?.contentWindow && event.data?.fsPreview;
      if (!message) return;
      if (message.type === "ready") toApp({ type: "start", data: JSON.parse(text(json)), kernel: bytes, target: target(), isDark });
      if (message.type === "chosen") saveSoon(message.target, message.values);
      if (message.type === "part" && message.target === target()) {
        if (message.part) showFacts(facts, message.part);
        else facts.classList.add("stale");
      }
    });
    appFrame = Object.assign(document.createElement("iframe"), { className: "app-frame", title: "In the app", srcdoc: text(html) });
    document.querySelector(".app-stage").replaceChildren(appFrame);
  }

  function setMode(mode) {
    bench.classList.toggle("in-app", mode === "app");
    document.querySelectorAll(".modes button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.mode === mode)));
  }

  if (appData) {
    document.querySelectorAll(".modes button").forEach((button) => button.addEventListener("click", () => setMode(button.dataset.mode)));
    startApp().catch((error) => {
      document.querySelector(".app-note").textContent = `This browser can’t show the app’s insert menu: ${error.message}`;
    });
  }
})();
