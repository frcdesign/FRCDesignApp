import type { CheckId } from "./report.ts";

/** What a check can only touch on, for whoever has to decide. A leaf: the viewer reads it too. */
export interface Guide {
    title: string;
    points: string[];
}

export type GuideId =
    | "arm-drives"
    | "bearings"
    | "electronics"
    | "outside-frame"
    | "plates"
    | "sensing"
    | "simple"
    | "tubes";

export const GUIDES: Record<GuideId, Guide> = {
    "arm-drives": {
        title: "Driving an arm",
        points: [
            "Keep the pivot low, and as near the frame as what's under it allows. Everything on the arm gets lower and closer with it.",
            "Take the load from the last gear or sprocket to the arm by the shortest, stiffest way: bolt it to the arm's plate, or clamp both to one large tube shaft.",
            "Drive a wide arm on both sides, or by one stiff shaft across. A thin one winds up and bends over a long span.",
            "Put the biggest reduction last, so what's before it carries less. Chain suits it, with a way to take up its slack.",
            "To tighten a chain or belt, slide an idler along slots in both plates. Push it at both ends, each with a screw through a short piece of nut strip on the plate's inside, so it can't tilt.",
            "Gear it for the speed it needs. Too much gearing is slow, and harder to push back when it's hit.",
            "Give it solid stops at each end of its travel, on the robot's structure rather than something soft, such as a bumper.",
            "Measure where it is with an absolute encoder, on the arm itself or a shaft that turns less than once as it moves."
        ]
    },
    bearings: {
        title: "Holding bearings in",
        points: [
            "A tight hole lets go once the plate bends or the hole wears. Something has to overlap the bearing's edge.",
            "Two screws beside it in tapped holes, with heads that overlap its flange, hold it with the fewest parts.",
            "Where the plate's too thin to tap, put lock nuts on them. Bearing hats you buy or print work too.",
            "A short shaft between two plates bolted together needs nothing more: each plate traps its own bearing.",
            "Plates far apart outside the frame get hit and spread, so hold each bearing there to its own plate."
        ]
    },
    electronics: {
        title: "Laying out electronics",
        points: [
            "Lay the battery and every board flat, low in the robot. A board on edge is hard to reach, hard to wire and easy to hit.",
            "Short of room? Put one device over another on standoffs. That leaves a way for wires underneath, too.",
            "Leave room for wires to bend wherever they leave a device, most of all the thick ones for power.",
            "Put the main breaker where someone can reach it with the robot on the field, and the signal light where it's seen.",
            "Strap the battery to the robot itself, through slots in what it sits on.",
            "Put the IMU near the middle, away from motors and the battery's wires."
        ]
    },
    "outside-frame": {
        title: "Past the frame",
        points: [
            "What's past the frame gets hit by walls, other robots and the field. It lasts by bending and coming back, not by being stiff.",
            "Polycarbonate, about 1/4 in thick, is the usual choice. Aluminum the same size stays bent.",
            "Small aluminum plates can stiffen it where it's needed, such as around a pivot or bearing.",
            "A round aluminum bar across, ahead of everything else, takes the hits for what's behind it and holds the plates together.",
            "Keep motors, belts and wires on the inside of the plates, where they aren't what gets hit."
        ]
    },
    plates: {
        title: "Drawing a plate",
        points: [
            "Place every hole it needs first: bearings, motors, spacers and what mounts it. Only then draw its outline.",
            "Draw the outline as a string pulled around those holes, with the same wall around each. Let it dip in where a stretch has no holes.",
            "Join holes that are far apart with arms, rather than one sheet over everything between them.",
            "Give a plate only what it has to hold. One that reaches over to something else may be better as two, or not there at all.",
            "Then push the holes closer together. Turn the motor, fold the gears back over each other, and share spacers. A smaller plate is lighter, stiffer and easier to fit.",
            "Where that leaves lumps and dips, run its edges as long arcs from one group of holes to the next.",
            "Make two plates that do the same job the same plate, even if one has holes it doesn't use.",
            "Hook a plate over the tube it's on, or rest it on something, so that its screws don't take all the load.",
            "Pocket a small plate with ribs from hole to hole. For a big one, pick a pattern, such as triangles or squares on their corners, and give each hole a round tab no bigger than its screw needs.",
            "Put screw heads on the outside, where a tool gets to them."
        ]
    },
    sensing: {
        title: "Sensing a game piece",
        points: [
            "Point the sensor at the piece where it's always in the way, and not at a hole or gap in it.",
            "Use a distance sensor where only one side can hold something, and a beam break where both can.",
            "Two sensors, one just past each end of where it should be, tell which way it's off. A wheel or belt along it can then center it.",
            "Mount it where the piece can't hit it, and leave its view clear in every position."
        ]
    },
    simple: {
        title: "Keeping it simple, light and low",
        points: [
            "Before you add a part, see if one that's already there can do its job. Each one left out is one less to make, carry and fix.",
            "Not every roller needs a motor. The game piece can turn the one across from the driven one. A little drag on it helps keep the piece from only spinning in place.",
            "Run one long screw through a whole stack, with plain spacers between its plates. It takes the place of two short screws and a tapped standoff, and can hold the stack to what it's on.",
            "Give each part only the material that what it holds needs.",
            "Put what's heavy low and near the middle, motors and the battery first. A belt or chain can reach what has to be high or far out.",
            "Weight that moves costs the most. On an arm or a lift, it needs more motor as well."
        ]
    },
    tubes: {
        title: "Using tube",
        points: [
            "Use prepunched tube. Its holes fit most parts, and let you move things later.",
            "Where a tube ends at a plate, put a tube plug in its end and screw through the plate into it. It's quick, square and stiff, and comes apart.",
            "A tube with a plug in each end, across between two plates, keeps them square and is somewhere to mount things.",
            "Don't clamp both walls of thin tube without something inside: a plug, a block or a spacer."
        ]
    }
};

const GUIDE_FOR: Partial<Record<CheckId, GuideId>> = {
    "arm-drive": "arm-drives",
    "arm-encoder": "arm-drives",
    balance: "simple",
    battery: "electronics",
    "bearing-retention": "bearings",
    "custom-tube": "tubes",
    imu: "electronics",
    "outside-frame": "outside-frame",
    "piece-sensor": "sensing",
    "plate-size": "plates",
    "through-screw": "simple",
    "thin-jackshaft": "arm-drives",
    "tube-crush": "tubes",
    "tube-plug": "tubes",
    "upright-electronics": "electronics",
    "wire-room": "electronics"
};

export function guideFor(check: CheckId): GuideId | undefined {
    return GUIDE_FOR[check];
}
