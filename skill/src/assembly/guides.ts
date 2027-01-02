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
    | "fastening"
    | "mechanisms"
    | "motors"
    | "outside-frame"
    | "plates"
    | "prints"
    | "ratios"
    | "sensing"
    | "simple"
    | "symmetry"
    | "tubes";

export const GUIDES: Record<GuideId, Guide> = {
    "arm-drives": {
        title: "Driving an arm",
        points: [
            "Keep the pivot low, and as near the frame as what's under it allows. Everything on the arm gets lower and closer with it.",
            "Take the load from the last gear or sprocket to the arm by the shortest, stiffest way: bolt it to the arm's plate, or clamp both to one large tube shaft.",
            "Put the pivot's two bearings as far apart as there's room for. The further the arm hangs out past them, the more each has to take.",
            "On a lift, make the carriage and the arm's gearbox one box: sides that run from the lift's bearings out to both gearbox plates. Hold the front plate on from the front, so the gears come out with the carriage still on the lift.",
            "Clamp a pivot tube, its spacers and the arm's plates together with one long bolt down the middle. The tube takes the load, the bolt only squeezes, and one nut lets the arm off.",
            "Drive a wide arm on both sides, or by one stiff shaft across. A thin one twists and bends over a long span.",
            "Put the biggest reduction last, so what's before it carries less. Chain suits it, with a way to take up its slack.",
            "A short chain can do without a tensioner if its sprockets are spaced for a whole, even number of links. Work that out before cutting the plates, as nothing takes up its wear.",
            "Two flanged bearings side by side on one standoff, flanges outward, make an idler for small chain from parts you already have.",
            "On an arm that extends, put a joint's motor on the stage the joint is on, at its far end. The weight stays low, and the chain stays the same length.",
            "To tighten a chain or belt, slide an idler along slots in both plates. Push it at both ends, each with a screw through a short piece of nut strip on the plate's inside, so it can't tilt.",
            "Put a tensioner that's part of the chain near one end of it, where a tool gets to it, and never where it would meet a sprocket.",
            "Where two motors share a belt, put an idler between them that presses it back. It goes further around each pulley, so it slips less.",
            "Make an idler about twice as wide as its chain, so that the chain stays on when something shifts.",
            "Gear it for the speed it needs. Too much gearing is slow, and harder to push back when it's hit.",
            "Give it solid stops at each end of its travel, on the robot's structure rather than something soft, such as a bumper.",
            "Measure where it is with an absolute encoder, on the arm itself or a shaft that turns less than once as it moves."
        ]
    },
    bearings: {
        title: "Holding bearings in",
        points: [
            "A tight hole lets go once the plate bends or the hole wears. Something has to overlap the bearing's edge.",
            "Two screws beside it, with heads that overlap its flange and lock nuts behind, hold it with the fewest parts.",
            "Where there's no room behind the plate for a nut, tap the plate. Bearing hats you buy or print work too.",
            "A thin bearing with no flange needs an edge on each side. Put screws with washers over its outer ring on one, and a spacer against its inner ring on the other.",
            "A short shaft between two plates bolted together needs nothing more: each plate traps its own bearing.",
            "Plates far apart outside the frame get hit and spread, so hold each bearing there to its own plate.",
            "Put a gear, sprocket or pulley between its shaft's two bearings. Hung out past them, it's a lever: twice as far out as they are apart, the nearest bearing takes three times the load."
        ]
    },
    electronics: {
        title: "Laying out electronics",
        points: [
            "Lay the battery and every board flat, low in the robot. A board on edge is hard to reach, hard to wire and easy to hit.",
            "Short of room? Put one device over another on standoffs. That leaves a way for wires underneath, too.",
            "Turn each motor so that its wires come out toward the inside of the robot, where nothing hits them.",
            "Leave room for wires to bend wherever they leave a device, most of all the thick ones for power.",
            "Put the main breaker where someone can reach it with the robot on the field, and the signal light high up, where it's seen from all around.",
            "Put button heads below the belly pan and nuts on top where that's easy. What hangs down can catch on bumps or ramps, but a flat field is kinder, so don't mount something oddly just for this.",
            "Strap the battery to the robot itself, through slots in what it sits on.",
            "Put the IMU near the middle, away from motors and the battery's wires."
        ]
    },
    fastening: {
        title: "Screws, nuts and rivets",
        points: [
            "Put a lock nut on a screw wherever one fits, rather than tapping a plate. It doesn't shake loose, and there's nothing to tap or strip.",
            "Put heads on the outside and nuts on the inside. A driver gets to a screw more easily than a wrench does.",
            "Use button heads behind the bumpers too, rather than countersinking a plate for flat ones. Leave the bumpers a small gap for them.",
            "Pick a screw that reaches the far side of a nut strip. More threads share the load, and aluminum ones strip easily.",
            "Run a screw all the way through what it holds. It clamps everything together, which one into a plug or a countersink doesn't.",
            "Put two or three screws in each tube at a joint. Rivet only where a nut would hit something, such as an elevator's rollers at the end of a bracket, or where no tool reaches.",
            "Put a plate on both sides of a joint. The two make it stiff on their own, and then it needs no plug or block.",
            "Drill a hole for a driver in whatever slides in front of a screw. Then there's a position where you can reach it."
        ]
    },
    mechanisms: {
        title: "Dividing up a robot",
        points: [
            "Start with what the team already calls things: drivetrain, bumpers, intake, elevator, arm, climber. Make each an assembly, and put everything on the robot in one of them.",
            "Inside those, make an assembly of each unit you'd build, or take to a bench, by itself: a gearbox, an elevator's outer and inner stages, a roller, a claw.",
            "Give a gearbox everything from the motor to what it turns: its gears, the last chain or belt with both sprockets, the shaft or pivot, and the encoder.",
            "Keep what mounts a mechanism with it, such as its screws, plates and braces. Then it's clear what comes off with it, and who's making what.",
            "What moves on its own is easier to work with as its own assembly, even when it sits on another mechanism, such as a hood on a shooter.",
            "Model what you make more than one of once and use it again, such as two climber arms.",
            "Number the parts you make so the number says the mechanism, such as 02 for the arm and 0201 for its first part. Then anyone holding a plate knows where it goes.",
            "Group by what works together, not by kind. All of the robot's bearings aren't a unit.",
            "Stop where it stops helping. A few spacers on a shaft are only a folder."
        ]
    },
    motors: {
        title: "Mounting motors",
        points: [
            "Make the hole in a motor's plate bigger than its pinion or pulley, so that the motor comes out with it still on. That's quicker at an event, and easier to put together.",
            "It matters most with another plate across from it, where nothing reaches in between.",
            "Where the motor's screws leave no room for that, make the other plate's hole big enough instead."
        ]
    },
    "outside-frame": {
        title: "Past the frame",
        points: [
            "What's past the frame gets hit by walls, other robots and the field. It lasts by bending and coming back, not by being stiff.",
            "Polycarbonate, about 1/4 in thick, is the usual choice. Aluminum the same size stays bent.",
            "Small aluminum plates can stiffen it where it's needed, such as around a pivot or bearing.",
            "A round polycarbonate bar across, ahead of everything else, takes the hits for what's behind it and holds the plates together.",
            "Keep motors, belts and wires on the inside of the plates, where they aren't what gets hit."
        ]
    },
    plates: {
        title: "Drawing a plate",
        points: [
            "Place every hole it needs first: bearings, motors, spacers and what mounts it. Only then draw its outline.",
            "Then draw a larger circle around each, the same size for every hole of one size.",
            "Then join the outermost circles with straight lines that just touch them. Where a hole ends up too near a line, give it a circle too, and draw the line again around that.",
            "That's all most plates need. `assembly plate` does it, and says which holes are on the edge.",
            "Go around the whole of a motor in one circle, and run straight lines from it that just touch the circle. Don't pull the edge around its screws. Do the same for anything else that's round, such as a collar.",
            "Where it's screwed to a box tube, draw a rectangle as wide as the tube, far enough along to take its screws, and run the lines to that. Flush with the tube, its edge shows that it's on straight. Some teams leave it a little short of the tube's sides instead.",
            "Join holes that are far apart with arms, rather than one sheet over everything between them.",
            "Give a plate only what it has to hold. One that reaches over to something else may be better as two, or not there at all.",
            "Then push the holes closer together. Turn the motor, fold the gears back over each other, and share spacers. A smaller plate is lighter, stiffer and easier to fit.",
            "Last, and only if you want to, bend a long line into an arc that still just touches both of its circles. It's mostly for looks, and saves a little weight. One long arc looks better than several small dips.",
            "Round every corner on the edge and in each pocket: about 1/4 in outside, and 5/32 in where a bit goes around it. Where an arc meets a circle or a straight edge, make them tangent.",
            "Leave no sharp points or thin hooks, which cut hands. End each in a round nub.",
            "Make two plates that do the same job the same plate, even if one has holes it doesn't use.",
            "A router leaves inside corners round. Where something square fits into one, such as a notch over a tube, give it a dog ear.",
            "Hook a plate over the tube it's on, or rest it on something, so that its screws don't take all the load.",
            "Pocket a gearbox's plates, and any other aluminum ones that aren't small. Teams usually cut away about half to two thirds of what's inside the edge.",
            "Leave plastic plates whole. Pockets save little there, and make them bend far more.",
            "Run at least two ribs, from different sides, to each hole that isn't at the edge. On one rib, it bends with every load.",
            "Run ribs from hole to hole, or to the middle of an arc on the edge.",
            "Don't make up a point for a rib to end at, in open plate or along an edge, unless there's no hole near. A long, narrow arm needs some along its edges, for ribs that go back and forth.",
            "Where a bearing or tube has screws all around it, treat them as one round thing. Curve the plate's edge around all of it, and run ribs out from it. Ribs from screw to screw only make the edge flat.",
            "Let a pocket's side go around a screw, with one size of round corner. Teams leave about 0.15 in around screws, and 0.19 in around bearings.",
            "Start with ribs 3/16 in wide. In aluminum 1/8 to 1/4 in thick, teams use 0.15 to 0.19 in for most, and 0.25 to 0.5 in where a plate gets hit or pulls hard, such as an intake's or a climber's.",
            "Make triangles where only the plate holds things in place. A pocket with four sides leans over when it's pushed on, and one with three can't. Four sides are fine where the plate is screwed along a tube, which holds it square.",
            "Ask what each rib holds still. A truss's are placed so that no two holes move much against each other when one is pushed on, so take away any that wouldn't change that.",
            "Cut what's outside the holes before you pocket what's inside. It saves more weight, for less strength.",
            "Keep a long side straight from end to end. Give everything along it circles of one size, and put fillets only at its corners.",
            "Go by how the ribs look first, and the load second. Each rib divides two pockets. One too close to a wall or another rib only leaves a solid patch between them, so leave it out. Leave nothing much bigger than the rest.",
            "Fill in any pocket that's hardly bigger than the bit. It takes time to cut, and saves nothing.",
            "Run a belly pan's edges square to the frame, and cut square notches for the swerve modules.",
            "Only a big plate needs a pattern, such as squares on their corners for a belly pan, ribs side by side, or arcs around a shooter's pivot. Give each hole a round tab no bigger than its screw needs."
        ]
    },
    prints: {
        title: "3D printing parts",
        points: [
            "Don't print a gearbox's plates. They flex under load, and then the gears move apart and skip. Cut them from 1/4 in aluminum.",
            "Print pulleys, spacers, sensor mounts and other small parts rather than buying or cutting them. It's cheap, quick and any size you like.",
            "A hex shaft rounds out a printed bore. Press a metal print adapter into the pulley or gear, and make it big enough to leave a thick wall around that.",
            "Give a printed pulley a flange on each side. Without them the belt walks off its edge, and wears away.",
            "Hold a motor off its plate with one printed spacer shaped like a C, open where its belt leaves, rather than a standoff on each screw. It's one part, and can reach out past the motor to steady it.",
            "Buy the metal one where a pulley is too small for an adapter, such as on a motor.",
            "Use metal gears and pulleys where the load is high, such as in a claw that squeezes hard, and wheels with a hex bore on hex shaft.",
            "Printed gears need big teeth, such as 10 DP, an adapter, and more width than metal ones.",
            "Printed hubs in the ends of a tube, on bearings, make a roller that turns on a shaft that doesn't."
        ]
    },
    ratios: {
        title: "Choosing a gear ratio",
        points: [
            "Gearing trades speed for strength. Twice the reduction holds twice as much, and takes twice as long to move.",
            "Start with how long the move should take, then see if the motor can hold the weight at that ratio. If it can't do both, it needs another motor or less weight, not another ratio.",
            "Work out the weight where it's hardest to hold: for an arm, straight out to its side.",
            "A motor that pushes without turning makes only heat. Keep what it takes to hold still well under what it could give, or let a spring or counterweight take the load.",
            "Plan for well under the free speed, and leave plenty of strength over what holding takes, since speeding up and friction need some too.",
            "Split a big reduction into stages. One small pulley or sprocket beside a huge one has few teeth doing the work, and they skip.",
            "Try the numbers yourself: multiply driven teeth over driving teeth for each stage."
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
            "Hold a part on a shaft with one collar and a printed spacer, rather than two collars side by side.",
            "Give each part only the material that what it holds needs.",
            "Put what's heavy low and near the middle, motors and the battery first. A belt or chain can reach what has to be high or far out.",
            "Weight that moves costs the most. On an arm or a lift, it needs more motor as well."
        ]
    },
    symmetry: {
        title: "Making both sides the same",
        points: [
            "Most mechanisms do the same thing on both sides, so start from the middle and mirror what you put on one side.",
            "Plates that are the same are quicker to draw and cut, and one spare fits either side.",
            "A plate that's nearly the same both ways around will be put in the wrong way around. Make it fully the same, or so different that it only goes in one way.",
            "What goes across between two sides, such as a shaft or a roller, binds if its holes don't line up.",
            "Not everything should match. A motor, a gearbox or an encoder often goes on one side only. If its holes are in both plates, they can still be the same part.",
            "Where one side has to differ, know why, so that you can tell a choice from a mistake."
        ]
    },
    tubes: {
        title: "Using tube",
        points: [
            "Use prepunched tube. Its holes fit most parts, and let you move things later.",
            "Cut tubes to whole or half inches. Before you settle on another length, see if what's around it could move instead. A block's lip isn't a good reason, since the block can go without.",
            "Where a tube ends at a plate, put a tube plug in its end and screw through the plate into it. It's quick, square and stiff, and comes apart.",
            "A tube with a plug in each end, across between two plates, keeps them square and is somewhere to mount things.",
            "Leave a plug out where every screw into it goes through the tube's side. A short 3D printed block in the tube's end, with screws through it into nuts, does the same job and is cheaper and lighter. Give it a lip as wide as the tube, so that it can't slide in.",
            "A screw straight through both walls is fine for most things. To tighten it hard on thin tube, make its hole in the near wall big enough for the head to clamp the far one, or put a short printed block in the tube's end.",
            "Where a block at a tube's end can reach more of the screws through it, make it long enough to. Not every screw needs one.",
            "Don't put a block on its own in the middle of a tube. It's hard to put there, and adds weight for little."
        ]
    }
};

const GUIDE_FOR: Partial<Record<CheckId, GuideId>> = {
    "arm-drive": "arm-drives",
    "arm-encoder": "arm-drives",
    battery: "electronics",
    "battery-access": "electronics",
    "bushing-speed": "bearings",
    "crush-block": "tubes",
    "ground-clearance": "electronics",
    "hard-stop": "arm-drives",
    "custom-tube": "tubes",
    imu: "electronics",
    "outside-frame": "outside-frame",
    "pan-snag": "electronics",
    "piece-sensor": "sensing",
    "plate-dips": "plates",
    "plate-motor": "plates",
    "plate-pockets": "plates",
    "plate-joins": "plates",
    "plate-round": "plates",
    "plate-size": "plates",
    "plate-tube": "plates",
    "plate-flimsy": "plates",
    "plate-rib": "plates",
    "nut-side": "fastening",
    "run-wrap": "ratios",
    "screw-alone": "fastening",
    "screw-overhang": "bearings",
    "shaft-overhang": "bearings",
    "shaft-support": "bearings",
    "no-mechanism": "mechanisms",
    "paired-collars": "simple",
    "small-pocket": "plates",
    "strip-thread": "fastening",
    "tapped-plate": "fastening",
    "tensioner-place": "arm-drives",
    "motor-bore": "motors",
    "motor-load": "ratios",
    "gear-strength": "ratios",
    "shaft-strength": "arm-drives",
    "motor-spacer": "prints",
    "print-bore": "prints",
    "print-flange": "prints",
    "print-gearbox": "prints",
    "print-teeth": "prints",
    "through-screw": "simple",
    "thin-jackshaft": "arm-drives",
    lookalike: "symmetry",
    "loose-plug": "tubes",
    "starting-configuration": "outside-frame",
    "tube-length": "tubes",
    "tube-plug": "tubes",
    "uneven-pair": "symmetry",
    "uneven-shaft": "symmetry",
    "uneven-sides": "symmetry",
    "upright-electronics": "electronics",
    "signal-light": "electronics",
    "wire-room": "electronics",
    "wire-route": "electronics",
    "wrong-way": "symmetry"
};

export function guideFor(check: CheckId): GuideId | undefined {
    return GUIDE_FOR[check];
}
