/** Screws and nuts that hang down from a belly pan, where they catch on the field. */

/** How far below a plate a #10 or 1/4 in button head hangs, in millimeters, with a little to spare. */
const BUTTON_HEAD = 3.5;
/** How high above the floor a plate can be and still catch on what's on the field, in millimeters: 3 in. Assumed. */
const LOW = 76;

/** Whether a plate is flat, low, and holds electronics. */
function isPan({ shape, at, boxMm, joined }) {
    return (
        shape === "plate" &&
        Math.abs(at.z[2]) > 0.99 &&
        boxMm[0][2] < LOW &&
        joined.some(({ electrical }) => electrical)
    );
}

/** Whether a part is no lower than a plate, so that what hangs down hangs from the plate. */
const isNotUnder = (pan) => (part) => part.boxMm[0][2] > pan.boxMm[0][2] - 0.1;

export default {
    api: 1,
    check({ kind, parts, fasteners, length, listed, report }) {
        // Only these are drawn at their height from the floor
        if (kind !== "robot" && kind !== "drivetrain") return;
        for (const pan of parts.filter(isPan)) {
            const under = (part) => pan.boxMm[0][2] - part.boxMm[0][2];
            const hanging = fasteners
                .filter(
                    ({ holds }) =>
                        holds?.includes(pan) && holds.every(isNotUnder(pan))
                )
                .flatMap((screw) => [screw, ...screw.nuts])
                .filter((part) => under(part) > BUTTON_HEAD);
            if (!hanging.length) continue;
            const most = Math.max(...hanging.map(under));
            report({
                parts: [...hanging, pan],
                message: `${listed(hanging)} ${hanging.length > 1 ? "hang" : "hangs"} up to ${length(most)} below ${pan.name}.`,
                fix: "Consider button heads below and nuts on top, where that's easy. It matters most in a season with bumps or ramps to drive over.",
                atMm: hanging[0].at.originMm
            });
        }
    }
};
