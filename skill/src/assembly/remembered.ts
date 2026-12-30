/** Answers kept for as long as they're still asked for: once there are many, those not asked since the last time are let go of. */
export class Remembered<Key, Value> {
    private recent = new Map<Key, { value: Value }>();
    private older = new Map<Key, { value: Value }>();

    constructor(private readonly most: number) {}

    get(key: Key, make: () => Value): Value {
        let found = this.recent.get(key);
        if (found) return found.value;
        found = this.older.get(key) ?? { value: make() };
        if (this.recent.size >= this.most) {
            this.older = this.recent;
            this.recent = new Map();
        }
        this.recent.set(key, found);
        return found.value;
    }
}
