"""Hand-written subsets of the Onshape API's response shapes: only the fields we read.

For a field's real shape, read (or regenerate) fs/onshape_api/reference/openapi.json; see
fs/onshape_api/reference/generate.py. Schema names from the definition are noted on each type.
"""

from __future__ import annotations

import enum
from typing import Literal, NotRequired, TypedDict


class ElementType(enum.StrEnum):
    """Element (tab) types in a document (GBTElementType values we handle)."""

    PART_STUDIO = "PARTSTUDIO"
    ASSEMBLY = "ASSEMBLY"
    DRAWING = "DRAWING"
    FEATURE_STUDIO = "FEATURESTUDIO"
    BLOB = "BLOB"


# === documents (GET .../contents, GET .../elements) ===


class DocumentElement(TypedDict):
    """An element (tab) in a document. BTDocumentElementInfo."""

    id: str
    name: str
    # Kept as a str since documents can hold element types we don't handle
    elementType: str
    # Changes whenever the element changes (including, possibly, indirectly)
    microversionId: str
    # The MIME type of a blob element's file, like "image/svg+xml"
    dataType: NotRequired[str]


class ElementReference(TypedDict):
    """A reference to an element in the folder tree. BTDocumentElementReference-2484."""

    btType: Literal["BTDocumentElementReference-2484"]
    elementId: str


class ElementGroup(TypedDict):
    """A folder in the folder tree. BTElementGroup-1458."""

    btType: Literal["BTElementGroup-1458"]
    # Empty for the root folder
    groupName: NotRequired[str]
    # Child folders and element references, in display order
    groups: list[ElementGroup | ElementReference]


class WorkspaceReference(TypedDict):
    id: str


class DocumentInfo(TypedDict):
    """GET /documents/{did}. BTDocumentInfo."""

    id: str
    name: str
    # Whether it's public (listed in Onshape's public documents). A link-shared document isn't, but anyone with its
    # link can open it, and Onshape answers anonymous requests about it as about a public one
    public: bool
    # The requester's access: ANONYMOUS_ACCESS for an anonymous request about a public or link-shared document
    permission: NotRequired[str]
    defaultWorkspace: WorkspaceReference


class DocumentContents(TypedDict):
    """GET /documents/d/{did}/{wvm}/{wvmid}/contents. BTDocumentContentsInfo."""

    # Every element, regardless of folder
    elements: list[DocumentElement]
    # The root folder
    folders: ElementGroup


# === versions (GET/POST /documents/d/{did}/versions) ===


class VersionInfo(TypedDict):
    """A version of a document. BTVersionInfo."""

    id: str
    name: str
    description: NotRequired[str]
    # The document's microversion it holds, which is its workspace's while nothing changed since
    microversion: NotRequired[str]


# === workspaces ===


class WorkspaceProtection(enum.StrEnum):
    """Who may change a workspace. BTWorkspaceProtectionRuleOptions."""

    OPEN = "OPEN"
    MERGE = "MERGE"
    FAST_FORWARD_MERGE = "FAST_FORWARD_MERGE"


class WorkspaceInfo(TypedDict):
    """A workspace (a branch) of a document. BTWorkspaceInfo."""

    id: str
    name: str
    description: NotRequired[str]
    # The document's microversion it is at
    microversion: str
    # Unset (None) for a workspace no rule protects
    protectionRule: NotRequired[str | None]


class MergeStrategy(enum.StrEnum):
    """How a merge treats a tab changed in both workspaces. BTMergeStrategy."""

    MERGE = "MERGE"
    KEEP = "KEEP"
    REPLACE = "REPLACE"


class MergeInfo(TypedDict):
    """The result of a merge. BTDocumentMergeInfo."""

    resultDocumentMicroversionId: str
    # Set when the two workspaces are at different FeatureScript versions, which Onshape won't merge
    libraryVersionMismatch: NotRequired[bool]


# === feature studios ===


class FeatureStudioContents(TypedDict):
    """GET/POST /featurestudios/d/{did}/{wvm}/{wvmid}/e/{eid}. BTFeatureStudioContents-2239.

    The definition doesn't list any compile errors or notices in the response.
    """

    contents: str
    # The document (not element) microversion the contents were read from or written to
    sourceMicroversion: NotRequired[str]


class FeatureStudioInfo(TypedDict):
    """POST /featurestudios/d/{did}/w/{wid}. BTDocumentElementInfo."""

    id: str
    name: str
    microversionId: str


class FeatureSpec(TypedDict):
    """A custom feature defined in a Feature Studio. BTFeatureSpec-129."""

    featureTypeName: str


class FeatureSpecs(TypedDict):
    """GET /featurestudios/d/{did}/{wvm}/{wvmid}/e/{eid}/featurespecs. BTFeatureSpecsResponse-664."""

    featureSpecs: list[FeatureSpec]


# === blobelements ===


class BlobElementInfo(TypedDict):
    """POST /blobelements/d/{did}/w/{wid}[/e/{eid}]. BTDocumentElementProcessingInfo."""

    id: str
    name: str
    microversionId: str
