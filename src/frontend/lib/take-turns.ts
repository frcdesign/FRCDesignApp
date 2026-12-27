/** Runs at most this many at once, the rest in the order they were asked for. */
export function takeTurns(atOnce: number) {
    const waiting: (() => void)[] = [];
    let running = 0;
    return async <Value>(run: () => Promise<Value>): Promise<Value> => {
        if (running >= atOnce) {
            await new Promise<void>((start) => waiting.push(start));
        } else {
            running += 1;
        }
        try {
            return await run();
        } finally {
            const next = waiting.shift();
            // Its turn is handed over, so nothing can come in between
            if (next) next();
            else running -= 1;
        }
    };
}
