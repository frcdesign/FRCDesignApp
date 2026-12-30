import { Stack } from "@mantine/core";
import type { ReactNode } from "react";
import { modelPath } from "@backend/features/aster/methods-contract";
import {
    libraryMethodsOn,
    libraryModelsOn
} from "../../../../../skill/src/assembly/library-robots.ts";
import {
    type TopicId,
    TOPICS
} from "../../../../../skill/src/assembly/topics.ts";
import { AppLink } from "../../../components/app-link";
import { m } from "../../../paraglide/messages";
import { useNeedsIdentity } from "../../auth/access-level";
import { PROVEN_URL } from "../navigation";
import { useMethodsQuery } from "../queries";
import { robotTeamLabel } from "../record-values";

const MAX_SHOWN = 3;

interface MethodLinksProps {
    topic: TopicId;
}

/** The robots that solved something, each open at the model that shows it, then every method on it. */
export function MethodLinks(props: MethodLinksProps): ReactNode {
    const { topic } = props;
    const needsSignIn = useNeedsIdentity();
    const methodsQuery = useMethodsQuery(topic, !needsSignIn);
    const methods = [
        ...(methodsQuery.data?.methods ?? []),
        ...libraryMethodsOn(topic),
        ...libraryModelsOn(topic).map((model) => ({
            ...model,
            id: `${model.robot.id} ${model.file}`
        }))
    ];
    return (
        <Stack gap="xs" pb="sm">
            {methods
                .slice(0, MAX_SHOWN)
                .map(({ id, title, file, parts, robot }) => (
                    <AppLink
                        key={id}
                        href={modelPath(robot.id, { file, parts })}
                        size="sm"
                    >
                        {m.asterMethodBy({
                            title,
                            team:
                                robotTeamLabel(robot.team, robot) ?? robot.name,
                            season: String(robot.season)
                        })}
                    </AppLink>
                ))}
            <AppLink href={`${PROVEN_URL}?topic=${topic}`} size="sm">
                {m.asterMethodsOfTopic({ topic: TOPICS[topic] })}
            </AppLink>
        </Stack>
    );
}
