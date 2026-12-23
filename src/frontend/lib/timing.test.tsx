import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    ClientTiming,
    type TimingIn,
    TimingOutcome
} from "@backend/features/performance/contract";
import { ElementType } from "@backend/lib/onshape/element-type";
import { useOnshapeEmulation } from "./onshape-emulation";
import {
    finishLaunch,
    reportRun,
    startLaunch,
    timed,
    timedRun
} from "./timing";

const send = vi.fn<typeof fetch>();

function sent(): Pick<TimingIn, "timing" | "outcome">[] {
    return send.mock.calls.map(([, init]) => {
        const { timing, outcome } = JSON.parse(
            init?.body as string
        ) as TimingIn;
        return { timing, outcome };
    });
}

beforeEach(() => {
    // Reporting fails throughout, which nothing timed should notice.
    send.mockReset().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", send);
});

afterEach(() => vi.unstubAllGlobals());

describe("timed", () => {
    it("reports how the work went, and passes its result on", async () => {
        const work = () => Promise.resolve("inserted");
        expect(await timed(ClientTiming.INSERT, work)).toBe("inserted");
        await expect(
            timed(ClientTiming.DERIVE, () => Promise.reject(new Error("no")))
        ).rejects.toThrow("no");
        expect(sent()).toEqual([
            { timing: ClientTiming.INSERT, outcome: TimingOutcome.SUCCESS },
            { timing: ClientTiming.DERIVE, outcome: TimingOutcome.FAILED }
        ]);
    });

    it("reports nothing of an emulated Onshape", async () => {
        useOnshapeEmulation.setState({ elementType: ElementType.ASSEMBLY });
        await timed(ClientTiming.INSERT, () => Promise.resolve());
        expect(send).not.toHaveBeenCalled();
    });
});

describe("timedRun", () => {
    it("reports a run once it finishes, once, and only one started here", async () => {
        await timedRun(ClientTiming.VERSION_PUSH, () =>
            Promise.resolve({ jobId: "mine" })
        );
        expect(send).not.toHaveBeenCalled();
        reportRun("theirs", TimingOutcome.SUCCESS);
        reportRun("mine", TimingOutcome.PARTIAL);
        reportRun("mine", TimingOutcome.PARTIAL);
        expect(sent()).toEqual([
            {
                timing: ClientTiming.VERSION_PUSH,
                outcome: TimingOutcome.PARTIAL
            }
        ]);
    });

    it("reports a run that never started as failed", async () => {
        await expect(
            timedRun(ClientTiming.VERSION_PULL, () =>
                Promise.reject(new Error("no"))
            )
        ).rejects.toThrow("no");
        expect(sent()).toEqual([
            { timing: ClientTiming.VERSION_PULL, outcome: TimingOutcome.FAILED }
        ]);
    });
});

describe("finishLaunch", () => {
    it("reports a launch from Onshape once, and nothing opened otherwise", () => {
        finishLaunch();
        expect(send).not.toHaveBeenCalled();
        startLaunch();
        finishLaunch();
        finishLaunch();
        expect(sent()).toEqual([
            { timing: ClientTiming.LAUNCH, outcome: TimingOutcome.SUCCESS }
        ]);
    });
});
