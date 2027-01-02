/**
 * The `fs` command: keeps the FeatureScripts in this repo in sync with the backend document, and releases
 * FeatureScripts and part sets to their frontend documents (or, to try them out, to a library).
 *
 * The repo is the source of truth, so `fs push` is the everyday command. `fs pull` and `fs sync` exist for the
 * occasional edit made directly in Onshape. Images (for icons) are synced with image tabs the same way (see
 * images.ts). The documents are named in fs.toml's [documents] (see config.ts).
 */

import * as fs from "node:fs";
import * as readline from "node:readline/promises";
import { pathToFileURL } from "node:url";
import { config as loadDotenv } from "dotenv";
import {
    BranchError,
    DOCUMENT_VARIABLE,
    baseline,
    branchDocument, checkBackendBranch,
    checkHard,
    checkMainBranch,
    checkPublishBranch,
    checkSyncedWithOrigin
} from "./branches.ts";
import { CONFIG_FILE, type Config, ConfigError, type Document, type PartSet, Role, loadConfig } from "./config.ts";
import { MANIFEST_TAB } from "./frontend.ts";
import { commitAll, commitPaths, fetch, fileAt, hasRef, headCommit, isClean } from "./git.ts";
import { Image, Images } from "./images.ts";
import { splitRecord, stripRecord } from "./push-record.ts";
import { App, APPS, PostError, RECORDS_FOLDER, parseApp, postCalls, postRecord, tokenVariable, writeRecord, writeRecords } from "./records.ts";
import type { ReleaseRecord } from "./release-record.ts";
import { OnshapeRemote, type Remote, type Version, fileNameFor, isLocal } from "./remote.ts";
import { relativePaths, renamePathImports, renameStudioFiles, renamed } from "./renames.ts";
import { State, StudioState, countIdImports, loadImageFiles, loadStudioFiles, stateLock, toPathImports } from "./state.ts";
import { StdMetadata, pullFromMirror, pullFromOnshape } from "./std.ts";
import { VERSION_TYPES, featureNameFor, latestRelease } from "./versions.ts";
import {
    HINTS,
    PULLABLE,
    PUSHABLE,
    Status,
    Studio,
    UsageError,
    Workspace,
    applyToFiles,
    duplicateFileNames,
    select,
    updateStdVersion
} from "./workspace.ts";
import type { Module, Project } from "../lsp/project.ts";
import { ApiError, type KeyApi, KeyError, makeKeyApi } from "../onshape-api/api.ts";
import { InstancePath, InstanceType, pathToUrl, urlToElementPath } from "../onshape-api/paths.ts";
import { type Namespace, ArgumentParser, ParserExit } from "../util/argparse.ts";
import { nodeFiles } from "../util/node-files.ts";
import {
    cwd,
    displayPath,
    exists,
    isDir,
    isFile,
    mkdirs,
    readText,
    resolve,
    rglob,
    unlink,
    writeBytes,
    writeText
} from "../util/node-io.ts";
import { basename, dirname, isInside, join, relativeTo, stem, withSuffix } from "../util/path.ts";
import { splitlinesKeepends, unifiedDiff } from "../util/sequence-matcher.ts";
import { jsonDumps, partition, removeSuffix } from "../util/text.ts";

type Args = Namespace;
type Item = Studio | Image;

// Released tabs are never deleted or recreated (see `loadReleased`)
const RELEASED_HINTS: Partial<Record<Status, string>> = {
    [Status.DELETED_LOCALLY]: "restore the file, or fs deprecate it",
    [Status.DELETE_CONFLICT]: "fs pull --force restores the file, or fs deprecate it",
    [Status.DELETED_IN_ONSHAPE]: "restore the tab from the document's history"
};
const CONFLICT = "changed both locally and in Onshape; see `fs diff`, then `fs pull --force` or `fs push --force`";
const DELETE_CONFLICT =
    "was deleted locally but changed in Onshape; `fs push --force` deletes the tab, or `fs pull --force` restores the file";

/** Where `fs` asks its questions: the terminal, or a stand-in in tests. */
export const terminal = {
    isatty: (): boolean => Boolean(process.stdin.isTTY),
    async input(prompt: string): Promise<string> {
        const reader = readline.createInterface({ input: process.stdin, output: process.stdout });
        try {
            return await reader.question(prompt);
        } finally {
            reader.close();
        }
    }
};

function print(text = ""): void {
    console.log(text);
}

function printError(text: string): void {
    console.error(text);
}

export function makeParser(): ArgumentParser {
    const parser = new ArgumentParser(
        "fs",
        "Push the FeatureScripts in this repo to the backend document in Onshape, pull changes made in " +
            "Onshape, build part sets, and release FeatureScripts and part sets to their frontend documents (or to a library)."
    );
    parser.addArgument("-l", "--log", { action: "store_true", help: "log Onshape API requests" });
    // No default: pushing changes Onshape, so it's only ever asked for by name (a mistyped command is an error)
    const commands = parser.addSubparsers("command", "command");

    const command = (name: string, help: string, targets = true): ArgumentParser => {
        const subparser = commands.addParser(name, help, help + ".");
        if (targets) {
            subparser.addArgument("targets", {
                nargs: "*",
                metavar: "target",
                help: ".fs files, images, folders, or Feature Studio or image names (default: everything)"
            });
        }
        return subparser;
    };
    const dryRun = (subparser: ArgumentParser): void => {
        subparser.addArgument("-n", "--dry-run", { action: "store_true", help: "show what would happen without changing anything" });
    };
    const yesToDeletes = (subparser: ArgumentParser): void => {
        subparser.addArgument("-y", "--yes", {
            action: "store_true",
            help: "don't ask to confirm deleting tabs whose files were deleted"
        });
    };

    const push = command("push", "push local changes to Onshape, deleting the tabs of deleted files");
    push.addArgument("-f", "--force", { action: "store_true", help: "overwrite changes made in Onshape" });
    push.addArgument("--no-commit", {
        action: "store_true",
        help: "don't commit what was pushed, with fs-studios.json, to git"
    });
    push.addArgument("--to", {
        metavar: "DOC",
        help:
            "push the targets (FeatureScripts), and every studio and image they import, to another backend document in " +
            "[documents] in fs.toml instead, to try them there: tabs are matched by name, and nothing local changes or is committed"
    });
    dryRun(push);
    yesToDeletes(push);

    const pull = command("pull", "pull changes made in Onshape into the repo");
    pull.addArgument("-f", "--force", { action: "store_true", help: "overwrite local changes" });
    dryRun(pull);

    const sync = command("sync", "push local changes and pull Onshape changes, skipping conflicts");
    dryRun(sync);
    yesToDeletes(sync);

    command("status", "show how the repo differs from Onshape").addArgument("-a", "--all", {
        action: "store_true",
        help: "also list studios which are in sync"
    });
    command("diff", "show differences between Onshape and the repo");
    const strings = command(
        "strings",
        "list the strings a FeatureScript shows users (names, descriptions, errors, ...), with those of what it imports",
        false
    );
    strings.addArgument("script", { help: "the .fs file or Feature Studio name, e.g. robotShaft" });
    const changes = command(
        "changes",
        "show what changed in a FeatureScript, and the Feature Studios it imports, since its last release",
        false
    );
    changes.addArgument("script", { help: "the .fs file or Feature Studio name, e.g. robotShaft" });
    changes.addArgument("--stat", { action: "store_true", help: "only list the files which changed, with how many lines did" });
    const updateStd = command("update-std", "update FeatureScript versions and std imports to the std version in std/");
    updateStd.addArgument("--latest", {
        action: "store_true",
        help: "use the latest std version in Onshape instead (1 API call)"
    });
    updateStd.addArgument("-p", "--push", { action: "store_true", help: "push to Onshape after updating" });

    const pullStd = command(
        "pull-std",
        "update std/ to the latest Onshape std library, and the language server's index of it",
        false
    );
    pullStd.addArgument("--from-onshape", {
        action: "store_true",
        help: "download changed files from Onshape (1 API call each) instead of the GitHub mirror"
    });
    pullStd.addArgument("-y", "--yes", { action: "store_true", help: "don't ask to confirm API usage" });
    dryRun(pullStd);

    const check = command(
        "check",
        "check FeatureScripts for syntax errors, undefined names, unused or unknown imports, and wording (no API calls)"
    );
    check.addArgument("--wording", {
        action: "store_true",
        help: "list the strings whose wording is worth reviewing, which don't fail the check"
    });
    check.addArgument("--fix", {
        action: "store_true",
        help:
            "fix what has one right answer: strings files, misspelled annotation keys, unused imports, imports of what one file exports, " +
            'and editing logic not setting a "Set By" parameter'
    });
    const format = command(
        "format",
        "format FeatureScripts like std (indentation and spacing; not generated .gen.fs files) (no API calls)"
    );
    format.addArgument("--check", {
        action: "store_true",
        help: "list the files formatting would change, without changing them"
    });
    const evalCommand = command(
        "eval",
        "evaluate a FeatureScript expression locally, with the evaluator the FeatureScript tests use (no API calls)",
        false
    );
    evalCommand.addArgument("expression", { help: 'e.g. "getSprocketRadius(0.25 * inch, 16) / inch"' });
    evalCommand.addArgument("-m", "--module", {
        default: "onshape/std/common.fs",
        help: "the file whose names (exported or not) the expression can use, e.g. chain/robotChain.fs (default: std)"
    });
    const table = command(
        "table",
        "show lookup tables as flat rows, one per option path, with their values, as the evaluator builds them (no API calls)"
    );
    table.addArgument("--name", {
        action: "append",
        default: [],
        help: "only tables whose names contain this; can be repeated"
    });
    const tableOutput = table.addMutuallyExclusiveGroup();
    tableOutput.addArgument("--md", { action: "store_true", help: "print Markdown tables" });
    tableOutput.addArgument("--html", { metavar: "FILE", help: "write one HTML page of them all, with a filter" });
    command("deps", "show what FeatureScripts import, and what imports them (no API calls)");
    const unused = command(
        "unused",
        "list exported functions, constants, etc. which nothing uses, or only their own file does (no API calls)"
    );
    unused.addArgument("--local", {
        action: "store_true",
        help: "also list exports only used in their own file (which needn't be exported)"
    });
    const refs = command("refs", "find where a function, constant, enum, etc. is defined and used (no API calls)", false);
    refs.addArgument("name", { help: "the name to look up, e.g. cleanup" });

    const doc = command(
        "doc",
        "show a function's, constant's, enum's, etc. signature and documentation, as the editor's hover does: the " +
            "project's or std's (no API calls)",
        false
    );
    doc.addArgument("name", { help: "e.g. opExtrude, or a function in the project" });

    const rename = command(
        "rename",
        "rename a function, constant, enum, etc. and every use of it, across the FeatureScripts (no API calls)",
        false
    );
    rename.addArgument("name", { help: "what it's called, e.g. cleanup" });
    rename.addArgument("new_name", { help: "what to call it" });
    rename.addArgument("--file", { help: "the file declaring it, when more than one file declares the name" });
    dryRun(rename);

    const mv = command(
        "mv",
        "rename or move a file or folder in the code folder, keeping it synced with its Feature Studios and updating imports of it by path (no API calls)",
        false
    );
    mv.addArgument("source", { help: "the file or folder to move (or that was moved, if it's already gone)" });
    mv.addArgument("destination", { help: "where to move it, or an existing folder to move it into" });

    dryRun(
        command(
            "paths",
            "rewrite imports of tabs by element id as imports by path, from fs-studios.json (no API calls)",
            false
        )
    );

    const ui = command(
        "ui",
        "render a feature's dialog (roughly as Onshape shows it) to a PNG, with headless Chromium (no API calls)",
        false
    );
    ui.addArgument("file", { help: "the .fs file defining the feature" });
    ui.addArgument("--feature", { help: "the feature to render, if the file defines several" });
    ui.addArgument("--set", {
        action: "append",
        default: [],
        metavar: "NAME=VALUE",
        help:
            "set a parameter, e.g. placement=POINT, transform=true, or (for lookup tables) " +
            "'frcNutStrip=REV > 3/8 in. > #10-32', or (for arrays) how many items to show; can be repeated"
    });
    ui.addArgument("-o", "--output", {
        help: "the PNG to write (default: <feature>.png), or - to print the dialog's HTML instead"
    });
    ui.addArgument("--html", { action: "store_true", help: "also write the dialog's HTML next to the PNG" });
    ui.addArgument("--theme", { choices: ["dark", "light"], default: "dark", help: "Onshape's theme (default: dark)" });

    const audit = command(
        "audit",
        "write one page to audit a feature: its dialog, which works (any combination of choices), its writeup, and its problems (no API calls)",
        false
    );
    audit.addArgument("file", { help: "the .fs file defining the feature" });
    audit.addArgument("--feature", { help: "the feature, if the file defines several" });
    audit.addArgument("-o", "--output", { help: "the HTML to write (default: .fs-audit/<feature>.html)" });
    audit.addArgument("--theme", {
        choices: ["dark", "light"],
        default: "dark",
        help: "the dialog's Onshape theme (default: dark)"
    });
    audit.addArgument("--set", {
        action: "append",
        metavar: "NAME=VALUE",
        help: "open its dialog with a parameter set, as fs ui takes it; or, for a part set, build the configuration with an input's option, by their ids"
    });
    audit.addArgument("--open", {
        action: "store_true",
        help: "also show it in VS Code's feature preview, when run inside VS Code"
    });
    audit.addArgument("--artifact", {
        action: "store_true",
        help: "write it as a claude.ai Artifact's page, to publish: without the document around it, in the viewer's theme"
    });

    const render = command(
        "render",
        "build part sets' configurations offline, on brepkit, and write a PNG, metadata and STEP of each, and a page showing them in 3D (no API calls)",
        false
    );
    render.addArgument("targets", {
        nargs: "*",
        metavar: "target",
        help: "a part set or studio, like bearings/bearing (every part set, with --all or --check-all)"
    });
    render.addArgument("--set", { action: "append", default: [], metavar: "INPUT=OPTION", help: "choose a configuration option; may be repeated" });
    render.addArgument("--each", {
        action: "append",
        default: [],
        metavar: "INPUT",
        help: "render every option of an input offered with the other choices, like --each length; may be repeated"
    });
    render.addArgument("--all", {
        action: "store_true",
        help: "write every configuration as a catalog: FRCDesignApp's two thumbnail sizes, STEP, metadata and index.json"
    });
    render.addArgument("--check-all", { action: "store_true", help: "build every configuration and report those that fail, writing nothing" });
    render.addArgument("--step", { action: "store_true", help: "also write a STEP file of each" });
    render.addArgument("--view", { default: "iso", help: "the view to draw from: iso, front, back, right, left, top, bottom, or under" });
    render.addArgument("--size", { type: "int", default: 640, help: "the PNG's width and height, in pixels" });
    render.addArgument("--limit", { type: "int", default: 60, help: "maximum configurations for a render that isn't a catalog" });
    render.addArgument("-o", "--output", { help: "output folder (default: .fs-render/<target>)" });
    render.addArgument("--artifact", { action: "store_true", help: "write the page as a claude.ai Artifact's, its data in parts.json beside it" });
    render.addArgument("--no-page", { action: "store_true", help: "don't write the 3D page" });
    render.addArgument("--title", { help: "the page's title" });

    const run = command(
        "run",
        "run a feature offline, on brepkit, as someone adding it would, and write a PNG and metadata of what it makes, and a page showing it in 3D (no API calls)",
        false
    );
    run.addArgument("file", { help: "the .fs file defining the feature" });
    run.addArgument("--feature", { help: "the feature to run, if the file defines several" });
    run.addArgument("--set", {
        action: "append",
        default: [],
        metavar: "NAME=VALUE",
        help:
            "choose a parameter's value, as fs ui does, e.g. length='10 in', or (for selections) a FeatureScript query; " +
            "its editing logic runs after each, in order; can be repeated"
    });
    run.addArgument("--scene", {
        metavar: "FILE",
        help: "a .fs file exporting scene(context, id), which builds what the feature goes with and returns a map of its selections"
    });
    run.addArgument("--step", { action: "store_true", help: "also write a STEP file" });
    run.addArgument("--view", { default: "iso", help: "the view to draw from: iso, front, back, right, left, top, bottom, or under" });
    run.addArgument("--size", { type: "int", default: 640, help: "the PNG's width and height, in pixels" });
    run.addArgument("-o", "--output", { help: "output folder (default: .fs-render/<feature>)" });
    run.addArgument("--live", { action: "store_true", help: "also serve the page on this computer, where dragging a manipulator runs the feature again" });
    run.addArgument("--port", { type: "int", help: "the port --live serves on (default: any free one)" });

    const tabs = command(
        "tabs",
        "list tabs in Onshape and files which aren't paired, or whose names differ, to match them up by hand (an " +
            "anonymous listing, which costs nothing)"
    );
    tabs.addArgument("-a", "--all", { action: "store_true", help: "also list tabs paired with files of the same name" });
    tabs.addArgument("--rename", {
        action: "store_true",
        help: "rename tabs to match their files, except released ones (1 API call each, and an anonymous one)"
    });
    tabs.addArgument("-y", "--yes", { action: "store_true", help: "don't ask to confirm renaming" });
    dryRun(tabs);

    const link = command(
        "link",
        "sync a file with a tab, e.g. one fs paired with the wrong file, or a file renamed outside fs (an anonymous " +
            "listing)",
        false
    );
    link.addArgument("file", { help: "the .fs file (it needn't exist yet; `fs pull` writes it)" });
    link.addArgument("tab", { help: "the tab's name or element id" });

    const unlink = command(
        "unlink",
        "stop syncing files with their tabs, which are left alone in Onshape (no API calls)",
        false
    );
    unlink.addArgument("files", { nargs: "+", metavar: "file", help: ".fs files or Feature Studio names" });

    const markReleased = command(
        "mark-released",
        "list, mark, or unmark released FeatureScripts, whose tabs fs never deletes, recreates, or renames; " +
            "`fs release` marks what it releases (no API calls)",
        false
    );
    markReleased.addArgument("files", {
        nargs: "*",
        metavar: "file",
        help: ".fs files or Feature Studio names to mark released (default: list them)"
    });
    markReleased.addArgument("--remove", { action: "store_true", help: "unmark them instead" });

    const cots = command(
        "cots",
        "rank COTS parts by how often teams use them, from FRCDesign's libraries, or show one part's configuration usage and part numbers (no Onshape API calls)",
        false
    );
    cots.addArgument("query", {
        nargs: "?",
        default: "",
        help: "a regular expression matching parts' names or groups, e.g. 'hex shaft'"
    });
    cots.addArgument("--library", {
        default: "frc",
        help: "frc, config, or mkcad (FRCDesign's FRC, ConfigLib, and MKCad libraries)"
    });
    cots.addArgument("--days", { type: "int", default: 365, help: "how many days of usage to count (default: 365)" });
    cots.addArgument("--limit", { type: "int", default: 40, help: "how many parts to list (default: 40)" });
    cots.addArgument("--details", {
        action: "store_true",
        help: "also show each part's configuration usage and part numbers"
    });

    dryRun(
        command(
            "libraries",
            "list FRCDesignLib's and ConfigLib's groups in fs.toml, as the documents part sets release into (no Onshape API calls)",
            false
        )
    );

    const stores = command(
        "stores",
        "sync vendors' storefronts (Shopify's products.json, BigCommerce's product pages) to featurescripts/stores, or search them offline (no Onshape API calls)",
        false
    );
    stores.addArgument("action", { choices: ["sync", "search"], help: "sync, or search" });
    stores.addArgument("words", {
        nargs: "*",
        metavar: "word",
        help: "sync: the vendors to sync (default: every store); search: words every match's title or SKU has"
    });
    stores.addArgument("--vendor", { action: "append", help: "search: only this vendor's store (repeatable)" });
    stores.addArgument("--descriptions", { action: "store_true", help: "search: match descriptions too" });
    stores.addArgument("--limit", { type: "int", default: 40, help: "search: how many products to list (default: 40)" });
    stores.addArgument("--full", {
        action: "store_true",
        help: "sync: fetch every BigCommerce product page again, not just new ones"
    });

    command(
        "fsdoc",
        "copy Onshape's FeatureScript guide (cad.onshape.com/FsDoc: the guide, language reference, and tutorials) to docs/featurescripts/fsdoc as Markdown (no Onshape API calls)",
        false
    );

    const step = command(
        "step",
        "trim a vendor's STEP file of an extrusion or tube down to the cross section it's read for (see fs/src/cli/step.ts), to keep in the repo",
        false
    );
    step.addArgument("file", { help: "the STEP file" });
    step.addArgument("output", { help: "where to save the trimmed file (may be the same file)" });
    step.addArgument("--z", {
        type: "float",
        help: "the height (in inches) of the face perpendicular to Z to keep (default: the highest)"
    });

    const icons = command(
        "icons",
        "save a picture of icons side by side, big and as Onshape shows them, on light and dark (no API calls)",
        false
    );
    icons.addArgument("icons", { nargs: "+", help: "the icons' .svg files (e.g. fs/onshape_icons/feature/rib.svg)" });
    icons.addArgument("-o", "--output", { default: "icons.png", help: "where to save the picture (default: icons.png)" });

    const gen = command(
        "gen",
        "regenerate the .gen.fs files (lookup tables, sketch profiles) and icons from their TypeScript definitions (no API calls)",
        false
    );
    dryRun(gen);

    const bumps = (subparser: ArgumentParser, help: string): void => {
        const group = subparser.addMutuallyExclusiveGroup();
        for (const versionType of VERSION_TYPES) {
            group.addArgument(`--${versionType}`, {
                dest: "bump",
                action: "store_const",
                const: versionType,
                default: undefined,
                help: help.replace("{}", versionType)
            });
        }
    };

    const release = command(
        "release",
        "release a FeatureScript, or a part set with its Part Studios, to its frontend document (on main only): push " +
            "what it releases over Onshape's, version the backend, and point the document at that version. A soft release, the default, leaves the " +
            "frontend unversioned (`fs publish` versions it later); a hard one (--hard) versions it too",
        false
    );
    release.addArgument("name", {
        help: "a FeatureScript, by name or file (robotFrame), or a part set in [parts] in fs.toml (fasteners)"
    });
    bumps(release, "release a new {} version");
    release.addArgument("-d", "--description", { default: "", help: "a brief, internal-only description of the changes" });
    release.addArgument("--hard", {
        action: "store_true",
        help:
            "a hard release: also create the version in the frontend document, which people's documents update to " +
            "(not a FeatureScript's first release, whose examples need making)"
    });
    release.addArgument("-y", "--yes", { action: "store_true", help: "don't ask to confirm" });
    dryRun(release);

    const deprecate = command(
        "deprecate",
        "retire a released FeatureScript without breaking documents using it: rename it DEPRECATED, point its frontend studio at a last version, then delete it from the backend",
        false
    );
    deprecate.addArgument("script", { help: "the .fs file or Feature Studio name, e.g. robotFrame" });
    deprecate.addArgument("-d", "--description", { default: "", help: "a brief, internal-only description of why" });
    deprecate.addArgument("--hard", {
        action: "store_true",
        help: "also create the version in the frontend document, as a hard release does"
    });
    deprecate.addArgument("--keep-backend", {
        action: "store_true",
        help: "keep its tab in the backend document (and its file), e.g. if something still imports it"
    });
    deprecate.addArgument("-y", "--yes", { action: "store_true", help: "don't ask to confirm" });
    dryRun(deprecate);

    const publish = command(
        "publish",
        "publish soft releases, of FeatureScripts and part sets: create the release versions the backend document " +
            "has but their frontend documents don't, as hard releases would have",
        false
    );
    publish.addArgument("names", {
        nargs: "*",
        metavar: "name",
        help:
            'only these: FeatureScripts, by script (robotFrame) or feature name ("Robot frame"), or part sets ' +
            "(fasteners); default all"
    });
    publish.addArgument("-y", "--yes", { action: "store_true", help: "don't ask to confirm" });
    dryRun(publish);

    const post = command(
        "post",
        "make a FeatureScript's or part set's release record again, from its latest release's version, write it to " +
            ".fs-releases/, and post it to the app with RELEASE_TOKEN_<APP> (a few API calls, and 2 per Part Studio)",
        false
    );
    post.addArgument("name", {
        nargs: "?",
        help: "a FeatureScript, by name or file (robotFrame), or a part set in [parts] in fs.toml (fasteners)"
    });
    post.addArgument("--all", {
        action: "store_true",
        help: "every FeatureScript and part set the app has a release of, deprecated ones too"
    });
    post.addArgument("--to", {
        metavar: "APP",
        help: "staging, whose records point at the backend's versions, or production, at the frontends'"
    });

    const build = command(
        "build",
        "build a part set's Part Studios (see [parts] in fs.toml) as `<Part> (TEST)` in the backend document, from its " +
            "FeatureScript as pushed, to try a change (4-5 API calls each)",
        false
    );
    build.addArgument("part_set", { help: "the part set's name in [parts] in fs.toml, e.g. fasteners" });
    build.addArgument("--to", {
        metavar: "DOC",
        help:
            "build in another backend document in [documents] in fs.toml instead, pushing its FeatureScript there first " +
            "(as `fs push --to`)"
    });
    build.addArgument("--diagnose", {
        action: "store_true",
        help:
            "find which part of the set's configurations Onshape refuses instead, writing each in stages to a scratch " +
            "`<Part> (DIAGNOSE)` Part Studio (a call per stage, about 10 for a screw)"
    });
    build.addArgument("-y", "--yes", { action: "store_true", help: "don't ask to confirm" });

    const configuration = command(
        "configuration",
        "print a Part Studio's configuration as Onshape stores it, as JSON (1 API call): one made in Onshape shows what " +
            "a build should write",
        false
    );
    configuration.addArgument("url", { help: "the Part Studio's url" });

    const features = command(
        "features",
        "print a Part Studio's features as Onshape stores them, as JSON (1 API call): one inserted in Onshape shows the " +
            "namespaces a build should name its feature and enums by",
        false
    );
    features.addArgument("url", { help: "the Part Studio's url" });

    const releases = command(
        "releases",
        "list and check the releases pending in releases/ (no API calls); with --run, make them, on main once it's " +
            "what origin has: each as `fs release` would, then delete its file and commit what it recorded",
        false
    );
    releases.addArgument("--run", { action: "store_true", help: "make the pending releases" });
    dryRun(releases);
    return parser;
}

export function parseArgs(argv: string[]): Args {
    return makeParser().parseArgs(argv);
}

// Errors `main` reports as a usage error, by class name (some are defined by modules loaded only when needed)
const USAGE_ERRORS = new Set(["ConfigError", "UsageError", "GenerateError", "UiError", "BranchError", "RenderError"]);

function isUsageError(error: unknown): error is Error {
    if (error instanceof ConfigError || error instanceof UsageError || error instanceof BranchError) return true;
    for (let prototype = Object.getPrototypeOf(error); prototype; prototype = Object.getPrototypeOf(prototype)) {
        if (USAGE_ERRORS.has(prototype.constructor?.name)) return true;
    }
    return false;
}

/**
 * Runs `fs` with `argv`, answering its exit status.
 *
 * @param remote Stands in for Onshape, reaching every document (in tests); null to reach each with its keys.
 */
export async function main(argv: string[] = process.argv.slice(2), remote: Remote | null = null): Promise<number> {
    let args: Args;
    try {
        args = parseArgs(argv);
    } catch (error) {
        if (!(error instanceof ParserExit)) throw error;
        (error.stream === "stdout" ? process.stdout : process.stderr).write(error.output);
        return error.status;
    }
    const command = args.command as string;
    try {
        const config = loadConfig(nodeFiles, cwd());
        if (command in OFFLINE_COMMANDS && !STATE_COMMANDS.has(command) && !online(args)) {
            return await OFFLINE_COMMANDS[command]!(config, args);
        }
        const writesDocument = command === "push" || command === "build";
        const toBranchDocument = writesDocument && (args.to === null || args.to === undefined);
        if (writesDocument && !toBranchDocument && config.findDocument(args.to, Role.BACKEND).equals(config.backendDocument)) {
            checkBackendBranch(config);
        }
        const contributed = toBranchDocument ? contributorDocument(config) : null;
        if (contributed !== null && command === "push") {
            if (!args.targets.length) args.targets = changedStudios(config);
            if (!args.targets.length) {
                print("This branch changed no FeatureScripts.");
                return 0;
            }
            return await pushTo(config, args, remote ?? onshapeRemote(args.log, contributed), contributed);
        }
        if (contributed !== null) args.branch_document = contributed;
        if (command === "push" && args.to !== null && args.to !== undefined) {
            const document = config.findDocument(args.to, Role.BACKEND);
            if (!document.equals(config.backendDocument)) {
                // Changes nothing local, nor the backend, so needs neither its keys nor the state's lock
                return await pushTo(config, args, remote ?? onshapeRemote(args.log, document), document);
            }
        }
        // Commands which change the state hold its lock, so two at once don't lose each other's changes
        return await stateLock(config.studiosPath, async () => {
            if (command in OFFLINE_COMMANDS && !online(args)) return await OFFLINE_COMMANDS[command]!(config, args);
            if (MAIN_COMMANDS.has(command)) checkMainBranch(config);
            if (command === "publish") checkPublishBranch(config);
            const connect = remote !== null ? null : (document: Document) => onshapeRemote(args.log, document);
            const reach = remote ?? onshapeRemote(args.log, config.backendDocument);
            const state = State.load(config.statePath, config.studiosPath);
            try {
                return await COMMANDS[command]!(new Workspace(config, state, reach, true, connect), args);
            } finally {
                state.save();
            }
        });
    } catch (error) {
        if (isUsageError(error)) {
            printError(`fs: ${error.message}`);
            return 2;
        }
        if (error instanceof ApiError) {
            printError(`fs: Onshape request failed: ${error.message}`);
            return 1;
        }
        throw error;
    }
}

/** Whether an offline command was asked to call Onshape: `fs releases --run`. */
function online(args: Args): boolean {
    return Boolean(args.run);
}

// Commands which release to frontend documents, so run only on the main branch (see branches.ts). `fs release`
// checks for itself, since a release to a library runs on any branch, and `fs publish` runs on the publish branch.
const MAIN_COMMANDS = new Set(["deprecate", "releases"]);

/** The nearest `.env` at or above the working directory, as python-dotenv's `find_dotenv(usecwd=True)` finds it. */
function findDotenv(): string | null {
    let directory = cwd();
    for (;;) {
        const candidate = join(directory, ".env");
        if (isFile(candidate)) return candidate;
        const parent = dirname(directory);
        if (parent === directory) return null;
        directory = parent;
    }
}

/** `FS_DOCUMENT` from `.env`, which a push or build on a branch writes in place of the backend. */
function contributorDocument(config: Config): Document | null {
    const dotenv = findDotenv();
    if (dotenv !== null) loadDotenv({ path: dotenv, quiet: true });
    const document = branchDocument(config);
    if (document !== null) print(`Writing ${DOCUMENT_VARIABLE} (${document.url}), as this is a branch.`);
    return document;
}

/** The FeatureScripts this branch changed since its merge-base with the main branch, as push targets. */
function changedStudios(config: Config): string[] {
    return [...baseline(config).changed]
        .filter((path) => path.endsWith(".fs") && !isLocal(basename(path)))
        .map((path) => join(config.codeDir, path))
        .filter((path) => isFile(path))
        .sort();
}

/** Each `onshapeRemote`'s, to report what a command spent. */
const apis: KeyApi[] = [];

/** What a command's calls cost, by kind: `Onshape calls: 12 (10 GET featurestudios, 2 POST featurestudios)`. */
export function callReport(kinds: ReadonlyMap<string, number>): string {
    const total = [...kinds.values()].reduce((sum, count) => sum + count, 0);
    const listed = [...kinds].sort((a, b) => b[1] - a[1]).map(([kind, count]) => `${count} ${kind}`);
    return `Onshape calls: ${total}${total ? ` (${listed.join(", ")})` : ""}`;
}

/**
 * Prints what the command spent of the keys' allocation, adds it to a workflow run's summary, and sends it to staging,
 * whose alerts watch it, where there's a token to.
 */
async function reportCalls(command: string): Promise<void> {
    if (!apis.length) return;
    const kinds = new Map<string, number>();
    for (const { counted } of apis) for (const [kind, count] of counted) kinds.set(kind, (kinds.get(kind) ?? 0) + count);
    const report = callReport(kinds);
    print(report);
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) fs.appendFileSync(summary, `\`fs ${command}\`: ${report}\n\n`);
    if (!kinds.size || !process.env[tokenVariable(App.STAGING)]) return;
    try {
        await postCalls(loadConfig(nodeFiles, cwd()), command, kinds);
    } catch (error) {
        printError(`Couldn't send the calls to staging: ${error instanceof Error ? error.message : String(error)}`);
    }
}

/** Onshape, reaching a document: on its domain, with its own keys (every request signed) or the usual ones. */
export function onshapeRemote(log: boolean, document: Document): OnshapeRemote {
    if (log) process.env.API_LOGGING = "true";
    const dotenv = findDotenv();
    if (dotenv !== null) loadDotenv({ path: dotenv, quiet: true });
    try {
        const api =
            document.keys !== null
                ? makeKeyApi(process.env, { prefix: document.keys, baseUrl: document.baseUrl, anonymous: false })
                : makeKeyApi(process.env, { baseUrl: document.baseUrl });
        apis.push(api);
        return new OnshapeRemote(api);
    } catch (error) {
        // Missing API credentials
        if (error instanceof KeyError) throw new ConfigError(error.message);
        throw error;
    }
}

// Syncing

async function releasesCommand(config: Config, _args: Args): Promise<number> {
    const { pending, ReleaseFileError } = await import("./release-files.ts");
    let files;
    try {
        files = pending(nodeFiles, config);
    } catch (error) {
        if (error instanceof ReleaseFileError) throw new UsageError(error.message);
        throw error;
    }
    if (!files.length) print("No releases pending.");
    for (const file of files) {
        const kind = config.partSet(file.name) ? "part set" : "FeatureScript";
        const bump = file.bump || "first";
        print(`${relativeTo(file.path, config.root)}: ${kind} ${file.name}, ${bump} release`);
    }
    return 0;
}

async function runReleases(workspace: Workspace, args: Args): Promise<number> {
    const { pending, ReleaseFileError, RELEASES_FOLDER } = await import("./release-files.ts");
    const config = workspace.config;
    let files;
    try {
        files = pending(nodeFiles, config);
    } catch (error) {
        if (error instanceof ReleaseFileError) throw new UsageError(error.message);
        throw error;
    }
    if (!files.length) {
        print("No releases pending.");
        return 0;
    }
    if (!args.dry_run && !isClean(config.root)) {
        throw new UsageError("Commit or stash your changes first: each release is committed as it's made.");
    }
    checkSyncedWithOrigin(config, []);
    const versions = await workspace.remote.versions(workspace.instance);
    for (const file of files) {
        const made = versions.filter((version) => version.description.endsWith(file.marker)).map((version) => version.name);
        if (made.length) {
            throw new UsageError(
                `${basename(file.path)} already made ${made.join(", ")}, so it ran, whole or partway: check what it made in ` +
                    "Onshape, finish it by hand if need be, then delete the file."
            );
        }
    }
    for (const file of files) {
        print(`Running ${RELEASES_FOLDER}/${basename(file.path)}:`);
        await release(workspace, {
            name: file.name,
            bump: file.bump,
            description: file.described,
            hard: file.hard,
            yes: true,
            dry_run: args.dry_run,
            checked: true
        });
        if (!args.dry_run) {
            unlink(file.path);
            // A release marks what it released in fs-studios.json
            workspace.state.save();
            commitAll(config.root, `Release ${file.name} (${RELEASES_FOLDER}/${basename(file.path)})`);
        }
    }
    return 0;
}

/**
 * Pushes what releasing `scripts` needs as it is in the repo, over Onshape's: each FeatureScript, and every studio and
 * image it imports, directly or not, deleting nothing, so the backend version a release makes holds them.
 */
async function pushForRelease(workspace: Workspace, scripts: string[], dryRun: boolean): Promise<void> {
    const paths = new Set<string>();
    for (const script of scripts) for (const path of await releasePaths(workspace, script)) paths.add(path);
    const pushed = await push(workspace, {
        targets: [...paths].sort(),
        releasing: true,
        force: true,
        yes: true,
        dry_run: dryRun,
        no_commit: false
    });
    if (pushed !== 0) throw new UsageError(`Couldn't push what releasing ${scripts.join(", ")} needs; nothing was released.`);
}

async function push(workspace: Workspace, args: Args): Promise<number> {
    // Only `pushForRelease`: a release's push deletes nothing, and puts only what's released in place
    const releasing = Boolean(args.releasing);
    const targets = workspace.resolveTargets(args.targets);
    // A push sends only what its branch changed, unless it's the main branch's or a release's, so studios the branch
    // didn't change aren't downloaded
    const sendsEverything = workspace.baseline.everything || releasing;
    const studios = await workspace.scan(targets, sendsEverything);
    const images = new Images(workspace);
    const imageList = await images.scan(targets, false);
    const everything: Item[] = [...studios, ...imageList];
    const mismatched: Status[] = [
        ...(sendsEverything ? [Status.REMOTE_CHANGES] : []),
        Status.CONFLICT,
        Status.DELETE_CONFLICT
    ];
    const overwritable =
        args.force || (await askToOverwrite(select(everything, ...mismatched), args.dry_run)) ? mismatched : [];
    const skipped = reportSkipped(
        everything,
        {
            ...(sendsEverything
                ? { [Status.REMOTE_CHANGES]: "changed in Onshape; run `fs pull`, or `fs push --force` to overwrite" }
                : {}),
            [Status.CONFLICT]: CONFLICT,
            [Status.DELETE_CONFLICT]: DELETE_CONFLICT
        },
        overwritable
    );
    if (!sendsEverything) note(everything, Status.REMOTE_CHANGES, "changed in Onshape, and this branch didn't change it; run `fs pull`");
    note(everything, Status.REMOTE_ONLY, "only exists in Onshape; run `fs pull` to add it to the repo");
    let toPush = select(studios, ...PUSHABLE, ...overwritable);
    let imagesToPush = select(imageList, ...PUSHABLE, ...overwritable);
    checkPathImports(
        workspace,
        toPush.filter((studio) => studio.localCode !== null),
        imagesToPush.filter((image) => image.localData !== null).map((image) => image.path)
    );
    // A release's push deletes nothing: it only puts what's released in place
    const [toDelete, notDeleted] = releasing
        ? [[], 0]
        : await planDeletes(
              workspace,
              [...[...toPush, ...imagesToPush].filter((item) => !existsLocally(item)), ...select(everything, Status.DELETED_LOCALLY)],
              args.dry_run,
              args.yes,
              select(everything, Status.LOCAL_ONLY)
          );
    let notRecreated: number;
    [toPush, notRecreated] = skipRecreatingReleased(toPush.filter((studio) => studio.localCode !== null));
    imagesToPush = imagesToPush.filter((image) => image.localData !== null);
    if (releasing) {
        // Only what's released, not tabs whose files are gone
        toPush = toPush.filter(existsLocally);
        imagesToPush = imagesToPush.filter(existsLocally);
    }
    const updated = applyImportUpdates(workspace, studios, args.dry_run);
    toPush.push(...(await doPushImages(images, imagesToPush, studios, toPush, args.dry_run)));
    const pushed =
        toPush.length || !toDelete.length ? await doPush(workspace, toPush, args.dry_run, imagesToPush.length > 0) : 0;
    await doDelete(workspace, toDelete, args.dry_run, images);
    if (!args.dry_run && !args.no_commit) commitPushed(workspace, [...toPush, ...imagesToPush], toDelete, updated);
    return pushed || notDeleted || notRecreated || skipped;
}

/**
 * `fs push --to DOC`: the targets, with what they import, to another backend (see push-to.ts). Reaches it with its
 * own keys if it has them (`remote` stands in for either, in tests).
 */
async function pushTo(config: Config, args: Args, remote: Remote, document: Document): Promise<number> {
    const { planPushTo, runPushTo } = await import("./push-to.ts");
    if (!args.targets.length) {
        throw new UsageError(`Name the FeatureScripts to push, e.g. \`fs push robotFrame --to ${document.name}\`.`);
    }
    const instance = document.instance ?? (await remote.defaultWorkspace(document.documentId));
    const scripts = selectModules(projectOf(config), args.targets).map((module) => module.path);
    const plan = await planPushTo(config, remote, document, instance, scripts);
    print(`${args.dry_run ? "Would push" : "Pushing"} to ${document.name} (${plan.url}):`);
    const unchanged = plan.unchangedImages.map((image) => image.path);
    for (const tab of [...plan.images, ...plan.studios]) {
        if (!unchanged.includes(tab.path)) print(`  ${tab.path}${tab.elementId ? "" : " (new)"}`);
    }
    if (unchanged.length) print(`  (${plural(unchanged.length, "image")} already the same: ${unchanged.join(", ")})`);
    if (args.dry_run) return 0;
    await runPushTo(remote, plan);
    const pushed = plan.studios.length + plan.images.length - unchanged.length;
    print(`Pushed ${plural(pushed, "tab")} to ${document.name}.`);
    return 0;
}

/**
 * Asks whether to overwrite conflicts in Onshape with the local files, as `fs push --force` does. Without a terminal
 * to ask in (or with --dry-run), they're skipped.
 */
async function askToOverwrite(mismatched: Item[], dryRun: boolean): Promise<boolean> {
    if (!mismatched.length || dryRun) return false;
    print("Conflicts with Onshape:");
    for (const item of mismatched) print(`  ${item.path}  ${item.status}${item.reason ? ` (${item.reason})` : ""}`);
    const one = mismatched.length === 1;
    const answer = await ask(
        `Overwrite ${one ? "it" : "them"} in Onshape with the local ${one ? "file" : "files"}? ` +
            "(`fs pull --force` keeps Onshape's instead)"
    );
    if (answer === null) print("Can't ask without a terminal, so skipping them; `fs push --force` overwrites them.");
    return Boolean(answer);
}

/**
 * Commits what `fs push` pushed and deleted, and the import versions it took from Onshape for files it didn't push,
 * with fs-studios.json, which holds the element ids of new tabs. Nothing else is committed.
 */
function commitPushed(workspace: Workspace, pushed: Item[], deleted: Item[], updated: Studio[]): void {
    if (!pushed.length && !deleted.length && !updated.length) return;
    const names = pushed.map((item) => basename(item.path));
    const subject =
        names.length > 0 && names.length <= 3
            ? `Push ${names.join(", ")} to Onshape`
            : names.length
              ? `Push ${plural(names.length, "file")} to Onshape`
              : deleted.length
                ? "Delete tabs in Onshape"
                : "Take import versions from Onshape";
    const lines = [
        ...pushed.map((item) => `Pushed ${item.path}`),
        ...deleted.map((item) => `Deleted the tab of ${item.path}`),
        ...updated.filter((item) => !pushed.includes(item)).map((item) => `Took import versions in ${item.path}`)
    ];
    const paths = [...[...pushed, ...deleted, ...updated].map((item) => item.file), workspace.config.studiosPath];
    // fs-studios.json as the push left it (`main` saves it again after)
    workspace.state.save();
    let commit: string | null;
    try {
        commit = commitPaths(workspace.config.root, paths, subject + "\n\n" + lines.join("\n") + "\n");
    } catch {
        print("Note: couldn't commit what was pushed; commit it yourself.");
        return;
    }
    if (commit) print(`Committed what was pushed (${commit}).`);
}

async function pull(workspace: Workspace, args: Args): Promise<number> {
    const targets = workspace.resolveTargets(args.targets);
    const studios = await workspace.scan(targets);
    const images = new Images(workspace);
    const imageList = await images.scan(targets);
    const everything: Item[] = [...studios, ...imageList];
    const overwritable: Status[] = args.force
        ? [Status.LOCAL_CHANGES, Status.CONFLICT, Status.DELETED_LOCALLY, Status.DELETE_CONFLICT]
        : [];
    const skipped = reportSkipped(
        everything,
        {
            [Status.LOCAL_CHANGES]:
                "has local changes which haven't been pushed; run `fs push`, or `fs pull --force` to discard them",
            [Status.CONFLICT]: CONFLICT,
            [Status.DELETE_CONFLICT]: DELETE_CONFLICT
        },
        overwritable
    );
    if (!args.force) {
        note(everything, Status.DELETED_LOCALLY, "was deleted locally; run `fs push` to delete the tab, or `fs pull --force` to restore it");
    }
    note(everything, Status.LOCAL_ONLY, "doesn't exist in Onshape yet; run `fs push` to create it");
    note(everything, Status.DELETED_IN_ONSHAPE, "was deleted in Onshape; delete the file, or run `fs push` to recreate it");
    const toPull = select(studios, ...PULLABLE, ...overwritable);
    applyImportUpdates(workspace, studios, args.dry_run);
    const imagesToPull = select(imageList, ...PULLABLE, ...overwritable);
    // Studios first, so new images are placed beside the studios importing them
    const pulled = await doPull(workspace, toPull, args.dry_run, imagesToPull.length > 0);
    await doPullImages(images, imagesToPull, args.dry_run);
    return pulled || skipped;
}

async function sync(workspace: Workspace, args: Args): Promise<number> {
    const targets = workspace.resolveTargets(args.targets);
    const studios = await workspace.scan(targets);
    const images = new Images(workspace);
    const imageList = await images.scan(targets);
    const everything: Item[] = [...studios, ...imageList];
    const skipped = reportSkipped(everything, { [Status.CONFLICT]: CONFLICT, [Status.DELETE_CONFLICT]: DELETE_CONFLICT });
    const imagesToPush = select(imageList, ...PUSHABLE);
    checkPathImports(workspace, select(studios, ...PUSHABLE), imagesToPush.map((image) => image.path));
    const [toDelete, notDeleted] = await planDeletes(
        workspace,
        select(everything, Status.DELETED_LOCALLY),
        args.dry_run,
        args.yes,
        select(everything, Status.LOCAL_ONLY)
    );
    const [toPush, notRecreated] = skipRecreatingReleased(select(studios, ...PUSHABLE));
    applyImportUpdates(workspace, studios, args.dry_run);
    const imagesToPull = select(imageList, ...PULLABLE);
    const pulled = await doPull(workspace, select(studios, ...PULLABLE), args.dry_run, imagesToPull.length > 0);
    await doPullImages(images, imagesToPull, args.dry_run);
    toPush.push(...(await doPushImages(images, imagesToPush, studios, toPush, args.dry_run)));
    const pushed = await doPush(workspace, toPush, args.dry_run, imagesToPush.length > 0);
    await doDelete(workspace, toDelete, args.dry_run, images);
    return pulled || pushed || notDeleted || notRecreated || skipped;
}

async function status(workspace: Workspace, args: Args): Promise<number> {
    const targets = workspace.resolveTargets(args.targets);
    const studios: Item[] = [...(await workspace.scan(targets)), ...(await new Images(workspace).scan(targets))];
    studios.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    const config = workspace.config;
    print(`${displayPath(config.codeDir)}/ <-> backend document ${pathToUrl(workspace.instance)}`);
    const shown = studios.filter(
        (studio) => args.all || studio.status !== Status.IN_SYNC || importUpdatesOf(studio) || studio.renamedFrom
    );
    if (!shown.length) print("  everything in sync");
    const width = Math.max(0, ...shown.map((studio) => studio.path.length));
    for (const studio of shown) {
        const details: string[] = [studio.status];
        if (studio.renamedFrom) details.push(`renamed from ${studio.renamedFrom}`);
        let hint = HINTS[studio.status];
        if (studio.released) {
            details.push("released");
            hint = RELEASED_HINTS[studio.status] ?? hint;
        }
        if (importUpdatesOf(studio)) {
            details.push("import versions updated in Onshape");
            hint = hint || "fs pull applies them";
        }
        const suffix = hint ? `  (${hint})` : "";
        print(`  ${studio.path.padEnd(width)}  ${details.join(", ")}${suffix}`);
    }
    return 0;
}

function importUpdatesOf(item: Item): boolean {
    return item instanceof Studio && item.importUpdates.size > 0;
}

async function diff(workspace: Workspace, args: Args): Promise<number> {
    const targets = workspace.resolveTargets(args.targets);
    const studios = await workspace.scan(targets);
    const differingImages = (await new Images(workspace).scan(targets)).filter((image) => image.status !== Status.IN_SYNC);
    for (const image of differingImages) print(`Image ${image.path} differs (${image.status})`);
    const differing = studios.filter((studio) => studio.status !== Status.IN_SYNC);
    for (const studio of differing) {
        const remoteCode = studio.remote ? toPathImports(await workspace.fetch(studio), workspace.importPaths()) : "";
        process.stdout.write(
            unifiedDiff(
                splitlinesKeepends(remoteCode),
                splitlinesKeepends(studio.localCode ?? ""),
                `onshape/${studio.path}`,
                `local/${studio.path}`
            ).join("")
        );
    }
    if (!differing.length && !differingImages.length) print("No differences.");
    return 0;
}

/** A module and every module in the repo it imports, directly or not, in the order they're found. */
export function importedModules(project: Project, module: Module): Module[] {
    const modules = [module];
    for (let index = 0; index < modules.length; index++) {
        for (const imported of modules[index]!.imports) {
            const target = imported.isStd || imported.namespace ? null : project.resolve(imported);
            if (target !== null && !modules.includes(target)) modules.push(target);
        }
    }
    return modules;
}

/**
 * The files a release of a FeatureScript needs in Onshape as they are in the repo: its file, and every studio and
 * image it imports from the repo, directly or not (its imports name their versions).
 */
export async function releasePaths(workspace: Workspace, script: string): Promise<string[]> {
    const { findStudio } = await import("./release.ts");
    const config = workspace.config;
    const studio = await findStudio(workspace, script);
    const project = projectOf(config);
    const module = project.module(join(config.codeDir, studio.path));
    if (module === null) throw new UsageError(`Couldn't read ${studio.path}.`);
    const images = loadImageFiles(config.studiosPath);
    const modules = [module];
    const paths: string[] = [];
    for (let index = 0; index < modules.length; index++) {
        for (const imported of modules[index]!.imports) {
            if (imported.isStd) continue;
            const elementId = imported.elementId;
            if (elementId !== null && images.has(elementId)) {
                paths.push(join(config.codeDir, images.get(elementId)!));
                continue;
            }
            const target = project.resolve(imported);
            if (target !== null && !modules.includes(target)) modules.push(target);
        }
    }
    return [...modules.map((each) => each.path), ...paths];
}

async function stringsCommand(config: Config, args: Args): Promise<number> {
    const { EVERYTHING, FeatureReader, Reader, pieceText, userStrings } = await import("../lsp/user-strings.ts");
    const project = projectOf(config);
    const selected = selectModules(project, [args.script]);
    if (selected.length !== 1) throw new UsageError(`"${args.script}" should match one FeatureScript, not ${selected.length}.`);
    project.snapshot(() => {
        const reader = new Reader(project);
        for (const module of importedModules(project, selected[0]!)) {
            const labels = userStrings(project, module)
                .filter(({ kind }) => !["error", "warning", "info"].includes(kind))
                .map(({ token, kind, tokens }) => ({ token, kind, text: pieceText(reader.pieces(module, tokens)) }));
            const messages = new FeatureReader(project)
                .messagesIn([[module, EVERYTHING]])
                .flatMap(({ token, kind, texts }) => texts.map((text) => ({ token, kind, text })));
            const found = [...labels, ...messages].sort((a, b) => a.token.offset - b.token.offset);
            if (!found.length) continue;
            print(module.relative);
            for (const { token, kind, text } of found) {
                print(`  ${String(token.line + 1).padStart(5)}  ${kind.padEnd(20)}  ${text}`);
            }
        }
    });
    return 0;
}

/**
 * Diffs a FeatureScript, and each Feature Studio in the repo it imports (directly or not), against what's released:
 * the publish branch, where every release is hard, without API calls; or, with none, its last release's backend
 * version.
 */
async function changes(workspace: Workspace, args: Args): Promise<number> {
    const { findStudio } = await import("./release.ts");
    const studio = await findStudio(workspace, args.script);
    const config = workspace.config;
    const published = publishedRef(config);
    let since: string;
    let releasedCode: (elementId: string | undefined) => Promise<string | null>;
    if (published !== null) {
        const codeDir = relativeTo(config.codeDir, config.root);
        const studiosFile = fileAt(config.root, published, relativeTo(config.studiosPath, config.root));
        // Each studio's file there, from fs-studios.json there (files may have moved since)
        const files: Record<string, string> = studiosFile ? (JSON.parse(studiosFile).studios ?? {}) : {};
        since = published;
        releasedCode = async (elementId) => {
            const path = elementId ? files[elementId] : undefined;
            return path ? fileAt(config.root, published, `${codeDir}/${path}`) : null;
        };
    } else {
        const versions = await workspace.remote.versions(workspace.instance);
        const released = latestRelease(featureNameFor(studio.remote!.name), versions);
        if (released === null) throw new UsageError(`${studio.path} hasn't been released.`);
        const version = [...versions].reverse().find((each) => each.name === released.name)!;
        const atRelease = new InstancePath(workspace.instance.documentId, version.id, InstanceType.VERSION);
        since = released.name;
        releasedCode = async (elementId) => {
            if (elementId === undefined) return null;
            try {
                return stripRecord(await workspace.remote.pull(atRelease, elementId));
            } catch (error) {
                if (error instanceof ApiError) return null;
                throw error;
            }
        };
    }

    const project = projectOf(config);
    const elementIds = new Map([...project.elementIds()].map(([elementId, path]) => [path, elementId]));
    const module = project.module(join(config.codeDir, studio.path));
    if (module === null) throw new UsageError(`Couldn't read ${studio.path}.`);

    print(`Changes since ${since}:`);
    const unchanged: string[] = [];
    for (const current of importedModules(project, module)) {
        const local = readText(current.path).replace(/\r\n?/g, "\n");
        const old = await releasedCode(elementIds.get(current.path));
        if (old === null) {
            print(`${current.relative}: new since the release`);
            continue;
        }
        const lines = unifiedDiff(
            splitlinesKeepends(old),
            splitlinesKeepends(local),
            `released/${current.relative}`,
            `local/${current.relative}`
        );
        if (!lines.length) unchanged.push(current.relative);
        else if (args.stat) {
            const added = lines.filter((line) => line.startsWith("+") && !line.startsWith("+++")).length;
            const removed = lines.filter((line) => line.startsWith("-") && !line.startsWith("---")).length;
            print(`${current.relative}: +${added} -${removed}`);
        } else process.stdout.write(lines.join(""));
    }
    if (unchanged.length) print("Unchanged: " + unchanged.join(", "));
    return 0;
}

/** The publish branch, as origin has it once fetched, or as it is here; null without one. */
function publishedRef(config: Config): string | null {
    const branch = config.publishBranch;
    if (branch === null) return null;
    fetch(config.root, branch);
    return [`origin/${branch}`, branch].find((ref) => hasRef(config.root, ref)) ?? null;
}

async function updateStd(workspace: Workspace, args: Args): Promise<number> {
    let stdVersion: string;
    if (args.latest) stdVersion = await workspace.remote.latestStdVersion();
    else {
        const number = StdMetadata.load(workspace.config.stdDir).number;
        if (number === null) throw new UsageError("std/ has no recorded version; run `fs pull-std` first, or pass --latest.");
        stdVersion = number;
    }
    const studios = await workspace.scan(workspace.resolveTargets(args.targets));
    const changed = applyToFiles(studios, (code) => updateStdVersion(code, stdVersion));
    for (const studio of changed) print(`Updated ${studio.path} to FeatureScript ${stdVersion}`);
    if (!changed.length) print(`Everything already uses FeatureScript ${stdVersion}.`);
    if (args.push) {
        // Rescan so the updated files are classified as local changes
        return push(workspace, { targets: args.targets, force: false, dry_run: false, yes: false, no_commit: false });
    }
    return 0;
}

// Matching tabs with files

async function tabsCommand(workspace: Workspace, args: Args): Promise<number> {
    const studios = await workspace.match(workspace.resolveTargets(args.targets));
    const paired = studios.filter((studio) => studio.remote && studio.localCode !== null);
    const renamedTabs = paired.filter((studio) => tabNameFor(studio) !== studio.name);
    const sections: [string, Studio[], (studio: Studio) => string][] = [
        [
            "Tabs only in Onshape (`fs pull` adds them, or `fs link FILE TAB` pairs one with a file):",
            studios.filter((studio) => studio.remote && studio.localCode === null && !studio.saved),
            (studio) => `${studio.name}  (${studio.remote!.elementId})`
        ],
        [
            "Tabs whose files were deleted (`fs push` deletes them, or `fs link FILE TAB` pairs one with a file):",
            studios.filter((studio) => studio.remote && studio.localCode === null && studio.saved),
            (studio) => `${studio.name}  (${studio.remote!.elementId}, was ${studio.path})`
        ],
        [
            "Files not in Onshape (`fs push` creates them, or `fs link FILE TAB` pairs one with a tab):",
            studios.filter((studio) => studio.remote === null && !studio.deletedInOnshape),
            (studio) => studio.path
        ],
        [
            "Files whose tabs were deleted in Onshape (`fs push` recreates them):",
            studios.filter((studio) => studio.remote === null && studio.deletedInOnshape),
            (studio) => studio.path
        ],
        [
            "Tabs named differently from their files (`fs tabs --rename` renames the tabs):",
            renamedTabs,
            (studio) => `${studio.path}  (tab ${studio.name})`
        ]
    ];
    if (args.all) {
        sections.push([
            "Tabs paired with files of the same name:",
            paired.filter((studio) => !renamedTabs.includes(studio)),
            (studio) => studio.path
        ]);
    }
    let shown = false;
    for (const [title, listed, describe] of sections) {
        if (!listed.length) continue;
        shown = true;
        print(title);
        for (const studio of listed) {
            const notes = studio.released ? ["released"] : [];
            if (studio.renamedFrom) notes.push(`renamed from ${studio.renamedFrom}`);
            print(`  ${describe(studio)}${notes.length ? "  [" + notes.join(", ") + "]" : ""}`);
        }
    }
    if (!shown) print("Every tab is paired with a file of the same name.");
    if (args.rename) return renameTabs(workspace, renamedTabs, args);
    return 0;
}

/** The name of a studio's tab which matches its file: the file's name, without .fs unless the tab has it. */
export function tabNameFor(studio: Studio): string {
    return removeSuffix(basename(studio.path), ".fs") + (studio.name.endsWith(".fs") ? ".fs" : "");
}

async function renameTabs(workspace: Workspace, studios: Studio[], args: Args): Promise<number> {
    const names = new Map<string, number>();
    for (const studio of studios) names.set(tabNameFor(studio), (names.get(tabNameFor(studio)) ?? 0) + 1);
    const taken = new Set(workspace.listedStudios.map((tab) => tab.name));
    const toRename: Studio[] = [];
    for (const studio of studios) {
        const name = tabNameFor(studio);
        if (studio.released) {
            print(`Not renaming ${studio.name}: it's released, so \`fs release\` finds its frontend studio by its name.`);
        } else if (taken.has(name) || names.get(name)! > 1) {
            print(`Not renaming ${studio.name}: there'd be several tabs named ${name}.`);
        } else toRename.push(studio);
    }
    if (!toRename.length) {
        print("No tabs to rename.");
        return 0;
    }
    const verb = args.dry_run ? "Would rename" : "Will rename";
    for (const studio of toRename) print(`${verb} the ${studio.name} tab to ${tabNameFor(studio)}`);
    if (args.dry_run) return 0;
    if (!args.yes) await confirm(`Renaming ${plural(toRename.length, "tab")} takes ${2 * toRename.length} API calls.`);
    for (const studio of toRename) await workspace.remote.rename(workspace.instance, studio.remote!.elementId, tabNameFor(studio));
    print(`Renamed ${plural(toRename.length, "tab")}.`);
    return 0;
}

async function link(workspace: Workspace, args: Args): Promise<number> {
    const path = codePath(workspace.config, args.file);
    await workspace.match();
    const tabs = new Map(workspace.listedStudios.map((tab) => [tab.elementId, tab]));
    const matches = [...tabs.values()].filter(
        (tab) => args.tab === tab.elementId || args.tab === tab.name || fileNameFor(tab.name) === fileNameFor(args.tab)
    );
    if (!matches.length) throw new UsageError(`No tab is named "${args.tab}" or has that element id (see \`fs tabs\`).`);
    if (matches.length > 1) {
        const ids = matches.map((tab) => tab.elementId).join(", ");
        throw new UsageError(`Several tabs are named "${args.tab}"; give one's element id instead: ${ids}.`);
    }
    const tab = matches[0]!;
    const studios = workspace.state.studios;
    for (const [elementId, entry] of [...studios]) {
        if (entry.file === path && elementId !== tab.elementId) {
            studios.delete(elementId);
            const name = tabs.get(elementId)?.name ?? elementId;
            print(`${path} is no longer synced with the ${name} tab.`);
        }
    }
    const previous = studios.get(tab.elementId);
    if (previous && previous.file !== path) print(`The ${tab.name} tab is no longer synced with ${previous.file}.`);
    if (!previous || previous.file !== path) {
        // Not synced on this machine yet, so its file and tab are compared with the file's git history
        studios.set(tab.elementId, new StudioState(path));
    }
    const fileExists = isFile(join(workspace.config.codeDir, path));
    print(
        `Synced ${path} with the ${tab.name} tab` +
            (fileExists ? "; see how they differ with `fs status`." : "; `fs pull` writes the file.")
    );
    return 0;
}

async function unlinkCommand(config: Config, args: Args): Promise<number> {
    const state = State.load(config.statePath, config.studiosPath);
    for (const [elementId, path] of syncedStudios(config, state, args.files)) {
        state.studios.delete(elementId);
        const released = state.released.has(elementId) ? " It's still released (see `fs mark-released`)." : "";
        print(`${path} is no longer synced with its tab (${elementId}), which is left alone in Onshape.${released}`);
    }
    state.save();
    return 0;
}

async function markReleased(config: Config, args: Args): Promise<number> {
    const state = State.load(config.statePath, config.studiosPath);
    if (!args.files.length) {
        const files = new Map([...state.studios].map(([elementId, entry]) => [elementId, entry.file]));
        const ordered = [...state.released].sort((a, b) => {
            const x = files.get(a) ?? "";
            const y = files.get(b) ?? "";
            return x < y ? -1 : x > y ? 1 : 0;
        });
        for (const elementId of ordered) print(files.get(elementId) ?? `${elementId} (not synced with a file)`);
        if (!state.released.size) {
            print("Nothing is released. `fs release` marks what it releases, or `fs mark-released FILE` marks a file.");
        }
        return 0;
    }
    for (const [elementId, path] of syncedStudios(config, state, args.files)) {
        if (args.remove) {
            state.released.delete(elementId);
            print(`${path} isn't released.`);
        } else {
            state.released.add(elementId);
            print(`${path} is released.`);
        }
    }
    state.save();
    return 0;
}

function codePath(config: Config, file: string): string {
    const [path] = relativePaths(config.codeDir, [file]);
    if (path === null || path === undefined || !path.endsWith(".fs")) {
        throw new UsageError(`"${file}" isn't a .fs file in ${displayPath(config.codeDir)}/.`);
    }
    return path;
}

/** The (element id, file) of the studios synced with each of args: files, or names of files. */
function syncedStudios(config: Config, state: State, args: string[]): [string, string][] {
    const result: [string, string][] = [];
    for (const arg of args) {
        const [path] = relativePaths(config.codeDir, [arg]);
        const matches: [string, string][] = [...state.studios]
            .filter(([, entry]) => entry.file === path || [arg, arg + ".fs"].includes(basename(entry.file)))
            .map(([elementId, entry]) => [elementId, entry.file]);
        if (!matches.length) throw new UsageError(`"${arg}" isn't synced with a tab (see \`fs tabs\`).`);
        if (matches.length > 1) throw new UsageError(`"${arg}" matches several files: ${matches.map(([, file]) => file).join(", ")}.`);
        result.push(...matches);
    }
    return result;
}

// Releasing

/** `fs release NAME`: a FeatureScript, or a part set with its Part Studios, to its frontend document. */
async function release(workspace: Workspace, args: Args): Promise<number> {
    const releaseModule = await import("./release.ts");
    const parts = await import("./parts.ts");
    const config = workspace.config;
    const partSet = config.partSet(args.name);
    const document = partSet !== null ? parts.frontendOf(partSet) : releaseModule.frontendDocument(workspace);
    let script: string;
    if (partSet !== null) script = await parts.partSetScript(workspace, partSet);
    else {
        script = args.name;
        for (const module of selectModules(projectOf(config), [script])) {
            const path = relativeTo(resolve(module.path), resolve(config.codeDir));
            const sets = config.parts.filter((each) => each.holds(path)).map((each) => each.name);
            if (sets.length) {
                throw new UsageError(
                    `${path} is a part set's FeatureScript; release the part set (${sets.join(", ")}) instead, e.g. ` +
                        `\`fs release ${sets[0]}\`.`
                );
            }
        }
    }
    const stems = [
        ...new Set(selectModules(projectOf(config), [script]).map((module) => basename(module.path).replace(/\.fs$/, "")))
    ].sort();
    const heldName = [args.name as string, ...stems].find((name) => name in config.held);
    if (heldName !== undefined) {
        throw new UsageError(`${args.name} is held back from release ([held] in fs.toml): ${config.held[heldName]}`);
    }
    checkMainBranch(config);
    if (args.hard) checkHard(config);
    // `fs releases --run` checks once, before its first release commits
    if (!args.checked) checkSyncedWithOrigin(config, await releasePaths(workspace, script));
    // What's released, as it is in the repo (on GitHub, for a frontend), over whatever Onshape has
    await pushForRelease(workspace, [script], args.dry_run);
    if (partSet !== null) return releasePartSet(workspace, partSet, document, args);
    const plan = await releaseModule.planRelease(workspace, script, args.bump ?? undefined, document, args.hard);
    const previous = plan.previous ? plan.previous.name : "none";
    print(
        `${releaseKind(args.hard)} of ${plan.studio.path} to ${document.name} as ${plan.versionName} (previous release: ${previous})`
    );
    print(`  1. Create version ${plan.versionName} in the backend document`);
    const steps = [`Point ${plan.studio.name} in the ${plan.label} at that version`];
    if (plan.exampleFile !== undefined) {
        steps.push(`Draw its example, ${displayPath(plan.exampleFile)}`);
    } else if (plan.example === undefined || plan.example === null) {
        steps.push(`Create an empty example Part Studio, ${plan.displayName}, in the ${plan.label}`);
    } else steps.push(`Keep ${plan.example.name} as its example`);
    steps.push(`Delete ${MANIFEST_TAB} and its icon tab there, if it has them`);
    if (args.hard) steps.push(`Create version ${plan.versionName} in the ${plan.label}`);
    steps.forEach((step, index) => print(`  ${index + 2}. ${step}`));
    if (args.dry_run) return 0;
    if (!args.yes) await confirm("Versions can't be deleted.");
    await releaseModule.runRelease(workspace, plan, args.description, args.hard);
    print(`Released ${plan.versionName}.`);
    if (!args.hard) print(SOFT_RELEASED);
    return 0;
}

async function releasePartSet(workspace: Workspace, partSet: PartSet, document: Document, args: Args): Promise<number> {
    const { backendStudios, planPartRelease, runPartRelease } = await import("./parts.ts");
    const plan = await planPartRelease(workspace, partSet, args.bump ?? undefined, document);
    const previous = plan.previous ? plan.previous.name : "none";
    print(
        `${releaseKind(args.hard)} of the ${partSet.name} part set to ${document.name} as ${plan.versionName} (previous release: ${previous})`
    );
    const tabs = plan.definitions.flatMap(([, studios]) => studios.map((studio) => studio.tabName)).join(", ");
    const built = plan.definitions
        .flatMap(([, studios]) => backendStudios(partSet, studios).map((studio) => studio.tabName))
        .join(", ");
    const steps = [
        `Build ${built} in the backend document`,
        `Create version ${plan.versionName} in the backend document`,
        `Point ${plan.studio.name} in the ${plan.label} at that version`,
        `Build ${tabs} in the ${plan.label}, and delete its old manifest and render source there, if it has them`,
        "Record where its Part Studios are beside " +
            plan.definitions.map(([definition]) => basename(definition)).join(", ") +
            ", and write their exports again"
    ];
    const { cutsTabs, leavesTabs, leftTabs } = await import("./left-tabs.ts");
    const { DEPRECATED } = await import("./release.ts");
    if (plan.definitions.some(([path, studios]) => leavesTabs(leftTabs(path, studios, document.documentId)))) {
        steps.push(`Delete the tabs it no longer uses, or rename them ${DEPRECATED}... where a frontend's version holds them`);
    }
    if (plan.definitions.some(([path]) => cutsTabs(path, partSet, document.documentId))) {
        steps.splice(1, 0, `Rename its tabs in the ${plan.label} ${DEPRECATED}..., and leave them as they are: the steps below make new ones`);
    }
    if (args.hard) steps.push(`Create version ${plan.versionName} in the ${plan.label}`);
    steps.push(`Write its release record${args.hard ? "s" : ""} to ${RECORDS_FOLDER}/`);
    steps.forEach((step, index) => print(`  ${index + 1}. ${step}`));
    if (args.dry_run) return 0;
    if (!args.yes) await confirm("Versions can't be deleted.");
    await runPartRelease(workspace, plan, args.description, args.hard);
    print(`Released ${plan.versionName}.`);
    print("Commit the recorded locations and exports.");
    if (!args.hard) print(SOFT_RELEASED);
    return 0;
}

const SOFT_RELEASED =
    "It's a soft release: its frontend isn't versioned, so people's documents don't update to it yet. Once it's " +
    "checked there, `fs publish` on the publish branch versions the frontend for it.";

function releaseKind(hard: boolean): string {
    return hard ? "Hard release" : "Soft release";
}

async function deprecate(workspace: Workspace, args: Args): Promise<number> {
    const { DEPRECATED, deprecatedName, planDeprecate, runDeprecate } = await import("./release.ts");
    if (args.hard) checkHard(workspace.config);
    const plan = await planDeprecate(workspace, args.script, args.keep_backend);
    const studio = plan.studio;
    print(`Deprecating ${studio.path}:`);
    const steps: string[] = [];
    if (plan.code !== studio.localCode) steps.push(`Rename its feature "${DEPRECATED}...", and push it`);
    steps.push(
        `Create version ${plan.versionName} in the backend document`,
        `Point ${plan.frontendStudio.name} in the frontend document at that version`,
        `Rename its example (unless another feature's is it too) ${DEPRECATED}..., and delete its icon tab and ${MANIFEST_TAB}, if there`,
        `Rename it ${plan.frontendName}`
    );
    if (args.hard) steps.push(`Create version ${plan.versionName} in the frontend document`);
    if (args.keep_backend) steps.push(`Rename its tab in the backend document ${deprecatedName(studio.remote!.name)}`);
    else steps.push(`Delete its tab in the backend document, and ${studio.path}`);
    // The API can't rename folders
    steps.push(`By hand: rename any folders holding its tabs ${DEPRECATED}..., so there's no confusion`);
    steps.forEach((step, index) => print(`  ${index + 1}. ${step}`));
    if (args.dry_run) return 0;
    if (!args.yes) await confirm("Versions can't be deleted.");
    await runDeprecate(workspace, plan, args.description, args.hard);
    print(`Deprecated ${studio.path}. Now rename any folders holding its tabs by hand (step ${steps.length}).`);
    return 0;
}

/** `fs publish`: versions the frontends for soft releases, leaving them as hard releases would. */
async function publish(workspace: Workspace, args: Args): Promise<number> {
    const { softReleases, unmodeledExamples, versionedFeature } = await import("./release.ts");
    const config = workspace.config;
    const titleOf = (name: string): string => config.partSet(name)?.title ?? featureNameFor(name);
    const names = new Set<string>((args.names as string[]).map(titleOf));
    let releases = await softReleases(workspace, names.size ? names : undefined);
    const heldNames = new Set(Object.keys(config.held).map(titleOf));
    const held = releases.filter((each) => {
        const feature = versionedFeature(each.version.name);
        return feature !== undefined && heldNames.has(feature);
    });
    if (held.length) {
        print("Held back ([held] in fs.toml):");
        for (const each of held) print(`  ${each.version.name}`);
        releases = releases.filter((each) => !held.includes(each));
    }
    if (!releases.length) {
        print("There are no soft releases to publish: every frontend has its release versions.");
        return 0;
    }
    const unmodeled = await unmodeledExamples(workspace, releases);
    if (unmodeled.length) {
        print("Held back, as their examples in the frontend are empty (model them, then publish again):");
        for (const each of unmodeled) print(`  ${each.version.name}`);
        releases = releases.filter((each) => !unmodeled.includes(each));
        if (!releases.length) return 1;
    }
    print("Soft releases, whose frontends don't have their versions:");
    for (const each of releases) {
        const description = each.version.description ? `: ${each.version.description}` : "";
        print(`  ${each.version.name} (to ${each.document.name})${description}`);
    }
    if (args.dry_run) return 0;
    if (!args.yes) await confirm("Versions can't be deleted.");
    for (const each of releases) {
        const target = await workspace.instanceOf(each.document);
        await workspace.remoteFor(each.document).createVersion(target, each.version.name, each.version.description);
    }
    print(`Created ${plural(releases.length, "version")}.`);
    for (const each of releases) {
        let found;
        try {
            found = await recordBuilder(workspace, each.partSet, each.version);
        } catch (error) {
            const name = each.partSet?.name ?? `"${versionedFeature(each.version.name)}"`;
            console.error(`Failed to send production the release record of ${each.version.name}: ${error instanceof Error ? error.message : String(error)}`);
            console.error(`Run \`fs post ${name} --to production\` to send it again.`);
            continue;
        }
        // Staging's again too: a FeatureScript's example is modeled after its soft release
        await writeRecords(config, found[0], each.partSet === undefined ? APPS : [App.PRODUCTION], found[1], print);
    }
    return unmodeled.length ? 1 : 0;
}

/** The name a release's record is kept under, and how to make the record of a backend version for each app. */
async function recordBuilder(
    workspace: Workspace,
    partSet: PartSet | undefined,
    backendVersion: Version
): Promise<[string, (app: App) => Promise<ReleaseRecord | undefined>]> {
    if (partSet !== undefined) {
        const { partSetRecordAt } = await import("./parts.ts");
        return [partSet.name, (app) => partSetRecordAt(workspace, partSet, app, backendVersion)];
    }
    const { atVersion, featureScriptRecordAt, versionedFeature } = await import("./release.ts");
    const feature = versionedFeature(backendVersion.name);
    // The version still holds a deprecated feature's tab
    const studio = (await workspace.remote.listStudios(atVersion(workspace.instance, backendVersion))).find(
        (each) => featureNameFor(each.name) === feature
    );
    if (studio === undefined) throw new UsageError(`The backend's ${backendVersion.name} has no studio of ${feature}.`);
    const studioName = studio.name;
    return [
        removeSuffix(studioName, ".fs"),
        (app) => featureScriptRecordAt(workspace, app, backendVersion, studioName)
    ];
}

/** A release to post: the backend version it was made as, and its part set, if it's one. */
interface Postable {
    backendVersion: Version;
    partSet: PartSet | undefined;
}

/** `fs post NAME --to APP`: a release's record again, from its latest release's version, written and posted. */
async function post(workspace: Workspace, args: Args): Promise<number> {
    const app = parseApp(args.to ?? "");
    if (args.all === Boolean(args.name)) throw new UsageError("Name a FeatureScript or part set to post, or pass --all.");
    const backendVersions = await workspace.remote.versions(workspace.instance);
    if (!args.all) {
        const release = await latestReleaseOf(workspace, app, args.name, backendVersions);
        try {
            await postRelease(workspace, app, release);
        } catch (error) {
            if (!(error instanceof PostError)) throw error;
            printError(`fs: ${error.message}`);
            return 1;
        }
        return 0;
    }
    const { NoFrontendStudioError } = await import("./release.ts");
    const releases = await everyLatestRelease(workspace, app, backendVersions);
    let failed = 0;
    let skipped = 0;
    // Part sets released at another commit than HEAD, by that commit
    const elsewhere = new Map<string, string[]>();
    for (const release of releases) {
        try {
            await postRelease(workspace, app, release);
        } catch (error) {
            if (error instanceof OtherCommitError) {
                elsewhere.set(error.commit, [...(elsewhere.get(error.commit) ?? []), release.partSet!.name]);
                continue;
            }
            if (error instanceof NoFrontendStudioError) {
                skipped++;
                print(`Skipped ${release.backendVersion.name}: ${error.message}`);
                continue;
            }
            failed++;
            printError(`Failed to post ${release.backendVersion.name}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    const left = [...elsewhere.values()].flat().length;
    const posted = releases.length - failed - skipped - left;
    print(
        `Posted ${plural(posted, "release")} to ${app}` +
            (skipped ? `; skipped ${skipped} the frontend no longer has` : "") +
            (failed ? `; ${failed} failed` : "") +
            (left ? `; ${left} left to post from the commit each was released at` : "") +
            "."
    );
    if (left) {
        print("Post those from their commits, then check this one out again:");
        for (const [commit, names] of elsewhere) {
            print(`  git checkout ${commit}`);
            for (const name of names) print(`  npm run fs -- post ${name} --to ${app}`);
        }
    }
    return failed || left ? 1 : 0;
}

/** A part set's record is built from the checkout, so only at the commit it was released at. */
class OtherCommitError extends UsageError {
    constructor(
        public commit: string,
        message: string
    ) {
        super(message);
    }
}

/** The latest release of a FeatureScript, by name or file, or of a part set, that the app has. */
async function latestReleaseOf(workspace: Workspace, app: App, name: string, backendVersions: Version[]): Promise<Postable> {
    const { frontendDocument, latestVersionOf } = await import("./release.ts");
    const { frontendOf } = await import("./parts.ts");
    const partSet = workspace.config.partSet(name) ?? undefined;
    const feature = partSet?.title ?? featureNameFor(fileNameFor(basename(name)));
    const document = partSet !== undefined ? frontendOf(partSet) : frontendDocument(workspace);
    // Production's latest is the latest its frontend has
    const latest = latestVersionOf(
        feature,
        app === App.STAGING ? backendVersions : await workspace.remoteFor(document).versions(await workspace.instanceOf(document))
    );
    const backendVersion = latest && backendVersions.findLast((each) => each.name === latest.name);
    if (backendVersion === undefined) throw new UsageError(`${name} has no release for ${app} to post.`);
    return { backendVersion, partSet };
}

/** The latest release of every FeatureScript and part set the app has, deprecations too. */
async function everyLatestRelease(workspace: Workspace, app: App, backendVersions: Version[]): Promise<Postable[]> {
    const { frontendDocument, versionedFeature } = await import("./release.ts");
    const { frontendOf } = await import("./parts.ts");
    const config = workspace.config;
    const lists: Version[][] = [];
    if (app === App.STAGING) lists.push(backendVersions);
    else {
        const documents = [
            ...(config.frontend !== null ? [frontendDocument(workspace)] : []),
            ...config.parts.filter((partSet) => partSet.frontend).map(frontendOf)
        ];
        for (const document of documents) {
            lists.push(await workspace.remoteFor(document).versions(await workspace.instanceOf(document)));
        }
    }
    const latest = new Map<string, Version>();
    for (const versions of lists) {
        for (const version of versions) {
            const feature = versionedFeature(version.name);
            if (feature !== undefined) latest.set(feature, version);
        }
    }
    const releases: Postable[] = [];
    for (const [feature, version] of latest) {
        const backendVersion = backendVersions.findLast((each) => each.name === version.name);
        if (backendVersion === undefined) {
            printError(`Skipped ${version.name}: the backend has no version of that name.`);
            continue;
        }
        releases.push({ backendVersion, partSet: config.parts.find((partSet) => partSet.title === feature) });
    }
    return releases;
}

/** Makes the release's record, writes it, and posts it. */
async function postRelease(workspace: Workspace, app: App, { backendVersion, partSet }: Postable): Promise<void> {
    const { commitOf } = await import("./release.ts");
    const config = workspace.config;
    const commit = commitOf(backendVersion);
    const head = headCommit(config.root);
    // A part set's catalog, records and render source come from the checkout
    if (partSet !== undefined && commit !== undefined && head !== commit) {
        throw new OtherCommitError(
            commit,
            `${backendVersion.name} was released at ${commit}, but HEAD is ${head ?? "none"}: a part set's record is ` +
                `built from the checkout, so check out ${commit} and post again.`
        );
    }
    print(`Making ${app}'s record of ${backendVersion.name}...`);
    const [name, build] = await recordBuilder(workspace, partSet, backendVersion);
    const record = await build(app);
    if (record === undefined) throw new UsageError(`${name} exports no defineFeature, so the app can't add it.`);
    print(`Wrote ${writeRecord(config, app, record, name)}.`);
    print(`Posted it to ${await postRecord(config, app, record)}.`);
}

async function pullStd(workspace: Workspace, args: Args): Promise<number> {
    const stdDir = workspace.config.stdDir;
    const before = StdMetadata.load(stdDir).version;
    let update;
    if (args.from_onshape) {
        const confirmDownload = async (count: number): Promise<void> => {
            if (!args.yes) await confirm(`Downloading ${plural(count, "file")} takes ${count} API calls.`);
        };
        update = await pullFromOnshape(stdDir, workspace.remote, args.dry_run, confirmDownload);
    } else update = pullFromMirror(stdDir, args.dry_run);
    const verb = args.dry_run ? "Would update" : "Updated";
    if (update.changed.length || update.removed.length) {
        print(
            `${verb} std/ from ${before || "nothing"} to ${update.version}: ${update.changed.length} files changed, ${update.removed.length} removed.`
        );
    } else print(`std/ is already up to date (${update.version}).`);
    if (!args.dry_run) {
        const { regenerate } = await import("../lsp/tools/update-stdlib.ts");
        print(`Regenerated the language server's stdlib index: ${regenerate(stdDir)}.`);
        if (update.version !== before) print(`Run \`fs update-std\` to move your FeatureScripts to ${update.version}, then \`fs push\`.`);
    }
    return 0;
}

async function iconsCommand(_config: Config, args: Args): Promise<number> {
    const { screenshotPreview } = await import("./icons-node.ts");
    const paths = args.icons as string[];
    const missing = paths.filter((path) => !isFile(path));
    if (missing.length) {
        print(`No such icons: ${missing.join(", ")}`);
        return 1;
    }
    await screenshotPreview(paths, args.output);
    print(`Saved ${args.output}`);
    return 0;
}

async function gen(config: Config, args: Args): Promise<number> {
    const { runGen } = await import("./gen-main.ts");
    await (await import("./icons-geos.ts")).useGeos();
    return runGen({
        files: nodeFiles,
        config,
        dryRun: args.dry_run,
        write: (path, code) => (typeof code === "string" ? writeText(path, code) : writeBytes(path, code)),
        print,
        // As `main` reports a usage error
        error: (line) => printError(`fs: ${line.replace(/^error: /, "")}`),
        cwd: resolve(cwd())
    });
}

async function check(config: Config, args: Args): Promise<number> {
    const { isGenerated } = await import("../lsp/formatter.ts");
    const project = projectOf(config);
    const counts = new Map<string, number>();
    let files = 0;
    let fixed = 0;
    let wording = 0;
    const modules = selectModules(project, args.targets, true);
    for (let module of modules) {
        const { code: unrecorded, record } = splitRecord(readText(module.path));
        if (record !== null) {
            if (args.fix) {
                writeText(module.path, unrecorded);
                fixed++;
                print(`Removed the push record from ${displayPath(module.path)}`);
                module = project.module(module.path)!;
            } else {
                print(`${displayPath(module.path)}: error: ends with a push record from Onshape; \`fs check --fix\` removes it.`);
                counts.set("error", (counts.get("error") ?? 0) + 1);
                files++;
            }
        }
        // A snapshot keeps the project's files as they are for the checks, which look at other files many times
        let problems = project.snapshot(() => project.check(module));
        if (args.fix && problems.length && !isGenerated(basename(module.path))) {
            const { applyFixes, quickFixes } = await import("../lsp/quick-fixes.ts");
            const [source, count] = applyFixes(module.parsed.source, quickFixes(project, module, problems));
            if (count) {
                writeText(module.path, source);
                fixed += count;
                print(`Fixed ${plural(count, "problem")} in ${displayPath(module.path)}`);
                module = project.module(module.path)!;
                problems = project.snapshot(() => project.check(module));
            }
        }
        const failing = problems.filter((problem) => problem.severity !== "info");
        files += failing.length ? 1 : 0;
        wording += problems.length - failing.length;
        if (!args.wording) problems = failing;
        for (const problem of problems) {
            const [line, character] = module.position(problem.start);
            print(
                `${displayPath(module.path)}:${line + 1}:${character + 1}: ${problem.severity}: ${problem.message} [${problem.code}]`
            );
            if (problem.severity !== "info") counts.set(problem.severity, (counts.get(problem.severity) ?? 0) + 1);
        }
    }
    const featureScripts = isDir(config.codeDir)
        ? rglob(config.codeDir, (name) => name.endsWith(".fs") && !isLocal(name))
        : [];
    for (const group of duplicateFileNames(featureScripts.map((path) => relativeTo(path, config.codeDir)))) {
        print(`error: ${group.join(", ")} share a file name; a new tab is paired with its file by name, so rename all but one.`);
        counts.set("error", (counts.get("error") ?? 0) + 1);
        files += group.length;
    }
    const { orphanedStrings, stringsFiles, unknownWriteupMessages } = await import("./strings.ts");
    const allStrings = stringsFiles(project, modules);
    for (const strings of allStrings) {
        if (!strings.changed) continue;
        if (args.fix) {
            writeText(strings.path, strings.text);
            fixed++;
            print(`Updated ${displayPath(strings.path)}`);
            continue;
        }
        print(`${displayPath(strings.path)}: error: isn't the strings ${basename(strings.module.path)} shows; \`fs gen\` updates it. [strings]`);
        counts.set("error", (counts.get("error") ?? 0) + 1);
        files++;
    }
    const unknown = unknownWriteupMessages(project, modules);
    for (const { path, line, message } of unknown) {
        print(`${displayPath(path)}:${line}: error: "${message}" isn't a message ${basename(path).replace(/\.md$/, ".fs")} shows. [writeup]`);
        counts.set("error", (counts.get("error") ?? 0) + 1);
    }
    files += new Set(unknown.map(({ path }) => path)).size;
    if (!args.targets.length) {
        const orphaned = orphanedStrings(project, allStrings);
        for (const path of orphaned) print(`${displayPath(path)}: error: has no feature beside it; delete it. [strings]`);
        if (orphaned.length) counts.set("error", (counts.get("error") ?? 0) + orphaned.length);
        files += orphaned.length;
    }
    if (wording) print(`${plural(wording, "note")} on wording to review${args.wording ? "" : "; `fs check --wording` lists them"}.`);
    if (!counts.size) {
        print(fixed ? "No problems left." : "No problems found.");
        return 0;
    }
    const summary = ["error", "warning"]
        .filter((severity) => counts.get(severity))
        .map((severity) => plural(counts.get(severity)!, severity))
        .join(" and ");
    print(`${summary} in ${plural(files, "file")}.`);
    return 1;
}

async function formatFiles(config: Config, args: Args): Promise<number> {
    const { formatSource, isGenerated } = await import("../lsp/formatter.ts");
    const project = projectOf(config);
    const changed: Module[] = [];
    for (const module of selectModules(project, args.targets, true)) {
        if (isGenerated(basename(module.path))) continue;
        const source = readText(module.path).replace(/\r\n?/g, "\n");
        const formatted = formatSource(source);
        if (formatted === source) continue;
        changed.push(module);
        if (!args.check) writeText(module.path, formatted);
        print(displayPath(module.path));
    }
    if (args.check) {
        print(changed.length ? `${plural(changed.length, "file")} would be formatted.` : "Everything is formatted.");
        return changed.length ? 1 : 0;
    }
    print(changed.length ? `Formatted ${plural(changed.length, "file")}.` : "Everything is formatted.");
    return 0;
}

async function deps(config: Config, args: Args): Promise<number> {
    const project = projectOf(config);
    for (const module of selectModules(project, args.targets)) {
        print(module.relative);
        print("  imports:");
        for (const imported of module.imports) {
            let description: string;
            if (imported.isStd) description = imported.path;
            else if (imported.namespace) description = `${imported.namespace}:: ${imported.path} (not a Feature Studio)`;
            else {
                const target = project.resolve(imported);
                description = target ? target.relative : `${imported.path} (unknown)`;
            }
            print(`    ${imported.exported ? "export " : ""}${description}`);
        }
        const importers = project.importers(module);
        print("  imported by:" + (importers.length ? "" : " nothing"));
        for (const importer of importers) print(`    ${importer.relative}`);
    }
    return 0;
}

async function unused(config: Config, args: Args): Promise<number> {
    const project = projectOf(config);
    let found = 0;
    for (const usage of project.usages(selectModules(project, args.targets))) {
        if (!usage.exported || usage.otherFiles.length || usage.namedInStrings) continue;
        if (usage.localUses && !args.local) continue;
        const [line, character] = usage.module.position(usage.declaration.token.offset);
        const where = usage.localUses ? `only used in ${usage.module.relative}` : "unused";
        print(
            `${displayPath(usage.module.path)}:${line + 1}:${character + 1}: ${usage.declaration.name} (${usage.declaration.kind}) is ${where}`
        );
        found++;
    }
    if (!found) print("Every export is used.");
    return found ? 1 : 0;
}

async function mvCommand(config: Config, args: Args): Promise<number> {
    const source = args.source as string;
    let destination = args.destination as string;
    if (isDir(destination) && exists(source) && resolve(source) !== resolve(destination)) destination = join(destination, basename(source));
    const [old, now] = relativePaths(config.codeDir, [source, destination]);
    if (old === null || now === null || old === undefined || now === undefined) {
        throw new UsageError(`Both paths must be in ${displayPath(config.codeDir)}/.`);
    }
    if (exists(source)) {
        if (exists(destination)) throw new UsageError(`${args.destination} already exists.`);
        mkdirs(dirname(resolve(destination)));
        fs.renameSync(source, destination);
        print(`Moved ${old} to ${now}`);
    } else if (!exists(destination)) throw new UsageError(`Neither ${args.source} nor ${args.destination} exists.`);
    const renames = new Map([[old, now]]);
    for (const file of renameStudioFiles(config.studiosPath, renames)) {
        print(`${file} stays synced with its tab as ${renamed(file, renames)}`);
    }
    for (const file of rglob(config.codeDir, (name) => name.endsWith(".fs"))) {
        const code = readText(file);
        const updated = renamePathImports(code, renames);
        if (updated !== code) {
            writeText(file, updated);
            print(`Updated imports of it in ${displayPath(file)}`);
        }
    }
    return 0;
}

/** `fs paths`: rewrites the code folder's imports of synced tabs by element id as imports by path. */
async function pathsCommand(config: Config, args: Args): Promise<number> {
    const paths = new Map([...loadImageFiles(config.studiosPath), ...loadStudioFiles(config.studiosPath)]);
    let imports = 0;
    let files = 0;
    for (const file of rglob(config.codeDir, (name) => name.endsWith(".fs")).sort()) {
        const code = readText(file);
        const updated = toPathImports(code, paths);
        if (updated === code) continue;
        const count = countIdImports(code) - countIdImports(updated);
        imports += count;
        files += 1;
        print(`${args.dry_run ? "Would rewrite" : "Rewrote"} ${plural(count, "import")} in ${displayPath(file)}`);
        if (!args.dry_run) writeText(file, updated);
    }
    if (!files) print("Every import of a synced tab is by path.");
    else print(`${plural(imports, "import")} in ${plural(files, "file")} now import by path.`);
    return 0;
}

async function fsdocCommand(config: Config, _args: Args): Promise<number> {
    const { crawl, markdownPath } = await import("./fsdoc.ts");
    const fetchPage = async (url: string): Promise<string> => {
        const response = await globalThis.fetch(url, { signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error(`${response.status} ${response.statusText} for url: ${url}`);
        return new TextDecoder("utf-8").decode(await response.arrayBuffer());
    };
    const folder = join(config.root, "docs", "featurescripts", "fsdoc");
    const pages = await crawl(fetchPage);
    const written = new Set<string>();
    for (const [page, markdown] of [...pages].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
        const path = join(folder, markdownPath(page));
        mkdirs(dirname(path));
        if (!exists(path) || readText(path).replace(/\r\n?/g, "\n") !== markdown) {
            writeText(path, markdown);
            print(`Wrote ${displayPath(path)}`);
        }
        written.add(path);
    }
    // Pages FsDoc no longer has
    for (const path of rglob(folder, (name) => name.endsWith(".md"))) {
        if (!written.has(path) && basename(path) !== "README.md") {
            unlink(path);
            print(`Deleted ${displayPath(path)}`);
        }
    }
    print(`${plural(pages.size, "page")} in ${displayPath(folder)}.`);
    return 0;
}

async function cotsCommand(_config: Config, args: Args): Promise<number> {
    const { CotsError, FrcDesign, find } = await import("./cots.ts");
    const library = new FrcDesign(args.library, args.days);
    try {
        const parts = find(await library.parts(), args.query).slice(0, Math.max(0, args.limit));
        if (!parts.length) {
            print("No parts match.");
            return 1;
        }
        const width = Math.max(...parts.map((part) => String(part.uses).length));
        for (const part of parts) {
            const vendors = part.vendors.length ? ` [${part.vendors.join(", ")}]` : "";
            print(`${String(part.uses).padStart(width)}  ${part.name} (${part.group})${vendors}`);
            if (args.details) {
                for (const line of await library.options(part)) print(`${"".padStart(width)}    ${line}`);
                for (const record of await library.records(part)) {
                    if (record.partNumber) {
                        const options = record.options ? ` [${record.options}]` : "";
                        const name = record.name === undefined || record.name === null ? "None" : record.name;
                        print(`${"".padStart(width)}    ${record.partNumber}: ${name}${options} ${record.url || ""}`.trimEnd());
                    }
                }
            }
        }
    } catch (error) {
        if (error instanceof CotsError) throw new UsageError(error.message);
        throw error;
    }
    return 0;
}

async function librariesCommand(config: Config, args: Args): Promise<number> {
    const { CotsError } = await import("./cots.ts");
    const { libraryGroups, setsWithoutGroup, withGroups } = await import("./library-groups.ts");
    try {
        const listed = config.documents.filter((document) => document.role === Role.FRONTEND);
        const groups = await libraryGroups(new Map(listed.map(({ documentId, name }) => [documentId, name])));
        const stranded = setsWithoutGroup(config, groups);
        if (stranded.length) {
            throw new UsageError(`Give these part sets another frontend first; theirs is no longer a group: ${stranded.join(", ")}.`);
        }
        const path = join(config.root, CONFIG_FILE);
        const toml = nodeFiles.readText(path);
        const updated = withGroups(toml, groups);
        const names = new Set(listed.map(({ name }) => name));
        for (const { name, title } of groups) if (!names.has(name)) print(`${name}: ${title}`);
        if (updated === toml) print(`fs.toml lists all ${groups.length} groups.`);
        else if (args.dry_run) print("fs.toml is out of date.");
        else {
            writeText(path, updated);
            print(`Listed ${groups.length} groups in fs.toml.`);
        }
    } catch (error) {
        if (error instanceof CotsError) throw new UsageError(error.message);
        throw error;
    }
    return 0;
}

async function storesCommand(config: Config, args: Args): Promise<number> {
    const { STORES, StoreError, dumpSnapshot, loadStore, searchStores, snapshotPath, storeOf, syncStore } =
        await import("./stores.ts");
    try {
        if (args.action === "sync") {
            const stores = args.words.length ? args.words.map(storeOf) : STORES;
            for (const store of stores) {
                const snapshot = await syncStore(store, loadStore(nodeFiles, config.codeDir, store.vendor), {
                    full: args.full,
                    log: print
                });
                const path = snapshotPath(config.codeDir, store.vendor);
                mkdirs(dirname(path));
                writeText(path, dumpSnapshot(snapshot));
                print(`${store.name}: ${snapshot.products.length} products in ${relativeTo(path, config.root)}.`);
            }
            return 0;
        }
        const vendors: string[] = args.vendor?.length
            ? args.vendor.map((vendor: string) => storeOf(vendor).vendor)
            : STORES.map((store) => store.vendor);
        const snapshots = vendors.flatMap((vendor) => loadStore(nodeFiles, config.codeDir, vendor) ?? []);
        if (!snapshots.length) throw new UsageError("No stores are synced; run `fs stores sync` first.");
        const found = searchStores(snapshots, args.words.join(" "), args.descriptions);
        if (!found.length) {
            print("No products match.");
            return 1;
        }
        for (const { vendor, product, variants } of found.slice(0, Math.max(0, args.limit))) {
            print(`${vendor}  ${product.title}  ${product.url}`);
            for (const variant of variants) {
                const title = variant.title === "Default Title" ? "" : `  ${variant.title}`;
                const stock = variant.available ? "" : "  (unavailable)";
                const price = variant.price ? `  $${variant.price}` : "";
                print(`    ${variant.sku || "(no SKU)"}${price}${title}${stock}`);
            }
        }
        if (found.length > args.limit) print(`…and ${found.length - args.limit} more; --limit lists more.`);
    } catch (error) {
        if (error instanceof StoreError) throw new UsageError(error.message);
        throw error;
    }
    return 0;
}

async function stepCommand(_config: Config, args: Args): Promise<number> {
    const { StepError, StepFile } = await import("./step.ts");
    let trimmed: string;
    try {
        if (!isFile(args.file)) {
            throw new UsageError(
                isDir(args.file)
                    ? `[Errno 21] Is a directory: '${args.file}'`
                    : `[Errno 2] No such file or directory: '${args.file}'`
            );
        }
        trimmed = new StepFile(readText(args.file)).trimmed(args.z ?? null);
    } catch (error) {
        if (error instanceof StepError) throw new UsageError(error.message);
        throw error;
    }
    writeText(args.output, trimmed);
    print(`Saved ${args.output} (${Math.floor(trimmed.length / 1024)} KB)`);
    return 0;
}

async function evaluate(config: Config, args: Args): Promise<number> {
    const { Evaluator, FSError, toDisplay } = await import("../eval/index.ts");
    try {
        print(toDisplay(new Evaluator(nodeFiles, config.root).eval(args.expression, args.module)));
    } catch (error) {
        if (error instanceof FSError) {
            printError(`Error: ${error.message}`);
            return 1;
        }
        throw error;
    }
    return 0;
}

async function audit(config: Config, args: Args): Promise<number> {
    const { auditFeature } = await import("./audit.ts");
    const { loadFeature } = await import("./ui.ts");
    const { loadPartSetViews } = await import("./configurations-node.ts");
    const { featureParts, featureStudios, parseChoices } = await import("./render.ts");
    const path = args.file as string;
    if (!isFile(path)) throw new UsageError(`${args.file} isn't a file.`);
    const feature: string | null = args.feature ?? null;
    const choices = parseChoices((args.set as string[]) ?? []);
    // Fails for a file whose feature isn't named before building its parts, which takes a while
    loadFeature(projectOf(config), config.stdDir, path, feature);
    const built = await featureParts(config, path, feature, choices);
    const app = built && (await import("./app-preview.ts").then(async ({ appPreview }) => appPreview(config, await featureStudios(config, path, feature), built.open)));
    const { page, summary, parts, warnings } = auditFeature(config, projectOf(config), path, {
        feature,
        theme: args.theme,
        artifact: args.artifact,
        views: await loadPartSetViews(config, nodeFiles, path),
        parts: built?.parts,
        open: built?.open ?? { "": choices },
        app
    });
    const output = args.output ? (args.output as string) : join(config.root, ".fs-audit", `${args.feature || stem(path)}.html`);
    mkdirs(dirname(resolve(output)));
    writeText(output, page);
    print(`Wrote ${displayPath(output)}: ${summary}`);
    for (const warning of warnings) print(`Warning: ${warning}`);
    for (const { target, status } of parts) if (status) print(`${status.type === "ERROR" ? "FAILED" : status.type} ${target}: ${status.message}`);
    if (args.open) {
        const { openInVsCode } = await import("./audit-node.ts");
        print(openInVsCode(config.root, resolve(path), feature));
    }
    return 0;
}

async function render(config: Config, args: Args): Promise<number> {
    const { renderCommand } = await import("./render.ts");
    return renderCommand(config, {
        targets: (args.targets as string[]) ?? [],
        set: (args.set as string[]) ?? [],
        each: (args.each as string[]) ?? [],
        all: Boolean(args.all),
        checkAll: Boolean(args.check_all),
        step: Boolean(args.step),
        view: args.view as string,
        size: args.size as number,
        limit: args.limit as number,
        output: args.output as string | undefined,
        artifact: Boolean(args.artifact),
        noPage: Boolean(args.no_page),
        title: args.title as string | undefined
    });
}

async function runFeatureCommand(config: Config, args: Args): Promise<number> {
    const { runCommand } = await import("./run.ts");
    return runCommand(config, projectOf(config), {
        file: featureFile(args),
        feature: (args.feature as string | null) ?? undefined,
        choices: settings(args),
        scene: (args.scene as string | null) ?? undefined,
        step: Boolean(args.step),
        view: args.view as string,
        size: args.size as number,
        output: (args.output as string | null) ?? undefined,
        live: Boolean(args.live),
        port: (args.port as number | null) ?? undefined
    });
}

function featureFile(args: Args): string {
    const path = args.file as string;
    if (!isFile(path)) throw new UsageError(`${args.file} isn't a file.`);
    return path;
}

/** `--set`'s values, by name. */
function settings(args: Args): Map<string, string> {
    const found = new Map<string, string>();
    for (const setting of args.set as string[]) {
        const [name, separator, value] = partition(setting, "=");
        if (!separator) throw new UsageError(`--set takes NAME=VALUE, not ${pyRepr(setting)}.`);
        found.set(name.trim(), value.trim());
    }
    return found;
}

async function tableCommand(config: Config, args: Args): Promise<number> {
    const { findTables, findUses, sourceEvaluator, toHtml, toMarkdown, toText } = await import("./lookup-tables.ts");
    const { Evaluator } = await import("../eval/index.ts");
    const project = projectOf(config);
    const evaluator = new Evaluator(nodeFiles, config.root);
    const tables: any[] = [];
    const names = args.name as string[];
    for (const module of selectModules(project, args.targets)) {
        // Only files which could hold one, as evaluating every constant everywhere is slow
        if (!readText(module.path).includes('"entries"')) continue;
        const source = sourceEvaluator(project, config.stdDir, module.path);
        for (const found of findTables(evaluator, module.path, config.codeDir, source)) {
            if (!names.length || names.some((name) => found.name.toLowerCase().includes(name.toLowerCase()))) tables.push(found);
        }
    }
    if (!tables.length) {
        print("No lookup tables found.");
        return 1;
    }
    findUses(nodeFiles, tables, config.codeDir);
    if (args.html) {
        writeText(args.html, toHtml(tables));
        print(`Wrote ${tables.length} tables to ${displayPath(args.html)}`);
    } else if (args.md) print(toMarkdown(tables));
    else print(toText(tables));
    return 0;
}

async function uiCommand(config: Config, args: Args): Promise<number> {
    const { renderFeature } = await import("./ui.ts");
    const path = featureFile(args);
    const overrides = settings(args);
    const [page, warnings] = renderFeature(projectOf(config), config.stdDir, path, args.feature ?? null, overrides, {
        theme: args.theme
    });
    if (args.output === "-") {
        // For the VS Code extension's preview
        for (const warning of warnings) printError(`Warning: ${warning}`);
        print(page);
        return 0;
    }
    for (const warning of warnings) print(`Warning: ${warning}`);
    const output = (args.output as string | null) || (args.feature || stem(path)) + ".png";
    if (args.html) writeText(withSuffix(output, ".html"), page);
    const { screenshot } = await import("./ui-node.ts");
    screenshot(page, output);
    print(`Saved ${output}`);
    return 0;
}

function pyRepr(text: string): string {
    const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
    const escaped = text.replace(/\\/g, "\\\\");
    return quote + (quote === "'" ? escaped.replace(/'/g, "\\'") : escaped) + quote;
}

async function refsCommand(config: Config, args: Args): Promise<number> {
    const project = projectOf(config);
    const found = project.snapshot(() => {
        const local = project.referencesToName(args.name);
        return local.length ? local : project.stdReferencesToName(args.name);
    });
    if (!found.length) {
        print(`Nothing called ${args.name} is declared at the top level of a FeatureScript or std.`);
        return 1;
    }
    for (const [module, declaration, references] of found) {
        const [line, character] = module.position(declaration.token.offset);
        print(`${declaration.name} (${declaration.kind}) defined at ${displayPath(module.path)}:${line + 1}:${character + 1}`);
        for (const [owner, token] of references) {
            const [line, character] = owner.position(token.offset);
            print(`  ${displayPath(owner.path)}:${line + 1}:${character + 1}: ${owner.lineText(line).trim()}`);
        }
        if (!references.length) print("  (unused)");
    }
    return 0;
}

async function docCommand(config: Config, args: Args): Promise<number> {
    const hover = await import("../lsp/hover.ts");
    const { stdlib } = await import("../lsp/stdlib.ts");
    const project = projectOf(config);
    const sections: string[] = [];
    project.snapshot(() => {
        for (const module of project.modules()) {
            for (const declaration of module.topLevel.get(args.name) ?? []) {
                sections.push(`${hover.declarationMarkdown(module.parsed, declaration)}\n\nFrom ${displayPath(module.path)}`);
            }
        }
    });
    for (const symbol of stdlib().lookup(args.name)) {
        if (symbol.parent === null || symbol.parent === undefined) {
            sections.push(hover.stdlibMarkdown(symbol) + `\n\nFrom std's ${symbol.module}`);
        }
    }
    if (!sections.length) {
        print(`Nothing called ${args.name} is declared at the top level of a FeatureScript or std.`);
        return 1;
    }
    print(sections.join("\n\n---\n\n"));
    return 0;
}

async function renameCommand(config: Config, args: Args): Promise<number> {
    const { RenameError } = await import("../lsp/project.ts");
    const { isGenerated } = await import("../lsp/formatter.ts");
    const project = projectOf(config);
    const file: string | null = args.file ?? null;
    const edits = project.snapshot(() => {
        const found = project
            .referencesToName(args.name)
            .filter(([module]) => file === null || resolve(module.path) === resolve(file))
            .map(([module, declaration]) => [module, declaration] as const);
        if (!found.length) {
            print(
                `Nothing called ${args.name} is declared at the top level of a FeatureScript` + (file ? ` in ${file}.` : ".")
            );
            return null;
        }
        if (found.length > 1) {
            const places = found.map(([module]) => displayPath(module.path)).join(", ");
            throw new UsageError(`${args.name} is declared in ${places}; choose one with --file.`);
        }
        const [module, declaration] = found[0]!;
        try {
            return project.renameEdits(module, declaration.token.offset, args.new_name);
        } catch (error) {
            if (error instanceof RenameError) throw new UsageError(error.message);
            throw error;
        }
    });
    if (edits === null) return 1;
    const generated = [...edits.keys()].filter((path) => isGenerated(basename(path)));
    if (generated.length) {
        throw new UsageError(
            `${args.name} is used in generated files (${generated.map(displayPath).join(", ")}): rename it ` +
                "in their definitions, and run fs gen."
        );
    }
    let count = 0;
    for (const spans of edits.values()) count += spans.length;
    for (const [path, spans] of [...edits].sort(([a], [b]) => comparePathStrings(a, b))) {
        if (!args.dry_run) {
            let source = readText(path);
            for (const [start, end] of [...spans].reverse()) source = source.slice(0, start) + args.new_name + source.slice(end);
            writeText(path, source);
        }
        print(`${args.dry_run ? "Would update" : "Updated"} ${displayPath(path)} (${spans.length})`);
    }
    print(`${args.dry_run ? "Would rename" : "Renamed"} ${args.name} to ${args.new_name}: ${count} uses in ${edits.size} files.`);
    return 0;
}

function comparePathStrings(a: string, b: string): number {
    const x = a.split("/");
    const y = b.split("/");
    for (let index = 0; index < Math.min(x.length, y.length); index++) {
        if (x[index]! < y[index]!) return -1;
        if (x[index]! > y[index]!) return 1;
    }
    return x.length - y.length;
}

function projectOf(config: Config): Project {
    return config.project(nodeFiles);
}

/**
 * The modules matching targets (.fs files, folders, or file names), or every module. Local files (like
 * `example.local.fs`, kept for reference) are only included when they're named. With `scripts`, the scripts Onshape
 * evaluates are modules too, for the commands which only read and format files.
 */
export function selectModules(project: Project, targets: string[], scripts = false): Module[] {
    const modules = scripts ? [...project.modules(), ...project.scriptModules()] : project.modules();
    if (!targets.length) return modules.filter((module) => !isLocal(basename(module.path)));
    const folders = [project.codeDir, ...(scripts ? project.scriptDirs : [])].map((folder) => resolve(folder));
    const selected: Module[] = [];
    for (const target of targets) {
        const path = resolve(target);
        let matched: Module[];
        if (folders.some((folder) => path === folder || isInside(folder, path))) {
            matched = modules.filter(
                (module) => module.path === path || (isInside(path, module.path) && !isLocal(basename(module.path)))
            );
        } else {
            matched = modules.filter((module) => target === basename(module.path) || target === stem(module.path));
        }
        if (!matched.length) throw new UsageError(`No FeatureScript matches "${target}".`);
        for (const module of matched) if (!selected.includes(module)) selected.push(module);
    }
    return selected;
}

/**
 * What reaches the document a url names: a document in [documents] with its own keys, else the usual keys.
 */
function apiFor(workspace: Workspace, url: string): [OnshapeRemote["api"], ReturnType<typeof urlToElementPath>] {
    const path = urlToElementPath(url);
    const document = workspace.config.documents.find((each) => each.documentId === path.documentId);
    const remote = document !== undefined ? workspace.remoteFor(document) : workspace.remote;
    if (!(remote instanceof OnshapeRemote)) throw new Error("configuration and features need Onshape itself");
    return [remote.api, path];
}

async function configurationCommand(workspace: Workspace, args: Args): Promise<number> {
    const { getConfiguration } = await import("../onshape-api/endpoints.ts");
    print(jsonDumps(await getConfiguration(...apiFor(workspace, args.url)), 1));
    return 0;
}

async function featuresCommand(workspace: Workspace, args: Args): Promise<number> {
    const { getFeatures } = await import("../onshape-api/endpoints.ts");
    print(jsonDumps(await getFeatures(...apiFor(workspace, args.url)), 1));
    return 0;
}

/** `fs build SET`: a part set's test Part Studios, in the backend or (`--to`) another backend. */
async function buildCommand(workspace: Workspace, args: Args): Promise<number> {
    const { partSetScript, runBuild, runDiagnose } = await import("./parts.ts");
    const config = workspace.config;
    const partSet = config.findPartSet(args.part_set);
    const document = args.to
        ? config.findDocument(args.to, Role.BACKEND)
        : ((args.branch_document as Document | undefined) ?? config.backendDocument);
    const remote = workspace.remoteFor(document);
    const instance = await workspace.instanceOf(document);
    const where = document.equals(config.backendDocument) ? "the backend document" : document.name;
    if (args.diagnose) {
        if (!args.yes) {
            await confirm(
                `This writes the ${partSet.name} configurations in stages to \`<Part> (DIAGNOSE)\` Part Studios in ` +
                    `${where}, stopping at the first stage Onshape refuses.`
            );
        }
        for (const [studio, diagnosis] of await runDiagnose(workspace, partSet, remote, instance)) {
            print(`${studio.tabName}: ${tabUrl(document, instance, diagnosis.elementId)}`);
            if (diagnosis.features !== null && diagnosis.features !== undefined) {
                print(`  Its (TEST) tab's features: ${diagnosis.features.join(", ") || "none"}`);
            }
            for (const stage of diagnosis.accepted) print(`  accepted ${stage}`);
            if (diagnosis.refused !== null && diagnosis.refused !== undefined) {
                const [stage, error] = diagnosis.refused;
                print(`  refused ${stage}: ${error}`);
            }
        }
        return 0;
    }
    if (!args.yes) {
        await confirm(
            `This builds the ${partSet.name} Part Studios in ${where}, named \`<Part> (TEST)\`, replacing any ` +
                "configuration they have."
        );
    }
    let feature;
    if (!document.equals(config.backendDocument)) {
        // Its FeatureScript, with what it imports, as `fs push --to` pushes it, which the studios are built from
        const { planPushTo, runPushTo } = await import("./push-to.ts");
        const script = await partSetScript(workspace, partSet);
        const plan = await planPushTo(config, remote, document, instance, [script]);
        print(`Pushing ${plan.studios.map((tab) => tab.path).join(", ")} to ${document.name}...`);
        await runPushTo(remote, plan);
        const pushed = plan.studios.find((tab) => resolve(tab.file) === resolve(script))!;
        feature = (await remote.listStudios(instance)).find((each) => each.elementId === pushed.elementId);
    }
    for (const [studio, built] of await runBuild(workspace, partSet, remote, instance, feature)) {
        print(
            `${studio.tabName} (${built.created ? "created" : "updated"}, ${built.status}): ` +
                tabUrl(document, instance, built.elementId)
        );
    }
    return 0;
}

function tabUrl(document: Document, instance: InstancePath, elementId: string): string {
    return `${document.baseUrl}/documents/${instance.documentId}/w/${instance.instanceId}/e/${elementId}`;
}

type Command<T> = (target: T, args: Args) => Promise<number>;

// Offline commands which change fs-studios.json or .fs-cache.json, so hold their lock (see `stateLock`)
const STATE_COMMANDS = new Set(["mv", "paths", "unlink", "mark-released"]);

// Commands which don't need Onshape
const OFFLINE_COMMANDS: Record<string, Command<Config>> = {
    check,
    // Online with --run
    releases: releasesCommand,
    format: formatFiles,
    mv: mvCommand,
    paths: pathsCommand,
    ui: uiCommand,
    eval: evaluate,
    table: tableCommand,
    audit,
    render,
    run: runFeatureCommand,
    deps,
    strings: stringsCommand,
    unused,
    refs: refsCommand,
    rename: renameCommand,
    doc: docCommand,
    gen,
    icons: iconsCommand,
    cots: cotsCommand,
    libraries: librariesCommand,
    stores: storesCommand,
    fsdoc: fsdocCommand,
    step: stepCommand,
    unlink: unlinkCommand,
    "mark-released": markReleased
};

const COMMANDS: Record<string, Command<Workspace>> = {
    push,
    pull,
    sync,
    status,
    diff,
    changes,
    "update-std": updateStd,
    "pull-std": pullStd,
    release,
    deprecate,
    publish,
    post,
    releases: runReleases,
    tabs: tabsCommand,
    link,
    build: buildCommand,
    configuration: configurationCommand,
    features: featuresCommand
};

// Helpers

/** Pushes studios. quiet leaves out "Nothing to push." (when images were pushed). */
async function doPush(workspace: Workspace, studios: Studio[], dryRun: boolean, quiet = false): Promise<number> {
    if (!studios.length) {
        if (!quiet) print("Nothing to push.");
        return 0;
    }
    const verb = dryRun ? "Would push" : "Pushing";
    for (const studio of studios) print(`${verb} ${studio.path}${studio.remote === null ? " (new)" : ""}`);
    if (dryRun) return 0;
    await workspace.pushStudios(studios);
    print(`Pushed ${plural(studios.length, "Feature Studio")}.`);
    return 0;
}

/**
 * Pushes images. Returns the studios importing them which weren't being pushed, to push too, so Onshape's copies
 * import the versions just pushed (and the new tabs of images whose tabs were deleted in Onshape).
 */
async function doPushImages(
    images: Images,
    toPush: Image[],
    studios: Studio[],
    pushing: Studio[],
    dryRun: boolean
): Promise<Studio[]> {
    if (!toPush.length) return [];
    const verb = dryRun ? "Would push" : "Pushing";
    for (const image of toPush) print(`${verb} ${image.path}${image.remote === null ? " (new)" : ""}`);
    if (dryRun) return [];
    const imports = await images.push(toPush);
    print(`Pushed ${plural(toPush.length, "image")}.`);
    const scanned = new Map(studios.map((studio) => [studio.path, studio]));
    const extra: Studio[] = [];
    const importers = new Set(images.retarget(imports));
    for (const image of toPush) {
        for (const path of images.workspace.importers(image.remote!.elementId, image.path)) importers.add(path);
    }
    for (const path of [...importers].sort()) {
        const studio = scanned.get(path);
        if (studio === undefined || studio.localCode === null) {
            print(`Note: ${path} imports an image just pushed; run \`fs push\` on it to import its new version.`);
            continue;
        }
        // Compared with Onshape as it was before the retarget, so pushing it can't overwrite changes made there
        if (!pushing.includes(studio)) await images.workspace.check(studio);
        studio.localCode = readText(studio.file);
        if (!pushing.includes(studio) && studio.status === Status.IN_SYNC) extra.push(studio);
    }
    return extra;
}

async function doPullImages(images: Images, toPull: Image[], dryRun: boolean): Promise<void> {
    if (!toPull.length) return;
    if (dryRun) {
        for (const image of toPull) print(`Would pull ${image.path}${image.saved ? "" : " (new)"}`);
        return;
    }
    await images.pull(toPull);
    for (const image of toPull) print(`Pulled ${image.path}`);
    print(`Pulled ${plural(toPull.length, "image")}.`);
}

function existsLocally(item: Item): boolean {
    return (item instanceof Studio ? item.localCode : item.localData) !== null;
}

function checkPathImports(workspace: Workspace, studios: Studio[], images: string[] = []): void {
    const problems = [...workspace.pathImportProblems(studios, images), ...workspace.staleImportProblems(studios)];
    if (problems.length) throw new UsageError("Can't push:\n  " + problems.join("\n  "));
}

/**
 * Picks the tabs of deleted files to delete, skipping any another file still imports. Lists them and asks for
 * confirmation (unless yes or dryRun), so call this before changing anything. If there are `fresh` files too, which
 * might be the deleted ones renamed, says how to keep the deleted ones' tabs. Returns the studios to delete, and 1 if
 * any were skipped.
 */
async function planDeletes(
    workspace: Workspace,
    studios: Item[],
    dryRun: boolean,
    yes: boolean,
    fresh: Item[] = []
): Promise<[Item[], number]> {
    const toDelete: Item[] = [];
    for (const studio of studios) {
        const importers = workspace.importers(studio.remote!.elementId);
        if (studio.released) {
            print(
                `Skipping deleting ${studio.path} in Onshape: it's released, and Part Studios using its feature only ` +
                    "update to versions of the same tab. Restore the file, or retire the feature with `fs deprecate`."
            );
        } else if (importers.length) {
            print(`Skipping deleting ${studio.path} in Onshape: it's still imported by ${importers.join(", ")}.`);
        } else toDelete.push(studio);
    }
    const skipped = toDelete.length < studios.length ? 1 : 0;
    const verb = dryRun ? "Would delete" : "Will delete";
    for (const studio of toDelete) print(`${verb} the ${studio.name} tab in Onshape (${studio.path} was deleted)`);
    if (toDelete.length && fresh.length) {
        print(
            `If ${toDelete.length === 1 ? "it was" : "any were"} renamed to ` +
                fresh.map((studio) => studio.path).join(", ") +
                " rather than deleted, run `fs mv OLD NEW` first, so the tab (which documents import by id) is kept."
        );
    }
    if (toDelete.length && !dryRun && !yes) {
        await confirm(`This deletes ${plural(toDelete.length, "tab")} in Onshape; Part Studios using their features will break.`);
    }
    return [toDelete, skipped];
}

/**
 * Leaves out released studios whose tabs were deleted in Onshape, since recreating them would make new tabs (see
 * `loadReleased`). Returns the rest, and 1 if any were left out.
 */
function skipRecreatingReleased(studios: Studio[]): [Studio[], number] {
    const kept: Studio[] = [];
    for (const studio of studios) {
        if (studio.released && studio.remote === null) {
            print(
                `Skipping ${studio.path}: it's released, but its tab was deleted in Onshape, and Part Studios using ` +
                    "its feature can't update to a new tab. Restore the tab from the document's history, or run " +
                    "`fs mark-released --remove` on it to make a new one anyway."
            );
        } else kept.push(studio);
    }
    return [kept, kept.length < studios.length ? 1 : 0];
}

async function doDelete(workspace: Workspace, studios: Item[], dryRun: boolean, images: Images | null = null): Promise<void> {
    if (dryRun || !studios.length) return;
    await workspace.deleteStudios(studios.filter((studio): studio is Studio => studio instanceof Studio));
    if (images !== null) await images.delete(studios.filter((image): image is Image => image instanceof Image));
    print(`Deleted ${plural(studios.length, "tab")}.`);
}

/** Pulls studios. quiet leaves out "Nothing to pull." (when images were pulled). */
async function doPull(workspace: Workspace, studios: Studio[], dryRun: boolean, quiet = false): Promise<number> {
    if (!studios.length) {
        if (!quiet) print("Nothing to pull.");
        return 0;
    }
    if (dryRun) {
        for (const studio of studios) print(`Would pull ${studio.path}${studio.located ? "" : " (new)"}`);
        return 0;
    }
    await workspace.pullStudios(studios);
    for (const studio of studios) print(`Pulled ${studio.path}`);
    print(`Pulled ${plural(studios.length, "Feature Studio")}.`);
    return 0;
}

/** Writes import versions Onshape changed into local files. Returns the studios updated. */
function applyImportUpdates(workspace: Workspace, studios: Studio[], dryRun: boolean): Studio[] {
    if (dryRun) {
        for (const studio of studios) if (studio.importUpdates.size) print(`Would update import versions in ${studio.path}`);
        return [];
    }
    const updated = workspace.applyImportUpdates(studios);
    for (const studio of updated) print(`Updated import versions in ${studio.path} to match Onshape`);
    return updated;
}

/** Reports studios which were skipped. Returns 1 if anything was skipped. */
function reportSkipped(studios: Item[], reasons: Partial<Record<Status, string>>, skip: Status[] = []): number {
    const skipped = studios.filter((studio) => studio.status in reasons && !skip.includes(studio.status));
    for (const studio of skipped) {
        print(`Skipping ${studio.path}${studio.reason ? ` (${studio.reason})` : ""}: ${reasons[studio.status]}.`);
    }
    return skipped.length ? 1 : 0;
}

function note(studios: Item[], status: Status, message: string): void {
    for (const studio of select(studios, status)) print(`Note: ${studio.path} ${message}.`);
}

export async function confirm(warning: string): Promise<void> {
    if (!terminal.isatty()) throw new UsageError("Refusing to continue without confirmation; pass --yes.");
    const answer = (await terminal.input(`${warning} Continue? [y/N] `)).trim().toLowerCase();
    if (answer !== "y") throw new UsageError("Aborted.");
}

/** Asks a yes or no question whose answer defaults to yes. null without a terminal to ask in. */
export async function ask(question: string): Promise<boolean | null> {
    if (!terminal.isatty()) return null;
    return ["", "y", "yes"].includes((await terminal.input(`${question} [Y/n] `)).trim().toLowerCase());
}

function plural(count: number, noun: string): string {
    return `${count} ${noun}${count !== 1 ? "s" : ""}`;
}

export async function run(): Promise<void> {
    process.on("SIGINT", () => {
        printError("fs: interrupted");
        process.exit(130);
    });
    try {
        process.exitCode = await main();
    } finally {
        await reportCalls(process.argv[2] ?? "");
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await run();
