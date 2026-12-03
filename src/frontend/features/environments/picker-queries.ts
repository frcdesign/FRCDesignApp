import { useQuery } from "@tanstack/react-query";
import {
    type PushBuildStatus,
    type PushResult,
    type PushTarget
} from "@backend/features/featurescript-push/contract";
import {
    type EnvironmentList,
    type PreviewSettings
} from "@backend/features/environments/picker-contract";
import { apiGet, apiPost } from "../../lib/api-client";
import { LAUNCH_KEYS } from "../../lib/onshape-launch";
import { useOnshapeLaunch } from "../../lib/onshape-params";

export const ENVIRONMENTS_QUERY_KEY = ["environments"];

/** Staging's picker: the open pull requests with a Preview, and the settings. */
export function useEnvironmentList() {
    return useQuery({
        queryKey: ENVIRONMENTS_QUERY_KEY,
        queryFn: () => apiGet<EnvironmentList>("/environments")
    });
}

export function chooseEnvironment(preview: string | null): Promise<void> {
    return apiPost("/environments/choice", { body: { preview } });
}

export async function saveFeatureScriptDocument(
    featureScriptDocument: string | null
): Promise<PreviewSettings> {
    const response = await fetch("/api/environments/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featureScriptDocument })
    });
    if (!response.ok) throw new Error(await response.text());
    return (await response.json()) as PreviewSettings;
}

/** Create document: a new document in the user's account, chosen as their FeatureScript document. */
export function createFeatureScriptDocument(): Promise<PreviewSettings> {
    return apiPost<PreviewSettings>("/environments/document");
}

/** The launch as `/init` takes it, so the picker can reopen the panel where it was. */
export function useLaunchQuery(): string {
    const launch = useOnshapeLaunch();
    const query = new URLSearchParams();
    for (const key of LAUNCH_KEYS) {
        const value = launch[key];
        if (value !== undefined) query.set(key, value);
    }
    return query.toString();
}

export function getPushTarget(): Promise<PushTarget> {
    return apiGet<PushTarget>("/featurescripts/push-target");
}

export function getPushBuild(id: string): Promise<PushBuildStatus> {
    return apiGet<PushBuildStatus>(
        `/featurescripts/push-branch/${encodeURIComponent(id)}`
    );
}

export function pushFeatureScripts(overwrite: string[]): Promise<PushResult> {
    return apiPost<PushResult>("/featurescripts/push-branch", {
        body: { overwrite }
    });
}
