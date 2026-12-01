import { describe, expect, it } from "vitest";
import { LibraryId } from "../library/library-id";
import { EventType } from "../analytics/usage";
import { SYNTHETIC_DAYS, syntheticEvents } from "./synthetic-analytics";

const PARTS = [
    {
        libraryId: LibraryId.FRC_DESIGN_LIB,
        insertableId: "part-1",
        documentId: "doc",
        elementId: "element"
    }
];
const NOW = Date.parse("2026-11-30T12:00:00Z");

describe("synthetic usage", () => {
    it("is the same for the same parts and day", () => {
        expect(syntheticEvents(PARTS, NOW)).toEqual(
            syntheticEvents(PARTS, NOW)
        );
    });

    it("covers every day up to yesterday, and every kind of event", () => {
        const events = syntheticEvents(PARTS, NOW, ["frcBeltCalculator"]);
        const days = new Set(events.map((event) => event.day));
        expect(days.size).toBe(SYNTHETIC_DAYS);
        expect([...days].sort().at(-1)).toBe("2026-11-29");
        expect(new Set(events.map((event) => event.type))).toEqual(
            new Set(Object.values(EventType))
        );
    });

    it("names no real Onshape user", () => {
        for (const event of syntheticEvents(PARTS, NOW)) {
            expect(event.userId).not.toMatch(/^[0-9a-f]{24}$/);
        }
    });
});
