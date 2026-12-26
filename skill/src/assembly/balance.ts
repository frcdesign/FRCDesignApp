import { footprint, frameOutline, type Point } from "./footprint.ts";
import { pointFrom, type Vec3 } from "./frames.ts";
import type { Assembly } from "./load.ts";
import type { Finding } from "./report.ts";
import { length, middleOf } from "./world.ts";

/** Tipped less than this, a robot falls over. Assumed: a robot driven hard needs more than this to spare. */
const LEAST_TILT = 45;

/** How far a robot can tip before it falls, in every pose. Its wheels are taken to be at its frame's corners. */
export function checkBalance(assembly: Assembly, findings: Finding[]): void {
    const { file, parts, poses, placed } = assembly;
    if (file.kind !== "robot" || !file.limits?.frame) return;
    const frame = footprint(
        frameOutline(assembly).map(([x, y]): Vec3 => [x, y, 0])
    );
    const worst = poses
        .map((pose) => {
            const at = placed(pose);
            const sum: Vec3 = [0, 0, 0];
            let mass = 0;
            parts.forEach(({ model }, i) => {
                const grams = model.massGrams ?? 0;
                const middle = pointFrom(at[i], middleOf(model.geometry.mesh));
                mass += grams;
                for (const axis of [0, 1, 2]) sum[axis] += grams * middle[axis];
            });
            if (!mass) return { pose, tilt: 90, height: 0 };
            const [x, y, height] = sum.map((value) => value / mass) as Vec3;
            const inside = insideBy(frame, [x, y]);
            const tilt = (Math.atan2(inside, height) * 180) / Math.PI;
            return { pose, tilt, height };
        })
        .reduce((a, b) => (b.tilt < a.tilt - 0.5 ? b : a));
    if (worst.tilt >= LEAST_TILT) return;
    findings.push({
        check: "balance",
        severity: "consideration",
        parts: [],
        message: `${file.name} can tip over${worst.pose === "start" ? "" : ` in ${worst.pose}`}.`,
        fix: `Consider moving weight lower or toward the middle. It falls once it tips ${Math.round(worst.tilt)}°, with its weight centered ${length(worst.height, file.units)} up.`,
        ...(worst.pose === "start" ? {} : { pose: worst.pose })
    });
}

/** How far inside an outline a point is, and below 0 outside it. */
function insideBy(outline: readonly Point[], [x, y]: Point): number {
    return Math.min(
        ...outline.map(([fromX, fromY], i) => {
            const [toX, toY] = outline[(i + 1) % outline.length];
            const [dx, dy] = [toX - fromX, toY - fromY];
            return (
                (dx * (y - fromY) - dy * (x - fromX)) /
                (Math.hypot(dx, dy) || 1)
            );
        })
    );
}
