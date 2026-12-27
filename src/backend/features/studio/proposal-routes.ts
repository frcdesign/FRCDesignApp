/** Proposals for a hosted robot: agents make them, its team reviews them, and only a person merges one. */
import z from "zod";
import { getDb } from "../../db/client";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireAgentMiddleware } from "../agents/guards";
import { trackStudio } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import {
    MAX_STUDIO_NAME_LENGTH,
    MAX_VERSION_NOTE_LENGTH,
    type NewProposalIn,
    type NewProposalOut,
    type ProposalStatusIn,
    type StudioProposalsOut
} from "./contract";
import {
    requireTeamStudio,
    requireViewerMiddleware,
    studioRoute
} from "./guards";
import {
    decideProposal,
    listProposals,
    mergeProposal,
    propose
} from "./proposals";
import type { StudioRow } from "./store";

export const studioProposalRoutes = getApp();

const AGENT_PROPOSALS = "/agent/robots/:studioId/proposals";

const list = async (c: AppContext, robotId: string) =>
    c.json({
        proposals: await listProposals(getDb(c.env.DB), robotId)
    } satisfies StudioProposalsOut);

const track = async (
    c: AppContext,
    type: EventType.STUDIO_PROPOSAL | EventType.STUDIO_MERGE,
    { teamId }: StudioRow
) => trackStudio(c, type, await c.var.getUserId(), teamId);

studioProposalRoutes.get(
    `${studioRoute()}/proposals`,
    requireViewerMiddleware,
    async (c) => list(c, (await requireTeamStudio(c)).id)
);

studioProposalRoutes.get(AGENT_PROPOSALS, requireAgentMiddleware, async (c) =>
    list(c, (await requireTeamStudio(c)).id)
);

const newProposal: z.ZodType<NewProposalIn> = z.object({
    name: z.string().trim().min(1).max(MAX_STUDIO_NAME_LENGTH),
    description: z.string().trim().min(1).max(MAX_VERSION_NOTE_LENGTH),
    commentId: z.string().optional()
});

/** Anyone on the team can, even one who can't change the robot. */
studioProposalRoutes.post(
    AGENT_PROPOSALS,
    requireAgentMiddleware,
    validate("json", newProposal),
    async (c) => {
        const robot = await requireTeamStudio(c);
        const id = await propose(
            getDb(c.env.DB),
            robot,
            c.req.valid("json"),
            await c.var.getUserId()
        );
        await track(c, EventType.STUDIO_PROPOSAL, robot);
        return c.json({
            id,
            url: `${c.env.APP_URL}/studio/${id}`
        } satisfies NewProposalOut);
    }
);

studioProposalRoutes.post(
    `${studioRoute()}/proposal/merge`,
    requireViewerMiddleware,
    async (c) => {
        const studio = await requireTeamStudio(c);
        const robot = await mergeProposal(
            getDb(c.env.DB),
            studio,
            await c.var.getUserId()
        );
        await track(c, EventType.STUDIO_MERGE, robot);
        return list(c, robot.id);
    }
);

const proposalStatus: z.ZodType<ProposalStatusIn> = z.object({
    status: z.enum(["open", "closed"])
});

studioProposalRoutes.post(
    `${studioRoute()}/proposal/status`,
    requireViewerMiddleware,
    validate("json", proposalStatus),
    async (c) => {
        const studio = await requireTeamStudio(c);
        await decideProposal(
            getDb(c.env.DB),
            studio,
            c.req.valid("json").status
        );
        await track(c, EventType.STUDIO_PROPOSAL, studio);
        return list(c, studio.proposalFor ?? studio.id);
    }
);
