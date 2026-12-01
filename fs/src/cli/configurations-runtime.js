
function holds(condition, values) {
  const [kind, ...rest] = condition;
  if (kind === "always") {
    return true;
  }
  if (kind === "equal") {
    return values[rest[0]] === rest[1];
  }
  const children = rest[0].map((child) => holds(child, values));
  return kind === "and" ? children.every(Boolean) : children.some(Boolean);
}

function shownOptions(input, values) {
  if (input.rules.length === 0) {
    return input.options;
  }
  const shown = new Set(input.rules.filter(([condition]) => holds(condition, values)).flatMap(([, controlled]) => controlled));
  return input.options.filter(([id]) => shown.has(id));
}

function escapeHtml(text) {
  // [<] rather than <, which a page's script element mustn't hold before a slash
  return String(text).replace(/&/g, "&amp;").replace(/[<]/g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&#x27;").replace(/"/g, "&quot;");
}

// A template with its tokens' values, escaped, put in
function fill(template, values) {
  return Object.entries(values).reduce((html, [token, value]) => html.split(token).join(escapeHtml(value)), template);
}

// Every input's value: what's set, else its default, and a List's first shown option where its choice is hidden
function inputValues(settings) {
  const values = {};
  for (const input of CONFIGURATION.inputs) {
    let value = settings[input.id] ?? input.default;
    if (input.kind === "list") {
      const shown = shownOptions(input, values);
      if (shown.length && !shown.some(([id]) => id === value)) {
        value = shown[0][0];
      }
    }
    values[input.id] = value;
  }
  return values;
}

function renderList(settings) {
  const values = inputValues(settings);
  const option = TEMPLATES.select.match(/<div class='os-select-choices-row'[^>]*>[^<]*<\/div>/)[0];
  const rows = [];
  for (const input of CONFIGURATION.inputs) {
    if (input.visibility && !holds(input.visibility, values)) {
      continue;
    }
    let control;
    if (input.kind === "boolean") {
      control = fill(TEMPLATES.checkbox[values[input.id] === "true" ? "true" : "false"], { "%ID%": input.id });
    } else {
      const offered = new Set(shownOptions(input, values).map(([id]) => id));
      if (!offered.size) {
        continue;
      }
      // Every option: those shown green where some aren't, the rest dimmed and unclickable (as inputsHtml)
      const marked = offered.size < input.options.length;
      const names = Object.fromEntries(input.options);
      const choices = input.options.map(([id, name]) => offered.has(id)
        ? fill(marked ? option.replace(">%OPTION%", TEMPLATES.offered + ">%OPTION%") : option, { "%ID%": input.id, "%VALUE%": id, "%OPTION%": name })
        : `<div class='os-select-choices-row'${TEMPLATES.unoffered}>${escapeHtml(name)}</div>`).join("");
      control = fill(TEMPLATES.select, { "%NAME%": input.name, "%CHOICE%": names[values[input.id]] ?? values[input.id] })
        .replace(fill(option, {}), choices);
    }
    rows.push(fill(TEMPLATES.row, { "%NAME%": input.name }).replace("%CONTROL%", control));
  }
  return { html: TEMPLATES.table.replace("%ROWS%", rows.join("")) };
}
