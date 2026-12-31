export type MouseAction = "rotate" | "pan" | "zoom";

/** The programs whose mouse controls can be used here. */
export const MOUSE_PROGRAMS = ["onshape", "solidworks", "inventor"] as const;
export type MouseProgram = (typeof MOUSE_PROGRAMS)[number];

export interface MouseControls {
    program: MouseProgram;
    /** Whether the wheel zooms the other way than that program's does. */
    isWheelReversed: boolean;
    /** Whether the left button turns the view, where nothing can be picked. */
    isLeftTurning?: boolean;
}

export const DEFAULT_MOUSE_CONTROLS: MouseControls = {
    program: "onshape",
    isWheelReversed: false
};

type Press = Pick<MouseEvent, "button" | "ctrlKey" | "metaKey" | "shiftKey">;

const LEFT = 0;
const MIDDLE = 1;
const RIGHT = 2;

/** What dragging does in a program. The left button picks parts and moves them, unless it turns the view. */
export function dragAction(
    { program, isLeftTurning }: MouseControls,
    press: Press
): MouseAction | undefined {
    const { button, shiftKey } = press;
    if (isLeftTurning && button === LEFT) return "rotate";
    const isCtrl = press.ctrlKey || press.metaKey;
    switch (program) {
        case "onshape":
            if (button === MIDDLE) return "pan";
            if (button === RIGHT) return isCtrl ? "pan" : "rotate";
            return undefined;
        case "solidworks":
            if (button !== MIDDLE) return undefined;
            return isCtrl ? "pan" : shiftKey ? "zoom" : "rotate";
        case "inventor":
            if (button !== MIDDLE) return undefined;
            return shiftKey ? "rotate" : "pan";
    }
}

/** Whether rolling the wheel toward you zooms in. */
export function wheelZoomsInToward(controls: MouseControls): boolean {
    return (controls.program !== "onshape") !== controls.isWheelReversed;
}
