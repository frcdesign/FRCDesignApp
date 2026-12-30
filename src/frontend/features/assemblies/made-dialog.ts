import type {
    Dialog,
    DialogNode,
    DialogParameter,
    DialogSettings
} from "../../../../fs/src/cli/dialog.ts";
import type {
    AssemblyScene,
    ParameterField,
    ParameterOption,
    SceneModel,
    SceneParameter
} from "../../../../skill/src/assembly/scene.ts";
import { m } from "../../paraglide/messages";

type Units = AssemblyScene["units"];

/** What a part was made with, as one dialog: its feature's or configuration's, then what else its file says. */
export function madeDialog(
    { dialogs = [], units }: Pick<AssemblyScene, "dialogs" | "units">,
    { made, parameters = [] }: SceneModel,
    name: string
): { dialog: Dialog; settings: DialogSettings } | undefined {
    const from = made && dialogs[made.dialog];
    if (!from && parameters.length === 0) return undefined;
    const added = listedDialog(parameters, units);
    const isMixed = from !== undefined && parameters.length > 0;
    const { loose, groups } = added;
    return {
        dialog: {
            title: from?.title ?? name,
            tree: [
                ...(from?.tree ?? []),
                ...(isMixed && loose.length > 0
                    ? [groupNode(m.assemblyViewerGroupAdded(), loose)]
                    : loose),
                ...groups
            ],
            parameters: { ...from?.parameters, ...added.parameters }
        },
        settings: { ...(from && made.settings), ...added.settings }
    };
}

function groupNode(name: string, c: DialogNode[]): DialogNode {
    return { t: "g", name, drive: null, collapsed: false, c };
}

/** Values its file has with no feature of their own, as a dialog's rows. */
function listedDialog(listed: readonly SceneParameter[], units: Units) {
    const loose: DialogNode[] = [];
    const groups = new Map<string, DialogNode[]>();
    const parameters: Record<string, DialogParameter> = {};
    const settings: Record<string, string> = {};
    listed.forEach((each, i) => {
        // No feature's parameter has a space in its key
        const key =
            "field" in each && each.at ? `at:${each.at}` : `listed ${i}`;
        const [parameter, setting] = rowOf(each, key, units);
        parameters[key] = parameter;
        settings[key] = setting;
        const group = groupOf(each);
        const into = group === undefined ? loose : (groups.get(group) ?? []);
        into.push({ t: "p", k: key });
        if (group !== undefined) groups.set(group, into);
    });
    return {
        loose,
        groups: [...groups].map(([name, rows]) => groupNode(name, rows)),
        parameters,
        settings
    };
}

function rowOf(
    each: SceneParameter,
    name: string,
    units: Units
): [DialogParameter, string] {
    if ("hole" in each) {
        const { meters, tap, count } = each.hole;
        const diameter = enteredLength(meters, units);
        const label = tap
            ? m.assemblyViewerTappedHole({ diameter, tap })
            : diameter;
        return [
            {
                name,
                label,
                kind: "integer",
                default: "",
                hints: ["READ_ONLY"]
            },
            String(count)
        ];
    }
    const { value } = each;
    const shared = {
        name,
        label: parameterName(each.field),
        default: "",
        // Worked out, rather than in its file
        ...(!each.at && { hints: ["READ_ONLY"] })
    };
    if ("meters" in value) {
        const setting = enteredLength(value.meters, units);
        return [{ ...shared, kind: "length" }, setting];
    }
    if ("degrees" in value) {
        return [{ ...shared, kind: "angle" }, `${value.degrees} deg`];
    }
    if ("number" in value) {
        return [{ ...shared, kind: "real" }, String(value.number)];
    }
    if ("text" in value) return [{ ...shared, kind: "string" }, value.text];
    const options = OPTIONS.find((some) => some.includes(value.option)) ?? [];
    return [
        {
            ...shared,
            kind: "enum",
            options: options.map((option) => ({
                value: option,
                label: optionName(option)
            }))
        },
        value.option
    ];
}

function groupOf(parameter: SceneParameter): string | undefined {
    if ("hole" in parameter) return m.assemblyViewerGroupHoles();
    const { group } = parameter;
    if (group === undefined) return undefined;
    return group === "lightening"
        ? m.assemblyViewerGroupLightening()
        : m.assemblyViewerGroupLayer({ number: group.layer });
}

/** A length as it was typed, rather than to a fixed number of places. */
function enteredLength(meters: number, units: Units): string {
    return units === "in"
        ? m.assemblyViewerInches({
              value: Number((meters / 0.0254).toFixed(4))
          })
        : m.assemblyViewerMillimeters({
              value: Number((meters * 1000).toFixed(3))
          });
}

/** Those a file chooses between. */
const OPTIONS: ParameterOption[][] = [
    ["round", "hex"],
    ["small", "medium", "large"],
    ["triangles", "squares", "truss"]
];

function parameterName(field: ParameterField): string {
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
