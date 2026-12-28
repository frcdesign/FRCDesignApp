FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Also exports the enum used as a parameter type
export import(path : "blockElectronics/blockElectronic.fs", version : "");

// Each device's housing, as blockElectronicTables.ts names them
const HOUSINGS = {
        "plastic" : { "material" : ABS, "color" : BLACK },
        "whitePlastic" : { "material" : ABS, "color" : WHITE },
        "polycarbonate" : { "material" : POLYCARBONATE, "color" : BLACK },
        "aluminum" : { "material" : ALUMINUM, "color" : BLACK }
    };

// The roboRIO's holes, the only tapped ones
const THREAD_4_40 = { "size" : "#4", "pitch" : "40 tpi", "majorDiameter" : 0.112 * inch, "tapDrillDiameter" : 0.089 * inch };

/**
 * FRCDesign's block electronics, generated for FRCDesignApp: each device's outside box with its mounting holes, in a Part
 * Studio whose configuration sets the device.
 *
 * Its top is centered on the origin, facing up. It has a mate connector there, pointing up, out of it.
 */
annotation { "Feature Type Name" : "Block electronic device",
        "Feature Type Description" : "A simplified electronic device." ~ CREDIT }
export const blockElectronic = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Electrical component", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.device is BlockElectronicDevice;
    }
    {
        const device = BLOCK_ELECTRONICS[definition.device];
        const body = buildBlockElectronic(context, id + "device", definition.device, WORLD_COORD_SYSTEM);
        if (device.holes != undefined)
        {
            markMountingHoles(context, id + "markHoles", body, device);
        }
        opMateConnector(context, id + "mateConnector", { "coordSystem" : WORLD_COORD_SYSTEM, "owner" : body });
        setDeviceProperties(context, body, device.properties);
    });

function markMountingHoles(context is Context, id is Id, body is Query, device is map)
{
    const holes = device.holes;
    const tapped = holes.tappedDepth != undefined;
    var spec = { "holeDiameter" : holes.diameter };
    if (holes.screw != undefined)
    {
        spec.size = holes.screw;
    }
    if (tapped)
    {
        spec.thread = THREAD_4_40;
    }
    markHolesAt(context, id, body, mapArray(holes.at, center => {
                        "start" : vector(center[0], center[1], -device.size[2]),
                        "direction" : Z_DIRECTION,
                        "length" : tapped ? holes.tappedDepth : device.size[2],
                        "blind" : tapped
                    }), spec);
}

function setDeviceProperties(context is Context, body is Query, properties is map)
{
    const housing = HOUSINGS[properties.housing];
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : properties.name });
    setDescription(context, body, properties);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : properties.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : properties.partNumber });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : housing.material });
    // A solid box's volume doesn't give its weight
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : properties.mass });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : housing.color });
}
