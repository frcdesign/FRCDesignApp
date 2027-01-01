/** A hosted robot's workspaces, which its team and their agents make, and only a person merges. */
import z from "zod";
import { getDb } from "../../db/client";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireAgentMiddleware } from "../agents/guards";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { pushDesignChanged } from "../push/notify";
import {
    MAX_DESIGN_NAME_LENGTH,
    MAX_VERSION_NOTE_LENGTH,
    type NewProposalIn,
    type NewProposalOut,
    type ProposalStatusIn,
    type DesignProposalsOut
} from "./contract";
import {
    requireTeamDesign,
    requireViewerMiddleware,
    designRoute
} from "./guards";
import {
    decideProposal,
    listProposals,
    mergeProposal,
    propose,
    updateFromRobot
} from "./proposals";
import { readerCache } from "./reader-cache";
import type { DesignRow } from "./store";

export const asterWorkspaceRoutes = getApp();

const AGENT_PROPOSALS = "/agent/robots/:designId/proposals";

const list = async (c: AppContext, robot: DesignRow) =>
    c.json({
        proposals: await listProposals(getDb(c.env.DB), robot, {
            userId: await c.var.getUserId(),
            isAgent: c.var.agentId !== undefined
        })
    } satisfies DesignProposalsOut);

const track = async (
    c: AppContext,
    type: EventType.ASTER_PROPOSAL | EventType.ASTER_MERGE,
    { teamId }: DesignRow
) => trackAster(c, type, await c.var.getUserId(), teamId);

asterWorkspaceRoutes.get(
    `${designRoute()}/proposals`,
    readerCache,
    requireViewerMiddleware,
    async (c) => list(c, await requireTeamDesign(c))
);

asterWorkspaceRoutes.get(AGENT_PROPOSALS, requireAgentMiddleware, async (c) =>
    list(c, await requireTeamDesign(c))
);

const add = async (
    c: AppContext,
    about: NewProposalIn
): Promise<NewProposalOut> => {
    const robot = await requireTeamDesign(c);
    const id = await propose(
        getDb(c.env.DB),
        robot,
        about,
        await c.var.getUserId()
    );
    await track(c, EventType.ASTER_PROPOSAL, robot);
    return { id, url: `${c.env.APP_URL}/aster/${id}` };
};

const descriptionType = z.string().trim().min(1).max(MAX_VERSION_NOTE_LENGTH);

const newProposal = z.object({
    name: z.string().trim().min(1).max(MAX_DESIGN_NAME_LENGTH),
    description: descriptionType,
    commentId: z.string().optional()
}) satisfies z.ZodType<NewProposalIn>;

/** A person's, who may say nothing of it. */
const newWorkspace: z.ZodType<NewProposalIn> = newProposal.extend({
    description: descriptionType.optional()
});

/** Anyone on the team can, even one who can't change the robot. */
asterWorkspaceRoutes.post(
    AGENT_PROPOSALS,
    requireAgentMiddleware,
    validate("json", newProposal),
    async (c) => c.json(await add(c, c.req.valid("json")))
);

asterWorkspaceRoutes.post(
    `${designRoute()}/proposals`,
    requireViewerMiddleware,
    validate("json", newWorkspace),
    async (c) => c.json(await add(c, c.req.valid("json")))
);

asterWorkspaceRoutes.post(
    `${designRoute()}/proposal/update`,
    requireViewerMiddleware,
    async (c) => {
        const design = await requireTeamDesign(c);
        await updateFromRobot(getDb(c.env.DB), design, await c.var.getUserId());
        await pushDesignChanged(c.env, design.id);
        return c.body(null, 204);
    }
);

asterWorkspaceRoutes.post(
    `${designRoute()}/proposal/merge`,
    requireViewerMiddleware,
    async (c) => {
        const design = await requireTeamDesign(c);
        const robot = await mergeProposal(
            getDb(c.env.DB),
            design,
            await c.var.getUserId()
        );
        await pushDesignChanged(c.env, robot.id);
        await pushDesignChanged(c.env, design.id);
        await track(c, EventType.ASTER_MERGE, robot);
        return list(c, robot);
    }
);

const proposalStatus: z.ZodType<ProposalStatusIn> = z.object({
    status: z.enum(["open", "closed"])
});

asterWorkspaceRoutes.post(
    `${designRoute()}/proposal/status`,
    requireViewerMiddleware,
    validate("json", proposalStatus),
    async (c) => {
        const design = await requireTeamDesign(c);
        await decideProposal(
            getDb(c.env.DB),
            design,
            c.req.valid("json").status
        );
        await track(c, EventType.ASTER_PROPOSAL, design);
        return c.body(null, 204);
    }
);
