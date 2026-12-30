const LINE = 160;

/** JSON with whatever fits a line on one, since an agent reads it. */
export function format(value: unknown, indent = ""): string {
    const line = JSON.stringify(value);
    const isOpen = typeof value === "object" && value !== null;
    if (!isOpen || line.length <= LINE) return line;
    const inner = `${indent}  `;
    const isList = Array.isArray(value);
    const entries = isList
        ? value.map((each) => format(each, inner))
        : Object.entries(value)
              .filter(([, each]) => each !== undefined)
              .map(
                  ([key, each]) =>
                      `${JSON.stringify(key)}: ${format(each, inner)}`
              );
    const [open, close] = isList ? "[]" : "{}";
    return `${open}\n${inner}${entries.join(`,\n${inner}`)}\n${indent}${close}`;
}
