/** The renderers of a page's viewers, handed from one that's scrolled past to the next, since starting one stops the page. */
import { WebGLRenderer } from "three";

/** More than are seen at once would only hold memory, and a browser allows a few. */
const MOST_IDLE = 3;
/** More uses than a shader ever has. */
const KEPT = 1e6;

const idle: WebGLRenderer[] = [];

export function makeRenderer(): WebGLRenderer {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    // Asking after them waits for the graphics card
    renderer.debug.checkShaderErrors = false;
    return renderer;
}

export function takeRenderer(): WebGLRenderer {
    return idle.pop() ?? makeRenderer();
}

/** Before what it drew is disposed of, so that it keeps the shaders it made for that. */
export function keepShaders({ info }: WebGLRenderer): void {
    for (const program of info.programs ?? []) {
        // Or it goes with the last material that uses it
        program.usedTimes = Math.max(program.usedTimes, KEPT);
    }
}

/** Once nothing of whoever had it is left in it. */
export function leaveRenderer(renderer: WebGLRenderer): void {
    renderer.domElement.remove();
    const isLost = renderer.getContext().isContextLost();
    if (isLost || idle.length >= MOST_IDLE) {
        endRenderer(renderer);
        return;
    }
    renderer.setRenderTarget(null);
    renderer.renderLists.dispose();
    renderer.clear();
    idle.push(renderer);
}

export function endRenderer(renderer: WebGLRenderer): void {
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
}
