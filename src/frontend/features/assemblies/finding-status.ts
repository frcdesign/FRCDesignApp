import type { Finding } from "../../../../skill/src/assembly/report.ts";
import { Status } from "../../lib/status";

export function findingStatus({ severity }: Pick<Finding, "severity">): Status {
    switch (severity) {
        case "error":
            return Status.ERROR;
        case "warning":
            return Status.WARNING;
        case "consideration":
            return Status.INFO;
    }
}
