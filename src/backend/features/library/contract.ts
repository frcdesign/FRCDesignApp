import {
    DocumentPath,
    ElementPath,
    InstancePath
} from "../../lib/onshape/path";
import { ElementType } from "../../lib/onshape/element-type";
import { Vendor } from "./vendors";
import { type LibraryId } from "./library-id";

export interface InsertableOut {
    id: string;
    elementId: string;
    groupId: string;
    documentId: string;
    versionId: string;
    path: ElementPath;
    name: string;
    microversionId: string;
    isVisible: boolean;
    supportsFasten: boolean;
    elementType: ElementType;
    smallThumbnailUrl?: string;
    largeThumbnailUrl?: string;
    /** Whether it has configuration parameters; they are fetched by `id`. */
    isConfigurable: boolean;
    vendors: Vendor[];
    /** Built by a part set's FeatureScript: its files come from the parts cache, or the browser renders them. */
    isGenerated: boolean;
    /** The document folder it is shown under, when its group is shown by folder. */
    folder?: string;
    /** The FeatureScript an admin suggested for it: a `FeatureScriptOut`'s `id`. */
    suggestedFeatureScriptId?: string;
    /** The insertable an admin replaced it with, which hides it. */
    replacedById?: string;
}

export interface GroupOut {
    id: string;
    documentId: string;
    /** Only a `DocumentPath` until a load pins a version to link to. */
    path: InstancePath | DocumentPath;
    name: string;
    smallThumbnailUrl?: string;
    largeThumbnailUrl?: string;
    /** False when no load has ever finished, i.e. the group is an empty shell. */
    isLoaded: boolean;
    insertableOrder: string[];
}

export type Insertables = Record<string, InsertableOut>;
export type Groups = Record<string, GroupOut>;

export interface InsertOut {
    /** The feature to open: the derive, or a fasten mate left for the caller to finish. */
    featureId?: string;
    /** How many circular edges the part was fastened to; absent when it was fastened to none. */
    fastenedCount?: number;
}

export interface LibraryOut {
    groupOrder: string[];
    groups: Groups;
    insertables: Insertables;
}

/** Every cache version a `?v=` is keyed by, in one fetch. */
export interface VersionsOut {
    libraries: Record<LibraryId, number>;
    featureScripts: number;
}
