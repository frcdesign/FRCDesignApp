/** A reference's words, a part at a time, since a manual is longer than an agent can take in. */
import { PAGE_BREAK } from "./team-setup-contract";

/** Letters in one answer, which clients cut short past about this. */
const MAX_ANSWER_LENGTH = 60_000;
/** Letters of a page, where whoever wrote it made none. */
const PAGE_LENGTH = 10_000;
const MAX_FOUND = 30;
/** Letters shown around words that were found. */
const AROUND = 120;

export function pagesOf(text: string): string[] {
    return text.split(PAGE_BREAK).flatMap((page) => {
        const parts = [];
        for (let i = 0; i < Math.max(page.length, 1); i += PAGE_LENGTH) {
            parts.push(page.slice(i, i + PAGE_LENGTH));
        }
        return parts;
    });
}

/** From a page, counted from 1, as many as fit. */
export function readPages(text: string, from = 1) {
    const pages = pagesOf(text);
    const shown: string[] = [];
    let length = 0;
    for (const [i, page] of pages.entries()) {
        if (i + 1 < from) continue;
        length += page.length;
        if (shown.length && length > MAX_ANSWER_LENGTH) break;
        shown.push(`--- Page ${i + 1} ---\n${page}`);
    }
    const next = from + shown.length;
    return {
        pages: pages.length,
        text: shown.join("\n"),
        nextPage: next <= pages.length ? next : undefined
    };
}

/** The pages with every word, and the first place each has one. */
export function findInPages(text: string, words: string) {
    const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
    const pages = pagesOf(text);
    const found = pages.flatMap((page, i) => {
        const lower = page.toLowerCase();
        if (!wanted.every((word) => lower.includes(word))) return [];
        const at = lower.indexOf(wanted[0] ?? "");
        const around = page.slice(Math.max(0, at - AROUND), at + AROUND);
        return [{ page: i + 1, around: around.replace(/\s+/g, " ").trim() }];
    });
    return {
        pages: pages.length,
        found: found.slice(0, MAX_FOUND),
        notShown: Math.max(0, found.length - MAX_FOUND) || undefined
    };
}
