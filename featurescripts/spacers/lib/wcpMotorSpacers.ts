/**
 * The shapes of WCP's motor spacers, from their STEP files, in inches (see spacers.md). Each lies on what it's screwed to at Z = 0, its
 * boss below, with its motor on top.
 */

/** Where a line ends, or an arc, then a point halfway along it */
type LoopPoint = readonly number[];
type Loop = readonly LoopPoint[];

/** `loop` cut from `from` to `to`, turned to each of `turns`, in degrees. */
export interface Pocket {
    loop: Loop;
    from: number;
    to: number;
    turns: readonly number[];
}

export interface MotorSpacerShape {
    /** Half its section, as [radius, height], or only its boss's where it has an outline */
    profile: Loop;
    /** An outline that isn't round, with the diameter of its bore */
    outline?: { loop: Loop; bore: number };
    pockets: readonly Pocket[];
    /** Their centers, then how high the plate is there, where that isn't its top */
    holes: readonly LoopPoint[];
}

const radians = (degrees: number): number => (degrees * Math.PI) / 180;
const rounded = (value: number): number => Math.round(value * 1e4) / 1e4 + 0;
const around = ([x, y]: LoopPoint, radius: number, angle: number): [number, number] => [x! + radius * Math.cos(radians(angle)), y! + radius * Math.sin(radians(angle))];
const arc = (center: LoopPoint, radius: number, from: number, to: number): LoopPoint => [...around(center, radius, to), ...around(center, radius, (from + to) / 2)];
const onCircle = (diameter: number, angles: readonly number[]): LoopPoint[] => angles.map((angle) => around([0, 0], diameter / 2, angle).map(rounded));
const turnedAbout = (count: number, start = 0): number[] => Array.from({ length: count }, (_, index) => start + (index * 360) / count);

const flipY = (loop: Loop): Loop => loop.map((point) => point.map((value, index) => (index % 2 ? -value : value)));

/** A little smaller, so its walls aren't on those of the pocket it's at the bottom of. */
function inset(loop: Loop): Loop {
    const center = [0, 1].map((axis) => loop.reduce((sum, point) => sum + point[axis]!, 0) / loop.length);
    return loop.map((point) => point.map((value, index) => center[index % 2]! + (value - center[index % 2]!) * 0.997));
}

const roundLoop = (loop: Loop): Loop => loop.map((point) => point.map(rounded));

/** How far short of touching the outside a flare stops, in degrees. */
const FLARE_GAP = 15;

/** What's cut away around a screw's hole, `hole` out along Y: a circle which flares to the outside, about `flare` on its right. */
function relief(hole: number, radius: number, flare: { center: readonly [number, number]; radius: number }): Loop {
    const [x, y] = flare.center;
    const toHole = (Math.atan2(hole - y, -x) * 180) / Math.PI + 360;
    const toOutside = (Math.atan2(y, x) * 180) / Math.PI + FLARE_GAP;
    const half = (Math.atan2(y - hole, x) * 180) / Math.PI;
    const right = arc(flare.center, flare.radius, toHole, toOutside);
    const [endX, endY, middleX, middleY] = right;
    const inner = around([x, y], flare.radius, toHole);
    return [
        [-inner[0], inner[1], -middleX!, middleY!],
        arc([0, hole], radius, 180 - half, 360 + half),
        [endX!, endY!, middleX!, middleY!],
        [endX!, 1.5],
        [-endX!, 1.5],
        [-endX!, endY!]
    ];
}

/** A round one, its boss 1/8 in deep, with a wider bore from `step` up */
const roundProfile = (radius: number, length: number, step: number): Loop => [
    [0.325, -0.125],
    [0.365, -0.125],
    [0.375, -0.115],
    [0.375, 0],
    [radius - 0.01, 0],
    [radius, 0.01],
    [radius, length - 0.01],
    [radius - 0.01, length],
    [0.386, length],
    [0.376, length - 0.01],
    [0.376, step],
    [0.325, step]
];

const X60_RELIEF = relief(1, 0.19, { center: [0.2344, 1.0938], radius: 0.0625 });
const X60_POCKET: Loop = [
    [0.1038, 0.426, 0.0515, 0.4597],
    [0.1232, 0.4209, 0.1135, 0.4236],
    [0.2321, 0.4645, 0.1852, 0.4238],
    [0.3619, 0.6893],
    [0.3746, 0.7368, 0.3714, 0.7122],
    [0.3615, 0.7848, 0.3713, 0.7617],
    [0.3583, 0.9415, 0.3395, 0.8627],
    [0.3695, 0.9861, 0.3667, 0.9631],
    [0.3, 1.0776, 0.3501, 1.0436],
    [0.279, 1.0832, 0.2895, 1.0805],
    [0.1604, 0.9945, 0.1984, 1.0673],
    [0.0793, 0.8605, 0.1373, 0.9169],
    [0.0312, 0.7779, 0.0441, 0.8256],
    [0.0312, 0.5183]
];
const X60_POCKET_BOTTOM: Loop = [
    [0.3111, 0.6013],
    [0.3238, 0.6488, 0.3205, 0.6242],
    [0.3029, 0.7082, 0.3184, 0.6802],
    [0.2747, 0.752, 0.2877, 0.7293],
    [0.138, 0.7886, 0.2146, 0.8008],
    [0.0917, 0.7648, 0.1155, 0.7755],
    [0.0312, 0.6762, 0.0478, 0.7298],
    [0.0312, 0.5183],
    [0.1038, 0.426, 0.0515, 0.4597],
    [0.1232, 0.4209, 0.1135, 0.4236],
    [0.2321, 0.4645, 0.1852, 0.4238]
];
const X44_RELIEF = relief(0.6875, 0.19, { center: [0.1997, 0.8016], radius: 0.04 });
const X44_POCKET: Loop = [
    [0.1302, 0.4187, 0.1135, 0.4236],
    [0.2145, 0.4808, 0.1881, 0.4284],
    [0.2055, 0.5138, 0.2123, 0.4979],
    [0.1959, 0.5329, 0.2004, 0.5232],
    [0.0968, 0.5595, 0.1528, 0.5704],
    [0.0789, 0.5477, 0.0881, 0.5533],
    [0.0966, 0.4277, 0.0466, 0.4817]
];

const x60 = (length: number, step: number, relieved: number, ledge: number): MotorSpacerShape => ({
    profile: roundProfile(1.1811, length, step),
    pockets: [
        { loop: X60_RELIEF, from: -0.1, to: relieved, turns: turnedAbout(12) },
        { loop: X60_POCKET, from: ledge, to: length + 0.1, turns: turnedAbout(12) },
        { loop: inset(X60_POCKET_BOTTOM), from: 0.0625, to: length + 0.1, turns: turnedAbout(12) }
    ],
    holes: onCircle(2, turnedAbout(12))
});
const x44 = (length: number, step: number, relieved: number): MotorSpacerShape => ({
    profile: roundProfile(0.8661, length, step),
    pockets: [
        { loop: X44_RELIEF, from: -0.1, to: relieved, turns: turnedAbout(6) },
        { loop: X44_POCKET, from: relieved + 0.0625, to: length + 0.1, turns: turnedAbout(12) }
    ],
    holes: onCircle(1.375, turnedAbout(12))
});

// WCP-1733's lugs are at each end along X
const LUG_TOP: Loop = [
    [1.3143, 0.1414, 1.25, 0],
    arc([1.2117, 0.2592], 0.15625, -48.9, 46.3 - FLARE_GAP),
    [2, 0.4],
    [2, -0.4],
    around([1.2117, -0.2592], 0.15625, FLARE_GAP - 46.3),
    [1.3143, -0.1414, ...around([1.2117, -0.2592], 0.15625, 8.8)]
];
const CORNER_POCKET: Loop = [
    [0.4095, 1.0483, 0.2941, 0.9651],
    arc([0.4, 1.078], 0.03125, -72.3, 69.7 - FLARE_GAP),
    [0.6, 1.4],
    [1.5, 1],
    around([1.0772, 0.5608], 0.03125, 46.3 + FLARE_GAP),
    [1.0476, 0.551, 1.0578, 0.5852],
    [0.8299, 0.25, 1.0157, 0.3449],
    [0.4841, 0.25],
    [0.4077, 0.2895, 0.4411, 0.2605],
    [0.2895, 0.4077, 0.3536, 0.3536],
    [0.25, 0.4841, 0.2605, 0.4411],
    [0.25, 0.8299]
];
const TOP_POCKET: Loop = [
    [0.1875, 0.6887, 0.174, 0.6175],
    [0.3542, 0.7482, 0.2497, 0.7775],
    [0.5, 0.6785, 0.4192, 0.6968],
    [0.5701, 0.6921, 0.5357, 0.682],
    [0.6921, 0.5701, 0.6715, 0.6715],
    [0.7482, 0.3542, 0.6845, 0.4529],
    [0.6887, 0.1875, 0.7776, 0.25],
    [0.5568, 0.1345, 0.6175, 0.174],
    [0.4915, 0.1079, 0.5267, 0.1148],
    [0.4047, 0.1661, 0.4393, 0.1238],
    [0.1661, 0.4047, 0.3094, 0.3094],
    [0.1345, 0.5568, 0.1099, 0.4724]
];
const LUG_POCKET: Loop = [
    [1.0278, 0.4052, 1.0072, 0.3766],
    [1.1735, 0.4255, 1.0957, 0.4506],
    [1.2765, 0.3269],
    [1.2733, 0.1885, 1.3054, 0.257],
    [1.2459, 0.1606, 1.2591, 0.1751],
    [1.1741, 0.1271, 1.2137, 0.1359],
    [1.1161, 0.1473, 1.1434, 0.1323],
    [1.0262, 0.1857, 1.0737, 0.1724],
    [0.9816, 0.3523, 0.9488, 0.2542]
];
const bothWays = (pocket: Omit<Pocket, "turns">): Pocket[] => [pocket, { ...pocket, loop: flipY(pocket.loop) }].map((each) => ({ ...each, turns: [0, 180] }));

const X60_X44: MotorSpacerShape = {
    profile: [
        [0, -0.125],
        [0.4365, -0.125],
        [0.4365, 0.05],
        [0, 0.05]
    ],
    outline: { bore: 0.752, loop: [
        [0.8164, 0.8535],
        [-0.8164, 0.8535, 0, 1.1811],
        [-1.5671, 0.1355],
        [-1.5671, -0.1355, -1.625, 0],
        [-0.8164, -0.8535],
        [0.8164, -0.8535, 0, -1.1811],
        [1.5671, -0.1355],
        [1.5671, 0.1355, 1.625, 0]
    ] },
    pockets: [
        { loop: LUG_TOP, from: 0.25, to: 0.725, turns: [0, 180] },
        ...bothWays({ loop: CORNER_POCKET, from: -0.1, to: 0.375 }),
        ...bothWays({ loop: TOP_POCKET, from: 0.4375, to: 0.725 }),
        ...bothWays({ loop: LUG_POCKET, from: 0.4375, to: 0.725 }),
        {
            loop: [
                [1, 0.1875],
                [0.6875, 0.1875],
                [0.6875, -0.1875, 0.5, 0],
                [1, -0.1875],
                [1, 0.1875, 1.1875, 0]
            ],
            from: -0.1,
            to: 0.375,
            turns: [0, 180]
        },
        {
            loop: [
                [0.1875, 1.5],
                [-0.1875, 1.5],
                [-0.1875, 0.6875],
                [0.1875, 0.6875, 0, 0.5]
            ],
            from: -0.1,
            to: 0.375,
            turns: [0, 180]
        }
    ],
    holes: [...onCircle(2, turnedAbout(12)), ...onCircle(1.375, turnedAbout(4)), ...onCircle(2.875, [0, 180]).map((center) => [...center, 0.25])]
};

const tidy = (shape: MotorSpacerShape): MotorSpacerShape => ({ ...shape, pockets: shape.pockets.map((pocket) => ({ ...pocket, loop: roundLoop(pocket.loop) })) });

export const WCP_MOTOR_SPACERS = {
    X60_QUARTER: tidy(x60(0.25, 0.0525, 0.125, 0.1875)),
    X60_HALF: tidy(x60(0.5, 0.125, 0.25, 0.3125)),
    X44_QUARTER: tidy(x44(0.25, 0.0525, 0.125)),
    X44_HALF: tidy(x44(0.5, 0.3025, 0.25)),
    X60_X44: tidy(X60_X44)
};
