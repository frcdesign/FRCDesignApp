/** How far a robot can tip before it falls, in every pose. Its wheels are taken to be at its frame's corners. */

/** Tipped less than this, in degrees, a robot falls over. Assumed: a robot driven hard needs more than this to spare. */
const LEAST_TILT = 45;

export default {
    api: 1,
    guide: "simple",
    check({ name, kind, frameMm, poses, centerOfMass, length, report }) {
        if (kind !== "robot" || !frameMm) return;
        let worst;
        for (const pose of poses) {
            const center = centerOfMass(pose);
            if (!center) continue;
            const [x, y, height] = center.atMm;
            const inside = insideBy(frameMm, [x, y]);
            const tilt = (Math.atan2(inside, height) * 180) / Math.PI;
            // The first of those that are about as bad
            if (!worst || tilt < worst.tilt - 0.5) {
                worst = { pose, tilt, height };
            }
        }
        if (!worst || worst.tilt >= LEAST_TILT) return;
        const { pose, tilt, height } = worst;
        report({
            parts: [],
            message: `${name} can tip over${pose === "start" ? "" : ` in ${pose}`}.`,
            fix: `Consider moving weight lower or toward the middle. It falls once it tips ${Math.round(tilt)}°, with its weight centered ${length(height)} up.`,
            ...(pose === "start" ? {} : { pose })
        });
    }
};

/** How far inside an outline a point is, and below 0 outside it. */
function insideBy(outline, [x, y]) {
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
