/** Where Claude Code installs and updates our plugin from; see docs/architecture/agent-plugin.md. */
import { HttpStatus } from "http-status-ts";
import { handledError } from "../../lib/api-error";
import { readJsonAsset } from "../../lib/assets";
import { cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import {
    PLUGIN_RELEASE_PATH,
    PLUGIN_ZIP_PATH,
    type PluginRelease
} from "./contract";

const DESCRIPTION =
    "FRCDesignLib and ConfigLib parts for designing robots with an AI agent.";

export const pluginRoutes = getApp();

pluginRoutes.get(
    "/agent-plugin/marketplace.json",
    cacheMiddleware(),
    async (c) => {
        const release = await readJsonAsset<PluginRelease>(
            c,
            PLUGIN_RELEASE_PATH
        );
        if (!release) {
            throw handledError(
                "This build has no plugin.",
                HttpStatus.NOT_FOUND
            );
        }
        return c.json({
            name: "frcdesign",
            owner: { name: "FRCDesign.org", url: "https://frcdesign.org" },
            description: "FRCDesign.org's plugins for AI agents.",
            plugins: [
                {
                    name: "frcdesign",
                    description: DESCRIPTION,
                    version: release.version,
                    source: {
                        source: "archive",
                        url: new URL(PLUGIN_ZIP_PATH, c.req.url).href
                    }
                }
            ]
        });
    }
);
