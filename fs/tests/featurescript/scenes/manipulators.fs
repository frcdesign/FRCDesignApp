FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A block with a manipulator of each type and style. */
annotation {
        "Feature Type Name" : "Every manipulator",
        "Manipulator Change Function" : "everyManipulatorChange",
        "Editing Logic Function" : "everyManipulatorLogic"
    }
export const everyManipulator = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Height" }
        isLength(definition.height, LENGTH_BOUNDS);

        annotation { "Name" : "Turn" }
        isAngle(definition.turn, ANGLE_360_ZERO_DEFAULT_BOUNDS);

        annotation { "Name" : "Down" }
        definition.down is boolean;

        annotation { "Name" : "Corner" }
        isInteger(definition.corner, { (unitless) : [0, 0, 3] } as IntegerBoundSpec);

        annotation { "Name" : "Skipped", "Default" : "" }
        definition.skipped is string;

        annotation { "Name" : "Double height" }
        isLength(definition.double, LENGTH_BOUNDS);
    }
    {
        const height = definition.height * (definition.down ? -1 : 1);
        fCuboid(context, id + "block", {
                    "corner1" : vector(0, 0, 0) * inch,
                    "corner2" : vector(4 * inch, 4 * inch, height)
                });
        const corners = [vector(0, 0, 0), vector(4, 0, 0), vector(4, 4, 0), vector(0, 4, 0)];
        addManipulators(context, id, {
                    "height" : linearManipulator({ "base" : vector(2, 2, 0) * inch, "direction" : Z_DIRECTION, "offset" : height, "minValue" : 0.5 * inch }),
                    "secondary" : linearManipulator({ "base" : vector(4, 1, 0) * inch, "direction" : X_DIRECTION, "offset" : 0 * inch, "style" : ManipulatorStyleEnum.SECONDARY }),
                    "tangential" : linearManipulator({ "base" : vector(4, 3, 0.5) * inch, "direction" : Y_DIRECTION, "offset" : 0 * inch, "style" : ManipulatorStyleEnum.TANGENTIAL }),
                    "turn" : angularManipulator({
                            "axisOrigin" : vector(2, 0, 0) * inch,
                            "axisDirection" : -Y_DIRECTION,
                            "rotationOrigin" : vector(3, 0, 0) * inch,
                            "angle" : definition.turn
                        }),
                    "down" : flipManipulator({ "base" : vector(0, 0, 0) * inch, "direction" : Z_DIRECTION, "flipped" : definition.down }),
                    "corner" : pointsManipulator({ "points" : mapArray(corners, p => p * inch), "index" : definition.corner }),
                    "skipped" : togglePointsManipulator({
                            "points" : mapArray(corners, p => (p + vector(0, 0, 1)) * inch),
                            "selectedIndices" : [1],
                            "suppressedIndices" : [2]
                        })
                });
    });

export function everyManipulatorChange(context is Context, definition is map, newManipulators is map) returns map
{
    for (var entry in newManipulators)
    {
        if (entry.key == "height")
            definition.height = entry.value.offset;
        else if (entry.key == "turn")
            definition.turn = entry.value.angle;
        else if (entry.key == "down")
            definition.down = entry.value.flipped;
        else if (entry.key == "corner")
            definition.corner = entry.value.index;
        else if (entry.key == "skipped")
            definition.skipped = join(mapArray(entry.value.selectedIndices, i => toString(i)), ",");
    }
    return definition;
}

export function everyManipulatorLogic(context is Context, id is Id, oldDefinition is map, definition is map) returns map
{
    definition.double = definition.height * 2;
    return definition;
}
