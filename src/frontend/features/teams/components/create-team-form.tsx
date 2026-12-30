import { Button, Select } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { type ReactNode, useState } from "react";
import { type FirstTeam } from "@backend/features/teams/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { showSuccessToast } from "../../../lib/notifications";
import { m } from "../../../paraglide/messages";
import { firstTeamLabel, unlistedTeams } from "../first-team-options";
import {
    useChooseTeamMutation,
    useCreateTeamMutation,
    useFirstTeamSearch
} from "../queries";

function valueOf(first: FirstTeam): string {
    return `${first.program}:${first.number}`;
}

/** A team whose people are invited, for a FIRST team, listed or not. */
export function CreateTeamForm(): ReactNode {
    const modal = useAppModal();
    const create = useCreateTeamMutation();
    const choose = useChooseTeamMutation();
    const [picked, setPicked] = useState<FirstTeam>();
    const [search, setSearch] = useState("");
    // Picking fills the field with the pick's label, which isn't a search
    const typed =
        picked && search === firstTeamLabel(picked) ? "" : search.trim();
    const [debounced] = useDebouncedValue(typed, 250);
    const searchQuery = useFirstTeamSearch(debounced);
    const listedByFirst = (typed && searchQuery.data) || [];
    const isSearched = typed === debounced && !searchQuery.isFetching;
    const found = isSearched
        ? [...listedByFirst, ...unlistedTeams(typed, listedByFirst)]
        : listedByFirst;
    const listed =
        picked && !found.some((first) => valueOf(first) === valueOf(picked))
            ? [picked, ...found]
            : found;

    const submit = () => {
        if (!picked) return;
        const { program, number } = picked;
        create.mutate(
            { first: { program, number } },
            {
                onSuccess: ({ teamId }) => {
                    choose.mutate(teamId);
                    showSuccessToast(m.teamCreated());
                    modal.close();
                }
            }
        );
    };

    return (
        <>
            <AppModalBody>
                <Select
                    label={m.teamRegisterTeam()}
                    placeholder={m.teamRegisterTeamPlaceholder()}
                    searchable
                    searchValue={search}
                    onSearchChange={setSearch}
                    // The server has filtered them
                    filter={({ options }) => options}
                    data={listed.map((first) => ({
                        value: valueOf(first),
                        label: firstTeamLabel(first)
                    }))}
                    value={picked ? valueOf(picked) : null}
                    checkIconPosition="right"
                    onChange={(value) =>
                        setPicked(
                            listed.find((first) => valueOf(first) === value)
                        )
                    }
                    nothingFoundMessage={
                        debounced && !searchQuery.isFetching
                            ? m.teamRegisterNoTeam()
                            : undefined
                    }
                />
            </AppModalBody>
            <AppModalFooter>
                <Button
                    ml="auto"
                    disabled={!picked}
                    loading={create.isPending}
                    onClick={submit}
                >
                    {m.teamCreate()}
                </Button>
            </AppModalFooter>
        </>
    );
}
