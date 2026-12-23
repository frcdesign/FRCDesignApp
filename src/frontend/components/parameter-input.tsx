/** The configuration dialog's inputs, for any `ConfigurationParameter`: the insert menu's, and Auto Assembly's. */
import { Checkbox, type ComboboxProps, Select, TextInput } from "@mantine/core";
import { ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
    type BooleanParameter,
    type ConfigurationParameter,
    type EnumParameter,
    ParameterRole,
    ParameterType,
    type QuantityParameter,
    type Selection,
    type StringParameter
} from "@backend/features/configurations/contract";
import {
    evaluateCondition,
    getEvaluateOptions,
    getVisibleOptions,
    resolveSelectedOption
} from "@backend/features/configurations/utils";
import {
    colorChannels,
    isColorText,
    isDerivationVariable
} from "@backend/features/configurations/roles";
import {
    colorText,
    parseRgba,
    type Rgba
} from "@backend/features/configurations/colors";
import { QuantityType } from "@backend/features/configurations/enums";
import { evaluateExpression } from "@backend/features/configurations/input-parser";
import { useUnitInfo } from "../lib/unit-info";
import { m } from "../paraglide/messages";
import { ColorPickerInput } from "./color-picker-input";
import { InfoTooltip } from "./info-tooltip";
import classes from "./parameter-input.module.css";

interface ParameterGridProps {
    children: ReactNode;
}

/** What parameter inputs sit in: a row each, its name as wide as its text, then its control. */
export function ParameterGrid(props: ParameterGridProps): ReactNode {
    return <div className={classes.grid}>{props.children}</div>;
}

interface LabeledRowProps {
    label: string;
    /** The id of the control the label is for; none for a row that only shows something. */
    inputId?: string;
    children: ReactNode;
}

/** A row of the grid: a name, then its control. */
export function LabeledRow(props: LabeledRowProps): ReactNode {
    const { label, inputId, children } = props;
    return (
        <div className={classes.row}>
            <label className={classes.label} htmlFor={inputId}>
                {label}
            </label>
            {children}
        </div>
    );
}

interface ParameterCellsProps {
    parameter: ConfigurationParameter;
    inputId: string;
    children: ReactNode;
}

function ParameterCells(props: ParameterCellsProps): ReactNode {
    const { parameter, inputId, children } = props;
    return (
        <LabeledRow label={parameter.name} inputId={inputId}>
            {children}
        </LabeledRow>
    );
}

// Lets a long option sit on one line where there is room.
const DROPDOWN_PROPS: ComboboxProps = {
    width: "max-content",
    // Placed before it is measured, a dropdown past the edge would widen a phone's layout viewport.
    floatingStrategy: "fixed",
    position: "bottom-end",
    middlewares: {
        shift: { padding: 8 },
        size: {
            padding: 8,
            apply: ({ rects, availableWidth, elements }) => {
                Object.assign(elements.floating.style, {
                    minWidth: `${rects.reference.width}px`,
                    maxWidth: `${availableWidth}px`
                });
            }
        }
    }
};

export interface ParameterInputProps<
    T extends ConfigurationParameter = ConfigurationParameter
> {
    parameter: T;
    /** Absent when the selection omits it, which means the default. */
    value: string | undefined;
    onValueChange: (newValue: string | undefined) => void;
    /** What its condition and its options' conditions are read against. */
    selection: Selection;
    parameters: ConfigurationParameter[];
    /** Its control's id, unique on the page; the parameter's own by default. */
    inputId?: string;
    /** Whether a color takes an opacity, as a FeatureScript-generated part's does. */
    withAlpha?: boolean;
    /** Sets several parameters at once, which a color's channels need; without it they're shown one by one. */
    onSelectionChange?: (selection: Selection) => void;
    /** Marked as what's wrong with the configuration. */
    isFaulty?: boolean;
}

function inputIdOf(props: ParameterInputProps): string {
    return props.inputId ?? props.parameter.id;
}

/**
 * One parameter's row, as Onshape's configuration panel shows it: nothing
 * while its condition doesn't hold, and an enum's options as their conditions
 * allow.
 */
export function ParameterInput(props: ParameterInputProps): ReactNode {
    const { parameter, selection, parameters } = props;

    if (!evaluateCondition(parameter.condition, selection, parameters)) {
        return null;
    }

    switch (parameter.type) {
        case ParameterType.ENUM:
            return <EnumInput {...props} parameter={parameter} />;
        case ParameterType.BOOLEAN:
            return <BooleanInput {...props} parameter={parameter} />;
        case ParameterType.STRING:
            return <StringInput {...props} parameter={parameter} />;
        case ParameterType.QUANTITY:
            if (
                parameter.role === ParameterRole.COLOR_CHANNEL &&
                props.onSelectionChange
            ) {
                return <ColorChannelsInput {...props} parameter={parameter} />;
            }
            return <QuantityInput {...props} parameter={parameter} />;
    }
}

function EnumInput(props: ParameterInputProps<EnumParameter>): ReactNode {
    const { parameter, value, onValueChange, selection, parameters } = props;

    const visibleOptions = getVisibleOptions(parameter, selection, parameters);
    // Already settled by normalizeSelection; nothing visible means nothing to show.
    const currentOption = resolveSelectedOption(
        visibleOptions,
        value,
        parameter.default
    );
    if (!currentOption) {
        return null;
    }

    return (
        <ParameterCells parameter={parameter} inputId={inputIdOf(props)}>
            <Select
                id={inputIdOf(props)}
                data={visibleOptions.map((option) => ({
                    value: option.id,
                    label: option.name
                }))}
                value={currentOption.id}
                error={props.isFaulty}
                allowDeselect={false}
                checkIconPosition="right"
                maxDropdownHeight={250}
                comboboxProps={DROPDOWN_PROPS}
                onChange={(newValue) => {
                    if (newValue !== null) {
                        onValueChange(newValue);
                    }
                }}
            />
        </ParameterCells>
    );
}

function BooleanInput(props: ParameterInputProps<BooleanParameter>): ReactNode {
    const { parameter, value, onValueChange } = props;
    return (
        <ParameterCells parameter={parameter} inputId={inputIdOf(props)}>
            <Checkbox
                id={inputIdOf(props)}
                className={classes.checkbox}
                error={props.isFaulty}
                checked={(value ?? parameter.default) === "true"}
                onChange={(event) =>
                    onValueChange(
                        event.currentTarget.checked ? "true" : "false"
                    )
                }
            />
        </ParameterCells>
    );
}

function StringInput(props: ParameterInputProps<StringParameter>): ReactNode {
    const { parameter, value, onValueChange } = props;
    if (isColorText(parameter)) {
        return <ColorTextInput {...props} />;
    }
    if (isDerivationVariable(parameter)) {
        return (
            <ParameterCells parameter={parameter} inputId={inputIdOf(props)}>
                <TextInput
                    id={inputIdOf(props)}
                    value={value ?? parameter.default}
                    readOnly
                    rightSection={
                        <InfoTooltip label={m.parameterDerivationNote()} />
                    }
                />
            </ParameterCells>
        );
    }
    return (
        <ParameterCells parameter={parameter} inputId={inputIdOf(props)}>
            <TextInput
                id={inputIdOf(props)}
                value={value ?? parameter.default}
                error={props.isFaulty}
                onChange={(event) => onValueChange(event.currentTarget.value)}
            />
        </ParameterCells>
    );
}

/** A color typed in as text, sent as `colorText` spells it, as `4DD188`. */
function ColorTextInput(
    props: ParameterInputProps<StringParameter>
): ReactNode {
    const { parameter, value, onValueChange, withAlpha = false } = props;
    return (
        <ParameterCells parameter={parameter} inputId={inputIdOf(props)}>
            <ColorPickerInput
                id={inputIdOf(props)}
                value={parseRgba(value ?? parameter.default)}
                isFaulty={props.isFaulty}
                withAlpha={withAlpha}
                onColorChange={(color) => onValueChange(colorText(color))}
            />
        </ParameterCells>
    );
}

/** A channel's value as 0 to 255, whether the part counts it to 255 or to 1. */
function channelScale(parameter: QuantityParameter): number {
    return parameter.max <= 1 ? 1 : 255;
}

function channelValue(parameter: QuantityParameter, value: number): string {
    const scaled = (value / 255) * channelScale(parameter);
    return String(
        parameter.quantityType === QuantityType.INTEGER
            ? Math.round(scaled)
            : Number(scaled.toFixed(4))
    );
}

/** A color spelled out as red, green and blue parameters: one picker in the first's row, and nothing in the others'. */
function ColorChannelsInput(
    props: ParameterInputProps<QuantityParameter>
): ReactNode {
    const { parameter, selection, parameters, onSelectionChange } = props;
    const channels = colorChannels(parameters);
    if (channels?.[0]?.id !== parameter.id) {
        return null;
    }

    const rgb = channels.map((channel) => {
        const counted = Number(selection[channel.id] ?? channel.default);
        return Math.round(
            Math.min(255, Math.max(0, (counted / channelScale(channel)) * 255))
        );
    });
    const color = rgb.every(Number.isFinite)
        ? ([...rgb, 1] as Rgba)
        : undefined;

    return (
        <LabeledRow
            label={m.parameterColorChannels()}
            inputId={inputIdOf(props)}
        >
            <ColorPickerInput
                id={inputIdOf(props)}
                value={color}
                withAlpha={false}
                onColorChange={(picked) => {
                    const next = { ...selection };
                    channels.forEach((channel, index) => {
                        next[channel.id] = channelValue(channel, picked[index]);
                    });
                    if (
                        channels.some(
                            (channel) =>
                                next[channel.id] !== selection[channel.id]
                        )
                    ) {
                        onSelectionChange?.(next);
                    }
                }}
            />
        </LabeledRow>
    );
}

function QuantityInput(
    props: ParameterInputProps<QuantityParameter>
): ReactNode {
    // Keeps what was typed; `value` re-seeds it only when it changes elsewhere.
    const { parameter, value, onValueChange } = props;
    // Doesn't hold up the panel: the box shows its own unit until these arrive.
    const unitInfo = useUnitInfo();

    const evaluateOptions = useMemo(
        () => getEvaluateOptions(parameter, unitInfo),
        [parameter, unitInfo]
    );

    const inputRef = useRef<HTMLInputElement>(null);
    const [focused, setFocused] = useState(false);
    // Some browsers drop the focus selection on the click's mouseup, so reselect.
    const selectOnMouseUp = useRef(false);

    const [box, setBox] = useState(() =>
        evaluateExpression(value ?? parameter.default, evaluateOptions)
    );

    // After focus swaps the display for the expression, since changing the
    // value drops a selection made before it.
    useLayoutEffect(() => {
        if (focused) {
            inputRef.current?.select();
        }
    }, [focused]);

    // A value this box didn't submit came from elsewhere, such as a saved part.
    const [emitted, setEmitted] = useState(value);
    if (value !== emitted) {
        setEmitted(value);
        setBox(evaluateExpression(value ?? parameter.default, evaluateOptions));
    }

    const handleSubmit = () => {
        setFocused(false);
        const result = evaluateExpression(box.expression, evaluateOptions);
        setBox(result);
        // An error keeps the last good value, so the thumbnail still matches it.
        if (result.errorMessage) {
            return;
        }
        // Collapsed once it reaches the selection, which then re-seeds this box.
        setEmitted(result.expression);
        onValueChange(result.expression);
    };

    return (
        <ParameterCells parameter={parameter} inputId={inputIdOf(props)}>
            <TextInput
                id={inputIdOf(props)}
                ref={inputRef}
                value={focused ? box.expression : box.display}
                error={box.errorMessage ?? props.isFaulty}
                onMouseDown={(event) => {
                    selectOnMouseUp.current =
                        document.activeElement !== event.currentTarget;
                }}
                onMouseUp={(event) => {
                    if (selectOnMouseUp.current) {
                        selectOnMouseUp.current = false;
                        event.preventDefault();
                    }
                }}
                onFocus={() => setFocused(true)}
                onBlur={handleSubmit}
                onKeyDown={(event) => {
                    // blur() submits; calling handleSubmit too ran it twice.
                    if (event.key === "Enter") {
                        inputRef.current?.blur();
                    }
                }}
                onChange={(event) => {
                    // React clears `currentTarget` before the updater runs.
                    const expression = event.currentTarget.value;
                    setBox((current) => ({ ...current, expression }));
                }}
            />
        </ParameterCells>
    );
}
