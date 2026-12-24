/** What the audit page says a built part is. A leaf module: the part preview in the page (src/frontend/part-preview) lists the same. */

/** Labels and values, with a link for a value which has one */
export type PartFacts = [label: string, value: string, link?: string][];

export function partName(info: Record<string, unknown>): string | undefined {
    return (info.parts as { name?: string }[])[0]?.name;
}

const millimeters = (meters: number): string => String(Number((meters * 1000).toPrecision(4)));

/** What a built part is, from its metadata (part-mesh.ts's `metadata`). */
export function partFacts(info: Record<string, unknown>): PartFacts {
    const part = ((info.parts as Record<string, unknown>[])[0] ?? {}) as {
        vendor?: string;
        partNumber?: string;
        description?: string;
        material?: string;
        mass?: number;
        threads?: { size: string; external: boolean }[];
    };
    const link = /^https?:/.test(part.description ?? "") ? part.description : undefined;
    const size = (info.bounds as { size: number[] }).size;
    const mates = info.mateConnectors as { id: string }[];
    const facts: PartFacts = [];
    if (part.vendor) facts.push(["Vendor", part.vendor]);
    if (part.partNumber) facts.push(link ? ["Part number", part.partNumber, link] : ["Part number", part.partNumber]);
    else if (link) facts.push(["Link", link.replace(/^https?:\/\/(www\.)?/, ""), link]);
    if (part.material) facts.push(["Material", part.material]);
    if (part.mass) facts.push(["Mass", `${(part.mass * 1000).toFixed(2)} g`]);
    facts.push(["Size", `${size.map(millimeters).join(" × ")} mm`]);
    if (part.threads?.length) facts.push(["Threads", part.threads.map((thread) => `${thread.size} ${thread.external ? "external" : "internal"}`).join(", ")]);
    if (mates.length) facts.push(["Mate connectors", mates.map((mate) => mate.id).join(", ")]);
    return facts;
}
