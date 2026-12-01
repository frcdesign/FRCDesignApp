/**
 * Render tickets: what lets a signed-in browser upload one configuration's
 * files to the parts cache. Signed by the Worker (HMAC-SHA256 under
 * `RENDER_TICKET_SECRET`), naming the exact key and where the files are
 * served, and spent once per kind of file.
 */
import { kvStore } from "../../lib/kv-store";
import { type ConfigurationKey } from "../configurations/contract";
import { type ThumbnailSubject } from "../thumbnails/keys";
import { type PartFileKind } from "./render-contract";

export const TICKET_SECONDS = 15 * 60;

export interface TicketClaims {
    /** Random: spending is recorded by it. */
    id: string;
    release: string;
    studio: string;
    key: ConfigurationKey;
    subject: ThumbnailSubject;
    rendererVersion: number;
    /** Seconds since the epoch. */
    expires: number;
}

/** Each kind of file a ticket has uploaded, by `<ticket id>:<kind>`. */
const spentTickets = kvStore<true>("render-ticket", {
    ttlSeconds: TICKET_SECONDS
});

const encoder = new TextEncoder();

function base64url(bytes: Uint8Array): string {
    let text = "";
    for (const byte of bytes) text += String.fromCharCode(byte);
    return btoa(text)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

function fromBase64url(text: string): Uint8Array<ArrayBuffer> {
    const padded = text.replace(/-/g, "+").replace(/_/g, "/");
    return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

function hmacKey(secret: string): Promise<CryptoKey> {
    return crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign", "verify"]
    );
}

export async function signTicket(
    secret: string,
    claims: TicketClaims
): Promise<string> {
    const payload = base64url(encoder.encode(JSON.stringify(claims)));
    const signature = await crypto.subtle.sign(
        "HMAC",
        await hmacKey(secret),
        encoder.encode(payload)
    );
    return `${payload}.${base64url(new Uint8Array(signature))}`;
}

/** The ticket's claims, if the Worker signed it and it hasn't expired. */
export async function verifyTicket(
    secret: string,
    ticket: string,
    now = Date.now() / 1000
): Promise<TicketClaims | undefined> {
    const [payload, signature, ...rest] = ticket.split(".");
    if (!payload || !signature || rest.length) return undefined;
    let valid: boolean;
    try {
        valid = await crypto.subtle.verify(
            "HMAC",
            await hmacKey(secret),
            fromBase64url(signature),
            encoder.encode(payload)
        );
    } catch {
        return undefined;
    }
    if (!valid) return undefined;
    const claims = JSON.parse(
        new TextDecoder().decode(fromBase64url(payload))
    ) as TicketClaims;
    return claims.expires > now ? claims : undefined;
}

/** Spends a ticket for one kind of file; false if it was spent already. */
export async function spendTicket(
    kv: KVNamespace,
    claims: TicketClaims,
    kind: PartFileKind
): Promise<boolean> {
    const id = `${claims.id}:${kind}`;
    if (await spentTickets.get(kv, id)) return false;
    await spentTickets.put(kv, id, true);
    return true;
}
