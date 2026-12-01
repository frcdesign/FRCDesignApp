
const dialog = document.getElementById("feature-dialog");
const list = dialog.querySelector("os-parameter-list-view");
const note = document.getElementById("fs-note");
// What's been set (as fs ui --set takes it)
const settings = {};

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

// A configuration panel tells the page every input's value, for the Parts section to show
function chosen() {
  if (typeof inputValues === "function") {
    parent.postMessage({ fsConfiguration: inputValues({ ...settings }) }, "*");
  }
}

draw();
window.addEventListener("load", reportHeight);
