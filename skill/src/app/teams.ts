/** How the person's teams build, as they said once in Aster, and their own reference material. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import {
    type AgentTeamsOut,
    type NewReferenceIn,
    type NewReferenceOut,
    SetupField,
    type TeamSetup,
    type TeamSetupIn,
    TeamTool
} from "../../../src/backend/features/aster/team-setup-contract.ts";
import { PartsError } from "../library.ts";
import { ask, type Send } from "./client.ts";

const TEXT_FILES = [".md", ".txt", ".csv"];
const TOOLS = "tools";

export function readTeams(send: Send): Promise<AgentTeamsOut> {
    return ask(send, "GET", "agent/team-setups");
}

/** Keeps some of how a team builds, from `motors=Kraken X60`. */
export async function setTeam(
    send: Send,
    given: readonly string[],
    team: string | undefined
): Promise<TeamSetup> {
    if (!given.length) {
        throw new PartsError(
            `Say what to keep, as ${Object.values(SetupField)[0]}=TEXT. There are: ${[TOOLS, ...Object.values(SetupField)].join(", ")}`
        );
    }
    const setup: TeamSetupIn["setup"] = {};
    for (const each of given) {
        const [, name, text] = /^([^=]+)=(.*)$/s.exec(each) ?? [];
        if (name === TOOLS) {
            setup.tools = text ? toolsIn(text) : null;
            continue;
        }
        const field = Object.values(SetupField).find((one) => one === name);
        if (!field) {
            throw new PartsError(
                `A team doesn't have ${name ?? each}. There are: ${[TOOLS, ...Object.values(SetupField)].join(", ")}`
            );
        }
        setup[field] = text;
    }
    return ask(send, "PUT", "agent/team-setups", {
        teamId: await teamOf(send, team),
        setup
    } satisfies TeamSetupIn);
}

function toolsIn(text: string): TeamTool[] {
    const all = Object.values(TeamTool);
    return text.split(",").map((each) => {
        const tool = all.find((one) => one === each.trim());
        if (tool) return tool;
        throw new PartsError(
            `There's no tool ${each.trim()}. There are: ${all.join(", ")}`
        );
    });
}

/** Keeps a link, or words, which may be a text file's. */
export async function addTeamReference(
    send: Send,
    title: string,
    given: {
        team?: string;
        note?: string;
        url?: string;
        text?: string;
        file?: string;
    }
): Promise<NewReferenceOut> {
    const { team, note, url, file } = given;
    if (file && !TEXT_FILES.includes(extname(file).toLowerCase())) {
        throw new PartsError(
            `--file takes ${TEXT_FILES.join(", ")}. A person adds a PDF or picture in Aster, under Team setup`
        );
    }
    const text = file ? readFileSync(resolve(file), "utf-8") : given.text;
    if (!url && !text?.trim()) {
        throw new PartsError("Give what to keep with --url, --text or --file");
    }
    return ask(send, "POST", "agent/team-references", {
        teamId: await teamOf(send, team),
        title,
        note,
        url,
        text
    } satisfies NewReferenceIn);
}

/** Saves a reference's file and its words to a folder. */
export async function readTeamReference(send: Send, id: string, out: string) {
    const { teams } = await readTeams(send);
    const reference = teams
        .flatMap(({ references }) => references)
        .find((each) => each.id === id);
    if (!reference) throw new PartsError(`No reference ${id}. See team`);
    const path = `agent/team-references/${encodeURIComponent(id)}`;
    const folder = resolve(out);
    const save = async (kind: "file" | "text", extension: string) => {
        const found = await send("GET", `${path}/${kind}`);
        // Never under its own name, which a teammate chose
        const to = join(folder, `reference-${id}${extension}`);
        mkdirSync(folder, { recursive: true });
        writeFileSync(to, new Uint8Array(await found.arrayBuffer()));
        return to;
    };
    return {
        ...reference,
        file: reference.file && {
            ...reference.file,
            path: await save("file", extensionOf(reference.file.type))
        },
        text: reference.hasText ? await save("text", ".txt") : undefined
    };
}

function extensionOf(type: string): string {
    switch (type) {
        case "application/pdf":
            return ".pdf";
        case "image/jpeg":
            return ".jpg";
        default:
            return ".png";
    }
}

/** Their only team where they don't say, and none where they're on none. */
async function teamOf(
    send: Send,
    given: string | undefined
): Promise<string | undefined> {
    if (given !== undefined) return given;
    const { teams } = await readTeams(send);
    const real = teams.filter(({ team }) => team);
    if (real.length < 2) return real.at(0)?.teamId;
    throw new PartsError(
        `Say which team with --team: ${real.map(({ teamId, team }) => `${team?.number} is ${teamId}`).join(", ")}`
    );
}
