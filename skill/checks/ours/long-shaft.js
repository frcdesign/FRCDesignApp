/** Shafts that go a long way between bearings for how thin they are. */

/** How many times its width a shaft can go before it bends too far: 18 in for a 1/2 in one. Assumed. */
const SLENDER = 36;

export default {
    api: 1,
    check({ shafts, length, report }) {
        for (const shaft of shafts) {
            const { name, longestSpanMm, diameterMm, at } = shaft;
            if (!longestSpanMm || longestSpanMm < SLENDER * diameterMm) {
                continue;
            }
            report({
                parts: [shaft],
                message: `${name} is thin for the ${length(longestSpanMm)} between its bearings.`,
                fix: "Consider holding it in the middle too, with a bearing in a plate. It bends when something pushes on it.",
                atMm: at.originMm
            });
        }
    }
};
