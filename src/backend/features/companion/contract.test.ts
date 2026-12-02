import { describe, expect, it } from "vitest";
import {
    COMPANION_SOURCE,
    parseCompanionMessage,
    parseCompanionRequest
} from "./contract";

describe("parseCompanionRequest", () => {
    const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const meshes = { screw: new ArrayBuffer(4) };

    it("takes a show whose parts name meshes it carries, with its flip arrows", () => {
        const request = {
            source: COMPANION_SOURCE,
            type: "show-preview",
            meshes,
            parts: [{ mesh: "screw", transform: IDENTITY }],
            handles: [{ key: "plate|E", origin: [0, 0, 0], axis: [0, 0, -1] }]
        };

        expect(parseCompanionRequest(request)).toEqual(request);
    });

    it.each([
        ["another sender's message", { messageName: "SELECTION" }],
        ["an unknown type", { source: COMPANION_SOURCE, type: "explode" }],
        [
            "a part naming a mesh it doesn't carry",
            {
                source: COMPANION_SOURCE,
                type: "show-preview",
                meshes,
                parts: [{ mesh: "nut", transform: IDENTITY }],
                handles: []
            }
        ],
        [
            "a transform that isn't sixteen numbers",
            {
                source: COMPANION_SOURCE,
                type: "show-preview",
                meshes,
                parts: [{ mesh: "screw", transform: [1, 0, 0] }],
                handles: []
            }
        ],
        [
            "a mesh that isn't bytes",
            {
                source: COMPANION_SOURCE,
                type: "show-preview",
                meshes: { screw: "data" },
                parts: [],
                handles: []
            }
        ],
        [
            "a flip arrow without a point to sit on",
            {
                source: COMPANION_SOURCE,
                type: "show-preview",
                meshes,
                parts: [],
                handles: [{ key: "plate|E", axis: [0, 0, 1] }]
            }
        ]
    ])("refuses %s", (_name, data) => {
        expect(parseCompanionRequest(data)).toBeUndefined();
    });
});

describe("parseCompanionMessage", () => {
    it("takes the extension's answer and its flips, and nothing else", () => {
        const ready = { source: COMPANION_SOURCE, type: "ready", version: 1 };
        const flip = { source: COMPANION_SOURCE, type: "flip", key: "plate|E" };

        expect(parseCompanionMessage(ready)).toEqual(ready);
        expect(parseCompanionMessage(flip)).toEqual(flip);
        expect(
            parseCompanionMessage({ ...ready, version: "1" })
        ).toBeUndefined();
        expect(parseCompanionMessage({ ...flip, key: 1 })).toBeUndefined();
        expect(
            parseCompanionMessage({ messageName: "SELECTION" })
        ).toBeUndefined();
    });
});
