import { getApp } from "../../lib/context";
import { requireCiMiddleware } from "./ci-auth";
import { tearDown } from "./teardown";

/** For GitHub Actions alone, mounted at /api; see `ci-auth.ts`. */
export const ciRoutes = getApp();

ciRoutes.use("/ci/*", requireCiMiddleware);

/** POST /api/ci/teardown: called until `emptied`, before CI deletes the environment. */
ciRoutes.post("/ci/teardown", async (c) => {
    return c.json(await tearDown(c.env));
});
