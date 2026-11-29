"""Releases asked for by files in the repo, which run once their branch is merged into the main branch.

A branch asks for a release by adding a file to `releases/` (see docs/featurescripts/fs-cli.md#release-files), reviewed with its code:

    # releases/frame-hubs.toml
    name = "robotFrame"         # a FeatureScript or a part set, as `fs release NAME` takes it
    bump = "minor"              # major, minor, or patch
    description = "Adds hubs"   # internal, as `--description`

`fs releases --run`, on the main branch once it's what origin has, runs each (to its frontend document), deletes its
file, and commits what the releases recorded. Each is a soft release: its frontend isn't versioned until `fs publish`,
so its frontend can be checked (and a FeatureScript's examples made) first. Without a publish branch, `hard = true`
makes one hard, but never a FeatureScript's first.
"""

from __future__ import annotations

import dataclasses
import pathlib
import tomllib

from fs_cli.config import Config
from fs_cli.git import added_in
from fs_cli.state import load_released, load_studio_files
from fs_cli.versions import VersionType

RELEASES_FOLDER = "releases"
_KEYS = {"name", "bump", "description", "hard"}


class ReleaseFileError(Exception):
    pass


@dataclasses.dataclass
class ReleaseFile:
    path: pathlib.Path
    # What it releases: a FeatureScript or a part set, as `fs release NAME` takes it
    name: str
    bump: VersionType | None
    description: str
    # A hard release, which versions the frontend too; soft otherwise
    hard: bool = False
    # The commit that added it, so a file of the same name asking for a later release isn't taken for this one
    added: str | None = None

    @property
    def marker(self) -> str:
        """Ends the description of what it releases, so a release Onshape already has is found again."""
        added = f" {self.added[:12]}" if self.added else ""
        return f"[{RELEASES_FOLDER}/{self.path.name}{added}]"

    @property
    def described(self) -> str:
        return f"{self.description} {self.marker}".strip()


def folder(config: Config) -> pathlib.Path:
    return config.root / RELEASES_FOLDER


def pending(config: Config) -> list[ReleaseFile]:
    """Every release file, in name order, which is the order they run in."""
    if not folder(config).is_dir():
        return []
    return [load(config, path) for path in sorted(folder(config).glob("*.toml"))]


def is_first_release(config: Config, script: str) -> bool:
    """Whether `script` (a FeatureScript, by its name or file, as `fs release` takes it) has never been released, by
    fs-studios.json's released tabs (no API calls). A script it doesn't know isn't, here: releasing it says why."""
    released = load_released(config.studios_path)
    matches = [
        element_id
        for element_id, file in load_studio_files(config.studios_path).items()
        if pathlib.PurePosixPath(file).stem == script or script.replace("\\", "/").endswith(file)
    ]
    return bool(matches) and not any(element_id in released for element_id in matches)


def load(config: Config, path: pathlib.Path) -> ReleaseFile:
    where = path.relative_to(config.root).as_posix()
    try:
        data = tomllib.loads(path.read_text())
    except tomllib.TOMLDecodeError as error:
        raise ReleaseFileError(f"{where} isn't valid TOML: {error}") from error
    unknown = set(data) - _KEYS
    if unknown:
        raise ReleaseFileError(f"{where} has unknown keys: {', '.join(sorted(unknown))} (it takes {', '.join(sorted(_KEYS))}).")
    name = data.get("name")
    if not isinstance(name, str) or not name:
        raise ReleaseFileError(f"{where} must name what it releases: a FeatureScript or a part set (name = \"robotFrame\").")
    bump = data.get("bump")
    if bump is not None and bump not in [version_type.value for version_type in VersionType]:
        raise ReleaseFileError(f"{where}: bump is major, minor, or patch, not {bump!r}.")
    held = config.held.get(name) or config.held.get(pathlib.Path(name).stem)
    if held is not None:
        raise ReleaseFileError(f"{where}: {name} is held back from release ([tool.fs.held]): {held}")
    part_set = config.part_set(name)
    hard = data.get("hard", False)
    if not isinstance(hard, bool):
        raise ReleaseFileError(f"{where}: hard is true or false.")
    if hard and config.publish_branch not in (None, config.main_branch):
        raise ReleaseFileError(
            f"{where}: releases on {config.main_branch} are soft, and {config.publish_branch} makes them hard: leave out hard."
        )
    if part_set is not None:
        if part_set.frontend is None:
            raise ReleaseFileError(f"{where}: the {name} part set has no frontend document ([tool.fs.parts.{name}] frontend).")
    elif hard and is_first_release(config, name):
        raise ReleaseFileError(
            f"{where}: {name} has never been released, so its first release is soft: leave out hard, and `fs publish` "
            "versions the frontend for it once its examples are ready."
        )
    return ReleaseFile(
        path,
        name,
        VersionType(bump) if bump is not None else None,
        str(data.get("description", "")),
        hard,
        added_in(config.root, path),
    )
