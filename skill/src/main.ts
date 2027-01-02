import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { ConfigureError } from "../../fs/src/cli/configured-studios.ts";
import { RenderError } from "../../fs/src/cli/render-part.ts";
import { byPartNumber, find } from "./find.ts";
import { format } from "./format.ts";
import {
    commentOnRobot,
    listProposals,
    listRobots,
    lookAtRobot,
    replyOnRobot,
    robotComments,
    waitForAsked,
    workOnRobotComment
} from "./app/robots.ts";
import {
    addTeamReference,
    readTeamReference,
    readTeams,
    setTeam
} from "./app/teams.ts";
import { originOf } from "./app/client.ts";
import { relinkRobot, renamesFrom } from "./app/links.ts";
import {
    downloadPart,
    exportAssembly,
    findInLibrary,
    libraryOptions
} from "./app/library-parts.ts";
import { agentSender, login, logout } from "./app/session.ts";
import {
    deleteVersion,
    listVersions,
    propose,
    pull,
    renameVersion,
    robotDiff,
    saveVersion
} from "./app/versions.ts";
import { answerOf, taggedOf } from "./assembly/answering.ts";
import { listen, lookAt } from "./assembly/listening.ts";
import { check, drives, paths, ratios, sweep } from "./assembly/checks.ts";
import { gearing, gearingIn } from "./assembly/gearing.ts";
import { joints } from "./assembly/joints.ts";
import { fillShaft, shaftLayouts } from "./assembly/shaft-layout.ts";
import { shortened } from "./assembly/shorten.ts";
import { nearPart } from "./assembly/near.ts";
import { plugs } from "./assembly/plugs.ts";
import { query } from "./assembly/query.ts";
import { listSizes, setSize } from "./assembly/sizing.ts";
import { wiringReport } from "./assembly/wiring-report.ts";
import { stackShaft } from "./assembly/shaft-stack.ts";
import { needsReply } from "./assembly/comment.ts";
import { about, commentType, extras } from "./assembly/comment-schema.ts";
import {
    addComment,
    checkParts,
    commentsIn,
    picturePath,
    relinkComments,
    replyTo,
    workOn
} from "./assembly/comments.ts";
import { findEnergyChains } from "./assembly/energy-chain-finder.ts";
import { billOfMaterials, describe, stockList } from "./assembly/describe.ts";
import { copyCheck, listChecks } from "./assembly/copy-check.ts";
import { exportStep } from "./assembly/export-step.ts";
import type { Units } from "./assembly/file.ts";
import { fix } from "./assembly/fix.ts";
import { holeFits } from "./assembly/hole-fits.ts";
import { hang } from "./assembly/hang.ts";
import { importStep } from "./assembly/import-step.ts";
import { arcFrom, drawPlate, tubeFrom } from "./assembly/plate.ts";
import { type KeptParts, Loader } from "./assembly/load.ts";
import { swapFor, swaps } from "./assembly/swaps.ts";
import { posedMesh } from "./assembly/posed-mesh.ts";
import type { Report } from "./assembly/report.ts";
import { type GuideId, GUIDES } from "./assembly/guides.ts";
import { loadSandbox } from "./assembly/sandbox.ts";
import { readSettings } from "./assembly/settings.ts";
import { checkNote, publish } from "./assembly/publish.ts";
import { ARTICLES } from "./assembly/articles.ts";
import { listArticles, readArticle } from "./assembly/read-article.ts";
import { serveViewer } from "./assembly/serve.ts";
import { checkView, getPart, pictureOf } from "./get.ts";
import {
    findPart,
    parseChoices,
    type PartLibrary,
    PartsError,
    type Row,
    rowsOf
} from "./library.ts";
import { options } from "./options.ts";

const USAGE = `Usage:
  parts list [--ftc]
  parts find <words...> [--vendor NAME] [--ftc] [--limit 10]
  parts options <part> [INPUT=OPTION...]
  parts stock [words...]
  parts get <part> [INPUT=OPTION...] [--out DIR] [--view iso]
  parts get <part number> [--out DIR] [--view iso]
  parts gearing <gears|belt|chain> [12:54] [--ratio 4.5] [--apart 5] [--size "20 DP"] [--units in]
  parts fit <width or screw> [--units in]
  parts assembly check <file> [--on PART,PART] [--all]
  parts assembly fix <file> [--all]
  parts assembly sizes <file> [--set NAME=VALUE]
  parts assembly plate <file> <part> [--wall 0.25] [--tube TUBE[,LENGTH]]... [--arc HOLE,HOLE[,DEPTH]]... [--lighten]
  parts assembly drives <file>
  parts assembly ratio <file> [part] [--seconds 0.5] [--amps 80] [--motor KRAKEN_X60] [--count 2]
  parts assembly sweep <file>
  parts assembly path <file>
  parts assembly gearing <file>
  parts assembly shafts <file> [shaft] [--fill] [--stack PART,PART]
  parts assembly joints <file> [holes] [--hold nut|threads] [--size "#10-32"] [--head button]
  parts assembly plugs <file> [tube] [--vendor WCP] [--end start|end]
  parts assembly energy-chains <file> [--on PART,PART]
  parts assembly wiring <file> [--on PART,PART]
  parts assembly hang <file> --pose NAME --hook PART.HOOK --on PART.RUNG [--reach PART.HOOK --to PART.RUNG --by PART,PART] [--weight PART.PLACE]
  parts assembly show <file> [part] [--pose start] [--out DIR] [--view iso]
  parts assembly guide [name]
  parts articles [topic or robot]
  parts assembly checks
  parts assembly checks copy <check> --note WHY
  parts assembly near <file> <part>
  parts assembly query <file> <JavaScript>
  parts assembly bom <file>
  parts assembly view <file> [--port 4310]
  parts assembly export <file> [--pose start] [--out DIR]
  parts assembly import <STEP file> [--units in] [--out DIR] [--force]
  parts assembly swaps <file> [--apply]
  parts assembly swap <file> <part> <library part or part number> [INPUT=OPTION...] [--with PART]...
  parts assembly publish <file> --robot ID [--name NAME] [--note TEXT] [--about TEXT] [--onto N] [--for COMMENT,COMMENT] [--force]
  parts assembly comments <file> [--all]
  parts assembly comment <file> <text> [--type question] [--detail blocks] [--on PART,PART]
  parts assembly reply <file> <comment> <text> [--on PART,PART] [--option TEXT]... [--resolve]
  parts assembly work-on <file> <comment> [--again]
  parts assembly relink <file> "Old Name=New Name"...
  parts assembly listen <file> [--after TIME] [--minutes 60]
  parts library find <words...> [--library frc|config|mkcad] [--limit 10]
  parts library options <part> [INPUT=OPTION...] [--library frc]
  parts library download <part> [INPUT=OPTION...] [--library frc] [--out DIR] [--force] [--wait]
  parts library export <link to an Onshape assembly> [--out DIR] [--wait]
  parts login [--wait] [--minutes 60]
  parts logout
  parts team
  parts team set <tools|materials|drivetrain|motors|electronics|hardware|always>=TEXT... [--team ID]
  parts team add <title> [--note TEXT] [--url URL] [--text TEXT] [--file notes.md] [--team ID]
  parts team reference <id> [--out DIR]
  parts robots
  parts robot pull <robot> [--out DIR] [--version N] [--force]
  parts robot propose <robot> <title> --note TEXT [--for COMMENT] [--out DIR]
  parts robot proposals <robot>
  parts robot versions <robot>
  parts robot save <robot> <name>
  parts robot restore <robot> <version>
  parts robot rename <robot> <version> <name>
  parts robot delete-version <robot> <version>
  parts robot comments <robot> [--all] [--next MINUTES] [--out DIR]
  parts robot comment <robot> <text> [--type question] [--detail blocks] [--file FILE] [--on PART,PART]
  parts robot reply <robot> <comment> <text> [--on PART,PART] [--option TEXT]... [--resolve]
  parts robot work-on <robot> <comment> [--again]
  parts robot relink <robot> "Old Name=New Name"... [--file FILE] [--to FILE]
  parts robot listen <robot> [--after TIME] [--minutes 60] [--out DIR]
  parts robot diff <robot> [--from 1] [--to 2]`;

/** How often a listener looks at the files on this computer. */
const LOCAL_POLL_MS = 2000;

/** Where files are put, unless a command says. */
const PARTS_FOLDER = "parts";

export interface Installed {
    library: PartLibrary;
    /** The page that shows an assembly. */
    viewerPage: () => string;
    loadKernel: () => Promise<void> | void;
    /** Without, every part is built again. */
    cache?: () => KeptParts;
    /** Checks assemblies in a thread of its own, so that the viewer isn't kept waiting. */
    checkApart?: () => (path: string) => Promise<Report>;
}

function versionNumber(text: string | undefined): number {
    const number = Number(text);
    if (Number.isInteger(number) && number > 0) return number;
    throw new PartsError(
        `A version is a number, from robot versions\n\n${USAGE}`
    );
}

function limitOf(text: string): number {
    const limit = Number(text);
    if (Number.isInteger(limit) && limit > 0) return limit;
    throw new PartsError("--limit takes a number from 1");
}

function numberIfGiven(text: string | undefined): number | undefined {
    return text === undefined ? undefined : versionNumber(text);
}

function sizeIfGiven(text: string | undefined): number | undefined {
    if (text === undefined) return undefined;
    const size = Number(text);
    if (size > 0) return size;
    throw new PartsError(`--wall is a size, such as 0.25, not ${text}`);
}

function guideNamed(name: string | undefined): unknown {
    if (name === undefined) {
        return Object.entries(GUIDES).map(([guide, { title }]) => ({
            guide,
            title
        }));
    }
    if (!Object.hasOwn(GUIDES, name)) {
        throw new PartsError(
            `There's no guide ${name}. There are: ${Object.keys(GUIDES).join(", ")}`
        );
    }
    return GUIDES[name as GuideId];
}

/** What an assembly is only measured for, which loads it faster. */
const MEASURING = [
    "check",
    "fix",
    "sizes",
    "swaps",
    "swap",
    "plate",
    "drives",
    "ratio",
    "sweep",
    "path",
    "hang",
    "shafts",
    "joints",
    "plugs",
    "gearing",
    "energy-chains",
    "wiring",
    "bom",
    "near",
    "query",
    "export",
    "import",
    "comments",
    "comment",
    "reply",
    "work-on",
    "relink",
    "listen"
];

function unitsNamed(name: string): Units {
    if (name === "in" || name === "mm") return name;
    throw new PartsError(`--units is in or mm, not ${name}`);
}

function typeNamed(name: string | undefined) {
    const parsed = commentType.optional().safeParse(name);
    if (parsed.success) return parsed.data;
    throw new PartsError(
        `--type is one of ${commentType.options.join(", ")}, not ${name}`
    );
}

function detailNamed(name: string | undefined) {
    const parsed = about.detail.safeParse(name);
    if (parsed.success) return parsed.data;
    throw new PartsError(`--detail is blocks or full, not ${name}`);
}

function optionsOf(options: string[] | undefined) {
    const parsed = extras.options.safeParse(options);
    if (parsed.success) return parsed.data;
    throw new PartsError(
        "Give 2 to 4 of --option, each up to 1000 letters. One way alone is a proposal, so put it in the reply"
    );
}

/** What a command answers, as JSON. */
export async function command(
    argv: readonly string[],
    { library, viewerPage, loadKernel, cache, checkApart }: Installed
): Promise<unknown> {
    const { values, positionals } = parse(argv);
    const [name, ...rest] = positionals;
    const program = values.ftc ? "FTC" : "FRC";
    switch (name) {
        case "list":
            return {
                version: library.version,
                parts: Object.entries(library.parts)
                    .filter(([, entry]) => entry.program === program)
                    .map(([id]) => {
                        const { studio, entry } = findPart(library, id);
                        return {
                            part: id,
                            name: studio.tabName,
                            set: entry.set,
                            configurations: rowsOf(findPart(library, id)).length
                        };
                    })
            };
        case "find": {
            const limit = limitOf(values.limit);
            return find(library, rest.join(" "), {
                program,
                vendor: values.vendor,
                prefer: readSettings(process.cwd()).prefer,
                limit
            });
        }
        case "options": {
            const [id, ...choices] = rest;
            if (!id) throw new PartsError(USAGE);
            return options(findPart(library, id), parseChoices(choices));
        }
        case "stock":
            await loadKernel();
            return stockList(
                new Loader(library).operations.stock(),
                rest.join(" ")
            );
        case "gearing":
            await loadKernel();
            return gearing(
                library,
                new Loader(library).operations,
                rest[0],
                rest[1],
                { ...values, units: unitsNamed(values.units) }
            );
        case "fit":
            await loadKernel();
            return holeFits(
                new Loader(library).operations,
                rest.join(" "),
                unitsNamed(values.units)
            );
        case "get": {
            const [target, ...choices] = rest;
            if (!target) throw new PartsError(USAGE);
            const { part: id, choices: picked } = partChosen(
                library,
                target,
                choices
            );
            const part = findPart(library, id);
            await loadKernel();
            const built = getPart(library, part, picked, values.view);
            const folder = resolve(values.out ?? PARTS_FOLDER);
            const files = {
                step: join(folder, `${built.stem}.step`),
                png: join(folder, `${built.stem}.png`),
                json: join(folder, `${built.stem}.json`)
            };
            mkdirSync(folder, { recursive: true });
            writeFileSync(files.step, built.step);
            writeFileSync(files.png, built.png);
            const answer = {
                ...built.info,
                libraryVersion: library.version,
                files
            };
            writeFileSync(files.json, JSON.stringify(answer, null, 4) + "\n");
            return answer;
        }
        case "library": {
            const [action, ...words] = rest;
            const from = { app: values.app, library: values.library };
            if (action === "find") {
                return findInLibrary(
                    from,
                    words.join(" "),
                    limitOf(values.limit)
                );
            }
            const [part, ...choices] = words;
            if (!part) throw new PartsError(USAGE);
            if (action === "export") {
                return exportAssembly(values.app, part, {
                    out: values.out ?? PARTS_FOLDER,
                    wait: values.wait,
                    minutes: values.minutes
                });
            }
            const picked = parseChoices(choices);
            if (action === "options") return libraryOptions(from, part, picked);
            if (action === "download") {
                return downloadPart(from, part, picked, {
                    out: values.out ?? PARTS_FOLDER,
                    isForced: values.force,
                    wait: values.wait,
                    minutes: values.minutes
                });
            }
            throw new PartsError(USAGE);
        }
        case "login":
            return login(values.app, values);
        case "logout":
            return logout(values.app);
        case "articles": {
            const [topic] = rest;
            const app = originOf(values.app);
            if (topic === undefined) return listArticles(app);
            const article = readArticle(topic, app);
            if (article) return article;
            throw new PartsError(
                `There's no article on ${topic}. There are: ${Object.keys(ARTICLES).join(", ")}`
            );
        }
        case "team": {
            const [action, first] = rest;
            const send = agentSender(values.app);
            switch (action) {
                case undefined:
                    return readTeams(send);
                case "set":
                    return setTeam(send, rest.slice(1), values.team);
                case "add":
                    if (!first) throw new PartsError(USAGE);
                    return addTeamReference(send, first, values);
                case "reference":
                    if (!first) throw new PartsError(USAGE);
                    return readTeamReference(
                        send,
                        first,
                        values.out ?? PARTS_FOLDER
                    );
                default:
                    throw new PartsError(USAGE);
            }
        }
        case "robots":
            return listRobots(agentSender(values.app));
        case "robot": {
            const [action, robot, first, second] = rest;
            if (!robot) throw new PartsError(USAGE);
            const send = agentSender(values.app);
            switch (action) {
                case "pull":
                    return pull(send, robot, {
                        app: values.app,
                        out: values.out ?? ".",
                        version: numberIfGiven(values.version),
                        isForced: values.force
                    });
                case "propose":
                    if (!first) throw new PartsError(USAGE);
                    if (!values.note) {
                        throw new PartsError(
                            "Say with --note what it's for, and what it gains and costs"
                        );
                    }
                    checkNote(values.note);
                    return propose(
                        send,
                        robot,
                        {
                            name: first,
                            description: values.note,
                            commentId: values.for
                        },
                        { app: values.app, out: values.out ?? "proposals" }
                    );
                case "proposals":
                    return listProposals(send, robot);
                case "versions":
                    return listVersions(send, robot);
                case "save":
                    if (!first) throw new PartsError(USAGE);
                    return saveVersion(send, robot, { name: first });
                case "restore":
                    return saveVersion(send, robot, {
                        from: versionNumber(first)
                    });
                case "rename":
                    if (!second) throw new PartsError(USAGE);
                    return renameVersion(
                        send,
                        robot,
                        versionNumber(first),
                        second
                    );
                case "delete-version":
                    return deleteVersion(send, robot, versionNumber(first));
                case "comments":
                    return robotComments(send, robot, {
                        out: values.out ?? PARTS_FOLDER,
                        next: numberIfGiven(values.next),
                        isShown: ({ status }) => values.all || status === "open"
                    });
                case "listen":
                    return listen(
                        (after) =>
                            lookAtRobot(send, robot, {
                                after,
                                out: values.out ?? PARTS_FOLDER
                            }),
                        {
                            ...values,
                            wait: (after, atMostMs) =>
                                waitForAsked(send, robot, after, atMostMs)
                        }
                    );
                case "diff":
                    return robotDiff(send, robot, {
                        from: numberIfGiven(values.from),
                        to: numberIfGiven(values.to)
                    });
                case "comment":
                    if (!first) throw new PartsError(USAGE);
                    return commentOnRobot(send, robot, {
                        text: first,
                        type: typeNamed(values.type),
                        detail: detailNamed(values.detail),
                        file: values.file,
                        parts: values.on?.split(",") ?? []
                    });
                case "reply":
                    if (!first || !second) throw new PartsError(USAGE);
                    return replyOnRobot(send, robot, first, {
                        text: second,
                        isResolved: values.resolve,
                        parts: values.on?.split(","),
                        options: optionsOf(values.option)
                    });
                case "work-on":
                    if (!first) throw new PartsError(USAGE);
                    return workOnRobotComment(send, robot, first, values.again);
                case "relink":
                    return relinkRobot(send, robot, rest.slice(2), {
                        file: values.file,
                        toFile: values.to
                    });
                default:
                    throw new PartsError(USAGE);
            }
        }
        case "assembly": {
            const [action, path, only, text] = rest;
            if (action === "guide") return guideNamed(path);
            if (action === "checks") {
                if (path === undefined) {
                    return listChecks(library.checks, process.cwd());
                }
                if (path !== "copy" || !only) throw new PartsError(USAGE);
                return copyCheck(library.checks, process.cwd(), {
                    check: only,
                    why: values.note
                });
            }
            if (!path) throw new PartsError(USAGE);
            checkView(values.view);
            await Promise.all([loadKernel(), loadSandbox()]);
            const isDrawn = !MEASURING.includes(action);
            const isExact = action === "export";
            const loader = new Loader(library, {
                isDrawn,
                isExact,
                cache: isExact ? undefined : cache?.()
            });
            if (action === "import") {
                return importStep(loader, library, path, {
                    out: values.out ?? ".",
                    units: unitsNamed(values.units),
                    isForced: values.force
                });
            }
            if (action === "view") {
                const { url } = await serveViewer(
                    loader,
                    path,
                    viewerPage(),
                    Number(values.port),
                    checkApart?.()
                );
                return { url, runsUntil: "stopped" };
            }
            if (action === "publish") {
                return publish(loader, path, {
                    app: values.app,
                    robot: values.robot,
                    key: process.env.FRCDESIGN_ASTER_KEY,
                    name: values.name,
                    note: values.note,
                    onto: numberIfGiven(values.onto),
                    about: values.about,
                    comments: values.for?.split(","),
                    isForced: values.force
                });
            }
            if (action === "fix") {
                return shortened(fix(loader, library, resolve(path)), {
                    isAll: values.all
                });
            }
            if (action === "sizes" && values.set !== undefined) {
                return setSize(loader, resolve(path), values.set);
            }
            if (action === "swaps") {
                return swaps(loader, library, path, {
                    isApplied: values.apply
                });
            }
            if (action === "swap") {
                if (!only || !text) throw new PartsError(USAGE);
                return swapFor(
                    loader,
                    path,
                    only,
                    partChosen(library, text, rest.slice(4)),
                    values.with
                );
            }
            if (action === "plate") {
                if (!only) throw new PartsError(USAGE);
                return drawPlate(loader, resolve(path), only, {
                    wall: sizeIfGiven(values.wall),
                    tubes: values.tube?.map(tubeFrom),
                    arcs: values.arc?.map(arcFrom),
                    lighten: values.lighten
                });
            }
            if (action === "joints") {
                return joints(loader, library, resolve(path), only, values);
            }
            if (action === "plugs") {
                return plugs(loader, library, resolve(path), only, values);
            }
            if (action === "shafts" && values.stack !== undefined) {
                const names = values.stack
                    .split(",")
                    .map((each) => each.trim());
                return stackShaft(loader, resolve(path), only, names);
            }
            if (action === "shafts" && values.fill) {
                return fillShaft(loader, resolve(path), only);
            }
            if (action === "hang") return hang(loader, resolve(path), values);
            if (action === "listen") {
                const look = lookAt(loader, resolve(path));
                return listen(
                    (after) => {
                        const asked = look(after);
                        return Promise.resolve(shownOf(asked, asked));
                    },
                    {
                        ...values,
                        wait: (_, atMostMs) =>
                            sleep(Math.min(LOCAL_POLL_MS, atMostMs))
                    }
                );
            }
            const assembly = loader.load(path);
            switch (action) {
                case "check": {
                    const comments = commentsIn(assembly, resolve(path));
                    const on = values.on?.split(",");
                    checkParts(assembly, on ?? []);
                    return {
                        ...shortened(check(assembly), {
                            on,
                            isAll: values.all
                        }),
                        openComments: comments.filter(
                            ({ status }) => status === "open"
                        ).length,
                        needReply: comments.filter(needsReply).length
                    };
                }
                case "sizes":
                    return listSizes(assembly);
                case "wiring":
                    return wiringReport(assembly, values.on?.split(","));
                case "drives":
                    return drives(assembly);
                case "ratio":
                    return ratios(assembly, library, only, values);
                case "sweep":
                    return sweep(assembly);
                case "path":
                    return paths(assembly);
                case "gearing":
                    return gearingIn(assembly, loader.operations);
                case "shafts":
                    return shaftLayouts(assembly, only);
                case "energy-chains":
                    return findEnergyChains(assembly, values.on);
                case "query":
                    if (!only) throw new PartsError(USAGE);
                    return query(assembly, only);
                case "near":
                    if (!only) throw new PartsError(USAGE);
                    return nearPart(assembly, only);
                case "bom":
                    return billOfMaterials(assembly);
                case "export":
                    return exportStep(assembly, path, {
                        pose: values.pose,
                        out: values.out ?? PARTS_FOLDER
                    });
                case "comments": {
                    const all = commentsIn(assembly, resolve(path));
                    return shownOf(
                        all,
                        all.filter(
                            ({ status }) => values.all || status === "open"
                        )
                    );
                }
                case "comment": {
                    if (!only) throw new PartsError(USAGE);
                    const parts = values.on?.split(",") ?? [];
                    checkParts(assembly, parts);
                    return addComment(
                        resolve(path),
                        {
                            text: only,
                            type: typeNamed(values.type),
                            detail: detailNamed(values.detail),
                            parts
                        },
                        "ai"
                    );
                }
                case "reply": {
                    if (!only || !text) throw new PartsError(USAGE);
                    // One on an assembly inside this one is kept with that
                    const on = commentsIn(assembly, resolve(path)).find(
                        ({ id }) => id === only
                    );
                    const file = on?.path ?? resolve(path);
                    const parts = values.on
                        ?.split(",")
                        .map((name) =>
                            on && name.startsWith(on.folder)
                                ? name.slice(on.folder.length)
                                : name
                        );
                    if (parts) checkParts(loader.load(file), parts);
                    return replyTo(
                        file,
                        only,
                        {
                            text,
                            status: values.resolve ? "resolved" : undefined,
                            parts,
                            options: optionsOf(values.option)
                        },
                        "ai"
                    );
                }
                case "work-on": {
                    if (!only) throw new PartsError(USAGE);
                    const on = commentsIn(assembly, resolve(path)).find(
                        ({ id }) => id === only
                    );
                    return workOn(
                        on?.path ?? resolve(path),
                        only,
                        values.again
                    );
                }
                case "relink": {
                    const renamed = renamesFrom(rest.slice(2));
                    return {
                        relinked: relinkComments(
                            assembly,
                            resolve(path),
                            renamed
                        )
                    };
                }
                case "show": {
                    const shown = describe(assembly, values.pose, only);
                    const folder = resolve(values.out ?? PARTS_FOLDER);
                    const picture = join(
                        folder,
                        `${basename(path, ".assembly.json")}-${values.pose}-${values.view}.png`
                    );
                    mkdirSync(folder, { recursive: true });
                    writeFileSync(
                        picture,
                        pictureOf(posedMesh(assembly, values.pose), values.view)
                    );
                    return { ...shown, picture };
                }
                default:
                    throw new PartsError(USAGE);
            }
        }
        default:
            throw new PartsError(USAGE);
    }
}

/** A part by its id and choices, or by its part number. */
function partChosen(
    library: PartLibrary,
    target: string,
    choices: readonly string[]
): { part: string; choices: Row } {
    if (target in library.parts) {
        return { part: target, choices: parseChoices(choices) };
    }
    if (choices.length) findPart(library, target);
    return byPartNumber(library, target);
}

/** An assembly's comments as a command answers them, with where their pictures are. */
function shownOf(
    all: ReturnType<typeof commentsIn>,
    shown: ReturnType<typeof commentsIn>
) {
    const answer = answerOf(all, shown);
    return {
        ...answer,
        comments: answer.comments.map((comment) => {
            const { path, id, type, detail, status, needsReply } = comment;
            const { parts, drawnOn, pose, moved, messages, isWorking } =
                comment;
            const { gone } = comment;
            return {
                id,
                file: path,
                type,
                detail,
                status,
                needsReply,
                isWorking,
                parts,
                gone,
                drawnOn,
                tagged: taggedOf(comment),
                pose,
                moved,
                picture: picturePath(path, id),
                messages
            };
        })
    };
}

function parse(argv: readonly string[]) {
    try {
        return parseArgs({
            args: [...argv],
            allowPositionals: true,
            options: {
                ftc: { type: "boolean", default: false },
                vendor: { type: "string" },
                limit: { type: "string", default: "10" },
                out: { type: "string" },
                view: { type: "string", default: "iso" },
                pose: { type: "string", default: "start" },
                port: { type: "string", default: "4310" },
                units: { type: "string", default: "in" },
                app: { type: "string", default: "https://app.frcdesign.org" },
                library: { type: "string", default: "frc" },
                robot: { type: "string" },
                file: { type: "string" },
                on: { type: "string" },
                name: { type: "string" },
                version: { type: "string" },
                force: { type: "boolean", default: false },
                again: { type: "boolean", default: false },
                ratio: { type: "string" },
                seconds: { type: "string" },
                amps: { type: "string" },
                motor: { type: "string" },
                count: { type: "string" },
                apart: { type: "string" },
                hold: { type: "string" },
                size: { type: "string" },
                head: { type: "string" },
                end: { type: "string" },
                hook: { type: "string" },
                reach: { type: "string" },
                by: { type: "string" },
                weight: { type: "string" },
                fill: { type: "boolean", default: false },
                set: { type: "string" },
                stack: { type: "string" },
                type: { type: "string" },
                detail: { type: "string" },
                for: { type: "string" },
                onto: { type: "string" },
                about: { type: "string" },
                option: { type: "string", multiple: true },
                wall: { type: "string" },
                arc: { type: "string", multiple: true },
                tube: { type: "string", multiple: true },
                with: { type: "string", multiple: true },
                lighten: { type: "boolean", default: false },
                note: { type: "string" },
                team: { type: "string" },
                url: { type: "string" },
                text: { type: "string" },
                after: { type: "string" },
                wait: { type: "boolean", default: false },
                minutes: { type: "string", default: "60" },
                next: { type: "string" },
                from: { type: "string" },
                to: { type: "string" },
                apply: { type: "boolean", default: false },
                all: { type: "boolean", default: false },
                resolve: { type: "boolean", default: false }
            }
        });
    } catch (error) {
        throw new PartsError(`${(error as Error).message}\n\n${USAGE}`);
    }
}

/** Runs a command, printing its answer, and returns the exit code. */
export async function main(
    argv: readonly string[],
    load: () => Installed
): Promise<number> {
    try {
        console.log(format(await command(argv, load())));
        return 0;
    } catch (error) {
        const isTheirs =
            error instanceof PartsError ||
            error instanceof RenderError ||
            error instanceof ConfigureError;
        console.error(isTheirs ? error.message : error);
        return 1;
    }
}
