import type {
    Combinations,
    ConfiguredStudio,
    Input
} from "../../../fs/src/cli/configured-studios.ts";
import type {
    Dialog,
    DialogNode,
    DialogParameter,
    DialogSettings,
    Expression
} from "../../../fs/src/cli/dialog.ts";
import { type FeatureName, PartsError } from "../library.ts";
import type { PartEntry, Units } from "./file.ts";
import type { PrintAdapter, Stock } from "./operations.ts";

type Shape = Extract<PartEntry, { shape: string }>;

/** The feature a shape is made as, and its settings: those `robotOperations.fs` gives it. */
export interface FeatureUse {
    feature: FeatureName;
    settings: DialogSettings;
}

/** A library part's configuration as a dialog: its inputs, in Onshape's order. */
export function studioDialog(
    title: string,
    { inputs, groups }: Pick<ConfiguredStudio, "inputs" | "groups">
): Dialog {
    const isSwitch = new Set(
        inputs.filter(isCheckbox).map((input) => input.id)
    );
    // Onshape shows no input with only one option
    const shown = inputs.filter(
        ({ kind, options }) => kind !== "enum" || options.length > 1
    );
    const nodes = shown.flatMap((input): DialogNode[] => {
        const group = groups.find((each) => each.inputs.includes(input.id));
        if (group && group.inputs[0] !== input.id) return [];
        const inside = group
            ? shown.filter(({ id }) => group.inputs.includes(id))
            : [input];
        const { driver } = group ?? {};
        const row = (each: Input): DialogNode => {
            const node: DialogNode = { t: "p", k: each.id };
            return each.shownWhen
                ? {
                      t: "if",
                      c: anyOf(each.shownWhen, isSwitch),
                      a: [node],
                      b: [],
                      dg: []
                  }
                : node;
        };
        if (!group) return inside.map(row);
        return [
            ...inside.filter(({ id }) => id === driver).map(row),
            {
                t: "g",
                name: group.name,
                drive: driver ?? null,
                collapsed: false,
                c: inside.filter(({ id }) => id !== driver).map(row)
            }
        ];
    });
    const parameters = shown.map((input) => [
        input.id,
        inputParameter(input, isSwitch)
    ]);
    return {
        title,
        tree: nodes,
        parameters: Object.fromEntries(parameters) as Dialog["parameters"]
    };
}

function isCheckbox({ kind }: Input): boolean {
    return kind === "boolean" || kind === "switch";
}

function inputParameter(
    input: Input,
    isSwitch: ReadonlySet<string>
): DialogParameter {
    const { id, name, min, max, unit } = input;
    const shared = { name: id, label: name, default: input.defaultOption };
    if (isCheckbox(input)) return { ...shared, kind: "boolean" };
    switch (input.kind) {
        case "text":
            return { ...shared, kind: "string" };
        case "variable":
            return { ...shared, kind: "integer", min, max };
        case "quantity": {
            const isAngle = unit === "degree" || unit === "radian";
            return { ...shared, kind: isAngle ? "angle" : "length" };
        }
        default:
            return {
                ...shared,
                kind: "enum",
                hints: ["SHOW_LABEL"],
                options: input.options.map((option) => ({
                    value: option.id,
                    label: option.name,
                    ...(option.shownWhen && {
                        when: anyOf(option.shownWhen, isSwitch)
                    })
                }))
            };
    }
}

/** Whether any of some combinations of options is what's chosen. */
function anyOf(
    combinations: Combinations,
    isSwitch: ReadonlySet<string>
): Expression {
    const all = combinations.map(
        (combination): Expression => [
            "all",
            Object.entries(combination).map(
                ([id, option]): Expression => [
                    "op",
                    "==",
                    ["v", id],
                    ["is", isSwitch.has(id) ? option === "true" : option]
                ]
            )
        ]
    );
    return all.reduce((either, each) => ["||", either, each], ["is", false]);
}

/** The pitches Robot gear lists, by their teeth to the inch, and each one's pressure angle. */
export const GEAR_PITCHES: Record<number, { option: string; angle: number }> = {
    10: { option: "DP_10", angle: 20 },
    20: { option: "DP_20", angle: 14.5 },
    32: { option: "DP_32", angle: 20 }
};

/** The feature that makes a shape, with all that's set in it; none, for one that's only drawn. */
export function featureOf(
    entry: Shape,
    units: Units,
    from: { stock?: Stock; adapter?: PrintAdapter }
): FeatureUse | undefined {
    const own = fieldsFeature(entry, units, from);
    if (!("settings" in entry) || !entry.settings) return own;
    if (!own) throw new PartsError("only what a feature makes has settings");
    return { ...own, settings: { ...own.settings, ...entry.settings } };
}

/** Whether its feature has to run, for what the functions its fields call don't take. */
export function hasSettings(entry: Shape): boolean {
    return "settings" in entry && entry.settings !== undefined;
}

/** What its fields alone set. */
export function fieldsFeature(
    entry: Shape,
    units: Units,
    { stock, adapter }: { stock?: Stock; adapter?: PrintAdapter }
): FeatureUse | undefined {
    const long = (length: number) => `${length} ${units}`;
    switch (entry.shape) {
        case "gear": {
            const { teeth, pitch, pressureAngle, helix, bore } = entry;
            const listed = GEAR_PITCHES[pitch];
            return madeAs("robotGear", {
                teeth,
                ...(listed?.angle === pressureAngle
                    ? { pitch: listed.option }
                    : {
                          pitch: "CUSTOM",
                          customPitch: "DIAMETRAL_PITCH",
                          diametralPitch: pitch,
                          pressureAngle: `${pressureAngle} deg`
                      }),
                thickness: long(entry.thickness),
                ...(helix && {
                    helical: true,
                    helixAngle: `${Math.abs(helix)} deg`,
                    hand: helix > 0 ? "RIGHT" : "LEFT"
                }),
                addBore: bore !== undefined,
                ...(bore && {
                    boreShape: bore.profile === "hex" ? "HEX" : "ROUND",
                    boreHexSize: "CUSTOM",
                    hexWidth: long(bore.across),
                    boreDiameter: long(bore.across),
                    fit: "NONE",
                    entranceChamfer: false
                }),
                addMateConnectors: false
            });
        }
        case "pulley": {
            const { belt, beltWidth, teeth, flanges, bore } = entry;
            return madeAs("robotPulley", {
                frcBeltTypePath:
                    beltWidth === undefined ? belt : `${belt} > Custom`,
                isCustomBeltWidth: beltWidth !== undefined,
                ...(beltWidth !== undefined && {
                    customBeltWidth: long(beltWidth)
                }),
                pulleyTeeth: teeth,
                addFlanges: flanges !== undefined,
                ...(flanges && { flangeSize: flanges.toUpperCase() }),
                addBore: bore !== undefined,
                ...(bore && {
                    boreType: bore.profile === "hex" ? "HEX" : "HOLE",
                    hexWidth: long(bore.across),
                    boreDiameter: long(bore.across),
                    fit: "CLOSE",
                    entranceChamfer: false
                }),
                addMateConnectors: false,
                allowSimplification: false
            });
        }
        case "tube":
            if (!stock) return undefined;
            return madeAs("robotFrame", {
                frcFrame: pathOf(stock),
                ...(entry.firstHole !== undefined && {
                    holeStart: long(entry.firstHole)
                }),
                placement: "POINT",
                depth: long(entry.length),
                tieHoles: false
            });
        case "nutStrip":
            if (!stock) return undefined;
            return madeAs("robotNutStrip", {
                frcNutStrip: pathOf(stock),
                placement: "POINT",
                depth: long(entry.length),
                tieHoles: false
            });
        case "shaft":
            if (!stock) return undefined;
            return madeAs("robotShaft", {
                frcShaft: pathOf(stock),
                depth: long(entry.length)
            });
        case "printAdapter":
            return adapter && madeAs("robotPrintAdapter", adapter.choice);
        case "plate":
        case "hub":
        case "box":
        case "cylinder":
            return undefined;
    }
}

function madeAs(
    feature: FeatureName,
    settings: Record<string, string | number | boolean>
): FeatureUse {
    return {
        feature,
        settings: Object.fromEntries(
            Object.entries(settings).map(([key, value]) => [key, String(value)])
        )
    };
}

function pathOf({ path }: Stock): string {
    return Object.values(path).join(" > ");
}
