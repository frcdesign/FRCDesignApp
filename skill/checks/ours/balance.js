/** How far a robot can tip before it falls, in every pose. */

/**
 * The least, in degrees, with its weight where it's steadiest, which is how it crosses the field. Assumed: a robot stops
 * at most about as hard as its own weight, which tips one that falls at 45, and a good 2023 robot is at 40.
 */
const LEAST_DRIVING = 35;
/** The least in any pose. Two good 2025 robots are at 27 and 28 when they reach highest, where they drive slowly. */
const LEAST_REACHING = 25;
/** With more of its parts than this weighing nobody knows what, it can't be told. */
const MOST_UNKNOWN = 0.35;

export default {
    api: 1,
    guide: "simple",
    check({
        name,
        kind,
        standsOnMm,
        poses,
        parts,
        centerOfMass,
        length,
        report
    }) {
        if (kind !== "robot" || standsOnMm.length < 3) return;
        if (unknownOf(parts) > MOST_UNKNOWN) return;
        const tilts = poses.flatMap((pose) => {
            const center = centerOfMass(pose);
            if (!center) return [];
            const [x, y, height] = center.atMm;
            const inside = insideBy(standsOnMm, [x, y]);
            const tilt = (Math.atan2(inside, height) * 180) / Math.PI;
            return [{ pose, tilt, height }];
        });
        if (!tilts.length) return;
        // The first of those that are about as good or bad
        const worst = tilts.reduce((a, b) => (b.tilt < a.tilt - 0.5 ? b : a));
        const best = tilts.reduce((a, b) => (b.tilt > a.tilt + 0.5 ? b : a));
        const isAlways = best.tilt < LEAST_DRIVING;
        if (!isAlways && worst.tilt >= LEAST_REACHING) return;
        const { pose, tilt, height } = isAlways ? best : worst;
        const where = pose === "start" ? "" : ` in ${pose}`;
        const falls =
            tilt > 0
                ? `It falls once it tips ${Math.round(tilt)}°, or stops harder than ${Math.tan((tilt * Math.PI) / 180).toFixed(1)} g`
                : "It falls over by itself";
        report({
            parts: [],
            message: isAlways
                ? `${name} can tip over while it drives, even at its steadiest${where}.`
                : `${name} can tip over${where}.`,
            fix: `Consider moving weight lower or toward the middle. ${falls}, with its weight centered ${length(height)} up.`,
            ...(pose === "start" ? {} : { pose })
        });
    }
};

/** How much of a robot is parts with no known mass, by the boxes they'd fit in. */
function unknownOf(parts) {
    let [all, unknown] = [0, 0];
    for (const { massGrams, sizeMm } of parts) {
        const size = sizeMm.reduce((product, each) => product * each, 1);
        all += size;
        if (massGrams === undefined) unknown += size;
    }
    return all ? unknown / all : 1;
}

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
