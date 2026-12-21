import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../__test_utils__/render";
import { colorParam } from "../../__test_utils__/configuration-fixtures";
import { ParameterGrid, ParameterInput } from "./parameter-input";

const COLOR = colorParam("color");

function valueOf(label: string): string {
    return screen.getByLabelText<HTMLInputElement>(label).value;
}

interface ColorPanelProps {
    onValueChange: (value: string | undefined) => void;
}

/** A panel of one Color, holding what it's set to as the insert menu does. */
function ColorPanel(props: ColorPanelProps) {
    const [value, setValue] = useState<string | undefined>(undefined);
    return (
        <ParameterGrid>
            <ParameterInput
                parameter={COLOR}
                value={value}
                onValueChange={(next) => {
                    setValue(next);
                    props.onValueChange(next);
                }}
                selection={{ color: value ?? COLOR.default }}
                parameters={[COLOR]}
            />
        </ParameterGrid>
    );
}

describe("a Color typed in as text", () => {
    it("offers the standard colors, each sent as its hex code", async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        renderWithProviders(<ColorPanel onValueChange={onValueChange} />);

        expect(valueOf("Color")).toBe("Printed green");
        await user.click(screen.getByLabelText("Color"));
        await user.click(screen.getByRole("option", { name: "Red" }));

        expect(onValueChange).toHaveBeenLastCalledWith("C90202");
        expect(valueOf("Color")).toBe("Red");
    });

    it("takes any hex code under Custom", async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        renderWithProviders(<ColorPanel onValueChange={onValueChange} />);

        await user.click(screen.getByLabelText("Color"));
        await user.click(screen.getByRole("option", { name: "Custom" }));
        const hex = screen.getByDisplayValue("#4DD188");
        await user.clear(hex);
        await user.type(hex, "#123abc{Enter}");

        expect(onValueChange).toHaveBeenLastCalledWith("123ABC");
        expect(valueOf("Color")).toBe("Custom");
    });
});
