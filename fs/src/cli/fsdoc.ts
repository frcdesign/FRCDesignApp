/**
 * A copy of Onshape's FeatureScript guide (https://cad.onshape.com/FsDoc/) as Markdown, for reference offline.
 *
 * `fs fsdoc` crawls the guide from its index, following links to other FsDoc pages (the guide, the language reference,
 * and the tutorials), and writes each page's body as Markdown to `docs/featurescripts/fsdoc/`, at the page's path
 * (`uispec.html` to `docs/featurescripts/fsdoc/uispec.md`). The standard library documentation (`library.html`) is left
 * out: it's generated from std's doc comments, which are in `std/` (and which `fs doc` shows). Images stay on Onshape:
 * they're linked by their URLs.
 */

export const BASE = "https://cad.onshape.com/FsDoc/";
export const START = "index.html";
// Pages not to copy: the standard library's documentation, generated from std's doc comments
export const SKIPPED = new Set(["library.html"]);

// HTML's named character references fs's pages use (Python's parser knows them all)
const ENTITIES: Record<string, string> = {
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", reg: "®", trade: "™",
    mdash: "—", ndash: "–", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»",
    times: "×", divide: "÷", deg: "°", plusmn: "±", middot: "·", bull: "•", rarr: "→", larr: "←", uarr: "↑",
    darr: "↓", harr: "↔", rArr: "⇒", lArr: "⇐", le: "≤", ge: "≥", ne: "≠", minus: "−", euro: "€", sect: "§",
    para: "¶", frac12: "½", frac14: "¼", frac34: "¾", sup2: "²", sup3: "³", micro: "µ", infin: "∞", pi: "π",
    theta: "θ", alpha: "α", beta: "β", gamma: "γ", delta: "δ", Delta: "Δ", epsilon: "ε", lambda: "λ", mu: "μ",
    sigma: "σ", Sigma: "Σ", omega: "ω", Omega: "Ω", hyphen: "‐", shy: "­", zwj: "‍", zwnj: "‌",
    ensp: " ", emsp: " ", thinsp: " ", check: "✓", cross: "✗", larrhk: "↩", crarr: "↵"
};

export function unescape(text: string): string {
    return text.replace(/&(#[0-9]+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);?/g, (whole, name: string) => {
        if (name.startsWith("#")) {
            const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
            return code > 0x10ffff || code === 0 ? "�" : String.fromCodePoint(code);
        }
        return ENTITIES[name] ?? whole;
    });
}

interface Handler {
    handleStarttag(tag: string, attrs: Map<string, string | null>): void;
    handleEndtag(tag: string): void;
    handleData(data: string): void;
}

const RAW_TEXT = new Set(["script", "style"]);

/** Feeds an HTML document's tags and text to a handler, as Python's `html.parser` does (with charrefs converted). */
export function parseHtml(source: string, handler: Handler): void {
    let index = 0;
    let text = "";
    const flush = (): void => {
        if (text) handler.handleData(unescape(text));
        text = "";
    };
    while (index < source.length) {
        const open = source.indexOf("<", index);
        if (open < 0) {
            text += source.slice(index);
            break;
        }
        text += source.slice(index, open);
        index = open;
        if (source.startsWith("<!--", index)) {
            const end = source.indexOf("-->", index + 4);
            flush();
            index = end < 0 ? source.length : end + 3;
            continue;
        }
        if (/^<[!?]/.test(source.slice(index, index + 2))) {
            const end = source.indexOf(">", index);
            flush();
            index = end < 0 ? source.length : end + 1;
            continue;
        }
        const endTag = /^<\/([a-zA-Z][^\s/>]*)[^>]*>/.exec(source.slice(index));
        if (endTag) {
            flush();
            handler.handleEndtag(endTag[1]!.toLowerCase());
            index += endTag[0].length;
            continue;
        }
        const startTag = /^<([a-zA-Z][^\s/>]*)/.exec(source.slice(index));
        if (!startTag) {
            text += "<";
            index++;
            continue;
        }
        const tag = startTag[1]!.toLowerCase();
        let position = index + startTag[0].length;
        const attrs = new Map<string, string | null>();
        const attribute = /\s*([^\s/>=][^\s/>=]*)(?:\s*=\s*('[^']*'|"[^"]*"|[^\s>]*))?/y;
        let selfClosing = false;
        for (;;) {
            while (position < source.length && /\s/.test(source[position]!)) position++;
            if (position >= source.length) break;
            if (source[position] === ">") {
                position++;
                break;
            }
            if (source.startsWith("/>", position)) {
                selfClosing = true;
                position += 2;
                break;
            }
            if (source[position] === "/") {
                position++;
                continue;
            }
            attribute.lastIndex = position;
            const match = attribute.exec(source);
            if (!match) {
                position++;
                continue;
            }
            let value: string | null = match[2] ?? null;
            if (value !== null && /^(['"]).*\1$/s.test(value)) value = value.slice(1, -1);
            if (value !== null) value = unescape(value);
            const name = match[1]!.toLowerCase();
            if (!attrs.has(name)) attrs.set(name, value);
            position = attribute.lastIndex;
        }
        flush();
        handler.handleStarttag(tag, attrs);
        if (selfClosing) handler.handleEndtag(tag);
        index = position;
        if (RAW_TEXT.has(tag) && !selfClosing) {
            const close = source.toLowerCase().indexOf(`</${tag}`, index);
            const end = close < 0 ? source.length : close;
            if (end > index) handler.handleData(source.slice(index, end));
            index = end;
        }
    }
    flush();
}

const LIST_END = /(\n|- |\. )$/;

/** Turns an FsDoc page's body (its `fs-doc-body` div) into Markdown, and collects the FsDoc pages it links to. */
class Converter implements Handler {
    links = new Set<string>();
    out: string[] = [];
    title = "";
    private inTitle = false;
    // Depth of divs inside the body, or null outside it
    private bodyDepth: number | null = null;
    // Each open list's next number (null for bullets)
    private lists: (number | null)[] = [];
    private pre = false;
    private code = false;
    private hrefs: (string | null)[] = [];
    private row: string[] | null = null;
    private rows: string[][] = [];
    private cell: string[] | null = null;

    constructor(private page: string) {}

    // Output

    private write(text: string): void {
        if (this.cell !== null) this.cell.push(text);
        else this.out.push(text);
    }

    /** Starts a new block: a blank line, unless one's already there. */
    private block(): void {
        if (this.cell !== null) {
            this.cell.push(" ");
            return;
        }
        const text = this.out.join("");
        if (text && !text.endsWith("\n\n")) this.out.push(text.endsWith("\n") ? "\n" : "\n\n");
    }

    private indent(): string {
        return "   ".repeat(Math.max(this.lists.length - 1, 0));
    }

    markdown(): string {
        let text = this.out.join("");
        text = text.replace(/[ \t]+\n/g, "\n");
        text = text.replace(/\n{3,}/g, "\n\n");
        return text.trim() + "\n";
    }

    // Links

    /** An href as the Markdown copy should link it: FsDoc pages to their copies, anything else absolutely. */
    private pageLink(href: string): string {
        const url = urljoin(BASE + this.page, href);
        let parsed: URL;
        try {
            parsed = new URL(url);
        } catch {
            return url;
        }
        if (parsed.host === "cad.onshape.com" && parsed.pathname.startsWith("/FsDoc/") && parsed.pathname.endsWith(".html")) {
            const target = parsed.pathname.slice("/FsDoc/".length);
            if (!SKIPPED.has(target)) {
                this.links.add(target);
                const relative = relpath(target, dirname(this.page));
                const fragment = parsed.hash.slice(1);
                return relative.slice(0, -".html".length) + ".md" + (fragment ? `#${fragment}` : "");
            }
        }
        return url;
    }

    // Parsing

    handleStarttag(tag: string, attributes: Map<string, string | null>): void {
        if (tag === "title") this.inTitle = true;
        if (this.bodyDepth === null) {
            if (tag === "div" && (attributes.get("class") || "").split(/\s+/).includes("fs-doc-body")) this.bodyDepth = 0;
            else if (tag === "a" && attributes.get("href")) {
                // The sidebar's links, to the guide's other pages
                this.pageLink(attributes.get("href") || "");
            }
            return;
        }
        if (tag === "div") this.bodyDepth++;
        if (/^h[1-6]$/.test(tag)) {
            this.block();
            this.write("#".repeat(Number(tag[1])) + " ");
        } else if (tag === "p" || tag === "div") this.block();
        else if (tag === "ul" || tag === "ol") {
            this.block();
            this.lists.push(tag === "ol" ? 1 : null);
        } else if (tag === "li") {
            const text = this.out.join("");
            if (text && !text.endsWith("\n")) this.out.push("\n");
            const number = this.lists.length ? this.lists[this.lists.length - 1]! : null;
            if (this.lists.length && number !== null) this.lists[this.lists.length - 1] = number + 1;
            this.write(this.indent() + (number !== null ? `${number}. ` : "- "));
        } else if (tag === "pre") {
            this.block();
            this.write("```\n");
            this.pre = true;
        } else if (tag === "code" && !this.pre) {
            this.code = true;
            this.write("`");
        } else if (tag === "strong" || tag === "b") this.write("**");
        else if (tag === "em" || tag === "i") this.write("*");
        else if (tag === "kbd") this.write("<kbd>");
        else if (tag === "br") this.write(this.pre ? "\n" : "  \n");
        else if (tag === "a") {
            const href = attributes.get("href");
            this.hrefs.push(href ? this.pageLink(href) : null);
            if (href) this.write("[");
        } else if (tag === "img") {
            const src = attributes.get("src");
            if (src) this.write(`![${attributes.get("alt") || "image"}](${urljoin(BASE + this.page, src)})`);
        } else if (tag === "source") {
            const src = attributes.get("src");
            if (src) this.write(`[Video](${urljoin(BASE + this.page, src)})`);
        } else if (tag === "table") {
            this.block();
            this.rows = [];
        } else if (tag === "tr") this.row = [];
        else if (tag === "td" || tag === "th") this.cell = [];
    }

    handleEndtag(tag: string): void {
        if (tag === "title") this.inTitle = false;
        if (this.bodyDepth === null) return;
        if (tag === "div") {
            if (this.bodyDepth === 0) {
                this.bodyDepth = null;
                return;
            }
            this.bodyDepth--;
        }
        if (/^h[1-6]$/.test(tag) || tag === "p") this.block();
        else if (tag === "ul" || tag === "ol") {
            this.lists.pop();
            this.block();
        } else if (tag === "pre") {
            if (!this.out.join("").endsWith("\n")) this.out.push("\n");
            this.write("```");
            this.pre = false;
            this.block();
        } else if (tag === "code" && !this.pre) {
            this.code = false;
            this.write("`");
        } else if (tag === "strong" || tag === "b") this.write("**");
        else if (tag === "em" || tag === "i") this.write("*");
        else if (tag === "kbd") this.write("</kbd>");
        else if (tag === "a") {
            const href = this.hrefs.length ? this.hrefs.pop()! : null;
            if (href) this.write(`](${href})`);
        } else if (tag === "td" || tag === "th") {
            if (this.row !== null && this.cell !== null) {
                this.row.push(this.cell.join("").replace(/\s+/g, " ").trim().replaceAll("|", "\\|"));
            }
            this.cell = null;
        } else if (tag === "tr") {
            if (this.row !== null) this.rows.push(this.row);
            this.row = null;
        } else if (tag === "table") {
            if (this.rows.length) {
                const width = Math.max(...this.rows.map((row) => row.length));
                const rows = this.rows.map((row) => [...row, ...Array<string>(width - row.length).fill("")]);
                const lines = ["| " + rows[0]!.join(" | ") + " |", "|" + " --- |".repeat(width)];
                lines.push(...rows.slice(1).map((row) => "| " + row.join(" | ") + " |"));
                this.write(lines.join("\n"));
            }
            this.rows = [];
            this.block();
        }
    }

    handleData(data: string): void {
        if (this.inTitle) this.title += data;
        if (this.bodyDepth === null) return;
        if (this.pre) {
            this.write(data);
            return;
        }
        let text = data.replace(/\s+/g, " ");
        // Characters Markdown would read as formatting
        if (!this.code) text = text.replace(/([\\*_[\]<>])/g, "\\$1");
        const current = this.cell === null ? this.out.slice(-1).join("") : this.cell.slice(-1).join("");
        if (LIST_END.test(current) || !current) text = text.replace(/^\s+/, "");
        this.write(text);
    }
}

function dirname(page: string): string {
    const index = page.lastIndexOf("/");
    return index < 0 ? "" : page.slice(0, index);
}

/** Python's `posixpath.relpath` between paths relative to the same folder. */
function relpath(target: string, start: string): string {
    const a = start.split("/").filter((part) => part && part !== ".");
    const b = target.split("/").filter((part) => part && part !== ".");
    let common = 0;
    while (common < a.length && common < b.length && a[common] === b[common]) common++;
    return [...a.slice(common).map(() => ".."), ...b.slice(common)].join("/") || ".";
}

/** Python's `urljoin`: an absolute url as it is, anything else resolved against base. */
function urljoin(base: string, href: string): string {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(href)) return href;
    try {
        return new URL(href, base).href;
    } catch {
        return href;
    }
}

/**
 * An FsDoc page (its path under FsDoc, like `uispec.html`, and its HTML) as Markdown, headed with its source, and the
 * FsDoc pages it links to.
 */
export function convert(page: string, source: string): [string, Set<string>] {
    const converter = new Converter(page);
    parseHtml(source, converter);
    const header = `<!-- Copied from ${BASE}${page} by \`fs fsdoc\`; don't edit it here. -->\n\n`;
    return [header + converter.markdown(), converter.links];
}

/**
 * Every FsDoc page reachable from start (other than SKIPPED), as Markdown, by its path under FsDoc. fetch gets a
 * page's HTML from its URL.
 */
export async function crawl(fetch: (url: string) => Promise<string> | string, start = START): Promise<Map<string, string>> {
    const pages = new Map<string, string>();
    const queue = [start];
    while (queue.length) {
        const page = queue.shift()!;
        if (pages.has(page) || SKIPPED.has(page)) continue;
        const [markdown, links] = convert(page, await fetch(BASE + page));
        pages.set(page, markdown);
        queue.push(...[...links].filter((link) => !pages.has(link)).sort());
    }
    return pages;
}

/** Where a page's copy goes, under docs/featurescripts/fsdoc: `tutorials/x.html` to `tutorials/x.md`. */
export function markdownPath(page: string): string {
    return page.slice(0, -".html".length) + ".md";
}
