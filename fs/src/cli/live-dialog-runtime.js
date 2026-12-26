
const U = { unknown: true };
const BUTTON_HINTS = new Set(%BUTTONS%);
const ITEM_TOKENS = %ITEM_TOKENS%;

function truthy(value) {
  if (value === undefined || value === null || value === false || value === 0 || value === "") {
    return false;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (typeof value === "object") {
    return Object.keys(value).length > 0;
  }
  return true;
}

function equal(a, b) {
  if (a === b) {
    return true;
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => key in b && equal(a[key], b[key]));
  }
  return false;
}

function text(value) {
  return typeof value === "number" ? String(Number(value.toPrecision(6))) : String(value);
}

function get(target, key) {
  if (target === U || key === U || target === null || typeof target !== "object") {
    return U;
  }
  if (Array.isArray(target)) {
    return typeof key === "number" && key >= 0 && key < target.length ? target[Math.floor(key)] : U;
  }
  return target[key];
}

function not(value) {
  return value === U ? U : !truthy(value);
}

function neg(value) {
  return typeof value === "number" ? -value : U;
}

function and(first, rest) {
  return first === U ? U : !truthy(first) ? false : rest();
}

function or(first, rest) {
  return first === U ? U : truthy(first) ? true : rest();
}

function tern(condition, then, otherwise) {
  return condition === U ? U : truthy(condition) ? then() : otherwise();
}

function op(operator, a, b) {
  if (a === U || b === U) {
    return U;
  }
  if (operator === "==") {
    return equal(a, b);
  }
  if (operator === "!=") {
    return !equal(a, b);
  }
  if (operator === "~") {
    return text(a) + text(b);
  }
  if (typeof a !== "number" || typeof b !== "number") {
    return U;
  }
  switch (operator) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/": return b ? a / b : U;
    case "%": return b ? a % b : U;
    case "^": return a ** b;
    case "<": return a < b;
    case ">": return a > b;
    case "<=": return a <= b;
    case ">=": return a >= b;
  }
  return U;
}

function all(statements) {
  let result = true;
  for (const statement of statements) {
    const held = statement();
    if (held === false) {
      return false;
    }
    if (held === U) {
      result = U;
    }
  }
  return result;
}

function held(condition, then, otherwise) {
  return condition === U ? U : truthy(condition) ? then() : otherwise();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#x27;", '"': "&quot;" })[c]);
}

// A lookup table parameter's levels, following its setting's choices, then defaults: each its node and choice
function lookupLevels(tree, path) {
  const choices = path ? path.split(" > ") : [];
  const levels = [];
  let node = tree;
  while (node) {
    const names = node.entries.map(([name]) => name);
    let choice = choices[levels.length] ?? node.default;
    if (!names.includes(choice)) {
      // Onshape's default without one: the first in key order, as FeatureScript maps are sorted
      choice = names.includes(node.default) ? node.default : [...names].sort()[0];
    }
    levels.push([node, choice]);
    node = node.entries[names.indexOf(choice)][1];
  }
  return levels;
}

let SETTINGS = {};

// A key's parameter: an array's items (`items.0.length`) share theirs (`items.#.length`)
function parameterOf(key) {
  return DIALOG.parameters[key.replace(/\.\d+\./, ".%ANY_ITEM%.")];
}

function setting(key) {
  if (key in SETTINGS) {
    return SETTINGS[key];
  }
  const parameter = parameterOf(key);
  const set = parameter.setBy ? setByValue(parameter.setBy) : undefined;
  return set === undefined || set === null ? parameter.default : set;
}

// A parameter's setting editing logic would set from its "Set By" function (see fs_cli.set_by.SetBy.tree): following
// the tree by the settings of the parameters it read, and for a lookup table, by its choice at the level a node names
function setByValue(node) {
  while (node && node.k !== undefined) {
    const parameter = DIALOG.parameters[node.k];
    let value = parameter ? setting(node.k) : undefined;
    if (parameter && parameter.kind === "lookup" && parameter.tree) {
      const levels = lookupLevels(parameter.tree, value);
      value = (levels.find(([level]) => level.name === node.l) ?? [])[1];
    }
    node = node.b[value];
  }
  return node ? node.v : undefined;
}

// A parameter's value, as conditions read it (as fs_cli.ui.DialogBuilder.declare sets the definition's)
function v(key) {
  const parameter = parameterOf(key);
  if (!parameter) {
    return undefined;
  }
  const value = setting(key);
  if (parameter.kind === "enum") {
    return parameter.enum + "." + value;
  }
  if (parameter.kind === "boolean") {
    return value === "true";
  }
  if (parameter.kind === "lookup" && parameter.tree) {
    return Object.fromEntries(lookupLevels(parameter.tree, value).map(([node, choice]) => [node.name, choice]));
  }
  return undefined;
}

// The parameters and groups shown, by walking the tree; `at` is an array's item's key, for the parameters in it
function shownItems(nodes, out, shown, at = (key) => key) {
  for (const node of nodes) {
    if (node.t === "p") {
      const key = at(node.k);
      if (parameterOf(key) && !shown.has(key)) {
        const item = { t: "p", k: key };
        shown.set(key, item);
        out.push(item);
      }
    } else if (node.t === "a") {
      const array = shown.get(node.k);
      if (array) {
        array.items = Array.from({ length: Number(setting(node.k)) }, (_, index) => {
          const children = [];
          shownItems(node.c, children, shown, (key) => key.replace(".%ANY_ITEM%.", `.${index}.`));
          return children;
        });
      }
    } else if (node.t === "g") {
      const children = [];
      out.push({ ...node, c: children });
      shownItems(node.c, children, shown, at);
    } else {
      let condition = CONDITIONS[node.c]((key) => v(at(key)));
      if (condition === U) {
        condition = true;
      }
      // A group driven by a parameter which is off (but shown) still shows its header, where it is: before what an
      // else branch shows
      if (!truthy(condition)) {
        for (const group of node.dg) {
          if (shown.has(group.drive)) {
            out.push({ ...group, c: [] });
          }
        }
      }
      shownItems(truthy(condition) ? node.a : node.b, out, shown, at);
    }
  }
}

// Laid out as fs_cli.ui.Renderer lays out a dialog
let focused = false;

function sprite(name, attributes) {
  return `<svg${attributes}><use href='#svg-icon-${name}'></use></svg>`;
}

function meta(item) {
  return parameterOf(item.k);
}

function hasHint(item, hint) {
  return meta(item).hints.includes(hint);
}

function isButton(item) {
  return meta(item).button;
}

function isCheckbox(item) {
  return meta(item).kind === "boolean" && !isButton(item);
}

function drivingParameters(items) {
  const driving = new Set(items.filter((item) => item.t === "g").map((group) => group.drive));
  const found = new Map();
  for (const item of items) {
    if (item.t === "p" && driving.has(meta(item).name)) {
      found.set(meta(item).name, item);
    }
  }
  return found;
}

function lookupHtml(item) {
  const parameter = meta(item);
  const levels = lookupLevels(parameter.tree, setting(item.k));
  const rows = levels.map(([node, choice], index) => {
    const above = levels.slice(0, index).map(([, chosen]) => chosen);
    const options = node.entries.map(([option]) =>
      `<div class='os-select-choices-row' data-set='${escapeHtml(item.k)}' data-value='${escapeHtml([...above, option].join(" > "))}'>${escapeHtml(option)}</div>`).join("");
    const select = `<div class='os-select-container os-select-bootstrap dropdown' data-parameter-id='${escapeHtml(node.label)}'>` +
      "<div class='os-select-match'><span class='btn btn-secondary form-control os-select-toggle' style='outline: 0;'>" +
      `<span class='os-select-match-text float-start'><span>${escapeHtml(choice)}</span></span><i class='caret float-end'></i>` +
      "</span></div><span class='os-spinner-small os-spinner-spinning ng-hide'></span>" +
      "<input type='search' class='form-control os-select-search ng-hide'>" +
      `<ul class='os-select-choices os-select-choices-content os-select-dropdown dropdown-menu ng-hide'><li class='os-select-choices-group'>${options}</li></ul>` +
      "<div class='os-select-no-choice'></div><os-select-single></os-select-single>" +
      "<input class='os-select-focusser os-select-offscreen' type='text' tabindex='-1'></div>";
    return "<tr class='os-param-lookup-table-selector-container'>" +
      `<td class='os-param-table-label'><span>${escapeHtml(node.label)}</span></td>` +
      `<td class='os-param-table-value'><div class='os-param-lookup-table-selector'>${select}</div></td></tr>`;
  });
  return "<os-lookup-table-parameter data-parameter-type='os-lookup-table-parameter'>" +
    `<table class='os-param-lookup-table' data-parameter-id='${parameter.attr}'><tbody>${rows.join("")}</tbody></table>` +
    "</os-lookup-table-parameter>";
}

function fill(html, values) {
  return Object.entries(values).reduce((filled, [name, value]) => filled.split(ITEM_TOKENS[name]).join(value), html);
}

// What an array's item's label shows for one of its parameters
function labelValue(item) {
  const parameter = meta(item);
  const value = setting(item.k);
  if (parameter.names) {
    return parameter.names[value] ?? value;
  }
  return parameter.kind === "boolean" || parameter.html.typed !== undefined ? value : "";
}

function arrayHtml(item) {
  const { html, template, itemName } = meta(item);
  const items = item.items ?? [];
  const entries = items.map((children, index) => {
    const values = new Map(children.filter((child) => child.t === "p").map((child) => [meta(child).name, labelValue(child)]));
    const label = (template ?? "").replace(/#(\w+)/g, (whole, name) => values.get(name) ?? whole).trim();
    return fill(html.item, { index, label: escapeHtml(label || `${itemName} ${index + 1}`), contents: itemsHtml(children) });
  });
  return fill(html.list, { next: items.length + 1, contents: entries.join("") });
}

function parameterHtml(item) {
  // An array's items share their parameters' HTML, which sets every item's
  const html = valueHtml(item);
  return item.k.includes(".") ? html.split(item.k.replace(/\.\d+\./, ".%ANY_ITEM%.")).join(item.k) : html;
}

function valueHtml(item) {
  const parameter = meta(item);
  const value = setting(item.k);
  if (parameter.kind === "array") {
    return arrayHtml(item);
  }
  if (parameter.kind === "lookup" && parameter.tree) {
    return lookupHtml(item);
  }
  if (parameter.kind === "query" || parameter.kind === "reference") {
    const html = focused ? parameter.html.plain : parameter.html.focus;
    focused = true;
    return html;
  }
  if (parameter.html.typed !== undefined) {
    return parameter.html.typed.split("%TOKEN%").join(escapeHtml(value));
  }
  return parameter.html[value] ?? parameter.html[parameter.default] ?? parameter.html.plain;
}

function listItem(item, following, inline) {
  const parameter = meta(item);
  const classes = ["os-parameter-list-item"];
  const kind = parameter.kind;
  const fillsBoth = ["query", "reference", "lookup", "array", "button"].includes(kind) ||
    (kind === "enum" && hasHint(item, "HORIZONTAL_ENUM"));
  if (inline) {
    // A button in a row of buttons
  } else if (isButton(item)) {
    classes.push("os-param-fits-in-right-column");
  } else if (hasHint(item, "DISPLAY_SHORT")) {
    classes.push("os-param-display-short");
  } else {
    const beside = following && isButton(following) && !hasHint(following, "FIRST_IN_ROW");
    if (!fillsBoth || beside) {
      classes.push("os-param-fill-first-column");
    }
    if (fillsBoth) {
      classes.push("os-param-fill-both-columns");
    }
  }
  if (["query", "reference", "array"].includes(kind)) {
    classes.push("os-param-requires-margin");
  }
  return `<div class='${classes.join(" ")}' data-parameter-id='${parameter.attr}'${parameter.tip}>${parameterHtml(item)}</div>`;
}

function parametersHtml(items) {
  const pieces = [];
  let index = 0;
  while (index < items.length) {
    const item = items[index];
    if (isButton(item) && hasHint(item, "FIRST_IN_ROW")) {
      let end = index + 1;
      while (end < items.length && isButton(items[end]) && !hasHint(items[end], "FIRST_IN_ROW")) {
        end += 1;
      }
      const buttons = items.slice(index, end).map((button) => listItem(button, null, true)).join("");
      pieces.push("<div class='os-parameter-list-item os-param-fill-both-columns os-param-button-row' " +
        `style='display: flex; align-items: center; gap: 6px'>${buttons}</div>`);
      index = end;
      continue;
    }
    pieces.push(listItem(item, index + 1 < items.length ? items[index + 1] : null, false));
    index += 1;
  }
  return pieces.join("");
}

function visible(item, driving) {
  return item.t === "g" || (!driving.has(meta(item).name) && !hasHint(item, "ALWAYS_HIDDEN"));
}

function groupHtml(group, drivingParameters) {
  const driving = group.drive === null ? undefined : drivingParameters.get(group.drive);
  const enabled = driving === undefined || setting(driving.k) === "true";
  const expanded = enabled && !group.collapsed;
  const expander = "<div class='node-expander-wrapper'>" +
    `<node-expander class='os-param-group-expander${enabled ? "" : " node-expander-disabled"}'${enabled ? " data-toggle" : ""}>` +
    `<div class='os-center-content'>${sprite("collapsed", ` class="os-svg-icon${expanded ? " expanded" : ""}"`)}</div>` +
    "</node-expander></div>";
  const name = driving === undefined
    ? `<span class='os-param-group-name'>${group.name}</span>`
    : `<div class='os-param-group-driving-parameter os-parameter-list-item' data-parameter-id='${meta(driving).attr}'${meta(driving).tip}>` +
      `${meta(driving).html[setting(driving.k)] ?? meta(driving).html[meta(driving).default]}</div>`;
  const nested = drivingParameters_(group.c);
  const rows = subgroupRows(group.c.filter((item) => visible(item, nested)), nested);
  return `<div class='os-param-group-collapsible-container' data-group='${group.attr}'>` +
    `<div class='os-param-group-header' data-driving-parameter-id='${driving === undefined ? "" : meta(driving).attr}'>` +
    `${expander}${name}</div>` +
    `<div class='os-param-group-collapsible-contents${expanded ? "" : " ng-hide"}'>${rows}</div></div>`;
}

const drivingParameters_ = drivingParameters;

function subgroupRows(items, drivingParameters) {
  const rows = [];
  for (const item of items) {
    const previous = rows.length ? rows[rows.length - 1][0] : null;
    if (item.t === "g" || previous === null || previous.t === "g") {
      rows.push([item]);
      continue;
    }
    const joinsCheckbox = isCheckbox(previous) && hasHint(item, "DISPLAY_SHORT") && !hasHint(item, "FIRST_IN_ROW");
    const beside = isButton(item) && !hasHint(item, "FIRST_IN_ROW");
    if (joinsCheckbox || beside || (!isCheckbox(item) && !isCheckbox(previous))) {
      rows[rows.length - 1].push(item);
    } else {
      rows.push([item]);
    }
  }
  return rows.map((row, index) =>
    "<div class='os-param-subgroup-row'>" +
    `<div class='os-param-group-indent ${index === rows.length - 1 ? "node-indent-line-end" : "node-indent-line"}'></div>` +
    "<os-parameter-group>" +
    (row[0].t === "g" ? groupHtml(row[0], drivingParameters) : parametersHtml(row)) +
    "</os-parameter-group></div>").join("");
}

function itemsHtml(items) {
  const parts = [];
  let run = [];
  const driving = drivingParameters(items);
  const flush = () => {
    if (run.length) {
      parts.push(`<os-parameter-group>${parametersHtml(run)}</os-parameter-group>`);
      run = [];
    }
  };
  for (const item of items) {
    if (item.t === "g") {
      flush();
      parts.push(`<os-parameter-group>${groupHtml(item, driving)}</os-parameter-group>`);
    } else if (visible(item, driving)) {
      run.push(item);
    }
  }
  flush();
  return parts.join("");
}

// The dialog's parameters' HTML for `settings`, and the keys of those shown
function renderList(settings) {
  SETTINGS = settings;
  focused = false;
  const items = [];
  const shown = new Map();
  shownItems(DIALOG.tree, items, shown);
  return { html: itemsHtml(items), shown: [...shown.keys()] };
}
