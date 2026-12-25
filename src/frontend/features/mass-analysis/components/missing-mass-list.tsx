import { Stack, Text } from "@mantine/core";
import { type ReactNode } from "react";
import {
    HighlightList,
    HighlightRow
} from "../../../components/highlight-list";
import { Section } from "../../../components/section";
import { SectionNotice } from "../../../components/app-notice";
import { StatusIcon } from "../../../components/status-icon";
import { Status } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { type MissingPart } from "../mass-data";

interface MissingMassListProps {
    missing: MissingPart[];
}

/** Hovering a part lights every instance of it up in Onshape. */
export function MissingMassList({ missing }: MissingMassListProps): ReactNode {
    return (
        <Section
            title={m.massAnalysisMissingTitle()}
            caption={
                missing.length > 0
                    ? m.massAnalysisMissingCaption({ count: missing.length })
                    : undefined
            }
        >
            {missing.length === 0 ? (
                <SectionNotice
                    icon={
                        <StatusIcon
                            status={Status.SUCCESS}
                            size={IconSize.PAGE}
                            raised={false}
                        />
                    }
                    title={m.massAnalysisMissingNone()}
                />
            ) : (
                <HighlightList>
                    {missing.map((entry) => (
                        <MissingPartRow
                            key={entry.part.partKey}
                            missing={entry}
                        />
                    ))}
                </HighlightList>
            )}
        </Section>
    );
}

interface MissingPartRowProps {
    missing: MissingPart;
}

function MissingPartRow({ missing }: MissingPartRowProps): ReactNode {
    const { part, count, within, occurrences } = missing;
    return (
        <HighlightRow occurrences={occurrences}>
            <Stack gap={0} miw={0}>
                <Text truncate>{part.name}</Text>
                {within && (
                    <Text size="xs" c={StatusColor.DIMMED} truncate>
                        {within}
                    </Text>
                )}
            </Stack>
            <Text c={StatusColor.DIMMED}>
                {m.massAnalysisQuantity({ count })}
            </Text>
        </HighlightRow>
    );
}
