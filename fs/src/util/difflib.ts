/** Python's `difflib.SequenceMatcher` ratios and `get_close_matches`, for strings. */

class SequenceMatcher {
    private b2j = new Map<string, number[]>();
    private fullbcount: Map<string, number> | null = null;

    constructor(
        private a: string,
        private b: string
    ) {
        this.chainB();
    }

    private chainB(): void {
        const b = this.b;
        for (let i = 0; i < b.length; i++) {
            const list = this.b2j.get(b[i]!);
            if (list) list.push(i);
            else this.b2j.set(b[i]!, [i]);
        }
        const n = b.length;
        if (n >= 200) {
            const ntest = Math.floor(n / 100) + 1;
            for (const [elt, indices] of [...this.b2j]) {
                if (indices.length > ntest) this.b2j.delete(elt);
            }
        }
    }

    private findLongestMatch(alo: number, ahi: number, blo: number, bhi: number): [number, number, number] {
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
        // Popular elements were dropped from b2j: extend the match over equal neighbours
        while (besti > alo && bestj > blo && a[besti - 1] === b[bestj - 1]) {
            besti--;
            bestj--;
            bestsize++;
        }
        while (
            besti + bestsize < ahi &&
            bestj + bestsize < bhi &&
            a[besti + bestsize] === b[bestj + bestsize]
        ) {
            bestsize++;
        }
        return [besti, bestj, bestsize];
    }

    private matchingBlocksTotal(): number {
        const queue: [number, number, number, number][] = [[0, this.a.length, 0, this.b.length]];
        let total = 0;
        while (queue.length) {
            const [alo, ahi, blo, bhi] = queue.pop()!;
            const [i, j, k] = this.findLongestMatch(alo, ahi, blo, bhi);
            if (k) {
                total += k;
                if (alo < i && blo < j) queue.push([alo, i, blo, j]);
                if (i + k < ahi && j + k < bhi) queue.push([i + k, ahi, j + k, bhi]);
            }
        }
        return total;
    }

    ratio(): number {
        return calculateRatio(this.matchingBlocksTotal(), this.a.length + this.b.length);
    }

    quickRatio(): number {
        if (this.fullbcount === null) {
            this.fullbcount = new Map();
            for (const elt of this.b) this.fullbcount.set(elt, (this.fullbcount.get(elt) ?? 0) + 1);
        }
        const avail = new Map<string, number>();
        let matches = 0;
        for (const elt of this.a) {
            const numb = avail.has(elt) ? avail.get(elt)! : (this.fullbcount.get(elt) ?? 0);
            avail.set(elt, numb - 1);
            if (numb > 0) matches++;
        }
        return calculateRatio(matches, this.a.length + this.b.length);
    }

    realQuickRatio(): number {
        const la = this.a.length;
        const lb = this.b.length;
        return calculateRatio(Math.min(la, lb), la + lb);
    }
}

function calculateRatio(matches: number, length: number): number {
    return length ? (2.0 * matches) / length : 1.0;
}

export function getCloseMatches(word: string, possibilities: Iterable<string>, n = 3, cutoff = 0.6): string[] {
    const result: [number, string][] = [];
    for (const x of possibilities) {
        // SequenceMatcher(a=x, b=word), as difflib sets seq2 to the word
        const s = new SequenceMatcher(x, word);
        if (s.realQuickRatio() >= cutoff && s.quickRatio() >= cutoff && s.ratio() >= cutoff) {
            result.push([s.ratio(), x]);
        }
    }
    // heapq.nlargest: by score, then by string, descending
    result.sort((p, q) => q[0] - p[0] || (q[1] < p[1] ? -1 : q[1] > p[1] ? 1 : 0));
    return result.slice(0, n).map(([, x]) => x);
}
