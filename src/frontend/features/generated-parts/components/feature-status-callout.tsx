import { type ReactNode } from "react";
import type {
    FeatureStatus,
    StatusType
} from "../../../../../fs/src/eval/build-part.ts";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";

const STATUS_OF: Record<StatusType, Status> = {
    ERROR: Status.ERROR,
    WARNING: Status.WARNING,
    INFO: Status.INFO
};

interface FeatureStatusCalloutProps {
    status: FeatureStatus;
}

/** What a generated part's feature says of a configuration, in the feature's own words. */
export function FeatureStatusCallout(
    props: FeatureStatusCalloutProps
): ReactNode {
    const { type, message } = props.status;
    return <Callout status={STATUS_OF[type]} text={message} />;
}
