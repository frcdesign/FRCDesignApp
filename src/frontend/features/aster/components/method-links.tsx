import { Stack } from "@mantine/core";
import type { ReactNode } from "react";
import { teamLabel } from "@backend/features/teams/contract";
import {
    type TopicId,
    TOPICS
} from "../../../../../skill/src/assembly/topics.ts";
import { AppLink } from "../../../components/app-link";
import { m } from "../../../paraglide/messages";
import { useNeedsSignIn } from "../../auth/access-level";
import { PROVEN_URL, robotUrl } from "../navigation";
import { useMethodsQuery } from "../queries";
import { builtByLabel } from "../record-values";

const MAX_SHOWN = 3;

interface MethodLinksProps {
    topic: TopicId;
}

/** The robots that solved something, each open at the model that shows it, then every method on it. */
export function MethodLinks(props: MethodLinksProps): ReactNode {
    const { topic } = props;
    const needsSignIn = useNeedsSignIn();
    const methodsQuery = useMethodsQuery(topic, !needsSignIn);
    const methods = methodsQuery.data?.methods ?? [];
    return (
        <Stack gap="xs" pb="sm">
            {methods.slice(0, MAX_SHOWN).map(({ id, title, file, robot }) => (
                <AppLink key={id} href={robotUrl(robot.id, file)} size="sm">
                    {m.asterMethodBy({
                        title,
                        team:
                            robot.builtBy === undefined
                                ? robot.team
                                    ? teamLabel(robot.team)
                                    : robot.name
                                : builtByLabel(robot.team, robot.builtBy),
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
