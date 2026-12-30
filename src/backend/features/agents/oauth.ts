/**
 * The OAuth 2.1 server that lets Claude and ChatGPT connect by signing in, as the Model Context Protocol's
 * authorization asks: a code with PKCE, traded for tokens that work on `ASTER_MCP_PATH` alone.
 */
import { and, eq, isNull, lt } from "drizzle-orm";
import type { Db } from "../../db/client";
import { sha256Hex } from "../../lib/sha256";
import { AGENT_KEY_DAYS, findOAuthClient } from "./contract";
import { agentCodes, agentKeys, AgentTokenKind, agentTokens } from "./schema";

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const DAY_MS = 24 * 60 * MINUTE_MS;

const CODE_LASTS_MS = 5 * MINUTE_MS;
const ACCESS_LASTS_MS = 60 * MINUTE_MS;
const REFRESH_LASTS_MS = AGENT_KEY_DAYS * DAY_MS;
/** An app whose answer got lost, or that asks twice at once, may trade a refresh token again for this long. */
const REUSE_ALLOWED_MS = MINUTE_MS;
/** How long a traded one is remembered, to tell when it's been stolen. */
const REUSE_NOTICED_MS = 7 * DAY_MS;

/** Never the SHA-256 of anything, so no key matches it. */
const NO_KEY = "signed-in:";

/** The errors OAuth names. */
export type OAuthError =
    | "access_denied"
    | "invalid_grant"
    | "invalid_request"
    | "invalid_target"
    | "unsupported_grant_type"
    | "unsupported_response_type";

export interface Tokens {
    access_token: string;
    token_type: "Bearer";
    expires_in: number;
    refresh_token: string;
}

function randomToken(): string {
    return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

function toBase64Url(bytes: Uint8Array): string {
    return Buffer.from(bytes).toString("base64url");
}

function after(ms: number): Date {
    return new Date(Date.now() + ms);
}

/** What's wrong with a request to sign in from an app we know. */
export function findRequestError(
    query: URLSearchParams,
    resource: string
): OAuthError | undefined {
    if (query.get("response_type") !== "code") {
        return "unsupported_response_type";
    }
    if (
        query.get("code_challenge_method") !== "S256" ||
        !/^[\w-]{43}$/.test(query.get("code_challenge") ?? "")
    ) {
        return "invalid_request";
    }
    return isFor(query, resource) ? undefined : "invalid_target";
}

function isFor(query: URLSearchParams, resource: string): boolean {
    return (query.get("resource") ?? resource) === resource;
}

/** The code for a sign-in its person allowed, which has been checked. */
export async function createCode(
    db: Db,
    userId: string,
    query: URLSearchParams
): Promise<string> {
    const code = randomToken();
    await db.batch([
        db.delete(agentCodes).where(lt(agentCodes.expiresAt, new Date())),
        db.insert(agentCodes).values({
            codeHash: await sha256Hex(code),
            userId,
            clientId: query.get("client_id")!,
            redirectUri: query.get("redirect_uri")!,
            challenge: query.get("code_challenge")!,
            expiresAt: after(CODE_LASTS_MS)
        })
    ]);
    return code;
}

/** Answers `POST` to the token endpoint. */
export async function trade(
    db: Db,
    form: URLSearchParams,
    resource: string
): Promise<Tokens | OAuthError> {
    if (!isFor(form, resource)) return "invalid_target";
    switch (form.get("grant_type")) {
        case "authorization_code":
            return tradeCode(db, form);
        case "refresh_token":
            return tradeRefresh(db, form);
        default:
            return "unsupported_grant_type";
    }
}

async function tradeCode(
    db: Db,
    form: URLSearchParams
): Promise<Tokens | OAuthError> {
    // Deleted before it's checked, so that it works once at most
    const [row] = await db
        .delete(agentCodes)
        .where(eq(agentCodes.codeHash, await sha256Hex(form.get("code") ?? "")))
        .returning();
    if (!row || row.expiresAt.getTime() < Date.now()) return "invalid_grant";
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(form.get("code_verifier") ?? "")
    );
    const client = findOAuthClient(
        new URLSearchParams({
            client_id: form.get("client_id") ?? "",
            redirect_uri: row.redirectUri
        })
    );
    if (
        !client ||
        row.clientId !== form.get("client_id") ||
        row.redirectUri !== (form.get("redirect_uri") ?? row.redirectUri) ||
        row.challenge !== toBase64Url(new Uint8Array(digest))
    ) {
        return "invalid_grant";
    }
    const id = crypto.randomUUID();
    await db.insert(agentKeys).values({
        id,
        userId: row.userId,
        keyHash: NO_KEY + id,
        name: client.name,
        lastUsedAt: new Date()
    });
    return issue(db, id, row.clientId);
}

async function tradeRefresh(
    db: Db,
    form: URLSearchParams
): Promise<Tokens | OAuthError> {
    const tokenHash = await sha256Hex(form.get("refresh_token") ?? "");
    const row = await db
        .select()
        .from(agentTokens)
        .where(
            and(
                eq(agentTokens.tokenHash, tokenHash),
                eq(agentTokens.kind, AgentTokenKind.REFRESH)
            )
        )
        .get();
    if (
        !row ||
        row.clientId !== form.get("client_id") ||
        row.expiresAt.getTime() < Date.now()
    ) {
        return "invalid_grant";
    }
    if (row.usedAt) {
        if (Date.now() - row.usedAt.getTime() > REUSE_ALLOWED_MS) {
            // Two hold it, and there's no telling which is the thief
            await db.delete(agentKeys).where(eq(agentKeys.id, row.agentId));
            return "invalid_grant";
        }
    } else {
        await db
            .update(agentTokens)
            .set({ usedAt: new Date(), expiresAt: after(REUSE_NOTICED_MS) })
            .where(
                and(
                    eq(agentTokens.tokenHash, tokenHash),
                    isNull(agentTokens.usedAt)
                )
            );
    }
    return issue(db, row.agentId, row.clientId);
}

async function issue(
    db: Db,
    agentId: string,
    clientId: string
): Promise<Tokens> {
    const access = randomToken();
    const refresh = randomToken();
    await db.batch([
        db
            .delete(agentTokens)
            .where(
                and(
                    eq(agentTokens.agentId, agentId),
                    lt(agentTokens.expiresAt, new Date())
                )
            ),
        db.insert(agentTokens).values([
            {
                tokenHash: await sha256Hex(access),
                agentId,
                clientId,
                kind: AgentTokenKind.ACCESS,
                expiresAt: after(ACCESS_LASTS_MS)
            },
            {
                tokenHash: await sha256Hex(refresh),
                agentId,
                clientId,
                kind: AgentTokenKind.REFRESH,
                expiresAt: after(REFRESH_LASTS_MS)
            }
        ])
    ]);
    return {
        access_token: access,
        token_type: "Bearer",
        expires_in: ACCESS_LASTS_MS / SECOND_MS,
        refresh_token: refresh
    };
}
