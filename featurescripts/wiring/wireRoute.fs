FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * Routes a wire through its zip ties. The wire leaves its start port straight for the port's lead, passes straight
 * through each zip tie along the tie's run, and arrives straight into its end port. Between each of those, a leg turns
 * at the bend radius, runs straight, and turns again at the bend radius: the shortest such path between two points
 * with fixed directions (a 3D Dubins curve of the arc, line, arc kind). Each tie's run can go either way: the route
 * takes whichever ways make the wire shortest.
 *
 * It queries nothing, so the evaluator can test it.
 */

/**
 * A point the wire passes through, and the direction it's going there.
 */
export type WirePose typecheck canBeWirePose;

export predicate canBeWirePose(value)
{
    value is map;
    is3dLengthVector(value.position);
    is3dDirection(value.direction);
}

export function wirePose(position is Vector, direction is Vector) returns WirePose
{
    return { "position" : position, "direction" : normalize(direction) } as WirePose;
}

/**
 * A straight piece or a bend of a route.
 *
 * @param value {{
 *      @field start {Vector}
 *      @field end {Vector}
 *      @field center {Vector} : @optional A bend's center.
 *      @field axis {Vector} : @optional A bend's axis: it turns right-handed about it, from `start` to `end`.
 *      @field angle {ValueWithUnits} : @optional How far a bend turns.
 * }}
 */
export type RoutePiece typecheck canBeRoutePiece;

export predicate canBeRoutePiece(value)
{
    value is map;
    is3dLengthVector(value.start);
    is3dLengthVector(value.end);
    value.center == undefined || is3dLengthVector(value.center);
    value.axis == undefined || is3dDirection(value.axis);
    value.angle == undefined || isAngle(value.angle);
}

export function isBend(piece is RoutePiece) returns boolean
{
    return piece.center != undefined;
}

export function pieceLength(piece is RoutePiece) returns ValueWithUnits
{
    return isBend(piece) ? norm(piece.start - piece.center) * piece.angle / radian : norm(piece.end - piece.start);
}

/**
 * The path between two poses: a bend out of `from`, a straight, and a bend into `to`.
 *
 * @param value {{
 *      @field pieces {array} : Its `RoutePiece`s, leaving out a bend or straight of no length.
 *      @field length {ValueWithUnits}
 *      @field turn {ValueWithUnits} : Its two bends' angles together.
 *      @field solved {boolean} : Whether it reaches `to`; when it doesn't, `pieces` is a straight line between them.
 * }}
 */
export type RouteLeg typecheck canBeRouteLeg;

export predicate canBeRouteLeg(value)
{
    value is map;
    value.pieces is array;
    isLength(value.length);
    isAngle(value.turn);
    value.solved is boolean;
}

/**
 * A constraint the route passes through: a zip tie at `position`, whose run (either way along `run`) the wire goes
 * straight through for `halfWidth` either side of it.
 */
export type RouteMount typecheck canBeRouteMount;

export predicate canBeRouteMount(value)
{
    value is map;
    is3dLengthVector(value.position);
    is3dDirection(value.run);
    isLength(value.halfWidth);
}

export function routeMount(position is Vector, run is Vector, halfWidth is ValueWithUnits) returns RouteMount
{
    return { "position" : position, "run" : normalize(run), "halfWidth" : halfWidth } as RouteMount;
}

/**
 * A wire's route.
 *
 * @param value {{
 *      @field pieces {array} : Its `RoutePiece`s, from the start port to the end port.
 *      @field length {ValueWithUnits}
 *      @field runs {array} : Each mount's run the way the wire goes through it.
 *      @field legs {array} : Each leg's `RouteLeg`: leg `i` arrives at mount `i`, and the last arrives at the end.
 *      @field problems {array} : Each leg that doesn't fit, as a `RouteProblem`, in order. The rest of the route is
 *              routed as if they did.
 * }}
 */
export type WireRoute typecheck canBeWireRoute;

/**
 * Why a leg doesn't fit.
 */
export enum RouteProblemReason
{
    /** Its ends' straights overlap: two ties, or a tie and a port's lead, take up the same place. */
    OVERLAP,
    /** It turns more than `MAX_LEG_TURN`: its ends are too close for the bends, or face the wrong way. */
    LOOPS,
    /** No bends at the radius join its ends. */
    UNSOLVED
}

/**
 * A leg that doesn't fit.
 *
 * @param value {{
 *      @field leg {number} : Which leg: leg `i` arrives at mount `i`, and the last arrives at the end port.
 *      @field reason {RouteProblemReason}
 *      @field room {ValueWithUnits} : How far apart the mounts or ports at its ends are.
 *      @field neededRoom {ValueWithUnits} : @optional About how far apart they'd need to be, moving the far one
 *              straight away from the near one, for the leg to bend less than half a turn.
 *      @field turn {ValueWithUnits} : How far its bends turn.
 * }}
 */
export type RouteProblem typecheck canBeRouteProblem;

export predicate canBeRouteProblem(value)
{
    value is map;
    value.leg is number;
    value.reason is RouteProblemReason;
    isLength(value.room);
    value.neededRoom == undefined || isLength(value.neededRoom);
    isAngle(value.turn);
}

export predicate canBeWireRoute(value)
{
    value is map;
    value.pieces is array;
    isLength(value.length);
    value.runs is array;
    value.legs is array;
    value.problems is array;
}

/** A leg turning more than this loops around: its mounts are too close, or face the wrong way. */
export const MAX_LEG_TURN = 270 * degree;


/**
 * A bend of `radius` from `position`, going `direction`, until it goes `toward`: the short way, turning toward
 * `toward`, or the long way round, turning away from it. `side` is the way to turn when `toward` is straight back.
 */
function bendToward(position is Vector, direction is Vector, toward is Vector, radius is ValueWithUnits, side is Vector, long is boolean) returns map
{
    const short = angleBetween(direction, toward);
    if (tolerantEqualsZero(short) && !long)
    {
        return { "angle" : 0 * radian, "displacement" : vector(0, 0, 0) * meter };
    }
    var inward = toward - direction * dot(direction, toward);
    inward = tolerantEqualsZero(norm(inward)) ? side : normalize(inward);
    if (long)
    {
        inward = -inward;
    }
    const angle = long ? 2 * PI * radian - short : short;
    const center = position + inward * radius;
    const axis = normalize(cross(direction, inward));
    const end = center + rotationMatrix3d(axis, angle) * (position - center);
    return {
            "angle" : angle,
            "displacement" : end - position,
            "piece" : { "start" : position, "end" : end, "center" : center, "axis" : axis, "angle" : angle } as RoutePiece
        };
}

/**
 * A direction perpendicular to `direction`, toward `hint` where `hint` isn't along it.
 */
function sideToward(direction is Vector, hint is Vector) returns Vector
{
    const across = hint - direction * dot(direction, hint);
    return tolerantEqualsZero(norm(across)) ? perpendicularVector(direction) : normalize(across);
}

/**
 * A leg whose straight runs along `straight`, with each bend the short or long way (`longs`): its bends, and the gap
 * left between them (`between`), which is along `straight` when the leg fits.
 */
function legWithStraight(from is WirePose, to is WirePose, radius is ValueWithUnits, straight is Vector, longs is array, sides is array) returns map
{
    const out = bendToward(from.position, from.direction, straight, radius, sides[0], longs[0]);
    // Bending into `to` is the bend out of it backward
    const into = bendToward(to.position, -to.direction, -straight, radius, sides[1], longs[1]);
    return { "out" : out, "into" : into, "between" : to.position + into.displacement - from.position - out.displacement };
}

/**
 * Where a bend of `radius` from going `direction` until going `toward` ends, from where it starts: what `bendToward`
 * gives as `displacement`, without its trigonometry, for the solver's many tries.
 */
function bendShift(direction is Vector, toward is Vector, radius is ValueWithUnits, side is Vector, long is boolean) returns Vector
{
    const cosine = dot(direction, toward);
    const across = toward - direction * cosine;
    const sine = norm(across);
    const inward = tolerantEqualsZero(sine) ? side : across / sine;
    // The long way round turns the rest of the circle, from the other side, and ends opposite the short way's end
    const shift = (direction * sine + inward * (1 - cosine)) * radius;
    return long ? -shift : shift;
}

/**
 * The gap a leg along `straight` leaves between its bends (`legWithStraight`'s `between`), quickly.
 */
function legGap(from is WirePose, to is WirePose, radius is ValueWithUnits, straight is Vector, longs is array, sides is array) returns Vector
{
    return to.position + bendShift(-to.direction, -straight, radius, sides[1], longs[1]) - from.position -
        bendShift(from.direction, straight, radius, sides[0], longs[0]);
}

/**
 * How far a leg along `straight` is from fitting, across `straight` in the plane of `across`: zero when it fits.
 */
function legMisfit(between is Vector, straight is Vector, across is array) returns array
{
    const off = between - straight * dot(between, straight);
    return [dot(off, across[0]), dot(off, across[1])];
}

/**
 * The straight's direction for a leg whose bends go `longs` ways, found by Newton's method from `straight`, or
 * `undefined` if it doesn't settle.
 */
function fitStraight(from is WirePose, to is WirePose, radius is ValueWithUnits, straight is Vector, longs is array, sides is array,
    iterations is number)
{
    // fs check: ignore small-constant: a finite difference's step, not a tolerance
    const step = 1e-7;
    for (var i = 0; i < iterations; i += 1)
    {
        const across0 = perpendicularVector(straight);
        const across = [across0, cross(straight, across0)];
        const between = legGap(from, to, radius, straight, longs, sides);
        const misfit = legMisfit(between, straight, across);
        const miss = abs(misfit[0]) + abs(misfit[1]);
        if (tolerantEqualsZero(miss))
        {
            return dot(between, straight) < -TOLERANCE.zeroLength * meter ? undefined : { "straight" : straight, "between" : between };
        }
        // The misfit's derivatives, numerically
        const tilted0 = normalize(straight + across[0] * step);
        const tilted1 = normalize(straight + across[1] * step);
        const misfit0 = legMisfit(legGap(from, to, radius, tilted0, longs, sides), tilted0, across);
        const misfit1 = legMisfit(legGap(from, to, radius, tilted1, longs, sides), tilted1, across);
        const a = (misfit0[0] - misfit[0]) / step;
        const b = (misfit1[0] - misfit[0]) / step;
        const c = (misfit0[1] - misfit[1]) / step;
        const d = (misfit1[1] - misfit[1]) / step;
        const determinant = a * d - b * c;
        if (tolerantEqualsZero(determinant / meter ^ 2))
        {
            return undefined;
        }
        const delta = [(d * misfit[0] - b * misfit[1]) / determinant, (a * misfit[1] - c * misfit[0]) / determinant];
        // Halve the step until it fits better
        var scale = 1;
        var next;
        for (var k = 0; k < 5; k += 1)
        {
            const candidate = normalize(straight - (across[0] * delta[0] + across[1] * delta[1]) * scale);
            const candidateMisfit = legMisfit(legGap(from, to, radius, candidate, longs, sides), candidate, across);
            if (abs(candidateMisfit[0]) + abs(candidateMisfit[1]) < miss)
            {
                next = candidate;
                break;
            }
            scale /= 2;
        }
        if (next == undefined)
        {
            return undefined;
        }
        straight = next;
    }
    return undefined;
}

/**
 * How far a bend from going `direction` to going `toward` turns, the short way or the long way round.
 */
function bendAngle(direction is Vector, toward is Vector, long is boolean) returns ValueWithUnits
{
    const short = angleBetween(direction, toward);
    return long ? 2 * PI * radian - short : short;
}

/**
 * The shortest of the legs found from each of `starts` with bends going `longs` ways, or `best` if none is shorter.
 * With `firstGentle`, the first found that turns at most half a turn.
 */
function shortestFit(from is WirePose, to is WirePose, radius is ValueWithUnits, starts is array, longs is array, sides is array, best,
    firstGentle is boolean)
{
    for (var start in starts)
    {
        if (firstGentle && best != undefined && best.turn <= PI * radian)
        {
            break;
        }
        // Newton's method settles in a few steps from a good start, so the quick search gives up sooner
        const fit = fitStraight(from, to, radius, start, longs, sides, firstGentle ? 6 : 10);
        if (fit == undefined)
        {
            continue;
        }
        const turns = [bendAngle(from.direction, fit.straight, longs[0]), bendAngle(-to.direction, -fit.straight, longs[1])];
        const length = dot(fit.between, fit.straight) + radius * (turns[0] + turns[1]) / radian;
        if (best == undefined || length < best.length - TOLERANCE.zeroLength * meter)
        {
            best = { "straight" : fit.straight, "longs" : longs, "length" : length, "turn" : turns[0] + turns[1] };
        }
    }
    return best;
}

/**
 * The shortest leg from `from` to `to` that bends at `radius`, runs straight, and bends at `radius` again. A leg whose
 * bends together turn at most half a turn is found quickly; only a `thorough` search looks further, trying each bend
 * the long way round too.
 */
export function routeLeg(from is WirePose, to is WirePose, radius is ValueWithUnits, thorough is boolean) returns RouteLeg
{
    const gap = to.position - from.position;
    if (tolerantEqualsZero(norm(gap)) && tolerantEquals(from.direction, to.direction))
    {
        return { "pieces" : [], "length" : 0 * meter, "turn" : 0 * radian, "solved" : true } as RouteLeg;
    }
    const toward = tolerantEqualsZero(norm(gap)) ? from.direction : normalize(gap);
    const sides = [sideToward(from.direction, toward), sideToward(to.direction, -toward)];
    const sum = from.direction + to.direction;
    // Between where a radius along each end's direction reaches: near the straight of a gentle leg
    const reached = to.position - to.direction * radius - from.position - from.direction * radius;
    // Newton's method finds a solution near where it starts, so start from several; a gentle leg is found from the
    // first that gives one, and anything else is the shortest found
    const near = [tolerantEqualsZero(norm(reached)) ? toward : normalize(reached), toward, tolerantEqualsZero(norm(sum)) ? toward : normalize(sum),
            from.direction, to.direction];
    var best = shortestFit(from, to, radius, near, [false, false], sides, undefined, true);
    const gentle = best != undefined && best.turn <= PI * radian;
    if (!gentle && thorough)
    {
        const across = perpendicularVector(toward);
        const starts = concatenateArrays([near, [-from.direction, -to.direction, across, -across, cross(toward, across), -cross(toward, across)]]);
        for (var longs in [[false, false], [false, true], [true, false], [true, true]])
        {
            best = shortestFit(from, to, radius, starts, longs, sides, best, false);
        }
    }
    if (best == undefined || (!gentle && !thorough))
    {
        const line = { "start" : from.position, "end" : to.position } as RoutePiece;
        return { "pieces" : [line], "length" : norm(gap), "turn" : 0 * radian, "solved" : false } as RouteLeg;
    }
    const leg = legWithStraight(from, to, radius, best.straight, best.longs, sides);
    const out = leg.out;
    const into = leg.into;
    var pieces = [];
    if (out.piece != undefined)
    {
        pieces = append(pieces, out.piece);
    }
    const lineStart = from.position + out.displacement;
    const lineEnd = to.position + into.displacement;
    if (!tolerantEqualsZero(norm(lineEnd - lineStart)))
    {
        pieces = append(pieces, { "start" : lineStart, "end" : lineEnd } as RoutePiece);
    }
    if (into.piece != undefined)
    {
        // Reversed, so it runs from the straight into `to`
        var bend = into.piece;
        bend.start = into.piece.end;
        bend.end = into.piece.start;
        bend.axis = -into.piece.axis;
        pieces = append(pieces, bend as RoutePiece);
    }
    var length = 0 * meter;
    for (var piece in pieces)
    {
        length += pieceLength(piece);
    }
    return { "pieces" : pieces, "length" : length, "turn" : out.angle + into.angle, "solved" : true } as RouteLeg;
}

/**
 * Where a wire enters and leaves `mount`, going `run` through it.
 */
function mountPoses(mount is RouteMount, run is Vector) returns array
{
    return [wirePose(mount.position - run * mount.halfWidth, run), wirePose(mount.position + run * mount.halfWidth, run)];
}

/**
 * A leg's cost to the route: its length, or far more for one that doesn't fit, so the route avoids it if it can.
 */
function legCost(leg is RouteLeg) returns ValueWithUnits
{
    return !leg.solved ? 1e6 * meter : (leg.turn > MAX_LEG_TURN ? 1e3 * meter + leg.length : leg.length);
}

/**
 * Why a leg between a mount or port at `fromCenter` and one at `toCenter` doesn't fit, or `undefined` if it does.
 * `fromReach` and `toReach` are how far each runs straight from its center toward the other.
 */
function legProblem(leg is RouteLeg, fromCenter is Vector, fromReach is ValueWithUnits, toCenter is Vector, toReach is ValueWithUnits)
{
    if (tolerantLessThan(norm(toCenter - fromCenter), fromReach + toReach))
    {
        return RouteProblemReason.OVERLAP;
    }
    if (!leg.solved)
    {
        return RouteProblemReason.UNSOLVED;
    }
    return leg.turn > MAX_LEG_TURN ? RouteProblemReason.LOOPS : undefined;
}

/**
 * About how far apart a leg's ends need to be for it to turn less than half a turn without overlapping, moving the far
 * end (and its center) straight away from `fromCenter`, or `undefined` if eight times the radius more isn't enough.
 * `froms` and `tos` are the ways the wire can leave and arrive: the near end the way the route goes, the far tie either
 * way.
 */
function neededRoom(froms is array, tos is array, fromCenter is Vector, fromReach is ValueWithUnits, toCenter is Vector,
    toReach is ValueWithUnits, radius is ValueWithUnits)
{
    const apart = toCenter - fromCenter;
    const away = tolerantEqualsZero(norm(apart)) ? froms[0].direction : normalize(apart);
    const fits = function(extra is ValueWithUnits) returns boolean
        {
            if (tolerantLessThan(norm(apart + away * extra), fromReach + toReach))
            {
                return false;
            }
            for (var from in froms)
            {
                for (var to in tos)
                {
                    if (routeLeg(from, wirePose(to.position + away * extra, to.direction), radius, false).solved)
                    {
                        return true;
                    }
                }
            }
            return false;
        };
    var low = 0 * meter;
    var high = max(radius, fromReach + toReach) / 4;
    while (!fits(high))
    {
        low = high;
        high *= 2;
        if (high > 8 * max(radius, fromReach + toReach))
        {
            return undefined;
        }
    }
    // To a 32nd of the last doubling: it's a hint
    for (var i = 0; i < 5; i += 1)
    {
        const middle = (low + high) / 2;
        if (fits(middle))
        {
            high = middle;
        }
        else
        {
            low = middle;
        }
    }
    return norm(apart + away * high);
}

/**
 * The legs and each mount's way through it (`ways[i]`, two each) that make the shortest route, choosing one mount at a
 * time (Viterbi), with legs found by the quick search.
 */
function shortestWays(first is WirePose, mounts is array, last is WirePose, radius is ValueWithUnits, ways is array) returns map
{
    const count = size(mounts);
    var best = [];
    var from = [];
    var legs = [];
    for (var i = 0; i < count; i += 1)
    {
        var costs = [];
        var froms = [];
        var arriving = [];
        for (var w = 0; w < 2; w += 1)
        {
            const entry = mountPoses(mounts[i], ways[i][w])[0];
            var cheapest = inf * meter;
            var cheapestFrom = 0;
            var cheapestLeg;
            for (var p = 0; p < (i == 0 ? 1 : 2); p += 1)
            {
                const leaving = i == 0 ? first : mountPoses(mounts[i - 1], ways[i - 1][p])[1];
                const leg = routeLeg(leaving, entry, radius, false);
                const cost = (i == 0 ? 0 * meter : best[i - 1][p]) + legCost(leg);
                if (cost < cheapest)
                {
                    cheapest = cost;
                    cheapestFrom = p;
                    cheapestLeg = leg;
                }
            }
            costs = append(costs, cheapest);
            froms = append(froms, cheapestFrom);
            arriving = append(arriving, cheapestLeg);
        }
        best = append(best, costs);
        from = append(from, froms);
        legs = append(legs, arriving);
    }
    // The last leg, into the end
    var lastLeg;
    var way = 0;
    if (count == 0)
    {
        lastLeg = routeLeg(first, last, radius, true);
    }
    else
    {
        var cheapest = inf * meter;
        for (var p = 0; p < 2; p += 1)
        {
            const leg = routeLeg(mountPoses(mounts[count - 1], ways[count - 1][p])[1], last, radius, false);
            const cost = best[count - 1][p] + legCost(leg);
            if (cost < cheapest)
            {
                cheapest = cost;
                way = p;
                lastLeg = leg;
            }
        }
    }
    // Walk back through the choices
    var chosen = makeArray(count + 1);
    chosen[count] = lastLeg;
    var runs = makeArray(count);
    for (var i = count - 1; i >= 0; i -= 1)
    {
        runs[i] = ways[i][way];
        chosen[i] = legs[i][way];
        way = from[i][way];
    }
    return { "chosen" : chosen, "runs" : runs };
}

/**
 * A wire's route from `start` (where it leaves its port, and which way) to `end` (where it enters its port, and
 * which way it's going), through `mounts` in order, bending at `radius`. It runs straight for `startLead` out of the
 * start and `endLead` into the end.
 */
export function wireRoute(start is WirePose, startLead is ValueWithUnits, mounts is array, end is WirePose, endLead is ValueWithUnits,
    radius is ValueWithUnits) returns WireRoute
{
    const first = wirePose(start.position + start.direction * startLead, start.direction);
    const last = wirePose(end.position - end.direction * endLead, end.direction);
    const count = size(mounts);
    // Each mount's two ways through it
    var ways = [];
    for (var i, mount in mounts)
    {
        // The way along the route from the mount or port before to the one after comes first
        const along = (i + 1 < count ? mounts[i + 1].position : end.position) - (i > 0 ? mounts[i - 1].position : start.position);
        ways = append(ways, dot(mount.run, along) < 0 * meter ? [-mount.run, mount.run] : [mount.run, -mount.run]);
    }
    // Most routes go through each tie the way it faces along the route: try that first
    var chosen = [];
    var runs = [];
    for (var i = 0; i <= count; i += 1)
    {
        const leaving = i == 0 ? first : mountPoses(mounts[i - 1], runs[i - 1])[1];
        if (i < count)
        {
            runs = append(runs, ways[i][0]);
        }
        const leg = routeLeg(leaving, i == count ? last : mountPoses(mounts[i], ways[i][0])[0], radius, false);
        if (!leg.solved)
        {
            break;
        }
        chosen = append(chosen, leg);
    }
    if (size(chosen) <= count)
    {
        const shortest = shortestWays(first, mounts, last, radius, ways);
        chosen = shortest.chosen;
        runs = shortest.runs;
    }
    var pieces = [];
    if (!tolerantEqualsZero(startLead))
    {
        pieces = append(pieces, { "start" : start.position, "end" : first.position } as RoutePiece);
    }
    var problems = [];
    for (var i = 0; i <= count; i += 1)
    {
        var leg = chosen[i];
        if (!leg.solved)
        {
            // Chosen though the quick search found no gentle leg here, so search it thoroughly
            const leaving = i == 0 ? first : mountPoses(mounts[i - 1], runs[i - 1])[1];
            const arriving = i == count ? last : mountPoses(mounts[i], runs[i])[0];
            leg = routeLeg(leaving, arriving, radius, true);
            chosen[i] = leg;
        }
        const fromCenter = i == 0 ? start.position : mounts[i - 1].position;
        const fromReach = i == 0 ? startLead : mounts[i - 1].halfWidth;
        const toCenter = i == count ? end.position : mounts[i].position;
        const toReach = i == count ? endLead : mounts[i].halfWidth;
        const reason = legProblem(leg, fromCenter, fromReach, toCenter, toReach);
        if (reason != undefined)
        {
            var problem = { "leg" : i, "reason" : reason, "room" : norm(toCenter - fromCenter), "turn" : leg.turn };
            const froms = [i == 0 ? first : mountPoses(mounts[i - 1], runs[i - 1])[1]];
            const tos = i == count ? [last] : [mountPoses(mounts[i], runs[i])[0], mountPoses(mounts[i], -runs[i])[0]];
            const needed = neededRoom(froms, tos, fromCenter, fromReach, toCenter, toReach, radius);
            if (needed != undefined)
            {
                problem.neededRoom = needed;
            }
            problems = append(problems, problem as RouteProblem);
        }
        pieces = concatenateArrays([pieces, leg.pieces]);
        if (i < count && !tolerantEqualsZero(mounts[i].halfWidth))
        {
            const poses = mountPoses(mounts[i], runs[i]);
            pieces = append(pieces, { "start" : poses[0].position, "end" : poses[1].position } as RoutePiece);
        }
    }
    if (!tolerantEqualsZero(endLead))
    {
        pieces = append(pieces, { "start" : last.position, "end" : end.position } as RoutePiece);
    }
    var length = 0 * meter;
    for (var piece in pieces)
    {
        length += pieceLength(piece);
    }
    return { "pieces" : pieces, "length" : length, "runs" : runs, "legs" : chosen, "problems" : problems } as WireRoute;
}

/**
 * Points along a route's pieces, every bend sampled at most `bendStep` apart.
 */
export function routePoints(pieces is array, bendStep is ValueWithUnits) returns array
{
    var points = [];
    for (var piece in pieces)
    {
        if (points == [] || !tolerantEquals(points[size(points) - 1], piece.start))
        {
            points = append(points, piece.start);
        }
        if (isBend(piece))
        {
            const count = max(1, ceil(piece.angle / bendStep));
            for (var k = 1; k < count; k += 1)
            {
                points = append(points, piece.center + rotationMatrix3d(piece.axis, piece.angle * k / count) * (piece.start - piece.center));
            }
        }
        points = append(points, piece.end);
    }
    return points;
}
