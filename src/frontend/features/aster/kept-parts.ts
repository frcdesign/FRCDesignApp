/** Built parts for a worker to load robots with: those the app came with, and those this browser built before. */
import {
    type PrebuiltParts,
    partFilePath,
    PARTS_PATH
} from "@backend/features/aster/contract";
import {
    drawnKey,
    type KeptPart,
    type KeptParts
} from "../../../../skill/src/assembly/load.ts";
import { readPart } from "../../../../skill/src/assembly/part-file.ts";

const DATABASE = "aster-models";
const PARTS = "parts";
/** Not a robot's, whose parts are under a list. */
const MADE = "made";
const ROBOTS = "robots";

/** How many robots' parts are kept, the last opened first. */
const MOST_ROBOTS = 4;
/** Edits leave behind the parts they changed, so past this a robot starts over. */
const MOST_PARTS = 2000;

/** What makes this build's parts, which the ones it's given have to have been made by too. */
const made = import.meta.env.VITE_PARTS_MADE;

/** The library's slow parts, which the app came with. */
export async function readPrebuilt(): Promise<KeptParts> {
    let files: PrebuiltParts["parts"] = {};
    try {
        const response = await fetch(PARTS_PATH);
        const prebuilt = (await response.json()) as PrebuiltParts;
        // This tab can be older than what's there
        if (prebuilt.made === made) files = prebuilt.parts;
    } catch (error) {
        console.warn("There are no parts to download", error);
    }
    const byKey = new Map(
        Object.entries(files).flatMap(([key, { measured, drawn }]) => [
            [key, measured],
            [drawnKey(key), drawn]
        ])
    );
    return {
        get: (key) => {
            const hash = byKey.get(key);
            return hash === undefined ? undefined : download(hash);
        },
        set: () => undefined
    };
}

/** Waits for it, as a worker can, since a loader takes its parts one by one. */
function download(hash: string): KeptPart | undefined {
    try {
        const request = new XMLHttpRequest();
        request.open("GET", partFilePath(hash), false);
        request.responseType = "arraybuffer";
        request.send();
        if (request.status !== 200) return undefined;
        return readPart(new Uint8Array(request.response as ArrayBuffer));
    } catch (error) {
        console.warn("A part couldn't be downloaded, so it's built", error);
        return undefined;
    }
}

/** A robot's parts of one kind: measured, or drawn too. */
type Shelf = string;

/** Parts built in this browser, a robot's at a time. */
export class SavedParts {
    private readonly added = new Map<string, KeptPart>();
    private saved = new Map<string, KeptPart>();
    private shelf: Shelf | undefined;

    private constructor(
        private readonly prebuilt: KeptParts,
        private readonly database: IDBDatabase | undefined
    ) {}

    /** Where a browser keeps nothing, it saves none. */
    static async open(): Promise<SavedParts> {
        const [prebuilt, database] = await Promise.all([
            readPrebuilt(),
            made === undefined ? undefined : openDatabase(made)
        ]);
        return new SavedParts(prebuilt, database);
    }

    get cache(): KeptParts {
        return {
            get: (key) => {
                const found = this.saved.get(key);
                // The loader holds it from now on
                this.saved.delete(key);
                return found ?? this.prebuilt.get(key);
            },
            set: (key, part) => {
                this.added.set(key, part);
            }
        };
    }

    /** Reads what was built for a robot before, since a loader can't wait for a database. */
    async openRobot(shelf: Shelf): Promise<void> {
        if (!this.database || this.shelf === shelf) return;
        this.shelf = shelf;
        this.saved = new Map();
        try {
            const store = this.database
                .transaction(PARTS, "readwrite")
                .objectStore(PARTS);
            const shelves =
                ((await done(store.get(ROBOTS))) as Shelf[] | undefined) ?? [];
            const latest = [shelf, ...shelves.filter((each) => each !== shelf)];
            for (const old of latest.splice(MOST_ROBOTS)) {
                store.delete(partsOf(old));
            }
            store.put(latest, ROBOTS);
            if ((await done(store.count(partsOf(shelf)))) > MOST_PARTS) {
                await done(store.delete(partsOf(shelf)));
            }
            const [keys, parts] = await Promise.all([
                done(store.getAllKeys(partsOf(shelf))),
                done(store.getAll(partsOf(shelf)) as IDBRequest<KeptPart[]>)
            ]);
            this.saved = new Map(
                keys.map((key, i) => [(key as [Shelf, string])[1], parts[i]])
            );
        } catch (error) {
            console.warn("This robot's saved parts can't be read", error);
        }
    }

    /** Keeps the parts made since the last time. */
    async save(): Promise<void> {
        const { database, added, shelf } = this;
        const parts = [...added];
        added.clear();
        if (!database || shelf === undefined || !parts.length) return;
        try {
            const transaction = database.transaction(PARTS, "readwrite");
            const store = transaction.objectStore(PARTS);
            for (const [key, part] of parts) store.put(part, [shelf, key]);
            await new Promise<void>((resolve, reject) => {
                transaction.oncomplete = () => resolve();
                transaction.onabort = () => reject(transaction.error!);
            });
        } catch (error) {
            // Out of space, as when the browser keeps little for a site
            console.warn("Parts weren't kept in this browser", error);
        }
    }
}

/** Every key of a robot's, as lists come after text. */
function partsOf(shelf: Shelf): IDBKeyRange {
    return IDBKeyRange.bound([shelf], [shelf, []]);
}

/** Empties it if what's there was made another way. */
async function openDatabase(made: string): Promise<IDBDatabase | undefined> {
    try {
        const request = indexedDB.open(DATABASE, 2);
        request.onupgradeneeded = () => {
            const { result } = request;
            for (const name of result.objectStoreNames) {
                result.deleteObjectStore(name);
            }
            result.createObjectStore(PARTS);
        };
        // An older tab still has it open
        const blocked = new Promise<never>((_, reject) => {
            request.onblocked = () => reject(new Error("It's in use"));
        });
        const database = await Promise.race([done(request), blocked]);
        // So that a newer tab can change it
        database.onversionchange = () => database.close();
        const store = database
            .transaction(PARTS, "readwrite")
            .objectStore(PARTS);
        if ((await done(store.get(MADE))) !== made) {
            store.clear();
            await done(store.put(made, MADE));
        }
        return database;
    } catch (error) {
        console.warn("Parts can't be kept in this browser", error);
        return undefined;
    }
}

function done<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error!);
    });
}
