import { ColorInput } from "@mantine/core";
import { ReactNode, useRef, useState } from "react";
import {
    colorText,
    parseRgba,
    type Rgba
} from "@backend/features/configurations/colors";
import { useSelectAllOnFocus } from "../lib/select-all";
import presets from "../../../featurescripts/color/colorPresets.gen.json";

const SWATCHES = presets.map((preset) => `#${preset.text}`);
const OPAQUE_SWATCHES = SWATCHES.filter((swatch) => swatch.length === 7);

function opaque([red, green, blue]: Rgba): Rgba {
    return [red, green, blue, 1];
}

export interface ColorPickerInputProps {
    id: string;
    /** Undefined while it spells no color. */
    value: Rgba | undefined;
    /** Whether the part takes an opacity, as a FeatureScript-generated part does. */
    withAlpha: boolean;
    onColorChange: (color: Rgba) => void;
    /** Marked as what's wrong with the configuration. */
    isFaulty?: boolean;
}

/** A color, typed as a hex code or picked, with FRCDesign's preset colors as swatches. */
export function ColorPickerInput(props: ColorPickerInputProps): ReactNode {
    const { id, value, withAlpha, onColorChange, isFaulty } = props;
    // Sent once it's left: Mantine ends a change at every valid keystroke.
    const [typed, setTyped] = useState<string | undefined>(undefined);
    // Set for the rest of a keystroke's event, so only the picker's changes are sent at once.
    const typing = useRef(false);
    const selectAll = useSelectAllOnFocus();

    const submit = (text: string) => {
        setTyped(undefined);
        const color = parseRgba(text);
        if (color !== undefined) {
            onColorChange(withAlpha ? color : opaque(color));
        }
    };

    const shown =
        value === undefined
            ? ""
            : `#${colorText(withAlpha ? value : opaque(value))}`;

    return (
        <ColorInput
            {...selectAll}
            id={id}
            error={isFaulty}
            format={withAlpha ? "hexa" : "hex"}
            swatches={withAlpha ? SWATCHES : OPAQUE_SWATCHES}
            swatchesPerRow={8}
            withEyeDropper={false}
            value={typed ?? shown}
            onChange={setTyped}
            onInput={() => {
                typing.current = true;
                queueMicrotask(() => {
                    typing.current = false;
                });
            }}
            onChangeEnd={(color) => {
                if (!typing.current) {
                    submit(color);
                }
            }}
            onBlur={(event) => submit(event.currentTarget.value)}
            onKeyDown={(event) => {
                if (event.key === "Enter") {
                    event.currentTarget.blur();
                }
            }}
        />
    );
}
