import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { expect, it } from "vitest";
import { stateLock } from "../src/cli/state.ts";

it("a second holder waits for the first", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "fs-lock-"));
    const studiosPath = path.join(directory, "fs-studios.json");
    const events: string[] = [];
    let firstHolds!: () => void;
    const held = new Promise<void>((resolve) => (firstHolds = resolve));

    const first = stateLock(studiosPath, async () => {
        events.push("first locked");
        firstHolds();
        await new Promise((resolve) => setTimeout(resolve, 200));
        events.push("first unlocking");
    });
    const second = (async () => {
        await held;
        await stateLock(studiosPath, async () => {
            events.push("second locked");
        });
    })();
    await Promise.all([first, second]);
    expect(events).toEqual(["first locked", "first unlocking", "second locked"]);
    expect(fs.existsSync(path.join(directory, ".fs.lock"))).toBe(true);
});
