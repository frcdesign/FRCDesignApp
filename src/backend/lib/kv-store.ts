/**
 * Every KV key belongs to one of these, so the namespace stays a set of
 * declared stores rather than keys written from anywhere. Values are JSON.
 */
export interface KvStore<T> {
    get(kv: KVNamespace, id: string): Promise<T | undefined>;
    put(kv: KVNamespace, id: string, value: T): Promise<void>;
    delete(kv: KVNamespace, id: string): Promise<void>;
    /** The ids starting with `idPrefix`. KV's listing lags writes by up to a minute. */
    list(kv: KVNamespace, idPrefix: string): Promise<string[]>;
}

interface KvStoreOptions {
    /** Omitted, entries last until deleted. */
    ttlSeconds?: number;
    /** A read KV fails throws, for a store where a miss means more than asking again. */
    throwsOnFailedRead?: boolean;
}

export function kvStore<T>(
    prefix: string,
    options: KvStoreOptions = {}
): KvStore<T> {
    const key = (id: string) => `${prefix}:${id}`;
    return {
        async get(kv, id) {
            try {
                return (await kv.get<T>(key(id), "json")) ?? undefined;
            } catch (error) {
                // A SyntaxError was written in another shape; a miss is what to make of it.
                if (
                    options.throwsOnFailedRead &&
                    !(error instanceof SyntaxError)
                ) {
                    throw error;
                }
                return undefined;
            }
        },
        put(kv, id, value) {
            return kv.put(key(id), JSON.stringify(value), {
                expirationTtl: options.ttlSeconds
            });
        },
        delete(kv, id) {
            return kv.delete(key(id));
        },
        async list(kv, idPrefix) {
            const ids: string[] = [];
            let cursor: string | undefined;
            do {
                const page = await kv.list({ prefix: key(idPrefix), cursor });
                ids.push(
                    ...page.keys.map((each) => each.name.slice(key("").length))
                );
                cursor = page.list_complete ? undefined : page.cursor;
            } while (cursor);
            return ids;
        }
    };
}

/**
 * For a cache of Onshape's answers: a write that fails, as a second write to a
 * key within a second does, is a miss later rather than a failed request.
 */
export async function putQuietly<T>(
    store: KvStore<T>,
    kv: KVNamespace,
    id: string,
    value: T
): Promise<void> {
    try {
        await store.put(kv, id, value);
    } catch (error) {
        console.warn(`Failed to cache ${id}`, error);
    }
}
