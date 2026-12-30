import {
    type FirstTeam,
    MAX_TEAM_NUMBER,
    Program,
    teamLabel
} from "@backend/features/teams/contract";
import { m } from "../../paraglide/messages";

/** How a list to pick from names a team: one FIRST doesn't list says so. */
export function firstTeamLabel(first: FirstTeam): string {
    const team = teamLabel(first);
    return first.name ? team : m.teamNotListed({ team });
}

/** The typed number in each program whose list doesn't have it, since FIRST's lists can be behind. */
export function unlistedTeams(typed: string, found: FirstTeam[]): FirstTeam[] {
    const number = /^\d+$/.test(typed) ? Number(typed) : 0;
    if (number < 1 || number > MAX_TEAM_NUMBER) return [];
    return Object.values(Program)
        .filter(
            (program) =>
                !found.some(
                    (first) =>
                        first.program === program && first.number === number
                )
        )
        .map((program) => ({ program, number, name: "" }));
}
