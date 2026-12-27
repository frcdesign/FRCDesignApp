import { Code, Stack } from "@mantine/core";
import type { ReactNode } from "react";
import { Callout } from "../components/callout";
import { Status } from "../lib/status";
import { m } from "../paraglide/messages";

interface FileErrorProps {
    /** In the parts command's own words. */
    error: string;
    /** Whether nothing's been shown yet. @default false */
    isFirst?: boolean;
}

export function FileError(props: FileErrorProps): ReactNode {
    const { error, isFirst = false } = props;
    const text = isFirst
        ? m.assemblyViewerFileErrorFirst()
        : m.assemblyViewerFileError();
    return (
        <Stack gap="xs">
            <Callout status={Status.ERROR} text={text} />
            <Code block mah="30vh" style={{ whiteSpace: "pre-wrap" }}>
                {error}
            </Code>
        </Stack>
    );
}
