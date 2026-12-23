
const dialog = document.getElementById("feature-dialog");
const list = dialog.querySelector("os-parameter-list-view");
const note = document.getElementById("fs-note");
// What's been set (as fs ui --set takes it), starting with what the page opens at (audit.ts's `frame`)
const settings = { ...OPEN_SETTINGS };

// The frame fits the dialog, and any open menu (which is fixed in place, so not in the page's height)
function reportHeight() {
  let bottom = dialog.getBoundingClientRect().bottom + window.scrollY;
  for (const menu of dialog.querySelectorAll(".os-select-dropdown.open")) {
    bottom = Math.max(bottom, menu.getBoundingClientRect().bottom + window.scrollY);
  }
  parent.postMessage({ fsAuditHeight: Math.ceil(bottom) + 12 }, "*");
}

const page = dialogPage(dialog, {
  // Setting a parameter to its default unsets it
  set(key, value) {
    const parameter = DIALOG.parameters[key];
    if (!parameter) {
      return;
    }
    if (value === parameter.default) {
      delete settings[key];
    } else {
      settings[key] = value;
    }
    note.hidden = true;
    draw();
    chosen();
  },
  note(text) {
    note.textContent = text;
    note.hidden = false;
  },
  toggled: {},
  resized: reportHeight,
});

function draw() {
  list.innerHTML = renderList({ ...settings }).html;
  page.drawn();
}

// Tells the page what's chosen: every input's value in a configuration panel, else what's been set
function chosen() {
  parent.postMessage({ fsChosen: typeof inputValues === "function" ? inputValues({ ...settings }) : { ...settings } }, "*");
}

draw();
window.addEventListener("load", reportHeight);
// Shown again, a frame that was hidden has a height to report
window.addEventListener("resize", reportHeight);
// The page asks once it's listening, which can be after this has loaded
window.addEventListener("message", (event) => { if (event.source === parent && event.data?.fsMeasure) reportHeight(); });
