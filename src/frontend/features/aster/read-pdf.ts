import {
    MAX_REFERENCE_TEXT_LENGTH,
    PAGE_BREAK
} from "@backend/features/aster/team-setup-contract";

/** A PDF's words, page by page, for an agent that can't open one. Empty for one that's only pictures. */
export async function readPdfText(file: File): Promise<string> {
    // Over a megabyte, for the few who add one
    const [pdfjs, { default: workerSrc }] = await Promise.all([
        import("pdfjs-dist"),
        import("pdfjs-dist/build/pdf.worker.min.mjs?url")
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
    const loading = pdfjs.getDocument({ data: await file.arrayBuffer() });
    try {
        const pdf = await loading.promise;
        const pages: string[] = [];
        let length = 0;
        for (let number = 1; number <= pdf.numPages; number++) {
            const page = await pdf.getPage(number);
            const { items } = await page.getTextContent();
            const text = items
                .map((item) =>
                    "str" in item ? item.str + (item.hasEOL ? "\n" : "") : ""
                )
                .join("")
                .replaceAll(PAGE_BREAK, " ");
            page.cleanup();
            length += text.length + 1;
            if (length > MAX_REFERENCE_TEXT_LENGTH) break;
            pages.push(text);
        }
        return pages.some((page) => page.trim()) ? pages.join(PAGE_BREAK) : "";
    } finally {
        await loading.destroy();
    }
}
