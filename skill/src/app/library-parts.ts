/** The library's parts modeled in Onshape, whose STEP files Onshape exports for an admin who connected the agent. */
import { createHash } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    renameSync,
    statSync,
    writeFileSync
} from "node:fs";
import { writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
    type ConfigurationParameter,
    type ConfigurationResult,
    type EnumParameter,
    ParameterType,
    type Selection
} from "../../../src/backend/features/configurations/contract.ts";
import { evaluateBaseValue } from "../../../src/backend/features/configurations/input-parser.ts";
import {
    applyChanges,
    displayedValues,
    findRecord,
    normalizeSelection,
    toSelection
} from "../../../src/backend/features/configurations/selection.ts";
import { getVisibleOptions } from "../../../src/backend/features/configurations/utils.ts";
import {
    StepExportState,
    type StepExportStatus
} from "../../../src/backend/features/download/contract.ts";
import type {
    InsertableOut,
    LibraryOut
} from "../../../src/backend/features/library/contract.ts";
import { LibraryId } from "../../../src/backend/features/library/library-id.ts";
import { PartsError, type Row } from "../library.ts";
import { ask, originOf, passing, type Send, senderTo } from "./client.ts";
import { ifAllowed, waitHelp, type WaitOptions } from "./session.ts";

const LIBRARIES: Record<string, LibraryId> = {
    frc: LibraryId.FRC_DESIGN_LIB,
    config: LibraryId.CONFIG_LIB,
    mkcad: LibraryId.MKCAD
};

/** Each look is one of the person's Onshape API calls. */
const FIRST_LOOK_MS = 3000;
const LAST_LOOK_MS = 30_000;
const MOST_FAILED_LOOKS = 5;
const EXPORT_TIMEOUT_MS = 10 * 60 * 1000;
const ASSEMBLY_TIMEOUT_MS = 45 * 60 * 1000;

const ALLOW = `Only an admin of FRCDesignLib can allow this. Have them open the url, check that it shows this code, turn on Let it download parts from Onshape, and choose Connect. ${waitHelp("this again with --wait")} It can take a minute to hear.`;

export interface From {
    app: string;
    /** `frc`, `config` or `mkcad`. */
    library: string;
}

interface Listing {
    send: Send;
    version: number;
    library: LibraryOut;
    parts: InsertableOut[];
}

async function readLibrary({ app, library }: From): Promise<Listing> {
    if (!Object.hasOwn(LIBRARIES, library)) {
        throw new PartsError(
            `--library is one of ${Object.keys(LIBRARIES).join(", ")}, not ${library}`
        );
    }
    const send = senderTo(originOf(app));
    const id = LIBRARIES[library];
    const { version } = await ask<{ version: number }>(
        send,
        "GET",
        `library-version/library/${id}`
    );
    const data = await ask<LibraryOut>(
        send,
        "GET",
        `library-data/library/${id}?v=${version}`
    );
    // Those hidden from the library's list too, which staging mostly has
    const parts = Object.values(data.insertables).sort(
        (a, b) => Number(b.isVisible) - Number(a.isVisible)
    );
    return { send, version, library: data, parts };
}

const groupOf = ({ library }: Listing, { groupId }: InsertableOut) =>
    library.groups[groupId]?.name;

export async function findInLibrary(
    from: From,
    words: string,
    limit: number
): Promise<unknown> {
    const listing = await readLibrary(from);
    const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
    const found = listing.parts.filter((part) => {
        const text = [part.name, groupOf(listing, part), ...part.vendors]
            .join(" ")
            .toLowerCase();
        return wanted.every((word) => text.includes(word));
    });
    return {
        found: found.length,
        parts: found.slice(0, limit).map((part) => ({
            part: part.id,
            name: part.name,
            group: groupOf(listing, part),
            vendors: part.vendors,
            // Built here with `get`, for no Onshape calls
            isInPlugin: part.isGenerated,
            isHidden: !part.isVisible,
            hasOptions: part.isConfigurable
        }))
    };
}

function partNamed({ parts }: Listing, name: string): InsertableOut {
    const byId = parts.find(({ id }) => id === name);
    if (byId) return byId;
    const all = parts.filter((part) => isSame(part.name, name));
    const visible = all.filter(({ isVisible }) => isVisible);
    const named = visible.length > 0 ? visible : all;
    if (named.length === 1) return named[0];
    throw new PartsError(
        named.length === 0
            ? `No part is named ${JSON.stringify(name)}. Look for it with library find`
            : `${named.length} parts are named ${JSON.stringify(name)}. Say which by its id: ${named.map(({ id }) => id).join(", ")}`
    );
}

const isSame = (one: string, other: string) =>
    one.trim().toLowerCase() === other.trim().toLowerCase();

interface Configured {
    part: InsertableOut;
    parameters: ConfigurationParameter[];
    records: ConfigurationResult["records"];
    selection: Selection;
    /** The inputs someone chose, by id. */
    chosen: Set<string>;
}

async function configure(
    listing: Listing,
    name: string,
    choices: Row
): Promise<Configured> {
    const part = partNamed(listing, name);
    const { parameters, records } = await ask<ConfigurationResult>(
        listing.send,
        "GET",
        `configuration/insertable/${encodeURIComponent(part.id)}?v=${listing.version}`
    );
    const changes = Object.fromEntries(
        Object.entries(choices).map(([input, option]) => {
            const parameter = parameters.find(
                (each) => each.id === input || isSame(each.name, input)
            );
            if (!parameter) {
                throw new PartsError(
                    `${part.name} has no input ${input}. It has: ${parameters.map((each) => each.name).join(", ") || "none"}`
                );
            }
            return [parameter.id, valueOf(parameter, option)];
        })
    );
    const defaults = normalizeSelection(
        toSelection({}, parameters),
        parameters
    );
    const selection = applyChanges(defaults, changes, parameters);
    if (!selection) {
        throw new PartsError(
            whyNot({ ...defaults, ...changes }, changes, parameters)
        );
    }
    return {
        part,
        parameters,
        records,
        selection,
        chosen: new Set(Object.keys(changes))
    };
}

/** Which of the choices the others leave no room for. */
function whyNot(
    selection: Selection,
    changes: Selection,
    parameters: ConfigurationParameter[]
): string {
    const settled = normalizeSelection(
        toSelection(selection, parameters),
        parameters
    );
    const shown = displayedValues(settled, parameters);
    const wrong = parameters.flatMap((parameter) => {
        if (changes[parameter.id] === undefined) return [];
        const now = shown.find((each) => each.parameter.id === parameter.id);
        if (!now) return [`${parameter.name} isn't an input`];
        const isKept =
            settled[parameter.id] ===
            toSelection(changes, parameters)[parameter.id];
        return isKept
            ? []
            : [`${parameter.name} isn't offered as you chose it`];
    });
    return `With those choices, ${wrong.join(", and ")}. See what's offered with library options, choosing one at a time`;
}

function valueOf(parameter: ConfigurationParameter, option: string): string {
    const refuse = (takes: string) =>
        new PartsError(`${parameter.name}=${option} isn't ${takes}`);
    switch (parameter.type) {
        case ParameterType.ENUM: {
            const found =
                parameter.options.find(({ id }) => id === option) ??
                parameter.options.find(({ name }) => isSame(name, option));
            if (found) return found.id;
            throw refuse(
                `one of ${parameter.options.map(({ name }) => name).join(", ")}`
            );
        }
        case ParameterType.BOOLEAN:
            if (isSame(option, "true") || isSame(option, "yes")) return "true";
            if (isSame(option, "false") || isSame(option, "no")) return "false";
            throw refuse("true or false");
        case ParameterType.QUANTITY: {
            const base = evaluateBaseValue(
                option,
                parameter.quantityType,
                parameter.unit
            );
            if (base === undefined) throw refuse("a size, such as 2 in");
            return option;
        }
        case ParameterType.STRING:
            return option;
    }
}

function describe({
    part,
    parameters,
    records,
    selection,
    chosen
}: Configured) {
    const shown = displayedValues(selection, parameters);
    const record = findRecord(
        selection,
        records.map((each) => ({
            ...each,
            values: each.values as Selection
        }))
    );
    return {
        part: part.id,
        name: record?.name ?? part.name,
        partNumber: record?.partNumber,
        url: record?.url,
        choices: Object.fromEntries(
            shown.map(({ parameter, value }) => [parameter.name, value])
        ),
        defaulted: shown
            .filter(({ parameter }) => !chosen.has(parameter.id))
            .map(({ parameter }) => parameter.name)
    };
}

export async function libraryOptions(
    from: From,
    name: string,
    choices: Row
): Promise<unknown> {
    const configured = await configure(await readLibrary(from), name, choices);
    const { parameters, selection } = configured;
    const optionsOf = (parameter: EnumParameter) =>
        getVisibleOptions(parameter, selection, parameters).map(
            (option) => option.name
        );
    return {
        ...describe(configured),
        inputs: displayedValues(selection, parameters).map(
            ({ parameter, value }) => ({
                input: parameter.name,
                value,
                ...(parameter.type === ParameterType.ENUM
                    ? { options: optionsOf(parameter) }
                    : { takes: parameter.type })
            })
        )
    };
}

/** One already downloaded, of the same version and choices, is answered with again, since a download spends Onshape API calls. */
export async function downloadPart(
    from: From,
    name: string,
    choices: Row,
    {
        out,
        isForced,
        ...waiting
    }: { out: string; isForced: boolean } & WaitOptions
): Promise<unknown> {
    const listing = await readLibrary(from);
    const configured = await configure(listing, name, choices);
    const { part, selection } = configured;
    if (part.isGenerated) {
        throw new PartsError(
            `${part.name} is in this plugin. Build it with find and get, which need no Onshape`
        );
    }
    const answer = describe(configured);
    const path = join(resolve(out), fileName(answer.name, part, selection));
    if (existsSync(path) && !isForced) {
        return { ...answer, files: { step: path }, onshapeCalls: 0 };
    }
    return ifAllowed(
        from.app,
        async (send) => {
            const { step, onshapeCalls } = await exported(
                send,
                part,
                selection
            );
            mkdirSync(resolve(out), { recursive: true });
            writeFileSync(path, step);
            return { ...answer, files: { step: path }, onshapeCalls };
        },
        ALLOW,
        waiting
    );
}

function fileName(
    name: string,
    { elementId, microversionId }: InsertableOut,
    selection: Selection
): string {
    const version = createHash("sha256")
        .update(JSON.stringify([elementId, microversionId, selection]))
        .digest("hex")
        .slice(0, 8);
    const readable = name
        .replace(/[^A-Za-z0-9.]+/g, "-")
        .replace(/^[-.]+|-+$/g, "")
        .slice(0, 80);
    return `${readable || "part"}-${version}.step`;
}

async function exported(
    send: Send,
    part: InsertableOut,
    selection: Selection
): Promise<{ step: Uint8Array; onshapeCalls: number }> {
    const { file, onshapeCalls } = await exportFrom(
        send,
        "agent/step-export",
        `/insertable/${encodeURIComponent(part.id)}`,
        { selection },
        `${part.name} with those choices`
    );
    return { step: new Uint8Array(await file.arrayBuffer()), onshapeCalls };
}

async function exportFrom(
    send: Send,
    base: string,
    start: string,
    body: object,
    what: string,
    timeoutMs = EXPORT_TIMEOUT_MS
): Promise<{ file: Response; onshapeCalls: number }> {
    const { translationId } = await ask<{ translationId: string }>(
        send,
        "POST",
        base + start,
        body
    );
    const path = `${base}/${encodeURIComponent(translationId)}`;
    const deadline = Date.now() + timeoutMs;
    let onshapeCalls = 1;
    let failures = 0;
    // One failed look mustn't throw away an export that's under way
    const again = (error: unknown) => {
        if (++failures > MOST_FAILED_LOOKS) throw error;
        return passing(error);
    };
    for (
        let wait = FIRST_LOOK_MS;
        Date.now() < deadline;
        wait = Math.min(wait * 1.6, LAST_LOOK_MS)
    ) {
        await new Promise((done) => setTimeout(done, wait));
        const status = await ask<StepExportStatus>(send, "GET", path).catch(
            again
        );
        onshapeCalls++;
        if (status?.state === StepExportState.FAILED) {
            throw new PartsError(`Onshape couldn't export ${what}`);
        }
        if (status?.state === StepExportState.DONE) {
            const file = await send("GET", `${path}/file`).catch(again);
            // The file's own look, and the file
            onshapeCalls += 2;
            if (file) return { file, onshapeCalls };
        }
    }
    throw new PartsError(`Onshape is still exporting ${what}. Try later`);
}

const ASSEMBLY_LINK =
    /\/documents\/([0-9a-f]{24})\/([wv])\/([0-9a-f]{24})\/e\/([0-9a-f]{24})/i;

/** The assembly at a link to an Onshape document anyone can open. */
export async function exportAssembly(
    app: string,
    link: string,
    { out, ...waiting }: { out: string } & WaitOptions
): Promise<unknown> {
    const found = ASSEMBLY_LINK.exec(link);
    if (!found) {
        throw new PartsError(
            "Give the link to an assembly's tab in Onshape, from the address bar, in a workspace or version"
        );
    }
    const [, documentId, instanceType, instanceId, elementId] = found;
    return ifAllowed(
        app,
        async (send) => {
            const { file, onshapeCalls } = await exportFrom(
                send,
                "agent/assembly-export",
                "",
                { documentId, instanceType, instanceId, elementId },
                "that assembly",
                ASSEMBLY_TIMEOUT_MS
            );
            const path = join(resolve(out), `assembly-${elementId}.step`);
            mkdirSync(resolve(out), { recursive: true });
            // A whole robot is over 100 MB. Renamed once whole, so one cut short isn't taken for it
            const partial = `${path}.partial`;
            await writeFile(partial, file.body!);
            renameSync(partial, path);
            return {
                files: { step: path },
                bytes: statSync(path).size,
                onshapeCalls
            };
        },
        ALLOW,
        waiting
    );
}
