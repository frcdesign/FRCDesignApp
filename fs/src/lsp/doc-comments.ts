/** Extracts the doc comment written above a declaration (skipping any annotations in between). */

const ANNOTATION_START = /^\s*annotation\b/;

export function leadingDocComment(lines: string[], declarationLine: number): string | null {
    let line = lineBeforeAnnotations(lines, declarationLine - 1);
    if (line < 0) return null;
    line = skipBlankLines(lines, line);
    if (line < 0) return null;
    const trimmed = lines[line]!.trim();
    if (trimmed.startsWith("//")) return lineComment(lines, line);
    if (trimmed.endsWith("*/")) return blockComment(lines, line);
    return null;
}

function lineBeforeAnnotations(lines: string[], startLine: number): number {
    let line = skipBlankLines(lines, startLine);
    while (line >= 0) {
        const trimmed = lines[line]!.trim();
        if (trimmed.endsWith("}")) {
            const annotationStart = findAnnotationStart(lines, line);
            if (annotationStart === null) return line;
            line = skipBlankLines(lines, annotationStart - 1);
            continue;
        }
        if (trimmed.startsWith("annotation")) {
            line = skipBlankLines(lines, line - 1);
            continue;
        }
        return line;
    }
    return line;
}

function findAnnotationStart(lines: string[], endLine: number): number | null {
    for (let line = endLine; line >= 0; line--) {
        if (ANNOTATION_START.test(lines[line]!)) return line;
    }
    return null;
}

function lineComment(lines: string[], endLine: number): string | null {
    const collected: string[] = [];
    for (let line = endLine; line >= 0; line--) {
        const trimmed = lines[line]!.trim();
        if (!trimmed.startsWith("//")) break;
        collected.push(trimmed.replace(/^\/\/\/?\s?/, ""));
    }
    return normalize(collected.reverse());
}

function blockComment(lines: string[], endLine: number): string | null {
    const collected: string[] = [];
    for (let line = endLine; line >= 0; line--) {
        collected.push(lines[line]!);
        if (lines[line]!.includes("/*")) break;
    }
    if (!collected.length || !collected[collected.length - 1]!.includes("/*")) return null;
    const normalized = collected.reverse().map((text) =>
        text
            .replace(/^\s*\/\*\*?/, "")
            .replace(/\*\/\s*$/, "")
            .replace(/^\s*\*\s?/, "")
            .trimEnd()
    );
    return normalize(normalized);
}

function normalize(lines: string[]): string | null {
    const text = lines.join("\n").trim();
    return text || null;
}

function skipBlankLines(lines: string[], startLine: number): number {
    let line = Math.min(startLine, lines.length - 1);
    while (line >= 0 && lines[line]!.trim() === "") line--;
    return line;
}
