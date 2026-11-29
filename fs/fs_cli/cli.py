"""The `fs` command: keeps the FeatureScripts in this repo in sync with the backend document, and
releases FeatureScripts and part sets to their frontend documents (or, to try them out, to a library).

The repo is the source of truth, so `fs push` is the everyday command. `fs pull` and
`fs sync` exist for the occasional edit made directly in Onshape. Images (for icons) are synced with
image tabs the same way (see fs/fs_cli/images.py). The documents are named in [tool.fs.documents] (see fs/fs_cli/config.py).
"""

from __future__ import annotations

import argparse
import collections
import difflib
import json
import os
import pathlib
import sys

from fs_lsp.formatter import format_source, is_generated
from fs_lsp.project import Module, Project

from fs_cli.branches import BranchError, check_main_branch, check_synced_with_origin
from fs_cli.config import Config, ConfigError, Document, PartSet, Role, load_config
from fs_cli.release_files import RELEASES_FOLDER, ReleaseFileError, pending
from fs_cli.gen import GenerateError, generate
from fs_cli.git import commit_all, commit_paths, file_at, has_tag, is_clean, is_repository
from fs_cli.images import Image, Images
from fs_cli.release import (
    DEPRECATED,
    deprecated_name,
    check_release_document,
    find_studio,
    frontend_document,
    plan_deprecate,
    plan_release,
    release_tag,
    run_deprecate,
    run_release,
    tag_release,
    tag_versions,
    soft_releases,
)
from fs_cli.remote import OnshapeRemote, Remote, file_name_for, is_local
from fs_cli.renames import (
    relative_paths,
    rename_path_imports,
    rename_studio_files,
    renamed,
)
from fs_cli.state import State, StudioState, load_image_files, state_lock
from fs_cli.std import StdMetadata, pull_from_mirror, pull_from_onshape
from fs_cli.strings import user_strings
from fs_cli.ui import UiError, render_feature, screenshot
from fs_cli.versions import (
    VersionType,
    feature_name_for,
    latest_release,
)
from fs_cli.workspace import (
    HINTS,
    PULLABLE,
    PUSHABLE,
    Status,
    Studio,
    UsageError,
    Workspace,
    apply_to_files,
    select,
    update_std_version,
)
from onshape_api.exceptions import ApiError
from onshape_api.paths.instance_type import InstanceType
from onshape_api.paths.paths import InstancePath, path_to_url

# Released tabs are never deleted or recreated (see `load_released`)
RELEASED_HINTS = {
    Status.DELETED_LOCALLY: "restore the file, or fs deprecate it",
    Status.DELETE_CONFLICT: "fs pull --force restores the file, or fs deprecate it",
    Status.DELETED_IN_ONSHAPE: "restore the tab from the document's history",
}
CONFLICT = "changed both locally and in Onshape; see `fs diff`, then `fs pull --force` or `fs push --force`"
DELETE_CONFLICT = "was deleted locally but changed in Onshape; `fs push --force` deletes the tab, or `fs pull --force` restores the file"


def make_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="fs",
        description="Push the FeatureScripts in this repo to the backend document in Onshape, pull changes made in "
        "Onshape, build part sets, and release FeatureScripts and part sets to their frontend documents (or to a library).",
    )
    parser.add_argument(
        "-l", "--log", action="store_true", help="log Onshape API requests"
    )
    # No default: pushing changes Onshape, so it's only ever asked for by name (a mistyped command is an error)
    commands = parser.add_subparsers(dest="command", metavar="command", required=True)

    def command(name: str, help: str, targets: bool = True) -> argparse.ArgumentParser:
        subparser = commands.add_parser(name, help=help, description=help + ".")
        if targets:
            subparser.add_argument(
                "targets",
                nargs="*",
                metavar="target",
                help=".fs files, images, folders, or Feature Studio or image names (default: everything)",
            )
        return subparser

    def dry_run(subparser: argparse.ArgumentParser) -> None:
        subparser.add_argument(
            "-n",
            "--dry-run",
            action="store_true",
            help="show what would happen without changing anything",
        )

    def no_push_tags(subparser: argparse.ArgumentParser) -> None:
        subparser.add_argument(
            "--no-push-tags",
            action="store_true",
            help="tag releases in git, but don't push the tags to origin",
        )

    def yes_to_deletes(subparser: argparse.ArgumentParser) -> None:
        subparser.add_argument(
            "-y",
            "--yes",
            action="store_true",
            help="don't ask to confirm deleting tabs whose files were deleted",
        )

    push = command(
        "push",
        "push local changes to Onshape, deleting the tabs of deleted files",
    )
    push.add_argument(
        "-f", "--force", action="store_true", help="overwrite changes made in Onshape"
    )
    push.add_argument(
        "--no-commit",
        action="store_true",
        help="don't commit what was pushed (with its imports by id, from Onshape) to git",
    )
    push.add_argument(
        "--to",
        metavar="DOC",
        help="push the targets (FeatureScripts), and every studio and image they import, to another backend document in "
        "[tool.fs.documents] instead, to try them there: tabs are matched by name, and nothing local changes or is committed",
    )
    dry_run(push)
    yes_to_deletes(push)

    pull = command("pull", "pull changes made in Onshape into the repo")
    pull.add_argument(
        "-f", "--force", action="store_true", help="overwrite local changes"
    )
    dry_run(pull)

    sync = command(
        "sync", "push local changes and pull Onshape changes, skipping conflicts"
    )
    dry_run(sync)
    yes_to_deletes(sync)

    command("status", "show how the repo differs from Onshape").add_argument(
        "-a", "--all", action="store_true", help="also list studios which are in sync"
    )
    command("diff", "show differences between Onshape and the repo")
    strings_command = command(
        "strings",
        "list the strings a FeatureScript shows users (names, descriptions, errors, ...), with those of what it imports",
        targets=False,
    )
    strings_command.add_argument("script", help="the .fs file or Feature Studio name, e.g. robotShaft")
    changes_command = command(
        "changes",
        "show what changed in a FeatureScript, and the Feature Studios it imports, since its last release",
        targets=False,
    )
    changes_command.add_argument("script", help="the .fs file or Feature Studio name, e.g. robotShaft")
    changes_command.add_argument(
        "--stat", action="store_true", help="only list the files which changed, with how many lines did"
    )
    update_std = command(
        "update-std",
        "update FeatureScript versions and std imports to the std version in std/",
    )
    update_std.add_argument(
        "--latest",
        action="store_true",
        help="use the latest std version in Onshape instead (1 API call)",
    )
    update_std.add_argument(
        "-p", "--push", action="store_true", help="push to Onshape after updating"
    )

    pull_std = command(
        "pull-std",
        "update std/ to the latest Onshape std library, and the language server's index of it",
        targets=False,
    )
    pull_std.add_argument(
        "--from-onshape",
        action="store_true",
        help="download changed files from Onshape (1 API call each) instead of the GitHub mirror",
    )
    pull_std.add_argument(
        "-y", "--yes", action="store_true", help="don't ask to confirm API usage"
    )
    dry_run(pull_std)

    command(
        "check",
        "check FeatureScripts for syntax errors, undefined names, and unused or unknown imports (no API calls)",
    ).add_argument(
        "--fix",
        action="store_true",
        help="fix what has one right answer: misspelled annotation keys, unused imports, imports of what one file exports, "
        "and editing logic not setting a \"Set By\" parameter",
    )
    format_command = command(
        "format",
        "format FeatureScripts like std (indentation and spacing; not generated .gen.fs files) (no API calls)",
    )
    format_command.add_argument(
        "--check", action="store_true", help="list the files formatting would change, without changing them"
    )
    eval_command = command(
        "eval",
        "evaluate a FeatureScript expression locally, with the evaluator the FeatureScript tests use (no API calls)",
        targets=False,
    )
    eval_command.add_argument("expression", help='e.g. "getSprocketRadius(0.25 * inch, 16) / inch"')
    eval_command.add_argument(
        "-m",
        "--module",
        default="onshape/std/common.fs",
        help="the file whose names (exported or not) the expression can use, e.g. chain/robotChain.fs (default: std)",
    )
    table_command = command(
        "table",
        "show lookup tables as flat rows, one per option path, with their values, as the evaluator builds them (no API calls)",
    )
    table_command.add_argument("--name", action="append", default=[], help="only tables whose names contain this; can be repeated")
    table_output = table_command.add_mutually_exclusive_group()
    table_output.add_argument("--md", action="store_true", help="print Markdown tables")
    table_output.add_argument("--html", metavar="FILE", help="write one HTML page of them all, with a filter")
    command(
        "deps",
        "show what FeatureScripts import, and what imports them (no API calls)",
    )
    unused = command(
        "unused",
        "list exported functions, constants, etc. which nothing uses, or only their own file does (no API calls)",
    )
    unused.add_argument(
        "--local",
        action="store_true",
        help="also list exports only used in their own file (which needn't be exported)",
    )
    refs = command(
        "refs",
        "find where a function, constant, enum, etc. is defined and used (no API calls)",
        targets=False,
    )
    refs.add_argument("name", help="the name to look up, e.g. cleanup")

    doc_command = command(
        "doc",
        "show a function's, constant's, enum's, etc. signature and documentation, as the editor's hover does: the "
        "project's or std's (no API calls)",
        targets=False,
    )
    doc_command.add_argument("name", help="e.g. opExtrude, or a function in the project")

    rename_command = command(
        "rename",
        "rename a function, constant, enum, etc. and every use of it, across the FeatureScripts (no API calls)",
        targets=False,
    )
    rename_command.add_argument("name", help="what it's called, e.g. cleanup")
    rename_command.add_argument("new_name", help="what to call it")
    rename_command.add_argument("--file", help="the file declaring it, when more than one file declares the name")
    dry_run(rename_command)

    mv_command = command(
        "mv",
        "rename or move a file or folder in the code folder, keeping it synced with its Feature Studios and updating imports of it by path (no API calls)",
        targets=False,
    )
    mv_command.add_argument("source", help="the file or folder to move (or that was moved, if it's already gone)")
    mv_command.add_argument("destination", help="where to move it, or an existing folder to move it into")

    ui_command = command(
        "ui",
        "render a feature's dialog (roughly as Onshape shows it) to a PNG, with headless Chromium (no API calls)",
        targets=False,
    )
    ui_command.add_argument("file", help="the .fs file defining the feature")
    ui_command.add_argument("--feature", help="the feature to render, if the file defines several")
    ui_command.add_argument(
        "--set",
        action="append",
        default=[],
        metavar="NAME=VALUE",
        help="set a parameter, e.g. placement=POINT, transform=true, or (for lookup tables) "
        "'frcNutStrip=REV > 3/8 in. > #10-32', or (for arrays) how many items to show; can be repeated",
    )
    ui_command.add_argument(
        "-o", "--output", help="the PNG to write (default: <feature>.png), or - to print the dialog's HTML instead"
    )
    ui_command.add_argument("--html", action="store_true", help="also write the dialog's HTML next to the PNG")
    ui_command.add_argument("--theme", choices=["dark", "light"], default="dark", help="Onshape's theme (default: dark)")

    audit_command = command(
        "audit",
        "write one page to audit a feature: its dialog, which works (any combination of choices), its writeup, and its problems (no API calls)",
        targets=False,
    )
    audit_command.add_argument("file", help="the .fs file defining the feature")
    audit_command.add_argument("--feature", help="the feature, if the file defines several")
    audit_command.add_argument("-o", "--output", help="the HTML to write (default: .fs-audit/<feature>.html)")
    audit_command.add_argument("--theme", choices=["dark", "light"], default="dark", help="the dialog's Onshape theme (default: dark)")
    audit_command.add_argument(
        "--open", action="store_true", help="also show it in VS Code's feature preview, when run inside VS Code"
    )
    audit_command.add_argument(
        "--artifact", action="store_true",
        help="write it as a claude.ai Artifact's page, to publish: without the document around it, in the viewer's theme",
    )
    audit_command.add_argument(
        "--each-option", action="store_true",
        help="for a part set's Feature Studio, also build each option of each configuration input (the rest at their "
        "defaults), so its Parts viewer shows more of what the configuration panels choose",
    )

    render_parser = command(
        "render",
        "build part sets' parts offline (no Onshape) and draw them: a PNG, glTF model, and metadata of each "
        "configuration, and a page with a 3D viewer of them (see docs/featurescripts/rendering.md)",
        targets=False,
    )
    render_parser.add_argument(
        "targets", nargs="*", metavar="SET[/STUDIO]",
        help="a part set (each of its studios), or one studio, like fasteners/screw; with --all or --check-all, every "
        "part set when none is given"
    )
    render_parser.add_argument(
        "--set", action="append", default=[], metavar="INPUT=OPTION",
        help="choose a configuration input's option, like size=NO_10_32 (the rest take their defaults); can be repeated",
    )
    render_parser.add_argument(
        "--each", action="append", default=[], metavar="INPUT",
        help="render every option of an input offered with the other choices, like --each length; can be repeated",
    )
    render_parser.add_argument("--check-all", action="store_true",
                               help="build every configuration and report those that fail, drawing nothing")
    render_parser.add_argument(
        "--all", action="store_true",
        help="render every configuration (with --set, every one with those choices), past --limit, as a catalog: "
        "each in SET/STUDIO/ with FRCDesignApp's two thumbnails (300x300 and 70x40, of the first view), and an "
        "index.json of them, with no viewer page (see docs/featurescripts/rendering.md)",
    )
    render_parser.add_argument("--step", action="store_true", help="also write a STEP file of each, in millimeters")
    render_parser.add_argument("-o", "--output", help="the folder to write to (default: .fs-render/<targets>)")
    render_parser.add_argument("--views", default="iso",
                               help="the views to draw, comma separated, from iso, under, front, back, left, right, top, "
                               "bottom (default: iso); several make one image of them all")
    render_parser.add_argument("--size", type=int, default=640, help="each view's size in pixels (default: 640; --all draws the app's sizes)")
    render_parser.add_argument("--quality", type=float, default=1.0, help="mesh finer (> 1) or coarser (< 1)")
    render_parser.add_argument("--limit", type=int, default=60, help="the most configurations to render at once (default: 60)")
    render_parser.add_argument("--no-glb", action="store_true", help="don't write glTF models")
    render_parser.add_argument("--no-page", action="store_true", help="don't write the viewer page")
    render_parser.add_argument("--title", help="the viewer page's title")
    render_parser.add_argument(
        "--artifact", action="store_true",
        help="write the viewer page as a claude.ai Artifact's, to publish, with its data in parts.json beside it",
    )

    tabs_command = command(
        "tabs",
        "list tabs in Onshape and files which aren't paired, or whose names differ, to match them up by hand (an "
        "anonymous listing, which costs nothing)",
    )
    tabs_command.add_argument("-a", "--all", action="store_true", help="also list tabs paired with files of the same name")
    tabs_command.add_argument(
        "--rename",
        action="store_true",
        help="rename tabs to match their files, except released ones (1 API call each, and an anonymous one)",
    )
    tabs_command.add_argument("-y", "--yes", action="store_true", help="don't ask to confirm renaming")
    dry_run(tabs_command)

    link_command = command(
        "link",
        "sync a file with a tab, e.g. one fs paired with the wrong file, or a file renamed outside fs (an anonymous "
        "listing)",
        targets=False,
    )
    link_command.add_argument("file", help="the .fs file (it needn't exist yet; `fs pull` writes it)")
    link_command.add_argument("tab", help="the tab's name or element id")

    unlink_command = command(
        "unlink",
        "stop syncing files with their tabs, which are left alone in Onshape (no API calls)",
        targets=False,
    )
    unlink_command.add_argument("files", nargs="+", metavar="file", help=".fs files or Feature Studio names")

    mark_released_command = command(
        "mark-released",
        "list, mark, or unmark released FeatureScripts, whose tabs fs never deletes, recreates, or renames; "
        "`fs release` marks what it releases (no API calls)",
        targets=False,
    )
    mark_released_command.add_argument(
        "files", nargs="*", metavar="file", help=".fs files or Feature Studio names to mark released (default: list them)"
    )
    mark_released_command.add_argument("--remove", action="store_true", help="unmark them instead")

    cots_command = command(
        "cots",
        "rank COTS parts by how often teams use them, from FRCDesign's libraries, or show one part's configuration usage and part numbers (no Onshape API calls)",
        targets=False,
    )
    cots_command.add_argument("query", nargs="?", default="", help="a regular expression matching parts' names or groups, e.g. 'hex shaft'")
    cots_command.add_argument(
        "--library", default="frc", help="frc, config, or mkcad (FRCDesign's FRC, ConfigLib, and MKCad libraries)"
    )
    cots_command.add_argument("--days", type=int, default=365, help="how many days of usage to count (default: 365)")
    cots_command.add_argument("--limit", type=int, default=40, help="how many parts to list (default: 40)")
    cots_command.add_argument(
        "--details", action="store_true", help="also show each part's configuration usage and part numbers"
    )

    command(
        "fsdoc",
        "copy Onshape's FeatureScript guide (cad.onshape.com/FsDoc: the guide, language reference, and tutorials) to docs/featurescripts/fsdoc as Markdown (no Onshape API calls)",
        targets=False,
    )

    step_command = command(
        "step",
        "trim a vendor's STEP file of an extrusion or tube down to the cross section it's read for (see fs/fs_cli/step.py), to keep in the repo",
        targets=False,
    )
    step_command.add_argument("file", help="the STEP file")
    step_command.add_argument("output", help="where to save the trimmed file (may be the same file)")
    step_command.add_argument(
        "--z", type=float, help="the height (in inches) of the face perpendicular to Z to keep (default: the highest)"
    )

    icons_command = command(
        "icons",
        "save a picture of icons side by side, big and as Onshape shows them, on light and dark (no API calls)",
        targets=False,
    )
    icons_command.add_argument("icons", nargs="+", help="the icons' .svg files (e.g. fs/onshape_icons/feature/rib.svg)")
    icons_command.add_argument("-o", "--output", default="icons.png", help="where to save the picture (default: icons.png)")

    gen_command = command(
        "gen",
        "regenerate the .gen.fs files (lookup tables, sketch profiles) and icons from their Python definitions (no API calls)",
        targets=False,
    )
    dry_run(gen_command)

    def bumps(subparser: argparse.ArgumentParser, help: str) -> None:
        group = subparser.add_mutually_exclusive_group()
        for version_type in VersionType:
            group.add_argument(
                f"--{version_type}", dest="bump", action="store_const", const=version_type, help=help.format(version_type)
            )

    release = command(
        "release",
        "release a FeatureScript, or a part set with its Part Studios, to its frontend document (on main only), or to a "
        "library document to try it out (a test release, from any branch): push what it releases over Onshape's, "
        "version the backend, and point the document at that version. A soft release, the default, leaves the "
        "frontend unversioned (`fs publish` versions it later); a hard one (--hard) versions it too",
        targets=False,
    )
    release.add_argument(
        "name", help="a FeatureScript, by name or file (robotFrame), or a part set in [tool.fs.parts] (fasteners)"
    )
    bumps(release, "release a new {} version (not to a library, whose releases aren't numbered)")
    release.add_argument(
        "-d",
        "--description",
        default="",
        help="a brief, internal-only description of the changes",
    )
    release.add_argument(
        "--to",
        metavar="DOC",
        help="a test release, to a library document in [tool.fs.documents] instead, to load in a test FRCDesignApp: "
        "from any branch, named for the branch and commit, always versioned there, and not numbered, marked released, "
        "or tagged",
    )
    release.add_argument(
        "--hard",
        action="store_true",
        help="a hard release: also create the version in the frontend document, which people's documents update to, "
        "and tag it in git (not a FeatureScript's first release, whose examples need making)",
    )
    release.add_argument(
        "-y", "--yes", action="store_true", help="don't ask to confirm"
    )
    no_push_tags(release)
    dry_run(release)

    deprecate_command = command(
        "deprecate",
        "retire a released FeatureScript without breaking documents using it: rename it DEPRECATED, point its frontend studio at a last version, then delete it from the backend",
        targets=False,
    )
    deprecate_command.add_argument("script", help="the .fs file or Feature Studio name, e.g. robotFrame")
    deprecate_command.add_argument(
        "-d", "--description", default="", help="a brief, internal-only description of why"
    )
    deprecate_command.add_argument(
        "--hard", action="store_true", help="also create the version in the frontend document, as a hard release does"
    )
    deprecate_command.add_argument(
        "--keep-backend",
        action="store_true",
        help="keep its tab in the backend document (and its file), e.g. if something still imports it",
    )
    deprecate_command.add_argument("-y", "--yes", action="store_true", help="don't ask to confirm")
    dry_run(deprecate_command)

    publish_command = command(
        "publish",
        "publish soft releases, of FeatureScripts and part sets: create the release versions the backend document "
        "has but their frontend documents don't, and tag them in git, as hard releases would have",
        targets=False,
    )
    publish_command.add_argument(
        "names",
        nargs="*",
        metavar="name",
        help="only these: FeatureScripts, by script (robotFrame) or feature name (\"Robot frame\"), or part sets "
        "(fasteners); default all",
    )
    publish_command.add_argument(
        "-y", "--yes", action="store_true", help="don't ask to confirm"
    )
    no_push_tags(publish_command)
    dry_run(publish_command)

    build_command = command(
        "build",
        "build a part set's Part Studios (see [tool.fs.parts]) as `<Part> (TEST)` in the backend document, from its "
        "FeatureScript as pushed, to try a change (4-5 API calls each)",
        targets=False,
    )
    build_command.add_argument("part_set", help="the part set's name in [tool.fs.parts], e.g. fasteners")
    build_command.add_argument(
        "--to",
        metavar="DOC",
        help="build in another backend document in [tool.fs.documents] instead, pushing its FeatureScript there first "
        "(as `fs push --to`)",
    )
    build_command.add_argument(
        "--diagnose",
        action="store_true",
        help="find which part of the set's configurations Onshape refuses instead, writing each in stages to a scratch "
        "`<Part> (DIAGNOSE)` Part Studio (a call per stage, about 10 for a screw)",
    )
    build_command.add_argument("-y", "--yes", action="store_true", help="don't ask to confirm")

    configuration_command = command(
        "configuration",
        "print a Part Studio's configuration as Onshape stores it, as JSON (1 API call): one made in Onshape shows what "
        "a build should write",
        targets=False,
    )
    configuration_command.add_argument("url", help="the Part Studio's url")

    features_command = command(
        "features",
        "print a Part Studio's features as Onshape stores them, as JSON (1 API call): one inserted in Onshape shows the "
        "namespaces a build should name its feature and enums by",
        targets=False,
    )
    features_command.add_argument("url", help="the Part Studio's url")

    releases_command = command(
        "releases",
        "list and check the releases pending in releases/ (no API calls); with --run, make them, on main once it's "
        "what origin has: each as `fs release` would, then delete its file and commit what it recorded",
        targets=False,
    )
    releases_command.add_argument("--run", action="store_true", help="make the pending releases")
    no_push_tags(releases_command)
    dry_run(releases_command)
    return parser


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    argv = list(sys.argv[1:] if argv is None else argv)
    return make_parser().parse_args(argv)


def main(argv: list[str] | None = None, remote: Remote | None = None) -> int:
    """Args:
    remote: Stands in for Onshape, reaching every document (in tests); None to reach each with its keys.
    """
    args = parse_args(argv)
    try:
        config = load_config()
        if args.command in OFFLINE_COMMANDS and args.command not in STATE_COMMANDS and not _online(args):
            return OFFLINE_COMMANDS[args.command](config, args)
        if args.command == "push" and args.to is not None:
            document = config.find_document(args.to, Role.BACKEND)
            if document != config.backend_document:
                # Changes nothing local, nor the backend, so needs neither its keys nor the state's lock
                return push_to(config, args, remote or _onshape_remote(args.log, document), document)
        # Commands which change the state hold its lock, so two at once don't lose each other's changes
        with state_lock(config.studios_path):
            if args.command in OFFLINE_COMMANDS and not _online(args):
                return OFFLINE_COMMANDS[args.command](config, args)
            if args.command in MAIN_COMMANDS:
                check_main_branch(config)
            connect = None if remote is not None else lambda document: _onshape_remote(args.log, document)
            if remote is None:
                remote = _onshape_remote(args.log, config.backend_document)
            state = State.load(config.state_path, config.studios_path)
            try:
                return COMMANDS[args.command](Workspace(config, state, remote, connect=connect), args)
            finally:
                state.save()
    except (ConfigError, UsageError, GenerateError, UiError, BranchError) as error:
        print(f"fs: {error}", file=sys.stderr)
        return 2
    except ApiError as error:
        print(f"fs: Onshape request failed: {error}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("fs: interrupted", file=sys.stderr)
        return 130


def _online(args: argparse.Namespace) -> bool:
    """Whether an offline command was asked to call Onshape: `fs releases --run`."""
    return getattr(args, "run", False)


# Commands which release to frontend documents, so run only on the main branch (see fs/fs_cli/branches.py). `fs release`
# checks for itself, since a release to a library runs on any branch.
MAIN_COMMANDS = {"deprecate", "publish", "releases"}


def _onshape_remote(log: bool, document: Document) -> OnshapeRemote:
    """Onshape, reaching a document: on its domain, with its own keys (every request signed) or the usual ones."""
    from onshape_api.api.key_api import make_key_api

    if log:
        os.environ["API_LOGGING"] = "true"
    try:
        if document.keys is not None:
            return OnshapeRemote(make_key_api(prefix=document.keys, base_url=document.base_url, anonymous=False))
        return OnshapeRemote(make_key_api(base_url=document.base_url))
    except KeyError as error:
        # Missing API credentials
        raise ConfigError(error.args[0]) from error


# Syncing


def releases(config: Config, args: argparse.Namespace) -> int:
    try:
        files = pending(config)
    except ReleaseFileError as error:
        raise UsageError(str(error)) from error
    if not files:
        print("No releases pending.")
    for file in files:
        kind = "part set" if config.part_set(file.name) else "FeatureScript"
        bump = file.bump or "first"
        print(f"{file.path.relative_to(config.root).as_posix()}: {kind} {file.name}, {bump} release")
    return 0


def run_releases(workspace: Workspace, args: argparse.Namespace) -> int:
    config = workspace.config
    try:
        files = pending(config)
    except ReleaseFileError as error:
        raise UsageError(str(error)) from error
    if not files:
        print("No releases pending.")
        return 0
    if not args.dry_run and not is_clean(config.root):
        raise UsageError("Commit or stash your changes first: each release is committed as it's made.")
    check_synced_with_origin(config, [])
    versions = workspace.remote.versions(workspace.instance)
    for file in files:
        made = [version.name for version in versions if version.description.endswith(file.marker)]
        if made:
            raise UsageError(
                f"{file.path.name} already made {', '.join(made)}, so it ran, whole or partway: check what it made in "
                "Onshape, finish it by hand if need be, then delete the file."
            )
    for file in files:
        print(f"Running {RELEASES_FOLDER}/{file.path.name}:")
        release(
            workspace,
            argparse.Namespace(
                name=file.name,
                to=None,
                bump=file.bump,
                description=file.described,
                hard=file.hard,
                yes=True,
                dry_run=args.dry_run,
                no_push_tags=args.no_push_tags,
                checked=True,
            ),
        )
        if not args.dry_run:
            file.path.unlink()
            # A release marks what it released in fs-studios.json
            workspace.state.save()
            commit_all(config.root, f"Release {file.name} ({RELEASES_FOLDER}/{file.path.name})")
    return 0


def push_for_release(workspace: Workspace, scripts: list[str], dry_run: bool) -> None:
    """Pushes what releasing `scripts` needs as it is in the repo, over Onshape's: each FeatureScript, and every studio
    and image it imports, directly or not, deleting nothing, so the backend version a release makes holds them."""
    paths = sorted({path for script in scripts for path in release_paths(workspace, script)})
    pushed = push(
        workspace,
        argparse.Namespace(
            targets=[str(path) for path in paths], releasing=True, force=True, yes=True, dry_run=dry_run, no_commit=False
        ),
    )
    if pushed != 0:
        raise UsageError(f"Couldn't push what releasing {', '.join(scripts)} needs; nothing was released.")


def push(workspace: Workspace, args: argparse.Namespace) -> int:
    # Only `push_for_release`: a release's push deletes nothing, and puts only what's released in place
    releasing = getattr(args, "releasing", False)
    targets = workspace.resolve_targets(args.targets)
    # Studios unchanged locally aren't pushed (except with --force, over changes in Onshape), so they aren't
    # downloaded to see if they changed in Onshape
    studios = workspace.scan(targets, check_unchanged=args.force)
    images = Images(workspace)
    image_list = images.scan(targets, discover=False)
    everything = [*studios, *image_list]
    mismatched = (Status.REMOTE_CHANGES, Status.CONFLICT, Status.DELETE_CONFLICT)
    overwritable = mismatched if args.force or ask_to_overwrite(select(everything, *mismatched), args.dry_run) else ()
    skipped = report_skipped(
        everything,
        {
            Status.REMOTE_CHANGES: "changed in Onshape since it was last synced; run `fs pull`, or `fs push --force` to overwrite",
            Status.CONFLICT: CONFLICT,
            Status.DELETE_CONFLICT: DELETE_CONFLICT,
        },
        skip=overwritable,
    )
    note(
        everything,
        Status.REMOTE_ONLY,
        "only exists in Onshape; run `fs pull` to add it to the repo",
    )
    to_push = select(studios, *PUSHABLE, *overwritable)
    images_to_push = select(image_list, *PUSHABLE, *overwritable)
    check_path_imports(
        workspace,
        [s for s in to_push if s.local_code is not None],
        [image.path for image in images_to_push if image.local_data is not None],
    )
    # A release's push deletes nothing: it only puts what's released in place
    to_delete, not_deleted = ([], 0) if releasing else plan_deletes(
        workspace,
        [item for item in [*to_push, *images_to_push] if not _exists_locally(item)]
        + select(everything, Status.DELETED_LOCALLY),
        args.dry_run,
        args.yes,
        select(everything, Status.LOCAL_ONLY),
    )
    to_push, not_recreated = skip_recreating_released(
        [studio for studio in to_push if studio.local_code is not None]
    )
    images_to_push = [image for image in images_to_push if image.local_data is not None]
    if releasing:
        # Only what's released, not tabs whose files are gone
        to_push = [studio for studio in to_push if _exists_locally(studio)]
        images_to_push = [image for image in images_to_push if _exists_locally(image)]
    updated = apply_import_updates(workspace, studios, args.dry_run)
    to_push += do_push_images(images, images_to_push, studios, to_push, args.dry_run)
    pushed = (
        do_push(workspace, to_push, args.dry_run, quiet=bool(images_to_push))
        if to_push or not to_delete
        else 0
    )
    do_delete(workspace, to_delete, args.dry_run, images)
    if not args.dry_run and not args.no_commit:
        commit_pushed(workspace, [*to_push, *images_to_push], to_delete, updated)
    return pushed or not_deleted or not_recreated or skipped


def push_to(config: Config, args: argparse.Namespace, remote: Remote, document: Document) -> int:
    """`fs push --to DOC`: the targets, with what they import, to another backend (see fs/fs_cli/push_to.py). Reaches it
    with its own keys if it has them (`remote` stands in for either, in tests)."""
    from fs_cli.push_to import plan_push_to, run_push_to

    if not args.targets:
        raise UsageError(f"Name the FeatureScripts to push, e.g. `fs push robotFrame --to {document.name}`.")
    instance = document.instance or remote.default_workspace(document.document_id)
    scripts = [module.path for module in _select_modules(_project(config), args.targets)]
    plan = plan_push_to(config, remote, document, instance, scripts)
    verb = "Would push" if args.dry_run else "Pushing"
    print(f"{verb} to {document.name} ({plan.url}):")
    unchanged = [image.path for image in plan.unchanged_images]
    for tab in [*plan.images, *plan.studios]:
        if tab.path not in unchanged:
            print(f"  {tab.path}{'' if tab.element_id else ' (new)'}")
    if unchanged:
        print(f"  ({_plural(len(unchanged), 'image')} already the same: {', '.join(unchanged)})")
    if args.dry_run:
        return 0
    run_push_to(remote, plan)
    pushed = len(plan.studios) + len(plan.images) - len(unchanged)
    print(f"Pushed {_plural(pushed, 'tab')} to {document.name}.")
    return 0


def ask_to_overwrite(mismatched: list[Studio | Image], dry_run: bool) -> bool:
    """Asks whether to overwrite what changed in Onshape (since the last sync) with the local files, as
    `fs push --force` does. Without a terminal to ask in (or with --dry-run), they're skipped."""
    if not mismatched or dry_run:
        return False
    print("Changed in Onshape since the last sync:")
    for item in mismatched:
        print(f"  {item.path}  {item.status.value}")
    answer = ask(
        f"Overwrite {'it' if len(mismatched) == 1 else 'them'} in Onshape with the local "
        f"{'file' if len(mismatched) == 1 else 'files'}? (`fs pull --force` keeps Onshape's instead)"
    )
    if answer is None:
        print("Can't ask without a terminal, so skipping them; `fs push --force` overwrites them.")
    return bool(answer)


def commit_pushed(
    workspace: Workspace, pushed: list[Studio | Image], deleted: list[Studio | Image], updated: list[Studio]
) -> None:
    """Commits what `fs push` pushed and deleted, as it is in Onshape now (imports by path resolved to ids, and
    import versions from Onshape), and the import versions it took from Onshape for files it didn't push, with
    fs-studios.json, so the repo matches Onshape. Nothing else is committed."""
    if not pushed and not deleted and not updated:
        return
    names = [pathlib.PurePosixPath(item.path).name for item in pushed]
    subject = (
        f"Push {', '.join(names)} to Onshape"
        if 0 < len(names) <= 3
        else f"Push {_plural(len(names), 'file')} to Onshape"
        if names
        else "Delete tabs in Onshape"
        if deleted
        else "Take import versions from Onshape"
    )
    lines = (
        [f"Pushed {item.path}" for item in pushed]
        + [f"Deleted the tab of {item.path}" for item in deleted]
        + [f"Took import versions in {item.path}" for item in updated if item not in pushed]
    )
    paths = [item.file for item in [*pushed, *deleted, *updated]] + [workspace.config.studios_path]
    # fs-studios.json as the push left it (`main` saves it again after)
    workspace.state.save()
    try:
        commit = commit_paths(workspace.config.root, paths, subject + "\n\n" + "\n".join(lines) + "\n")
    except RuntimeError:
        print("Note: couldn't commit what was pushed; commit it yourself.")
        return
    if commit:
        print(f"Committed what was pushed ({commit}).")


def pull(workspace: Workspace, args: argparse.Namespace) -> int:
    targets = workspace.resolve_targets(args.targets)
    studios = workspace.scan(targets)
    images = Images(workspace)
    image_list = images.scan(targets)
    everything = [*studios, *image_list]
    overwritable = (
        (
            Status.LOCAL_CHANGES,
            Status.CONFLICT,
            Status.DELETED_LOCALLY,
            Status.DELETE_CONFLICT,
        )
        if args.force
        else ()
    )
    skipped = report_skipped(
        everything,
        {
            Status.LOCAL_CHANGES: "has local changes which haven't been pushed; run `fs push`, or `fs pull --force` to discard them",
            Status.CONFLICT: CONFLICT,
            Status.DELETE_CONFLICT: DELETE_CONFLICT,
        },
        skip=overwritable,
    )
    if not args.force:
        note(
            everything,
            Status.DELETED_LOCALLY,
            "was deleted locally; run `fs push` to delete the tab, or `fs pull --force` to restore it",
        )
    note(
        everything,
        Status.LOCAL_ONLY,
        "doesn't exist in Onshape yet; run `fs push` to create it",
    )
    note(
        everything,
        Status.DELETED_IN_ONSHAPE,
        "was deleted in Onshape; delete the file, or run `fs push` to recreate it",
    )
    to_pull = select(studios, *PULLABLE, *overwritable)
    apply_import_updates(workspace, studios, args.dry_run)
    images_to_pull = select(image_list, *PULLABLE, *overwritable)
    # Studios first, so new images are placed beside the studios importing them
    pulled = do_pull(workspace, to_pull, args.dry_run, quiet=bool(images_to_pull))
    do_pull_images(images, images_to_pull, args.dry_run)
    return pulled or skipped


def sync(workspace: Workspace, args: argparse.Namespace) -> int:
    targets = workspace.resolve_targets(args.targets)
    studios = workspace.scan(targets)
    images = Images(workspace)
    image_list = images.scan(targets)
    everything = [*studios, *image_list]
    skipped = report_skipped(
        everything,
        {Status.CONFLICT: CONFLICT, Status.DELETE_CONFLICT: DELETE_CONFLICT},
    )
    images_to_push = select(image_list, *PUSHABLE)
    check_path_imports(workspace, select(studios, *PUSHABLE), [image.path for image in images_to_push])
    to_delete, not_deleted = plan_deletes(
        workspace,
        select(everything, Status.DELETED_LOCALLY),
        args.dry_run,
        args.yes,
        select(everything, Status.LOCAL_ONLY),
    )
    to_push, not_recreated = skip_recreating_released(select(studios, *PUSHABLE))
    apply_import_updates(workspace, studios, args.dry_run)
    images_to_pull = select(image_list, *PULLABLE)
    pulled = do_pull(workspace, select(studios, *PULLABLE), args.dry_run, quiet=bool(images_to_pull))
    do_pull_images(images, images_to_pull, args.dry_run)
    to_push += do_push_images(images, images_to_push, studios, to_push, args.dry_run)
    pushed = do_push(workspace, to_push, args.dry_run, quiet=bool(images_to_push))
    do_delete(workspace, to_delete, args.dry_run, images)
    return pulled or pushed or not_deleted or not_recreated or skipped


def status(workspace: Workspace, args: argparse.Namespace) -> int:
    targets = workspace.resolve_targets(args.targets)
    studios: list[Studio | Image] = [*workspace.scan(targets), *Images(workspace).scan(targets)]
    studios.sort(key=lambda studio: studio.path)
    config = workspace.config
    print(
        f"{_display_path(config.code_dir)}/ <-> backend document {path_to_url(workspace.instance)}"
    )
    shown = [
        s
        for s in studios
        if args.all or s.status != Status.IN_SYNC or getattr(s, "import_updates", None) or s.renamed_from
    ]
    if not shown:
        print("  everything in sync")
    width = max((len(studio.path) for studio in shown), default=0)
    for studio in shown:
        details = [studio.status.value]
        if studio.renamed_from:
            details.append(f"renamed from {studio.renamed_from}")
        hint = HINTS.get(studio.status)
        if studio.released:
            details.append("released")
            hint = RELEASED_HINTS.get(studio.status, hint)
        if getattr(studio, "import_updates", None):
            details.append("import versions updated in Onshape")
            hint = hint or "fs pull applies them"
        suffix = f"  ({hint})" if hint else ""
        print(f"  {studio.path:<{width}}  {', '.join(details)}{suffix}")
    return 0


def diff(workspace: Workspace, args: argparse.Namespace) -> int:
    targets = workspace.resolve_targets(args.targets)
    studios = workspace.scan(targets)
    differing_images = [image for image in Images(workspace).scan(targets) if image.status != Status.IN_SYNC]
    for image in differing_images:
        print(f"Image {image.path} differs ({image.status.value})")
    differing = [studio for studio in studios if studio.status != Status.IN_SYNC]
    for studio in differing:
        remote_code = workspace.fetch(studio) if studio.remote else ""
        sys.stdout.writelines(
            difflib.unified_diff(
                remote_code.splitlines(keepends=True),
                (studio.local_code or "").splitlines(keepends=True),
                fromfile=f"onshape/{studio.path}",
                tofile=f"local/{studio.path}",
            )
        )
    if not differing and not differing_images:
        print("No differences.")
    return 0


def imported_modules(project: Project, module: Module) -> list[Module]:
    """A module and every module in the repo it imports, directly or not, in the order they're found."""
    modules = [module]
    for current in modules:
        for imported in current.imports:
            target = None if imported.is_std or imported.namespace else project.resolve(imported)
            if target is not None and target not in modules:
                modules.append(target)
    return modules


def release_paths(workspace: Workspace, script: str) -> list[pathlib.Path]:
    """The files a release of a FeatureScript needs in Onshape as they are in the repo: its file, and every studio and
    image it imports from the repo, directly or not (its imports name their versions)."""
    config = workspace.config
    studio = find_studio(workspace, script)
    project = _project(config)
    module = project.module(config.code_dir / studio.path)
    if module is None:
        raise UsageError(f"Couldn't read {studio.path}.")
    images = load_image_files(config.studios_path)
    modules = [module]
    paths = []
    for current in modules:
        for imported in current.imports:
            if imported.is_std:
                continue
            if imported.element_id in images:
                paths.append(config.code_dir / images[imported.element_id])
                continue
            target = project.resolve(imported)
            if target is not None and target not in modules:
                modules.append(target)
    return [each.path for each in modules] + paths


def strings(config: Config, args: argparse.Namespace) -> int:
    project = _project(config)
    selected = _select_modules(project, [args.script])
    if len(selected) != 1:
        raise UsageError(f'"{args.script}" should match one FeatureScript, not {len(selected)}.')
    for module in imported_modules(project, selected[0]):
        found = user_strings(module.path.read_text(encoding="utf-8"))
        if not found:
            continue
        print(module.relative)
        for user_string in found:
            print(f"  {user_string.line:>5}  {user_string.kind:<20}  {user_string.text}")
    return 0


def changes(workspace: Workspace, args: argparse.Namespace) -> int:
    """Diffs a FeatureScript, and each Feature Studio in the repo it imports (directly or not), against their code in
    its last release: from its git tag (see `release_tag`), without API calls, where it has one; otherwise from the
    backend document's version. Studios are as released, since `fs release` requires them to be pushed and in sync."""
    studio = find_studio(workspace, args.script)
    assert studio.remote is not None
    versions = workspace.remote.versions(workspace.instance)
    released = latest_release(feature_name_for(studio.remote.name), versions)
    if released is None:
        raise UsageError(f"{studio.path} hasn't been released.")
    version = next(version for version in reversed(versions) if version.name == released.name)
    at_release = InstancePath(workspace.instance.document_id, version.id, InstanceType.VERSION)
    config = workspace.config
    tag = release_tag(studio.path, released.version)
    # At the tag, each studio's file then, from fs-studios.json then (files may have moved since)
    tagged_files = None
    if has_tag(config.root, tag):
        studios_file = file_at(config.root, tag, config.studios_path.relative_to(config.root).as_posix())
        if studios_file is not None:
            tagged_files = json.loads(studios_file).get("studios", {})
    code_dir = config.code_dir.relative_to(config.root).as_posix()

    def released_code(element_id: str | None) -> str | None:
        if element_id is None:
            return None
        if tagged_files is not None:
            path = tagged_files.get(element_id)
            return file_at(config.root, tag, f"{code_dir}/{path}") if path else None
        try:
            return workspace.remote.pull(at_release, element_id)
        except ApiError:
            return None

    project = _project(workspace.config)
    element_ids = {path: element_id for element_id, path in project.element_ids().items()}
    module = project.module(workspace.config.code_dir / studio.path)
    if module is None:
        raise UsageError(f"Couldn't read {studio.path}.")
    modules = imported_modules(project, module)

    print(f"Changes since {released.name}" + (f" (tag {tag}):" if tagged_files is not None else ":"))
    unchanged = []
    for current in modules:
        element_id = element_ids.get(current.path)
        local = current.path.read_text(encoding="utf-8")
        old = released_code(element_id)
        if old is None:
            print(f"{current.relative}: new since the release")
            continue
        diff = list(
            difflib.unified_diff(
                old.splitlines(keepends=True),
                local.splitlines(keepends=True),
                fromfile=f"released/{current.relative}",
                tofile=f"local/{current.relative}",
            )
        )
        if not diff:
            unchanged.append(current.relative)
        elif args.stat:
            added = sum(1 for line in diff if line.startswith("+") and not line.startswith("+++"))
            removed = sum(1 for line in diff if line.startswith("-") and not line.startswith("---"))
            print(f"{current.relative}: +{added} -{removed}")
        else:
            sys.stdout.writelines(diff)
    if unchanged:
        print("Unchanged: " + ", ".join(unchanged))
    return 0


def update_std(workspace: Workspace, args: argparse.Namespace) -> int:
    if args.latest:
        std_version = workspace.remote.latest_std_version()
    else:
        std_version = StdMetadata.load(workspace.config.std_dir).number
        if std_version is None:
            raise UsageError(
                "std/ has no recorded version; run `fs pull-std` first, or pass --latest."
            )
    studios = workspace.scan(workspace.resolve_targets(args.targets))
    changed = apply_to_files(
        studios, lambda code: update_std_version(code, std_version)
    )
    for studio in changed:
        print(f"Updated {studio.path} to FeatureScript {std_version}")
    if not changed:
        print(f"Everything already uses FeatureScript {std_version}.")
    if args.push:
        # Rescan so the updated files are classified as local changes
        return push(
            workspace,
            argparse.Namespace(targets=args.targets, force=False, dry_run=False, yes=False, no_commit=False),
        )
    return 0


# Matching tabs with files


def tabs(workspace: Workspace, args: argparse.Namespace) -> int:
    studios = workspace.match(workspace.resolve_targets(args.targets))
    paired = [s for s in studios if s.remote and s.local_code is not None]
    renamed = [s for s in paired if tab_name_for(s) != s.name]
    sections = [
        (
            "Tabs only in Onshape (`fs pull` adds them, or `fs link FILE TAB` pairs one with a file):",
            [s for s in studios if s.remote and s.local_code is None and not s.saved],
            lambda s: f"{s.name}  ({s.remote.element_id})",
        ),
        (
            "Tabs whose files were deleted (`fs push` deletes them, or `fs link FILE TAB` pairs one with a file):",
            [s for s in studios if s.remote and s.local_code is None and s.saved],
            lambda s: f"{s.name}  ({s.remote.element_id}, was {s.path})",
        ),
        (
            "Files not in Onshape (`fs push` creates them, or `fs link FILE TAB` pairs one with a tab):",
            [s for s in studios if s.remote is None and not s.deleted_in_onshape],
            lambda s: s.path,
        ),
        (
            "Files whose tabs were deleted in Onshape (`fs push` recreates them):",
            [s for s in studios if s.remote is None and s.deleted_in_onshape],
            lambda s: s.path,
        ),
        (
            "Tabs named differently from their files (`fs tabs --rename` renames the tabs):",
            renamed,
            lambda s: f"{s.path}  (tab {s.name})",
        ),
    ]
    if args.all:
        sections.append(
            ("Tabs paired with files of the same name:", [s for s in paired if s not in renamed], lambda s: s.path)
        )
    shown = False
    for title, listed, describe in sections:
        if not listed:
            continue
        shown = True
        print(title)
        for studio in listed:
            notes = ["released"] if studio.released else []
            if studio.renamed_from:
                notes.append(f"renamed from {studio.renamed_from}")
            print(f"  {describe(studio)}{'  [' + ', '.join(notes) + ']' if notes else ''}")
    if not shown:
        print("Every tab is paired with a file of the same name.")
    if args.rename:
        return rename_tabs(workspace, renamed, args)
    return 0


def tab_name_for(studio: Studio) -> str:
    """The name of a studio's tab which matches its file: the file's name, without .fs unless the tab has it."""
    stem = pathlib.PurePosixPath(studio.path).name.removesuffix(".fs")
    return stem + (".fs" if studio.name.endswith(".fs") else "")


def rename_tabs(workspace: Workspace, studios: list[Studio], args: argparse.Namespace) -> int:
    names = collections.Counter(tab_name_for(studio) for studio in studios)
    taken = {tab.name for tab in workspace.listed_studios}
    to_rename = []
    for studio in studios:
        name = tab_name_for(studio)
        if studio.released:
            print(f"Not renaming {studio.name}: it's released, so `fs release` finds its frontend studio by its name.")
        elif name in taken or names[name] > 1:
            print(f"Not renaming {studio.name}: there'd be several tabs named {name}.")
        else:
            to_rename.append(studio)
    if not to_rename:
        print("No tabs to rename.")
        return 0
    verb = "Would rename" if args.dry_run else "Will rename"
    for studio in to_rename:
        print(f"{verb} the {studio.name} tab to {tab_name_for(studio)}")
    if args.dry_run:
        return 0
    if not args.yes:
        confirm(f"Renaming {_plural(len(to_rename), 'tab')} takes {2 * len(to_rename)} API calls.")
    for studio in to_rename:
        assert studio.remote
        workspace.remote.rename(workspace.instance, studio.remote.element_id, tab_name_for(studio))
    print(f"Renamed {_plural(len(to_rename), 'tab')}.")
    return 0


def link(workspace: Workspace, args: argparse.Namespace) -> int:
    path = _code_path(workspace.config, args.file)
    workspace.match()
    tabs = {tab.element_id: tab for tab in workspace.listed_studios}
    matches = [
        tab
        for tab in tabs.values()
        if args.tab in (tab.element_id, tab.name) or file_name_for(tab.name) == file_name_for(args.tab)
    ]
    if not matches:
        raise UsageError(f'No tab is named "{args.tab}" or has that element id (see `fs tabs`).')
    if len(matches) > 1:
        ids = ", ".join(tab.element_id for tab in matches)
        raise UsageError(f'Several tabs are named "{args.tab}"; give one\'s element id instead: {ids}.')
    [tab] = matches
    studios = workspace.state.studios
    for element_id, entry in list(studios.items()):
        if entry.file == path and element_id != tab.element_id:
            del studios[element_id]
            name = tabs[element_id].name if element_id in tabs else element_id
            print(f"{path} is no longer synced with the {name} tab.")
    previous = studios.get(tab.element_id)
    if previous and previous.file != path:
        print(f"The {tab.name} tab is no longer synced with {previous.file}.")
    if not previous or previous.file != path:
        # Not synced on this machine yet, so its file and tab are compared with the file's git history
        studios[tab.element_id] = StudioState(path)
    exists = (workspace.config.code_dir / path).is_file()
    print(
        f"Synced {path} with the {tab.name} tab"
        + ("; see how they differ with `fs status`." if exists else "; `fs pull` writes the file.")
    )
    return 0


def unlink(config: Config, args: argparse.Namespace) -> int:
    state = State.load(config.state_path, config.studios_path)
    for element_id, path in _synced_studios(config, state, args.files):
        del state.studios[element_id]
        released = " It's still released (see `fs mark-released`)." if element_id in state.released else ""
        print(f"{path} is no longer synced with its tab ({element_id}), which is left alone in Onshape.{released}")
    state.save()
    return 0


def mark_released(config: Config, args: argparse.Namespace) -> int:
    state = State.load(config.state_path, config.studios_path)
    if not args.files:
        files = {element_id: entry.file for element_id, entry in state.studios.items()}
        for element_id in sorted(state.released, key=lambda element_id: files.get(element_id, "")):
            print(files.get(element_id, f"{element_id} (not synced with a file)"))
        if not state.released:
            print("Nothing is released. `fs release` marks what it releases, or `fs mark-released FILE` marks a file.")
        return 0
    for element_id, path in _synced_studios(config, state, args.files):
        if args.remove:
            state.released.discard(element_id)
            print(f"{path} isn't released.")
        else:
            state.released.add(element_id)
            print(f"{path} is released.")
    state.save()
    return 0


def _code_path(config: Config, file: str) -> str:
    [path] = relative_paths(config.code_dir, [pathlib.Path(file)])
    if path is None or not path.endswith(".fs"):
        raise UsageError(f'"{file}" isn\'t a .fs file in {_display_path(config.code_dir)}/.')
    return path


def _synced_studios(config: Config, state: State, args: list[str]) -> list[tuple[str, str]]:
    """The (element id, file) of the studios synced with each of args: files, or names of files."""
    result = []
    for arg in args:
        [path] = relative_paths(config.code_dir, [pathlib.Path(arg)])
        matches = [
            (element_id, entry.file)
            for element_id, entry in state.studios.items()
            if entry.file == path or pathlib.PurePosixPath(entry.file).name in (arg, arg + ".fs")
        ]
        if not matches:
            raise UsageError(f'"{arg}" isn\'t synced with a tab (see `fs tabs`).')
        if len(matches) > 1:
            raise UsageError(f'"{arg}" matches several files: {", ".join(file for _, file in matches)}.')
        result.extend(matches)
    return result


# Releasing


def release(workspace: Workspace, args: argparse.Namespace) -> int:
    """`fs release NAME`: a FeatureScript, or a part set with its Part Studios, to its frontend document, or `--to` a
    library."""
    config = workspace.config
    part_set = config.part_set(args.name)
    if args.to is not None:
        document = config.find_document(args.to, Role.LIBRARY)
    elif part_set is not None:
        from fs_cli.parts import frontend_of

        document = frontend_of(part_set)
    else:
        document = frontend_document(workspace)
    # What's refused before anything's pushed
    check_release_document(document, args.bump)
    if part_set is not None:
        from fs_cli.parts import part_set_script

        script = part_set_script(workspace, part_set)
    else:
        script = args.name
        for module in _select_modules(_project(config), [script]):
            path = module.path.resolve().relative_to(config.code_dir.resolve()).as_posix()
            sets = [each.name for each in config.parts if each.holds(path)]
            if sets:
                raise UsageError(
                    f"{path} is a part set's FeatureScript; release the part set ({', '.join(sets)}) instead, e.g. "
                    f"`fs release {sets[0]}`."
                )
    if document.role is Role.FRONTEND:
        check_main_branch(config)
        # `fs releases --run` checks once, before its first release commits
        if not getattr(args, "checked", False):
            check_synced_with_origin(config, release_paths(workspace, script))
    # What's released, as it is in the repo (on GitHub, for a frontend), over whatever Onshape has
    push_for_release(workspace, [script], args.dry_run)
    if part_set is not None:
        return release_part_set(workspace, part_set, document, args)
    plan = plan_release(workspace, script, args.bump, document, args.hard)
    previous = plan.previous.name if plan.previous else "none"
    print(f"{_release_kind(plan.released, args.hard)} of {plan.studio.path} to {document.name} as {plan.version_name} (previous release: {previous})")
    print(f"  1. Create version {plan.version_name} in the backend document")
    steps = [f"Point {plan.studio.name} in the {plan.label} at that version"]
    if plan.example is None:
        steps.append(f"Create an empty example Part Studio, {plan.display_name}, in the {plan.label}")
    else:
        steps.append(f"Keep {plan.example.name} as its example")
    steps.append("Write its icon and its entry in featurescripts.json there, for FRCDesignApp")
    if args.hard or plan.released is None:
        steps.append(f"Create version {plan.version_name} in the {plan.label}")
    for number, step in enumerate(steps, 2):
        print(f"  {number}. {step}")
    if args.dry_run:
        return 0
    if not args.yes:
        confirm("Versions can't be deleted.")
    run_release(workspace, plan, args.description, args.hard)
    print(f"Released {plan.version_name}.")
    if plan.released is None:
        return 0
    assert plan.studio.local_code is not None
    if not args.hard:
        print(SOFT_RELEASED)
    elif is_repository(config.root):
        # In sync, so its code is what was released
        tag_release(workspace, plan.studio.path, plan.released, plan.studio.local_code, not args.no_push_tags)
    return 0


def release_part_set(workspace: Workspace, part_set: PartSet, document: Document, args: argparse.Namespace) -> int:
    from fs_cli.parts import plan_part_release, run_part_release

    plan = plan_part_release(workspace, part_set, args.bump, document)
    kind = _release_kind(plan.released, args.hard)
    if plan.released:
        previous = plan.previous.name if plan.previous else "none"
        print(f"{kind} of the {part_set.name} part set to {document.name} as {plan.version_name} (previous release: {previous})")
    else:
        print(f"{kind} of the {part_set.name} part set to {document.name} as {plan.version_name}")
    tabs = ", ".join(studio.tab_name for _, studios in plan.definitions for studio in studios)
    steps = [
        f"Create version {plan.version_name} in the backend document",
        f"Point {plan.studio.name} in the {plan.label} at that version",
        f"Build {tabs} in the {plan.label}, and write its manifest there",
    ]
    if plan.released is not None:
        steps.append(
            "Record where its Part Studios are beside "
            + ", ".join(definition.name for definition, _ in plan.definitions)
            + ", and write their exports again"
        )
    if args.hard or plan.released is None:
        steps.append(f"Create version {plan.version_name} in the {plan.label}" + (", and tag the release" if plan.released else ""))
    for number, step in enumerate(steps, 1):
        print(f"  {number}. {step}")
    if args.dry_run:
        return 0
    if not args.yes:
        confirm("Versions can't be deleted.")
    run_part_release(workspace, plan, args.description, args.hard)
    print(f"Released {plan.version_name}.")
    if plan.released is None:
        return 0
    print("Commit the recorded locations and exports.")
    if not args.hard:
        print(SOFT_RELEASED)
    elif is_repository(workspace.config.root):
        assert plan.studio.local_code is not None
        tag_release(
            workspace,
            plan.studio.path,
            plan.released,
            plan.studio.local_code,
            not args.no_push_tags,
            tagged=part_set.name,
        )
    return 0


SOFT_RELEASED = (
    "It's a soft release: its frontend isn't versioned, so people's documents don't update to it yet. Once it's "
    "checked there, `fs publish` versions the frontend for it, and tags it in git, as a hard release (--hard) would have."
)


def _release_kind(released: object, hard: bool) -> str:
    return "Test release" if released is None else "Hard release" if hard else "Soft release"


def deprecate(workspace: Workspace, args: argparse.Namespace) -> int:
    plan = plan_deprecate(workspace, args.script, args.keep_backend)
    studio = plan.studio
    print(f"Deprecating {studio.path}:")
    steps = []
    if plan.code != studio.local_code:
        steps.append(f'Rename its feature "{DEPRECATED}...", and push it')
    steps += [
        f"Create version {plan.version_name} in the backend document",
        f"Point {plan.frontend_studio.name} in the frontend document at that version",
        f"Take it out of FRCDesignApp: remove its entry from featurescripts.json, and rename its icon and its "
        f"example (unless another feature's is it too) {DEPRECATED}...",
        f"Rename it {plan.frontend_name}",
    ]
    if args.hard:
        steps.append(f"Create version {plan.version_name} in the frontend document")
    if args.keep_backend:
        assert studio.remote
        steps.append(f"Rename its tab in the backend document {deprecated_name(studio.remote.name)}")
    else:
        steps.append(f"Delete its tab in the backend document, and {studio.path}")
    # The API can't rename folders
    steps.append(f"By hand: rename any folders holding its tabs {DEPRECATED}..., so there's no confusion")
    for number, step in enumerate(steps, 1):
        print(f"  {number}. {step}")
    if args.dry_run:
        return 0
    if not args.yes:
        confirm("Versions can't be deleted.")
    run_deprecate(workspace, plan, args.description, args.hard)
    print(f"Deprecated {studio.path}. Now rename any folders holding its tabs by hand (step {len(steps)}).")
    return 0


def publish(workspace: Workspace, args: argparse.Namespace) -> int:
    """`fs publish`: versions the frontends for soft releases, leaving them as hard releases would."""
    config = workspace.config
    names = {each.title if (each := config.part_set(name)) else feature_name_for(name) for name in args.names}
    releases = soft_releases(workspace, names or None)
    if not releases:
        print("There are no soft releases to publish: every frontend has its release versions.")
        return 0
    print("Soft releases, whose frontends don't have their versions:")
    for release in releases:
        description = f": {release.version.description}" if release.version.description else ""
        print(f"  {release.version.name} (to {release.document.name}){description}")
    if args.dry_run:
        return 0
    if not args.yes:
        confirm("Versions can't be deleted.")
    for release in releases:
        target = workspace.instance_of(release.document)
        workspace.remote_for(release.document).create_version(target, release.version.name, release.version.description)
    print(f"Created {_plural(len(releases), 'version')}.")
    # They're hard releases now
    tag_versions(workspace, releases, not args.no_push_tags)
    return 0


def pull_std(workspace: Workspace, args: argparse.Namespace) -> int:
    std_dir = workspace.config.std_dir
    before = StdMetadata.load(std_dir).version
    if args.from_onshape:

        def confirm_download(count: int) -> None:
            if not args.yes:
                confirm(
                    f"Downloading {_plural(count, 'file')} takes {count} API calls."
                )

        update = pull_from_onshape(
            std_dir, workspace.remote, args.dry_run, confirm_download
        )
    else:
        update = pull_from_mirror(std_dir, args.dry_run)
    verb = "Would update" if args.dry_run else "Updated"
    if update.changed or update.removed:
        print(
            f"{verb} std/ from {before or 'nothing'} to {update.version}: {len(update.changed)} files changed, {len(update.removed)} removed."
        )
    else:
        print(f"std/ is already up to date ({update.version}).")
    if not args.dry_run:
        from fs_lsp.tools.update_stdlib import regenerate

        print(f"Regenerated the language server's stdlib index: {regenerate(std_dir)}.")
        if update.version != before:
            print(
                f"Run `fs update-std` to move your FeatureScripts to {update.version}, then `fs push`."
            )
    return 0


def icons(config: Config, args: argparse.Namespace) -> int:
    from fs_cli.icons import screenshot_preview

    paths = [pathlib.Path(icon) for icon in args.icons]
    missing = [str(path) for path in paths if not path.is_file()]
    if missing:
        print(f"No such icons: {', '.join(missing)}")
        return 1
    screenshot_preview(paths, pathlib.Path(args.output))
    print(f"Saved {args.output}")
    return 0


def gen(config: Config, args: argparse.Namespace) -> int:
    # Imports need a version, which is only known for studios synced on this machine
    synced = {
        entry.file: (element_id, entry.microversion_id)
        for element_id, entry in State.load(config.state_path, config.studios_path).studios.items()
        if entry.microversion_id
    }
    generated = generate(config.code_dir, StdMetadata.load(config.std_dir).number, synced)
    changed = [result for result in generated if result.changed]
    for result in changed:
        path = _display_path(result.output)
        if args.dry_run:
            print(f"Would update {path}")
        else:
            result.output.write_text(result.code, newline="")
            print(f"Updated {path}")
    if not generated:
        print("No definitions found.")
    elif not changed:
        print("Every generated file is up to date.")
    elif not args.dry_run:
        print("Run `fs push` to push them.")
    return 0


def check(config: Config, args: argparse.Namespace) -> int:
    project = _project(config)
    counts = collections.Counter()
    files = 0
    fixed = 0
    for module in _select_modules(project, args.targets):
        # A snapshot keeps the project's files as they are for the checks, which look at other files many times
        with project.snapshot():
            problems = project.check(module)
        if getattr(args, "fix", False) and problems and not is_generated(module.path.name):
            from fs_lsp.quick_fixes import apply_fixes, quick_fixes

            source, count = apply_fixes(module.parsed.source, quick_fixes(project, module, problems))
            if count:
                module.path.write_text(source, encoding="utf-8", newline="")
                fixed += count
                print(f"Fixed {_plural(count, 'problem')} in {_display_path(module.path)}")
                module = project.module(module.path)
                with project.snapshot():
                    problems = project.check(module)
        files += 1 if problems else 0
        for problem in problems:
            line, character = module.position(problem.start)
            print(
                f"{_display_path(module.path)}:{line + 1}:{character + 1}: {problem.severity}: {problem.message} [{problem.code}]"
            )
            counts[problem.severity] += 1
    if not counts:
        print("No problems found." if not fixed else "No problems left.")
        return 0
    summary = " and ".join(
        _plural(counts[severity], severity) for severity in ("error", "warning") if counts[severity]
    )
    print(f"{summary} in {_plural(files, 'file')}.")
    return 1


def format_files(config: Config, args: argparse.Namespace) -> int:
    project = _project(config)
    changed = []
    for module in _select_modules(project, args.targets):
        if is_generated(module.path.name):
            continue
        source = module.path.read_text(encoding="utf-8")
        formatted = format_source(source)
        if formatted == source:
            continue
        changed.append(module)
        if not args.check:
            module.path.write_text(formatted, encoding="utf-8", newline="")
        print(_display_path(module.path))
    if args.check:
        print(f"{_plural(len(changed), 'file')} would be formatted." if changed else "Everything is formatted.")
        return 1 if changed else 0
    print(f"Formatted {_plural(len(changed), 'file')}." if changed else "Everything is formatted.")
    return 0


def deps(config: Config, args: argparse.Namespace) -> int:
    project = _project(config)
    for module in _select_modules(project, args.targets):
        print(module.relative)
        print("  imports:")
        for imported in module.imports:
            if imported.is_std:
                description = imported.path
            elif imported.namespace:
                description = f"{imported.namespace}:: {imported.path} (not a Feature Studio)"
            else:
                target = project.resolve(imported)
                description = target.relative if target else f"{imported.path} (unknown)"
            print(f"    {'export ' if imported.exported else ''}{description}")
        importers = project.importers(module)
        print("  imported by:" + ("" if importers else " nothing"))
        for importer in importers:
            print(f"    {importer.relative}")
    return 0


def unused(config: Config, args: argparse.Namespace) -> int:
    project = _project(config)
    found = 0
    for usage in project.usages(_select_modules(project, args.targets)):
        if not usage.exported or usage.other_files or usage.named_in_strings:
            continue
        if usage.local_uses and not args.local:
            continue
        line, character = usage.module.position(usage.declaration.token.offset)
        where = f"only used in {usage.module.relative}" if usage.local_uses else "unused"
        print(
            f"{_display_path(usage.module.path)}:{line + 1}:{character + 1}: {usage.declaration.name} ({usage.declaration.kind}) is {where}"
        )
        found += 1
    if not found:
        print("Every export is used.")
    return 1 if found else 0


def mv(config: Config, args: argparse.Namespace) -> int:
    source, destination = pathlib.Path(args.source), pathlib.Path(args.destination)
    if destination.is_dir() and source.exists() and not source.samefile(destination):
        destination = destination / source.name
    old, new = relative_paths(config.code_dir, [source, destination])
    if old is None or new is None:
        raise UsageError(f"Both paths must be in {_display_path(config.code_dir)}/.")
    if source.exists():
        if destination.exists():
            raise UsageError(f"{args.destination} already exists.")
        destination.parent.mkdir(parents=True, exist_ok=True)
        source.rename(destination)
        print(f"Moved {old} to {new}")
    elif not destination.exists():
        raise UsageError(f"Neither {args.source} nor {args.destination} exists.")
    renames = {old: new}
    for file in rename_studio_files(config.studios_path, renames):
        print(f"{file} stays synced with its tab as {renamed(file, renames)}")
    for file in sorted(config.code_dir.rglob("*.fs")):
        code = file.read_text()
        updated = rename_path_imports(code, renames)
        if updated != code:
            file.write_text(updated, newline="")
            print(f"Updated imports of it in {_display_path(file)}")
    return 0


def fsdoc(config: Config, args: argparse.Namespace) -> int:
    import requests

    from fs_cli.fsdoc import crawl, markdown_path

    def fetch(url: str) -> str:
        response = requests.get(url, timeout=30)
        response.raise_for_status()
        response.encoding = "utf-8"
        return response.text

    folder = config.root / "docs" / "featurescripts" / "fsdoc"
    pages = crawl(fetch)
    written = set()
    for page, markdown in sorted(pages.items()):
        path = folder / markdown_path(page)
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists() or path.read_text(encoding="utf-8") != markdown:
            path.write_text(markdown, encoding="utf-8", newline="")
            print(f"Wrote {_display_path(path)}")
        written.add(path)
    # Pages FsDoc no longer has
    for path in sorted(folder.rglob("*.md")):
        if path not in written and path.name != "README.md":
            path.unlink()
            print(f"Deleted {_display_path(path)}")
    print(f"{_plural(len(pages), 'page')} in {_display_path(folder)}.")
    return 0


def cots(config: Config, args: argparse.Namespace) -> int:
    from fs_cli.cots import CotsError, FrcDesign, find

    library = FrcDesign(args.library, args.days)
    try:
        parts = find(library.parts(), args.query)[: args.limit]
        if not parts:
            print("No parts match.")
            return 1
        width = max(len(str(part.uses)) for part in parts)
        for rank, part in enumerate(parts, 1):
            vendors = f" [{', '.join(part.vendors)}]" if part.vendors else ""
            print(f"{part.uses:>{width}}  {part.name} ({part.group}){vendors}")
            if args.details:
                for line in library.options(part):
                    print(f"{'':>{width}}    {line}")
                for record in library.records(part):
                    if record.get("partNumber"):
                        options = f" [{record['options']}]" if record["options"] else ""
                        print(f"{'':>{width}}    {record['partNumber']}: {record.get('name')}{options} {record.get('url') or ''}".rstrip())
    except CotsError as error:
        raise UsageError(str(error)) from error
    return 0


def step(config: Config, args: argparse.Namespace) -> int:
    from fs_cli.step import StepError, StepFile

    try:
        trimmed = StepFile(pathlib.Path(args.file)).trimmed(args.z)
    except (OSError, StepError) as error:
        raise UsageError(str(error)) from error
    pathlib.Path(args.output).write_text(trimmed)
    print(f"Saved {args.output} ({len(trimmed) // 1024} KB)")
    return 0


def evaluate(config: Config, args: argparse.Namespace) -> int:
    from fs_eval import Evaluator, FSError, to_display

    try:
        print(to_display(Evaluator(config.root).eval(args.expression, args.module)))
    except FSError as e:
        print(f"Error: {e}", file=sys.stderr)
        return 1
    return 0


def render(config: Config, args: argparse.Namespace) -> int:
    from fs_cli.render import RenderError, render_command

    try:
        return render_command(config, args)
    except RenderError as error:
        raise UsageError(str(error)) from error


def audit(config: Config, args: argparse.Namespace) -> int:
    from fs_cli.audit import OPEN_REQUEST, audit_page, check_problems, feature_tables, split_page
    from fs_cli.configurations import configuration_page, configuration_script, part_set_views
    from fs_cli.live_dialog import dialog_data, page_script

    path = pathlib.Path(args.file)
    if not path.is_file():
        raise UsageError(f"{args.file} isn't a file.")
    project = _project(config)
    feature = args.feature
    with project.snapshot():
        # The dialog's page, without its parameters, which the page's script draws
        shell = split_page(render_feature(project, config.std_dir, path, feature, {}, args.theme)[0])[0]
        data, conditions = dialog_data(project, config.std_dir, path, feature, args.theme)
        module = project.module(path.resolve())
        problems = check_problems(project, module) if module is not None else []
        tables = feature_tables(config, project, module) if module is not None else []
    name = data["title"].removesuffix(" 1")
    writeup_path = path.with_suffix(".md")
    writeup = writeup_path.read_text() if writeup_path.is_file() else None
    source = pathlib.Path(os.path.relpath(path.resolve(), config.root)).as_posix()
    configurations = [
        (view.label, split_page(configuration_page(view.tab, view.configuration, {}, args.theme))[0],
         configuration_script(view.configuration, args.theme), view.target)
        for view in part_set_views(config, path)
        if feature is None or view.feature == feature
    ]
    parts = None
    if configurations:
        from fs_cli.render import feature_parts_page

        parts = feature_parts_page(config, path, feature, each_option=args.each_option)
    page = audit_page(
        name, source, shell, page_script(data, conditions), writeup, problems, args.theme, tables, args.artifact, configurations,
        parts,
    )
    output = pathlib.Path(args.output) if args.output else config.root / ".fs-audit" / f"{args.feature or path.stem}.html"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(page)
    shown = f"{len(configurations)} Part Studio configurations" if configurations else (
        f"{len(data['parameters'])} parameters, {conditions.count("(v) =>")} conditions"
    )
    print(f"Wrote {_display_path(output)}: {shown}, {len(problems)} problems.")
    if args.open:
        if os.environ.get("TERM_PROGRAM") != "vscode" and "VSCODE_PID" not in os.environ:
            print("Not running in VS Code, so not shown in its preview: open the page instead.")
            return 0
        # The extension watches for this, and shows the feature's preview (in each window with the repo open)
        request = config.root / OPEN_REQUEST
        request.parent.mkdir(parents=True, exist_ok=True)
        request.write_text(json.dumps({"file": path.resolve().as_posix(), "feature": feature}), newline="")
        print("Showed it in VS Code's feature preview (if the FeatureScript extension is running).")
    return 0


def table(config: Config, args: argparse.Namespace) -> int:
    from fs_cli.lookup_tables import find_tables, find_uses, source_evaluator, to_html, to_markdown, to_text
    from fs_eval import Evaluator

    project = _project(config)
    evaluator = Evaluator(config.root)
    tables = []
    for module in _select_modules(project, args.targets):
        # Only files which could hold one, as evaluating every constant everywhere is slow
        if '"entries"' not in module.path.read_text():
            continue
        source = source_evaluator(project, config.std_dir, module.path)
        tables += [
            found
            for found in find_tables(evaluator, module.path, config.code_dir, source)
            if not args.name or any(name.lower() in found.name.lower() for name in args.name)
        ]
    if not tables:
        print("No lookup tables found.")
        return 1
    find_uses(tables, config.code_dir)
    if args.html:
        output = pathlib.Path(args.html)
        output.write_text(to_html(tables))
        print(f"Wrote {len(tables)} tables to {_display_path(output)}")
    elif args.md:
        print(to_markdown(tables))
    else:
        print(to_text(tables))
    return 0


def ui(config: Config, args: argparse.Namespace) -> int:
    path = pathlib.Path(args.file)
    if not path.is_file():
        raise UsageError(f"{args.file} isn't a file.")
    overrides = {}
    for setting in args.set:
        name, separator, value = setting.partition("=")
        if not separator:
            raise UsageError(f"--set takes NAME=VALUE, not {setting!r}.")
        overrides[name.strip()] = value.strip()
    page, warnings = render_feature(_project(config), config.std_dir, path, args.feature, overrides, args.theme)
    if args.output == "-":
        # For the VS Code extension's preview
        for warning in warnings:
            print(f"Warning: {warning}", file=sys.stderr)
        print(page)
        return 0
    for warning in warnings:
        print(f"Warning: {warning}")
    output = pathlib.Path(args.output or (args.feature or path.stem) + ".png")
    if args.html:
        output.with_suffix(".html").write_text(page)
    screenshot(page, output)
    print(f"Saved {output}")
    return 0


def refs(config: Config, args: argparse.Namespace) -> int:
    project = _project(config)
    with project.snapshot():
        found = project.references_to_name(args.name) or project.std_references_to_name(args.name)
    if not found:
        print(f"Nothing called {args.name} is declared at the top level of a FeatureScript or std.")
        return 1
    for module, declaration, references in found:
        line, character = module.position(declaration.token.offset)
        print(
            f"{declaration.name} ({declaration.kind}) defined at {_display_path(module.path)}:{line + 1}:{character + 1}"
        )
        for owner, token in references:
            line, character = owner.position(token.offset)
            print(
                f"  {_display_path(owner.path)}:{line + 1}:{character + 1}: {owner.line_text(line).strip()}"
            )
        if not references:
            print("  (unused)")
    return 0


def doc(config: Config, args: argparse.Namespace) -> int:
    from fs_lsp.hover import _stdlib_markdown, declaration_markdown
    from fs_lsp.stdlib import stdlib

    project = _project(config)
    sections = []
    with project.snapshot():
        for module in project.modules():
            for declaration in module.top_level.get(args.name, []):
                sections.append(f"{declaration_markdown(module.parsed, declaration)}\n\nFrom {_display_path(module.path)}")
    sections.extend(
        _stdlib_markdown(symbol) + f"\n\nFrom std's {symbol.module}"
        for symbol in stdlib().lookup(args.name)
        if symbol.parent is None
    )
    if not sections:
        print(f"Nothing called {args.name} is declared at the top level of a FeatureScript or std.")
        return 1
    print("\n\n---\n\n".join(sections))
    return 0


def rename(config: Config, args: argparse.Namespace) -> int:
    from fs_lsp.project import RenameError

    project = _project(config)
    with project.snapshot():
        found = [
            (module, declaration)
            for module, declaration, _ in project.references_to_name(args.name)
            if args.file is None or module.path.resolve() == pathlib.Path(args.file).resolve()
        ]
        if not found:
            print(f"Nothing called {args.name} is declared at the top level of a FeatureScript" + (f" in {args.file}." if args.file else "."))
            return 1
        if len(found) > 1:
            places = ", ".join(_display_path(module.path) for module, _ in found)
            raise UsageError(f"{args.name} is declared in {places}; choose one with --file.")
        module, declaration = found[0]
        try:
            edits = project.rename_edits(module, declaration.token.offset, args.new_name)
        except RenameError as error:
            raise UsageError(str(error)) from error
    generated = [path for path in edits if is_generated(path.name)]
    if generated:
        raise UsageError(
            f"{args.name} is used in generated files ({', '.join(_display_path(path) for path in generated)}): rename it "
            "in their definitions, and run fs gen."
        )
    count = sum(len(spans) for spans in edits.values())
    for path, spans in sorted(edits.items()):
        if not args.dry_run:
            source = path.read_text()
            for start, end in reversed(spans):
                source = source[:start] + args.new_name + source[end:]
            path.write_text(source, newline="")
        print(f"{'Would update' if args.dry_run else 'Updated'} {_display_path(path)} ({len(spans)})")
    print(f"{'Would rename' if args.dry_run else 'Renamed'} {args.name} to {args.new_name}: {count} uses in {len(edits)} files.")
    return 0


def _project(config: Config) -> Project:
    return Project(config.root, config.code_dir, config.studios_path, config.std_dir)


def _select_modules(project: Project, targets: list[str]) -> list[Module]:
    """The modules matching targets (.fs files, folders, or file names), or every module. Local files (like
    `example.local.fs`, kept for reference) are only included when they're named."""
    modules = project.modules()
    if not targets:
        return [module for module in modules if not is_local(module.path.name)]
    code_dir = project.code_dir.resolve()
    selected: list[Module] = []
    for target in targets:
        path = pathlib.Path(target).resolve()
        if path == code_dir or code_dir in path.parents:
            matched = [
                module
                for module in modules
                if module.path == path or (path in module.path.parents and not is_local(module.path.name))
            ]
        else:
            matched = [
                module
                for module in modules
                if target in (module.path.name, module.path.stem)
            ]
        if not matched:
            raise UsageError(f'No FeatureScript matches "{target}".')
        selected.extend(module for module in matched if module not in selected)
    return selected


def _display_path(path: pathlib.Path) -> str:
    """The path relative to the working directory, with forward slashes on Windows too."""
    try:
        return pathlib.Path(os.path.relpath(path)).as_posix()
    except ValueError:  # On another drive than the working directory (Windows)
        return pathlib.Path(path).as_posix()


# Commands which don't need Onshape
# Offline commands which change fs-studios.json or .fs-state.json, so hold their lock (see `state_lock`)
def _api_for(workspace: Workspace, url: str):
    """What reaches the document a url names: a document in [tool.fs.documents] with its own keys, else the usual
    keys."""
    from onshape_api.paths.paths import url_to_element_path

    path = url_to_element_path(url)
    document = next((each for each in workspace.config.documents if each.document_id == path.document_id), None)
    remote = workspace.remote_for(document) if document is not None else workspace.remote
    assert isinstance(remote, OnshapeRemote)
    return remote.api, path


def configuration(workspace: Workspace, args: argparse.Namespace) -> int:
    from onshape_api.endpoints.elements import get_configuration

    print(json.dumps(get_configuration(*_api_for(workspace, args.url)), indent=1))
    return 0


def features(workspace: Workspace, args: argparse.Namespace) -> int:
    from onshape_api.endpoints.part_studios import get_features

    print(json.dumps(get_features(*_api_for(workspace, args.url)), indent=1))
    return 0


def build(workspace: Workspace, args: argparse.Namespace) -> int:
    """`fs build SET`: a part set's test Part Studios, in the backend or (`--to`) another backend."""
    from fs_cli.parts import part_set_script, run_build, run_diagnose

    config = workspace.config
    part_set = config.find_part_set(args.part_set)
    document = config.find_document(args.to, Role.BACKEND) if args.to else config.backend_document
    remote, instance = workspace.remote_for(document), workspace.instance_of(document)
    where = "the backend document" if document == config.backend_document else document.name
    if args.diagnose:
        if not args.yes:
            confirm(
                f"This writes the {part_set.name} configurations in stages to `<Part> (DIAGNOSE)` Part Studios in "
                f"{where}, stopping at the first stage Onshape refuses."
            )
        for studio, diagnosis in run_diagnose(workspace, part_set, remote, instance):
            print(f"{studio.tab_name}: {_tab_url(document, instance, diagnosis.element_id)}")
            if diagnosis.features is not None:
                print(f"  Its (TEST) tab's features: {', '.join(diagnosis.features) or 'none'}")
            for stage in diagnosis.accepted:
                print(f"  accepted {stage}")
            if diagnosis.refused is not None:
                stage, error = diagnosis.refused
                print(f"  refused {stage}: {error}")
        return 0
    if not args.yes:
        confirm(
            f"This builds the {part_set.name} Part Studios in {where}, named `<Part> (TEST)`, replacing any "
            "configuration they have."
        )
    feature = None
    if document != config.backend_document:
        # Its FeatureScript, with what it imports, as `fs push --to` pushes it, which the studios are built from
        from fs_cli.push_to import plan_push_to, run_push_to

        script = pathlib.Path(part_set_script(workspace, part_set))
        plan = plan_push_to(config, remote, document, instance, [script])
        print(f"Pushing {', '.join(tab.path for tab in plan.studios)} to {document.name}...")
        run_push_to(remote, plan)
        pushed = next(tab for tab in plan.studios if tab.file.resolve() == script.resolve())
        feature = next(each for each in remote.list_studios(instance) if each.element_id == pushed.element_id)
    for studio, built in run_build(workspace, part_set, remote, instance, feature):
        print(
            f"{studio.tab_name} ({'created' if built.created else 'updated'}, {built.status}): "
            f"{_tab_url(document, instance, built.element_id)}"
        )
    return 0


def _tab_url(document: Document, instance: InstancePath, element_id: str) -> str:
    return f"{document.base_url}/documents/{instance.document_id}/w/{instance.instance_id}/e/{element_id}"


STATE_COMMANDS = {"mv", "unlink", "mark-released"}

OFFLINE_COMMANDS = {
    "check": check,
    # Online with --run
    "releases": releases,
    "format": format_files,
    "mv": mv,
    "ui": ui,
    "eval": evaluate,
    "table": table,
    "audit": audit,
    "render": render,
    "deps": deps,
    "strings": strings,
    "unused": unused,
    "refs": refs,
    "rename": rename,
    "doc": doc,
    "gen": gen,
    "icons": icons,
    "cots": cots,
    "fsdoc": fsdoc,
    "step": step,
    "unlink": unlink,
    "mark-released": mark_released,
}

COMMANDS = {
    "push": push,
    "pull": pull,
    "sync": sync,
    "status": status,
    "diff": diff,
    "changes": changes,
    "update-std": update_std,
    "pull-std": pull_std,
    "release": release,
    "deprecate": deprecate,
    "publish": publish,
    "releases": run_releases,
    "tabs": tabs,
    "link": link,
    "build": build,
    "configuration": configuration,
    "features": features,
}


# Helpers


def do_push(workspace: Workspace, studios: list[Studio], dry_run: bool, quiet: bool = False) -> int:
    """Pushes studios. quiet leaves out "Nothing to push." (when images were pushed)."""
    if not studios:
        if not quiet:
            print("Nothing to push.")
        return 0
    verb = "Would push" if dry_run else "Pushing"
    for studio in studios:
        print(f"{verb} {studio.path}{' (new)' if studio.remote is None else ''}")
    if dry_run:
        return 0
    workspace.push_studios(studios)
    print(f"Pushed {_plural(len(studios), 'Feature Studio')}.")
    return 0


def do_push_images(
    images: Images, to_push: list[Image], studios: list[Studio], pushing: list[Studio], dry_run: bool
) -> list[Studio]:
    """Pushes images, then points their imports at the versions just pushed (and at the new tabs of images whose
    tabs were deleted in Onshape). Returns the studios this changed which weren't being pushed, to push too."""
    if not to_push:
        return []
    verb = "Would push" if dry_run else "Pushing"
    for image in to_push:
        print(f"{verb} {image.path}{' (new)' if image.remote is None else ''}")
    if dry_run:
        return []
    imports = images.push(to_push)
    print(f"Pushed {_plural(len(to_push), 'image')}.")
    # Onshape may keep the old versions until they're pushed (see `Workspace.push_studios`)
    images.workspace.updated_imports.update(element_id for element_id, _ in imports.values())
    scanned = {studio.path: studio for studio in studios}
    extra = []
    for path in images.retarget(imports):
        studio = scanned.get(path)
        if studio is None or studio.local_code is None:
            print(f"Note: updated the imports of images in {path}; run `fs push` on it to push them.")
            continue
        if studio not in pushing:
            # Compared with Onshape as it was before the retarget, so pushing it can't overwrite changes made there
            images.workspace.check(studio)
        with studio.file.open(newline="") as file:
            studio.local_code = file.read()
        if studio not in pushing and studio.status == Status.IN_SYNC:
            extra.append(studio)
    return extra


def do_pull_images(images: Images, to_pull: list[Image], dry_run: bool) -> None:
    if not to_pull:
        return
    if dry_run:
        for image in to_pull:
            print(f"Would pull {image.path}{'' if image.saved else ' (new)'}")
        return
    images.pull(to_pull)
    for image in to_pull:
        print(f"Pulled {image.path}")
    print(f"Pulled {_plural(len(to_pull), 'image')}.")


def _exists_locally(item: Studio | Image) -> bool:
    return (item.local_code if isinstance(item, Studio) else item.local_data) is not None


def check_path_imports(workspace: Workspace, studios: list[Studio], images: list[str] = []) -> None:
    problems = workspace.path_import_problems(studios, images) + workspace.stale_import_problems(studios)
    if problems:
        raise UsageError("Can't push:\n  " + "\n  ".join(problems))


def plan_deletes(
    workspace: Workspace,
    studios: list[Studio],
    dry_run: bool,
    yes: bool,
    new: list[Studio] = [],
) -> tuple[list[Studio], int]:
    """Picks the tabs of deleted files to delete, skipping any another file still imports.

    Lists them and asks for confirmation (unless yes or dry_run), so call this before changing
    anything. If there are `new` files too, which might be the deleted ones renamed, says how to
    keep the deleted ones' tabs. Returns the studios to delete, and 1 if any were skipped.
    """
    to_delete = []
    for studio in studios:
        assert studio.remote
        importers = workspace.importers(studio.remote.element_id)
        if studio.released:
            print(
                f"Skipping deleting {studio.path} in Onshape: it's released, and Part Studios using its feature only "
                "update to versions of the same tab. Restore the file, or retire the feature with `fs deprecate`."
            )
        elif importers:
            print(
                f"Skipping deleting {studio.path} in Onshape: it's still imported by {', '.join(importers)}."
            )
        else:
            to_delete.append(studio)
    skipped = 1 if len(to_delete) < len(studios) else 0
    verb = "Would delete" if dry_run else "Will delete"
    for studio in to_delete:
        print(f"{verb} the {studio.name} tab in Onshape ({studio.path} was deleted)")
    if to_delete and new:
        print(
            f"If {'it was' if len(to_delete) == 1 else 'any were'} renamed to "
            + ", ".join(studio.path for studio in new)
            + " rather than deleted, run `fs mv OLD NEW` first, so the tab (which documents import by id) is kept."
        )
    if to_delete and not dry_run and not yes:
        confirm(
            f"This deletes {_plural(len(to_delete), 'tab')} in Onshape; Part Studios using their features will break."
        )
    return to_delete, skipped


def skip_recreating_released(studios: list[Studio]) -> tuple[list[Studio], int]:
    """Leaves out released studios whose tabs were deleted in Onshape, since recreating them would make new
    tabs (see `load_released`). Returns the rest, and 1 if any were left out."""
    kept = []
    for studio in studios:
        if studio.released and studio.remote is None:
            print(
                f"Skipping {studio.path}: it's released, but its tab was deleted in Onshape, and Part Studios using "
                "its feature can't update to a new tab. Restore the tab from the document's history, or run "
                "`fs mark-released --remove` on it to make a new one anyway."
            )
        else:
            kept.append(studio)
    return kept, 1 if len(kept) < len(studios) else 0


def do_delete(
    workspace: Workspace, studios: list[Studio | Image], dry_run: bool, images: Images | None = None
) -> None:
    if dry_run or not studios:
        return
    workspace.delete_studios([studio for studio in studios if isinstance(studio, Studio)])
    if images is not None:
        images.delete([image for image in studios if isinstance(image, Image)])
    print(f"Deleted {_plural(len(studios), 'tab')}.")


def do_pull(workspace: Workspace, studios: list[Studio], dry_run: bool, quiet: bool = False) -> int:
    """Pulls studios. quiet leaves out "Nothing to pull." (when images were pulled)."""
    if not studios:
        if not quiet:
            print("Nothing to pull.")
        return 0
    if dry_run:
        for studio in studios:
            print(f"Would pull {studio.path}{'' if studio.located else ' (new)'}")
        return 0
    workspace.pull_studios(studios)
    for studio in studios:
        print(f"Pulled {studio.path}")
    print(f"Pulled {_plural(len(studios), 'Feature Studio')}.")
    return 0


def apply_import_updates(
    workspace: Workspace, studios: list[Studio], dry_run: bool
) -> list[Studio]:
    """Writes import versions Onshape changed into local files. Returns the studios updated."""
    if dry_run:
        for studio in studios:
            if studio.import_updates:
                print(f"Would update import versions in {studio.path}")
        return []
    updated = workspace.apply_import_updates(studios)
    for studio in updated:
        print(f"Updated import versions in {studio.path} to match Onshape")
    return updated


def report_skipped(
    studios: list[Studio], reasons: dict[Status, str], skip: tuple[Status, ...] = ()
) -> int:
    """Reports studios which were skipped. Returns 1 if anything was skipped."""
    skipped = [
        studio
        for studio in studios
        if studio.status in reasons and studio.status not in skip
    ]
    for studio in skipped:
        print(f"Skipping {studio.path}: {reasons[studio.status]}.")
    return 1 if skipped else 0


def note(studios: list[Studio], status: Status, message: str) -> None:
    for studio in select(studios, status):
        print(f"Note: {studio.path} {message}.")


def confirm(warning: str) -> None:
    if not sys.stdin.isatty():
        raise UsageError("Refusing to continue without confirmation; pass --yes.")
    answer = input(f"{warning} Continue? [y/N] ").strip().lower()
    if answer != "y":
        raise UsageError("Aborted.")


def ask(question: str) -> bool | None:
    """Asks a yes or no question whose answer defaults to yes. None without a terminal to ask in."""
    if not sys.stdin.isatty():
        return None
    return input(f"{question} [Y/n] ").strip().lower() in ("", "y", "yes")


def _plural(count: int, noun: str) -> str:
    return f"{count} {noun}{'s' if count != 1 else ''}"


def run() -> None:
    sys.exit(main())


if __name__ == "__main__":
    run()
