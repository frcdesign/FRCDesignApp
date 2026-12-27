import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

/** What the controls keep to themselves. */
interface HeldPointers {
    _pointers: number[];
    state: number;
}

const NO_STATE = -1;

/**
 * Has the controls let go of every finger. Safari on an iPhone can miss saying
 * that one was lifted, and the next would then count as a second.
 */
export function forgetFingers(controls: OrbitControls): void {
    const held = controls as unknown as HeldPointers;
    held._pointers.length = 0;
    held.state = NO_STATE;
}
