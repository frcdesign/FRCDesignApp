import type { Assembly } from "./load.ts";
import type { Finding } from "./report.ts";

/** One finding for the copies of a part that share a problem, in place of one for each. It names their entries. */
export function gathered<Each extends Finding>(
    { parts }: Pick<Assembly, "parts">,
    findings: readonly Each[]
): Each[] {
    const entryOf = new Map(parts.map(({ id, entry }) => [id, entry.id]));
    const entriesOf = (finding: Finding) => [
        ...new Set(finding.parts.map((id) => entryOf.get(id) ?? id))
    ];
    const alike = Map.groupBy(findings, (finding) =>
        JSON.stringify([
            finding.check,
            finding.severity,
            entriesOf(finding),
            finding.pose,
            finding.message.replace(/ <\d+>/g, ""),
            finding.fix?.replace(/ <\d+>/g, ""),
            finding.inFile,
            (finding as { why?: string }).why
        ])
    );
    return [...alike.values()].map((some) => {
        const [first, ...others] = some;
        if (!others.length) return first;
        const copies = some.map(({ parts: [id] }) => id);
        const changes = some.flatMap((each) => each.changes ?? []);
        return {
            ...first,
            parts: entriesOf(first),
            message: `${first.message} The same goes for ${others.length} more.`,
            inFile: [first.inFile, `It's ${copies.join(", ")}`]
                .filter(Boolean)
                .join(". "),
            ...(changes.length && { changes })
        };
    });
}
