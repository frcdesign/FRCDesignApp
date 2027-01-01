/** Proposals for a hosted robot: agents make them, its team reviews them, and only a person merges one. */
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
    propose
} from "./proposals";
import { readerCache } from "./reader-cache";
import type { DesignRow } from "./store";

export const asterProposalRoutes = getApp();

const AGENT_PROPOSALS = "/agent/robots/:designId/proposals";

const list = async (c: AppContext, robotId: string) =>
    c.json({
        proposals: await listProposals(getDb(c.env.DB), robotId)
    } satisfies DesignProposalsOut);

const track = async (
    c: AppContext,
    type: EventType.ASTER_PROPOSAL | EventType.ASTER_MERGE,
    { teamId }: DesignRow
) => trackAster(c, type, await c.var.getUserId(), teamId);

asterProposalRoutes.get(
    `${designRoute()}/proposals`,
    readerCache,
    requireViewerMiddleware,
    async (c) => list(c, (await requireTeamDesign(c)).id)
);

asterProposalRoutes.get(AGENT_PROPOSALS, requireAgentMiddleware, async (c) =>
    list(c, (await requireTeamDesign(c)).id)
);

const newProposal: z.ZodType<NewProposalIn> = z.object({
    name: z.string().trim().min(1).max(MAX_DESIGN_NAME_LENGTH),
    description: z.string().trim().min(1).max(MAX_VERSION_NOTE_LENGTH),
    commentId: z.string().optional()
});

/** Anyone on the team can, even one who can't change the robot. */
asterProposalRoutes.post(
    AGENT_PROPOSALS,
    requireAgentMiddleware,
    validate("json", newProposal),
    async (c) => {
        const robot = await requireTeamDesign(c);
        const id = await propose(
            getDb(c.env.DB),
            robot,
            c.req.valid("json"),
            await c.var.getUserId()
        );
        await track(c, EventType.ASTER_PROPOSAL, robot);
        return c.json({
            id,
            url: `${c.env.APP_URL}/aster/${id}`
        } satisfies NewProposalOut);
    }
);

asterProposalRoutes.post(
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
        return list(c, robot.id);
    }
);

const proposalStatus: z.ZodType<ProposalStatusIn> = z.object({
    status: z.enum(["open", "closed"])
});

asterProposalRoutes.post(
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
        return list(c, design.proposalFor ?? design.id);
    }
);
