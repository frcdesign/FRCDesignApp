/**
 * Bearings held in only by their fit. Being trapped between plates counts as well, but not where they're far apart and
 * outside the frame: a hit spreads the ones at a shaft's ends, so each bearing there has to be held to its own.
 */

/** How far a bearing has to come out before it's out, in millimeters. */
const OUT = 1.5;
/** How far off one line two bearings can be and still share a shaft, in millimeters. */
const SAME_SHAFT = 0.5;
/** How far apart a shaft's bearings can be and still have plates too stiff to spread, in millimeters: 6 in. Assumed. */
const CLOSE = 152.4;
/** How far from a bearing's edge a screw's middle can be and still be meant to hold it, in millimeters. Assumed. */
const BESIDE = 6;

export default {
    api: 1,
    guide: "bearings",
    check({ bearings, fasteners, hits, canSlide, listed, report }) {
        const loose = bearings.filter((bearing) => {
            if (!bearing.seat) return false;
            const holds = bearing.seat.joined;
            const along = bearings
                .filter((other) => other !== bearing)
                .map((other) => alongShaft(bearing, other))
                .filter((distance) => distance !== undefined);
            const isEnd =
                along.every((distance) => distance > 0) ||
                along.every((distance) => distance < 0);
            const isApart =
                bearing.isOutsideFrame &&
                isEnd &&
                along.every((distance) => Math.abs(distance) >= CLOSE);
            return [-1, 1].some((way) => {
                const push = times(bearing.at.z, way);
                if (hits(bearing, holds, times(push, OUT)).length) return false;
                return isApart || canSlide(bearing, push, holds);
            });
        });
        const missed = loose.flatMap((bearing) => {
            const screws = fasteners.filter((each) => isBeside(each, bearing));
            // Where its plate stops it one way, the screws were for the other
            const isStopped = [-1, 1].some(
                (way) =>
                    hits(
                        bearing,
                        [bearing.seat],
                        times(bearing.at.z, way * OUT)
                    ).length
            );
            return screws.length && isStopped ? [{ bearing, screws }] : [];
        });
        for (const entry of new Set(
            missed.map(({ bearing }) => bearing.entry)
        )) {
            const some = missed.filter(
                ({ bearing }) => bearing.entry === entry
            );
            const parts = some.map(({ bearing }) => bearing);
            const screws = [...new Set(some.flatMap((each) => each.screws))];
            report({
                severity: "warning",
                parts: [...parts, ...screws],
                message: `${listed(screws)} ${screws.length > 1 ? "don't" : "doesn't"} hold ${listed(parts)} in.`,
                fix: "Put the screws in from the side the bearing can come out of, with their heads over its edge. The plate already stops its flange from going the other way."
            });
            for (const each of parts) loose.splice(loose.indexOf(each), 1);
        }
        for (const entry of new Set(loose.map((each) => each.entry))) {
            const parts = loose.filter((each) => each.entry === entry);
            const isOut = parts.some((each) => each.isOutsideFrame);
            const it = parts.length > 1 ? "them" : "it";
            report({
                severity: isOut ? "warning" : "consideration",
                parts,
                message: `Only a tight fit holds ${listed(parts)} in.`,
                fix: isOut
                    ? `Put screws beside ${it}, with heads that overlap ${it} and lock nuts behind. Plates outside the frame bend when they're hit, and bearings pop out.`
                    : `Consider screws beside ${it}, with heads that overlap ${it} and lock nuts behind. A bearing hat works too.`,
                inFile: "A #10 screw 0.72 in from the middle of a 1.125 in bearing misses its flange. Where no nut fits, tap the plate, or use the hats find bearing retention lists, then printed ones"
            });
        }
    }
};

/** Whether a screw is right at a bearing's edge and along it, as one that holds it in is. */
function isBeside(screw, bearing) {
    if (screw.fastener !== "screw") return false;
    const { at } = bearing;
    const isAlong =
        Math.abs(screw.at.z.reduce((sum, each, i) => sum + each * at.z[i], 0)) >
        0.99;
    if (!isAlong) return false;
    const way = minus(screw.at.originMm, at.originMm);
    const distance = way.reduce((sum, each, i) => sum + each * at.z[i], 0);
    const off = Math.hypot(...minus(way, times(at.z, distance)));
    const edge = bearing.sizeMm[0] / 2;
    return (
        off > edge - BESIDE && off < edge + BESIDE && Math.abs(distance) < 13
    );
}

/** How far along its shaft another bearing is, if they share one. */
function alongShaft({ at }, other) {
    const way = minus(other.at.originMm, at.originMm);
    const distance = way.reduce((sum, each, i) => sum + each * at.z[i], 0);
    const off = minus(way, times(at.z, distance));
    return Math.hypot(...off) < SAME_SHAFT ? distance : undefined;
}

function times(vector, by) {
    return vector.map((each) => each * by);
}

function minus(a, b) {
    return a.map((each, i) => each - b[i]);
}
