import { fixed } from "./checks.ts";
import { type Assembly, withoutPieces } from "./load.ts";
import { Power, travelOf } from "./power.ts";
import { motorsOf, travelIn } from "./ratio.ts";
import type { SceneDrive } from "./scene.ts";
import { worldOf } from "./world.ts";

/** What moving each thing takes, and the motors that do, so that it can be played as fast as it goes. Only what's known. */
export function sceneDrivesOf(assembly: Assembly): SceneDrive[] {
    const robot = withoutPieces(assembly);
    const at = robot.placed("start");
    const worlds = robot.parts.map((part, i) => worldOf(part, at[i]));
    const { driven } = new Power(robot, worlds, fixed(robot));
    return driven.flatMap(
        ({ mover, drives, carried, springs, unknownSprings }) => {
            const index = robot.motion.movers.indexOf(mover);
            const motors = motorsOf(drives, mover.type === "slide" ? 1000 : 1);
            const range = travelOf(robot, index);
            // A spring that nothing says the pull of could be holding up all of it
            if (!motors.length || !range || unknownSprings.length) return [];
            const travel = travelIn(robot.whole ?? robot, index, springs);
            if (!travel) return [];
            const unweighed = carried.filter(
                ({ model }) => model.massGrams === undefined
            ).length;
            return [
                {
                    mover: mover.id,
                    range,
                    motors: motors.map(({ spec, turns }) => ({
                        spec,
                        turns: short(turns)
                    })),
                    loads: travel.loads.map(short),
                    inertias: travel.inertias.map(short),
                    ...(unweighed && { unweighed })
                }
            ];
        }
    );
}

const short = (value: number) => Number(value.toPrecision(4));
