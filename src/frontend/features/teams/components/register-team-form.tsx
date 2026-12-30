import { Button, Select, TextInput } from "@mantine/core";
import { ReactNode, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import {
    TeamRole,
    teamLabel,
    type DocumentOrganization,
    type FirstTeam,
    type MyTeam
} from "@backend/features/teams/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { showSuccessToast } from "../../../lib/notifications";
import { showReportableErrorToast } from "../../../lib/errors";
import { m } from "../../../paraglide/messages";
import { useFirstTeamSearch, useRegisterTeamMutation } from "../queries";
import { firstTeamLabel, unlistedTeams } from "../first-team-options";
import { parseOnshapeTeamId } from "../onshape-team";

/** What the Team select picked. */
type Pick = { team: MyTeam } | { first: FirstTeam };

function pickValue(pick: Pick): string {
    return "team" in pick
        ? `team:${pick.team.id}`
        : `first:${pick.first.program}:${pick.first.number}`;
}

function pickLabel(pick: Pick): string {
    return "team" in pick
        ? teamLabel(pick.team.first)
        : firstTeamLabel(pick.first);
}

interface RegisterTeamFormProps {
    documentId: string;
    organization: DocumentOrganization;
    teams: MyTeam[];
}

/** Registers the launch's organization to a team of the caller's, or to a new one. */
export function RegisterTeamForm(props: RegisterTeamFormProps): ReactNode {
    const { documentId, organization, teams } = props;
    const modal = useAppModal();
    const [pick, setPick] = useState<Pick>();
    const [search, setSearch] = useState("");
    // Picking fills the field with the pick's label, which isn't a search.
    const typed = pick && search === pickLabel(pick) ? "" : search.trim();
    const [debounced] = useDebouncedValue(typed, 250);
    const [subteam, setSubteam] = useState("");
    const searchQuery = useFirstTeamSearch(debounced);
    const registerMutation = useRegisterTeamMutation();

    const isYours = (first: FirstTeam) =>
        teams.some(
            (team) =>
                team.first.program === first.program &&
                team.first.number === first.number
        );
    const yours: Pick[] = teams
        .filter((team) =>
            teamLabel(team.first).toLowerCase().includes(typed.toLowerCase())
        )
        // Shown so a member sees their team, but only an admin adds to it.
        .sort(
            (a, b) =>
                Number(b.role === TeamRole.ADMIN) -
                Number(a.role === TeamRole.ADMIN)
        )
        .map((team) => ({ team }));
    const listed = (typed && searchQuery.data) || [];
    const isSearched = typed === debounced && !searchQuery.isFetching;
    const found: Pick[] = [
        ...listed,
        ...(isSearched ? unlistedTeams(typed, listed) : [])
    ]
        .filter((first) => !isYours(first))
        .map((first) => ({ first }));
    // The pick stays listed whatever the search shows.
    if (
        pick &&
        ![...yours, ...found].some(
            (each) => pickValue(each) === pickValue(pick)
        )
    ) {
        ("team" in pick ? yours : found).unshift(pick);
    }
    const toOption = (each: Pick) => ({
        value: pickValue(each),
        label: pickLabel(each),
        disabled: "team" in each && each.team.role !== TeamRole.ADMIN
    });
    const byValue = new Map(
        [...yours, ...found].map((each) => [pickValue(each), each])
    );
    // Headers only tell two lists apart.
    const data =
        yours.length > 0 && found.length > 0
            ? [
                  {
                      group: m.teamRegisterYourTeams(),
                      items: yours.map(toOption)
                  },
                  {
                      group: m.teamRegisterFirstTeams(),
                      items: found.map(toOption)
                  }
              ]
            : [...yours, ...found].map(toOption);

    const subteamId = subteam.trim() ? parseOnshapeTeamId(subteam) : undefined;
    const subteamInvalid = subteam.trim() !== "" && subteamId === undefined;
    const ready = !subteamInvalid && pick !== undefined;

    const register = () => {
        if (!pick) return;
        registerMutation.mutate(
            {
                documentId,
                subteamId,
                ...("team" in pick
                    ? { teamId: pick.team.id }
                    : {
                          first: {
                              program: pick.first.program,
                              number: pick.first.number
                          }
                      })
            },
            {
                onSuccess: () => {
                    showSuccessToast(m.teamRegistered());
                    modal.close();
                },
                onError: (error) =>
                    showReportableErrorToast(m.teamRegisterFailed(), error)
            }
        );
    };

    return (
        <>
            <AppModalBody>
                {organization.name && (
                    <div>
                        {m.teamRegisterDescription({
                            organization: organization.name
                        })}
                    </div>
                )}
                <Select
                    label={m.teamRegisterTeam()}
                    placeholder={m.teamRegisterTeamPlaceholder()}
                    searchable
                    searchValue={search}
                    onSearchChange={setSearch}
                    // Filtered already: the caller's here, FIRST's by the server.
                    filter={({ options }) => options}
                    data={data}
                    value={pick ? pickValue(pick) : null}
                    checkIconPosition="right"
                    onChange={(value) =>
                        setPick(value ? byValue.get(value) : undefined)
                    }
                    nothingFoundMessage={
                        debounced && !searchQuery.isFetching
                            ? m.teamRegisterNoTeam()
                            : undefined
                    }
                />
                <TextInput
                    label={m.teamRegisterSubteam()}
                    description={m.teamRegisterSubteamDescription()}
                    value={subteam}
                    onChange={(event) => setSubteam(event.currentTarget.value)}
                    error={
                        subteamInvalid
                            ? m.teamRegisterSubteamInvalid()
                            : undefined
                    }
                />
            </AppModalBody>
            <AppModalFooter>
                <Button
                    disabled={!ready}
                    loading={registerMutation.isPending}
                    onClick={register}
                >
                    {m.teamRegisterButton()}
                </Button>
            </AppModalFooter>
        </>
    );
}
