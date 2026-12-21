/** The configuration dialog's inputs, for any `ConfigurationParameter`: the insert menu's, and Auto Assembly's. */
import {
    Checkbox,
    ColorInput,
    ColorSwatch,
    type ComboboxProps,
    Group,
    Select,
    Stack,
    TextInput
} from "@mantine/core";
import { ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
    type BooleanParameter,
    type ConfigurationParameter,
    type EnumParameter,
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
    isColorText,
    isDerivationVariable
} from "@backend/features/configurations/roles";
import {
    parseColor,
    STANDARD_COLORS,
    StandardColor,
    standardColorOf
} from "@backend/features/configurations/colors";
import { evaluateExpression } from "@backend/features/configurations/input-parser";
import { useUnitInfo } from "../lib/unit-info";
import { m } from "../paraglide/messages";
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
                onChange={(event) => onValueChange(event.currentTarget.value)}
            />
        </ParameterCells>
    );
}

const CUSTOM_COLOR = "custom";

function standardColorName(color: StandardColor): string {
    switch (color) {
        case StandardColor.PRINTED_GREEN:
            return m.parameterColorPrintedGreen();
        case StandardColor.GENERAL_WHITE:
            return m.parameterColorGeneralWhite();
        case StandardColor.LIGHT_GREY:
            return m.parameterColorLightGrey();
        case StandardColor.MEDIUM_GREY:
            return m.parameterColorMediumGrey();
        case StandardColor.STEEL_GREY:
            return m.parameterColorSteelGrey();
        case StandardColor.LIGHTER_BLACK:
            return m.parameterColorLighterBlack();
        case StandardColor.GENERAL_BLACK:
            return m.parameterColorGeneralBlack();
        case StandardColor.DARK_BLACK:
            return m.parameterColorDarkBlack();
        case StandardColor.MACHINED_BRASS_YELLOW:
            return m.parameterColorMachinedBrassYellow();
        case StandardColor.BRASS_YELLOW:
            return m.parameterColorBrassYellow();
        case StandardColor.BRASS_GOLD:
            return m.parameterColorBrassGold();
        case StandardColor.DARK_YELLOW:
            return m.parameterColorDarkYellow();
        case StandardColor.REV_ORANGE:
            return m.parameterColorRevOrange();
        case StandardColor.RED:
            return m.parameterColorRed();
        case StandardColor.DARK_RED:
            return m.parameterColorDarkRed();
        case StandardColor.PCB_GREEN:
            return m.parameterColorPcbGreen();
        case StandardColor.COPPER:
            return m.parameterColorCopper();
        case StandardColor.BEARING_RECESS:
            return m.parameterColorBearingRecess();
        case StandardColor.CAN_HIGH:
            return m.parameterColorCanHigh();
        case StandardColor.CAN_LOW:
            return m.parameterColorCanLow();
        case StandardColor.BLUE_NITRILE:
            return m.parameterColorBlueNitrile();
        case StandardColor.LIMELIGHT_LENS:
            return m.parameterColorLimelightLens();
        case StandardColor.STATUS_LIGHT:
            return m.parameterColorStatusLight();
        case StandardColor.YELLOWED_PLASTIC:
            return m.parameterColorYellowedPlastic();
        case StandardColor.WCP_ALUMINUM_GEARS:
            return m.parameterColorWcpAluminumGears();
        case StandardColor.REDLINE_BODY:
            return m.parameterColorRedlineBody();
        case StandardColor.ANDYMARK_ALUMINUM_GEARS:
            return m.parameterColorAndymarkAluminumGears();
        case StandardColor.ZINC_COATED_STEEL:
            return m.parameterColorZincCoatedSteel();
        case StandardColor.DARK_GREY:
            return m.parameterColorDarkGrey();
        case StandardColor.ALUMINUM_GEARS:
            return m.parameterColorAluminumGears();
        case StandardColor.WEDGETOP_TREAD:
            return m.parameterColorWedgetopTread();
        case StandardColor.BRONZE_BUSHINGS:
            return m.parameterColorBronzeBushings();
        case StandardColor.BRASS_PNEUMATICS:
            return m.parameterColorBrassPneumatics();
    }
}

const COLOR_OPTIONS = [
    ...Object.values(StandardColor).map((color) => ({
        value: color,
        label: standardColorName(color)
    })),
    { value: CUSTOM_COLOR, label: m.parameterColorCustom() }
];

/** A swatch of a hex code, or of nothing where there's none. */
function swatch(hex: string | undefined): ReactNode {
    return (
        <ColorSwatch
            size={14}
            color={hex === undefined ? "transparent" : `#${hex}`}
        />
    );
}

/**
 * A color typed in as text, offered as the standard colors and Custom, which
 * takes a hex code. Each is sent as its hex code, as `4DD188`.
 */
function ColorTextInput(
    props: ParameterInputProps<StringParameter>
): ReactNode {
    const { parameter, value, onValueChange } = props;
    const [pickedCustom, setPickedCustom] = useState(false);
    // Sent once it's left, as a quantity is: Mantine ends a change at every valid keystroke.
    const [typed, setTyped] = useState<string | undefined>(undefined);

    const current = value ?? parameter.default;
    const hex = parseColor(current);
    const standard = standardColorOf(current);
    const custom = pickedCustom || standard === undefined;

    const submit = (text: string) => {
        setTyped(undefined);
        const parsed = parseColor(text);
        if (parsed !== undefined) {
            onValueChange(parsed);
        }
    };

    return (
        <ParameterCells parameter={parameter} inputId={inputIdOf(props)}>
            <Stack gap="xs">
                <Select
                    id={inputIdOf(props)}
                    data={COLOR_OPTIONS}
                    value={custom ? CUSTOM_COLOR : standard}
                    allowDeselect={false}
                    searchable
                    checkIconPosition="right"
                    maxDropdownHeight={250}
                    comboboxProps={DROPDOWN_PROPS}
                    leftSection={swatch(hex)}
                    renderOption={({ option }) => (
                        <Group gap="xs" wrap="nowrap">
                            {swatch(
                                option.value === CUSTOM_COLOR
                                    ? undefined
                                    : STANDARD_COLORS[
                                          option.value as StandardColor
                                      ]
                            )}
                            {option.label}
                        </Group>
                    )}
                    onChange={(next) => {
                        if (next === CUSTOM_COLOR) {
                            setPickedCustom(true);
                        } else if (next !== null) {
                            setPickedCustom(false);
                            onValueChange(
                                STANDARD_COLORS[next as StandardColor]
                            );
                        }
                    }}
                />
                {custom && (
                    <ColorInput
                        format="hex"
                        withEyeDropper={false}
                        value={
                            typed ?? (hex === undefined ? current : `#${hex}`)
                        }
                        onChange={setTyped}
                        onBlur={(event) => submit(event.currentTarget.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.currentTarget.blur();
                            }
                        }}
                    />
                )}
            </Stack>
        </ParameterCells>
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

    // A value this box didn't submit came from elsewhere, such as a favorite.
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
                error={box.errorMessage}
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
