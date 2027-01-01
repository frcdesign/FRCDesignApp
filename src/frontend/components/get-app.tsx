import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { ReactNode } from "react";
import { useCadHost } from "../lib/cad-host";
import { useIsConnectedToOnshape } from "../lib/onshape-params";
import { IconSize } from "../lib/style-constants";
import { openUrlInNewTab, SETUP_URL } from "../lib/url";
import { m } from "../paraglide/messages";
import { Callout, CalloutButton } from "./callout";

/** Offers the app where someone sees a part they can't insert. Hidden inside a CAD program. */
export function GetAppCallout(): ReactNode {
    const isConnected = useIsConnectedToOnshape();
    const cadHost = useCadHost();

    if (isConnected || cadHost) {
        return null;
    }

    return (
        <Callout
            text={m.getAppNote()}
            action={
                <CalloutButton
                    icon={<ArrowSquareOutIcon size={IconSize.SMALL} />}
                    onClick={() => openUrlInNewTab(SETUP_URL)}
                >
                    {m.getAppInstructions()}
                </CalloutButton>
            }
        />
    );
}
