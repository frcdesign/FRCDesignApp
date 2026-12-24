
const dialog = document.getElementById("feature-dialog");
const list = dialog.querySelector("os-parameter-list-view");
// What's been set (as fs ui --set takes it), starting with what the page opens at (audit.ts's `frame`)
const settings = { ...exampleItems(), ...OPEN_SETTINGS };

// Arrays start with two items, to see what's in them, though a new feature's are empty
function exampleItems() {
  const arrays = Object.entries(DIALOG.parameters).filter(([, parameter]) => parameter.kind === "array");
  return Object.fromEntries(arrays.map(([key]) => [key, "2"]));
}

// The position of the array item a setting is in, or undefined
function itemIndex(key, array) {
  return key.startsWith(array + ".") ? Number(key.slice(array.length + 1).split(".")[0]) : undefined;
}

function changed() {
  draw();
  chosen();
}

// The frame fits the dialog, and any open menu (which is fixed in place, so not in the page's height)
function reportHeight() {
  let bottom = dialog.getBoundingClientRect().bottom + window.scrollY;
  for (const menu of dialog.querySelectorAll(".os-select-dropdown.open")) {
    bottom = Math.max(bottom, menu.getBoundingClientRect().bottom + window.scrollY);
  }
  parent.postMessage({ fsAuditHeight: Math.ceil(bottom) + 12 }, "*");
}

const page = dialogPage(dialog, {
  // Setting a parameter to its default unsets it, but an array's length, whose example items would come back
  set(key, value) {
    const parameter = parameterOf(key);
    if (!parameter) {
      return;
    }
    if (parameter.kind === "array") {
      // Shrinking an array forgets its removed items' settings
      for (const each of Object.keys(settings).filter((each) => itemIndex(each, key) >= Number(value))) {
        delete settings[each];
      }
    }
    if (value === parameter.default && parameter.kind !== "array") {
      delete settings[key];
    } else {
      settings[key] = value;
    }
    changed();
  },
  // Removes an array's item, moving the settings of the items after it up
  remove(array, index) {
    const moved = Object.entries({ ...settings, [array]: String(Number(settings[array]) - 1) })
      .filter(([key]) => itemIndex(key, array) !== index)
      .map(([key, value]) => {
        const item = itemIndex(key, array);
        return [item > index ? `${array}.${item - 1}${key.slice(`${array}.${item}`.length)}` : key, value];
      });
    for (const key of Object.keys(settings)) {
      delete settings[key];
    }
    Object.assign(settings, Object.fromEntries(moved));
    changed();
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
