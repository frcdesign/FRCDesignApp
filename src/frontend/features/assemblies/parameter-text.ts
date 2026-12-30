import type {
    AssemblyScene,
    ParameterField,
    ParameterOption,
    ParameterValue
} from "../../../../skill/src/assembly/scene.ts";
import { m } from "../../paraglide/messages";

export function parameterName(field: ParameterField): string {
    switch (field) {
        case "stock":
            return m.assemblyViewerParameterStock();
        case "size":
            return m.assemblyViewerParameterSize();
        case "height":
            return m.assemblyViewerParameterHeight();
        case "width":
            return m.assemblyViewerParameterWidth();
        case "depth":
            return m.assemblyViewerParameterDepth();
        case "wall":
            return m.assemblyViewerParameterWall();
        case "length":
            return m.assemblyViewerParameterLength();
        case "firstHole":
            return m.assemblyViewerParameterFirstHole();
        case "profile":
            return m.assemblyViewerParameterProfile();
        case "across":
            return m.assemblyViewerParameterAcross();
        case "boreProfile":
            return m.assemblyViewerParameterBoreProfile();
        case "bore":
            return m.assemblyViewerParameterBore();
        case "boreDepth":
            return m.assemblyViewerParameterBoreDepth();
        case "tap":
            return m.assemblyViewerParameterTap();
        case "teeth":
            return m.assemblyViewerParameterTeeth();
        case "links":
            return m.assemblyViewerParameterLinks();
        case "pitch":
            return m.assemblyViewerParameterPitch();
        case "pressureAngle":
            return m.assemblyViewerParameterPressureAngle();
        case "helix":
            return m.assemblyViewerParameterHelix();
        case "thickness":
            return m.assemblyViewerParameterThickness();
        case "adapter":
            return m.assemblyViewerParameterAdapter();
        case "belt":
            return m.assemblyViewerParameterBelt();
        case "beltWidth":
            return m.assemblyViewerParameterBeltWidth();
        case "flanges":
            return m.assemblyViewerParameterFlanges();
        case "seat":
            return m.assemblyViewerParameterSeat();
        case "seatDepth":
            return m.assemblyViewerParameterSeatDepth();
        case "corner":
            return m.assemblyViewerParameterCorner();
        case "pattern":
            return m.assemblyViewerParameterPattern();
        case "tab":
            return m.assemblyViewerParameterTab();
        case "rib":
            return m.assemblyViewerParameterRib();
        case "spacing":
            return m.assemblyViewerParameterSpacing();
        case "diameter":
            return m.assemblyViewerParameterDiameter();
    }
}

function optionName(option: ParameterOption): string {
    switch (option) {
        case "round":
            return m.assemblyViewerOptionRound();
        case "hex":
            return m.assemblyViewerOptionHex();
        case "small":
            return m.assemblyViewerOptionSmall();
        case "medium":
            return m.assemblyViewerOptionMedium();
        case "large":
            return m.assemblyViewerOptionLarge();
        case "triangles":
            return m.assemblyViewerOptionTriangles();
        case "squares":
            return m.assemblyViewerOptionSquares();
        case "truss":
            return m.assemblyViewerOptionTruss();
    }
}

/** A length as it was typed, rather than to a fixed number of places. */
export function enteredLength(
    meters: number,
    units: AssemblyScene["units"]
): string {
    return units === "in"
        ? m.assemblyViewerInches({
              value: Number((meters / 0.0254).toFixed(4))
          })
        : m.assemblyViewerMillimeters({
              value: Number((meters * 1000).toFixed(3))
          });
}

export function parameterText(
    value: Exclude<ParameterValue, { isOn: boolean }>,
    units: AssemblyScene["units"]
): string {
    if ("meters" in value) return enteredLength(value.meters, units);
    if ("degrees" in value)
        return m.assemblyViewerDegrees({ value: value.degrees });
    return "option" in value ? optionName(value.option) : value.text;
}
