/** Things joined in pairs or more, as the groups they make. */
export class Groups<T> {
    private readonly groupOf = new Map<T, Set<T>>();

    of(each: T): Set<T> {
        let group = this.groupOf.get(each);
        if (group === undefined) {
            group = new Set([each]);
            this.groupOf.set(each, group);
        }
        return group;
    }

    join(all: readonly T[]): void {
        if (!all.length) return;
        const first = this.of(all[0]);
        for (const each of all) {
            const other = this.of(each);
            if (other === first) continue;
            for (const one of other) {
                first.add(one);
                this.groupOf.set(one, first);
            }
        }
    }
}
