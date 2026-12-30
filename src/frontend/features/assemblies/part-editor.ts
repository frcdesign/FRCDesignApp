import {
    type Dialog,
    type DialogSettings,
    parameterOf,
    settingOf
} from "../../../../fs/src/cli/dialog.ts";
import { QuantityType, Unit } from "@backend/features/configurations/enums";
import {
    evaluateBaseValue,
    formatValueInUnit
} from "@backend/features/configurations/input-parser";
import type { PartEdit } from "../../../../skill/src/assembly/edit.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";

/** Changes the parts of the assembly that's shown. */
export interface PartEditor {
    /** The assembly without the edit being made, but with those being saved. */
    saved: AssemblyScene;
    /** Gets ready, which takes a few seconds, for a part whose dialog has opened. */
    start: (place: Pick<PartEdit, "file" | "entry">) => void;
    /** Shows a part as it would be, or as it's saved without one. */
    preview: (edit: PartEdit | undefined) => void;
    isBuilding: boolean;
    /** Making sure that it can be made, before it's saved. */
    isSaving: boolean;
    /** Why the part can't be made as it's set, or saved. */
    error?: string;
    /** Saves it, which goes on after this answers. Answers whether it can be made. */
    save: (edit: PartEdit) => Promise<boolean>;
}

/** Which file a part is in, and what it's called there. */
export function placeOf(
    { assemblies }: Pick<AssemblyScene, "assemblies">,
    /** The one shown. */
    file: string,
    { entry }: Pick<ScenePart, "entry">
): Pick<PartEdit, "file" | "entry"> {
    const around = assemblies
        .filter(({ id }) => entry.startsWith(`${id}/`))
        .sort((a, b) => b.id.length - a.id.length)
        .at(0);
    return around
        ? { file: around.file, entry: entry.slice(around.id.length + 1) }
        : { file, entry };
}

/** The settings that aren't as they were, with each quantity worked out. */
export function changedSettings(
    dialog: Dialog,
    made: DialogSettings,
    settings: DialogSettings,
    units: AssemblyScene["units"]
): DialogSettings {
    return Object.fromEntries(
        Object.keys(settings).flatMap((key) => {
            const value = settings[key];
            return value === settingOf(dialog, made, key)
                ? []
                : [[key, plainQuantity(dialog, key, value, units)]];
        })
    );
}

function plainQuantity(
    dialog: Dialog,
    key: string,
    value: string,
    units: AssemblyScene["units"]
): string {
    switch (parameterOf(dialog, key)?.kind) {
        case "length":
            return worked(
                value,
                QuantityType.LENGTH,
                units === "in" ? Unit.INCH : Unit.MILLIMETER
            );
        case "angle":
            return worked(value, QuantityType.ANGLE, Unit.DEGREE);
        case "integer":
        case "real":
            return worked(value, QuantityType.REAL, Unit.UNITLESS);
        default:
            return value;
    }
}

function worked(text: string, type: QuantityType, unit: Unit): string {
    const value = evaluateBaseValue(text, type, unit);
    if (!value) return text;
    // Its zeros would be kept in the file
    return trimmed(formatValueInUnit(value, unit));
}

/** Without the zeros a number is padded with. */
export function trimmed(text: string): string {
    return text.replace(/(\.\d*?)0+(?=\D|$)/, "$1").replace(/\.(?=\D|$)/, "");
}
