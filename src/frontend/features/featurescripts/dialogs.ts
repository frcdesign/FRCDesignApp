import { queryOptions } from "@tanstack/react-query";
import dialogs from "virtual:featurescript-dialogs";
import { featureScriptDialogQueryKey } from "../../lib/query-keys";

/** Whether the app was built with the feature's dialog. */
export function hasDialog(featureType: string): boolean {
    return Object.hasOwn(dialogs, featureType);
}

/** The page of a feature's dialog, in Onshape's light theme. */
export function featureScriptDialogQuery(featureType: string) {
    return queryOptions({
        queryKey: featureScriptDialogQueryKey(featureType),
        queryFn: async () => (await dialogs[featureType]()).default,
        staleTime: Infinity
    });
}
