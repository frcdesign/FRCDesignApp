/** What the environment routes send and take. A leaf the frontend imports. */
import * as z from "zod";
import { EnvironmentKind } from "./environment";

/** One pull request's environment, as CI registers it on staging. */
export const PrEnvironment = z.object({
    number: z.number().int().positive(),
    title: z.string().max(300),
    branch: z.string().max(300),
    /** The commit deployed. */
    commit: z.string().max(64),
    /** The PR Worker's origin. */
    url: z.url(),
    /** Its backend workspace in Onshape, once it has one. */
    backendWorkspaceUrl: z.url().optional(),
    /** Epoch ms, when CI last registered it. */
    updatedAt: z.number()
});
export type PrEnvironment = z.infer<typeof PrEnvironment>;

/** What CI sends: everything but when. */
export const PrEnvironmentRegistration = PrEnvironment.omit({
    number: true,
    updatedAt: true
});

/** GET /api/environments: staging's selector. */
export interface EnvironmentList {
    environments: PrEnvironment[];
    /** The pull request this browser opens; undefined for staging itself. */
    chosen?: number;
}

export const EnvironmentChoice = z.object({
    /** null for staging itself. */
    number: z.number().int().positive().nullable()
});

/** Demo document mode's document: a real one, opened as if Onshape launched the app in it, and never written. */
export interface DemoDocument {
    documentId: string;
    workspaceId: string;
    partStudioId: string;
    assemblyId: string;
}

/** GET /api/environment: which deployment this is, for the banner and demo mode. */
export interface EnvironmentInfo {
    kind: EnvironmentKind;
    /** A PR environment's pull request. */
    pr?: {
        number: number;
        url: string;
        backendWorkspaceUrl?: string;
    };
    /** Staging's selector, from any environment that has one. */
    selectorUrl?: string;
    /** Offered for demo document mode; never in production. */
    demo?: DemoDocument;
}
