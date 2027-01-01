FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "wheels/moldedWheel.fs", version : "");
import(path : "wheels/wheelGeometry.fs", version : "");

/**
 * AndyMark's 4 in Performance wheels (`lib/performance.ts`): a hub whose web runs from `web` up to its `top` face, dished
 * below it out to `dishDiameter`, with a tread round its rim. A hex hub has a boss on its top face, as high as the
 * wheel's width, and a bearing hub a seat for its bearing's `flange` in its web. Its `cuts` are as `buildMoldedWheel`'s.
 */
export function buildPerformanceWheel(context is Context, id is Id, model is map) returns Query
{
    const body = performanceBody(context, id + "body", model);
    for (var i, cut in model.cuts)
    {
        cutPattern(context, id + ("cut" ~ i), body, cut, model.halfWidth);
    }
    cutWheelBore(context, id + "bore", body, model.bore, function(errorId is Id)
        {
            performanceBody(context, errorId, model);
        });
    markCutScrews(context, id + "screws", body, model.cuts, model.web, model.top);
    return body;
}

function performanceBody(context is Context, id is Id, model is map) returns Query
{
    const rim = model.rimDiameter / 2;
    const tread = model.diameter / 2;
    const dish = model.dishDiameter / 2;
    const fillet = model.dishFillet;
    const treadTop = model.treadCenter + model.treadWidth / 2;
    const treadBottom = model.treadCenter - model.treadWidth / 2;

    var outline = [vector(0 * meter, model.web)];
    var names = ["axis"];
    if (model.flange != undefined)
    {
        outline = [
                vector(0 * meter, model.web + model.flange.depth),
                vector(model.flange.diameter / 2, model.web + model.flange.depth),
                vector(model.flange.diameter / 2, model.web)
            ];
        names = ["axis", "flange", "flangeWall"];
    }
    outline = concatenateArrays([outline, [
                    vector(dish - fillet, model.web),
                    {
                            "mid" : vector(dish - fillet + fillet * sin(45 * degree), model.web - fillet + fillet * cos(45 * degree)),
                            "end" : vector(dish, model.web - fillet)
                        },
                    vector(dish, -model.halfWidth),
                    vector(rim, -model.halfWidth),
                    vector(rim, treadBottom),
                    vector(tread, treadBottom),
                    vector(tread, treadTop),
                    vector(rim, treadTop),
                    vector(rim, model.top)
                ]]);
    names = concatenateArrays([names, ["web", "dishFillet", "dish", "rimBottom", "rimBelow", "treadBottom", "tread", "treadTop", "rimAbove"]]);
    if (model.bossDiameter != undefined)
    {
        outline = concatenateArrays([outline, [
                        vector(model.bossDiameter / 2, model.top),
                        vector(model.bossDiameter / 2, model.halfWidth)
                    ]]);
        names = concatenateArrays([names, ["rimTop", "bossWall"]]);
    }
    return revolveOutline(context, id, append(outline, vector(0 * meter, outline[size(outline) - 1][1])), append(names, "top"));
}
