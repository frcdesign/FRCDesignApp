import { HttpStatus } from "http-status-ts";
import { handledError } from "../../lib/api-error";
import type { AppContext } from "../../lib/context";
import { describeError } from "../../lib/error-text";
import { isDevelopment } from "../auth/development";

/** Its domain has to be onboarded to Cloudflare Email Sending. */
const SENDER = { email: "aster@frcdesign.org", name: "Aster" };

/** Whether this deployment can send a code; see auth.md. */
export function canEmailCodes(c: AppContext): boolean {
    return c.env.EMAIL !== undefined || isDevelopment();
}

export async function emailCode(
    c: AppContext,
    email: string,
    code: string
): Promise<void> {
    if (!c.env.EMAIL) {
        if (!isDevelopment()) {
            throw handledError(
                "Email sign-in is off here.",
                HttpStatus.SERVICE_UNAVAILABLE
            );
        }
        console.log(`Sign-in code for ${email}: ${code}`);
        return;
    }
    try {
        await c.env.EMAIL.send({
            from: SENDER,
            to: email,
            subject: `${code} is your Aster code`,
            text: `Your code to sign in to Aster is ${code}. It works for 10 minutes.\n\nIf you didn't ask for it, ignore this email.`
        });
    } catch (error) {
        console.error(`Failed to email a code: ${describeError(error)}`);
        throw handledError(
            "Couldn't send an email to that address.",
            HttpStatus.BAD_GATEWAY
        );
    }
}
