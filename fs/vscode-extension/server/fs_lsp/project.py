"""Cross-file analysis of the FeatureScripts in a repo.

Feature Studios import each other by element id (`import(path : "<element id>", ...)`). The fs
CLI records which file each element id is synced with in fs-studios.json (checked in), which lets
imports be resolved to files: for Go to Definition and Find References across files, and for diagnostics
about names which aren't defined anywhere and imports which aren't used.

Files are re-read when they change on disk, and open editors can overlay their unsaved contents.
"""

from __future__ import annotations

import bisect
import contextlib
import dataclasses
import difflib
import json
import pathlib
import re
from typing import Iterable, Literal

from fs_lsp.diagnostics import diagnostics as syntax_diagnostics
from fs_lsp.parser import AstNode, ParsedProgram, parse
from fs_lsp.scanner import KEYWORDS, Token
from fs_lsp.semantic import ImportedNames
from fs_lsp.stdlib import built_in_type, stdlib
from fs_lsp.signatures import parse_signature
from fs_lsp.symbol_index import FUNCTION_NODE_TYPES, Declaration, SymbolIndex

ELEMENT_ID = re.compile(r"[0-9a-f]{24}")
# Another document's Part Studio or Feature Studio, by document, version, and element id
OTHER_DOCUMENT = re.compile(r"[0-9a-f]{24}/[0-9a-f]{24}/[0-9a-f]{24}")
STD_PREFIX = "onshape/std/"
COMMON_STD = STD_PREFIX + "common.fs"

TOP_LEVEL_KINDS = frozenset(
    ["feature", "function", "predicate", "operator", "enum", "type", "variable"]
)
DECLARATION_KEYWORDS = frozenset(
    ["const", "function", "predicate", "operator", "enum", "type"]
)
# Identifiers FeatureScript treats specially which aren't declared anywhere
IMPLICIT_NAMES = frozenset(["silent"])
# Kinds of top-level declarations which can't share a name with anything else; functions, predicates, and operators
# can be overloaded
UNIQUE_KINDS = frozenset(["variable", "enum", "type"])
STD_UNIQUE_KINDS = frozenset(["constant", "enum", "type", "unit"])
# Kinds of declarations which may share names, as overloads with different parameter types
CALLABLE_KINDS = frozenset(["function", "predicate"])
# Annotation keys whose values name a function (in the file, or one it imports) by its name
FUNCTION_ANNOTATION_KEYS = frozenset(["Manipulator Change Function", "Editing Logic Function"])
CALLABLE_KINDS = frozenset(["function", "predicate"])
# The arguments Onshape passes editing logic, in order
EDITING_LOGIC_ARGUMENTS = [
    "context",
    "id",
    "oldDefinition",
    "definition",
    "isCreating",
    "specifiedParameters",
    "hiddenBodies",
    "clickedButton",
]
ASSIGNMENT_OPERATORS = frozenset(["=", "+=", "-=", "*=", "/=", "~=", "||=", "&&="])
# Annotation keys whose values (or values in an array) name a member of a std enum, e.g. `"UIHint" : ["SHOW_LABEL"]`
ENUM_ANNOTATION_KEYS = {"UIHint": "UIHint"}

# The annotation keys Onshape knows: std's, and a few std doesn't use. Others are ignored, so a misspelled one (like
# "Driving query" for "Driven query") silently does nothing.
ANNOTATION_KEYS = frozenset(
    [
        "Abbreviation", "AdditionalBoxSelectFilter", "Collapsed By Default", "Column Name", "ComputedConfigurationInputs",
        "Default", "Deprecated", "Description", "Description Image", "Driven query", "Driving Parameter",
        "Editing Logic Function", "Feature Name Template", "Feature Type Description", "Feature Type Name", "Filter",
        "Filter Selector", "Group Name", "Hidden", "Icon", "Item label template", "Item name", "Library Definition",
        "Lookup Table", "Lookup Table Path", "Manipulator Change Function", "MaxLength", "MaxNumberOfPicks", "Message",
        "MinLength", "Name", "Parameter Library Purpose Id", "Property Function Name", "Show labels only",
        "Table Type Name", "Tolerance Type Name", "Tooltip Template", "UIHint", "message", "showDefaultAlignmentPoints",
        # Ours, which Onshape ignores: the function editing logic sets a hidden parameter from (see `_set_by_problems`)
        "Set By",
        # Ours, which Onshape ignores: what a feature supports, for FRCDesignApp (see `_support_annotation_problems`)
        "Auto Assembly", "Simplification",
    ]
)
# Our feature annotation keys saying what a feature supports, and what it must do for each
SUPPORT_ANNOTATION_KEYS = {
    "Auto Assembly": (
        "declares no parts (it never calls declarePart, from core/autoAssembly.fs)",
        "declares parts",
    ),
    "Simplification": (
        "doesn't allow simplification (its precondition never calls simplificationPredicate, from core/simplify.fs)",
        "allows simplification",
    ),
}
DECLARE_PART = "declarePart"
# Std predicates which declare the parameter they're given, e.g. `isLength(definition.width, LENGTH_BOUNDS)`
# The std predicates which declare parameters, and the types of the parameters they declare
PARAMETER_PREDICATES = {
    "isLength": "length",
    "isAngle": "angle",
    "isInteger": "integer",
    "isReal": "number",
    "isAnything": "anything",
    "isButton": "button",
}

Severity = Literal["error", "warning"]


@dataclasses.dataclass(slots=True)
class Import:
    path: str
    token: Token  # The path string
    start: int
    end: int
    exported: bool
    namespace: str | None

    @property
    def is_std(self) -> bool:
        return self.path.startswith(STD_PREFIX)

    @property
    def element_id(self) -> str | None:
        return self.path if ELEMENT_ID.fullmatch(self.path) else None

    @property
    def other_document(self) -> bool:
        """Whether it imports from another document (`document id/version id/element id`), which nothing here checks."""
        return OTHER_DOCUMENT.fullmatch(self.path) is not None

    @property
    def code_path(self) -> str | None:
        """The imported file's path in the code folder, for imports by path (see `fs push`)."""
        if self.is_std or self.namespace or not self.path.endswith(".fs"):
            return None
        return self.path


@dataclasses.dataclass(slots=True)
class Problem:
    start: int
    end: int
    severity: Severity
    message: str
    code: str
    unnecessary: bool = False


@dataclasses.dataclass(slots=True)
class FeatureParameter:
    """A parameter a feature's precondition declares."""

    name: str
    type: str | None  # Its type (`Program`, `LookupTablePath`), or for isLength and the like, "length" and so on
    label: str | None  # Its annotation's literal "Name"
    kind: str  # "horizontal", "hidden", or "shown" (see `_declared_parameters`)
    module: Module  # Where it's declared: the feature's file, or a predicate's
    token: Token  # Its name, where it's declared
    declaration: str  # How it's declared, on `definition`: `definition.x is Program` or `isLength(definition.x, ...)`
    set_by: Token | None = None  # Its annotation's "Set By" string, naming the function editing logic sets it from


@dataclasses.dataclass(slots=True)
class Usage:
    """How a top-level declaration is used across the project."""

    module: Module
    declaration: Declaration
    exported: bool
    local_uses: int
    other_files: list[Module]
    named_in_strings: bool

    @property
    def unused(self) -> bool:
        return not (self.local_uses or self.other_files or self.named_in_strings)


@dataclasses.dataclass(frozen=True, slots=True)
class Provider:
    """A declaration visible in a module through one of its imports."""

    via: Import  # The import in the module which makes it visible
    module: Module
    declaration: Declaration


class Module:
    """One parsed .fs file."""

    def __init__(self, path: pathlib.Path, relative: str, source: str) -> None:
        self.path = path
        self.relative = relative
        self.parsed: ParsedProgram = parse(source)
        self.index = SymbolIndex(self.parsed)
        self.lines = source.split("\n")
        self.imports = list(self._imports())
        self.top_level: dict[str, list[Declaration]] = {}
        self.exports: dict[str, list[Declaration]] = {}
        for declaration in self.index.declarations:
            if not self._is_top_level(declaration):
                continue
            self.top_level.setdefault(declaration.name, []).append(declaration)
            if self._is_exported(declaration):
                self.exports.setdefault(declaration.name, []).append(declaration)

    def __repr__(self) -> str:
        return f"Module({self.relative})"

    def position(self, offset: int) -> tuple[int, int]:
        """The 0-based (line, UTF-16 character) of an offset."""
        return self.parsed.line_map.position(offset)

    def line_text(self, line: int) -> str:
        return self.lines[line] if 0 <= line < len(self.lines) else ""

    def import_at(self, offset: int) -> Import | None:
        for imported in self.imports:
            if imported.token.offset <= offset <= imported.token.end:
                return imported
        return None

    def _imports(self) -> Iterable[Import]:
        for node in self.parsed.nodes:
            if node.type not in ("ImportDeclaration", "NamespacedImportDeclaration"):
                continue
            tokens = [
                token
                for token in self.index.tokens
                if node.start <= token.offset < node.end
            ]
            path_token = next(
                (
                    tokens[i + 2]
                    for i in range(len(tokens) - 2)
                    if tokens[i].value == "path"
                    and tokens[i + 1].value == ":"
                    and tokens[i + 2].kind == "string"
                ),
                None,
            )
            if path_token is None:
                continue
            before = self.index.previous_token(tokens[0]) if tokens else None
            yield Import(
                path=path_token.value[1:-1],
                token=path_token,
                start=node.start,
                end=node.end,
                exported=before is not None and before.value == "export",
                namespace=node.name if node.type == "NamespacedImportDeclaration" else None,
            )

    def _is_top_level(self, declaration: Declaration) -> bool:
        return (
            declaration.kind in TOP_LEVEL_KINDS
            and declaration.scope_start == self.parsed.start
            and declaration.scope_end == self.parsed.end
        )

    def _is_exported(self, declaration: Declaration) -> bool:
        keyword = self.index.previous_token(declaration.token)
        if keyword is None or keyword.value not in DECLARATION_KEYWORDS:
            return False
        export = self.index.previous_token(keyword)
        return export is not None and export.value == "export"


# Modules parsed from files (not overlays), by resolved path, with the file's (mtime, size) when parsed: shared by every
# Project in the process, as parsing std takes seconds, and the fs CLI (and its tests) make a Project per command
_file_modules: dict[pathlib.Path, tuple[object, Module]] = {}


class Project:
    """The FeatureScripts in a repo's code folder (see the fs CLI's [tool.fs] config)."""

    def __init__(
        self, root: pathlib.Path, code_dir: pathlib.Path, studios_path: pathlib.Path,
        std_dir: pathlib.Path | None = None,
    ) -> None:
        self.root = root
        self.code_dir = code_dir
        self.studios_path = studios_path
        # A copy of the std library's source (see `fs pull-std`), if there is one
        self.std_dir = std_dir
        self.overlays: dict[pathlib.Path, str] = {}
        self._modules: dict[pathlib.Path, tuple[object, Module]] = {}
        self._element_ids: tuple[object, dict[str, pathlib.Path]] | None = None
        self._precondition_predicate_cache: tuple[tuple[int, ...], set[tuple[pathlib.Path, int]]] | None = None
        # The functions each feature's definition reaches, by (path, feature start), for the modules as they were
        self._reach_cache: tuple[tuple[int, ...], dict[tuple[pathlib.Path, int], list[tuple[Module, AstNode, str]]]] | None = None
        # The keys each feature's definition can have (see `_feature_keys`), by (path, feature start), as _reach_cache
        self._feature_key_cache: dict[tuple[pathlib.Path, int], set[str]] = {}
        # Whether each std predicate declares parameters which can be toleranced (see _std_tolerant)
        self._std_tolerant_cache: dict[str, bool] = {}
        # While a snapshot is taken (see `snapshot`): how deep, and its files, resolved paths, and modules
        self._snapshot_depth = 0
        self._snapshot_files: list[pathlib.Path] | None = None
        self._snapshot_paths: dict[pathlib.Path, pathlib.Path] = {}
        self._snapshot_modules: dict[pathlib.Path, Module | None] = {}
        self._snapshot_providers: dict[int, tuple[Module, tuple[dict[str, list[Provider]], bool]]] = {}

    @classmethod
    def find(cls, path: pathlib.Path) -> Project | None:
        """Returns the project containing path, if it's inside a code folder."""
        from fs_cli.config import ConfigError, load_config

        try:
            config = load_config(path if path.is_dir() else path.parent)
        except ConfigError:
            return None
        project = cls(config.root, config.code_dir, config.studios_path, config.std_dir)
        return project if project.contains(path) else None

    @classmethod
    def find_std(cls, path: pathlib.Path) -> Project | None:
        """Returns the project whose copy of std (`std_dir`) path is in, if any."""
        from fs_cli.config import ConfigError, load_config

        try:
            config = load_config(path if path.is_dir() else path.parent)
        except ConfigError:
            return None
        project = cls(config.root, config.code_dir, config.studios_path, config.std_dir)
        return project if project.in_std(path) else None

    def in_std(self, path: pathlib.Path) -> bool:
        """Whether path is in the project's copy of std."""
        if self.std_dir is None:
            return False
        std_dir = self._resolve(self.std_dir)
        return std_dir in self._resolve(path).parents

    @contextlib.contextmanager
    def snapshot(self):
        """Treats the files as unchanged while it's taken, so they're listed, resolved, and checked for changes once
        (rather than by every lookup, which made checking a file take seconds). Take one around each batch of work,
        like a request or publishing diagnostics."""
        self._snapshot_depth += 1
        try:
            yield self
        finally:
            self._snapshot_depth -= 1
            if self._snapshot_depth == 0:
                self._snapshot_files = None
                self._snapshot_paths.clear()
                self._snapshot_modules.clear()
                self._snapshot_providers.clear()

    def _resolve(self, path: pathlib.Path) -> pathlib.Path:
        if not self._snapshot_depth:
            return path.resolve()
        resolved = self._snapshot_paths.get(path)
        if resolved is None:
            resolved = self._snapshot_paths[path] = path.resolve()
        return resolved

    def contains(self, path: pathlib.Path) -> bool:
        code_dir = self._resolve(self.code_dir)
        path = self._resolve(path)
        return path == code_dir or code_dir in path.parents

    # Files

    def files(self) -> list[pathlib.Path]:
        if self._snapshot_files is not None:
            return self._snapshot_files
        if not self.code_dir.is_dir():
            return []
        paths = {path.resolve() for path in self.code_dir.rglob("*.fs") if path.is_file()}
        paths.update(path for path in self.overlays if self.contains(path))
        files = sorted(paths)
        if self._snapshot_depth:
            self._snapshot_files = files
        return files

    def modules(self) -> list[Module]:
        return [module for path in self.files() if (module := self.module(path))]

    def module(self, path: pathlib.Path) -> Module | None:
        if self._snapshot_depth and path in self._snapshot_modules:
            return self._snapshot_modules[path]
        module = self._module(path)
        if self._snapshot_depth:
            self._snapshot_modules[path] = module
        return module

    def _module(self, path: pathlib.Path) -> Module | None:
        path = self._resolve(path)
        if path in self.overlays:
            source = self.overlays[path]
            key: object = ("overlay", hash(source))
        else:
            try:
                stat = path.stat()
            except OSError:
                return None
            key = (stat.st_mtime_ns, stat.st_size)
            source = None
        cached = self._modules.get(path)
        if cached and cached[0] == key:
            return cached[1]
        if self.in_std(path):
            # As std's files import each other
            relative = STD_PREFIX + path.relative_to(self._resolve(self.std_dir)).as_posix()
        else:
            relative = path.relative_to(self._resolve(self.code_dir)).as_posix()
        shared = _file_modules.get(path) if source is None else None
        if shared and shared[0] == key and shared[1].relative == relative:
            module = shared[1]
        else:
            if source is None:
                source = path.read_text(encoding="utf-8", errors="replace")
            module = Module(path, relative, source)
            if key[0] != "overlay":
                _file_modules[path] = (key, module)
        self._modules[path] = (key, module)
        return module

    def element_ids(self) -> dict[str, pathlib.Path]:
        """Maps element ids to the files synced with them, from the fs CLI's fs-studios.json."""
        try:
            stat = self.studios_path.stat()
            key: object = (stat.st_mtime_ns, stat.st_size)
        except OSError:
            return {}
        if self._element_ids and self._element_ids[0] == key:
            return self._element_ids[1]
        try:
            studios = json.loads(self.studios_path.read_text())["studios"]
            ids = {
                element_id: (self.code_dir / file).resolve()
                for element_id, file in studios.items()
            }
        except (OSError, ValueError, KeyError, TypeError):
            ids = {}
        self._element_ids = (key, ids)
        return ids

    # Imports

    def resolve(self, imported: Import) -> Module | None:
        if imported.code_path:
            return self.module(self.code_dir / imported.code_path)
        element_id = imported.element_id
        if element_id is None:
            return None
        path = self.element_ids().get(element_id)
        return self.module(path) if path else None

    def std_module(self, name: str) -> Module | None:
        """A module of the copy of std, by its name (e.g. "extrude.fs", or "onshape/std/extrude.fs" as it's imported),
        parsed when it's first needed (and again when it changes)."""
        if self.std_dir is None:
            return None
        return self.module(self.std_dir / name.removeprefix(STD_PREFIX))

    def exported_names(
        self, module: Module, seen: set[pathlib.Path] | None = None
    ) -> tuple[dict[str, list[tuple[Module, Declaration]]], bool]:
        """Everything a module exports, including what it re-exports with `export import`.

        Returns the declarations by name, and whether it re-exports the std library.
        """
        seen = seen if seen is not None else set()
        seen.add(module.path)
        names: dict[str, list[tuple[Module, Declaration]]] = {
            name: [(module, declaration) for declaration in declarations]
            for name, declarations in module.exports.items()
        }
        exports_std = False
        for imported in module.imports:
            if not imported.exported or imported.namespace:
                continue
            if imported.is_std:
                exports_std = True
                continue
            target = self.resolve(imported)
            if target is None or target.path in seen:
                continue
            more, more_std = self.exported_names(target, seen)
            exports_std = exports_std or more_std
            for name, declarations in more.items():
                names.setdefault(name, []).extend(declarations)
        return names, exports_std

    def visible_std_modules(self, module: Module) -> set[str]:
        """The std modules (e.g. "geomOperations.fs") whose names a module can use: what its std imports make visible,
        and what its imports of project files re-export. Std declares names in modules `common.fs` doesn't export
        (`ModifyFilletType`, in `modifyFillet.fs`), which a file only importing `common.fs` can't use."""
        library = stdlib()
        modules: set[str] = set()
        for imported in module.imports:
            if imported.namespace:
                continue
            if imported.is_std:
                modules |= library.visible_modules(imported.path.removeprefix(STD_PREFIX))
                continue
            target = self.resolve(imported)
            if target is not None:
                modules |= self.exported_std_modules(target)
        return modules

    def exported_std_modules(self, module: Module, seen: set[pathlib.Path] | None = None) -> set[str]:
        """The std modules (e.g. "tool.fs") a module re-exports with `export import`, directly or through the files
        it re-exports, and what they re-export in turn."""
        seen = seen if seen is not None else set()
        seen.add(module.path)
        library = stdlib()
        modules: set[str] = set()
        for imported in module.imports:
            if not imported.exported or imported.namespace:
                continue
            if imported.is_std:
                modules |= library.visible_modules(imported.path.removeprefix(STD_PREFIX))
                continue
            target = self.resolve(imported)
            if target is not None and target.path not in seen:
                modules |= self.exported_std_modules(target, seen)
        return modules

    def providers(self, module: Module) -> tuple[dict[str, list[Provider]], bool]:
        """The names a module can use from its imports, and whether it can use the std library."""
        if self._snapshot_depth:
            cached = self._snapshot_providers.get(id(module))
            if cached is None or cached[0] is not module:
                cached = self._snapshot_providers[id(module)] = (module, self._providers(module))
            return cached[1]
        return self._providers(module)

    def _providers(self, module: Module) -> tuple[dict[str, list[Provider]], bool]:
        names: dict[str, list[Provider]] = {}
        sees_std = False
        for imported in module.imports:
            if imported.namespace:
                continue
            if imported.is_std:
                sees_std = True
                continue
            target = self.resolve(imported)
            if target is None:
                continue
            exported, exports_std = self.exported_names(target)
            sees_std = sees_std or exports_std
            for name, declarations in exported.items():
                names.setdefault(name, []).extend(
                    Provider(imported, owner, declaration)
                    for owner, declaration in declarations
                )
        return names, sees_std

    def imported_names(self, module: Module) -> ImportedNames:
        """The names a module can use from its imports, for semantic highlighting."""
        providers, _ = self.providers(module)
        imported = ImportedNames()
        for name, provided in providers.items():
            provider = provided[0]
            declaration = provider.declaration
            if declaration.kind == "variable":
                variable = provider.module.parsed.variables.get(name)
                imported.names[name] = ("variable", bool(variable and variable.readonly))
            elif declaration.kind in ("feature", "function", "predicate", "enum", "type"):
                imported.names[name] = (declaration.kind, False)  # type: ignore[assignment]
            if declaration.kind == "enum":
                imported.enum_members[name] = set(provider.module.parsed.enum_members.get(name, []))
        return imported

    def importers(self, module: Module) -> list[Module]:
        """The modules which import module directly."""
        return [
            other
            for other in self.modules()
            if any(self.resolve(imported) is module for imported in other.imports)
        ]

    # Navigation

    def definitions(
        self, module: Module, offset: int
    ) -> list[tuple[Module, Declaration]]:
        """The declarations the token at offset refers to, in this file or one it imports."""
        unique = {}
        for owner, declaration in self._definitions(module, offset):
            unique.setdefault((owner.path, declaration.token.offset), (owner, declaration))
        return list(unique.values())

    def _definitions(
        self, module: Module, offset: int
    ) -> list[tuple[Module, Declaration]]:
        token = module.index.token_at(offset)
        if token is None:
            return []
        if token.kind == "string":
            return self._annotation_function(module, token)
        local = module.index.declaration_for_token(token)
        if local:
            return [(module, local)]
        if not _is_reference(module, token):
            return []
        index = module.index
        providers, _ = self.providers(module)
        previous = index.previous_token(token)
        if previous is not None and previous.value in (".", "?."):
            # A member of an enum declared in another file
            parent = index.previous_token(previous)
            if parent is None:
                return []
            return [
                (provider.module, member)
                for provider in providers.get(parent.value, [])
                if provider.declaration.kind == "enum"
                for member in provider.module.index.declarations_by_name.get(
                    token.value, []
                )
                if member.kind == "enumMember" and member.parent == parent.value
            ]
        return [
            (provider.module, provider.declaration)
            for provider in providers.get(token.value, [])
        ]

    def _annotation_function(self, module: Module, token: Token) -> list[tuple[Module, Declaration]]:
        """The function a string in an annotation names, e.g. `"Manipulator Change Function" : "stockManipulatorChange"`."""
        found = annotation_string(module, token)
        if found is None or found[0] not in FUNCTION_ANNOTATION_KEYS:
            return []
        name = found[1]
        local = [(module, declaration) for declaration in module.top_level.get(name, []) if declaration.kind == "function"]
        if local:
            return local
        providers, _ = self.providers(module)
        return [
            (provider.module, provider.declaration)
            for provider in providers.get(name, [])
            if provider.declaration.kind == "function"
        ]

    def std_definitions(self, module: Module, offset: int) -> list[tuple[Module, Declaration]]:
        """The declarations in the copy of std that the token at offset refers to, when it isn't declared in the
        project: a std function, constant, enum, or type, an enum's member (`BoundingType.BLIND`), or the enum member
        a string in an annotation names (`"UIHint" : ["SHOW_LABEL"]`). Std's files are parsed as they're needed."""
        token = module.index.token_at(offset)
        if token is None or self.std_dir is None:
            return []
        if token.kind == "string":
            found = annotation_string(module, token)
            if found is None or found[0] not in ENUM_ANNOTATION_KEYS:
                return []
            return self._std_declarations(module, found[1], ENUM_ANNOTATION_KEYS[found[0]])
        if not _is_reference(module, token) or self.definitions(module, offset):
            return []
        previous = module.index.previous_token(token)
        if previous is not None and previous.value in (".", "?."):
            parent = module.index.previous_token(previous)
            return self._std_declarations(module, token.value, parent.value) if parent is not None else []
        return self._std_declarations(module, token.value)

    def _std_declarations(
        self, module: Module, name: str, enum: str | None = None
    ) -> list[tuple[Module, Declaration]]:
        """Std's declarations of name (as a member of enum, if given), preferring those module can see."""
        symbols = [
            symbol
            for symbol in stdlib().lookup(name)
            if symbol.module and (symbol.kind == "enumMember") == (enum is not None) and symbol.parent == enum
        ]
        visible = self.std_modules_seen(module)
        std_modules = list(dict.fromkeys(symbol.module for symbol in symbols if symbol.module in visible))
        if not std_modules:
            std_modules = list(dict.fromkeys(symbol.module for symbol in symbols))
        results = []
        for name_of_module in std_modules:
            owner = self.std_module(name_of_module)
            if owner is None:
                continue
            if enum is None:
                results.extend((owner, declaration) for declaration in owner.top_level.get(name, []))
            else:
                results.extend(
                    (owner, declaration)
                    for declaration in owner.index.declarations_by_name.get(name, [])
                    if declaration.kind == "enumMember" and declaration.parent == enum
                )
        return results

    def std_modules_seen(self, module: Module) -> set[str]:
        """The std modules (e.g. "tool.fs") whose exports a module can use: through its imports of std, and what the
        files it imports re-export. A std module sees itself too."""
        library = stdlib()
        seen = {module.relative.removeprefix(STD_PREFIX)} if module.relative.startswith(STD_PREFIX) else set()
        for imported in module.imports:
            if imported.namespace:
                continue
            if imported.is_std:
                seen |= library.visible_modules(imported.path.removeprefix(STD_PREFIX))
            elif (target := self.resolve(imported)) is not None:
                seen |= self.exported_std_modules(target)
        return seen

    def _std_uses(self, definitions: list[tuple[Module, Declaration]]) -> list[tuple[Module, Token]]:
        """Where the project's files use std declarations."""
        targets = {(owner.path, declaration.token.offset) for owner, declaration in definitions}
        results = []
        for name in {declaration.name for _, declaration in definitions}:
            for other in self.modules():
                for token in other.index.tokens:
                    if token.value != name or not _is_reference(other, token):
                        continue
                    if any(
                        (owner.path, declaration.token.offset) in targets
                        for owner, declaration in self.std_definitions(other, token.offset)
                    ):
                        results.append((other, token))
        return results

    def references(
        self, module: Module, offset: int, include_declaration: bool = True
    ) -> list[tuple[Module, Token]]:
        """Every use of the declaration at offset, across every file which can see it (for std's declarations, every
        file in the project, and the std file declaring it)."""
        definitions = self.definitions(module, offset) or self.std_definitions(module, offset)
        results: list[tuple[Module, Token]] = []
        for owner, declaration in definitions:
            results.extend(self._references_to(owner, declaration, include_declaration))
        std = [(owner, declaration) for owner, declaration in definitions if self.in_std(owner.path)]
        if std:
            results.extend(self._std_uses(std))
        return _dedupe(results)

    def released_paths(self) -> set[pathlib.Path]:
        """The files of released Feature Studios (fs-studios.json's `released`), whose features' constants documents
        store, so they're never renamed."""
        try:
            data = json.loads(self.studios_path.read_text())
        except (OSError, ValueError):
            return set()
        studios = data.get("studios", {})
        return {(self.code_dir / studios[element_id]).resolve() for element_id in data.get("released", []) if element_id in studios}

    def rename_edits(self, module: Module, offset: int, new_name: str) -> dict[pathlib.Path, list[tuple[int, int]]]:
        """The (start, end) offsets to replace with new_name, by file, to rename what the token at offset declares
        or refers to, everywhere it's used. Raises RenameError if it can't be renamed: std's names, released features'
        constants, and names which would clash."""
        if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", new_name) or new_name in KEYWORDS:
            raise RenameError(f"{new_name} isn't a valid name.")
        definitions = self.definitions(module, offset)
        if not definitions:
            token = module.index.token_at(offset)
            if self.std_definitions(module, offset) or (token is not None and stdlib().lookup(token.value)):
                raise RenameError("That's std's, so it can't be renamed.")
            raise RenameError("There's nothing here to rename.")
        released = self.released_paths()
        for owner, declaration in definitions:
            if owner.relative.startswith(STD_PREFIX):
                raise RenameError("That's std's, so it can't be renamed.")
            if owner.path.resolve() in released and _is_feature_constant(owner, declaration):
                raise RenameError(
                    f"{declaration.name} is a released feature's constant, which documents store as its type, so it "
                    "can't be renamed (rename its Feature Type Name and its file instead)."
                )
            if declaration.name == new_name:
                raise RenameError(f"It's already called {new_name}.")
            if owner._is_top_level(declaration) and owner.top_level.get(new_name):
                raise RenameError(f"{owner.relative} already declares {new_name}.")
        edits: dict[pathlib.Path, list[tuple[int, int]]] = {}
        for owner, token in self.references(module, offset, True):
            edits.setdefault(owner.path, [])
            if (token.offset, token.end) not in edits[owner.path]:
                edits[owner.path].append((token.offset, token.end))
        for spans in edits.values():
            spans.sort()
        return edits

    def references_to_name(self, name: str) -> list[tuple[Module, Declaration, list[tuple[Module, Token]]]]:
        """Every top-level declaration called name, with its references."""
        return [
            (module, declaration, self._references_to(module, declaration, False))
            for module in self.modules()
            for declaration in module.top_level.get(name, [])
        ]

    def std_references_to_name(self, name: str) -> list[tuple[Module, Declaration, list[tuple[Module, Token]]]]:
        """Every top-level declaration in the copy of std called name, with where the project uses it."""
        library = stdlib()
        std_modules = dict.fromkeys(
            symbol.module for symbol in library.lookup(name) if symbol.module and symbol.kind != "enumMember"
        )
        results = []
        for std_module in std_modules:
            owner = self.std_module(std_module)
            for declaration in owner.top_level.get(name, []) if owner else []:
                results.append((owner, declaration, self._std_uses([(owner, declaration)])))
        return results

    def _references_to(
        self, owner: Module, declaration: Declaration, include_declaration: bool
    ) -> list[tuple[Module, Token]]:
        results = [
            (owner, reference.token)
            for reference in owner.index.references_by_key.get(declaration.key, [])
            if include_declaration or reference.token.offset != declaration.token.offset
        ]
        if declaration.kind == "enumMember":
            exported = declaration.parent is not None and declaration.parent in owner.exports
        else:
            exported = declaration.name in owner.exports and any(
                d is declaration for d in owner.exports[declaration.name]
            )
        if not exported:
            return results
        for other in self.modules():
            if other is owner:
                continue
            providers, _ = self.providers(other)
            if declaration.kind == "enumMember":
                visible = any(
                    provider.module is owner
                    for provider in providers.get(declaration.parent or "", [])
                )
                if not visible:
                    continue
                for token in other.index.tokens:
                    previous = other.index.previous_token(token)
                    parent = other.index.previous_token(previous) if previous else None
                    if (
                        token.value == declaration.name
                        and previous is not None
                        and previous.value in (".", "?.")
                        and parent is not None
                        and parent.value == declaration.parent
                    ):
                        results.append((other, token))
                continue
            if not any(
                provider.declaration is declaration
                for provider in providers.get(declaration.name, [])
            ):
                continue
            for token in other.index.tokens:
                if token.value != declaration.name or not _is_reference(other, token):
                    continue
                local = other.index.declaration_for_token(token)
                if local is None or local.kind in TOP_LEVEL_KINDS:
                    # A top-level declaration of the same name may be another overload
                    results.append((other, token))
        return results

    # Usage

    def usages(self, modules: Iterable[Module] | None = None) -> list[Usage]:
        """How each top-level declaration (other than features and operators) in modules is used.

        A name in a string (such as `"Editing Logic Function" : "myEditLogic"`) counts as a use.
        """
        strings = {
            token.value[1:-1]
            for module in self.modules()
            for token in module.index.tokens
            if token.kind == "string"
        }
        usages = []
        for module in modules if modules is not None else self.modules():
            for name, declarations in module.top_level.items():
                for declaration in declarations:
                    if declaration.kind in ("feature", "operator"):
                        continue
                    references = self._references_to(module, declaration, False)
                    usages.append(
                        Usage(
                            module,
                            declaration,
                            any(d is declaration for d in module.exports.get(name, [])),
                            sum(1 for owner, _ in references if owner is module),
                            sorted(
                                {owner.path: owner for owner, _ in references if owner is not module}.values(),
                                key=lambda owner: owner.relative,
                            ),
                            name in strings,
                        )
                    )
        return usages

    # Diagnostics

    def check(self, module: Module) -> list[Problem]:
        """Syntax problems, names which aren't defined anywhere, and unused or unknown imports."""
        problems = [
            Problem(
                module.parsed.line_map.offset(diagnostic.range.start.line, diagnostic.range.start.character),
                module.parsed.line_map.offset(diagnostic.range.end.line, diagnostic.range.end.character),
                "error",
                diagnostic.message,
                "syntax",
            )
            for diagnostic in syntax_diagnostics(module.parsed)
        ]
        providers, sees_std = self.providers(module)
        library = stdlib()
        visible_std = self.visible_std_modules(module)
        used: set[int] = set()  # ids of Imports
        index = module.index
        for token in index.tokens:
            if not _is_reference(module, token):
                continue
            previous = index.previous_token(token)
            if previous is not None and previous.value in (".", "?."):
                continue
            name = token.value
            for provider in providers.get(name, []):
                used.add(id(provider.via))
            if (
                name in providers
                or index.declaration_for_token(token)
                or (sees_std and any(symbol.module is None or symbol.module in visible_std for symbol in library.lookup(name)))
                or built_in_type(name)
                or name in IMPLICIT_NAMES
            ):
                continue
            problems.append(
                Problem(
                    token.offset,
                    token.end,
                    "error",
                    f"{name} isn't defined in this file or anything it imports.",
                    "undefined",
                )
            )

        problems.extend(self._bare_key_problems(module, providers))
        problems.extend(_duplicate_symbol_problems(module, providers))
        problems.extend(_duplicate_overload_problems(module, providers))
        problems.extend(_boolean_comparison_problems(module))
        problems.extend(_bound_default_problems(module))
        problems.extend(_small_constant_problems(module))
        problems.extend(_keyword_key_problems(module))
        problems.extend(_feature_annotation_problems(module))
        problems.extend(_unused_variable_problems(module))
        problems.extend(_function_value_problems(module, providers))
        problems.extend(_std_arity_problems(module, providers))
        problems.extend(_redeclared_problems(module))
        problems.extend(_id_order_problems(module))
        problems.extend(_annotation_ascii_problems(module))
        problems.extend(_precondition_problems(module, providers))
        problems.extend(self._parameter_enum_problems(module, providers))
        problems.extend(self._precondition_predicate_problems(module, providers))
        problems.extend(self._duplicate_parameter_problems(module))
        problems.extend(self._editing_logic_key_problems(module))
        problems.extend(self._set_by_problems(module))
        problems.extend(self._support_annotation_problems(module))
        problems.extend(self._vendor_order_problems(module))
        problems.extend(self._button_problems(module))
        problems.extend(self._unknown_key_problems(module))
        problems.extend(self._horizontal_enum_problems(module))
        problems.extend(self._parameter_order_problems(module))
        problems.extend(_annotation_key_problems(module))
        problems.extend(self._array_group_problems(module))
        problems.extend(self._tolerant_parameter_problems(module))
        problems.extend(self._nested_predicate_problems(module, providers))
        problems.extend(_parameter_field_problems(module, self._precondition_predicates()))
        for usage in self.usages([module]):
            if not usage.exported and usage.unused:
                token = usage.declaration.token
                problems.append(
                    Problem(
                        token.offset,
                        token.end,
                        "warning",
                        f"{token.value} isn't used anywhere.",
                        "unused",
                        unnecessary=True,
                    )
                )

        known_ids = self.element_ids()
        for imported in module.imports:
            if imported.exported and imported.path == COMMON_STD and not imported.namespace:
                problems.append(
                    Problem(
                        imported.start,
                        imported.end,
                        "error",
                        "Don't export common.fs: everything importing this file would see all of std through it. "
                        "To export a std enum a parameter uses, export import just the std module declaring it.",
                        "exported-common",
                    )
                )
            if imported.namespace:
                if not (
                    imported.is_std
                    or imported.element_id
                    or imported.other_document
                    or (self.code_dir / imported.path).is_file()
                ):
                    # An image (or a studio) imported by path, which `fs push` uploads and resolves
                    problems.append(
                        Problem(
                            imported.token.offset,
                            imported.token.end,
                            "error",
                            f"{imported.path} doesn't exist in the code folder.",
                            "unknown-import",
                        )
                    )
                if not imported.exported and not any(
                    token.value == imported.namespace
                    and token.offset >= imported.end
                    for token in index.tokens
                ):
                    problems.append(_unused(imported, imported.namespace))
                continue
            if imported.is_std:
                if imported.path != COMMON_STD and not imported.exported and not self._uses_std_import(module, providers, imported):
                    problems.append(_unused(imported, imported.path))
                continue
            if not (imported.element_id or imported.code_path):
                continue
            target = self.resolve(imported)
            if target is None and imported.code_path:
                problems.append(
                    Problem(
                        imported.token.offset,
                        imported.token.end,
                        "error",
                        f"{imported.code_path} doesn't exist in the code folder.",
                        "unknown-import",
                    )
                )
                continue
            if target is None:
                if known_ids:
                    problems.append(
                        Problem(
                            imported.token.offset,
                            imported.token.end,
                            "error",
                            f"No Feature Studio with element id {imported.element_id} is synced; "
                            "it may have been deleted (see `fs status`).",
                            "unknown-import",
                        )
                    )
                continue
            if imported.exported or id(imported) in used:
                continue
            exported, _ = self.exported_names(target)
            if not exported or any(
                declaration.kind == "operator"
                for declarations in exported.values()
                for _, declaration in declarations
            ):
                # Operators are used without naming them
                continue
            problems.append(_unused(imported, target.relative))
        problems = [problem for problem in problems if not _is_ignored(module, problem)]
        return sorted(problems, key=lambda problem: problem.start)


    def _std_import_modules(self, imported: Import) -> set[str]:
        """The std modules an import of std makes visible: its own, and those it exports."""
        name = imported.path.rsplit("/", 1)[-1]
        target = self.std_module(name)
        return {name} | (self.exported_std_modules(target) if target is not None else set())

    def _uses_std_import(self, module: Module, providers: dict[str, list[Provider]], imported: Import) -> bool:
        """Whether the module uses something only `imported` (an import of std, like `onshape/std/modifyFillet.fs`)
        makes visible: declared in it, or in a module it exports, and not visible through the module's other std
        imports (`common.fs`, say)."""
        mine = self._std_import_modules(imported)
        others: set[str] = set()
        for other in module.imports:
            if other is not imported and other.is_std and not other.namespace:
                others |= self._std_import_modules(other)
        library = stdlib()
        index = module.index
        for token in index.tokens:
            if not _is_reference(module, token) or token.value in providers or index.declaration_for_token(token):
                continue
            previous = index.previous_token(token)
            if previous is not None and previous.value in (".", "?."):
                continue
            modules = {symbol.module for symbol in library.lookup(token.value) if symbol.module}
            if modules & mine and not modules & others:
                return True
        return False

    def _parameter_enum_problems(
        self, module: Module, providers: dict[str, list[Provider]]
    ) -> list[Problem]:
        """Enums used as a feature's parameter types which its file doesn't export.

        Onshape requires them to be exported by the feature's file: declared there with `export`, or re-exported
        with `export import` (of the project file, or the std module, declaring it).
        """
        exported, _ = self.exported_names(module)
        exported_std: set[str] | None = None
        library = stdlib()
        problems = []
        for node in module.parsed.nodes:
            if node.type != "PreconditionBlock":
                continue
            feature = module.index.enclosing(node.token, frozenset(["FeatureDeclaration"]))
            if feature is None:
                continue
            for name, report_at in self._parameter_types(module, node.start, node.end, set()):
                if not self._is_project_enum(module, name, providers):
                    std_modules = [symbol.module for symbol in library.lookup(name) if symbol.kind == "enum"]
                    if not std_modules or None in std_modules:
                        continue
                    if exported_std is None:
                        exported_std = self.exported_std_modules(module)
                    if any(std_module in exported_std for std_module in std_modules):
                        continue
                    problems.append(
                        Problem(
                            report_at.offset,
                            report_at.end,
                            "error",
                            f"{name} is a parameter type of {feature.name}, so this file must export it: export import "
                            f'"{STD_PREFIX}{std_modules[0]}", which declares it (not common.fs, which would export all '
                            "of std).",
                            "unexported-parameter-enum",
                        )
                    )
                    continue
                if any(d.kind == "enum" for _, d in exported.get(name, [])):
                    continue
                problems.append(
                    Problem(
                        report_at.offset,
                        report_at.end,
                        "error",
                        f"{name} is a parameter type of {feature.name}, so this file must export it "
                        f"(declare it with export, or export import the file declaring it).",
                        "unexported-parameter-enum",
                    )
                )
        return _dedupe_problems(problems)

    def _parameter_types(
        self, module: Module, start: int, end: int, seen: set[tuple[pathlib.Path, int]]
    ) -> list[tuple[str, Token]]:
        """The types after `x.y is` in a region, and in the predicates it calls (reported at the call)."""
        tokens = module.index.tokens
        found: list[tuple[str, Token]] = []
        providers, _ = self.providers(module)
        for position, token in enumerate(tokens):
            if not start <= token.offset < end:
                continue
            following = tokens[position + 1] if position + 1 < len(tokens) else None
            if (
                token.value == "is"
                and position >= 2
                and tokens[position - 2].value == "."
                and following is not None
                and following.kind == "identifier"
            ):
                found.append((following.value, following))
            elif token.kind == "identifier" and following is not None and following.value == "(":
                targets = [
                    (module, d)
                    for d in [module.index.declaration_for_token(token)]
                    if d is not None and d.kind == "predicate"
                ] or [
                    (provider.module, provider.declaration)
                    for provider in providers.get(token.value, [])
                    if provider.declaration.kind == "predicate"
                ]
                for owner, declaration in targets:
                    key = (owner.path, declaration.token.offset)
                    if key in seen:
                        continue
                    seen.add(key)
                    body = next(
                        (
                            n
                            for n in owner.parsed.nodes
                            if n.type == "PredicateDeclaration" and n.start <= declaration.token.offset < n.end
                        ),
                        None,
                    )
                    if body is not None:
                        found.extend(
                            (name, token)
                            for name, _ in self._parameter_types(owner, body.start, body.end, seen)
                        )
        return found

    def _precondition_predicate_problems(
        self, module: Module, providers: dict[str, list[Provider]]
    ) -> list[Problem]:
        """Predicates a feature's precondition uses (directly or through other predicates) which its file can't see.

        Onshape inlines every predicate a precondition calls, looking each one up from the feature's file. A
        predicate another file declares without exporting it (or which isn't exported to the feature's file)
        makes Onshape's precondition analysis fail, so it can't show the feature's parameters.
        """
        problems = []
        for node in module.parsed.nodes:
            if node.type != "PreconditionBlock":
                continue
            feature = module.index.enclosing(
                node.token, frozenset(["FeatureDeclaration"])
            )
            if feature is None:
                continue
            for owner, declaration, report_at in self._called_predicates(
                module, node.start, node.end, set()
            ):
                if owner.path == module.path or declaration.name in providers:
                    continue
                problems.append(
                    Problem(
                        report_at.offset,
                        report_at.end,
                        "error",
                        f"{feature.name}'s precondition uses the predicate {declaration.name}, which "
                        f"{owner.path.name} doesn't export to this file, so Onshape can't analyze the precondition. "
                        f"Export it.",
                        "unexported-predicate",
                    )
                )
        return _dedupe_problems(problems)

    def _called_predicates(
        self, module: Module, start: int, end: int, seen: set[tuple[pathlib.Path, int]]
    ) -> list[tuple[Module, Declaration, Token]]:
        """The project predicates called in a region and, transitively, by them.

        Each is returned with the module declaring it, and the call in the original region it's reached through.
        """
        tokens = module.index.tokens
        providers, _ = self.providers(module)
        found: list[tuple[Module, Declaration, Token]] = []
        for position, token in enumerate(tokens):
            if not start <= token.offset < end or token.kind != "identifier":
                continue
            following = tokens[position + 1] if position + 1 < len(tokens) else None
            if following is None or following.value != "(":
                continue
            local = module.index.declaration_for_token(token)
            targets = (
                [(module, local)]
                if local is not None and local.kind == "predicate"
                else [
                    (provider.module, provider.declaration)
                    for provider in providers.get(token.value, [])
                    if provider.declaration.kind == "predicate"
                ]
            )
            if not targets and not stdlib().lookup(token.value):
                # Not visible here: find it anywhere in the project
                targets = [
                    (other, declaration)
                    for other in self.modules()
                    for declaration in other.index.declarations_by_name.get(
                        token.value, []
                    )
                    if declaration.kind == "predicate"
                    and declaration.scope_start == other.parsed.start
                ]
            for owner, declaration in targets[:1]:
                key = (owner.path, declaration.token.offset)
                if key in seen:
                    continue
                seen.add(key)
                found.append((owner, declaration, token))
                body = next(
                    (
                        n
                        for n in owner.parsed.nodes
                        if n.type == "PredicateDeclaration"
                        and n.start <= declaration.token.offset < n.end
                    ),
                    None,
                )
                if body is not None:
                    found.extend(
                        (inner_owner, inner, token)
                        for inner_owner, inner, _ in self._called_predicates(
                            owner, body.start, body.end, seen
                        )
                    )
        return found

    def _duplicate_parameter_problems(self, module: Module) -> list[Problem]:
        """Parameters a feature's precondition declares more than once, directly or through predicates.

        Onshape rejects these ("Duplicate feature parameter"), even when they're in different branches of an if, and
        array parameters' items' parameters share the same names: an item's parameter can't be named like any other
        parameter in the precondition either.
        """
        problems = []
        for node in module.parsed.nodes:
            if node.type != "PreconditionBlock":
                continue
            feature = module.index.enclosing(node.token, frozenset(["FeatureDeclaration"]))
            if feature is None:
                continue
            declared = self._declared_parameters(module, node.start, node.end, "definition", frozenset())
            for item, start, end in _array_item_loops(module.index.tokens, node.start, node.end):
                declared.extend(self._declared_parameters(module, start, end, item, frozenset()))
            declared.sort(key=lambda parameter: parameter[1].offset)
            first: dict[str, Token] = {}
            for name, report_at, _ in declared:
                if name not in first:
                    first[name] = report_at
                    continue
                line = module.position(first[name].offset)[0] + 1
                problems.append(
                    Problem(
                        report_at.offset,
                        report_at.end,
                        "error",
                        f"Duplicate feature parameter {name}: {feature.name}'s precondition already declares it "
                        f"(line {line}). Onshape rejects this even in different branches of an if.",
                        "duplicate-parameter",
                    )
                )
        return _dedupe_problems(problems)

    def _editing_logic_key_problems(self, module: Module) -> list[Problem]:
        """Keys a feature's editing logic or manipulator change function sets on the definition it returns which the
        feature's precondition doesn't declare.

        Onshape rejects such a result ("Editing logic result: Unknown parameter unitSystem") and applies none of it.
        The function is followed into the project functions it passes the definition to and takes it back from
        (`definition = withShaft(definition);`, or `return f(definition);`). A key set to `undefined` anywhere along
        the way counts as removed. Keys built from strings (`definition[end ~ "HoleDiameter"]`) need a declared
        parameter ending as they do; other computed keys aren't checked.
        """
        problems = []
        for feature in module.parsed.nodes:
            if feature.type != "FeatureDeclaration" or _feature_precondition(module, feature) is None:
                continue
            declared = {parameter.name for parameter in self.feature_parameters(module, feature)}
            # By the annotation string naming the function
            writes: dict[int, tuple[Token, list[tuple[str, bool, Module, Token, str]], set[str]]] = {}
            for _, token, owner, declaration, map_name in self._feature_functions(module, feature):
                _, sets, removed = writes.setdefault(token.offset, (token, [], set()))
                self._definition_writes(owner, declaration, map_name, sets, removed, set())
            for token, sets, removed in writes.values():
                name = token.value[1:-1]
                for key, is_suffix, owner, at, function in sets:
                    if is_suffix:
                        if any(parameter.endswith(key) for parameter in declared):
                            continue
                        what = f'a key ending "{key}"'
                    elif key in declared or key in removed:
                        continue
                    else:
                        what = key
                    where = "" if function == name else f" (in {function})"
                    message = (
                        f"{name} sets {what}{where}, which {feature.name}'s precondition doesn't declare: Onshape "
                        'rejects the result ("Unknown parameter") and applies none of it. Set it to undefined before '
                        "returning, or keep it out of the definition."
                    )
                    report = at if owner is module else token
                    problems.append(Problem(report.offset, report.end, "error", message, "unknown-parameter"))
        return _dedupe_problems(problems)

    def _vendor_order_problems(self, module: Module) -> list[Problem]:
        """A part's vendor is the first thing asked of it, as it's the first level of its lookup tables and its Part
        Studios' configurations: a feature's `vendor` is the first parameter its dialog shows after its top level
        options, and a `<part>Vendor`
        (`screwVendor`) the first of its part's (`screwHead`, `screwLength`)."""
        problems = []
        for feature in module.parsed.nodes:
            if feature.type != "FeatureDeclaration" or _feature_precondition(module, feature) is None:
                continue
            # Its top level options, horizontal enums, come before it
            shown = [p for p in self.feature_parameters(module, feature) if p.kind == "shown"]
            for index, parameter in enumerate(shown):
                if parameter.module is not module:
                    continue
                if parameter.name == "vendor":
                    before = shown[:index]
                elif parameter.name.endswith("Vendor"):
                    prefix = parameter.name[: -len("Vendor")]
                    before = [p for p in shown[:index] if p.name.startswith(prefix)]
                else:
                    continue
                if before:
                    problems.append(
                        Problem(
                            parameter.token.offset,
                            parameter.token.end,
                            "error",
                            f"Vendor goes first, before {before[0].label or before[0].name}.",
                            "vendor-order",
                        )
                    )
        return problems

    def _support_annotation_problems(self, module: Module) -> list[Problem]:
        """`"Auto Assembly"` and `"Simplification"`, our own keys in a feature's annotation, which `fs release` writes
        into FRCDesignApp's manifest: each is `true` or `false`, only in a feature's annotation, and true exactly when
        the feature does it: declares parts (`declarePart` is called in its file or a project file it imports), or
        follows Simplified (its precondition declares `allowSimplification`, `simplificationPredicate`'s)."""
        problems = []
        feature_annotations = []
        for feature in module.parsed.nodes:
            if feature.type != "FeatureDeclaration":
                continue
            annotation = _feature_annotation(module, feature)
            if annotation is None:
                continue
            feature_annotations.append(annotation)
            values: dict[str, Token] = {}
            name_token = None
            for token in module.index.tokens:
                if not annotation.start <= token.offset < annotation.end or token.kind != "string":
                    continue
                key = token.value.strip('"')
                following = module.index.next_token(token)
                if following is None or following.value != ":":
                    continue
                if key == "Feature Type Name":
                    name_token = token
                elif key in SUPPORT_ANNOTATION_KEYS:
                    value = module.index.next_token(following)
                    if value is None or value.value not in ("true", "false"):
                        problems.append(
                            Problem(token.offset, token.end, "error", f'"{key}" must be true or false.', "support-annotation")
                        )
                        continue
                    values[key] = value
            if name_token is None:
                continue
            does = {
                "Auto Assembly": self._declares_parts(module),
                "Simplification": any(
                    parameter.name == "allowSimplification" for parameter in self.feature_parameters(module, feature)
                ),
            }
            for key, (lacks, has) in SUPPORT_ANNOTATION_KEYS.items():
                value = values.get(key)
                said = value is not None and value.value == "true"
                if said and not does[key]:
                    problems.append(
                        Problem(
                            value.offset,
                            value.end,
                            "error",
                            f'The feature says "{key}" : true, but it {lacks}.',
                            "support-annotation",
                        )
                    )
                elif does[key] and not said:
                    problems.append(
                        Problem(
                            name_token.offset,
                            name_token.end,
                            "error",
                            f'The feature {has}, so its annotation needs "{key}" : true, for FRCDesignApp to show '
                            "it.",
                            "support-annotation",
                        )
                    )
        for token in module.index.tokens:
            if token.kind != "string" or token.value.strip('"') not in SUPPORT_ANNOTATION_KEYS:
                continue
            following = module.index.next_token(token)
            if following is None or following.value != ":":
                continue
            in_annotation = any(
                node.type == "AnnotationMap" and node.start <= token.offset < node.end for node in module.parsed.nodes
            )
            if in_annotation and not any(a.start <= token.offset < a.end for a in feature_annotations):
                problems.append(
                    Problem(
                        token.offset,
                        token.end,
                        "error",
                        f'{token.value} belongs in a feature\'s annotation, before its defineFeature.',
                        "support-annotation",
                    )
                )
        return problems

    def _declares_parts(self, module: Module) -> bool:
        """Whether `declarePart` is called in the module or a project module it imports, directly or not."""
        seen: set[int] = set()
        pending = [module]
        while pending:
            current = pending.pop()
            if id(current) in seen:
                continue
            seen.add(id(current))
            tokens = current.index.tokens
            for index, token in enumerate(tokens):
                if (
                    token.value == DECLARE_PART
                    and token.kind != "string"
                    and index + 1 < len(tokens)
                    and tokens[index + 1].value == "("
                    and (index == 0 or tokens[index - 1].value != "function")
                ):
                    return True
            for imported in current.imports:
                if imported.is_std:
                    continue
                resolved = self.resolve(imported)
                if resolved is not None:
                    pending.append(resolved)
        return False

    def _set_by_problems(self, module: Module) -> list[Problem]:
        """Hidden parameters set by editing logic from a function of the definition, which their annotations name
        (`"Set By" : "isNoTopHolesFrame"`), so the tools (`fs ui`, `fs audit`, the preview) can work out their values
        as editing logic would. The function must take the definition (`(definition is map)`) and return the
        parameter's type; the parameter must be hidden (editing logic overwrites it); and the feature's editing logic
        must run on every change (declare `isCreating`) and set it from the function first thing, before anything
        can return (`definition.x = f(definition);`), which `fs check --fix` adds (code "set-by-missing").
        """
        problems = []
        for feature in module.parsed.nodes:
            if feature.type != "FeatureDeclaration" or _feature_precondition(module, feature) is None:
                continue
            parameters = [p for p in self.feature_parameters(module, feature) if p.set_by is not None]
            if not parameters:
                continue
            fallback = module.index.token_index_by_offset.get(feature.start)
            feature_token = next(
                (token for token in module.index.tokens if token.offset >= feature.start and token.value == feature.name),
                module.index.tokens[fallback] if fallback is not None else module.index.tokens[0],
            )
            editing = [found for found in self._feature_functions(module, feature) if found[0] == "Editing Logic Function"]
            for parameter in parameters:
                assert parameter.set_by is not None
                at = parameter.set_by if parameter.module is module else feature_token
                function = parameter.set_by.value[1:-1]

                def problem(message: str, severity: Severity = "error", code: str = "set-by", start=at) -> None:
                    problems.append(Problem(start.offset, start.end, severity, message, code))

                providers, _ = self.providers(parameter.module)
                targets = [
                    (parameter.module, declaration)
                    for declaration in parameter.module.top_level.get(function, [])
                    if declaration.kind == "function"
                ] + [
                    (provider.module, provider.declaration)
                    for provider in providers.get(function, [])
                    if provider.declaration.kind == "function"
                ]
                if not targets:
                    problem(f"{parameter.name} is set by {function}, which isn't a function this file sees.")
                    continue
                owner, declaration = targets[0]
                if _parameter_types(owner, declaration) != ("map",):
                    problem(f"{function} must take just the definition, (definition is map), to set {parameter.name}.")
                expected = parameter.type if parameter.declaration.endswith(f" is {parameter.type}") else None
                returned = _return_type(owner, declaration)
                if expected and returned != expected:
                    problem(f"{function} must return {expected}, {parameter.name}'s type" + (f", not {returned}." if returned else "."))
                if parameter.kind != "hidden":
                    problem(
                        f"{parameter.name} is set by {function}, so hide it (\"UIHint\" : [\"ALWAYS_HIDDEN\"]): editing "
                        "logic overwrites what's chosen.",
                        "warning",
                    )
                if not editing:
                    problem(f"{parameter.name} is set by {function}, but {feature.name} has no editing logic to set it.")
                    continue
                _, name_token, logic_module, logic, map_name = editing[0]
                logic_at = logic.token if logic_module is module else name_token
                if "boolean" not in _parameter_types(logic_module, logic):
                    problem(
                        f"{logic.name} must declare isCreating (isCreating is boolean) to run on every change and set "
                        f"{parameter.name}: without it, editing logic only runs when the feature's created.",
                        start=logic_at,
                    )
                body = _function_body(logic_module, logic)
                if body is None or not _sets_first(logic_module.index.tokens, body, map_name, parameter.name, function):
                    statement = f"{map_name}.{parameter.name} = {function}({map_name});"
                    problem(
                        f"{logic.name} must set {parameter.name} first thing, before anything returns: {statement}",
                        code="set-by-missing",
                        start=logic_at,
                    )
        return _dedupe_problems(problems)

    def _button_problems(self, module: Module) -> list[Problem]:
        """A feature's buttons (`isButton`) and the clicks its editing logic checks for (`clickedButton == "x"`, in
        it or the project functions it passes clickedButton to): a click it checks for which isn't one of its buttons
        (a misspelled or renamed button, which never matches), a button it never checks for (clicking it does
        nothing), and reads or sets of a button on the definition (`definition.x`), anywhere the definition reaches:
        std's `isButton` is `value is undefined`, so a button has no value while the feature runs.
        """
        problems = []
        tokens = module.index.tokens
        for feature in module.parsed.nodes:
            if feature.type != "FeatureDeclaration" or _feature_precondition(module, feature) is None:
                continue
            buttons = {p.name: p for p in self.feature_parameters(module, feature) if p.type == "button"}
            editing = [found for found in self._feature_functions(module, feature) if found[0] == "Editing Logic Function"]
            clicks: list[tuple[Module, Token]] = []
            logic_name = None
            if editing:
                _, name_token, logic_module, logic, _ = editing[0]
                logic_name = logic.name
                node = _function_node(logic_module, logic)
                names = _parameter_names(logic_module, node) if node is not None else []
                types = _parameter_types(logic_module, logic)
                clicked = next((name for name, kind in zip(names, types) if kind == "string"), None)
                if clicked is not None:
                    self._clicks(logic_module, logic, clicked, clicks, set())
            for owner, token in clicks:
                name = token.value[1:-1]
                if name in buttons:
                    continue
                close = difflib.get_close_matches(name, sorted(buttons), n=1)
                hint = f' Did you mean "{close[0]}"?' if close else ""
                at = token if owner is module else name_token
                problems.append(
                    Problem(
                        at.offset,
                        at.end,
                        "error",
                        f"{name} isn't a button of {feature.name}, so clickedButton is never \"{name}\".{hint}",
                        "button",
                    )
                )
            checked = {token.value[1:-1] for _, token in clicks}
            for name, button in buttons.items():
                if name in checked or button.module is not module:
                    continue
                what = f"{logic_name} never checks for it (clickedButton == \"{name}\")" if logic_name else (
                    f"{feature.name} has no editing logic to check for it"
                )
                problems.append(
                    Problem(button.token.offset, button.token.end, "warning", f"Clicking {name} does nothing: {what}.", "button")
                )
            if not buttons:
                continue
            # Buttons read or set where the definition reaches, in this file
            self._refresh_reach_cache()
            for owner, node, map_name in [(module, feature, "definition"), *self._functions_reached(module, feature)]:
                if owner is not module:
                    continue
                first = bisect.bisect_left(tokens, node.start, key=lambda token: token.offset)
                for index in range(first, len(tokens) - 2):
                    token = tokens[index]
                    if token.offset >= node.end:
                        break
                    if token.value != map_name or tokens[index + 1].value not in (".", "?.") or tokens[index + 2].value not in buttons:
                        continue
                    if index and tokens[index - 1].value in (".", "?."):
                        continue  # Someone else's member
                    if index >= 2 and tokens[index - 1].value == "(" and tokens[index - 2].value == "isButton":
                        continue  # Its declaration
                    key = tokens[index + 2]
                    problems.append(
                        Problem(
                            key.offset,
                            key.end,
                            "error",
                            f"{key.value} is a button, which has no value while the feature runs (std's isButton is "
                            "`value is undefined`): editing logic gets a click as clickedButton.",
                            "button-value",
                        )
                    )
        return _dedupe_problems(problems)

    def _clicks(
        self,
        module: Module,
        declaration: Declaration,
        clicked: str,
        clicks: list[tuple[Module, Token]],
        seen: set[tuple[pathlib.Path, int, str]],
    ) -> None:
        """The strings a function compares `clicked` (its clickedButton) with, into `clicks`, following the project
        functions it passes it to."""
        node = _function_node(module, declaration)
        key = (module.path, declaration.token.offset, clicked)
        if node is None or key in seen:
            return
        seen.add(key)
        tokens = module.index.tokens
        providers, _ = self.providers(module)
        first = bisect.bisect_left(tokens, node.start, key=lambda token: token.offset)
        for index in range(first, len(tokens)):
            token = tokens[index]
            if token.offset >= node.end:
                break
            if token.value != clicked or token.kind != "identifier":
                continue
            following = tokens[index + 2] if index + 2 < len(tokens) else None
            previous = tokens[index - 2] if index >= 2 else None
            if index + 1 < len(tokens) and tokens[index + 1].value in ("==", "!=") and following and following.kind == "string":
                clicks.append((module, following))
            elif tokens[index - 1].value in ("==", "!=") and previous and previous.kind == "string":
                clicks.append((module, previous))
        for index in range(first, len(tokens)):
            token = tokens[index]
            if token.offset >= node.end:
                break
            if token.kind != "identifier" or index + 1 >= len(tokens) or tokens[index + 1].value != "(":
                continue
            arguments = _call_arguments(tokens, index + 1)
            at = next((i for i, argument in enumerate(arguments) if [t.value for t in argument] == [clicked]), None)
            if at is None:
                continue
            for owner, target in self._function_targets(module, token, providers):
                inner = _function_node(owner, target)
                names = _parameter_names(owner, inner) if inner is not None else []
                if at < len(names):
                    self._clicks(owner, target, names[at], clicks, seen)

    def set_by_insertion(self, module: Module, problem: Problem) -> tuple[int, str] | None:
        """Where `fs check --fix` puts the statement a "set-by-missing" problem asks for, and its text: first in the
        editing logic's body (when it's in module)."""
        match = re.search(r": (\w+)\.(\w+) = (\w+)\(\w+\);$", problem.message)
        declaration = next(
            (d for d in module.index.declarations if d.token.offset == problem.start and d.kind == "function"), None
        )
        if match is None or declaration is None:
            return None
        body = _function_body(module, declaration)
        if body is None:
            return None
        tokens = module.index.tokens
        brace = tokens[body[0]]
        source = module.parsed.source
        following = tokens[body[0] + 1] if body[0] + 1 < len(tokens) else None
        line_start = source.rfind("\n", 0, following.offset) + 1 if following is not None else brace.end
        indent = source[line_start : following.offset] if following is not None else ""
        if following is None or indent.strip():
            indent = "    "
        return brace.end, f"\n{indent}{match.group(1)}.{match.group(2)} = {match.group(3)}({match.group(1)});"

    def _definition_writes(
        self,
        module: Module,
        declaration: Declaration,
        map_name: str,
        sets: list[tuple[str, bool, Module, Token, str]],
        removed: set[str],
        seen: set[tuple[pathlib.Path, int, str]],
    ) -> None:
        """The keys a function sets on map_name (one of its parameters) and passes back, into `sets` as (key, whether
        it's a suffix, module, token, function), and those it sets to undefined, into `removed`; following the project
        functions it passes map_name to and takes it back from (see `_editing_logic_key_problems`)."""
        key = (module.path, declaration.token.offset, map_name)
        node = _function_node(module, declaration)
        if key in seen or node is None:
            return
        seen.add(key)
        tokens = module.index.tokens
        providers, _ = self.providers(module)

        def value(index: int) -> str | None:
            return tokens[index].value if 0 <= index < len(tokens) else None

        def assigned_undefined(index: int) -> bool:
            return value(index) == "=" and value(index + 1) == "undefined" and value(index + 2) == ";"

        for index, token in enumerate(tokens):
            if not node.start <= token.offset < node.end or token.value != map_name or token.kind != "identifier":
                continue
            if value(index - 1) in (".", "?."):
                continue  # Someone else's member
            if value(index + 1) == "." and value(index + 3) in ASSIGNMENT_OPERATORS:
                name = tokens[index + 2]
                if assigned_undefined(index + 3):
                    removed.add(name.value)
                else:
                    sets.append((name.value, False, module, name, declaration.name))
            elif value(index + 1) == "[":
                close, depth = index + 1, 0
                for close in range(index + 1, len(tokens)):
                    depth += {"[": 1, "]": -1}.get(tokens[close].value, 0)
                    if depth == 0:
                        break
                if value(close + 1) not in ASSIGNMENT_OPERATORS:
                    continue
                inside = tokens[index + 2 : close]
                if len(inside) == 1 and inside[0].kind == "string":
                    if assigned_undefined(close + 1):
                        removed.add(inside[0].value[1:-1])
                    else:
                        sets.append((inside[0].value[1:-1], False, module, inside[0], declaration.name))
                elif len(inside) >= 2 and inside[-2].value == "~" and inside[-1].kind == "string":
                    sets.append((inside[-1].value[1:-1], True, module, inside[-1], declaration.name))
            elif value(index + 1) == "=" and value(index + 3) == "(":
                # `definition = f(..., definition, ...)`
                self._follow_call(module, tokens, index + 2, map_name, providers, sets, removed, seen)
        # `return f(..., definition, ...)`
        for index, token in enumerate(tokens):
            if node.start <= token.offset < node.end and token.value == "return" and value(index + 2) == "(":
                self._follow_call(module, tokens, index + 1, map_name, providers, sets, removed, seen)

    def _follow_call(
        self,
        module: Module,
        tokens: list[Token],
        call: int,
        map_name: str,
        providers: dict[str, list[Provider]],
        sets: list[tuple[str, bool, Module, Token, str]],
        removed: set[str],
        seen: set[tuple[pathlib.Path, int, str]],
    ) -> None:
        """Follows a call at tokens[call] into the project functions it may be to, for the parameter map_name is
        passed as."""
        arguments = _call_arguments(tokens, call + 1)
        at = next((i for i, argument in enumerate(arguments) if [t.value for t in argument] == [map_name]), None)
        if at is None:
            return
        for owner, declaration in self._function_targets(module, tokens[call], providers):
            node = _function_node(owner, declaration)
            names = _parameter_names(owner, node) if node is not None else []
            if at < len(names):
                self._definition_writes(owner, declaration, names[at], sets, removed, seen)

    def _function_targets(
        self, module: Module, token: Token, providers: dict[str, list[Provider]], kinds: frozenset[str] = frozenset(["function"])
    ) -> list[tuple[Module, Declaration]]:
        """The project functions (or other `kinds`, like predicates) a call in module may be to, every overload, with
        the modules declaring them."""
        local = module.index.declaration_for_token(token)
        if local is not None:
            return [(module, local)] if local.kind in kinds else []
        targets = [
            (module, declaration) for declaration in module.top_level.get(token.value, []) if declaration.kind in kinds
        ]
        return targets + [
            (provider.module, provider.declaration)
            for provider in providers.get(token.value, [])
            if provider.declaration.kind in kinds
        ]

    def feature_parameters(self, module: Module, feature: AstNode) -> list[FeatureParameter]:
        """The parameters a feature's precondition declares, directly or through predicates, in order."""
        precondition = _feature_precondition(module, feature)
        if precondition is None:
            return []
        details: list[FeatureParameter] = []
        self._declared_parameters(module, precondition.start, precondition.end, "definition", frozenset(), details)
        unique: dict[str, FeatureParameter] = {}
        for parameter in details:
            unique.setdefault(parameter.name, parameter)
        return list(unique.values())

    def _feature_functions(self, module: Module, feature: AstNode) -> list[tuple[str, Token, Module, Declaration, str]]:
        """A feature's editing logic and manipulator change functions: (annotation key, the annotation's string, the
        module declaring the function, its declaration, and the name of its definition parameter)."""
        annotation = _feature_annotation(module, feature)
        if annotation is None:
            return []
        found = []
        for token in module.index.tokens:
            if not annotation.start <= token.offset < annotation.end:
                continue
            named = annotation_string(module, token)
            if named is None or named[0] not in FUNCTION_ANNOTATION_KEYS:
                continue
            # Onshape's signatures: (context, id, oldDefinition, definition, ...) and (context, definition, ...)
            position = 3 if named[0] == "Editing Logic Function" else 1
            for owner, declaration in self._annotation_function(module, token):
                node = _function_node(owner, declaration)
                names = _parameter_names(owner, node) if node is not None else []
                if position < len(names):
                    found.append((named[0], token, owner, declaration, names[position]))
        return found

    def features_using(self, module: Module, offset: int) -> list[tuple[Module, AstNode]]:
        """The features whose definition reaches the code at offset: their own declarations (precondition and body),
        their editing logic and manipulator change functions, and the project functions and predicates any of those
        pass their definition to (by its name, as an argument), as far as it's passed on. The features in module are tried first,
        then every feature in the project."""
        here = [(module, node) for node in module.parsed.nodes if node.type == "FeatureDeclaration"]
        self._refresh_reach_cache()
        for owner, feature in here:
            if feature.start <= offset < feature.end:
                return [(owner, feature)]

        def reaching(candidates: list[tuple[Module, AstNode]]) -> list[tuple[Module, AstNode]]:
            return [
                (owner, feature)
                for owner, feature in candidates
                if any(
                    reached is module and node.start <= offset < node.end
                    for reached, node, _ in self._functions_reached(owner, feature)
                )
            ]

        found = reaching(here)
        if found:
            return found
        others = [
            (owner, node)
            for owner in self.modules()
            if owner is not module
            for node in owner.parsed.nodes
            if node.type == "FeatureDeclaration"
        ]
        return reaching(others)

    def _refresh_reach_cache(self) -> None:
        """Forgets the functions features' definitions reach if any module has changed."""
        key = tuple(id(owner) for owner in self.modules())
        if self._reach_cache is None or self._reach_cache[0] != key:
            self._reach_cache = (key, {})
            self._feature_key_cache = {}

    def _functions_reached(self, module: Module, feature: AstNode) -> list[tuple[Module, AstNode, str]]:
        """The FunctionDeclaration and PredicateDeclaration nodes a feature's definition reaches (see
        `features_using`), each with the name of its parameter the definition is."""
        if self._reach_cache is None:
            self._refresh_reach_cache()
        assert self._reach_cache is not None
        cached = self._reach_cache[1].get((module.path, feature.start))
        if cached is not None:
            return cached
        seen: set[tuple[pathlib.Path, int, str]] = set()
        found: list[tuple[Module, AstNode, str]] = []
        self._reach(module, feature.start, feature.end, "definition", seen, found)
        for _, _, owner, declaration, map_name in self._feature_functions(module, feature):
            node = _function_node(owner, declaration)
            if node is not None and (owner.path, node.start, map_name) not in seen:
                seen.add((owner.path, node.start, map_name))
                found.append((owner, node, map_name))
                self._reach(owner, node.start, node.end, map_name, seen, found)
        self._reach_cache[1][(module.path, feature.start)] = found
        return found

    def _reach(
        self,
        module: Module,
        start: int,
        end: int,
        map_name: str,
        seen: set[tuple[pathlib.Path, int, str]],
        found: list[tuple[Module, AstNode, str]],
    ) -> None:
        """Adds to `found` the project functions and predicates a region passes map_name to, and those they pass it
        on to."""
        tokens = module.index.tokens
        providers, _ = self.providers(module)
        first = bisect.bisect_left(tokens, start, key=lambda token: token.offset)
        for position in range(first, len(tokens)):
            token = tokens[position]
            if token.offset >= end:
                break
            if token.kind != "identifier" or position + 1 >= len(tokens) or tokens[position + 1].value != "(":
                continue
            arguments = _call_arguments(tokens, position + 1)
            at = next((i for i, argument in enumerate(arguments) if [t.value for t in argument] == [map_name]), None)
            if at is None:
                continue
            for owner, declaration in self._function_targets(module, token, providers, CALLABLE_KINDS):
                node = _function_node(owner, declaration) or _predicate_node(owner, declaration)
                if node is None:
                    continue
                names = _parameter_names(owner, node)
                if at >= len(names) or (owner.path, node.start, names[at]) in seen:
                    continue
                seen.add((owner.path, node.start, names[at]))
                found.append((owner, node, names[at]))
                self._reach(owner, node.start, node.end, names[at], seen, found)

    def _feature_keys(self, module: Module, feature: AstNode) -> set[str]:
        """The keys a feature's definition can have: the parameters its precondition declares, and every key set on
        it where it reaches (`definition.x = ...`, `definition["x"] = ...`, or a literal map merged into it,
        `definition = mergeMaps(definition, { "x" : ... })`), in any order."""
        self._refresh_reach_cache()
        cache_key = (module.path, feature.start)
        if cache_key in self._feature_key_cache:
            return self._feature_key_cache[cache_key]
        keys = {parameter.name for parameter in self.feature_parameters(module, feature)}
        for owner, node, map_name in [(module, feature, "definition"), *self._functions_reached(module, feature)]:
            tokens = owner.index.tokens
            first = bisect.bisect_left(tokens, node.start, key=lambda token: token.offset)
            for index in range(first, len(tokens)):
                token = tokens[index]
                if token.offset >= node.end:
                    break
                if token.value != map_name or (index and tokens[index - 1].value in (".", "?.")):
                    continue
                following = [t.value for t in tokens[index + 1 : index + 6]]
                if len(following) >= 3 and following[0] == "." and following[2] in ASSIGNMENT_OPERATORS:
                    keys.add(following[1])
                elif len(following) >= 3 and following[0] == "[" and following[2] == "]" and tokens[index + 2].kind == "string":
                    keys.add(following[1][1:-1])
                elif following[:3] == ["=", "mergeMaps", "("]:
                    arguments = _call_arguments(tokens, index + 3)
                    if len(arguments) == 2 and [t.value for t in arguments[0]] == [map_name]:
                        keys.update(
                            entry[0].value[1:-1]
                            for entry in _map_entries(arguments[1])
                            if entry and entry[0].kind == "string"
                        )
        self._feature_key_cache[cache_key] = keys
        return keys

    def _unknown_key_problems(self, module: Module) -> list[Problem]:
        """Reads of a feature's definition (`definition.x`) in code its definition reaches (see `features_using`) of
        keys no feature reaching it has: not a parameter, nor set on it anywhere it reaches (see `_feature_keys`).
        Usually a misspelled or renamed parameter. Optional reads (`definition?.x`) and computed keys aren't checked.
        """
        self._refresh_reach_cache()
        # Each region of module some feature's definition reaches: its node, the definition's name there, and the
        # features reaching it
        regions: dict[tuple[int, str], tuple[AstNode, str, list[tuple[Module, AstNode]]]] = {}
        features = [
            (owner, node) for owner in self.modules() for node in owner.parsed.nodes if node.type == "FeatureDeclaration"
        ]
        for owner, feature in features:
            for reached, node, map_name in [(owner, feature, "definition"), *self._functions_reached(owner, feature)]:
                if reached is module:
                    regions.setdefault((node.start, map_name), (node, map_name, []))[2].append((owner, feature))
        problems = []
        tokens = module.index.tokens
        for node, map_name, reaching in regions.values():
            keys = set().union(*(self._feature_keys(owner, feature) for owner, feature in reaching))
            names = sorted({feature.name or "" for _, feature in reaching})
            first = bisect.bisect_left(tokens, node.start, key=lambda token: token.offset)
            for index in range(first, len(tokens) - 2):
                token = tokens[index]
                if token.offset >= node.end:
                    break
                if token.value != map_name or tokens[index + 1].value != "." or tokens[index + 2].kind != "identifier":
                    continue
                if index and tokens[index - 1].value in (".", "?."):
                    continue  # Someone else's member
                key = tokens[index + 2]
                if key.value in keys:
                    continue
                close = difflib.get_close_matches(key.value, sorted(keys), n=1)
                problems.append(
                    Problem(
                        key.offset,
                        key.end,
                        "warning",
                        f"{key.value} isn't a parameter of {', '.join(names)}, or set on {'its' if len(names) == 1 else 'their'} "
                        f"definition anywhere it reaches" + (f": did you mean {close[0]}?" if close else "."),
                        "unknown-key",
                    )
                )
        return _dedupe_problems(problems)

    def _horizontal_enum_problems(self, module: Module) -> list[Problem]:
        """Horizontal enums (the tabs across a dialog) after other parameters: they go at the top of a feature's
        dialog, before anything else shown (hidden parameters don't count), directly or through predicates (see
        docs/featurescripts/featurescript-style.md)."""
        problems = []
        for node in module.parsed.nodes:
            if node.type != "PreconditionBlock":
                continue
            feature = module.index.enclosing(node.token, frozenset(["FeatureDeclaration"]))
            if feature is None:
                continue
            first_other = None
            for name, report_at, parameter_kind in self._declared_parameters(
                module, node.start, node.end, "definition", frozenset()
            ):
                if parameter_kind == "shown":
                    first_other = first_other or name
                elif parameter_kind == "horizontal" and first_other is not None:
                    problems.append(
                        Problem(
                            report_at.offset,
                            report_at.end,
                            "warning",
                            f"Horizontal enums go at the top of the dialog, before other parameters: move {name} "
                            f"above {first_other}.",
                            "horizontal-enum-order",
                        )
                    )
        problems.extend(self._nested_horizontal_enum_problems(module))
        return _dedupe_problems(problems)

    def _nested_horizontal_enum_problems(self, module: Module) -> list[Problem]:
        """Horizontal enums in groups, or in array parameters' items (in preconditions and predicates)."""
        tokens = module.index.tokens
        source = module.parsed.source
        regions = [node for node in module.parsed.nodes if node.type in ("PreconditionBlock", "PredicateDeclaration")]
        # Groups' and loops' blocks: (start, end) offsets
        nested: list[tuple[int, int, str]] = []
        by_end = {token.end: index for index, token in enumerate(tokens)}
        for node in module.parsed.nodes:
            if node.type == "AnnotationMap" and '"Group Name"' in source[node.start : node.end]:
                after = by_end.get(node.end)
                if after is not None and after + 1 < len(tokens) and tokens[after + 1].value == "{":
                    end = _matching_index(tokens, after + 1)
                    if end is not None:
                        nested.append((tokens[after + 1].offset, tokens[end].end, "groups"))
        for index, token in enumerate(tokens):
            if token.value != "for" or token.kind == "string":
                continue
            if not any(region.start <= token.offset < region.end for region in regions):
                continue
            header_end = _matching_index(tokens, index + 1)
            if header_end is None or header_end + 1 >= len(tokens) or tokens[header_end + 1].value != "{":
                continue
            end = _matching_index(tokens, header_end + 1)
            if end is not None:
                nested.append((tokens[header_end + 1].offset, tokens[end].end, "array parameters' items"))
        problems = []
        for node in module.parsed.nodes:
            if node.type != "AnnotationMap" or "HORIZONTAL_ENUM" not in source[node.start : node.end]:
                continue
            where = next((kind for start, end, kind in nested if start <= node.start < end), None)
            if where is not None:
                problems.append(
                    Problem(
                        node.start,
                        node.end,
                        "warning",
                        f"Horizontal enums go at the top of the dialog, not in {where}.",
                        "horizontal-enum-order",
                    )
                )
        return problems

    def _array_group_problems(self, module: Module) -> list[Problem]:
        """Groups ("Group Name" annotations) in array parameters' items, which Onshape rejects ("Parameter groups not
        permitted inside array parameters"). Only those directly in a precondition's loops are found."""
        problems = []
        tokens = module.index.tokens
        for node in module.parsed.nodes:
            if node.type != "PreconditionBlock":
                continue
            inside = [index for index, token in enumerate(tokens) if node.start <= token.offset < node.end]
            for index in inside:
                if tokens[index].value != "for" or tokens[index].kind == "string":
                    continue
                # The loop's body: the block after its parenthesized header
                after_header = _matching_index(tokens, index + 1)
                if after_header is None or after_header + 1 >= len(tokens) or tokens[after_header + 1].value != "{":
                    continue
                end = _matching_index(tokens, after_header + 1)
                for token in tokens[after_header + 1 : end]:
                    if token.kind == "string" and token.value == '"Group Name"':
                        problems.append(
                            Problem(
                                token.offset,
                                token.end,
                                "error",
                                "Onshape doesn't allow groups in array parameters' items.",
                                "array-group",
                            )
                        )
        return _dedupe_problems(problems)

    def _tolerant_parameter_problems(self, module: Module) -> list[Problem]:
        """Parameters which allow field tolerancing ("UIHint" CAN_BE_TOLERANT), which ours never do (see
        docs/featurescripts/featurescript-style.md): in annotations, and declared by std predicates the file calls (like std's
        extrudeBoundParametersPredicate)."""
        problems = []
        index = module.index
        annotations = [node for node in module.parsed.nodes if node.type == "AnnotationMap"]
        for position, token in enumerate(index.tokens):
            if token.value in ("CAN_BE_TOLERANT", '"CAN_BE_TOLERANT"') and any(
                node.start <= token.offset < node.end for node in annotations
            ):
                problems.append(
                    Problem(
                        token.offset,
                        token.end,
                        "warning",
                        "Don't allow field tolerancing (CAN_BE_TOLERANT): our parameters never do.",
                        "tolerant-parameter",
                    )
                )
                continue
            if (
                token.kind != "identifier"
                or position + 1 >= len(index.tokens)
                or index.tokens[position + 1].value != "("
                or index.declaration_for_token(token) is not None
            ):
                continue
            previous = index.previous_token(token)
            if previous is not None and previous.value in (".", "function", "predicate"):
                continue
            if self._std_tolerant(token.value):
                problems.append(
                    Problem(
                        token.offset,
                        token.end,
                        "warning",
                        f"std's {token.value} declares parameters which allow field tolerancing (CAN_BE_TOLERANT), "
                        "which ours never do. Use a copy without it, like core/stdExtrude.fs's extrudeBoundsPredicate.",
                        "tolerant-parameter",
                    )
                )
        return problems

    def _std_tolerant(self, name: str, seen: frozenset[str] = frozenset()) -> bool:
        """Whether a std predicate declares a parameter which allows field tolerancing, directly or through the std
        predicates it calls. Needs the copy of std's source (`std_dir`)."""
        if name in self._std_tolerant_cache:
            return self._std_tolerant_cache[name]
        result = False
        if self.std_dir is not None and name not in seen:
            for symbol in stdlib().lookup(name):
                if symbol.kind != "predicate" or not symbol.module:
                    continue
                path = self.std_dir / symbol.module
                body = _std_predicate_body(path, name)
                if body is None:
                    continue
                if "CAN_BE_TOLERANT" in body or any(
                    self._std_tolerant(called, seen | {name})
                    for called in set(re.findall(r"\b([A-Za-z_]\w*)\s*\(", body))
                    if called != name and any(s.kind == "predicate" for s in stdlib().lookup(called))
                ):
                    result = True
                    break
        self._std_tolerant_cache[name] = result
        return result

    def _declared_parameters(
        self,
        module: Module,
        start: int,
        end: int,
        map_name: str,
        path: frozenset[tuple[pathlib.Path, int]],
        details: list[FeatureParameter] | None = None,
    ) -> list[tuple[str, Token, str]]:
        """The parameters a region of a precondition declares on map_name, in order, and through the predicates it
        passes map_name to (reported at the call), each with its kind from its annotation: "horizontal" (a horizontal
        enum), "hidden" (ALWAYS_HIDDEN), or "shown". With `details`, each is also added to it as a FeatureParameter.

        A declaration is a statement `map_name.x is Type;` or `isLength(map_name.x, ...);` (see PARAMETER_PREDICATES).
        """
        tokens = module.index.tokens
        providers, _ = self.providers(module)
        found: list[tuple[str, Token, str]] = []
        # Annotation maps by where they end, to find the one just before a declaration
        annotations = {node.end: node for node in module.parsed.nodes if node.type == "AnnotationMap"}

        def kind(position: int) -> str:
            annotation = annotations.get(tokens[position - 1].end) if position else None
            text = module.parsed.source[annotation.start : annotation.end] if annotation is not None else ""
            return "horizontal" if "HORIZONTAL_ENUM" in text else "hidden" if "ALWAYS_HIDDEN" in text else "shown"

        def set_by(position: int) -> Token | None:
            annotation = annotations.get(tokens[position - 1].end) if position else None
            if annotation is None:
                return None
            for index in range(position - 1, -1, -1):
                if tokens[index].offset < annotation.start:
                    break
                if tokens[index].value == '"Set By"' and value(index + 1) == ":" and tokens[index + 2].kind == "string":
                    return tokens[index + 2]
            return None

        def label(position: int) -> str | None:
            annotation = annotations.get(tokens[position - 1].end) if position else None
            if annotation is None:
                return None
            match = re.search(r'"Name"\s*:\s*"((?:[^"\\]|\\.)*)"', module.parsed.source[annotation.start : annotation.end])
            return match.group(1) if match else None

        def value(position: int) -> str | None:
            return tokens[position].value if position < len(tokens) else None

        def add(name: Token, position: int, type: str | None, predicate: str | None = None) -> None:
            found.append((name.value, name, kind(position)))
            if details is not None:
                declaration = (
                    f"{predicate}(definition.{name.value}, ...)" if predicate else f"definition.{name.value} is {type}"
                )
                details.append(
                    FeatureParameter(
                        name.value, type, label(position), kind(position), module, name, declaration, set_by(position)
                    )
                )

        for position, token in enumerate(tokens):
            if not start <= token.offset < end or token.kind != "identifier":
                continue
            if position and tokens[position - 1].value not in (";", "{", "}"):
                continue  # Not the start of a statement
            if token.value == map_name and value(position + 1) == "." and value(position + 3) == "is":
                add(tokens[position + 2], position, value(position + 4))
            elif value(position + 1) != "(":
                continue
            elif token.value in PARAMETER_PREDICATES:
                if value(position + 2) == map_name and value(position + 3) == "." and value(position + 5) in (",", ")"):
                    add(tokens[position + 4], position, PARAMETER_PREDICATES[token.value], token.value)
            else:
                for owner, declaration in self._predicate_targets(module, token, providers)[:1]:
                    key = (owner.path, declaration.token.offset)
                    body = _predicate_node(owner, declaration)
                    if key in path or body is None:
                        continue
                    names = _parameter_names(owner, body)
                    inner = next(
                        (
                            names[index]
                            for index, argument in enumerate(_call_arguments(tokens, position + 1))
                            if index < len(names) and [t.value for t in argument] == [map_name]
                        ),
                        None,
                    )
                    if inner is not None:
                        found.extend(
                            (name, token, parameter_kind)
                            for name, _, parameter_kind in self._declared_parameters(
                                owner, body.start, body.end, inner, path | {key}, details
                            )
                        )
        return found

    def _parameter_order_problems(self, module: Module) -> list[Problem]:
        """Conditions in a feature's precondition which read a parameter it declares after them.

        A precondition's if conditions can only read parameters declared before them (docs/featurescripts/fsdoc/uispec.md: "prior
        boolean and enum parameters"). The precondition is followed in order through the predicates it calls, as
        statements (declaring parameters, with conditions of their own) and in conditions (reading parameters). A read
        is reported in its condition here: at the predicate a condition calls, or the call here which reaches another
        file's predicate.
        """
        problems: list[Problem] = []
        for node in module.parsed.nodes:
            if node.type != "PreconditionBlock":
                continue
            if module.index.enclosing(node.token, frozenset(["FeatureDeclaration"])) is None:
                continue
            declarations = self._declared_parameters(module, node.start, node.end, "definition", frozenset())
            lines = {}
            for name, report_at, _ in declarations:
                lines.setdefault(name, module.position(report_at.offset)[0] + 1)
            self._walk_parameter_order(module, node.start, node.end, "definition", frozenset(), set(), lines, None, problems)
        return _dedupe_problems(problems)

    def _walk_parameter_order(
        self,
        module: Module,
        start: int,
        end: int,
        map_name: str,
        path: frozenset[tuple[pathlib.Path, int]],
        declared: set[str],
        lines: dict[str, int],
        report_at: Token | None,
        problems: list[Problem],
    ) -> None:
        """Walks a region of a precondition (or a predicate it calls, whose definition is `map_name`) in order, adding
        the parameters it declares to `declared`, and reporting reads in its conditions of parameters in `lines` (the
        precondition's, with the line each is first declared on) which aren't declared yet. `report_at` is the call in
        the feature's file to report at, for a predicate in another file."""
        tokens = module.index.tokens
        providers, _ = self.providers(module)

        def value(position: int) -> str | None:
            return tokens[position].value if position < len(tokens) else None

        def called(position: int, inner_map: str) -> tuple[Module, AstNode, str] | None:
            """The predicate called at position with `inner_map` as an argument: its module, body, and its name for it."""
            for owner, declaration in self._predicate_targets(module, tokens[position], providers)[:1]:
                body = _predicate_node(owner, declaration)
                if body is None or (owner.path, declaration.token.offset) in path:
                    return None
                names = _parameter_names(owner, body)
                for index, argument in enumerate(_call_arguments(tokens, position + 1)):
                    if index < len(names) and [t.value for t in argument] == [inner_map]:
                        return owner, body, names[index]
            return None

        def reads(owner: Module, first: int, last: int, inner_map: str) -> list[tuple[Token, str]]:
            """The parameters read in owner's tokens first..last (a condition, or a predicate's body)."""
            owner_tokens = owner.index.tokens
            found = []
            for position in range(first, last):
                token = owner_tokens[position]
                if token.kind != "identifier" or token.value != inner_map:
                    continue
                if position and owner_tokens[position - 1].value in (".", "?."):
                    continue
                if position + 2 < len(owner_tokens) and owner_tokens[position + 1].value == "." and owner_tokens[position + 2].kind == "identifier":
                    found.append((owner_tokens[position + 2], owner_tokens[position + 2].value))
            return found

        def report(token: Token, name: str) -> None:
            if name in declared or name not in lines:
                return
            at = report_at or token
            problems.append(
                Problem(
                    at.offset,
                    at.end,
                    "warning",
                    f"This condition reads {name}, which the precondition declares after it (line {lines[name]}): "
                    f"conditions can only read parameters declared before them. Declare {name} first.",
                    "parameter-order",
                )
            )

        position = 0
        while position < len(tokens):
            token = tokens[position]
            if not start <= token.offset < end or token.kind == "string":
                position += 1
                continue
            if token.value == "if" and value(position + 1) == "(":
                close = _matching_index(tokens, position + 1)
                close = close if close is not None else position + 1
                for read, name in reads(module, position + 1, close, map_name):
                    report(read, name)
                for inner in range(position + 1, close):
                    if tokens[inner].kind == "identifier" and value(inner + 1) == "(":
                        target = called(inner, map_name)
                        if target is not None:
                            owner, body, inner_map = target
                            first = next(i for i, t in enumerate(owner.index.tokens) if t.offset >= body.start)
                            last = next((i for i, t in enumerate(owner.index.tokens) if t.offset >= body.end), len(owner.index.tokens))
                            for read, name in reads(owner, first, last, inner_map):
                                report(tokens[inner], name)
                position = close + 1
                continue
            if token.kind == "identifier" and (not position or value(position - 1) in (";", "{", "}")):
                if token.value == map_name and value(position + 1) == "." and value(position + 3) == "is":
                    declared.add(tokens[position + 2].value)
                elif value(position + 1) == "(" and token.value in PARAMETER_PREDICATES:
                    if value(position + 2) == map_name and value(position + 3) == "." and value(position + 5) in (",", ")"):
                        declared.add(tokens[position + 4].value)
                elif value(position + 1) == "(":
                    target = called(position, map_name)
                    if target is not None:
                        owner, body, inner_map = target
                        declaration = next(
                            d for d in owner.index.declarations if d.kind == "predicate" and body.start <= d.token.offset < body.end
                        )
                        self._walk_parameter_order(
                            owner,
                            body.start,
                            body.end,
                            inner_map,
                            path | {(owner.path, declaration.token.offset)},
                            declared,
                            lines,
                            report_at or (None if owner is module else token),
                            problems,
                        )
            position += 1

    def _nested_predicate_problems(self, module: Module, providers: dict[str, list[Provider]]) -> list[Problem]:
        """Predicates in a precondition's if conditions which call other predicates.

        Onshape inlines a predicate in a condition, but not the predicates it calls ("Nesting predicates are not
        allowed in if statements in preconditions"). Conditions in feature preconditions, and in predicates which
        some feature's precondition calls, are checked.
        """
        in_preconditions = self._precondition_predicates()
        regions = []
        for node in module.parsed.nodes:
            if node.type == "PreconditionBlock":
                if module.index.enclosing(node.token, frozenset(["FeatureDeclaration"])) is not None:
                    regions.append(node)
            elif node.type == "PredicateDeclaration" and (module.path, node.start) in in_preconditions:
                regions.append(node)

        tokens = module.index.tokens
        problems = []
        for region in regions:
            for open_index, close_index in _if_conditions(tokens, region.start, region.end):
                for position in range(open_index + 1, close_index):
                    token = tokens[position]
                    if token.kind != "identifier" or tokens[position + 1].value != "(":
                        continue
                    for owner, declaration in self._predicate_targets(module, token, providers)[:1]:
                        body = _predicate_node(owner, declaration)
                        nested = None if body is None else self._first_predicate_call(owner, declaration, body)
                        if nested is None:
                            continue
                        problems.append(
                            Problem(
                                token.offset,
                                token.end,
                                "error",
                                f"{declaration.name} calls the predicate {nested}, and Onshape doesn't allow nesting "
                                f"predicates in a precondition's if conditions. Write out {nested}'s condition in "
                                f"{declaration.name} instead.",
                                "nested-predicate",
                            )
                        )
        return _dedupe_problems(problems)

    def _precondition_predicates(self) -> set[tuple[pathlib.Path, int]]:
        """The (path, start) of every PredicateDeclaration which a feature's precondition calls, directly or not."""
        modules = self.modules()
        key = tuple(id(module) for module in modules)
        if self._precondition_predicate_cache is not None and self._precondition_predicate_cache[0] == key:
            return self._precondition_predicate_cache[1]
        found = set()
        for module in modules:
            for node in module.parsed.nodes:
                if node.type != "PreconditionBlock":
                    continue
                if module.index.enclosing(node.token, frozenset(["FeatureDeclaration"])) is None:
                    continue
                for owner, declaration, _ in self._called_predicates(module, node.start, node.end, set()):
                    body = _predicate_node(owner, declaration)
                    if body is not None:
                        found.add((owner.path, body.start))
        self._precondition_predicate_cache = (key, found)
        return found

    def _first_predicate_call(self, module: Module, declaration: Declaration, node: AstNode) -> str | None:
        """The name of the first predicate (in the project or std) called in a predicate's body."""
        tokens = module.index.tokens
        providers, _ = self.providers(module)
        for position, token in enumerate(tokens):
            if not node.start <= token.offset < node.end or token.kind != "identifier":
                continue
            if position + 1 >= len(tokens) or tokens[position + 1].value != "(":
                continue
            if token.offset == declaration.token.offset:
                continue  # The predicate's own name
            if self._predicate_targets(module, token, providers) or (
                module.index.declaration_for_token(token) is None
                and any(symbol.kind == "predicate" for symbol in stdlib().lookup(token.value))
            ):
                return token.value
        return None

    def _predicate_targets(
        self, module: Module, token: Token, providers: dict[str, list[Provider]]
    ) -> list[tuple[Module, Declaration]]:
        """The project predicates a call in module may be to, with the modules declaring them."""
        local = module.index.declaration_for_token(token)
        if local is not None:
            return [(module, local)] if local.kind == "predicate" else []
        return [
            (provider.module, provider.declaration)
            for provider in providers.get(token.value, [])
            if provider.declaration.kind == "predicate"
        ]

    def _is_project_enum(self, module: Module, name: str, providers: dict[str, list[Provider]]) -> bool:
        """Whether name is an enum declared in the project, rather than in std (or not an enum)."""
        return (
            name in module.parsed.enums
            or any(p.declaration.kind == "enum" for p in providers.get(name, []))
            or any(name in other.parsed.enums for other in self.modules())
        )

    def _bare_key_problems(
        self, module: Module, providers: dict[str, list[Provider]]
    ) -> list[Problem]:
        """Map keys written as bare names which are also constants or variables in scope.

        `{ KEY : value }` uses the string "KEY", not KEY's value (that's `{ (KEY) : value }`), which is
        easy to get wrong when KEY is a constant.
        """
        index = module.index
        problems = []
        for hint in module.parsed.hints:
            token = hint.token
            if hint.type != "mapKey" or token.kind != "identifier":
                continue
            local = index._choose(
                token,
                lambda d: d.kind in ("variable", "parameter")
                and d.visible_from <= token.offset <= d.scope_end,
            )
            if local is None and not any(
                provider.declaration.kind == "variable" for provider in providers.get(token.value, [])
            ):
                continue
            problems.append(
                Problem(
                    token.offset,
                    token.end,
                    "warning",
                    f'This key is the string "{token.value}"; write ({token.value}) to use the value of {token.value}.',
                    "bare-key",
                )
            )
        return problems


def _duplicate_symbol_problems(module: Module, providers: dict[str, list[Provider]]) -> list[Problem]:
    """Top-level constants, enums, and types whose names are already declared in the file or anything it imports.

    Onshape rejects these ("Duplicate top level symbol name"), even when neither is exported. Functions, predicates,
    and operators may share names, as overloads. Std is checked against the std modules the file imports (and what
    they re-export).
    """
    library = stdlib()
    std_modules: set[str] = set()
    for imported in module.imports:
        if imported.is_std and not imported.namespace:
            std_modules |= library.visible_modules(imported.path.removeprefix(STD_PREFIX))
    problems = []
    for name, declarations in module.top_level.items():
        ordered = sorted(declarations, key=lambda declaration: declaration.token.offset)
        for position, declaration in enumerate(ordered):
            unique = declaration.kind in UNIQUE_KINDS
            earlier = next(
                (other for other in ordered[:position] if unique or other.kind in UNIQUE_KINDS), None
            )
            if earlier is not None:
                where = f"this file (line {module.position(earlier.token.offset)[0] + 1})"
            else:
                imported = next(
                    (
                        provider
                        for provider in providers.get(name, [])
                        if unique or provider.declaration.kind in UNIQUE_KINDS
                    ),
                    None,
                )
                std = [
                    symbol
                    for symbol in library.lookup(name)
                    if symbol.module in std_modules
                    and symbol.parent is None
                    and symbol.kind != "enumMember"
                    and (unique or symbol.kind in STD_UNIQUE_KINDS)
                ]
                if imported is not None:
                    where = imported.module.relative
                elif std:
                    where = f"the std library ({std[0].module})" if std[0].module else "the std library"
                else:
                    continue
            problems.append(
                Problem(
                    declaration.token.offset,
                    declaration.token.end,
                    "error",
                    f"Duplicate top level symbol name {name}: {where} already declares it. Rename it.",
                    "duplicate-symbol",
                )
            )
    return problems


def _duplicate_overload_problems(module: Module, providers: dict[str, list[Provider]]) -> list[Problem]:
    """Functions and predicates with the same name and parameter types as others in the file or anything it imports.

    They're overloads Onshape can't choose between, so it rejects calls to them ("More than one matching predicate
    declaration"), often by failing to analyze a precondition calling one. Std isn't checked.
    """
    problems = []
    for name, declarations in module.top_level.items():
        ordered = sorted(
            (declaration for declaration in declarations if declaration.kind in CALLABLE_KINDS),
            key=lambda declaration: declaration.token.offset,
        )
        for position, declaration in enumerate(ordered):
            types = _parameter_types(module, declaration)
            earlier = next((other for other in ordered[:position] if _parameter_types(module, other) == types), None)
            if earlier is not None:
                where = f"this file (line {module.position(earlier.token.offset)[0] + 1})"
            else:
                imported = next(
                    (
                        provider
                        for provider in providers.get(name, [])
                        if provider.declaration.kind in CALLABLE_KINDS
                        and _parameter_types(provider.module, provider.declaration) == types
                    ),
                    None,
                )
                if imported is None:
                    continue
                where = imported.module.relative
            problems.append(
                Problem(
                    declaration.token.offset,
                    declaration.token.end,
                    "error",
                    f"Duplicate {declaration.kind} {name}({', '.join(types)}): {where} already declares one with the "
                    "same parameter types, so Onshape can't tell which to call. Remove or rename one.",
                    "duplicate-overload",
                )
            )
    return problems


def _parameter_types(module: Module, declaration: Declaration) -> tuple[str, ...]:
    """The types of a function's or predicate's parameters (empty for untyped ones), which tell overloads apart."""
    tokens = module.index.tokens
    index = module.index.token_index_by_offset.get(declaration.token.offset)
    if index is None or index + 1 >= len(tokens) or tokens[index + 1].value != "(":
        return ()
    parameters: list[list[str]] = [[]]
    depth = 0
    for token in tokens[index + 2 :]:
        if token.kind == "string":
            parameters[-1].append(token.value)
            continue
        if token.value in ("(", "[", "{"):
            depth += 1
        elif token.value in (")", "]", "}"):
            if depth == 0:
                break
            depth -= 1
        elif token.value == "," and depth == 0:
            parameters.append([])
            continue
        parameters[-1].append(token.value)
    if parameters == [[]]:
        return ()
    return tuple(" ".join(values[values.index("is") + 1 :]) if "is" in values else "" for values in parameters)


def _return_type(module: Module, declaration: Declaration) -> str | None:
    """The type a function declares it returns (`returns boolean`), or None."""
    tokens = module.index.tokens
    index = module.index.token_index_by_offset.get(declaration.token.offset)
    if index is None or index + 1 >= len(tokens) or tokens[index + 1].value != "(":
        return None
    close = _matching_index(tokens, index + 1)
    if close is None or close + 2 >= len(tokens) or tokens[close + 1].value != "returns":
        return None
    parts = []
    for token in tokens[close + 2 :]:
        if token.value == "{":
            break
        parts.append(token.value)
    return " ".join(parts) or None


def _function_body(module: Module, declaration: Declaration) -> tuple[int, int] | None:
    """The token indexes of a function's body's braces."""
    tokens = module.index.tokens
    index = module.index.token_index_by_offset.get(declaration.token.offset)
    if index is None or index + 1 >= len(tokens) or tokens[index + 1].value != "(":
        return None
    close = _matching_index(tokens, index + 1)
    if close is None:
        return None
    open_brace = next((i for i in range(close + 1, len(tokens)) if tokens[i].value == "{"), None)
    if open_brace is None:
        return None
    end = _matching_index(tokens, open_brace)
    return None if end is None else (open_brace, end)


def _sets_first(tokens: list[Token], body: tuple[int, int], map_name: str, key: str, function: str) -> bool:
    """Whether a function body sets `map_name.key = function(map_name);` directly in it (not in a nested block), before
    any return."""
    wanted = [map_name, ".", key, "=", function, "(", map_name, ")", ";"]
    depth = 0
    for index in range(body[0] + 1, body[1]):
        value = tokens[index].value
        if tokens[index].kind == "string":
            continue
        if value == "return":
            return False
        if value in ("{", "(", "["):
            depth += 1
        elif value in ("}", ")", "]"):
            depth -= 1
        elif depth == 0 and [t.value for t in tokens[index : index + len(wanted)]] == wanted:
            return True
    return False


def _function_value_problems(module: Module, providers: dict[str, list[Provider]]) -> list[Problem]:
    """Functions and predicates declared with `function` or `predicate` and used as values, e.g. `mapArray(a, f)`.

    FeatureScript only allows calling them ("Cannot reference function f as a variable"); declare one which is passed
    around as a const set to a function, `const f = function(...) { ... };`, instead. Std's are checked too, by their
    declarations: some of std's "functions" are consts set to functions, which can be passed around.
    """
    index = module.index
    problems = []
    for token in index.tokens:
        if not _is_reference(module, token):
            continue
        previous = index.previous_token(token)
        following = index.next_token(token)
        if following is not None and following.value == "(":
            continue
        if previous is not None and previous.value in (".", "?.", "typecheck", "is", "as", "returns"):
            continue
        local = index.declaration_for_token(token)
        kinds = (
            [local.kind]
            if local is not None
            else [provider.declaration.kind for provider in providers.get(token.value, [])]
        )
        if not kinds and module.parsed.imports_stdlib:
            kinds = [
                symbol.kind if _STD_CALLABLE.match(symbol.signature or "") else "const"
                for symbol in stdlib().lookup(token.value)
            ]
        if not kinds or any(kind not in ("function", "predicate") for kind in kinds):
            continue
        kind = kinds[0]
        problems.append(
            Problem(
                token.offset,
                token.end,
                "error",
                f"{token.value} is a {kind}, which FeatureScript can only call, not use as a value; declare it as a "
                f"const set to a function instead (`const {token.value} = function(...) {{ ... }};`).",
                "function-value",
            )
        )
    return problems


# A std declaration of a function or predicate itself, rather than of a const set to one
_STD_CALLABLE = re.compile(r"(?:export\s+)?(?:function|predicate)\b")


def _std_arity_problems(module: Module, providers: dict[str, list[Provider]]) -> list[Problem]:
    """Calls to std functions with a number of arguments none of their overloads takes, which Onshape reports as
    "Function f with 2 argument(s) not found". `a->f(b)` passes `a` first."""
    if not module.parsed.imports_stdlib:
        return []
    index = module.index
    tokens = index.tokens
    library = stdlib()
    problems = []
    for position, token in enumerate(tokens):
        if not _is_reference(module, token) or position + 1 >= len(tokens) or tokens[position + 1].value != "(":
            continue
        previous = index.previous_token(token)
        if previous is not None and previous.value in (".", "?."):
            continue
        if token.value in providers or index.declaration_for_token(token):
            continue
        symbols = library.lookup(token.value)
        signatures = [parse_signature(token.value, symbol.signature or "") for symbol in symbols]
        if not symbols or any(signature is None for signature in signatures):
            continue
        arguments = len(_call_arguments(tokens, position + 1)) + (1 if previous is not None and previous.value == "->" else 0)
        if any(len(signature.parameters) == arguments for signature in signatures):
            continue
        counts = sorted({len(signature.parameters) for signature in signatures})
        problems.append(
            Problem(
                token.offset,
                token.end,
                "error",
                f"Function {token.value} with {arguments} argument(s) not found: it takes "
                f"{' or '.join(str(count) for count in counts)}.",
                "std-arity",
            )
        )
    return problems


def _redeclared_problems(module: Module) -> list[Problem]:
    """Variables declared with the name of a parameter of the function they're in, which FeatureScript doesn't allow
    ("Variable x already declared in this scope"). (Variables of the same name in sibling blocks, like two loops' `i`,
    are fine; the index scopes a loop's variable to its whole function, so those aren't checked.)"""
    index = module.index
    parameters = [declaration for declaration in index.declarations if declaration.kind == "parameter"]
    problems = []
    for declaration in index.declarations:
        if declaration.kind != "variable":
            continue
        function = index.enclosing(declaration.token, FUNCTION_NODE_TYPES)
        if function is None:
            continue
        # Its own parameters are before its body's (or precondition's) brace: an arrow function's in its body
        # are indexed as its too
        header_end = next((token.offset for token in index.tokens if token.offset >= function.start and token.value == "{"), function.end)
        for other in parameters:
            if other.name != declaration.name or other.scope_start != function.start or other.token.offset > header_end:
                continue
            problems.append(
                Problem(
                    declaration.token.offset,
                    declaration.token.end,
                    "error",
                    f"Variable {declaration.name} already declared in this scope: rename it.",
                    "redeclared",
                )
            )
            break
    return problems


def _id_order_problems(module: Module) -> list[Problem]:
    """Operations under an id made at two points with another's between, which Onshape rejects ("Parent Id ... used at
    two non-contiguous points in operation history"): every operation under an id must come one after another.

    Within each function, it reads the ids operations are made with: the second argument of a call after `context`, to
    a std operation (`op...`, `newSketch...`) or a function of this file which makes them (like
    `buildPiece(context, id + "cell")`), as an `Id` parameter plus string literals, through aliases
    (`const cellId = id + "cell";`); a part that isn't a literal (`id + ("x" ~ i)`) ends what can be read, and an id
    alone doesn't count (everything is under it). A loop's body counts twice, as it repeats, and a branch which ends
    in a `throw` or `return` is checked, but nothing after it follows it."""
    tokens = module.index.tokens
    offsets = [token.offset for token in tokens]
    functions = [node for node in module.parsed.nodes if node.type in FUNCTION_NODE_TYPES]
    ranges = {}
    for node in functions:
        first = bisect.bisect_left(offsets, node.start)
        name = node.name
        if name is None and first >= 3 and tokens[first - 1].value == "=" and tokens[first - 3].value == "const":
            name = tokens[first - 2].value
        ranges[node.start] = (first, bisect.bisect_left(offsets, node.end), name)
    # The functions of this file which make operations, directly or through each other
    makers = set()
    changed = True
    while changed:
        changed = False
        for first, last, name in ranges.values():
            if name is None or name in makers:
                continue
            if any(_makes_operation(tokens, position, makers) for position in range(first, last)):
                makers.add(name)
                changed = True
    problems = []
    for function in functions:
        first, last, _ = ranges[function.start]
        nested = [
            ranges[other.start][:2]
            for other in functions
            if other is not function and function.start <= other.start and other.end <= function.end
        ]
        body = next((position for position in range(first, last) if tokens[position].value == "{"), last)
        # Its Id parameters: `id is Id`
        ids: dict[str, tuple[str, tuple[str, ...], bool]] = {}
        for position in range(first, body):
            if tokens[position].kind == "identifier" and tokens[position + 1].value == "is" and tokens[position + 2].value == "Id":
                ids[tokens[position].value] = (tokens[position].value, (), False)
        if ids:
            events = _id_events(tokens, body, last, nested, ids, makers)
            problems.extend(_IdOrder(module).check(events))
    return problems


def _makes_operation(tokens: list[Token], position: int, makers: set[str]) -> bool:
    """Whether a call at `position` makes an operation: `name(context, ...)` for a std operation (`op...`,
    `newSketch...`), or one of `makers`."""
    token = tokens[position]
    if token.kind != "identifier" or tokens[position + 1].value != "(" or tokens[position + 2].value != "context":
        return False
    name = token.value
    return (name.startswith("op") and name[2:3].isupper()) or name.startswith("newSketch") or name in makers


def _id_expression(tokens: list[Token], position: int, ids: dict) -> tuple[tuple[str, tuple[str, ...], bool], int] | None:
    """The id an expression starting at `position` makes from a known id (its root, literal parts, and whether a part
    after them isn't a literal), and where it ends; None if it doesn't start with one."""
    if tokens[position].kind != "identifier" or tokens[position].value not in ids:
        return None
    root, parts, dynamic = ids[tokens[position].value]
    parts = list(parts)
    position += 1
    while tokens[position].value == "+":
        operand = tokens[position + 1]
        if operand.kind == "string" and tokens[position + 2].value != "~" and not dynamic:
            parts.append(operand.value[1:-1])
            position += 2
            continue
        dynamic = True
        position += 1
        # Past the operand: a bracketed expression, or a name (and whatever's called or indexed on it)
        while tokens[position].kind != "eof" and tokens[position].value not in ("+", ",", ")", ";", "]", "}"):
            end = _matching_index(tokens, position)
            position = end + 1 if end is not None else position + 1
    return (root, tuple(parts), dynamic), position


def _id_events(tokens: list[Token], start: int, end: int, nested: list[tuple[int, int]], ids: dict, makers: set[str]) -> list:
    """The ids operations are made under from `start` to `end`, in order (see `_id_order_problems`): each its root and
    literal parts, and the token it starts at; or a branch which ends the function, as `("branch", its events)`."""
    events = []
    position = start
    while position < end:
        skipped = next((stop for begin, stop in nested if begin <= position < stop), None)
        if skipped is not None:
            position = skipped
            continue
        token = tokens[position]
        if token.value in ("for", "while", "if") and tokens[position + 1].value == "(":
            header_end = _matching_index(tokens, position + 1)
            if header_end is not None and tokens[header_end + 1].value == "{":
                body_end = _matching_index(tokens, header_end + 1)
                if body_end is not None:
                    inner = _id_events(tokens, header_end + 2, body_end, nested, ids, makers)
                    if token.value != "if":
                        events.extend(inner + inner)
                    elif _ends_function(tokens, header_end + 2, body_end):
                        events.append(("branch", inner))
                    else:
                        events.extend(inner)
                    position = body_end + 1
                    continue
        if token.value in ("const", "var") and tokens[position + 1].kind == "identifier" and tokens[position + 2].value == "=":
            found = _id_expression(tokens, position + 3, ids)
            if found is not None and tokens[found[1]].value == ";":
                ids[tokens[position + 1].value] = found[0]
        if _makes_operation(tokens, position, makers) and tokens[position + 3].value == ",":
            found = _id_expression(tokens, position + 4, ids)
            if found is not None and (found[0][1] or found[0][2]):
                events.append((found[0], tokens[position + 4]))
        position += 1
    return events


def _ends_function(tokens: list[Token], start: int, end: int) -> bool:
    """Whether a block's statements, from `start` to `end`, include a `throw` or `return` at its top level."""
    depth = 0
    for token in tokens[start:end]:
        if token.kind != "string" and token.value in ("(", "[", "{"):
            depth += 1
        elif token.kind != "string" and token.value in (")", "]", "}"):
            depth -= 1
        elif depth == 0 and token.value in ("throw", "return"):
            return True
    return False


class _IdOrder:
    """Checks `_id_events`' ids are contiguous: for each id (and each id it's under), whether operations under it
    resume after one which isn't."""

    def __init__(self, module: Module) -> None:
        self.module = module
        self.seen: set[tuple] = set()
        # Each id interrupted since its last operation, by the event which interrupted it
        self.interrupted: dict[tuple, tuple] = {}
        self.reported: set[tuple] = set()

    def check(self, events: list) -> list[Problem]:
        problems = []
        for event in events:
            if event[0] == "branch":
                state = (set(self.seen), dict(self.interrupted))
                problems.extend(self.check(event[1]))
                self.seen, self.interrupted = state
                continue
            (root, parts, _), token = event
            groups = [(root, parts[:length]) for length in range(1, len(parts) + 1)]
            for group in self.seen:
                if group not in groups and group not in self.interrupted:
                    self.interrupted[group] = event
            for group in groups:
                if group in self.interrupted and group not in self.reported:
                    self.reported.add(group)
                    (between_root, between_parts, _), between = self.interrupted[group]
                    name = " + ".join(f'"{part}"' for part in group[1])
                    other = " + ".join(f'"{part}"' for part in between_parts) or between_root
                    line = self.module.position(between.offset)[0] + 1
                    problems.append(
                        Problem(
                            token.offset,
                            token.end,
                            "error",
                            f"Operations under {name} resume after one under {other} (line {line}): Onshape needs all of "
                            "an id's operations to come one after another. Move them together, or give this one another "
                            "id.",
                            "id-order",
                        )
                    )
                self.seen.add(group)
                self.interrupted.pop(group, None)
        return problems


def _annotation_ascii_problems(module: Module) -> list[Problem]:
    """Annotation strings with characters other than printable ASCII (like a degree sign), which Onshape rejects
    ("Invalid character in 'Description' annotation: only printable ASCII allowed")."""
    tokens = module.index.tokens
    offsets = [token.offset for token in tokens]
    problems = []
    for node in module.parsed.nodes:
        if node.type != "AnnotationMap":
            continue
        for position in range(bisect.bisect_left(offsets, node.start), bisect.bisect_left(offsets, node.end)):
            token = tokens[position]
            if token.kind == "string" and any(not 32 <= ord(character) < 127 for character in token.value):
                problems.append(
                    Problem(
                        token.offset,
                        token.end,
                        "error",
                        "Onshape only allows printable ASCII in annotations: spell out characters like ° (degrees).",
                        "annotation-ascii",
                    )
                )
    return problems


_IGNORE = re.compile(r"//\s*fs check: ignore ([\w, -]+)")


def _is_ignored(module: Module, problem: Problem) -> bool:
    """Whether a problem is ignored by a comment on its line, or alone on the line before it:
    `// fs check: ignore keyword-key` (codes separated by commas), with why, e.g. `std's hole attributes need it`."""
    line = module.position(problem.start)[0]
    for text in (module.line_text(line), module.line_text(line - 1)):
        match = _IGNORE.search(text)
        if match and problem.code in {code.strip() for code in match.group(1).split(",")}:
            return True
    return False


_ASSIGNMENTS = frozenset(["=", "+=", "-=", "*=", "/=", "%=", "^=", "~=", "||=", "&&="])


def _unused_variable_problems(module: Module) -> list[Problem]:
    """Local variables (and loop variables) which are set but never read, which Onshape warns about. One that isn't
    needed, like the key of a map being looped over, should be named `_` (see docs/featurescripts/featurescript-style.md).

    Reading it only to set it again (`x = append(x, y)`, `x += 1`, `x[i].f = g(x)`) isn't using it."""
    index = module.index
    positions = {token.offset: position for position, token in enumerate(index.tokens)}
    problems = []
    for declaration in index.declarations:
        if declaration.kind != "variable" or declaration.name == "_" or module._is_top_level(declaration):
            continue
        read = False
        for reference in index.references_by_key.get(declaration.key, []):
            if reference.token.offset == declaration.token.offset:
                continue
            if not _sets_itself(index.tokens, positions[reference.token.offset], declaration.name):
                read = True
                break
        if not read:
            problems.append(
                Problem(
                    declaration.token.offset,
                    declaration.token.end,
                    "warning",
                    f"{declaration.name} is set but never used; name it _ if it isn't needed.",
                    "unused-variable",
                    unnecessary=True,
                )
            )
    return problems


def _sets_itself(tokens: list[Token], position: int, name: str) -> bool:
    """Whether the reference at `position` is in a statement setting `name` (or an element or field of it): the
    statement starts with it, and has an assignment at its top level."""
    # Back to the statement's start: past brackets the reference is inside, to a ; { or } outside them
    depth = 0
    start = position
    while start > 0:
        value = tokens[start - 1].value
        if value in (")", "]"):
            depth += 1
        elif value in ("(", "["):
            if depth == 0:
                # A call or index the reference is inside is part of the statement; an if's or a loop's condition isn't
                if value == "(" and start >= 2 and tokens[start - 2].value in ("if", "for", "while"):
                    return False
            else:
                depth -= 1
        elif value in (";", "{", "}") and depth == 0:
            break
        start -= 1
    if tokens[start].value != name:
        return False
    depth = 0
    for token in tokens[start:]:
        if token.value in ("(", "[", "{"):
            depth += 1
        elif token.value in (")", "]", "}"):
            depth -= 1
            if depth < 0:
                return False
        elif token.value == ";" and depth == 0:
            return False
        elif token.value in _ASSIGNMENTS and depth == 0:
            return True
    return False


def _feature_annotation_problems(module: Module) -> list[Problem]:
    """A feature's annotation (with a "Feature Type Name") must come right before its `defineFeature`: Onshape attaches
    an annotation to the declaration after it, so anything between (like a const) takes it instead, and Onshape
    rejects it ("Nonconforming feature function ...")."""
    problems = []
    tokens = module.index.tokens
    depth = 0
    for index, token in enumerate(tokens):
        if token.value in ("{", "(", "["):
            depth += 1
        elif token.value in ("}", ")", "]"):
            depth -= 1
        if depth != 0 or token.value != "annotation" or index + 1 >= len(tokens) or tokens[index + 1].value != "{":
            continue
        # The annotation's map, and what follows it
        level = 0
        end = index + 1
        is_feature = False
        while end < len(tokens):
            value = tokens[end].value
            if value == "{":
                level += 1
            elif value == "}":
                level -= 1
                if level == 0:
                    break
            elif level == 1 and value == '"Feature Type Name"':
                is_feature = True
            end += 1
        if not is_feature:
            continue
        following = tokens[end + 1 : end + 6]
        values = [t.value for t in following]
        if "defineFeature" in values:
            continue
        problems.append(
            Problem(
                token.offset,
                token.end,
                "error",
                "A feature's annotation must be right before its defineFeature: Onshape attaches it to the declaration "
                "after it" + (f" ({following[1].value if len(following) > 1 else values[0]})" if following else "") + ". Move "
                "what's between them above the annotation.",
                "feature-annotation",
            )
        )
    return problems


def _keyword_key_problems(module: Module) -> list[Problem]:
    """Keywords used as map keys. `x.type` is a syntax error in Onshape (it expects a name after the `.`), so a key like
    `"type"` can only be read as `x["type"]`; avoid such keys unless a format needs them (like a lookup table's
    `"default"`, so generated files aren't checked for those)."""
    problems = []
    tokens = module.index.tokens
    generated = module.path.name.endswith(".gen.fs")
    for index, token in enumerate(tokens):
        previous = tokens[index - 1] if index else None
        following = tokens[index + 1] if index + 1 < len(tokens) else None
        if token.kind == "keyword" and previous is not None and previous.value in (".", "?."):
            problems.append(
                Problem(
                    token.offset,
                    token.end,
                    "error",
                    f'{token.value} is a keyword, so Onshape can\'t read it after a "."; write ["{token.value}"], or '
                    f"better, rename the key.",
                    "keyword-key",
                )
            )
        elif (
            not generated
            and token.kind == "string"
            and token.value[1:-1] in KEYWORDS
            and previous is not None
            and previous.value in ("{", ",")
            and following is not None
            and following.value == ":"
        ):
            problems.append(
                Problem(
                    token.offset,
                    token.end,
                    "warning",
                    f'The key {token.value} is a keyword, so it can only be read as ["{token.value[1:-1]}"], not '
                    f".{token.value[1:-1]}; use another name unless something needs this one.",
                    "keyword-key",
                )
            )
    return problems


def _boolean_comparison_problems(module: Module) -> list[Problem]:
    """Comparisons with true or false, which are redundant: `x == true` is `x`."""
    problems = []
    tokens = module.index.tokens
    for index, token in enumerate(tokens):
        if token.value not in ("==", "!="):
            continue
        for neighbor in (tokens[index - 1] if index else None, tokens[index + 1] if index + 1 < len(tokens) else None):
            if neighbor is not None and neighbor.value in ("true", "false"):
                problems.append(
                    Problem(
                        token.offset,
                        neighbor.end if neighbor.offset > token.offset else token.end,
                        "warning",
                        f"Comparing with {neighbor.value} is redundant; use the value (or ! it) directly.",
                        "boolean-comparison",
                    )
                )
    return problems


# The units a `LengthBoundSpec` gives a default for, as teams' Part Studios are in inches or millimeters. A unit it
# doesn't list gets its first unit's default, converted (1 in. is 25.4 mm)
BOUND_DEFAULT_UNITS = ("inch", "millimeter")


def _bound_default_problems(module: Module) -> list[Problem]:
    """`LengthBoundSpec` maps without an inch or millimeter default, which would be the other's converted (25.4 mm, or
    0.472 in. for 12 mm), rather than a round number in that unit."""
    problems = []
    tokens = module.index.tokens
    for index, token in enumerate(tokens):
        if not (
            token.value == "LengthBoundSpec"
            and index >= 2
            and tokens[index - 1].value == "as"
            and tokens[index - 2].value == "}"
        ):
            continue
        # Back to the map's opening brace, collecting its keys: `(unit) :` at its top level
        depth, cursor, units = 0, index - 2, set()
        while cursor >= 0:
            value = tokens[cursor].value
            if value in ("}", "]", ")"):
                depth += 1
            elif value in ("{", "[", "("):
                depth -= 1
                if depth == 0:
                    break
                if (
                    value == "("
                    and depth == 1
                    and cursor + 3 < index
                    and tokens[cursor + 2].value == ")"
                    and tokens[cursor + 3].value == ":"
                ):
                    units.add(tokens[cursor + 1].value)
            cursor -= 1
        if cursor < 0:
            continue
        missing = [unit for unit in BOUND_DEFAULT_UNITS if unit not in units]
        if missing:
            problems.append(
                Problem(
                    tokens[cursor].offset,
                    token.end,
                    "warning",
                    f"Give these bounds a default for {' and '.join(f'({unit})' for unit in missing)}, a round number "
                    "in it: teams' Part Studios are in inches or millimeters, and a unit without one gets the first "
                    "unit's default, converted.",
                    "bound-defaults",
                )
            )
    return problems


# A number this small (or smaller, but for 0) is a tolerance picked by eye: whether two things are the same is std's
# call, through its tolerant functions or `TOLERANCE` (docs/featurescript-style.md, "Tolerances, not margins")
SMALL_CONSTANT = 1e-3


def _bound_spec_spans(tokens: list) -> list[tuple[int, int]]:
    """The offsets each `{ ... } as <X>BoundSpec` map spans, whose minimums are std's way (1e-5 m) and not tolerances."""
    spans = []
    for index, token in enumerate(tokens):
        if not (
            token.value.endswith("BoundSpec")
            and index >= 2
            and tokens[index - 1].value == "as"
            and tokens[index - 2].value == "}"
        ):
            continue
        depth, cursor = 0, index - 2
        while cursor >= 0:
            value = tokens[cursor].value
            if value in ("}", "]", ")"):
                depth += 1
            elif value in ("{", "[", "("):
                depth -= 1
                if depth == 0:
                    break
            cursor -= 1
        if cursor >= 0:
            spans.append((tokens[cursor].offset, tokens[index - 2].end))
    return spans


def _small_constant_problems(module: Module) -> list[Problem]:
    """Numbers no bigger than `SMALL_CONSTANT` (but 0), outside bounds: tolerances of our own, where std's tolerant
    functions or `TOLERANCE` say whether two things are the same."""
    if module.path.name.endswith(".gen.fs"):
        return []
    tokens = module.index.tokens
    spans = _bound_spec_spans(tokens)
    problems = []
    for token in tokens:
        if token.kind != "number":
            continue
        try:
            value = float(token.value)
        except ValueError:
            continue
        if value == 0 or value > SMALL_CONSTANT or any(start <= token.offset < end for start, end in spans):
            continue
        problems.append(
            Problem(
                token.offset,
                token.end,
                "warning",
                f"{token.value} looks like a tolerance of our own. Compare with a tolerant function (tolerantEquals, "
                "tolerantLessThan, ...), or use TOLERANCE.zeroLength, zeroAngle or booleanDefaultTolerance.",
                "small-constant",
            )
        )
    return problems


def _precondition_problems(module: Module, providers: dict[str, list[Provider]]) -> list[Problem]:
    """Conditions Onshape can't evaluate in a feature's precondition (or a predicate, which may be used in one).

    Onshape works out which parameters to show without running the precondition, so its `if` conditions can
    only use parameters (`definition.x`, including loop variables over array parameters), enum values,
    literals, and predicates (which it inlines). Constants and other functions don't work.
    """
    index = module.index
    nodes = module.parsed.nodes
    regions = []
    for node in nodes:
        if node.type == "PreconditionBlock":
            feature = index.enclosing(node.token, frozenset(["FeatureDeclaration"]))
            if feature is not None:
                regions.append((node.start, node.end, {"definition"}))
        elif node.type == "PredicateDeclaration":
            parameters = {
                declaration.name
                for declaration in index.declarations
                if declaration.kind == "parameter" and declaration.scope_start == node.start
            }
            regions.append((node.start, node.end, parameters))

    enums = set(module.parsed.enums) | {
        name for name, provided in providers.items() if provided[0].declaration.kind == "enum"
    } | stdlib().enum_names
    problems = []
    tokens = index.tokens
    for start, end, allowed in regions:
        for position, token in enumerate(tokens):
            if token.value != "if" or not start <= token.offset < end:
                continue
            if position + 1 >= len(tokens) or tokens[position + 1].value != "(":
                continue
            depth, cursor = 0, position + 1
            while cursor < len(tokens):
                value = tokens[cursor].value
                depth += value == "("
                depth -= value == ")"
                if depth == 0:
                    break
                current = tokens[cursor]
                cursor += 1
                if current.kind != "identifier":
                    continue
                previous = tokens[cursor - 2]
                following = tokens[cursor] if cursor < len(tokens) else None
                if previous.value in (".", "?.", "is", "as", "::") or (following is not None and following.value == "::"):
                    continue  # A property, a type, or a namespace
                if current.value in allowed:
                    continue
                if current.value in enums and following is not None and following.value == ".":
                    continue
                local = index.declaration_for_token(current)
                if local is not None and (
                    local.kind == "predicate"
                    or (local.kind in ("parameter", "variable") and local.scope_start != module.parsed.start)
                ):
                    continue  # A predicate, or a local (e.g. loop) variable
                if any(p.declaration.kind == "predicate" for p in providers.get(current.value, [])):
                    continue
                if any(symbol.kind == "predicate" for symbol in stdlib().lookup(current.value)):
                    continue
                if local is None and current.value not in providers and not stdlib().lookup(current.value):
                    continue  # Undefined, which is reported separately
                problems.append(
                    Problem(
                        current.offset,
                        current.end,
                        "warning",
                        f"Onshape can't evaluate {current.value} in a precondition's condition; only parameters "
                        "(definition.x), enum values, literals, and predicates work there.",
                        "precondition",
                    )
                )
    return problems


def _parameter_field_problems(module: Module, in_preconditions: set[tuple[pathlib.Path, int]]) -> list[Problem]:
    """Reads deeper than a parameter in a feature's precondition, or a predicate one uses: `definition.x.y` or
    `definition.x["y"]`, like a lookup table's level. Onshape works out which parameters to show from the parameters
    themselves, and rejects these ("Could not identify parameter id in either operand of comparison in if"): drive a
    hidden parameter from them with editing logic instead."""
    index = module.index
    tokens = index.tokens
    regions = []
    for node in module.parsed.nodes:
        if node.type == "PreconditionBlock":
            if index.enclosing(node.token, frozenset(["FeatureDeclaration"])) is not None:
                regions.append((node.start, node.end, {"definition"}))
        elif node.type == "PredicateDeclaration" and (module.path, node.start) in in_preconditions:
            parameters = {
                declaration.name
                for declaration in index.declarations
                if declaration.kind == "parameter" and declaration.scope_start == node.start
            }
            regions.append((node.start, node.end, parameters))
    annotations = [(node.start, node.end) for node in module.parsed.nodes if node.type == "AnnotationMap"]
    problems = []
    for start, end, holders in regions:
        for position, token in enumerate(tokens[:-3]):
            if not start <= token.offset < end or token.value not in holders or token.kind != "identifier":
                continue
            if any(a <= token.offset < b for a, b in annotations):
                continue
            previous = tokens[position - 1] if position else None
            if previous is not None and previous.value in (".", "?."):
                continue
            # The parameter: definition.x, or definition[name]
            cursor = position + 1
            if tokens[cursor].value in (".", "?.") and tokens[cursor + 1].kind == "identifier":
                cursor += 2
            elif tokens[cursor].value == "[":
                depth = 0
                while cursor < len(tokens):
                    depth += tokens[cursor].value == "["
                    depth -= tokens[cursor].value == "]"
                    cursor += 1
                    if depth == 0:
                        break
            else:
                continue
            if cursor < len(tokens) and tokens[cursor].value in (".", "?.", "["):
                last = tokens[cursor + 1] if cursor + 1 < len(tokens) else tokens[cursor]
                problems.append(
                    Problem(
                        token.offset,
                        last.end,
                        "error",
                        "Onshape can't use part of a parameter (like a lookup table's level) in a precondition: it "
                        "rejects it (\"Could not identify parameter id\"). Drive a hidden parameter from it with editing "
                        "logic, and use that.",
                        "parameter-field",
                    )
                )
    return _dedupe_problems(problems)


def annotation_string(module: Module, token: Token) -> tuple[str, str] | None:
    """The key and value (without quotes) of a string value in an annotation, e.g. `"Editing Logic Function" : "name"`,
    or of one of the strings in an array value, e.g. `"UIHint" : ["SHOW_LABEL"]`."""
    if token.kind != "string" or not any(
        node.type == "AnnotationMap" and node.start <= token.offset < node.end for node in module.parsed.nodes
    ):
        return None
    index = module.index
    previous = index.previous_token(token)
    if previous is not None and previous.value in ("[", ","):
        # An item of an array: its key is before the array
        while previous is not None and previous.value != "[":
            if previous.value in (":", "{", "}"):
                return None
            previous = index.previous_token(previous)
        previous = index.previous_token(previous) if previous is not None else None
    if previous is None or previous.value != ":":
        return None
    key = index.previous_token(previous)
    if key is None or key.kind != "string":
        return None
    return key.value[1:-1], token.value[1:-1]


def _std_predicate_body(path: pathlib.Path, name: str) -> str | None:
    """The source of a predicate's body in a std file, without its comments, or None if it isn't there."""
    try:
        text = path.read_text(encoding="utf-8")
    except OSError:
        return None
    text = re.sub(r"//[^\n]*|/\*.*?\*/", "", text, flags=re.S)
    match = re.search(r"\bpredicate\s+" + re.escape(name) + r"\s*\([^)]*\)\s*\{", text)
    if match is None:
        return None
    depth, position = 1, match.end()
    while depth and position < len(text):
        depth += {"{": 1, "}": -1}.get(text[position], 0)
        position += 1
    return text[match.end() : position - 1]


def _predicate_node(module: Module, declaration: Declaration) -> AstNode | None:
    """The PredicateDeclaration node of a predicate's declaration."""
    return next(
        (
            node
            for node in module.parsed.nodes
            if node.type == "PredicateDeclaration" and node.start <= declaration.token.offset < node.end
        ),
        None,
    )


def _map_entries(tokens: list[Token]) -> list[list[Token]]:
    """The tokens of each entry of a map literal (`{ "a" : 1, "b" : 2 }`), without its braces."""
    if not tokens or tokens[0].value != "{":
        return []
    entries: list[list[Token]] = [[]]
    depth = 0
    for token in tokens[1:]:
        if token.value in ("(", "[", "{", "?["):
            depth += 1
        elif token.value in (")", "]", "}"):
            if depth == 0:
                break
            depth -= 1
        elif token.value == "," and depth == 0:
            entries.append([])
            continue
        entries[-1].append(token)
    return [entry for entry in entries if entry]


def _feature_precondition(module: Module, feature: AstNode) -> AstNode | None:
    """A FeatureDeclaration's PreconditionBlock."""
    return next(
        (
            node
            for node in module.parsed.nodes
            if node.type == "PreconditionBlock" and feature.start <= node.start < feature.end
        ),
        None,
    )


def _feature_annotation(module: Module, feature: AstNode) -> AstNode | None:
    """The annotation map just before a FeatureDeclaration (its "Feature Type Name" and so on)."""
    return max(
        (node for node in module.parsed.nodes if node.type == "AnnotationMap" and node.end <= feature.start),
        key=lambda node: node.end,
        default=None,
    )


def _function_node(module: Module, declaration: Declaration) -> AstNode | None:
    """The FunctionDeclaration node of a function's declaration."""
    return next(
        (
            node
            for node in module.parsed.nodes
            if node.type == "FunctionDeclaration" and node.start <= declaration.token.offset < node.end
        ),
        None,
    )


def _parameter_names(module: Module, node: AstNode) -> list[str]:
    """The names of a function or predicate's parameters, in order."""
    return [
        declaration.name
        for declaration in sorted(module.index.declarations, key=lambda declaration: declaration.token.offset)
        if declaration.kind == "parameter" and declaration.scope_start == node.start
    ]


def _call_arguments(tokens: list[Token], open_index: int) -> list[list[Token]]:
    """The tokens of each argument of a call whose ( is at open_index."""
    arguments: list[list[Token]] = [[]]
    depth = 0
    for token in tokens[open_index:]:
        if token.value in ("(", "[", "{", "?["):
            depth += 1
            if depth == 1:
                continue
        elif token.value in (")", "]", "}"):
            depth -= 1
            if depth == 0:
                break
        elif token.value == "," and depth == 1:
            arguments.append([])
            continue
        arguments[-1].append(token)
    return arguments if arguments[0] else []


def _if_conditions(tokens: list[Token], start: int, end: int) -> Iterable[tuple[int, int]]:
    """The indexes of the parentheses around each if's condition in a region."""
    for position, token in enumerate(tokens):
        if token.value != "if" or not start <= token.offset < end:
            continue
        if position + 1 >= len(tokens) or tokens[position + 1].value != "(":
            continue
        depth = 0
        for cursor in range(position + 1, len(tokens)):
            depth += tokens[cursor].value == "("
            depth -= tokens[cursor].value == ")"
            if depth == 0:
                yield position + 1, cursor
                break


class RenameError(Exception):
    pass


def _is_feature_constant(module: Module, declaration: Declaration) -> bool:
    """Whether a declaration is a feature's constant: `const name = defineFeature(...)`."""
    following = module.index.next_token(declaration.token)
    after = module.index.next_token(following) if following is not None else None
    return following is not None and following.value == "=" and after is not None and after.value == "defineFeature"


def _annotation_key_problems(module: Module) -> list[Problem]:
    """Annotation keys Onshape doesn't know (ANNOTATION_KEYS), which it ignores."""
    tokens = module.index.tokens
    offsets = [token.offset for token in tokens]
    problems = []
    for node in module.parsed.nodes:
        if node.type != "AnnotationMap":
            continue
        depth = 0
        for position in range(bisect.bisect_left(offsets, node.start), bisect.bisect_left(offsets, node.end)):
            token = tokens[position]
            if token.kind != "string" and token.value in ("{", "[", "("):
                depth += 1
            elif token.kind != "string" and token.value in ("}", "]", ")"):
                depth -= 1
            elif (
                depth == 1
                and token.kind == "string"
                and position + 1 < len(tokens)
                and tokens[position + 1].value == ":"
                and token.value.strip('"') not in ANNOTATION_KEYS
            ):
                key = token.value.strip('"')
                close = difflib.get_close_matches(key.lower(), [known.lower() for known in ANNOTATION_KEYS], n=1, cutoff=0.6)
                known = next((known for known in ANNOTATION_KEYS if close and known.lower() == close[0]), None)
                hint = f' Did you mean "{known}"?' if known else ""
                problems.append(
                    Problem(
                        token.offset,
                        token.end,
                        "error",
                        f'Onshape doesn\'t know the annotation key "{key}", so it does nothing.{hint}',
                        "annotation-key",
                    )
                )
    return problems


def _array_item_loops(tokens: list[Token], start: int, end: int) -> list[tuple[str, int, int]]:
    """The loops over array parameters' items in a region (`for (var item in ...) { ... }`): each item's name, and its
    body's start and end offsets."""
    loops = []
    for index, token in enumerate(tokens):
        if not start <= token.offset < end or token.value != "for" or token.kind == "string":
            continue
        if index + 4 >= len(tokens) or tokens[index + 2].value != "var" or tokens[index + 4].value != "in":
            continue
        header_end = _matching_index(tokens, index + 1)
        if header_end is None or header_end + 1 >= len(tokens) or tokens[header_end + 1].value != "{":
            continue
        body_end = _matching_index(tokens, header_end + 1)
        if body_end is not None:
            loops.append((tokens[index + 3].value, tokens[header_end + 1].offset, tokens[body_end].end))
    return loops


def _matching_index(tokens: list[Token], index: int) -> int | None:
    """The index of the bracket closing the one at `index`, or None if there's no opening bracket there."""
    if index >= len(tokens) or tokens[index].kind == "string" or tokens[index].value not in ("(", "[", "{"):
        return None
    depth = 0
    for position in range(index, len(tokens)):
        token = tokens[position]
        if token.kind == "string":
            continue
        if token.value in ("(", "[", "{"):
            depth += 1
        elif token.value in (")", "]", "}"):
            depth -= 1
            if depth == 0:
                return position
    return None


def _dedupe_problems(problems: list[Problem]) -> list[Problem]:
    seen = set()
    unique = []
    for problem in problems:
        key = (problem.start, problem.message)
        if key not in seen:
            seen.add(key)
            unique.append(problem)
    return unique


def _unused(imported: Import, name: str) -> Problem:
    return Problem(
        imported.start,
        imported.end,
        "warning",
        f"Nothing from {name} is used.",
        "unused-import",
        unnecessary=True,
    )


def _is_reference(module: Module, token: Token) -> bool:
    """True for identifiers which refer to a declaration (not keys, namespaces, or declarations)."""
    index = module.index
    if token.kind != "identifier" or token.offset in index.ignored_offsets:
        return False
    declaration = index.declaration_by_offset.get(token.offset)
    if declaration is not None and declaration.token.offset == token.offset:
        return False
    previous = index.previous_token(token)
    if previous is not None and previous.value == "::":
        return False
    following = index.next_token(token)
    if following is not None and following.value == "::":
        return False
    return not any(
        imported.start <= token.offset < imported.end for imported in module.imports
    )


def _dedupe(results: list[tuple[Module, Token]]) -> list[tuple[Module, Token]]:
    seen = set()
    unique = []
    for module, token in results:
        key = (module.path, token.offset)
        if key not in seen:
            seen.add(key)
            unique.append((module, token))
    return unique
