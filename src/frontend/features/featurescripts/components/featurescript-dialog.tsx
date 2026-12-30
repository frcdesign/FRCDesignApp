import { Skeleton, useComputedColorScheme } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { PANEL_TITLE_ORDER, Section } from "../../../components/section";
import { m } from "../../../paraglide/messages";
import { featureScriptDialogQuery, hasDialog } from "../dialogs";

/** Until the dialog says how tall it is. */
const LOADING_HEIGHT = 320;

interface DialogFrameProps {
    featureType: string;
}

/** The dialog's own page, whose styles are Onshape's, as tall as what it shows. */
function DialogFrame(props: DialogFrameProps): ReactNode {
    const { data: page, isError } = useQuery(
        featureScriptDialogQuery(props.featureType)
    );
    const colorScheme = useComputedColorScheme();
    const frame = useRef<HTMLIFrameElement>(null);
    const [height, setHeight] = useState(LOADING_HEIGHT);

    useEffect(() => {
        const onMessage = (event: MessageEvent) => {
            if (!frame.current || event.source !== frame.current.contentWindow)
                return;
            const { fsAuditHeight } = event.data as { fsAuditHeight?: unknown };
            if (typeof fsAuditHeight === "number") setHeight(fsAuditHeight);
        };
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, []);

    if (isError) {
        return m.featureScriptsParametersFailed();
    }
    if (page === undefined) {
        return <Skeleton h={LOADING_HEIGHT} />;
    }
    return (
        <iframe
            ref={frame}
            title={m.featureScriptsParameters()}
            srcDoc={page.replace(
                "data-os-theme='light'",
                `data-os-theme='${colorScheme}'`
            )}
            sandbox="allow-scripts"
            // A frame of another color scheme is given an opaque background
            style={{ border: 0, width: "100%", height, colorScheme }}
        />
    );
}

interface FeatureScriptDialogProps {
    featureType: string;
}

/** A feature's parameters, in its dialog as Onshape shows it, which works but changes nothing. */
export function FeatureScriptDialog(
    props: FeatureScriptDialogProps
): ReactNode {
    const { featureType } = props;
    if (!hasDialog(featureType)) {
        return null;
    }
    return (
        <Section title={m.featureScriptsParameters()} order={PANEL_TITLE_ORDER}>
            <DialogFrame featureType={featureType} />
        </Section>
    );
}
