"""Tests for the fs CLI, run against an in-memory stand-in for Onshape."""

import collections
import copy
import http
import itertools
import json
import pathlib
import re
import subprocess

import pytest

from fs_cli import cli, workspace
from fs_cli.config import Role
from fs_cli.configured_studios import Built, Diagnosis
from fs_cli.frontend import FrontendTab
from fs_cli.remote import RemoteDocument, RemoteImage, RemoteStudio, Version, folder_paths
from fs_cli.versions import ReleasedVersion, VersionType, next_version
from fs_cli.std import StdMetadata
from fs_cli.workspace import Status, update_std_version
from onshape_api.exceptions import ApiError
from onshape_api.paths.paths import InstancePath
from semver import Version as SemVersion

BACKEND = "https://cad.onshape.com/documents/back/w/bw"
FRONTEND = "https://cad.onshape.com/documents/front/w/fw"


def config(frontend: bool = True, extra: str = "") -> str:
    """A [tool.fs] table: the backend, and the frontend FeatureScripts are released to, then `extra` keys."""
    documents = f'documents.backend = {{ role = "backend", url = "{BACKEND}" }}\nbackend = "backend"\n'
    if frontend:
        documents += f'documents.frontend = {{ role = "frontend", url = "{FRONTEND}" }}\nfrontend = "frontend"\n'
    return f"[tool.fs]\n{documents}{extra}"


class FakeOnshape:
    """Mimics the parts of Onshape the CLI uses. Every edit bumps a studio's microversion."""

    def __init__(self) -> None:
        # (document id, instance id) -> element id -> studio
        self.instances: dict[tuple[str, str], dict[str, dict]] = {}
        self.versions_by_document: dict[str, list[Version]] = {}
        self.ids = itertools.count()
        self.pulls = 0
        # Every API call made, by method
        self.calls: collections.Counter[str] = collections.Counter()
        self.folders_error: Exception | None = None
        # (document id, instance id) -> element id -> image tab
        self.image_tabs: dict[tuple[str, str], dict[str, dict]] = {}
        # (document id, instance id) -> Part Studio tab name -> element id
        self.part_studios: dict[tuple[str, str], dict[str, str]] = {}
        # Part Studio element id -> the folders holding it
        self.part_studio_folders: dict[str, tuple[str, ...]] = {}
        # (document id, studio name, Feature Studio element id, its microversion) of each build
        self.builds: list[tuple[str, str, str, str]] = []
        # (document id, studio name, the tab it's built in) of each diagnosis
        self.diagnoses: list[tuple[str, str, str]] = []
        self.build_status = "OK"
        # (document id, instance id) -> element id -> (name, data), of file tabs put_file wrote
        self.files: dict[tuple[str, str], dict[str, tuple[str, bytes]]] = {}
        # Documents which anyone with the link can't open (see `shared_document`)
        self.private: set[str] = set()
        # Part Studios with features in them, like a modeled example
        self.modeled: set[str] = set()

    def _id(self, prefix: str) -> str:
        # Like Onshape's: 24 hex digits
        return f"{prefix.encode().hex()}{next(self.ids):022x}"

    def studios(self, document: str = "back", instance: str = "bw") -> dict[str, dict]:
        return self.instances.setdefault((document, instance), {})

    def add(
        self,
        name: str,
        code: str,
        folders: tuple[str, ...] = (),
        features: list[str] | None = None,
        document: str = "back",
        instance: str = "bw",
    ) -> str:
        element_id = self._id("e")
        self.studios(document, instance)[element_id] = {
            "name": name,
            "code": code,
            "mv": self._id("m"),
            "folders": folders,
            "features": features or [],
        }
        return element_id

    def images(self, document: str = "back", instance: str = "bw") -> dict[str, dict]:
        return self.image_tabs.setdefault((document, instance), {})

    def add_image(self, name: str, data: bytes, document="back", instance="bw") -> str:
        element_id = self._id("i")
        self.images(document, instance)[element_id] = {"name": name, "data": data, "mv": self._id("m")}
        return element_id

    def edit(self, element_id: str, code: str, document="back", instance="bw") -> None:
        self.studios(document, instance)[element_id].update(code=code, mv=self._id("m"))

    def code(self, name: str, document="back", instance="bw") -> str:
        studio = next(
            s for s in self.studios(document, instance).values() if s["name"] == name
        )
        return studio["code"]

    def names(self, document="back", instance="bw") -> list[str]:
        return sorted(s["name"] for s in self.studios(document, instance).values())

    # Remote protocol

    def list_studios(self, instance):
        self.calls["list_studios"] += 1
        return [
            RemoteStudio(id, s["name"], s["mv"])
            for id, s in self.studios(
                instance.document_id, instance.instance_id
            ).items()
        ]

    def studio_folders(self, instance):
        self.calls["studio_folders"] += 1
        if self.folders_error:
            raise self.folders_error
        return {
            id: s["folders"]
            for id, s in self.studios(
                instance.document_id, instance.instance_id
            ).items()
        }

    def pull(self, instance, element_id):
        self.calls["pull"] += 1
        self.pulls += 1
        studios = self.studios(instance.document_id, instance.instance_id)
        if element_id not in studios:
            raise ApiError("Not found", http.HTTPStatus.NOT_FOUND)
        return studios[element_id]["code"]

    def push(self, instance, element_id, code):
        self.calls["push"] += 1
        self.edit(element_id, code, instance.document_id, instance.instance_id)
        # Like Onshape, update the version of imports of the pushed studio in the studios importing it
        studios = self.studios(instance.document_id, instance.instance_id)
        version = studios[element_id]["mv"]
        for other_id, other in studios.items():
            if other_id != element_id and f'"{element_id}"' in other["code"]:
                code = re.sub(rf'("{element_id}", version : ")\w+(")', rf"\g<1>{version}\g<2>", other["code"])
                self.edit(other_id, code, instance.document_id, instance.instance_id)
        return []

    def create(self, instance, name):
        self.calls["create"] += 1
        element_id = self.add(
            name, "", document=instance.document_id, instance=instance.instance_id
        )
        studio = self.studios(instance.document_id, instance.instance_id)[element_id]
        return RemoteStudio(element_id, name, studio["mv"])

    def delete(self, instance, element_id):
        self.calls["delete"] += 1
        self.studios(instance.document_id, instance.instance_id).pop(element_id, None)
        self.images(instance.document_id, instance.instance_id).pop(element_id, None)

    def rename(self, instance, element_id, name):
        self.calls["rename"] += 1
        key = (instance.document_id, instance.instance_id)
        if element_id in self.studios(*key):
            self.studios(*key)[element_id]["name"] = name
        parts = self.part_studios.get(key, {})
        for old, each in list(parts.items()):
            if each == element_id:
                parts[name] = parts.pop(old)
        files = self.files.get(key, {})
        if element_id in files:
            files[element_id] = (name, files[element_id][1])

    def feature_names(self, instance, element_id):
        self.calls["feature_names"] += 1
        return self.studios(instance.document_id, instance.instance_id)[element_id][
            "features"
        ]

    def versions(self, instance):
        self.calls["versions"] += 1
        return list(self.versions_by_document.get(instance.document_id, []))

    def create_version(self, instance, name, description):
        self.calls["create_version"] += 1
        version = Version(self._id("v"), name, description)
        self.versions_by_document.setdefault(instance.document_id, []).append(version)
        self.instances[(instance.document_id, version.id)] = copy.deepcopy(
            self.studios(instance.document_id, instance.instance_id)
        )
        self.image_tabs[(instance.document_id, version.id)] = copy.deepcopy(
            self.images(instance.document_id, instance.instance_id)
        )
        return version

    def latest_std_version(self):
        self.calls["latest_std_version"] += 1
        return "2909"

    def default_workspace(self, document_id):
        self.calls["default_workspace"] += 1
        return InstancePath(document_id, "lw")

    def shared_document(self, document_id):
        # Anonymous, so not counted against the API limits, but counted here to see it's checked
        self.calls["shared_document"] += 1
        return None if document_id in self.private else RemoteDocument(f"Document {document_id}", False)

    def list_images(self, instance):
        self.calls["list_images"] += 1
        images = self.images(instance.document_id, instance.instance_id)
        return [RemoteImage(id, image["name"], image["mv"]) for id, image in images.items()]

    def download_image(self, instance, element_id):
        self.calls["download_image"] += 1
        return self.images(instance.document_id, instance.instance_id)[element_id]["data"]

    def upload_image(self, instance, name, data):
        self.calls["upload_image"] += 1
        element_id = self.add_image(name, data, instance.document_id, instance.instance_id)
        return RemoteImage(element_id, name, self.images(instance.document_id, instance.instance_id)[element_id]["mv"])

    def update_image(self, instance, element_id, name, data):
        self.calls["update_image"] += 1
        image = self.images(instance.document_id, instance.instance_id)[element_id]
        image.update(data=data, mv=self._id("m"))
        return RemoteImage(element_id, name, image["mv"])

    def build_studio(self, instance, studio, feature_studio_id, microversion_id, element_id=None, by_name=True):
        """As `configured_studios.build` finds or creates its tab, leaving its name."""
        self.calls["build_studio"] += 1
        tabs = self.part_studios.setdefault((instance.document_id, instance.instance_id), {})
        found = next((name for name, id in tabs.items() if id == element_id), None)
        if found is None and by_name and studio.tab_name in tabs:
            found = studio.tab_name
        created = found is None
        if created:
            found = studio.tab_name
            tabs[found] = self._id("p")
        self.builds.append((instance.document_id, studio.name, feature_studio_id, microversion_id))
        return Built(tabs[found], created, self.build_status, found)

    def diagnose_studio(self, instance, studio, built_tab):
        self.calls["diagnose_studio"] += 1
        self.diagnoses.append((instance.document_id, studio.name, built_tab))
        return Diagnosis(self._id("d"), ["no conditions"], None, [])

    def put_file(self, instance, name, data, content_type):
        self.calls["put_file"] += 1
        files = self.files.setdefault((instance.document_id, instance.instance_id), {})
        element_id = next((id for id, (each, _) in files.items() if each == name), None) or self._id("f")
        files[element_id] = (name, data)
        return element_id

    def add_part_studio(self, name, folders=(), document="front", instance="fw") -> str:
        element_id = self._id("p")
        self.part_studios.setdefault((document, instance), {})[name] = element_id
        self.part_studio_folders[element_id] = folders
        return element_id

    def frontend_tabs(self, instance):
        """Feature Studios, then Part Studios, then images and files: enough order for an example after its studios."""
        self.calls["frontend_tabs"] += 1
        key = (instance.document_id, instance.instance_id)
        return [
            *(FrontendTab(id, s["name"], "FEATURESTUDIO", s["folders"]) for id, s in self.studios(*key).items()),
            *(
                FrontendTab(id, name, "PARTSTUDIO", self.part_studio_folders.get(id, ()))
                for name, id in self.part_studios.get(key, {}).items()
            ),
            *(FrontendTab(id, image["name"], "BLOB") for id, image in self.images(*key).items()),
            *(FrontendTab(id, name, "BLOB") for id, (name, _) in self.files.get(key, {}).items()),
        ]

    def model(self, document="front", instance="fw") -> None:
        """Models every Part Studio in the document, like an example made by hand."""
        self.modeled.update(self.part_studios.get((document, instance), {}).values())

    def has_features(self, instance, element_id):
        self.calls["has_features"] += 1
        return element_id in self.modeled

    def create_part_studio(self, instance, name):
        self.calls["create_part_studio"] += 1
        return self.add_part_studio(name, document=instance.document_id, instance=instance.instance_id)

    def read_file(self, instance, name):
        self.calls["read_file"] += 1
        files = self.files.get((instance.document_id, instance.instance_id), {})
        return next((data for each, data in files.values() if each == name), None)


@pytest.fixture
def repo(tmp_path, monkeypatch) -> pathlib.Path:
    # Tabs deleted in the fake are gone at once, so don't wait to list them again
    monkeypatch.setattr(workspace, "RELIST_DELAYS", (0, 0))
    (tmp_path / "pyproject.toml").write_text(config())
    (tmp_path / "featurescripts").mkdir()
    monkeypatch.chdir(tmp_path)
    return tmp_path


@pytest.fixture
def onshape() -> FakeOnshape:
    return FakeOnshape()


def run(onshape: FakeOnshape, *args: str) -> int:
    return cli.main(list(args), remote=onshape)


def local(repo: pathlib.Path, path: str) -> pathlib.Path:
    return repo / "featurescripts" / path


def write(repo: pathlib.Path, path: str, code: str) -> None:
    local(repo, path).parent.mkdir(parents=True, exist_ok=True)
    local(repo, path).write_text(code)


def git(repo: pathlib.Path, *args: str) -> None:
    subprocess.run(
        ["git", "-c", "user.name=t", "-c", "user.email=t@t", *args],
        cwd=repo,
        check=True,
        capture_output=True,
    )


# Syncing


def test_pull_then_push_round_trip(repo, onshape, capsys):
    onshape.add("frame.fs", "FeatureScript 1;\n")
    assert run(onshape, "pull") == 0
    assert local(repo, "frame.fs").read_text() == "FeatureScript 1;\n"

    local(repo, "frame.fs").write_text("FeatureScript 2;\n")
    assert run(onshape, "push") == 0
    assert onshape.code("frame.fs") == "FeatureScript 2;\n"

    capsys.readouterr()
    assert run(onshape, "push") == 0
    assert "Nothing to push." in capsys.readouterr().out


def test_unchanged_studios_are_not_downloaded(repo, onshape):
    onshape.add("frame.fs", "a")
    run(onshape, "pull")
    pulls = onshape.pulls
    run(onshape, "status")
    run(onshape, "push")
    assert onshape.pulls == pulls


def test_push_creates_new_studios(repo, onshape):
    write(repo, "new.fs", "new")
    assert run(onshape, "push") == 0
    assert onshape.code("new.fs") == "new"


def test_push_leaves_onshape_changes_alone(repo, onshape, capsys):
    element_id = onshape.add("frame.fs", "a")
    run(onshape, "pull")
    onshape.edit(element_id, "edited in onshape")

    # Unchanged locally, so it isn't downloaded to see what changed
    pulls = onshape.pulls
    assert run(onshape, "push") == 0
    assert onshape.pulls == pulls
    assert onshape.code("frame.fs") == "edited in onshape"

    capsys.readouterr()
    run(onshape, "status")
    assert Status.REMOTE_CHANGES.value in capsys.readouterr().out
    assert run(onshape, "pull") == 0
    assert local(repo, "frame.fs").read_text() == "edited in onshape"


def test_push_force_overwrites_onshape_changes(repo, onshape):
    element_id = onshape.add("frame.fs", "a")
    run(onshape, "pull")
    onshape.edit(element_id, "edited in onshape")
    assert run(onshape, "push", "--force") == 0
    assert onshape.code("frame.fs") == "a"


def test_push_doesnt_download_studios_whose_imports_onshape_updated(repo, onshape, capsys):
    utils = onshape.add("utils.fs", "utils")
    frame = onshape.add("frame.fs", f'import(path : "{utils}", version : "{OLD}");\nframe\n')
    run(onshape, "pull")
    # Onshape updates the versions of imports between pushes, changing the microversions of the studios importing them
    onshape.edit(frame, f'import(path : "{utils}", version : "{NEW}");\nframe\n')
    local(repo, "utils.fs").write_text("utils2")

    onshape.calls.clear()
    assert run(onshape, "push") == 0
    assert "pull" not in onshape.calls
    assert onshape.code("utils.fs") == "utils2"

    # Still checked by status and pull, which applies the new import version
    capsys.readouterr()
    run(onshape, "status")
    assert "import versions updated in Onshape  (fs pull applies them)" in capsys.readouterr().out
    run(onshape, "pull")
    assert onshape.code("frame.fs") == local(repo, "frame.fs").read_text()


def test_conflicts_require_force(repo, onshape):
    element_id = onshape.add("frame.fs", "a")
    run(onshape, "pull")
    onshape.edit(element_id, "remote")
    local(repo, "frame.fs").write_text("local")

    assert run(onshape, "push") == 1
    assert run(onshape, "pull") == 1
    assert onshape.code("frame.fs") == "remote"
    assert local(repo, "frame.fs").read_text() == "local"

    assert run(onshape, "push", "--force") == 0
    assert onshape.code("frame.fs") == "local"


@pytest.mark.parametrize("answer, pushed", [("", True), ("y", True), ("n", False)])
def test_push_asks_to_overwrite_onshape_changes(repo, onshape, monkeypatch, capsys, answer, pushed):
    element_id = onshape.add("frame.fs", "a")
    run(onshape, "pull")
    onshape.edit(element_id, "remote")
    local(repo, "frame.fs").write_text("local")

    monkeypatch.setattr("sys.stdin.isatty", lambda: True)
    questions = []
    monkeypatch.setattr("builtins.input", lambda question: questions.append(question) or answer)
    assert run(onshape, "push") == (0 if pushed else 1)
    assert "frame.fs  changed locally and in Onshape" in capsys.readouterr().out
    assert questions and "[Y/n]" in questions[0] and "fs pull --force" in questions[0]
    assert onshape.code("frame.fs") == ("local" if pushed else "remote")


def test_pull_keeps_local_changes(repo, onshape):
    onshape.add("frame.fs", "a")
    run(onshape, "pull")
    local(repo, "frame.fs").write_text("local")
    assert run(onshape, "pull") == 1
    assert local(repo, "frame.fs").read_text() == "local"
    assert run(onshape, "pull", "--force") == 0
    assert local(repo, "frame.fs").read_text() == "a"


def test_sync_pushes_and_pulls(repo, onshape):
    remote_id = onshape.add("remote.fs", "r")
    onshape.add("local.fs", "l")
    run(onshape, "pull")
    onshape.edit(remote_id, "r2")
    local(repo, "local.fs").write_text("l2")

    assert run(onshape, "sync") == 0
    assert local(repo, "remote.fs").read_text() == "r2"
    assert onshape.code("local.fs") == "l2"


def test_dry_run_changes_nothing(repo, onshape):
    onshape.add("remote.fs", "r")
    write(repo, "local.fs", "l")
    assert run(onshape, "sync", "--dry-run") == 0
    assert onshape.names() == ["remote.fs"]
    assert not local(repo, "remote.fs").exists()


def test_fresh_clone_uses_git_history(repo, onshape):
    """Without sync state, Onshape matching a committed version means local edits are safe to push."""
    onshape.add("frame.fs", "v1")
    write(repo, "frame.fs", "v1")
    git(repo, "init", "-q")
    git(repo, "add", ".")
    git(repo, "commit", "-qm", "v1")

    local(repo, "frame.fs").write_text("v2")
    assert run(onshape, "push") == 0
    assert onshape.code("frame.fs") == "v2"


def test_studio_files_are_checked_in(repo, onshape, capsys):
    """Which file each studio is synced with is kept apart from the local sync state."""
    element_id = onshape.add("frame.fs", "a")
    run(onshape, "pull")
    assert json.loads((repo / "fs-studios.json").read_text()) == {
        "version": 1,
        "studios": {element_id: "frame.fs"},
        "released": [],
    }
    state = json.loads((repo / ".fs-state.json").read_text())
    assert "file" not in state["studios"][element_id]

    # Moving the file locally updates it
    write(repo, "core/frame.fs", "a")
    local(repo, "frame.fs").unlink()
    run(onshape, "status")
    assert json.loads((repo / "fs-studios.json").read_text())["studios"] == {element_id: "core/frame.fs"}

    # A fresh clone keeps the studio paired with its file, though another file has the same name
    (repo / ".fs-state.json").unlink()
    write(repo, "other/frame.fs", "b")
    capsys.readouterr()
    run(onshape, "status", "--all")
    out = capsys.readouterr().out
    assert re.search(r"core/frame\.fs\s+in sync", out)
    assert re.search(r"other/frame\.fs\s+new locally", out)


def test_fresh_clone_without_history_is_a_conflict(repo, onshape):
    onshape.add("frame.fs", "remote")
    write(repo, "frame.fs", "local")
    assert run(onshape, "push") == 1
    assert onshape.code("frame.fs") == "remote"


def test_deleted_in_onshape_is_recreated_by_push(repo, onshape, capsys):
    element_id = onshape.add("frame.fs", "a")
    run(onshape, "pull")
    del onshape.studios()[element_id]
    capsys.readouterr()
    run(onshape, "status")
    assert Status.DELETED_IN_ONSHAPE.value in capsys.readouterr().out
    assert run(onshape, "push") == 0
    assert onshape.code("frame.fs") == "a"


def test_recreating_a_tab_repoints_the_files_importing_its_old_one(repo, onshape, capsys):
    utils = onshape.add("utils.fs", "u")
    onshape.add("frame.fs", f'import(path : "{utils}", version : "{"a" * 24}");\n')
    git(repo, "init", "-q")
    (repo / ".gitignore").write_text(".fs-state.json\n")
    subprocess.run(["git", "config", "user.name", "t"], cwd=repo, check=True)
    subprocess.run(["git", "config", "user.email", "t@t"], cwd=repo, check=True)
    run(onshape, "pull")
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "Start")
    del onshape.studios()[utils]
    capsys.readouterr()
    # frame.fs would keep importing a tab that's gone
    assert run(onshape, "push") == 2
    assert (
        f"frame.fs imports utils.fs by its old tab ({utils}), which this push makes again under a new id; "
        "push frame.fs too."
    ) in capsys.readouterr().err
    assert onshape.names() == ["frame.fs"]

    # The failed push saved fs-studios.json without the old tab; its last commit still names it
    local(repo, "frame.fs").write_text(local(repo, "frame.fs").read_text() + "// frame\n")
    assert run(onshape, "push") == 0
    new_utils = next(id for id, s in onshape.studios().items() if s["name"] == "utils.fs")
    # Its version is whichever microversion utils.fs had when frame.fs was pushed, which they race for
    assert f'import(path : "{new_utils}", version : "' in onshape.code("frame.fs")
    assert f'import(path : "{new_utils}", version : "' in local(repo, "frame.fs").read_text()


def test_push_deletes_tabs_of_deleted_files(repo, onshape, capsys):
    onshape.add("frame.fs", "a")
    onshape.add("plate.fs", "b")
    run(onshape, "pull")
    local(repo, "frame.fs").unlink()
    capsys.readouterr()
    run(onshape, "status")
    assert Status.DELETED_LOCALLY.value in capsys.readouterr().out

    assert run(onshape, "push", "--dry-run") == 0
    assert "Would delete the frame.fs tab" in capsys.readouterr().out
    assert onshape.names() == ["frame.fs", "plate.fs"]

    assert run(onshape, "push", "--yes") == 0
    assert onshape.names() == ["plate.fs"]
    capsys.readouterr()
    assert run(onshape, "status") == 0
    assert "everything in sync" in capsys.readouterr().out


def test_deleting_tabs_requires_confirmation(repo, onshape, monkeypatch):
    onshape.add("frame.fs", "a")
    run(onshape, "pull")
    local(repo, "frame.fs").unlink()
    write(repo, "plate.fs", "b")
    monkeypatch.setattr("sys.stdin.isatty", lambda: False)
    assert run(onshape, "push") == 2
    # Nothing happens until it's confirmed
    assert onshape.names() == ["frame.fs"]
    assert onshape.calls["create"] == 0

    monkeypatch.setattr("sys.stdin.isatty", lambda: True)
    monkeypatch.setattr("builtins.input", lambda prompt: "y")
    assert run(onshape, "push") == 0
    assert onshape.names() == ["plate.fs"]


def test_tabs_still_imported_are_not_deleted(repo, onshape, capsys):
    utils = onshape.add("utils.fs", "a")
    onshape.add("frame.fs", f'import(path : "{utils}", version : "v");\n')
    run(onshape, "pull")
    local(repo, "utils.fs").unlink()
    capsys.readouterr()
    assert run(onshape, "push", "--yes") == 1
    assert "still imported by frame.fs" in capsys.readouterr().out
    assert onshape.names() == ["frame.fs", "utils.fs"]

    # Deleting both at once is fine
    local(repo, "frame.fs").unlink()
    assert run(onshape, "push", "--yes") == 0
    assert onshape.names() == []


def test_deleted_locally_but_changed_in_onshape(repo, onshape, capsys):
    element_id = onshape.add("frame.fs", "a")
    run(onshape, "pull")
    local(repo, "frame.fs").unlink()
    onshape.edit(element_id, "b")
    capsys.readouterr()
    assert run(onshape, "push", "--yes") == 1
    assert "changed in Onshape" in capsys.readouterr().out
    assert onshape.names() == ["frame.fs"]

    assert run(onshape, "push", "--force", "--yes") == 0
    assert onshape.names() == []


def test_pull_force_restores_deleted_files(repo, onshape):
    onshape.add("frame.fs", "a")
    run(onshape, "pull")
    local(repo, "frame.fs").unlink()
    assert run(onshape, "pull") == 0
    assert not local(repo, "frame.fs").exists()
    assert run(onshape, "pull", "--force") == 0
    assert local(repo, "frame.fs").read_text() == "a"


def test_sync_deletes_tabs_of_deleted_files(repo, onshape):
    onshape.add("frame.fs", "a")
    run(onshape, "pull")
    local(repo, "frame.fs").unlink()
    assert run(onshape, "sync", "--yes") == 0
    assert onshape.names() == []


def git_output(repo: pathlib.Path, *args: str) -> str:
    return subprocess.run(["git", *args], cwd=repo, check=True, capture_output=True, text=True).stdout


def test_push_commits_what_it_pushed(repo, onshape, capsys):
    utils_id = onshape.add("utils.fs", "u")
    git(repo, "init", "-q")
    (repo / ".gitignore").write_text(".fs-state.json\n")
    run(onshape, "pull")
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "Start")
    write(repo, "frame.fs", 'import(path : "utils.fs", version : "");\n')
    # Not pushed, so not committed
    (repo / "notes.txt").write_text("notes")
    git(repo, "add", "notes.txt")
    subprocess.run(["git", "config", "user.name", "t"], cwd=repo, check=True)
    subprocess.run(["git", "config", "user.email", "t@t"], cwd=repo, check=True)
    capsys.readouterr()
    assert run(onshape, "push") == 0
    assert "Committed what was pushed" in capsys.readouterr().out
    assert git_output(repo, "log", "-1", "--format=%s") == "Push frame.fs to Onshape\n"
    committed = git_output(repo, "show", "--name-only", "--format=", "HEAD").split()
    assert committed == ["featurescripts/frame.fs", "fs-studios.json"]
    # As pushed: its import by path resolved to an id
    assert utils_id in git_output(repo, "show", "HEAD:featurescripts/frame.fs")
    assert git_output(repo, "status", "--porcelain") == "A  notes.txt\n"
    # Nothing pushed, nothing committed
    assert run(onshape, "push") == 0
    assert git_output(repo, "log", "-1", "--format=%s") == "Push frame.fs to Onshape\n"


def test_push_resolves_imports_by_path(repo, onshape, capsys):
    utils_id = onshape.add("utils.fs", "u")
    run(onshape, "pull")
    write(repo, "core/shapes.fs", "s")
    write(
        repo,
        "frame.fs",
        'import(path : "utils.fs", version : "");\nimport(path : "core/shapes.fs", version : "");\n',
    )
    assert run(onshape, "push") == 0
    shapes_id = next(id for id, s in onshape.studios().items() if s["name"] == "shapes.fs")
    utils_mv = onshape.studios()[utils_id]["mv"]
    code = onshape.code("frame.fs")
    assert f'import(path : "{utils_id}", version : "{utils_mv}");' in code
    assert f'import(path : "{shapes_id}", version : "' in code
    # The local file is resolved too, so it's in sync
    assert local(repo, "frame.fs").read_text() == code
    capsys.readouterr()
    run(onshape, "status")
    assert "everything in sync" in capsys.readouterr().out


def test_imports_by_path_must_be_pushable(repo, onshape, capsys):
    write(repo, "shapes.fs", "s")
    write(repo, "frame.fs", 'import(path : "shapes.fs", version : "");\n')
    write(repo, "plate.fs", 'import(path : "missing.fs", version : "");\n')
    assert run(onshape, "push", "frame.fs", "plate.fs") == 2
    err = capsys.readouterr().err
    assert "frame.fs imports shapes.fs, which isn't in Onshape yet; push it too." in err
    assert "plate.fs imports missing.fs, which doesn't exist." in err
    assert onshape.names() == []


def test_import_version_updates_after_a_push_are_not_downloaded(repo, onshape, capsys):
    utils = onshape.add("utils.fs", "u")
    frame = onshape.add("frame.fs", f'import(path : "{utils}", version : "aaa");\n')
    run(onshape, "pull")
    local(repo, "utils.fs").write_text("u2")
    assert run(onshape, "push") == 0
    # Onshape updated frame.fs's import of utils.fs, changing its microversion
    assert '"aaa"' not in onshape.code("frame.fs")

    pulls = onshape.pulls
    capsys.readouterr()
    run(onshape, "status")
    assert "everything in sync" in capsys.readouterr().out
    assert onshape.pulls == pulls

    # Edits in Onshape (outside a push) are still downloaded and noticed
    onshape.edit(frame, f'import(path : "{utils}", version : "bbb");\nchanged\n')
    capsys.readouterr()
    run(onshape, "status")
    assert Status.REMOTE_CHANGES.value in capsys.readouterr().out


# Folders


def test_first_pull_mirrors_folders(repo, onshape):
    onshape.add("frame.fs", "f", folders=("Robot", "Structure"))
    onshape.add("util.fs", "u")
    assert run(onshape, "pull") == 0
    assert local(repo, "Robot/Structure/frame.fs").read_text() == "f"
    assert local(repo, "util.fs").read_text() == "u"

    local(repo, "Robot/Structure/frame.fs").write_text("f2")
    assert run(onshape, "push") == 0
    assert onshape.code("frame.fs") == "f2"


def test_api_calls_are_minimal(repo, onshape):
    onshape.add("a.fs", "a", folders=("Robot",))
    onshape.add("b.fs", "b")
    run(onshape, "pull")
    # Folders are only looked up because these studios are new to the repo
    assert onshape.calls == {"list_studios": 1, "studio_folders": 1, "pull": 2, "list_images": 1}

    onshape.calls.clear()
    run(onshape, "status")
    run(onshape, "push")
    # Pushing only lists images when there are any
    assert onshape.calls == {"list_studios": 2, "list_images": 1}

    onshape.calls.clear()
    local(repo, "Robot/a.fs").write_text("a2")
    run(onshape, "push")
    # List, push, then list again to record the new microversion
    assert onshape.calls == {"list_studios": 2, "push": 1}


def test_local_moves_and_renames_are_followed(repo, onshape, capsys):
    onshape.add("frame.fs", "f", folders=("Robot",))
    run(onshape, "pull")

    local(repo, "Robot/frame.fs").rename(local(repo, "frame.fs"))
    local(repo, "frame.fs").write_text("moved")
    assert run(onshape, "push") == 0
    assert onshape.names() == ["frame.fs"]
    assert onshape.code("frame.fs") == "moved"

    local(repo, "frame.fs").rename(local(repo, "renamed.fs"))
    capsys.readouterr()
    run(onshape, "status")
    assert "renamed.fs  in sync, renamed from frame.fs" in capsys.readouterr().out
    local(repo, "renamed.fs").write_text("renamed")
    assert run(onshape, "push") == 0
    assert onshape.names() == ["frame.fs"]
    assert onshape.code("frame.fs") == "renamed"


FRAME = "".join(f"line {i}\n" for i in range(20))


def test_renamed_and_edited_files_are_followed(repo, onshape, capsys):
    """A file renamed and edited before the next push is paired with its studio by similarity to its
    last committed contents, rather than deleting the tab and creating another."""
    element_id = onshape.add("frame.fs", FRAME)
    run(onshape, "pull")
    git(repo, "init", "-q")
    git(repo, "add", ".")
    git(repo, "commit", "-qm", "frame")

    local(repo, "frame.fs").unlink()
    write(repo, "core/tube.fs", FRAME.replace("line 3", "changed"))
    write(repo, "other.fs", "something else entirely")
    calls = onshape.calls["pull"]
    assert run(onshape, "push", "--yes") == 0
    assert onshape.calls["pull"] == calls  # Compared with git, not Onshape
    assert onshape.code("frame.fs") == FRAME.replace("line 3", "changed")
    assert sorted(onshape.names()) == ["frame.fs", "other.fs"]
    assert json.loads((repo / "fs-studios.json").read_text())["studios"][element_id] == "core/tube.fs"


def test_fresh_clone_matches_files_by_name(repo, onshape):
    """Without sync state, a studio pairs with the one local file of the same name, wherever it is."""
    onshape.add("frame.fs", "f", folders=("Robot",))
    write(repo, "Elsewhere/frame.fs", "f")
    git(repo, "init", "-q")
    assert run(onshape, "status") == 0
    write(repo, "Elsewhere/frame.fs", "f2")
    assert run(onshape, "push") == 0
    assert onshape.names() == ["frame.fs"]
    assert onshape.code("frame.fs") == "f2"


class StubApi:
    """Records requests; answers from a dict of path suffix -> response (or exception)."""

    def __init__(self, responses):
        self.responses = responses
        self.requests = []

    def get(self, path, **kwargs):
        self.requests.append(path.rsplit("/", 1)[-1])
        response = self.responses[path.rsplit("/", 1)[-1]]
        if isinstance(response, Exception):
            raise response
        return response


ELEMENTS = [
    {"id": "e1", "name": "a.fs", "elementType": "FEATURESTUDIO", "microversionId": "m1"}
]


def test_studio_folders_from_contents():
    from fs_cli.remote import OnshapeRemote
    from onshape_api.paths.paths import url_to_instance_path

    contents = {
        "elements": ELEMENTS,
        "folders": {
            "groups": [{"groupName": "Robot", "groups": [{"elementId": "e1"}]}]
        },
    }
    api = StubApi({"contents": contents})
    folders = OnshapeRemote(api).studio_folders(url_to_instance_path(BACKEND))
    assert folders == {"e1": ("Robot",)}


# Same-document imports

A_ID = "a" * 24
OLD = "0" * 24
NEW = "1" * 24


def importing(version: str, body: str = "") -> str:
    return (
        f'FeatureScript 2909;\nimport(path : "{A_ID}", version : "{version}");\n{body}'
    )


def test_import_version_changes_are_not_conflicts(repo, onshape, capsys):
    """Onshape may bump the import versions in tabs which import a changed tab."""
    element_id = onshape.add("b.fs", importing(OLD))
    run(onshape, "pull")
    onshape.edit(element_id, importing(NEW))

    capsys.readouterr()
    run(onshape, "status")
    out = capsys.readouterr().out
    assert "import versions updated in Onshape" in out
    assert local(repo, "b.fs").read_text() == importing(OLD)

    # Push doesn't download it (it's unchanged locally), so pull applies them
    assert run(onshape, "pull") == 0
    assert "Updated import versions in b.fs" in capsys.readouterr().out
    assert local(repo, "b.fs").read_text() == importing(NEW)
    assert onshape.code("b.fs") == importing(NEW)

    onshape.calls.clear()
    run(onshape, "status")
    assert onshape.calls == {"list_studios": 1, "list_images": 1}


def test_pushing_a_tab_with_its_importer_keeps_the_version_onshape_gives_the_import(repo, onshape, capsys):
    """Onshape updates the importer's import of a tab pushed with it, after the importer's own push."""
    utils = onshape.add("utils.fs", "utils")
    frame = onshape.add("frame.fs", f'import(path : "{utils}", version : "{OLD}");\nframe\n')
    run(onshape, "pull")
    local(repo, "utils.fs").write_text("utils2")
    local(repo, "frame.fs").write_text(f'import(path : "{utils}", version : "{OLD}");\nframe2\n')

    assert run(onshape, "push") == 0
    assert local(repo, "frame.fs").read_text() == onshape.code("frame.fs")
    assert OLD not in onshape.code("frame.fs")

    capsys.readouterr()
    run(onshape, "status")
    assert "import versions updated in Onshape" not in capsys.readouterr().out


def test_a_push_with_nothing_to_push_commits_the_import_versions_it_took(repo, onshape, capsys):
    """So the tree is clean after it, as `fs releases --run` needs between releases."""
    git_repo(repo)
    element_id = onshape.add("b.fs", importing(OLD))
    run(onshape, "pull")
    commit_all(repo, "Pull")
    onshape.edit(element_id, importing(NEW))

    assert run(onshape, "push", "--force") == 0
    assert local(repo, "b.fs").read_text() == importing(NEW)
    assert git_output(repo, "status", "--porcelain") == ""
    assert git_output(repo, "log", "-1", "--format=%s") == "Take import versions from Onshape\n"


def test_pushing_keeps_onshapes_import_versions(repo, onshape):
    element_id = onshape.add("b.fs", importing(OLD))
    run(onshape, "pull")
    onshape.edit(element_id, importing(NEW))
    local(repo, "b.fs").write_text(importing(OLD, "// local edit\n"))

    assert run(onshape, "push") == 0
    assert onshape.code("b.fs") == importing(NEW, "// local edit\n")
    assert local(repo, "b.fs").read_text() == importing(NEW, "// local edit\n")


def test_folder_paths_from_contents():
    tree = {
        "groupName": "",
        "groups": [
            {"btType": "BTDocumentElementReference-2484", "elementId": "a"},
            {
                "btType": "BTElementGroup-1458",
                "groupName": "Robot",
                "groups": [
                    {"elementId": "b"},
                    {"groupName": "Inner", "groups": [{"elementId": "c"}]},
                ],
            },
        ],
    }
    assert folder_paths(tree) == {"a": (), "b": ("Robot",), "c": ("Robot", "Inner")}
    assert folder_paths(None) == {}


# Targets


def test_targets_limit_scope(repo, onshape):
    write(repo, "a.fs", "a")
    write(repo, "Robot/b.fs", "b")
    write(repo, "Robot/c.fs", "c")
    assert run(onshape, "push", "featurescripts/a.fs") == 0
    assert onshape.names() == ["a.fs"]
    assert run(onshape, "push", "featurescripts/Robot") == 0
    assert onshape.names() == ["a.fs", "b.fs", "c.fs"]


def test_status(repo, onshape, capsys):
    onshape.add("remote.fs", "r")
    write(repo, "new.fs", "n")
    run(onshape, "status")
    out = capsys.readouterr().out
    assert "remote.fs" in out and Status.REMOTE_ONLY.value in out
    assert "new.fs" in out and Status.LOCAL_ONLY.value in out


# Updating the std


def test_update_std_version():
    code = (
        "FeatureScript 1234;\n"
        'import(path : "onshape/std/common.fs", version : "1234.0");\n'
        'import(path : "abc", version : "0123456789abcdef01234567");\n'
    )
    assert update_std_version(code, "2909") == (
        "FeatureScript 2909;\n"
        'import(path : "onshape/std/common.fs", version : "2909.0");\n'
        'import(path : "abc", version : "0123456789abcdef01234567");\n'
    )


def test_update_std_uses_the_checked_in_std_version(repo, onshape, capsys):
    write(repo, "a.fs", "FeatureScript 1000;\n")
    assert run(onshape, "update-std") == 2
    assert "fs pull-std" in capsys.readouterr().err
    StdMetadata(version="2960.0").save(repo / "std")
    assert run(onshape, "update-std") == 0
    assert local(repo, "a.fs").read_text() == "FeatureScript 2960;\n"
    assert "latest_std_version" not in onshape.calls


# Pulling the std


def test_pull_std_from_onshape_only_downloads_changed_files(repo, onshape, monkeypatch):
    from onshape_api.model.constants import STD_PATH

    std, workspace = STD_PATH.document_id, STD_PATH.instance_id
    geometry = onshape.add(
        "geometry.fs", "geometry v1", document=std, instance=workspace
    )
    onshape.add("math.fs", "math v1", document=std, instance=workspace)
    onshape.versions_by_document[std] = []
    onshape.create_version(STD_PATH, "2960.0", "")
    regenerated = []
    monkeypatch.setattr(
        "fs_lsp.tools.update_stdlib.regenerate",
        lambda path: regenerated.append(path) or "ok",
    )

    onshape.calls.clear()
    assert run(onshape, "pull-std", "--from-onshape", "-y") == 0
    assert (repo / "std" / "geometry.fs").read_text() == "geometry v1"
    assert StdMetadata.load(repo / "std").version == "2960.0"
    assert onshape.calls["pull"] == 2
    assert regenerated == [repo / "std"]

    # A new version where only geometry.fs changed
    onshape.edit(geometry, "geometry v2", document=std, instance=workspace)
    onshape.create_version(STD_PATH, "2970.0", "")
    onshape.calls.clear()
    assert run(onshape, "pull-std", "--from-onshape", "-y") == 0
    assert (repo / "std" / "geometry.fs").read_text() == "geometry v2"
    assert onshape.calls == {"versions": 1, "list_studios": 1, "pull": 1}

    onshape.calls.clear()
    assert run(onshape, "pull-std", "--from-onshape", "-y") == 0
    assert "pull" not in onshape.calls


# Releasing


def test_next_version():
    v = SemVersion.parse
    previous = ReleasedVersion("Robot frame", v("1.2.3"))
    assert next_version(None, VersionType.MINOR) == v("0.1.0")
    assert next_version(previous, VersionType.PATCH) == v("1.2.4")
    assert next_version(previous, VersionType.MAJOR) == v("2.0.0")
    with pytest.raises(ValueError):
        next_version(previous, None)


def released_frame(repo, onshape) -> str:
    element_id = onshape.add(
        "robotFrame.fs", "frame", folders=("Robot",), features=["robotFrame"]
    )
    run(onshape, "pull")
    return element_id


def test_release(repo, onshape):
    element_id = released_frame(repo, onshape)
    assert run(onshape, "release", "robotFrame", "--minor", "-y", "-d", "First") == 0

    [version] = onshape.versions_by_document["back"]
    assert version.name == "Robot frame - v0.1.0"
    released = onshape.studios("back", version.id)[element_id]
    code = onshape.code("robotFrame.fs", "front", "fw")
    assert code.startswith("FeatureScript 2909;\n")
    assert " * Robot frame - v0.1.0\n" in code
    assert (
        f'export import(path : "back/{version.id}/{element_id}", version : "{released["mv"]}");'
        in code
    )
    assert "front" not in onshape.versions_by_document

    assert (
        run(
            onshape,
            "release",
            "featurescripts/Robot/robotFrame.fs",
            "--patch",
            "-y",
            "--hard",
        )
        == 0
    )
    assert [v.name for v in onshape.versions_by_document["front"]] == [
        "Robot frame - v0.1.1"
    ]
    assert onshape.names("front", "fw") == ["robotFrame.fs"]


def test_release_links_github(repo, onshape):
    """With [tool.fs] github, the frontend studio links the repo on GitHub."""
    pyproject = repo / "pyproject.toml"
    pyproject.write_text(pyproject.read_text() + 'github = "https://github.com/robot-education/robot-code/"\n')
    released_frame(repo, onshape)
    assert run(onshape, "release", "robotFrame", "--minor", "-y", "-d", "First") == 0
    code = onshape.code("robotFrame.fs", "front", "fw")
    assert (
        " * Source code (GitHub): https://github.com/robot-education/robot-code\n"
        in code
    )


def test_release_dry_run(repo, onshape, capsys):
    released_frame(repo, onshape)
    assert run(onshape, "release", "robotFrame", "--major", "--dry-run") == 0
    assert "Robot frame - v1.0.0" in capsys.readouterr().out
    assert "back" not in onshape.versions_by_document


def test_release_pushes_what_it_releases_over_onshape(repo, onshape):
    utils = onshape.add("utils.fs", "u")
    onshape.add("other.fs", "o")
    onshape.add("gone.fs", "g")
    onshape.add(
        "robotFrame.fs", f'import(path : "{utils}", version : "{"a" * 24}");\nframe\n', folders=("Robot",), features=["robotFrame"]
    )
    run(onshape, "pull")
    frame = local(repo, "Robot/robotFrame.fs")
    frame.write_text(frame.read_text().replace("frame", "frame 2"))
    local(repo, "utils.fs").write_text("u 2")
    local(repo, "other.fs").write_text("o 2")
    local(repo, "gone.fs").unlink()
    # Changed in Onshape too: the repo's goes over it
    onshape.edit(utils, "u in Onshape")

    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    assert "frame 2" in onshape.code("robotFrame.fs")
    assert onshape.code("utils.fs") == "u 2"
    # What it doesn't import isn't pushed, and nothing's deleted
    assert onshape.code("other.fs") == "o"
    assert "gone.fs" in onshape.names()
    assert onshape.versions_by_document["back"][-1].name == "Robot frame - v0.1.0"


PART_FRONTEND = "abcdef0123456789abcdef01"
OTHER_FRONTEND = "bcdef0123456789abcdef012"
LIBRARY = "fedcba9876543210fedcba98"
OTHER_BACKEND = "0123456789abcdef01234567"
ENTERPRISE_DOCUMENT = "89abcdef0123456789abcdef"


def with_documents(repo: pathlib.Path, documents: str) -> None:
    pyproject = repo / "pyproject.toml"
    pyproject.write_text(pyproject.read_text() + documents)


def with_other_backends(repo: pathlib.Path) -> None:
    """Another backend reached with the usual keys, which must be public or link-shared, and an Enterprise's, with keys
    of its own."""
    with_documents(
        repo,
        f'\n[tool.fs.documents.public]\nrole = "backend"\nurl = "https://cad.onshape.com/documents/{OTHER_BACKEND}/w/{"1" * 24}"\n'
        f'\n[tool.fs.documents.enterprise]\nrole = "backend"\n'
        f'url = "https://frcdesign.onshape.com/documents/{ENTERPRISE_DOCUMENT}/w/{"2" * 24}"\nkeys = "FRCDESIGN"\n',
    )


def with_library(repo: pathlib.Path) -> None:
    with_documents(repo, f'\n[tool.fs.documents.library]\nrole = "library"\nurl = "https://cad.onshape.com/documents/{LIBRARY}"\n')


def writes(onshape: FakeOnshape) -> int:
    return sum(onshape.calls[call] for call in ("push", "create", "upload_image", "update_image", "delete"))


def test_push_to_another_backend_pushes_a_script_and_what_it_imports(repo, onshape, capsys):
    with_other_backends(repo)
    utils = onshape.add("utils.fs", "FeatureScript 1;\nutils\n")
    icon = onshape.add_image("robotIcon.svg", b"<svg/>")
    onshape.add("other.fs", "other")
    frame = (
        f'import(path : "{utils}", version : "{"a" * 24}");\n'
        f'Icon::import(path : "{icon}", version : "{"b" * 24}");\n'
        'import(path : "core/helper.fs", version : "");\nframe\n'
    )
    onshape.add("robotFrame.fs", frame)
    run(onshape, "pull")
    write(repo, "core/helper.fs", "helper")
    local(repo, "utils.fs").write_text("FeatureScript 1;\nutils 2\n")
    backend = copy.deepcopy(onshape.studios())
    studios_json = (repo / "fs-studios.json").read_text()
    capsys.readouterr()

    assert run(onshape, "push", "robotFrame", "--to", "public") == 0
    out = capsys.readouterr().out
    assert "Pushing to public" in out and "core/helper.fs (new)" in out and "other.fs" not in out
    target = onshape.studios(OTHER_BACKEND, "1" * 24)
    by_name = {studio["name"]: (element_id, studio) for element_id, studio in target.items()}
    assert sorted(by_name) == ["helper.fs", "robotFrame.fs", "utils.fs"]
    assert by_name["utils.fs"][1]["code"] == "FeatureScript 1;\nutils 2\n"
    pushed_frame = by_name["robotFrame.fs"][1]["code"]
    # Imports of the target's tabs, at the versions they were pushed as
    target_utils, target_helper = by_name["utils.fs"][0], by_name["helper.fs"][0]
    assert f'import(path : "{target_utils}", version : "{by_name["utils.fs"][1]["mv"]}")' in pushed_frame
    assert f'import(path : "{target_helper}", version : "{by_name["helper.fs"][1]["mv"]}")' in pushed_frame
    [(target_icon, image)] = onshape.images(OTHER_BACKEND, "1" * 24).items()
    assert image["name"] == "robotIcon.svg"
    assert f'Icon::import(path : "{target_icon}", version : "{image["mv"]}")' in pushed_frame
    # Nothing local, and nothing in the backend, changed
    assert onshape.studios() == backend
    assert 'import(path : "core/helper.fs", version : "")' in local(repo, "robotFrame.fs").read_text()
    assert (repo / "fs-studios.json").read_text() == studios_json

    # Again: the tabs of the same names are updated, and the unchanged image isn't uploaded
    local(repo, "utils.fs").write_text("FeatureScript 1;\nutils 3\n")
    before = dict(onshape.calls)
    assert run(onshape, "push", "robotFrame", "--to", "public") == 0
    assert onshape.calls["create"] == before["create"]
    assert onshape.calls["upload_image"] == before["upload_image"]
    assert onshape.calls["update_image"] == before.get("update_image", 0)
    assert len(onshape.studios(OTHER_BACKEND, "1" * 24)) == 3
    assert onshape.code("utils.fs", OTHER_BACKEND, "1" * 24) == "FeatureScript 1;\nutils 3\n"
    assert "1 image already the same" in capsys.readouterr().out


def test_push_to_the_backend_is_a_push(repo, onshape):
    write(repo, "robotFrame.fs", "frame")
    assert run(onshape, "push", "--to", "backend") == 0
    assert onshape.code("robotFrame.fs") == "frame"


def test_push_to_a_backend_with_keys_of_its_own_does_not_check_it_is_shared(repo, onshape, capsys):
    with_other_backends(repo)
    write(repo, "robotFrame.fs", "frame")
    onshape.private.add(ENTERPRISE_DOCUMENT)
    assert run(onshape, "push", "robotFrame", "--to", "enterprise") == 0
    assert onshape.code("robotFrame.fs", ENTERPRISE_DOCUMENT, "2" * 24) == "frame"
    assert onshape.calls["shared_document"] == 0


def test_a_documents_keys_reach_its_domain_signing_every_request(repo, monkeypatch):
    from onshape_api.api import key_api

    with_other_backends(repo)
    monkeypatch.setenv("FRCDESIGN_API_ACCESS_KEY", "access")
    monkeypatch.setenv("FRCDESIGN_API_SECRET_KEY", "secret")
    target = cli.load_config().find_document("enterprise", Role.BACKEND)
    api = cli._onshape_remote(False, target).api
    assert isinstance(api, key_api.KeyApi)
    assert api._base_url.startswith("https://frcdesign.onshape.com/api") and api._access_key == "access"
    assert not api._anonymous
    monkeypatch.delenv("FRCDESIGN_API_SECRET_KEY")
    with pytest.raises(cli.ConfigError, match="FRCDESIGN_API_SECRET_KEY"):
        cli._onshape_remote(False, target)


def test_each_document_is_reached_its_own_way(repo):
    """A document reached as the backend is shares its remote; one with keys of its own, or on another domain, gets
    its own, made once."""
    with_other_backends(repo)
    with_library(repo)
    config = cli.load_config()
    made = []

    def connect(document):
        made.append(document.name)
        return object()

    backend_remote = object()
    workspace = cli.Workspace(config, cli.State.load(config.state_path, config.studios_path), backend_remote, connect=connect)
    assert workspace.remote_for(config.find_document("library", Role.LIBRARY)) is backend_remote
    enterprise = config.find_document("enterprise", Role.BACKEND)
    assert workspace.remote_for(enterprise) is workspace.remote_for(enterprise) is not backend_remote
    assert made == ["enterprise"]


def test_push_to_dry_run_changes_nothing(repo, onshape, capsys):
    with_other_backends(repo)
    write(repo, "robotFrame.fs", "frame")
    assert run(onshape, "push", "robotFrame", "--to", "public", "--dry-run") == 0
    assert "Would push" in capsys.readouterr().out
    assert writes(onshape) == 0


def test_push_to_refuses_a_document_reached_with_the_usual_keys_which_is_not_shared(repo, onshape, capsys):
    with_other_backends(repo)
    write(repo, "robotFrame.fs", "frame")
    onshape.private.add(OTHER_BACKEND)
    assert run(onshape, "push", "robotFrame", "--to", "public") == 2
    assert "neither public nor link-shared" in capsys.readouterr().err
    assert writes(onshape) == 0
    assert onshape.calls["list_studios"] == 0


def test_push_to_needs_scripts_and_a_backend(repo, onshape, capsys):
    write(repo, "robotFrame.fs", "frame")
    assert run(onshape, "push", "robotFrame", "--to", "public") == 2
    assert "No document named public" in capsys.readouterr().err
    with_other_backends(repo)
    with_library(repo)
    assert run(onshape, "push", "--to", "public") == 2
    assert "Name the FeatureScripts" in capsys.readouterr().err
    assert run(onshape, "push", "robotFrame", "--to", "library") == 2
    assert "library is a library document, not a backend document" in capsys.readouterr().err
    assert writes(onshape) == 0


@pytest.mark.parametrize(
    "documents, error",
    [
        ('documents.other = { role = "backend", url = "https://cad.onshape.com/documents/back/w/xw" }\n', "the same document"),
        ('documents.other = { role = "branch", url = "https://cad.onshape.com/documents/o" }\n', "role must be"),
        ('documents.other = { role = "library", url = "https://cad.onshape.com/documents/o/v/v" }\n', "url must be its url"),
        ('documents.other = { role = "library", url = "https://cad.onshape.com/documents/o", key = "K" }\n', "unknown keys: key"),
        ('frontend = "backend"\n', "backend is a backend document, not a frontend document"),
        ('backend = "nowhere"\n', "[tool.fs] backend must name a backend document"),
    ],
)
def test_documents_are_checked(repo, onshape, capsys, documents, error):
    text = config(frontend=False, extra=documents)
    if documents.startswith("backend ="):
        text = text.replace('backend = "backend"\n', "", 1)
    (repo / "pyproject.toml").write_text(text)
    assert run(onshape, "status") == 2
    assert error in capsys.readouterr().err


def test_the_backend_names_its_workspace(repo, onshape, capsys):
    (repo / "pyproject.toml").write_text('[tool.fs]\ndocuments.backend = { role = "backend", url = "https://cad.onshape.com/documents/back" }\n')
    assert run(onshape, "status") == 2
    assert "must name its workspace" in capsys.readouterr().err


def with_part_set(repo: pathlib.Path, frontend: bool = True) -> None:
    documents = f'\n[tool.fs.documents.parts-frontend]\nrole = "frontend"\nurl = "https://cad.onshape.com/documents/{PART_FRONTEND}"\n'
    with_documents(
        repo,
        documents
        + '\n[tool.fs.parts.parts]\ntitle = "Parts"\nfolder = "Parts"\n'
        + ('frontend = "parts-frontend"\n' if frontend else ""),
    )


# A definition configuring a Part Studio of a part set's feature, as fastenerTables.py does
PART_TABLES = """
from fs_cli.configured_studios import ConfiguredStudio, Input, Option

CONTENTS = []
STUDIOS = {
    "screw": ConfiguredStudio(
        "screw", "partScrew", [Input("size", "Size", "size", [Option("A", "A", "A")], enum_name="Size")]
    )
}
EXPORTS = {"parts.gen.json": '{"studios": {"screw": {"feature": "partScrew", "mateConnector": "mc", "location": null}}}\\n'}
"""
PART_MAKER = "FeatureScript 1;\nexport const partScrew = defineFeature(function(context, id, definition) {});\n"


def part_set(repo: pathlib.Path, onshape: FakeOnshape, frontend: bool = True) -> str:
    with_part_set(repo, frontend)
    element_id = onshape.add("partMaker.fs", PART_MAKER, folders=("Parts",), features=["Screw"])
    run(onshape, "pull")
    write(repo, "Parts/partTables.py", PART_TABLES)
    return element_id


def test_a_part_set_is_built_in_the_backend_as_test_part_studios(repo, onshape, capsys):
    element_id = part_set(repo, onshape)

    assert run(onshape, "build", "parts", "-y") == 0
    assert onshape.builds == [("back", "screw", element_id, onshape.studios()[element_id]["mv"])]
    assert list(onshape.part_studios[("back", "bw")]) == ["Screw (TEST)"]
    assert "Screw (TEST) (created, OK): https://cad.onshape.com/documents/back/w/bw/e/" in capsys.readouterr().out
    # Nothing recorded, and nothing versioned
    assert not local(repo, "Parts/partTables.studios.json").exists()
    assert onshape.versions_by_document == {}


def test_a_part_set_is_built_in_another_backend_from_its_featurescript_pushed_there(repo, onshape, capsys):
    part_set(repo, onshape)
    with_other_backends(repo)
    backend = copy.deepcopy(onshape.studios())

    assert run(onshape, "build", "parts", "--to", "enterprise", "-y") == 0
    target = (ENTERPRISE_DOCUMENT, "2" * 24)
    [(copied, studio)] = onshape.studios(*target).items()
    assert studio["name"] == "partMaker.fs"
    assert onshape.builds == [(ENTERPRISE_DOCUMENT, "screw", copied, studio["mv"])]
    assert list(onshape.part_studios[target]) == ["Screw (TEST)"]
    assert f"https://frcdesign.onshape.com/documents/{ENTERPRISE_DOCUMENT}/w/{'2' * 24}/e/" in capsys.readouterr().out
    assert onshape.studios() == backend
    with_library(repo)
    assert run(onshape, "build", "parts", "--to", "library", "-y") == 2
    assert "not a backend document" in capsys.readouterr().err


def test_a_part_sets_configurations_are_diagnosed(repo, onshape, capsys):
    part_set(repo, onshape)
    with_other_backends(repo)
    assert run(onshape, "build", "parts", "--diagnose", "-y") == 0
    assert run(onshape, "build", "parts", "--diagnose", "--to", "enterprise", "-y") == 0
    assert onshape.diagnoses == [("back", "screw", "Screw (TEST)"), (ENTERPRISE_DOCUMENT, "screw", "Screw (TEST)")]
    assert "  accepted no conditions" in capsys.readouterr().out
    assert onshape.builds == []


def two_part_sets(repo: pathlib.Path, onshape: FakeOnshape) -> str:
    """Two part sets sharing a folder and its FeatureScript, as FRC's and FTC's fasteners do, each released into a
    frontend document of its own."""
    element_id = part_set(repo, onshape)
    write(repo, "Parts/otherTables.py", PART_TABLES.replace('"screw"', '"bolt"').replace("CONTENTS = []\n", ""))
    pyproject = repo / "pyproject.toml"
    pyproject.write_text(
        pyproject.read_text().replace('folder = "Parts"\n', 'folder = "Parts"\ndefinition = "partTables.py"\n')
        + f'\n[tool.fs.documents.others-frontend]\nrole = "frontend"\nurl = "https://cad.onshape.com/documents/{OTHER_FRONTEND}"\n'
        + '\n[tool.fs.parts.others]\ntitle = "Others"\nfolder = "Parts"\ndefinition = "otherTables.py"\nfrontend = "others-frontend"\n'
    )
    return element_id


def test_part_sets_are_released_into_their_own_frontends(repo, onshape):
    two_part_sets(repo, onshape)

    assert run(onshape, "release", "parts", "--minor", "-y") == 0
    assert run(onshape, "release", "others", "--minor", "-y") == 0
    assert [version.name for version in onshape.versions_by_document["back"]] == ["Parts - v0.1.0", "Others - v0.1.0"]
    assert list(onshape.part_studios[(PART_FRONTEND, "lw")]) == ["Screw"]
    assert list(onshape.part_studios[(OTHER_FRONTEND, "lw")]) == ["Bolt"]
    assert json.loads(local(repo, "Parts/partTables.studios.json").read_text())["documentId"] == PART_FRONTEND
    assert json.loads(local(repo, "Parts/otherTables.studios.json").read_text())["documentId"] == OTHER_FRONTEND


def test_a_part_set_is_built_only_once_pushed(repo, onshape, capsys):
    part_set(repo, onshape)
    write(repo, "Parts/partMaker.fs", PART_MAKER + "// edited\n")

    assert run(onshape, "build", "parts", "-y") != 0
    assert "Parts/partMaker.fs isn't in sync with the backend document" in capsys.readouterr().err
    assert onshape.builds == []


def test_a_part_set_takes_the_import_versions_onshape_gave_its_featurescript(repo, onshape, capsys):
    element_id = part_set(repo, onshape)
    utils = onshape.add("utils.fs", "utils", folders=("Parts",))
    onshape.edit(element_id, f'import(path : "{utils}", version : "{OLD}");\n' + PART_MAKER)
    run(onshape, "pull")
    onshape.edit(element_id, f'import(path : "{utils}", version : "{NEW}");\n' + PART_MAKER)

    assert run(onshape, "build", "parts", "-y") == 0
    assert "Updated import versions in Parts/partMaker.fs to match Onshape" in capsys.readouterr().out
    assert local(repo, "Parts/partMaker.fs").read_text() == onshape.code("partMaker.fs")
    onshape.calls.clear()
    run(onshape, "status")
    assert "pull" not in onshape.calls


def test_a_part_set_release_pushes_its_featurescript_over_onshape(repo, onshape):
    part_set(repo, onshape)
    write(repo, "Parts/partMaker.fs", PART_MAKER + "// edited\n")

    assert run(onshape, "release", "parts", "--minor", "-y") == 0
    assert onshape.code("partMaker.fs").endswith("// edited\n")
    assert [version.name for version in onshape.versions_by_document["back"]] == ["Parts - v0.1.0"]


def test_a_part_set_is_released_into_its_frontend_document(repo, onshape, capsys):
    element_id = part_set(repo, onshape)

    assert run(onshape, "release", "parts", "--minor", "-y") == 0

    [backend_version] = onshape.versions_by_document["back"]
    assert backend_version.name == "Parts - v0.1.0"
    frontend_studio = next(id for id, s in onshape.studios(PART_FRONTEND, "lw").items() if s["name"] == "partMaker.fs")
    assert f'"back/{backend_version.id}/{element_id}"' in onshape.code("partMaker.fs", PART_FRONTEND, "lw")
    # Built from the frontend document's own studio as pushed, not the backend's
    assert onshape.builds == [
        (PART_FRONTEND, "screw", frontend_studio, onshape.studios(PART_FRONTEND, "lw")[frontend_studio]["mv"])
    ]
    # The frontend is left for its owner to version
    assert PART_FRONTEND not in onshape.versions_by_document
    assert json.loads(local(repo, "Parts/partTables.studios.json").read_text()) == {
        "documentId": PART_FRONTEND,
        "elements": {"screw": onshape.part_studios[(PART_FRONTEND, "lw")]["Screw"]},
    }
    out = capsys.readouterr().out
    assert "  3. Build Screw in the frontend document (parts-frontend), and write its manifest there" in out
    assert "Create version Parts - v0.1.0 in the frontend document" not in out
    assert "front" not in onshape.versions_by_document
    # Its manifest beside its Part Studios, naming each by its tab there
    [(name, data)] = onshape.files[(PART_FRONTEND, "lw")].values()
    assert name == "parts.parts.json"
    screw = onshape.part_studios[(PART_FRONTEND, "lw")]["Screw"]
    assert json.loads(data) == {"studios": {"screw": {"feature": "partScrew", "mateConnector": "mc", "elementId": screw}}}
    # Indented, to read in Onshape
    assert data.startswith(b'{\n    "studios": {\n')

    # The next is numbered from the backend's versions
    assert run(onshape, "release", "parts", "--minor", "-y") == 0
    assert [version.name for version in onshape.versions_by_document["back"]] == ["Parts - v0.1.0", "Parts - v0.2.0"]
    assert PART_FRONTEND not in onshape.versions_by_document


def test_a_part_set_release_flags_a_tab_named_otherwise(repo, onshape, capsys):
    part_set(repo, onshape)
    assert run(onshape, "release", "parts", "--minor", "-y") == 0
    screw = onshape.part_studios[(PART_FRONTEND, "lw")]["Screw"]
    write(repo, "Parts/partTables.py", PART_TABLES.replace('enum_name="Size")]', 'enum_name="Size")], tab="Bolt"'))

    # Found where it's recorded, and left named as it is
    assert run(onshape, "release", "parts", "--patch", "-y") == 0
    assert onshape.part_studios[(PART_FRONTEND, "lw")] == {"Screw": screw}
    assert "Bolt is built in the tab named Screw: FRCDesignApp shows Bolt" in capsys.readouterr().out

    # Found through the manifest released there, where nothing is recorded
    local(repo, "Parts/partTables.studios.json").unlink()
    assert run(onshape, "release", "parts", "--patch", "-y") == 0
    assert onshape.part_studios[(PART_FRONTEND, "lw")] == {"Screw": screw}
    assert json.loads(local(repo, "Parts/partTables.studios.json").read_text())["elements"] == {"screw": screw}


def test_a_hard_part_set_release_versions_its_frontend(repo, onshape, capsys):
    git_repo(repo)
    part_set(repo, onshape)
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "Parts")

    assert run(onshape, "release", "parts", "--minor", "--hard", "-y") == 0
    assert [v.name for v in onshape.versions_by_document[PART_FRONTEND]] == ["Parts - v0.1.0"]
    assert "Hard release of the parts part set" in capsys.readouterr().out


def test_a_soft_part_set_release_is_published_later(repo, onshape, capsys):
    git_repo(repo)
    two_part_sets(repo, onshape)
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "Parts")

    assert run(onshape, "release", "parts", "--minor", "-y") == 0
    assert "It's a soft release" in capsys.readouterr().out
    assert run(onshape, "release", "others", "--minor", "-y") == 0
    assert PART_FRONTEND not in onshape.versions_by_document
    # Each in its own frontend, and just the ones named
    assert run(onshape, "publish", "parts", "-y") == 0
    assert [v.name for v in onshape.versions_by_document[PART_FRONTEND]] == ["Parts - v0.1.0"]
    assert OTHER_FRONTEND not in onshape.versions_by_document
    assert run(onshape, "publish", "-y") == 0
    assert [v.name for v in onshape.versions_by_document[OTHER_FRONTEND]] == ["Others - v0.1.0"]


def test_a_part_set_is_released_to_a_library_to_try_it(repo, onshape, capsys):
    part_set(repo, onshape)
    with_library(repo)

    assert run(onshape, "release", "parts", "--to", "library", "-y") == 0
    # Versioned, but not as a release
    [backend_version] = onshape.versions_by_document["back"]
    assert backend_version.name == "Parts test - no branch"
    [version] = onshape.versions_by_document[LIBRARY]
    assert version.name == "Parts test - no branch"
    assert list(onshape.part_studios[(LIBRARY, "lw")]) == ["Screw"]
    [(name, _)] = onshape.files[(LIBRARY, "lw")].values()
    assert name == "parts.parts.json"
    # Nothing recorded, released, or in the frontend
    assert not local(repo, "Parts/partTables.studios.json").exists()
    assert PART_FRONTEND not in onshape.versions_by_document
    assert "Record where" not in capsys.readouterr().out

    assert run(onshape, "release", "parts", "--to", "library", "--minor", "-y") == 2
    assert "takes no --major, --minor, or --patch" in capsys.readouterr().err
    assert run(onshape, "release", "parts", "--to", "parts-frontend", "-y") == 2
    assert "parts-frontend is a frontend document, not a library document" in capsys.readouterr().err


def test_a_part_set_without_a_frontend_is_released_only_to_a_library(repo, onshape, capsys):
    part_set(repo, onshape, frontend=False)
    with_library(repo)
    assert run(onshape, "release", "parts", "--minor", "-y") == 2
    assert "has no frontend document yet" in capsys.readouterr().err
    assert onshape.versions_by_document == {}
    assert run(onshape, "release", "parts", "--to", "library", "-y") == 0


def test_a_part_set_release_stops_at_a_part_studio_that_fails_to_regenerate(repo, onshape, capsys):
    part_set(repo, onshape)
    onshape.build_status = "ERROR"

    assert run(onshape, "release", "parts", "--minor", "-y") != 0
    assert "Screw's partScrew fails to regenerate in its default configuration" in capsys.readouterr().err
    assert PART_FRONTEND not in onshape.versions_by_document
    assert not local(repo, "Parts/partTables.studios.json").exists()


def test_a_part_sets_featurescript_is_released_with_its_part_set(repo, onshape, capsys):
    two_part_sets(repo, onshape)
    assert run(onshape, "release", "partMaker", "--minor", "-y") == 2
    assert "release the part set (parts, others) instead" in capsys.readouterr().err
    assert onshape.versions_by_document == {}
    assert writes(onshape) == 0


def test_a_featurescript_is_released_to_a_library_to_try_it(repo, onshape, capsys):
    element_id = app_frame(repo, onshape)
    with_library(repo)
    onshape.versions_by_document["back"] = [Version("1", "Robot frame - v1.2.0")]

    assert run(onshape, "release", "robotFrame", "--to", "library", "-y") == 0
    # Not numbered: named for the branch, which `fs release` doesn't take for a release
    assert [version.name for version in onshape.versions_by_document["back"]] == [
        "Robot frame - v1.2.0",
        "Robot frame test - no branch",
    ]
    assert [version.name for version in onshape.versions_by_document[LIBRARY]] == ["Robot frame test - no branch"]
    assert "Robot frame test - no branch" in onshape.code("robotFrame.fs", LIBRARY, "lw")
    # FRCDesignApp's side, as the frontend's, with the last release's version
    assert list(onshape.part_studios[(LIBRARY, "lw")]) == ["Robot frame"]
    files = dict(onshape.files[(LIBRARY, "lw")].values())
    assert files["Robot frame icon.svg"] == ICON_SVG
    [entry] = json.loads(files["featurescripts.json"])["features"]
    assert entry["version"] == "1.2.0+test"
    # Nothing in the frontend, marked released, or numbered
    assert "front" not in onshape.versions_by_document and onshape.names("front", "fw") == []
    assert element_id not in released_ids(repo)
    # Always versioned, so --hard changes nothing
    assert run(onshape, "release", "robotFrame", "--to", "library", "--hard", "-y") == 0
    assert len(onshape.versions_by_document[LIBRARY]) == 2


def test_publish_leaves_out_part_set_releases(repo, onshape):
    with_part_set(repo)
    onshape.versions_by_document["back"] = [
        Version("1", "Robot frame - v1.0.0"),
        Version("2", "Parts - v0.1.0"),
        Version("3", "Robot frame - v1.1.0"),
    ]
    onshape.versions_by_document["front"] = [Version("9", "Robot frame - v1.0.0")]
    assert run(onshape, "publish", "-y") == 0
    assert [v.name for v in onshape.versions_by_document["front"]] == [
        "Robot frame - v1.0.0",
        "Robot frame - v1.1.0",
    ]


def test_publish(repo, onshape):
    onshape.versions_by_document["back"] = [
        Version("1", "Robot frame - v1.0.0"),
        Version("2", "Unrelated version"),
        Version("3", "Robot frame - v1.1.0", "Things"),
        Version("4", "Robot bore - v0.1.0"),
    ]
    onshape.versions_by_document["front"] = [Version("9", "Robot frame - v1.0.0")]
    assert run(onshape, "publish", "-y") == 0
    assert [v.name for v in onshape.versions_by_document["front"]] == [
        "Robot frame - v1.0.0",
        "Robot frame - v1.1.0",
        "Robot bore - v0.1.0",
    ]
    assert onshape.versions_by_document["front"][1].description == "Things"


def test_publish_finds_releases_older_than_another_features_published_one(repo, onshape):
    # Robot frame released soft twice, then Robot bore released hard
    onshape.versions_by_document["back"] = [
        Version("1", "Robot frame - v1.0.0"),
        Version("2", "Robot bore - v0.1.0"),
        Version("3", "Robot frame - v1.1.0"),
        Version("4", "Robot frame - v1.1.1"),
        Version("5", "Robot bore - v0.1.1"),
    ]
    onshape.versions_by_document["front"] = [
        Version("8", "Robot frame - v1.0.0"),
        Version("9", "Robot bore - v0.1.1"),
    ]
    assert run(onshape, "publish", "-y") == 0
    # Only the newest: a version of v1.1.0 made now would import v1.1.1
    assert [v.name for v in onshape.versions_by_document["front"]] == [
        "Robot frame - v1.0.0",
        "Robot bore - v0.1.1",
        "Robot frame - v1.1.1",
    ]


def test_publish_publishes_a_deprecation_rather_than_the_releases_before_it(repo, onshape):
    onshape.versions_by_document["back"] = [
        Version("1", "Robot bore - v0.1.0"),
        Version("2", "Robot bore - v0.2.0"),
        Version("3", "DEPRECATED Robot bore", "Use Robot hole"),
    ]
    onshape.versions_by_document["front"] = [Version("9", "Robot bore - v0.1.0")]
    assert run(onshape, "publish", "-y") == 0
    assert [v.name for v in onshape.versions_by_document["front"]] == ["Robot bore - v0.1.0", "DEPRECATED Robot bore"]
    assert onshape.versions_by_document["front"][1].description == "Use Robot hole"
    # Published once
    assert run(onshape, "publish", "-y") == 0
    assert len(onshape.versions_by_document["front"]) == 2


def test_publish_some_features(repo, onshape):
    onshape.versions_by_document["back"] = [Version("1", "Robot frame - v1.0.0"), Version("2", "Robot bore - v0.1.0")]
    onshape.versions_by_document["front"] = []
    assert run(onshape, "publish", "robotFrame", "-y") == 0
    assert [v.name for v in onshape.versions_by_document["front"]] == ["Robot frame - v1.0.0"]
    assert run(onshape, "publish", "Robot bore", "-y") == 0
    assert [v.name for v in onshape.versions_by_document["front"]] == ["Robot frame - v1.0.0", "Robot bore - v0.1.0"]

# Tagging releases in git


def git_repo(repo: pathlib.Path) -> None:
    git(repo, "init", "-q")
    for key, value in (("user.name", "t"), ("user.email", "t@t")):
        subprocess.run(["git", "config", key, value], cwd=repo, check=True)
    (repo / ".gitignore").write_text(".fs-state.json\n")


def test_a_soft_release_says_publishing_makes_it_hard(repo, onshape, capsys):
    released_frame(repo, onshape)
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    assert "`fs publish` on the publish branch versions the frontend for it" in capsys.readouterr().out
    assert "front" not in onshape.versions_by_document


def test_a_first_release_is_soft(repo, onshape, capsys):
    released_frame(repo, onshape)
    assert run(onshape, "release", "robotFrame", "--minor", "-y", "--hard") == 2
    assert "never been released" in capsys.readouterr().err
    # Nothing made
    assert "back" not in onshape.versions_by_document
    # Released, and then a later one can be
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    assert run(onshape, "release", "robotFrame", "--patch", "-y", "--hard") == 0
    assert [version.name for version in onshape.versions_by_document["front"]] == ["Robot frame - v0.1.1"]


def test_publish_holds_back_a_release_whose_example_is_empty(repo, onshape, capsys):
    app_frame(repo, onshape)
    onshape.versions_by_document["back"] = [Version("1", "Robot bore - v0.1.0")]
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    assert run(onshape, "publish", "-y") == 1
    assert "Held back, as their examples in the frontend are empty" in capsys.readouterr().out
    # Robot bore isn't synced with a file, so its example goes unchecked
    assert [v.name for v in onshape.versions_by_document["front"]] == ["Robot bore - v0.1.0"]
    onshape.model()
    assert run(onshape, "publish", "-y") == 0
    assert [v.name for v in onshape.versions_by_document["front"]] == ["Robot bore - v0.1.0", "Robot frame - v0.1.0"]


def test_publish_makes_only_each_features_newest_release(repo, onshape):
    git_repo(repo)
    released_frame(repo, onshape)
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "Frame")
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    assert run(onshape, "release", "robotFrame", "--patch", "-y") == 0
    onshape.model()
    assert run(onshape, "publish", "-y") == 0
    assert [v.name for v in onshape.versions_by_document["front"]] == ["Robot frame - v0.1.1"]


def test_changes_diffs_against_the_publish_branch(repo, onshape, capsys):
    git_repo(repo)
    released_frame(repo, onshape)
    pyproject = repo / "pyproject.toml"
    pyproject.write_text(pyproject.read_text() + 'publish_branch = "prod"\n')
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "Frame")
    git(repo, "branch", "prod")
    local(repo, "Robot/robotFrame.fs").write_text("frame 2\n")
    capsys.readouterr()
    before = (onshape.calls["pull"], onshape.calls["versions"])
    assert run(onshape, "changes", "robotFrame") == 0
    out = capsys.readouterr().out
    assert "Changes since prod:" in out
    assert "-frame" in out and "+frame 2" in out
    # From git, not Onshape
    assert (onshape.calls["pull"], onshape.calls["versions"]) == before


# Renaming with fs mv


def studio_files(repo: pathlib.Path) -> dict[str, str]:
    return json.loads((repo / "fs-studios.json").read_text())["studios"]


def test_mv_follows_files_and_imports_by_path(repo, onshape):
    utils = onshape.add("utils.fs", "u")
    onshape.add("feature.fs", 'import(path : "core/old.fs", version : "");')
    run(onshape, "pull")
    write(repo, "uses.fs", 'import(path : "utils.fs", version : "");\nimport(path : "onshape/std/common.fs", version : "1");')

    assert cli.main(["mv", "featurescripts/utils.fs", "featurescripts/core/new.fs"]) == 0
    assert local(repo, "core/new.fs").read_text() == "u"
    assert not local(repo, "utils.fs").exists()
    assert studio_files(repo)[utils] == "core/new.fs"
    assert local(repo, "uses.fs").read_text().startswith('import(path : "core/new.fs", version : "");')
    assert "onshape/std/common.fs" in local(repo, "uses.fs").read_text()

    # The tab is kept
    assert run(onshape, "push", "--yes") == 0
    assert sorted(onshape.names()) == ["feature.fs", "uses.fs", "utils.fs"]


def test_mv_moves_folders(repo, onshape):
    utils = onshape.add("utils.fs", "u", folders=("Core",))
    run(onshape, "pull")
    assert cli.main(["mv", "featurescripts/Core", "featurescripts/Shared"]) == 0
    assert studio_files(repo)[utils] == "Shared/utils.fs"
    assert local(repo, "Shared/utils.fs").read_text() == "u"


# Released FeatureScripts


def released_ids(repo: pathlib.Path) -> list[str]:
    return json.loads((repo / "fs-studios.json").read_text())["released"]


def test_release_marks_released(repo, onshape):
    element_id = released_frame(repo, onshape)
    assert released_ids(repo) == []
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    assert released_ids(repo) == [element_id]


def test_push_keeps_released_tabs_of_deleted_files(repo, onshape, capsys):
    element_id = released_frame(repo, onshape)
    assert cli.main(["mark-released", "robotFrame"]) == 0
    local(repo, "Robot/robotFrame.fs").unlink()
    capsys.readouterr()
    assert run(onshape, "push", "--yes") == 1
    assert "it's released" in capsys.readouterr().out
    assert element_id in onshape.studios()
    run(onshape, "status")
    assert "released" in capsys.readouterr().out


def test_push_doesnt_recreate_released_tabs(repo, onshape, capsys):
    element_id = released_frame(repo, onshape)
    assert cli.main(["mark-released", "featurescripts/Robot/robotFrame.fs"]) == 0
    onshape.delete(onshape_backend(), element_id)
    capsys.readouterr()
    assert run(onshape, "push") == 1
    assert "restore the tab from the document's history" in capsys.readouterr().out.lower()
    assert onshape.names() == []
    # Still recorded, so the next push doesn't recreate it either
    assert studio_files(repo)[element_id] == "Robot/robotFrame.fs"
    assert run(onshape, "push") == 1

    assert cli.main(["mark-released", "robotFrame", "--remove"]) == 0
    assert run(onshape, "push") == 0
    assert onshape.names() == ["robotFrame.fs"]


def onshape_backend():
    from onshape_api.paths.paths import url_to_instance_path

    return url_to_instance_path(BACKEND)


def test_mark_released_lists_marks_and_unmarks(repo, onshape, capsys):
    frame = released_frame(repo, onshape)
    onshape.add("robotBore.fs", "bore")
    run(onshape, "pull")
    capsys.readouterr()
    assert cli.main(["mark-released"]) == 0
    assert "Nothing is released" in capsys.readouterr().out

    calls = sum(onshape.calls.values())
    assert cli.main(["mark-released", "robotFrame", "robotBore"]) == 0
    assert cli.main(["mark-released", "robotBore", "--remove"]) == 0
    assert sum(onshape.calls.values()) == calls
    assert released_ids(repo) == [frame]
    capsys.readouterr()
    assert cli.main(["mark-released"]) == 0
    assert capsys.readouterr().out == "Robot/robotFrame.fs\n"
    assert cli.main(["mark-released", "nothing"]) == 2


def test_mv_keeps_released(repo, onshape):
    element_id = released_frame(repo, onshape)
    cli.main(["mark-released", "robotFrame"])
    assert cli.main(["mv", "featurescripts/Robot/robotFrame.fs", "featurescripts/frame.fs"]) == 0
    assert released_ids(repo) == [element_id]
    assert studio_files(repo)[element_id] == "frame.fs"


# Matching tabs with files by hand


def test_tabs_lists_what_isnt_paired(repo, onshape, capsys):
    onshape.add("frame.fs", "frame")
    onshape.add("gone.fs", "gone")
    released = onshape.add("robotFrame.fs", "rf")
    run(onshape, "pull")
    cli.main(["mark-released", "robotFrame"])
    onshape.add("remoteOnly.fs", "r")
    cli.main(["mv", "featurescripts/frame.fs", "featurescripts/tube.fs"])
    cli.main(["mv", "featurescripts/robotFrame.fs", "featurescripts/robotTube.fs"])
    local(repo, "gone.fs").unlink()
    write(repo, "new.fs", "new")
    capsys.readouterr()
    listings = onshape.calls["list_studios"]
    assert run(onshape, "tabs") == 0
    assert onshape.calls["list_studios"] - listings == 1
    out = capsys.readouterr().out
    assert "Tabs only in Onshape" in out and "remoteOnly.fs  (" in out
    assert "Tabs whose files were deleted" in out and "was gone.fs" in out
    assert "Files not in Onshape" in out and "  new.fs" in out
    assert "  tube.fs  (tab frame.fs)" in out
    assert "  robotTube.fs  (tab robotFrame.fs)  [released]" in out

    assert run(onshape, "tabs", "--rename", "--yes") == 0
    out = capsys.readouterr().out
    assert "Not renaming robotFrame.fs: it's released" in out
    assert sorted(onshape.names()) == ["gone.fs", "remoteOnly.fs", "robotFrame.fs", "tube.fs"]
    assert onshape.studios()[released]["name"] == "robotFrame.fs"
    assert run(onshape, "tabs") == 0
    assert "tube.fs" not in capsys.readouterr().out


def test_link_pairs_a_file_with_a_tab(repo, onshape, capsys):
    tab = onshape.add("frame.fs", "same")
    write(repo, "tube.fs", "same")
    run(onshape, "status")
    assert "only in Onshape" in capsys.readouterr().out

    assert run(onshape, "link", "featurescripts/tube.fs", "frame.fs") == 0
    assert studio_files(repo)[tab] == "tube.fs"
    capsys.readouterr()
    run(onshape, "status")
    assert "everything in sync" in capsys.readouterr().out
    # Pushing doesn't create a tab for the file
    assert run(onshape, "push") == 0
    assert onshape.names() == ["frame.fs"]

    # Relinking the file moves it to the other tab
    other = onshape.add("other.fs", "o")
    assert run(onshape, "link", "featurescripts/tube.fs", other) == 0
    assert studio_files(repo) == {other: "tube.fs"}
    assert "no longer synced with the frame.fs tab" in capsys.readouterr().out

    assert run(onshape, "link", "featurescripts/tube.fs", "missing") == 2
    assert run(onshape, "link", "elsewhere/tube.fs", "frame.fs") == 2


# Deprecating

FEATURE = 'annotation { "Feature Type Name" : "Robot frame" }\nexport const robotFrame = defineFeature();\n'


def deprecatable_frame(repo, onshape) -> str:
    element_id = onshape.add("robotFrame.fs", FEATURE, features=["Robot frame"])
    onshape.add_part_studio("Robot frame")
    onshape.model()
    run(onshape, "pull")
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    assert run(onshape, "publish", "-y") == 0
    return element_id


def test_deprecate(repo, onshape, capsys):
    element_id = deprecatable_frame(repo, onshape)
    frontend_id = next(iter(onshape.studios("front", "fw")))
    assert run(onshape, "deprecate", "robotFrame", "-y", "--hard", "-d", "Use robot tube") == 0

    version = onshape.versions_by_document["back"][-1]
    assert version.name == "DEPRECATED Robot frame"
    deprecated = onshape.studios("back", version.id)[element_id]
    assert '"Feature Type Name" : "DEPRECATED Robot frame"' in deprecated["code"]
    # The frontend studio is kept (with its id), renamed, and imports the deprecated version
    frontend = onshape.studios("front", "fw")
    assert list(frontend) == [frontend_id]
    assert frontend[frontend_id]["name"] == "DEPRECATED robotFrame.fs"
    assert f'"back/{version.id}/{element_id}", version : "{deprecated["mv"]}"' in frontend[frontend_id]["code"]
    assert [v.name for v in onshape.versions_by_document["front"]] == ["Robot frame - v0.1.0", "DEPRECATED Robot frame"]
    # Then it's gone from the backend
    assert onshape.names() == []
    assert not local(repo, "robotFrame.fs").exists()
    assert released_ids(repo) == []
    assert studio_files(repo) == {}


def test_deprecate_checks_first(repo, onshape, capsys):
    onshape.add("robotFrame.fs", FEATURE, features=["Robot frame"])
    run(onshape, "pull")
    assert run(onshape, "deprecate", "robotFrame", "-y") == 2
    assert "isn't released" in capsys.readouterr().err

    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    write(repo, "uses.fs", 'import(path : "' + next(iter(onshape.studios())) + '", version : "");')
    run(onshape, "push")
    assert run(onshape, "deprecate", "robotFrame", "-y") == 2
    assert "is imported by uses.fs" in capsys.readouterr().err

    versions = len(onshape.versions_by_document["back"])
    assert run(onshape, "deprecate", "robotFrame", "--dry-run", "--keep-backend") == 0
    out = capsys.readouterr().out
    assert "Rename it DEPRECATED robotFrame.fs" in out
    assert "Rename its tab in the backend document DEPRECATED robotFrame.fs" in out
    assert "By hand: rename any folders" in out
    assert "Delete its tab" not in out
    assert len(onshape.versions_by_document["back"]) == versions


# COTS research


class FakeFrcDesign:
    """Answers FRCDesign's API from canned responses."""

    def __init__(self, responses: dict[str, object]) -> None:
        self.responses = responses
        self.paths: list[str] = []

    def get(self, url, params=None, timeout=None):
        path = url.removeprefix("https://app.frcdesign.org/api")
        self.paths.append(path)

        class Response:
            status_code = 200 if path in self.responses else 404
            text = ""

            def json(_):
                return self.responses[path]

        return Response()


def test_cots_ranks_parts_and_shows_options():
    from fs_cli.cots import FrcDesign, find

    session = FakeFrcDesign(
        {
            "/library-version/library/frc-design-lib": {"version": 3},
            "/library-data/library/frc-design-lib": {
                "groups": {"g": {"name": "Extrusions & Shafts"}},
                "insertables": {
                    "a": {"id": "a", "elementId": "ea", "groupId": "g", "name": "Hex Shaft (WCP)", "vendors": ["WCP"]},
                    "b": {"id": "b", "elementId": "eb", "groupId": "g", "name": "Hex Shaft (REV)", "vendors": ["REV"]},
                    "c": {"id": "c", "elementId": "ec", "groupId": "g", "name": "Box Tube", "vendors": []},
                },
            },
            "/analytics/parts/library/frc-design-lib": [
                {"path": {"elementId": "ea"}, "useCount": 800},
                {"path": {"elementId": "eb"}, "useCount": 300},
            ],
            "/analytics/insertable/library/frc-design-lib/element/ea": {
                "parameters": [
                    {"name": "Type", "type": "enum", "path": [], "total": 3,
                     "values": [{"label": "1/2\" Hex", "count": 1}, {"label": "1/2\" Rounded Hex", "count": 2}]},
                    {"name": "Length", "type": "quantity"},
                ]
            },
            "/configuration/insertable/a": {
                "parameters": [{"id": "List_a", "name": "Type", "options": [{"id": "Rounded", "name": "1/2\" Rounded Hex"}]}],
                "records": [
                    {"partNumber": "WCP-0913", "name": "1/2\" Hex", "url": "u", "configurationKey": ""},
                    {"partNumber": "WCP-0914", "name": "1/2\" Rounded Hex", "url": "u", "configurationKey": "List_a=Rounded"},
                ],
            },
        }
    )
    library = FrcDesign("frc", session=session)
    parts = find(library.parts(), "hex shaft")
    assert [(part.name, part.uses) for part in parts] == [("Hex Shaft (WCP)", 800), ("Hex Shaft (REV)", 300)]
    assert library.options(parts[0]) == ['Type (3): 1/2" Rounded Hex = 2, 1/2" Hex = 1', "Length (quantity)"]
    records = library.records(parts[0])
    assert [(record["partNumber"], record["options"]) for record in records] == [
        ("WCP-0913", ""),
        ("WCP-0914", 'Type = 1/2" Rounded Hex'),
    ]


# Images

ICON = b"<svg>robot</svg>"


def image_import(element_id: str, version: str) -> str:
    return f'Icon::import(path : "{element_id}", version : "{version}");\n'


def test_pull_places_images_beside_their_importers(repo, onshape, capsys):
    icon = onshape.add_image("robotIcon.svg", ICON)
    version = onshape.images()[icon]["mv"]
    onshape.add("robotFeature.fs", image_import(icon, version), folders=("core",))
    onshape.add_image("unused.svg", b"<svg/>")
    assert run(onshape, "pull") == 0
    assert "Pulled core/robotIcon.svg" in capsys.readouterr().out
    assert local(repo, "core/robotIcon.svg").read_bytes() == ICON
    assert local(repo, "unused.svg").read_bytes() == b"<svg/>"
    assert json.loads((repo / "fs-studios.json").read_text())["images"][icon] == "core/robotIcon.svg"

    onshape.calls.clear()
    run(onshape, "status")
    assert "everything in sync" in capsys.readouterr().out
    # Unchanged images aren't downloaded
    assert onshape.calls == {"list_studios": 1, "list_images": 1}


def test_push_uploads_images_imported_by_path(repo, onshape, capsys):
    write(repo, "grid/gridIcon.svg", "<svg>grid</svg>")
    write(repo, "grid/grid.fs", 'Icon::import(path : "grid/gridIcon.svg", version : "");\n')
    assert run(onshape, "push") == 0
    [(icon, image)] = onshape.images().items()
    assert (image["name"], image["data"]) == ("gridIcon.svg", b"<svg>grid</svg>")
    assert onshape.code("grid.fs") == image_import(icon, image["mv"])
    assert local(repo, "grid/grid.fs").read_text() == image_import(icon, image["mv"])
    capsys.readouterr()
    run(onshape, "status")
    assert "everything in sync" in capsys.readouterr().out


def test_local_images_are_not_synced(repo, onshape, capsys):
    write(repo, "grid/screenshot.local.png", "png")
    write(repo, "grid/gridIcon.png", "png")
    run(onshape, "status")
    out = capsys.readouterr().out
    assert "grid/gridIcon.png" in out and "screenshot" not in out
    assert run(onshape, "push", "-y") == 0
    assert [image["name"] for image in onshape.images().values()] == ["gridIcon.png"]


def test_local_featurescripts_are_not_synced(repo, onshape, capsys):
    write(repo, "lighten/example.local.fs", "FeatureScript 1;\n")
    write(repo, "lighten/lighten.fs", "FeatureScript 1;\n")
    run(onshape, "status")
    out = capsys.readouterr().out
    assert "lighten/lighten.fs" in out and "example" not in out
    assert run(onshape, "push", "-y") == 0
    assert [studio["name"] for studio in onshape.studios().values()] == ["lighten.fs"]
    assert run(onshape, "push", str(local(repo, "lighten/example.local.fs"))) == 2
    assert "is a local file" in capsys.readouterr().err


def test_pushing_a_changed_image_updates_its_imports(repo, onshape, capsys):
    icon = onshape.add_image("robotIcon.svg", ICON)
    old = onshape.images()[icon]["mv"]
    onshape.add("robotFeature.fs", image_import(icon, old))
    run(onshape, "pull")
    local(repo, "robotIcon.svg").write_bytes(b"<svg>new</svg>")
    capsys.readouterr()
    run(onshape, "status")
    assert re.search(rf"robotIcon.svg +{Status.LOCAL_CHANGES.value}", capsys.readouterr().out)

    assert run(onshape, "push") == 0
    new = onshape.images()[icon]["mv"]
    assert new != old and onshape.images()[icon]["data"] == b"<svg>new</svg>"
    # The importer was in sync, but now imports the new version
    assert onshape.code("robotFeature.fs") == image_import(icon, new)
    assert local(repo, "robotFeature.fs").read_text() == image_import(icon, new)
    capsys.readouterr()
    run(onshape, "status")
    assert "everything in sync" in capsys.readouterr().out


def test_images_changed_in_onshape_are_pulled(repo, onshape, capsys):
    icon = onshape.add_image("robotIcon.svg", ICON)
    run(onshape, "pull")
    onshape.images()[icon].update(data=b"<svg>edited</svg>", mv="f" * 24)
    capsys.readouterr()
    assert run(onshape, "push") == 1
    assert "Skipping robotIcon.svg: changed in Onshape" in capsys.readouterr().out
    assert run(onshape, "pull") == 0
    assert local(repo, "robotIcon.svg").read_bytes() == b"<svg>edited</svg>"


def test_deleted_images_are_deleted_once_not_imported(repo, onshape, capsys):
    icon = onshape.add_image("robotIcon.svg", ICON)
    onshape.add("robotFeature.fs", image_import(icon, onshape.images()[icon]["mv"]))
    run(onshape, "pull")
    local(repo, "robotIcon.svg").unlink()
    capsys.readouterr()
    run(onshape, "push", "-y")
    assert "Skipping deleting robotIcon.svg in Onshape: it's still imported by robotFeature.fs." in capsys.readouterr().out
    assert icon in onshape.images()

    local(repo, "robotFeature.fs").write_text("x")
    assert run(onshape, "push", "-y") == 0
    assert onshape.images() == {}
    assert "images" not in json.loads((repo / "fs-studios.json").read_text())


def test_images_deleted_in_onshape_are_recreated(repo, onshape, capsys):
    icon = onshape.add_image("robotIcon.svg", ICON)
    onshape.add("robotFeature.fs", image_import(icon, onshape.images()[icon]["mv"]))
    run(onshape, "pull")
    del onshape.images()[icon]
    capsys.readouterr()
    run(onshape, "status")
    assert re.search(rf"robotIcon.svg +{Status.DELETED_IN_ONSHAPE.value}", capsys.readouterr().out)

    assert run(onshape, "push") == 0
    [(new_icon, image)] = onshape.images().items()
    assert new_icon != icon and image["data"] == ICON
    # Its importer imports the new tab
    assert onshape.code("robotFeature.fs") == image_import(new_icon, image["mv"])
    assert local(repo, "robotFeature.fs").read_text() == image_import(new_icon, image["mv"])


def test_moved_images_are_followed(repo, onshape, capsys):
    icon = onshape.add_image("robotIcon.svg", ICON)
    run(onshape, "pull")
    write(repo, "core/robotIcon.svg", "")
    local(repo, "robotIcon.svg").replace(local(repo, "core/robotIcon.svg"))
    capsys.readouterr()
    run(onshape, "status")
    assert "renamed from robotIcon.svg" in capsys.readouterr().out
    assert run(onshape, "push") == 0
    assert json.loads((repo / "fs-studios.json").read_text())["images"] == {icon: "core/robotIcon.svg"}
    assert onshape.calls["update_image"] == 0


def test_mv_follows_images(repo, onshape, capsys):
    icon = onshape.add_image("robotIcon.svg", ICON)
    run(onshape, "pull")
    write(repo, "a.fs", 'Icon::import(path : "robotIcon.svg", version : "");\n')
    assert run(onshape, "mv", "featurescripts/robotIcon.svg", "featurescripts/core/robotIcon.svg") == 0
    assert json.loads((repo / "fs-studios.json").read_text())["images"] == {icon: "core/robotIcon.svg"}
    assert local(repo, "a.fs").read_text() == 'Icon::import(path : "core/robotIcon.svg", version : "");\n'


class RecordingApi:
    """Records each request's method, path, and arguments; answers with `response`."""

    def __init__(self, response):
        self.response = response
        self.requests = []

    def get(self, path, **kwargs):
        self.requests.append(("get", path, kwargs))
        return self.response

    def post(self, path, body="", **kwargs):
        self.requests.append(("post", path, {"body": body, **kwargs}))
        return self.response


def test_onshape_remote_images():
    from fs_cli.remote import OnshapeRemote
    from onshape_api.paths.paths import url_to_instance_path

    instance = url_to_instance_path(BACKEND)
    elements = [
        {"id": "i1", "name": "icon.svg", "elementType": "BLOB", "microversionId": "m1", "dataType": "image/svg+xml"},
        {"id": "i2", "name": "part.step", "elementType": "BLOB", "microversionId": "m2", "dataType": "application/step"},
    ]
    api = RecordingApi(elements)
    assert OnshapeRemote(api).list_images(instance) == [RemoteImage("i1", "icon.svg", "m1", "image/svg+xml")]
    assert api.requests[0][2]["query"]["elementType"] == "BLOB"

    api = RecordingApi({"id": "i3", "name": "new.svg", "microversionId": "m3"})
    assert OnshapeRemote(api).upload_image(instance, "new.svg", b"<svg/>") == RemoteImage("i3", "new.svg", "m3")
    method, path, kwargs = api.requests[0]
    assert (method, path) == ("post", "/blobelements/d/back/w/bw")
    assert kwargs["headers"]["Content-Type"].startswith("multipart/form-data; boundary=")
    assert b'name="file"; filename="new.svg"' in kwargs["body"] and b"<svg/>" in kwargs["body"]

    OnshapeRemote(api).update_image(instance, "i3", "new.svg", b"<svg>2</svg>")
    assert api.requests[1][1] == "/blobelements/d/back/w/bw/e/i3"
    with pytest.raises(ValueError, match="isn't an image"):
        OnshapeRemote(api).upload_image(instance, "part.step", b"")


# Branches


def branched(repo: pathlib.Path, onshape: FakeOnshape, branch: str = "feature", frontend: bool = False) -> None:
    """A repo releasing from main, on `branch`."""
    (repo / "pyproject.toml").write_text(config(frontend, 'main_branch = "main"\n'))
    (repo / ".gitignore").write_text(".fs-state*.json\n")
    git(repo, "init", "-q", "-b", "main")
    git(repo, "config", "user.name", "t")
    git(repo, "config", "user.email", "t@t")
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "Start")
    if branch != "main":
        git(repo, "checkout", "-qb", branch)


def with_origin(repo: pathlib.Path, tmp_path_factory) -> None:
    """Gives the repo an origin, with main pushed to it."""
    origin = tmp_path_factory.mktemp("origin")
    git(origin, "init", "-q", "--bare")
    git(repo, "remote", "add", "origin", str(origin))
    git(repo, "push", "-q", "origin", "main")


def commit_all(repo: pathlib.Path, message: str) -> None:
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", message, "--allow-empty")


def test_every_branch_pushes_to_the_main_workspace(repo, onshape):
    onshape.add("frame.fs", "1")
    branched(repo, onshape)
    assert run(onshape, "pull") == 0
    local(repo, "frame.fs").write_text("2")
    assert run(onshape, "push") == 0
    assert onshape.code("frame.fs") == "2"


def test_releasing_to_a_frontend_runs_only_on_main(repo, onshape, capsys):
    app_frame(repo, onshape)
    branched(repo, onshape, frontend=True)
    with_library(repo)
    for command in [("publish",), ("releases", "--run"), ("deprecate", "robotFrame"), ("release", "robotFrame", "--minor")]:
        assert run(onshape, *command, "-y" if command[0] != "releases" else "--dry-run") == 2
        assert "runs only on main" in capsys.readouterr().err
    assert onshape.versions_by_document == {}
    # A library's release runs on any branch, named for it
    assert run(onshape, "release", "robotFrame", "--to", "library", "-y") == 0
    commit = git_output(repo, "rev-parse", "HEAD").strip()[:7]
    assert [v.name for v in onshape.versions_by_document[LIBRARY]] == [f"Robot frame test - feature {commit}"]


def test_with_a_publish_branch_releases_are_soft_and_only_it_publishes(repo, onshape, capsys):
    app_frame(repo, onshape)
    branched(repo, onshape, "main", frontend=True)
    pyproject = repo / "pyproject.toml"
    pyproject.write_text(pyproject.read_text() + 'publish_branch = "prod"\n')
    for command in [("release", "robotFrame", "--minor", "--hard"), ("deprecate", "robotFrame", "--hard")]:
        assert run(onshape, *command, "-y") == 2
        assert "Releases on main are soft: prod makes them hard" in capsys.readouterr().err
    (repo / "releases").mkdir()
    (repo / "releases" / "frame.toml").write_text('name = "robotFrame"\nbump = "minor"\nhard = true\n')
    assert run(onshape, "releases") == 2
    assert "prod makes them hard: leave out hard" in capsys.readouterr().err
    assert run(onshape, "publish", "-y") == 2
    assert "runs only on prod" in capsys.readouterr().err
    assert onshape.versions_by_document == {}


def test_releases_are_cut_only_from_what_origin_has(repo, onshape, tmp_path_factory, capsys):
    onshape.add("robotFrame.fs", "frame", folders=("Robot",), features=["robotFrame"])
    branched(repo, onshape, "main", frontend=True)
    run(onshape, "pull")
    commit_all(repo, "Pull")
    with_origin(repo, tmp_path_factory)

    local(repo, "Robot/robotFrame.fs").write_text("frame 2")
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 2
    assert "Commit and push your changes first" in capsys.readouterr().err
    commit_all(repo, "Frame 2")
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 2
    assert "isn't origin's" in capsys.readouterr().err
    assert "back" not in onshape.versions_by_document

    git(repo, "push", "-q", "origin", "main")
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    assert onshape.code("robotFrame.fs") == "frame 2"
    assert onshape.versions_by_document["back"][-1].name == "Robot frame - v0.1.0"


# Release files


def test_releases_lists_and_checks_release_files(repo, onshape, capsys):
    (repo / "releases").mkdir()
    (repo / "releases" / "frame.toml").write_text('name = "robotFrame"\nbump = "minor"\n')
    assert run(onshape, "releases") == 0
    assert "releases/frame.toml: FeatureScript robotFrame, minor release" in capsys.readouterr().out
    with_part_set(repo)
    (repo / "releases" / "frame.toml").write_text('name = "parts"\nbump = "minor"\n')
    assert run(onshape, "releases") == 0
    assert "releases/frame.toml: part set parts, minor release" in capsys.readouterr().out
    for contents, problem in [
        ('bump = "minor"\n', "must name what it releases"),
        ('name = "robotFrame"\nbump = "huge"\n', "major, minor, or patch"),
        ('name = "robotFrame"\nversion = "1"\n', "unknown keys: version"),
        ('name = "parts"\nhard = "yes"\n', "hard is true or false"),
        ('name = "parts"\npublish = true\n', "unknown keys: publish"),
    ]:
        (repo / "releases" / "frame.toml").write_text(contents)
        assert run(onshape, "releases") == 2
        assert problem in capsys.readouterr().err


def test_release_files_dont_hard_release_a_first_release(repo, onshape, capsys):
    element_id = onshape.add("robotFrame.fs", "frame", folders=("Robot",), features=["robotFrame"])
    run(onshape, "pull")
    (repo / "releases").mkdir()
    (repo / "releases" / "frame.toml").write_text('name = "robotFrame"\nbump = "minor"\nhard = true\n')
    assert run(onshape, "releases") == 2
    assert "never been released" in capsys.readouterr().err
    # Once it's been released, it can be
    assert run(onshape, "mark-released", "robotFrame") == 0
    assert element_id in json.loads((repo / "fs-studios.json").read_text())["released"]
    assert run(onshape, "releases") == 0


def test_run_releases_are_soft_unless_hard(repo, onshape, tmp_path_factory):
    onshape.add("robotFrame.fs", "frame", folders=("Robot",), features=["robotFrame"])
    branched(repo, onshape, "main", frontend=True)
    run(onshape, "pull")
    (repo / "releases").mkdir()
    (repo / "releases" / "frame.toml").write_text('name = "robotFrame"\nbump = "minor"\n')
    commit_all(repo, "Ask for a release")
    with_origin(repo, tmp_path_factory)
    assert run(onshape, "releases", "--run") == 0
    assert onshape.versions_by_document["back"][-1].name == "Robot frame - v0.1.0"
    # A soft release: its frontend studio points at it, but the frontend isn't versioned until `fs publish`
    assert "Robot frame - v0.1.0" in onshape.code("robotFrame.fs", "front", "fw")
    assert "front" not in onshape.versions_by_document


def test_run_releases_makes_each_release_once(repo, onshape, capsys, tmp_path_factory):
    element_id = onshape.add("robotFrame.fs", "frame", folders=("Robot",), features=["robotFrame"])
    branched(repo, onshape, "main", frontend=True)
    run(onshape, "pull")
    (repo / "releases").mkdir()
    (repo / "releases" / "frame.toml").write_text(
        'name = "robotFrame"\nbump = "minor"\ndescription = "First"\nhard = false\n'
    )
    commit_all(repo, "Ask for a release")
    with_origin(repo, tmp_path_factory)
    asked = git_output(repo, "rev-parse", "HEAD").strip()[:12]

    assert run(onshape, "releases", "--run") == 0
    released = onshape.versions_by_document["back"][-1]
    assert (released.name, released.description) == ("Robot frame - v0.1.0", f"First [releases/frame.toml {asked}]")
    assert element_id in onshape.studios("back", released.id)
    assert not (repo / "releases" / "frame.toml").exists()
    assert git_output(repo, "log", "-1", "--format=%s") == "Release robotFrame (releases/frame.toml)\n"
    assert git_output(repo, "status", "--porcelain") == ""

    # Run again before its file was deleted, as after a run that stopped partway, it's found made rather than made twice
    git(repo, "reset", "-q", "--hard", "HEAD~1")
    capsys.readouterr()
    assert run(onshape, "releases", "--run") == 2
    assert "already made Robot frame - v0.1.0" in capsys.readouterr().err

    # A file of the same name asking for a later release makes it
    git(repo, "rm", "-q", "releases/frame.toml")
    commit_all(repo, "Released by hand")
    (repo / "releases").mkdir(exist_ok=True)
    (repo / "releases" / "frame.toml").write_text('name = "robotFrame"\nbump = "minor"\n')
    commit_all(repo, "Ask again")
    git(repo, "push", "-q", "--force", "origin", "main")
    assert run(onshape, "releases", "--run") == 0
    assert onshape.versions_by_document["back"][-1].name == "Robot frame - v0.2.0"


# FRCDesignApp's side of a release (fs/fs_cli/frontend.py)

ICON_SVG = b"<svg/>"
def app_frame(repo, onshape) -> str:
    pyproject = repo / "pyproject.toml"
    pyproject.write_text(pyproject.read_text() + 'github = "https://github.com/robot-education/robot-code"\n')
    icon = onshape.add_image("robotFrameIcon.svg", ICON_SVG)
    code = (
        f'Icon::import(path : "{icon}", version : "{onshape.images()[icon]["mv"]}");\n'
        'annotation { "Feature Type Name" : "Robot frame", '
        '"Feature Type Description" : "Add tube.<br>Or channel." ~ CREDIT, "Icon" : Icon::BLOB_DATA }\n'
        "export const robotFrame = defineFeature();\n"
    )
    element_id = onshape.add("robotFrame.fs", code, folders=("released", "frame"), features=["Robot frame"])
    run(onshape, "pull")
    return element_id


def manifest(onshape) -> dict:
    data = onshape.read_file(InstancePath("front", "fw"), "featurescripts.json")
    return json.loads(data) if data else {}


def test_release_writes_the_app_its_entry_icon_and_an_empty_example(repo, onshape, capsys):
    app_frame(repo, onshape)
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0

    assert "Create an empty example Part Studio, Robot frame, in the frontend document (frontend)" in capsys.readouterr().out
    assert list(onshape.part_studios[("front", "fw")]) == ["Robot frame"]
    [studio_id] = onshape.studios("front", "fw")
    files = onshape.files[("front", "fw")]
    icon_id = next(id for id, (name, _) in files.items() if name == "Robot frame icon.svg")
    assert files[icon_id][1] == ICON_SVG
    assert manifest(onshape) == {
        "schemaVersion": 1,
        "features": [
            {
                "studioElementId": studio_id,
                "featureType": "robotFrame",
                "name": "Robot frame",
                "description": "Add tube.\nOr channel.",
                "version": "0.1.0",
                "iconElementId": icon_id,
                "autoAssembly": False,
                "simplification": False,
                "sourceUrl": "https://github.com/robot-education/robot-code/blob/main/featurescripts/released/frame/robotFrame.fs",
            }
        ],
    }

    # The next release keeps the example it made, and replaces its entry
    assert run(onshape, "release", "robotFrame", "--patch", "-y", "--hard") == 0
    assert list(onshape.part_studios[("front", "fw")]) == ["Robot frame"]
    assert [feature["version"] for feature in manifest(onshape)["features"]] == ["0.1.1"]
    assert [v.name for v in onshape.versions_by_document["front"]] == ["Robot frame - v0.1.1"]


def test_release_refuses_a_hard_release_of_a_feature_with_no_example(repo, onshape, capsys):
    app_frame(repo, onshape)
    onshape.versions_by_document["back"] = [Version("1", "Robot frame - v0.1.0")]
    assert run(onshape, "release", "robotFrame", "--minor", "-y", "--hard") == 2
    assert "has no example in the frontend document" in capsys.readouterr().err
    assert "front" not in onshape.versions_by_document
    assert onshape.calls["create_version"] == 0


def test_an_icon_another_studio_exports_is_found(repo, onshape):
    """Like RobotIcon, which robotFeature.fs exports for features without an icon of their own."""
    icon = onshape.add_image("robotIcon.svg", ICON_SVG)
    core = onshape.add(
        "robotFeature.fs", f'export RobotIcon::import(path : "{icon}", version : "{onshape.images()[icon]["mv"]}");\n'
    )
    code = (
        f'export import(path : "{core}", version : "v");\n'
        'annotation { "Feature Type Name" : "Robot grid", "Icon" : RobotIcon::BLOB_DATA }\n'
        "export const robotGrid = defineFeature();\n"
    )
    onshape.add("robotGrid.fs", code, features=["Robot grid"])
    run(onshape, "pull")
    assert run(onshape, "release", "robotGrid", "--minor", "-y") == 0
    files = onshape.files[("front", "fw")]
    [entry] = manifest(onshape)["features"]
    assert files[entry["iconElementId"]] == ("Robot grid icon.svg", ICON_SVG)


def test_a_feature_without_an_icon_gets_the_default_icon(repo, onshape, capsys):
    pyproject = repo / "pyproject.toml"
    pyproject.write_text(pyproject.read_text() + 'default_icon = "core/robotIcon.svg"\n')
    write(repo, "core/robotIcon.svg", ICON_SVG.decode())
    onshape.add("robotGrid.fs", 'annotation { "Feature Type Name" : "Robot grid" }\nexport const robotGrid = defineFeature();\n', features=["Robot grid"])
    run(onshape, "pull")
    assert run(onshape, "release", "robotGrid", "--minor", "-y") == 0
    [entry] = manifest(onshape)["features"]
    assert onshape.files[("front", "fw")][entry["iconElementId"]] == ("Robot grid icon.svg", ICON_SVG)


def test_deprecate_takes_the_feature_out_of_the_app(repo, onshape):
    app_frame(repo, onshape)
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 0
    # In a folder of its own, so the frame's example isn't its too
    other = onshape.add("robotTube.fs", "", folders=("Tubes",), document="front", instance="fw")
    files = onshape.files[("front", "fw")]
    entries = manifest(onshape)["features"]
    entries.append({**entries[0], "studioElementId": other, "name": "Robot tube"})
    files[next(id for id, (name, _) in files.items() if name == "featurescripts.json")] = (
        "featurescripts.json",
        json.dumps({"schemaVersion": 1, "features": entries}).encode(),
    )

    assert run(onshape, "deprecate", "robotFrame", "-y", "--keep-backend") == 0

    assert [feature["name"] for feature in manifest(onshape)["features"]] == ["Robot tube"]
    assert list(onshape.part_studios[("front", "fw")]) == ["DEPRECATED Robot frame"]
    assert "DEPRECATED Robot frame icon.svg" in [name for name, _ in files.values()]



def test_held_features_are_refused_by_release_and_release_files_and_skipped_by_publish(repo, onshape, capsys):
    app_frame(repo, onshape)
    pyproject = repo / "pyproject.toml"
    pyproject.write_text(pyproject.read_text() + '[tool.fs.held]\nrobotFrame = "Its hubs aren\'t tried yet."\n')
    assert run(onshape, "release", "robotFrame", "--minor", "-y") == 2
    assert "robotFrame is held back from release ([tool.fs.held]): Its hubs aren't tried yet." in capsys.readouterr().err
    (repo / "releases").mkdir()
    (repo / "releases" / "frame.toml").write_text('name = "robotFrame"\nbump = "minor"\n')
    assert run(onshape, "releases") == 2
    assert "held back from release" in capsys.readouterr().err
    # A soft release made before it was held isn't published
    onshape.versions_by_document["back"] = [Version("1", "Robot frame - v1.1.0"), Version("2", "Robot bore - v0.1.0")]
    assert run(onshape, "publish", "-y") == 0
    assert "Held back ([tool.fs.held]):\n  Robot frame - v1.1.0" in capsys.readouterr().out
    assert [v.name for v in onshape.versions_by_document["front"]] == ["Robot bore - v0.1.0"]


def test_held_must_say_why(repo, onshape, capsys):
    pyproject = repo / "pyproject.toml"
    pyproject.write_text(pyproject.read_text() + "[tool.fs.held]\nrobotFrame = true\n")
    assert run(onshape, "releases") == 2
    assert "[tool.fs.held] maps each name held back from release to why" in capsys.readouterr().err
