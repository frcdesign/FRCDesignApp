import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
    type ConfigurationParameter,
    ParameterRole,
    type Selection
} from "@backend/features/configurations/contract";
import { QuantityType, Unit } from "@backend/features/configurations/enums";
import { renderWithProviders } from "../../__test_utils__/render";
import {
    colorParam,
    quantityParam
} from "../../__test_utils__/configuration-fixtures";
import { ParameterGrid, ParameterInput } from "./parameter-input";

const COLOR = colorParam("color");

function valueOf(label: string): string {
    return screen.getByLabelText<HTMLInputElement>(label).value;
}

interface PanelProps {
    parameters: ConfigurationParameter[];
    withAlpha?: boolean;
    onSelectionChange: (selection: Selection) => void;
}

/** A panel holding its selection as the insert menu does. */
function Panel(props: PanelProps) {
    const { parameters, withAlpha, onSelectionChange } = props;
    const [selection, setSelection] = useState<Selection>(() =>
        Object.fromEntries(parameters.map((p) => [p.id, p.default]))
    );
    const change = (next: Selection) => {
        setSelection(next);
        onSelectionChange(next);
    };
    return (
        <ParameterGrid>
            {parameters.map((parameter) => (
                <ParameterInput
                    key={parameter.id}
                    parameter={parameter}
                    value={selection[parameter.id]}
                    onValueChange={(value) =>
                        change({
                            ...selection,
                            [parameter.id]: value ?? parameter.default
                        })
                    }
                    selection={selection}
                    parameters={parameters}
                    withAlpha={withAlpha}
                    onSelectionChange={change}
                />
            ))}
        </ParameterGrid>
    );
}

describe("a Color typed in as text", () => {
    it("is sent as its hex code once it's entered", async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        renderWithProviders(
            <Panel parameters={[COLOR]} onSelectionChange={onSelectionChange} />
        );

        expect(valueOf("Color")).toBe("#4DD188");
        const input = screen.getByLabelText("Color");
        await user.clear(input);
        await user.type(input, "#123abc{Enter}");

        expect(onSelectionChange).toHaveBeenCalledTimes(1);
        expect(onSelectionChange).toHaveBeenLastCalledWith({ color: "123ABC" });
    });

    it("is selected whole on a click, so typing replaces it", async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        renderWithProviders(
            <Panel parameters={[COLOR]} onSelectionChange={onSelectionChange} />
        );

        await user.click(screen.getByLabelText("Color"));
        await user.keyboard("#123abc{Enter}");

        expect(onSelectionChange).toHaveBeenLastCalledWith({ color: "123ABC" });
    });

    it("is sent at once when a swatch is picked", async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        renderWithProviders(
            <Panel parameters={[COLOR]} onSelectionChange={onSelectionChange} />
        );

        await user.click(screen.getByLabelText("Color"));
        await user.click(screen.getByRole("button", { name: "#C90202" }));

        expect(onSelectionChange).toHaveBeenLastCalledWith({ color: "C90202" });
    });

    it("offers see-through colors only when the part takes an opacity", async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        const { unmount } = renderWithProviders(
            <Panel parameters={[COLOR]} onSelectionChange={onSelectionChange} />
        );
        await user.click(screen.getByLabelText("Color"));
        expect(screen.queryByRole("button", { name: "#E6E6E6CC" })).toBeNull();
        unmount();

        renderWithProviders(
            <Panel
                parameters={[COLOR]}
                withAlpha
                onSelectionChange={onSelectionChange}
            />
        );
        await user.click(screen.getByLabelText("Color"));
        await user.click(screen.getByRole("button", { name: "#E6E6E6CC" }));

        expect(onSelectionChange).toHaveBeenLastCalledWith({
            color: "E6E6E6CC"
        });
    });

    it("drops an opacity the part doesn't take", async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        renderWithProviders(
            <Panel parameters={[COLOR]} onSelectionChange={onSelectionChange} />
        );

        const input = screen.getByLabelText("Color");
        await user.clear(input);
        await user.type(input, "rgba(255, 0, 0, 0.5){Enter}");

        expect(onSelectionChange).toHaveBeenLastCalledWith({ color: "FF0000" });
    });
});

describe("a color spelled out as red, green and blue", () => {
    const channel = (id: string, max: number, quantityType: QuantityType) => ({
        ...quantityParam(id, {
            quantityType,
            unit: Unit.UNITLESS,
            min: 0,
            max,
            defaultValue: 0
        }),
        role: ParameterRole.COLOR_CHANNEL
    });

    it("is one picker setting all three", async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        const parameters = ["R", "G", "B"].map((id) =>
            channel(id, 255, QuantityType.INTEGER)
        );
        renderWithProviders(
            <Panel
                parameters={parameters}
                onSelectionChange={onSelectionChange}
            />
        );

        expect(screen.getAllByLabelText("Color")).toHaveLength(1);
        expect(screen.queryByLabelText("G")).toBeNull();
        const input = screen.getByLabelText("Color");
        await user.clear(input);
        await user.type(input, "#FF8000{Enter}");

        expect(onSelectionChange).toHaveBeenLastCalledWith({
            R: "255",
            G: "128",
            B: "0"
        });
    });

    it("counts channels out of 1 when the part does", async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        const parameters = ["Red", "Green", "Blue"].map((id) =>
            channel(id, 1, QuantityType.REAL)
        );
        renderWithProviders(
            <Panel
                parameters={parameters}
                onSelectionChange={onSelectionChange}
            />
        );

        const input = screen.getByLabelText("Color");
        await user.clear(input);
        await user.type(input, "#FF8000{Enter}");

        expect(onSelectionChange).toHaveBeenLastCalledWith({
            Red: "1",
            Green: "0.502",
            Blue: "0"
        });
    });
});
