import { redirect } from "@tanstack/react-router";
import * as z from "zod";
import type { CadHost } from "@backend/features/cad/contract";
import { useCadLaunch } from "../../lib/cad-host";

/** What an add-in opens its page with; without it, the page says how to get the add-in. */
export const CadLaunchType = z.object({
    install: z.uuid().optional().catch(undefined)
});

/** Opens the app when an add-in asked for it, for as long as the add-in shows it. */
export function openFromCad(
    host: CadHost,
    search: z.infer<typeof CadLaunchType>
): void {
    if (search.install === undefined) return;
    useCadLaunch.setState({ launch: { host, installId: search.install } });
    throw redirect({ to: "/", replace: true });
}
