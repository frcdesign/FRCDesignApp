/** What in an article can be quoted. The styles let the same be selected. */
export const QUOTABLE = "h2, h3, h4, p, td, th";

export interface Word {
    text: string;
    range: Range;
    /** Its sentence's place in what it was read from. */
    sentence: number;
}

/** Every word of a section in order, by the sentence it's in. */
export function wordsIn(section: Element): Word[] {
    const sentences = new Intl.Segmenter("en", { granularity: "sentence" });
    const words: Word[] = [];
    let sentence = 0;
    for (const letters of blocksIn(section)) {
        const text = letters.map(([node, i]) => node.data[i]).join("");
        for (const { segment, index } of sentences.segment(text)) {
            for (const word of segment.matchAll(/\S+/g)) {
                const start = index + word.index;
                const end = start + word[0].length;
                words.push({
                    text: word[0],
                    range: rangeOver(letters.slice(start, end)),
                    sentence
                });
            }
            sentence++;
        }
    }
    return words;
}

/** The word closest to a point on the screen. */
export function wordAt(words: Word[], x: number, y: number): number {
    let closest = 0;
    let least = Infinity;
    for (const [i, { range }] of words.entries()) {
        for (const { left, right, top, bottom } of range.getClientRects()) {
            const across = Math.max(left - x, x - right, 0);
            const down = Math.max(top - y, y - bottom, 0);
            // The line a finger is on counts for more than what's over or under it
            const away = across + down * 100;
            if (away < least) {
                least = away;
                closest = i;
            }
        }
    }
    return closest;
}

/** Where some words are, which can go from one element to the next. None once they've been changed. */
export function rangeOf(element: Element, quote: string): Range | undefined {
    const letters = blocksIn(element)
        .flat()
        .filter(([node, i]) => /\S/.test(node.data[i]));
    // Selecting puts line breaks between elements, which the document has none of
    const wanted = quote.replaceAll(/\s+/g, "");
    const start = letters
        .map(([node, i]) => node.data[i])
        .join("")
        .indexOf(wanted);
    if (start < 0 || !wanted) return undefined;
    return rangeOver(letters.slice(start, start + wanted.length));
}

type Letter = [node: Text, index: number];

function rangeOver(letters: Letter[]): Range {
    const range = document.createRange();
    range.setStart(...letters[0]);
    const [last, i] = letters.at(-1)!;
    range.setEnd(last, i + 1);
    return range;
}

/** The letters of each paragraph, title and cell. */
function blocksIn(element: Element): Letter[][] {
    const blocks = new Map<Element, Letter[]>();
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const block = node.parentElement?.closest(QUOTABLE);
        if (!block) continue;
        const letters = blocks.get(block) ?? [];
        blocks.set(block, letters);
        for (let i = 0; i < node.length; i++) letters.push([node, i]);
    }
    return [...blocks.values()];
}
