import { env as processEnv } from "process";

/** The dev-only escape hatches are ignored in production. */
export function isDevelopment(): boolean {
    return processEnv.NODE_ENV !== "production";
}
