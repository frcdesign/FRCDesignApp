/** Python's `textwrap.wrap` and `textwrap.fill`, with their default options. */

const WS = "[ \\t\\n\\r\\x0b\\x0c]";
const WP = "[\\p{L}\\p{N}_!\"'&.,?]";
const LT = "[\\p{L}\\p{M}_]";
const NWS = "[^ \\t\\n\\r\\x0b\\x0c]";
const WORDSEP = new RegExp(
    `(${WS}+|(?<=${WP})-{2,}(?=\\w)|${NWS}+?(?:-(?:(?<=${LT}{2}-)|(?<=${LT}-${LT}-))(?=${LT}-?${LT})|(?=${WS}|$)|(?<=${WP})(?=-{2,}\\w)))`,
    "u"
);

function chunks(text: string): string[] {
    text = text.replace(/\t/g, "        ").replace(/[\t\n\x0b\x0c\r]/g, " ");
    return text.split(WORDSEP).filter((chunk) => chunk);
}

export interface WrapOptions {
    initialIndent?: string;
    subsequentIndent?: string;
}

export function wrap(text: string, width = 70, { initialIndent = "", subsequentIndent = "" }: WrapOptions = {}): string[] {
    const pieces = chunks(text).reverse();
    const lines: string[] = [];
    while (pieces.length) {
        const line: string[] = [];
        let length = 0;
        const indent = lines.length ? subsequentIndent : initialIndent;
        const available = width - indent.length;
        if (pieces[pieces.length - 1]!.trim() === "" && lines.length) pieces.pop();
        while (pieces.length) {
            const size = pieces[pieces.length - 1]!.length;
            if (length + size <= available) {
                line.push(pieces.pop()!);
                length += size;
            } else break;
        }
        if (pieces.length && pieces[pieces.length - 1]!.length > available) {
            const spaceLeft = available < 1 ? 1 : available - length;
            const chunk = pieces[pieces.length - 1]!;
            let end = spaceLeft;
            const hyphen = chunk.lastIndexOf("-", spaceLeft - 1);
            if (hyphen > 0 && chunk.slice(0, hyphen).split("").some((char) => char !== "-")) end = hyphen + 1;
            line.push(chunk.slice(0, end));
            pieces[pieces.length - 1] = chunk.slice(end);
        }
        if (line.length && line[line.length - 1]!.trim() === "") {
            length -= line[line.length - 1]!.length;
            line.pop();
        }
        if (line.length) lines.push(indent + line.join(""));
    }
    return lines;
}

export function fill(text: string, width = 70, options: WrapOptions = {}): string {
    return wrap(text, width, options).join("\n");
}
