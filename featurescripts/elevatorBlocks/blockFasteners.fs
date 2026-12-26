FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "fasteners/fasteners.fs", version : "");

/**
 * The elevator blocks' screws and nuts, from the fasteners set, and their shoulder bolts and cam followers. Each is put
 * at `base`, [x, y, z] in inches, where it seats, facing along `out`.
 */

const BLACK_10_32 = { "vendor" : FastenerVendor.GENERIC, "size" : FastenerSize.NO_10_32, "head" : ScrewHead.BUTTON, "finish" : ScrewFinish.BLACK, "fullyThreaded" : false };

export const BUTTON_10_32_X_3_8 = mergeMaps(BLACK_10_32, { "length" : ScrewLength.IN_0_375 });
export const BUTTON_10_32_X_1_2 = mergeMaps(BLACK_10_32, { "length" : ScrewLength.IN_0_5 });
export const BUTTON_10_32_X_1 = mergeMaps(BLACK_10_32, { "length" : ScrewLength.IN_1 });
export const BUTTON_10_32_X_2_75 = mergeMaps(BLACK_10_32, { "vendor" : FastenerVendor.WCP, "length" : ScrewLength.IN_2_75 });
export const FLAT_10_32_X_1_5 = mergeMaps(BLACK_10_32, { "head" : ScrewHead.FLAT, "length" : ScrewLength.IN_1_5 });
export const BUTTON_8_32_X_3_8 = mergeMaps(BLACK_10_32, { "size" : FastenerSize.NO_8_32, "length" : ScrewLength.IN_0_375 });
export const BUTTON_1_4_20_X_1 = mergeMaps(BLACK_10_32, { "size" : FastenerSize.QUARTER_20, "length" : ScrewLength.IN_1 });
export const BUTTON_M3_X_12 = mergeMaps(BLACK_10_32, { "vendor" : FastenerVendor.MCMASTER, "size" : FastenerSize.M3, "length" : ScrewLength.MM_12 });
export const BUTTON_M3_X_10 = mergeMaps(BUTTON_M3_X_12, { "finish" : ScrewFinish.ZINC_PLATED, "length" : ScrewLength.MM_10 });

export const THIN_NYLOCK_10_32 = { "vendor" : FastenerVendor.MCMASTER, "size" : FastenerSize.NO_10_32, "nutType" : NutType.THIN_NYLOCK, "finish" : NutFinish.ZINC_PLATED };
export const THIN_NYLOCK_1_4_20 = mergeMaps(THIN_NYLOCK_10_32, { "size" : FastenerSize.QUARTER_20 });

export function buildScrew(context is Context, id is Id, screw is map, base is array, out is Vector)
{
    fastenerScrew(context, id + "screw", screw);
    seat(context, id, base, out);
    colorFaces(context, qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID), screw.finish == ScrewFinish.BLACK ? BLACK : ZINC_COATED_STEEL);
}

export function buildNut(context is Context, id is Id, nut is map, base is array, out is Vector)
{
    fastenerNut(context, id + "nut", nut);
    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    colorFaces(context, body, ZINC_COATED_STEEL);
    const made = NUTS[nut.vendor][nut.size][nut.nutType][nut.finish];
    const insertRadius = (FASTENER_SIZES[nut.size].tapDrillDiameter + made.insertDiameter) / 4;
    const insert = qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.PLANE)->qContainsPoint(vector(insertRadius, 0 * meter, made.height - NYLON_RECESS));
    setProperty(context, { "entities" : insert, "propertyType" : PropertyType.APPEARANCE, "value" : WHITE });
    seat(context, id, base, out);
}

// Moves what `id` built at the origin, up along Z, onto `base`, without its own mate connector
function seat(context is Context, id is Id, base is array, out is Vector)
{
    opDeleteBodies(context, id + "deleteConnectors", { "entities" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.MATE_CONNECTOR) });
    opTransform(context, id + "seat", {
                "bodies" : qCreatedBy(id, EntityType.BODY),
                "transform" : toWorld(coordSystem(vector(base) * inch, vector(out[1], out[2], out[0]), out))
            });
}

/** WCP-0473 and WCP-0474: 1/4 in shoulder bolts, with ultra low profile heads and #10-32 threads. */
export const SHOULDER_BOLT_3_8 = { "diameter" : 0.25, "shoulder" : 0.375, "neck" : 0, "threadDiameter" : 0.19, "thread" : 0.379, "headDiameter" : 0.375, "head" : 0.0675, "socket" : 0.125, "socketDepth" : 0.06 };
export const SHOULDER_BOLT_7_8 = mergeMaps(SHOULDER_BOLT_3_8, { "shoulder" : 0.875, "neck" : 0.082, "neckDiameter" : 0.142, "thread" : 0.302, "head" : 0.0625, "socketDepth" : 0.094 });

/** WCP-0574: a 6 mm shoulder and a #8-32 thread. */
export const SHOULDER_BOLT_6_MM = { "diameter" : 6 / 25.4, "shoulder" : 0.1477, "neck" : 0, "threadDiameter" : 0.164, "thread" : 0.2696, "headDiameter" : 0.3125, "head" : 0.0625, "socket" : 0.094, "socketDepth" : 0.05 };

/** ELEV-SLIDE-004, The Thrifty Bot's. */
export const SHOULDER_BOLT_1_2 = { "diameter" : 0.25, "shoulder" : 0.5, "neck" : 0, "threadDiameter" : 0.19, "thread" : 0.25, "headDiameter" : 0.375, "head" : 0.098, "socket" : 0.125, "socketDepth" : 0.06 };

/** McMaster-Carr's 91259A533: a 1/4 in shoulder, with a tall head and a #10-24 thread. */
export const SHOULDER_BOLT_1_4 = { "diameter" : 0.25, "shoulder" : 0.238, "neck" : 0.123, "neckDiameter" : 0.133, "threadDiameter" : 0.19, "thread" : 0.285, "headDiameter" : 0.375, "head" : 0.188, "socket" : 0.125, "socketDepth" : 0.1 };

/** A shoulder bolt, seated under its head. */
export function buildShoulderBolt(context is Context, id is Id, bolt is map, base is array, out is Vector)
{
    const chamfer = 0.01;
    const shoulder = bolt.diameter / 2 + JOIN / 2;
    const thread = bolt.threadDiameter / 2;
    const head = bolt.headDiameter / 2;
    const threadTop = -bolt.shoulder - bolt.neck;
    const tip = threadTop - bolt.thread;
    var profile = [[0, tip], [thread - chamfer, tip], [thread, tip + chamfer], [thread, threadTop]];
    if (bolt.neck > 0)
    {
        profile = concatenateArrays([profile, [[bolt.neckDiameter / 2, threadTop], [bolt.neckDiameter / 2, -bolt.shoulder]]]);
    }
    profile = concatenateArrays([profile, [[shoulder, -bolt.shoulder], [shoulder, 0], [head, 0], [head, bolt.head - chamfer], [head - chamfer, bolt.head], [0, bolt.head]]]);
    buildPiece(context, id, BLACK, [[turned(base, out, profile)], [hexSocket(base, out, bolt.socket, bolt.head, bolt.socketDepth)]]);
}

/** A 5/8 in cam follower, seated on its flange, its roller out from it and its stud the other way, as WCP and SDS use. */
export function buildCamFollower(context is Context, id is Id, cam is map, base is array, out is Vector)
{
    const chamfer = 0.0225;
    const roller = 0.3125;
    const stud = cam.studDiameter / 2;
    const shoulder = 0.125 + JOIN / 2;
    buildPiece(context, id, BLACK, [[turned(base, out, [
                                    [0, -cam.shoulder - cam.stud],
                                    [stud - 0.01, -cam.shoulder - cam.stud],
                                    [stud, -cam.shoulder - cam.stud + 0.01],
                                    [stud, -cam.shoulder],
                                    [shoulder, -cam.shoulder],
                                    [shoulder, 0],
                                    [cam.flangeDiameter / 2, 0],
                                    [cam.flangeDiameter / 2, cam.flange],
                                    [roller - chamfer, cam.flange],
                                    [roller, cam.flange + chamfer],
                                    [roller, cam.height - chamfer],
                                    [roller - chamfer, cam.height],
                                    [0, cam.height]
                                ])], [hexSocket(base, out, 0.125, cam.height, 0.104)]]);
}
