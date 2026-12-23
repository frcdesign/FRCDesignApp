import z from "zod";
import { getApp } from "../../lib/context";
import {
    type Feature,
    PointKind,
    Runner,
    writePoint
} from "../../lib/telemetry";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";
import { ClientTiming, type TimingIn, TimingOutcome } from "./contract";

/** Longer than any run; past it, the browser's clock or the caller is wrong. */
const MAX_DURATION_MS = 60 * 60 * 1000;

const TimingInType: z.ZodType<TimingIn> = z.object({
    timing: z.enum(ClientTiming),
    outcome: z.enum(TimingOutcome),
    durationMs: z.number().min(0).max(MAX_DURATION_MS)
});

function featureOf(timing: ClientTiming): Feature {
    switch (timing) {
        case ClientTiming.LAUNCH:
            return "library";
        case ClientTiming.INSERT:
        case ClientTiming.DERIVE:
            return "insert";
        case ClientTiming.AUTO_ASSEMBLY:
            return "auto-assembly";
        case ClientTiming.VERSION_PUSH:
        case ClientTiming.VERSION_PULL:
            return "version-manager";
    }
}

export const performanceRoutes = getApp();

/** POST /api/timing: how long the caller waited for one thing. */
performanceRoutes.post(
    "/timing",
    requireSignInMiddleware,
    validate("json", TimingInType),
    (c) => {
        const { timing, outcome, durationMs } = c.req.valid("json");
        writePoint(c.env, {
            kind: PointKind.CLIENT,
            feature: featureOf(timing),
            runner: Runner.CLIENT,
            source: "",
            method: "",
            name: timing,
            status: outcome,
            durationMs
        });
        return c.json({});
    }
);
