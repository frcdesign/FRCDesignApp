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
    | "tubes";

export const GUIDES: Record<GuideId, Guide> = {
    "arm-drives": {
        title: "Driving an arm",
        points: [
            "Put the pivot as low and as near the bumpers as what's under it allows. Everything on the arm gets closer and lower with it.",
            "One good way: a large tube shaft, such as WCP's HXL or REV's MAXSpline, is the pivot. Clamp a collar to it at each arm, and bolt the arm's plate to the collar.",
            "The other: bolt a big sprocket to each arm's plate, and let them turn on bearings around a fixed shaft, with chain to both sides. Pick one, since both together only add parts.",
            "Don't run 1/2 in hex across the robot. It's strong enough to turn a roller, but winds up and bends between two sides of an arm.",
            "The gearbox can hang on a large tube shaft, in the middle. Fold it up low behind the frame's front tube, and zip tie it there, just enough to stop it turning.",
            "Make chain the last stage, about 2:1, such as 18 teeth to 36. Take up its slack with a cam that turns against it and clamps there. A tensioner in the chain needs a much longer run.",
            "An intake's pivot is usually geared 30:1 to 40:1 in all, with its chain. More is slow, and harder to push back when it's hit.",
            "Rest the arm on hard stops bolted to the robot's side plates. Bumpers give, so an arm that rests on them is never in the same place twice. Leave room over them.",
            "Measure where the arm is with an absolute encoder. It can be on the gearbox's last shaft, if that turns less than once as the arm moves."
        ]
    },
    bearings: {
        title: "Holding bearings in",
        points: [
            "A tight hole lets go once the plate bends or the hole wears. Something has to overlap the bearing's edge.",
            "Best is two or more screws beside it, all the way through, with their heads on one side and lock nuts on the other.",
            "Next best is screws into tapped holes, where a nut doesn't fit.",
            "After those come bearing hats you buy, then ones you print.",
            "Inside the frame, two plates with the bearing trapped between them can be enough. Outside it they get hit and spread apart, so hold each bearing to its own plate."
        ]
    },
    electronics: {
        title: "Laying out electronics",
        points: [
            "Lay the battery and every board flat, low in the robot. A board on edge is hard to reach, hard to wire and easy to hit.",
            "Short of room? Put one device over another on standoffs, such as the power distribution hub over the IMU. That leaves a way for wires underneath, too.",
            "Leave room along both long sides of the power distribution hub. Its wires leave from both, and need to bend.",
            "Put the main breaker where someone can reach it with the robot on the field, and the signal light where it's seen.",
            "Put the IMU in the middle, away from motors and the battery's wires."
        ]
    },
    "outside-frame": {
        title: "Past the frame",
        points: [
            "What's past the frame gets hit by walls, other robots and the field. It lasts by bending and coming back, not by being stiff.",
            "Polycarbonate, about 1/4 in thick, is the usual choice. Aluminum the same size stays bent.",
            "Small aluminum plates can stiffen it where it's needed, such as around a pivot or bearing.",
            "Keep motors, belts and wires on the inside of the plates, where they aren't what gets hit."
        ]
    },
    plates: {
        title: "Drawing a plate",
        points: [
            "Place every hole it needs first: bearings, motors, spacers and what mounts it. Only then draw its outline.",
            "Draw the outline as a string pulled around those holes, with the same wall around each. Let it dip in where a stretch has no holes.",
            "Then push the holes closer together. Turn the motor, fold the gears back over each other, and share spacers. A smaller plate is lighter, stiffer and easier to fit.",
            "Pocket what's left only if its weight matters."
        ]
    },
    sensing: {
        title: "Sensing a game piece",
        points: [
            "Point the sensor at the piece's widest side, where it's always in the way. Look across a pipe, not down its end, which is mostly a hole.",
            "Two sensors along it, a little further apart than it's long, can center it. While one sees it, move it away from that one. When neither does, it's in the middle.",
            "Use a distance sensor where only one side can hold something, and a beam break where both can.",
            "Mount it where the piece can't hit it, and leave its view clear in every position. A printed bracket can aim it over what's in the way."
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
    battery: "electronics",
    "bearing-retention": "bearings",
    "custom-tube": "tubes",
    imu: "electronics",
    "outside-frame": "outside-frame",
    "piece-sensor": "sensing",
    "plate-size": "plates",
    "thin-jackshaft": "arm-drives",
    "tube-crush": "tubes",
    "tube-plug": "tubes",
    "upright-electronics": "electronics",
    "wire-room": "electronics"
};

export function guideFor(check: CheckId): GuideId | undefined {
    return GUIDE_FOR[check];
}
