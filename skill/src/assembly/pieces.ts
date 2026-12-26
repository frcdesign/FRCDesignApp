import { isGamePiece, type Assembly } from "./load.ts";
import { overlaps } from "./overlap.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import { near, type World, worldOf, worldsIn } from "./world.ts";

/** What a robot carrying a game piece hits it with. Its wheels and belts are meant to press on it. */
export function checkPieces(
    whole: Assembly,
    assembly: Assembly,
    start: readonly World[],
    findings: Finding[]
): void {
    const pieces = whole.parts.flatMap((part, i) =>
        isGamePiece(part) ? [{ part, i, hits: new Set<string>() }] : []
    );
    if (!pieces.length) return;
    for (const pose of whole.poses) {
        const frames = whole.placed(pose);
        const worlds = worldsIn(assembly, start, pose);
        for (const { part, i, hits } of pieces) {
            const piece = worldOf(part, frames[i]);
            const added = worlds.filter(
                (each) =>
                    !hits.has(each.part.id) &&
                    !isGrip(each) &&
                    near(piece, each) &&
                    overlaps(piece.placed, each.placed)
            );
            if (!added.length) continue;
            const ids = added.map((each) => each.part.id);
            ids.forEach((id) => hits.add(id));
            findings.push({
                check: "game-piece",
                severity: "error",
                parts: [part.id, ...ids],
                message: `${labelOf(part.id)} hits ${listed(ids)}${pose === "start" ? "" : ` in ${pose}`}.`,
                atMm: piece.at.origin,
                ...(pose === "start" ? {} : { pose })
            });
        }
    }
}

function isGrip({ part: { entry, model } }: World): boolean {
    if ("around" in entry.entry) return true;
    const bought = "buy" in entry.entry ? entry.entry.buy?.name : undefined;
    return (
        (model.part ?? "").startsWith("wheels/") || /wheel/i.test(bought ?? "")
    );
}
