import type { ReactNode } from "react";
import { AppModalBody } from "../../../components/app-modal";
import { useDesignQuery } from "../queries";
import { RobotAbout } from "./robot-about";

interface RobotAboutPanelProps {
    designId: string;
    /** The link it was opened with, which its query is kept under. */
    link: string | undefined;
}

/** When a robot played and what's written on it, over its drawing. */
export function RobotAboutPanel(props: RobotAboutPanelProps): ReactNode {
    const { designId, link } = props;
    const { data: design } = useDesignQuery(designId, link);
    if (!design) return null;
    return (
        <AppModalBody>
            <RobotAbout design={design} link={link} />
        </AppModalBody>
    );
}
