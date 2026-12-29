import type { AssemblyScene } from "../../../../skill/src/assembly/scene.ts";

/** A published file is whatever its team sent, so a part's link has to be to a website, not a script. */
export function withSafeLinks(scene: AssemblyScene): AssemblyScene {
    return {
        ...scene,
        models: scene.models.map((model) => ({
            ...model,
            url: isWebsite(model.url) ? model.url : undefined
        }))
    };
}

function isWebsite(url: string | undefined): boolean {
    if (!url) return false;
    try {
        return ["https:", "http:"].includes(new URL(url).protocol);
    } catch {
        return false;
    }
}
