/** Parts built before, kept in this browser, as building them is most of what a first check takes. */
import type { Model } from "../../../../../skill/src/assembly/load.ts";
import type { ModelCache } from "../../../../../skill/src/assembly/model-cache.ts";

const DATABASE = "aster-models";
const MODELS = "models";
const BUILD = "build";

/** Holds what was saved in memory, since the loader can't wait for a database. */
export class SavedModels {
    private readonly added = new Map<string, Model>();

    private constructor(
        private readonly database: IDBDatabase | undefined,
        private readonly models: Map<string, Model>
    ) {}

    /** Without a build, or where a browser keeps nothing, it starts empty and saves none. */
    static async open(buildId: string | undefined): Promise<SavedModels> {
        if (buildId === undefined) return new SavedModels(undefined, new Map());
        try {
            const database = await openDatabase();
            const store = (mode: IDBTransactionMode) =>
                database.transaction(MODELS, mode).objectStore(MODELS);
            if ((await done(store("readonly").get(BUILD))) !== buildId) {
                await done(store("readwrite").clear());
                await done(store("readwrite").put(buildId, BUILD));
            }
            const all = store("readonly");
            const [keys, values] = await Promise.all([
                done(all.getAllKeys()),
                done(all.getAll() as IDBRequest<(Model | string)[]>)
            ]);
            const models = new Map(
                keys.flatMap((key, i): [string, Model][] => {
                    const value = values[i];
                    return typeof value === "string"
                        ? []
                        : [[key as string, value]];
                })
            );
            return new SavedModels(database, models);
        } catch (error) {
            console.warn("Parts can't be kept in this browser", error);
            return new SavedModels(undefined, new Map());
        }
    }

    /** As a loader takes it, which only gets and sets. */
    get cache(): ModelCache {
        return {
            get: (key: string) => this.models.get(key),
            set: (key: string, model: Model) => {
                this.added.set(key, model);
            }
        } as unknown as ModelCache;
    }

    /** Keeps the parts made since the last time. */
    async save(): Promise<void> {
        const { database, added } = this;
        const models = [...added];
        added.clear();
        if (!database || !models.length) return;
        try {
            const transaction = database.transaction(MODELS, "readwrite");
            const store = transaction.objectStore(MODELS);
            for (const [key, model] of models) store.put(model, key);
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

function openDatabase(): Promise<IDBDatabase> {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(MODELS);
    return done(request);
}

function done<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error!);
    });
}
