/** Which deployment the app is served from: the banner, the selector and demo mode read it. */
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import {
    type DemoDocument,
    type EnvironmentInfo
} from "@backend/features/environments/contract";
import { apiGet } from "./api-client";

export const ENVIRONMENT_QUERY_KEY = ["environment"];

/**
 * The deployment's demo document, kept outside the query cache so the launch
 * hooks read it without one.
 */
export const useDeploymentDemo = create<{ demo?: DemoDocument }>(() => ({}));

/** Fixed for a deploy. Mounted with the app, which keeps `useDeploymentDemo` current. */
export function useEnvironmentInfo(): EnvironmentInfo | undefined {
    const { data } = useQuery({
        queryKey: ENVIRONMENT_QUERY_KEY,
        queryFn: () => apiGet<EnvironmentInfo>("/environment"),
        staleTime: Infinity
    });
    const demo = data?.demo;
    useEffect(() => {
        useDeploymentDemo.setState({ demo });
    }, [demo]);
    return data;
}
