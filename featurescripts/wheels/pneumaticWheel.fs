FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "wheels/moldedWheel.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * AndyMark's pneumatic wheels (`lib/pneumatic.ts`): a hub as wide as the wheel, a web `webWidth` wide, a `rim` flaring to
 * a lip each side, and a solid `tire` with a round shoulder and crown. Both its faces are alike. Its `cuts` are as
 * `buildMoldedWheel`'s.
 */
export function buildPneumaticWheel(context is Context, id is Id, model is map) returns Query
{
    const body = pneumaticBody(context, id + "body", model);
    for (var i, cut in model.cuts)
    {
        cutPattern(context, id + ("cut" ~ i), body, cut, model.halfWidth);
    }
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            pneumaticBody(context, errorId, model);
        });
    markCutScrews(context, id + "screws", body, model.cuts, -model.halfWidth, model.halfWidth);
    return body;
}

function pneumaticBody(context is Context, id is Id, model is map) returns Query
{
    const rim = model.rim;
    const tire = model.tire;
    const seat = model.halfWidth - model.bearingDepth;
    const shoulder = vector(tire.shoulderDiameter, tire.shoulderWidth) / 2;
    const bead = vector(tire.innerDiameter, tire.width) / 2;
    // The shoulder's arc leaves the rim square to the axis
    const chord = shoulder - bead;
    const radius = squaredNorm(chord) / (2 * -chord[1]);
    const turn = asin(chord[0] / radius) / 2;

    const upper = [
            vector(0 * meter, seat),
            vector(model.bearingDiameter / 2, seat),
            vector(model.bearingDiameter / 2, model.halfWidth),
            vector(model.hubDiameter / 2, model.halfWidth),
            vector(model.hubDiameter / 2, model.webWidth / 2),
            vector(rim.innerDiameter / 2, model.webWidth / 2),
            vector(rim.innerDiameter / 2, tire.width / 2),
            vector(rim.lipDiameter / 2, rim.width / 2),
            bead
        ];
    const mid = bead + vector(radius * sin(turn), radius * (cos(turn) - 1));
    var outline = append(upper, { "mid" : mid, "end" : shoulder });
    outline = append(outline, { "mid" : vector(model.diameter / 2, 0 * meter), "end" : vector(shoulder[0], -shoulder[1]) });
    outline = append(outline, { "mid" : vector(mid[0], -mid[1]), "end" : vector(bead[0], -bead[1]) });
    for (var i = size(upper) - 2; i >= 0; i -= 1)
    {
        outline = append(outline, vector(upper[i][0], -upper[i][1]));
    }
    const sides = ["Seat", "SeatWall", "Hub", "HubWall", "Web", "RimInside", "RimLip", "Bead"];
    return revolveOutline(context, id, outline, concatenateArrays([["axis"], mapArray(sides, name => "top" ~ name),
                    ["topSidewall", "tread", "bottomSidewall"], mapArray(reverse(sides), name => "bottom" ~ name)]));
}
