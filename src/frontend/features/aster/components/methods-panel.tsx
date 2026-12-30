import type { ReactNode } from "react";
import { AppModalBody } from "../../../components/app-modal";
import { useDesignQuery } from "../queries";
import { RobotMethods } from "./robot-methods";

interface MethodsPanelProps {
    designId: string;
    /** The link it was opened with, which its query is kept under. */
    link: string | undefined;
}

/** A robot's proven methods, over its drawing. */
export function MethodsPanel(props: MethodsPanelProps): ReactNode {
    const { designId, link } = props;
    const { data: design } = useDesignQuery(designId, link);
    if (!design) return null;
    return (
        <AppModalBody>
            <RobotMethods design={design} link={link} />
        </AppModalBody>
    );
}
