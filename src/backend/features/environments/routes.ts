import z from "zod";
import { HttpStatus } from "http-status-ts";
import { handledError, internalError } from "../../lib/api-error";
import { cacheMiddleware } from "../../lib/cache";
import { getApp, type AppContext } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";
import { requireCiMiddleware } from "./ci-auth";
import {
    getChosenEnvironment,
    isStaging,
    setChosenEnvironment
} from "./choice";
import {
    EnvironmentChoice,
    type EnvironmentInfo,
    type EnvironmentList,
    PrEnvironmentRegistration
} from "./contract";
import { EnvironmentKind, toEnvironmentKind } from "./environment";
import { STAGING_URL } from "./names";
import { getOwnerToken } from "./owner-token";
import {
    findEnvironment,
    listEnvironments,
    registerEnvironment,
    unregisterEnvironment
} from "./registry";
import { tearDown } from "./teardown";

/** Which deployment this is, and staging's selector; mounted at /api. */
export const environmentRoutes = getApp();

/** For GitHub Actions alone, mounted at /api; see `ci-auth.ts`. */
export const ciRoutes = getApp();

ciRoutes.use("/ci/*", requireCiMiddleware);

/** GET /api/environment */
environmentRoutes.get("/environment", cacheMiddleware(), (c) => {
    const kind = toEnvironmentKind(c.env.ENVIRONMENT);
    const prNumber = Number(c.env.PR_NUMBER);
    const info: EnvironmentInfo = { kind };
    if (kind === EnvironmentKind.PR && prNumber > 0 && c.env.PR_URL) {
        info.pr = {
            number: prNumber,
            url: c.env.PR_URL,
            backendWorkspaceUrl: c.env.BACKEND_WORKSPACE_URL
        };
    }
    if (kind === EnvironmentKind.PR || kind === EnvironmentKind.STAGING) {
        info.selectorUrl = `${STAGING_URL}/environments`;
    }
    return c.json(info);
});

/** The selector is staging's alone. */
function requireStaging(c: AppContext): void {
    if (!isStaging(c)) throw internalError("Not found", HttpStatus.NOT_FOUND);
}

/** GET /api/environments */
environmentRoutes.get(
    "/environments",
    cacheMiddleware(),
    requireSignInMiddleware,
    async (c) => {
        requireStaging(c);
        const list: EnvironmentList = {
            environments: await listEnvironments(c.env.KV),
            chosen: getChosenEnvironment(c)
        };
        return c.json(list);
    }
);

/** POST /api/environments/choice */
environmentRoutes.post(
    "/environments/choice",
    requireSignInMiddleware,
    validate("json", EnvironmentChoice),
    async (c) => {
        requireStaging(c);
        const { number } = c.req.valid("json");
        if (number !== null && !(await findEnvironment(c.env.KV, number))) {
            throw handledError(
                "That pull request has no environment.",
                HttpStatus.NOT_FOUND
            );
        }
        setChosenEnvironment(c, number);
        return c.json({});
    }
);

const PrParam = z.coerce.number().int().positive();

/** PUT /api/ci/environments/:number: on staging, after each deploy. */
ciRoutes.put(
    "/ci/environments/:number",
    validate("json", PrEnvironmentRegistration),
    async (c) => {
        requireStaging(c);
        await registerEnvironment(c.env.KV, {
            ...c.req.valid("json"),
            number: PrParam.parse(c.req.param("number")),
            updatedAt: Date.now()
        });
        return c.json({});
    }
);

/** DELETE /api/ci/environments/:number: on staging, at teardown. */
ciRoutes.delete("/ci/environments/:number", async (c) => {
    requireStaging(c);
    await unregisterEnvironment(c.env.KV, PrParam.parse(c.req.param("number")));
    return c.json({});
});

/** POST /api/ci/onshape-token: on staging, the owner's access token for CI's Onshape calls. */
ciRoutes.post("/ci/onshape-token", async (c) => {
    requireStaging(c);
    const token = await getOwnerToken(c.env);
    if (!token) {
        throw handledError(
            "The owner's staging session can't refresh: sign in on staging again, as the owner.",
            HttpStatus.CONFLICT
        );
    }
    return c.json(token);
});

/** POST /api/ci/teardown: called until `emptied`, before CI deletes the environment. */
ciRoutes.post("/ci/teardown", async (c) => {
    return c.json(await tearDown(c.env));
});
