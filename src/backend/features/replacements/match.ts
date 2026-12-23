/** Finds the configuration of a replacement that is the part someone saved. */
import {
    type ConfigurationParameter,
    ParameterType,
    type PartialSelection,
    type Selection
} from "../configurations/contract";
import { evaluateExpression } from "../configurations/input-parser";
import { isDerivationVariable } from "../configurations/roles";
import {
    appliedValues,
    canonicalValue,
    findRecord,
    toKey,
    toSelection
} from "../configurations/selection";
import type { InsertableConfiguration } from "../configurations/stored-selections";
import { getEvaluateOptions, getVisibleOptions } from "../configurations/utils";

/**
 * The replacement's configuration with the saved one's part number, else the
 * one with all its values; undefined when neither names one. Parameters are
 * the same when their ids are.
 */
export function matchSelection(
    stored: PartialSelection | undefined,
    replaced: InsertableConfiguration,
    replacement: InsertableConfiguration
): Selection | undefined {
    const selection = toSelection(stored ?? {}, replaced.parameters);
    const values = appliedValues(selection, replaced.parameters);
    const applied = replaced.parameters.filter(
        (parameter) =>
            values[parameter.id] !== undefined &&
            !isDerivationVariable(parameter)
    );
    const carried: PartialSelection = {};
    for (const parameter of applied) {
        const target = replacement.parameters.find(
            ({ id }) => id === parameter.id
        );
        if (target && accepts(target, parameter, values[parameter.id])) {
            carried[parameter.id] = values[parameter.id];
        }
    }
    const isCarried = (parameter: ConfigurationParameter) =>
        carried[parameter.id] !== undefined;

    const partNumber = findRecord(selection, replaced.records)?.partNumber;
    if (partNumber) {
        const sameNumber = new Map<string, Selection>();
        for (const record of replacement.records) {
            if (sameText(record.partNumber, partNumber)) {
                const match = toSelection(
                    { ...carried, ...record.values },
                    replacement.parameters
                );
                sameNumber.set(toKey(match, replacement.parameters), match);
            }
        }
        // A part number doesn't say a typed-in value, such as a cut length.
        const losesValue = applied.some(
            (parameter) =>
                isTyped(parameter) &&
                !isCarried(parameter) &&
                !isDefault(parameter, values[parameter.id])
        );
        const [match] = sameNumber.values();
        if (sameNumber.size === 1 && !losesValue) {
            return match;
        }
    }

    // A part with nothing to configure says nothing about which configuration it is.
    if (applied.length === 0 && replacement.parameters.length > 0) {
        return undefined;
    }
    const match = toSelection(carried, replacement.parameters);
    return applied.every(isCarried) &&
        applied.every(({ id }) => offers(match, id, replacement.parameters))
        ? match
        : undefined;
}

/** Whether a parameter can hold what the same one held before. */
function accepts(
    target: ConfigurationParameter,
    source: ConfigurationParameter,
    value: string
): boolean {
    if (
        target.type === ParameterType.QUANTITY &&
        source.type === ParameterType.QUANTITY
    ) {
        return (
            target.quantityType === source.quantityType &&
            evaluateExpression(value, getEvaluateOptions(target, undefined))
                .errorMessage === undefined
        );
    }
    if (target.type === ParameterType.ENUM) {
        return (
            source.type === target.type &&
            target.options.some((option) => option.id === value)
        );
    }
    return target.type === source.type;
}

/** Whether the parameter is shown beside the selection's other values, its option too. */
function offers(
    selection: Selection,
    parameterId: string,
    parameters: ConfigurationParameter[]
): boolean {
    const parameter = parameters.find(({ id }) => id === parameterId);
    const value = appliedValues(selection, parameters)[parameterId];
    if (parameter?.type !== ParameterType.ENUM || value === undefined) {
        return value !== undefined;
    }
    return getVisibleOptions(parameter, selection, parameters).some(
        (option) => option.id === value
    );
}

function isTyped(parameter: ConfigurationParameter): boolean {
    return (
        parameter.type === ParameterType.QUANTITY ||
        parameter.type === ParameterType.STRING
    );
}

function isDefault(parameter: ConfigurationParameter, value: string): boolean {
    return (
        canonicalValue(parameter, value) ===
        canonicalValue(parameter, parameter.default)
    );
}

function sameText(a: string | undefined, b: string): boolean {
    return a?.trim().toUpperCase() === b.trim().toUpperCase();
}
