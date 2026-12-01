/** Reads `seed.toml`, the seed's manifest, resolving the documents it names through fs.toml's [documents]. */
import { parse } from "smol-toml";
import { LibraryId } from "../library/library-id";

export interface ManifestGroup {
    libraryId: LibraryId;
    documentId: string;
    versionId?: string;
}

export interface Manifest {
    groups: ManifestGroup[];
    /** The FeatureScripts frontend document's id, if the manifest names it. */
    featureScriptsDocumentId?: string;
    /** What's wrong or missing; a build refuses while any is listed. */
    problems: string[];
}

const DOCUMENT_URL =
    /^https:\/\/[a-z0-9-]+\.onshape\.com\/documents\/([0-9a-f]{24})(?:\/[wv]\/[0-9a-f]{24})?\/?$/;
const ID = /^[0-9a-f]{24}$/;

type Table = Record<string, unknown>;

/** fs.toml's documents, by name, to their ids. */
function fsDocuments(fsToml: string): Map<string, string> {
    const documents = (parse(fsToml).documents ?? {}) as Record<string, Table>;
    const ids = new Map<string, string>();
    for (const [name, entry] of Object.entries(documents)) {
        const match =
            typeof entry.url === "string" ? DOCUMENT_URL.exec(entry.url) : null;
        if (match) ids.set(name, match[1]);
    }
    return ids;
}

export function readManifest(seedToml: string, fsToml: string): Manifest {
    const data = parse(seedToml);
    const documents = fsDocuments(fsToml);
    const problems: string[] = [];
    const resolve = (where: string, entry: Table): string | undefined => {
        if (typeof entry.document === "string") {
            const id = documents.get(entry.document);
            if (!id)
                problems.push(
                    `${where}: fs.toml names no document ${entry.document}.`
                );
            return id;
        }
        const match =
            typeof entry.url === "string" ? DOCUMENT_URL.exec(entry.url) : null;
        if (!match)
            problems.push(
                `${where}: name an fs.toml document (document) or give its url (url).`
            );
        return match?.[1];
    };
    const libraries = Object.values(LibraryId) as string[];
    const groups: ManifestGroup[] = [];
    const entries = Array.isArray(data.groups) ? (data.groups as Table[]) : [];
    entries.forEach((entry, index) => {
        const where = `groups[${index}]`;
        if (
            typeof entry.library !== "string" ||
            !libraries.includes(entry.library)
        ) {
            problems.push(
                `${where}: library must be one of ${libraries.join(", ")}.`
            );
            return;
        }
        const documentId = resolve(where, entry);
        if (!documentId) return;
        if (
            entry.version !== undefined &&
            (typeof entry.version !== "string" || !ID.test(entry.version))
        ) {
            problems.push(
                `${where}: version must be a version id, 24 hex digits.`
            );
            return;
        }
        const libraryId = entry.library as LibraryId;
        if (
            groups.some(
                (group) =>
                    group.libraryId === libraryId &&
                    group.documentId === documentId
            )
        ) {
            problems.push(`${where}: ${documentId} is in ${libraryId} twice.`);
            return;
        }
        groups.push({
            libraryId,
            documentId,
            versionId: entry.version
        });
    });
    for (const library of libraries) {
        if (!groups.some((group) => group.libraryId === library)) {
            problems.push(
                `${library} has no group: add one of its test documents.`
            );
        }
    }
    let featureScriptsDocumentId: string | undefined;
    if (data.featurescripts !== undefined) {
        featureScriptsDocumentId = resolve("featurescripts", {
            document: data.featurescripts
        });
    }
    return { groups, featureScriptsDocumentId, problems };
}
