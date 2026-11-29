/** Python's `difflib.SequenceMatcher` over lists of strings (without junk), and `difflib.unified_diff`. */

export type Opcode = ["replace" | "delete" | "insert" | "equal", number, number, number, number];

export class SequenceMatcher {
    private b2j = new Map<string, number[]>();

    constructor(
        private a: readonly string[],
        private b: readonly string[],
        autojunk = true
    ) {
        for (let i = 0; i < b.length; i++) {
            const list = this.b2j.get(b[i]!);
            if (list) list.push(i);
            else this.b2j.set(b[i]!, [i]);
        }
        if (autojunk && b.length >= 200) {
            const ntest = Math.floor(b.length / 100) + 1;
            for (const [elt, indices] of [...this.b2j]) if (indices.length > ntest) this.b2j.delete(elt);
        }
    }

    findLongestMatch(alo: number, ahi: number, blo: number, bhi: number): [number, number, number] {
        const { a, b, b2j } = this;
        let besti = alo;
        let bestj = blo;
        let bestsize = 0;
        let j2len = new Map<number, number>();
        for (let i = alo; i < ahi; i++) {
            const newj2len = new Map<number, number>();
            for (const j of b2j.get(a[i]!) ?? []) {
                if (j < blo) continue;
                if (j >= bhi) break;
                const k = (j2len.get(j - 1) ?? 0) + 1;
                newj2len.set(j, k);
                if (k > bestsize) {
                    besti = i - k + 1;
                    bestj = j - k + 1;
                    bestsize = k;
                }
            }
            j2len = newj2len;
        }
        while (besti > alo && bestj > blo && a[besti - 1] === b[bestj - 1]) {
            besti--;
            bestj--;
            bestsize++;
        }
        while (besti + bestsize < ahi && bestj + bestsize < bhi && a[besti + bestsize] === b[bestj + bestsize]) bestsize++;
        return [besti, bestj, bestsize];
    }

    getMatchingBlocks(): [number, number, number][] {
        const la = this.a.length;
        const lb = this.b.length;
        const queue: [number, number, number, number][] = [[0, la, 0, lb]];
        const blocks: [number, number, number][] = [];
        while (queue.length) {
            const [alo, ahi, blo, bhi] = queue.pop()!;
            const match = this.findLongestMatch(alo, ahi, blo, bhi);
            const [i, j, k] = match;
            if (k) {
                blocks.push(match);
                if (alo < i && blo < j) queue.push([alo, i, blo, j]);
                if (i + k < ahi && j + k < bhi) queue.push([i + k, ahi, j + k, bhi]);
            }
        }
        blocks.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
        let [i1, j1, k1] = [0, 0, 0];
        const result: [number, number, number][] = [];
        for (const [i2, j2, k2] of blocks) {
            if (i1 + k1 === i2 && j1 + k1 === j2) k1 += k2;
            else {
                if (k1) result.push([i1, j1, k1]);
                [i1, j1, k1] = [i2, j2, k2];
            }
        }
        if (k1) result.push([i1, j1, k1]);
        result.push([la, lb, 0]);
        return result;
    }

    getOpcodes(): Opcode[] {
        let i = 0;
        let j = 0;
        const answer: Opcode[] = [];
        for (const [ai, bj, size] of this.getMatchingBlocks()) {
            const tag = i < ai && j < bj ? "replace" : i < ai ? "delete" : j < bj ? "insert" : "";
            if (tag) answer.push([tag, i, ai, j, bj]);
            i = ai + size;
            j = bj + size;
            if (size) answer.push(["equal", ai, i, bj, j]);
        }
        return answer;
    }

    *getGroupedOpcodes(n = 3): Iterable<Opcode[]> {
        let codes = this.getOpcodes();
        if (!codes.length) codes = [["equal", 0, 1, 0, 1]];
        if (codes[0]![0] === "equal") {
            const [tag, i1, i2, j1, j2] = codes[0]!;
            codes[0] = [tag, Math.max(i1, i2 - n), i2, Math.max(j1, j2 - n), j2];
        }
        if (codes[codes.length - 1]![0] === "equal") {
            const [tag, i1, i2, j1, j2] = codes[codes.length - 1]!;
            codes[codes.length - 1] = [tag, i1, Math.min(i2, i1 + n), j1, Math.min(j2, j1 + n)];
        }
        const nn = n + n;
        let group: Opcode[] = [];
        for (let [tag, i1, i2, j1, j2] of codes) {
            if (tag === "equal" && i2 - i1 > nn) {
                group.push([tag, i1, Math.min(i2, i1 + n), j1, Math.min(j2, j1 + n)]);
                yield group;
                group = [];
                [i1, j1] = [Math.max(i1, i2 - n), Math.max(j1, j2 - n)];
            }
            group.push([tag, i1, i2, j1, j2]);
        }
        if (group.length && !(group.length === 1 && group[0]![0] === "equal")) yield group;
    }

    ratio(): number {
        const matches = this.getMatchingBlocks().reduce((total, [, , size]) => total + size, 0);
        const length = this.a.length + this.b.length;
        return length ? (2.0 * matches) / length : 1.0;
    }
}

function formatRange(start: number, stop: number): string {
    let beginning = start + 1;
    const length = stop - start;
    if (length === 1) return `${beginning}`;
    if (!length) beginning -= 1;
    return `${beginning},${length}`;
}

/** Python's `difflib.unified_diff(a, b, fromfile, tofile)`: lines keep their endings, as `splitlines(True)` gives. */
export function unifiedDiff(a: string[], b: string[], fromFile: string, toFile: string, n = 3): string[] {
    const lines: string[] = [];
    let started = false;
    for (const group of new SequenceMatcher(a, b).getGroupedOpcodes(n)) {
        if (!started) {
            started = true;
            lines.push(`--- ${fromFile}\n`, `+++ ${toFile}\n`);
        }
        const first = group[0]!;
        const last = group[group.length - 1]!;
        lines.push(`@@ -${formatRange(first[1], last[2])} +${formatRange(first[3], last[4])} @@\n`);
        for (const [tag, i1, i2, j1, j2] of group) {
            if (tag === "equal") {
                for (const line of a.slice(i1, i2)) lines.push(" " + line);
                continue;
            }
            if (tag === "replace" || tag === "delete") for (const line of a.slice(i1, i2)) lines.push("-" + line);
            if (tag === "replace" || tag === "insert") for (const line of b.slice(j1, j2)) lines.push("+" + line);
        }
    }
    return lines;
}

const LINE_END = new RegExp("\\r\\n|[\\n\\r\\v\\f\\x1c-\\x1e\\x85\\u2028\\u2029]", "g");

/** Python's `str.splitlines(keepends=True)`. */
export function splitlinesKeepends(text: string): string[] {
    const lines: string[] = [];
    let start = 0;
    for (const match of text.matchAll(LINE_END)) {
        const end = match.index + match[0].length;
        lines.push(text.slice(start, end));
        start = end;
    }
    if (start < text.length) lines.push(text.slice(start));
    return lines;
}
