import { Select, Stack, Switch, Text, Title } from "@mantine/core";
import { type ReactNode, useState } from "react";
import {
    type MyTeam,
    teamLabel,
    TeamRole
} from "@backend/features/teams/contract";
import { PageError, PageLoading } from "../../../components/app-notice";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useNeedsIdentity } from "../../auth/access-level";
import {
    useTeamContextQuery,
    useTeamSettingsMutation
} from "../../teams/queries";
import { setupOf, useTeamSetupsQuery } from "../team-setup-queries";
import { SignInNotice } from "./sign-in-notice";
import { TeamReferences } from "./team-references";
import { TeamSetupForm } from "./team-setup-form";

/** Picks no team. */
const SOLO = "solo";

/** What a team says once for every robot, and the material its agents design from. */
export function TeamSetupPage(): ReactNode {
    const needsSignIn = useNeedsIdentity();
    const teamsQuery = useTeamContextQuery();
    const setupsQuery = useTeamSetupsQuery();
    const [chosen, setChosen] = useState<string>();
    if (needsSignIn)
        return <SignInNotice title={m.asterSetupSignIn()} isPage />;
    const error = teamsQuery.error ?? setupsQuery.error;
    if (error) {
        return <PageError title={m.asterSetupLoadFailed()} error={error} />;
    }
    if (!teamsQuery.data || !setupsQuery.data) {
        return <PageLoading title={m.asterSetupLoading()} />;
    }
    const { teams } = teamsQuery.data;
    const shown = chosen ?? teams[0]?.id ?? SOLO;
    const teamId = shown === SOLO ? undefined : shown;
    const team = teams.find(({ id }) => id === teamId);
    const found = setupOf(setupsQuery.data, teamId);
    return (
        <Stack gap="xl">
            <Stack gap="xs">
                <Title order={2}>{m.asterSetup()}</Title>
                <Text c={StatusColor.DIMMED}>{m.asterSetupDescription()}</Text>
            </Stack>
            {teams.length > 0 && (
                <Select
                    label={m.asterTeam()}
                    value={shown}
                    onChange={(value) => value && setChosen(value)}
                    data={[
                        ...teams.map(({ id, first }) => ({
                            value: id,
                            label: teamLabel(first)
                        })),
                        { value: SOLO, label: m.asterSolo() }
                    ]}
                    allowDeselect={false}
                />
            )}
            {team?.role === TeamRole.ADMIN && <ProtectSwitch team={team} />}
            <TeamSetupForm
                key={shown}
                teamId={teamId}
                setup={found?.setup ?? {}}
            />
            <TeamReferences
                teamId={teamId}
                teams={teams}
                references={found?.references ?? []}
            />
        </Stack>
    );
}

interface ProtectSwitchProps {
    team: MyTeam;
}

function ProtectSwitch(props: ProtectSwitchProps): ReactNode {
    const { id, settings } = props.team;
    const save = useTeamSettingsMutation(id);
    return (
        <Switch
            label={m.asterProtect()}
            description={m.asterProtectDescription()}
            checked={settings.protectsRobots}
            onChange={(event) =>
                save.mutate({ protectsRobots: event.currentTarget.checked })
            }
        />
    );
}
