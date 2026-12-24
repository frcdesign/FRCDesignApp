import { Badge, Group } from "@mantine/core";
import { type ReactNode } from "react";
import { BOTH_PROGRAMS } from "@backend/features/featurescripts/categories";
import { Program } from "@backend/features/library/program";
import { StatusColor } from "../../../lib/style-constants";

interface ProgramBadgesProps {
    featureType: string;
}

/** Marks a feature for both FRC and FTC. */
export function ProgramBadges(props: ProgramBadgesProps): ReactNode {
    if (!BOTH_PROGRAMS.includes(props.featureType)) {
        return null;
    }
    return (
        <Group gap={4} wrap="nowrap">
            {Object.values(Program).map((program) => (
                <Badge
                    key={program}
                    color={StatusColor.INFO}
                    miw="max-content"
                >
                    {program}
                </Badge>
            ))}
        </Group>
    );
}
