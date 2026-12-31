/** Separate so the component files export only components, which React Refresh needs. */
import { SparkleIcon } from "@phosphor-icons/react";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { AiSetup } from "./components/ai-setup";

/** With the robot that's open, how to have an agent listen to it too. */
export function openAiSetup(designId?: string): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.asterAgents()}
                icon={<SparkleIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: 520,
        children: <AiSetup designId={designId} />
    });
}
