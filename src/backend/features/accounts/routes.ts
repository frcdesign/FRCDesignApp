/** Signing in with an email address instead of Onshape; see docs/architecture/auth.md. */
import { eq } from "drizzle-orm";
import z from "zod";
import { getDb } from "../../db/client";
import { signInRequiredError } from "../../lib/api-error";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { agentCodes, agentKeys } from "../agents/schema";
import { designCommenters } from "../aster/schema";
import { beginAccountSession, endSession } from "../auth/session";
import { leaveEveryTeam } from "../teams/invited";
import { chosenTeamStore } from "../teams/store";
import {
    type Account,
    type AccountIn,
    type EmailSignInIn,
    MAX_ACCOUNT_NAME_LENGTH,
    MAX_EMAIL_LENGTH,
    type SendCodeIn,
    SIGN_IN_CODE_LENGTH
} from "./contract";
import { emailCode } from "./email";
import { accounts } from "./schema";
import { createCode, spendCode } from "./sign-in-codes";
import { findOrCreateAccount } from "./store";

export const accountRoutes = getApp();

const emailType = z
    .string()
    .trim()
    .toLowerCase()
    .max(MAX_EMAIL_LENGTH)
    .pipe(z.email());

const sendCodeType: z.ZodType<SendCodeIn> = z.object({ email: emailType });

accountRoutes.post(
    "/account/sign-in-code",
    validate("json", sendCodeType),
    async (c) => {
        const { email } = c.req.valid("json");
        const code = await createCode(
            getDb(c.env.DB),
            email,
            c.req.header("CF-Connecting-IP") ?? "",
            new Date()
        );
        await emailCode(c, email, code);
        return c.body(null, 204);
    }
);

const signInType: z.ZodType<EmailSignInIn> = z.object({
    email: emailType,
    code: z.string().trim().length(SIGN_IN_CODE_LENGTH)
});

accountRoutes.post(
    "/account/sign-in",
    validate("json", signInType),
    async (c) => {
        const { email, code } = c.req.valid("json");
        const db = getDb(c.env.DB);
        const now = new Date();
        await spendCode(db, email, code, now);
        const account = await findOrCreateAccount(db, email, now);
        await beginAccountSession(c, account.id);
        return c.json(account satisfies Account);
    }
);

async function requireAccount(c: AppContext): Promise<Account> {
    const account = await c.var.getAccount();
    if (!account) throw signInRequiredError("Sign in with your email first.");
    return account;
}

const accountType: z.ZodType<AccountIn> = z.object({
    name: z.string().trim().min(1).max(MAX_ACCOUNT_NAME_LENGTH)
});

accountRoutes.put("/account", validate("json", accountType), async (c) => {
    const { id } = await requireAccount(c);
    await getDb(c.env.DB)
        .update(accounts)
        .set(c.req.valid("json"))
        .where(eq(accounts.id, id));
    return c.body(null, 204);
});

/** Its comments stay, under no name. */
accountRoutes.delete("/account", async (c) => {
    const { id } = await requireAccount(c);
    const db = getDb(c.env.DB);
    await leaveEveryTeam(db, id);
    await db.batch([
        db.delete(agentCodes).where(eq(agentCodes.userId, id)),
        db.delete(agentKeys).where(eq(agentKeys.userId, id)),
        db.delete(designCommenters).where(eq(designCommenters.userId, id)),
        db.delete(accounts).where(eq(accounts.id, id))
    ]);
    await chosenTeamStore.delete(c.env.KV, id);
    await endSession(c);
    return c.body(null, 204);
});
