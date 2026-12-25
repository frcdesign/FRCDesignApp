import { TextInput } from "@mantine/core";
import { type ReactNode, useState } from "react";
import { QuantityType } from "@backend/features/configurations/enums";
import { evaluateBaseValue } from "@backend/features/configurations/input-parser";
import { m } from "../../../paraglide/messages";
import { formatLength, type LengthDisplay } from "../format";

interface LengthInputProps {
    label: string;
    placeholder?: string;
    /** In meters. */
    value: number | undefined;
    display: LengthDisplay;
    w?: number;
    /** With what was typed once it's left: undefined for nothing. */
    onChange: (value: number | undefined) => void;
}

/** A length, typed as Onshape takes one: "8 ft", or a number in the document's unit. */
export function LengthInput(props: LengthInputProps): ReactNode {
    const { label, placeholder, value, display, w, onChange } = props;
    const shown = value === undefined ? "" : formatLength(value, display);
    const [typed, setTyped] = useState<string>();
    const [hasError, setHasError] = useState(false);

    const commit = () => {
        if (typed === undefined) return;
        const parsed = evaluateBaseValue(
            typed,
            QuantityType.LENGTH,
            display.unit
        )?.value;
        const isBlank = typed.trim() === "";
        const isInvalid = !isBlank && (parsed === undefined || parsed < 0);
        setHasError(isInvalid);
        if (isInvalid) return;
        setTyped(undefined);
        onChange(isBlank ? undefined : parsed);
    };

    return (
        <TextInput
            label={label}
            placeholder={placeholder}
            w={w}
            value={typed ?? shown}
            error={hasError && m.bomLengthInvalid()}
            onChange={(event) => setTyped(event.currentTarget.value)}
            onBlur={commit}
            onKeyDown={(event) => {
                if (event.key === "Enter") commit();
            }}
        />
    );
}
