/** SHA-256 without waiting, which the browser's own can't do. */
const K = new Uint32Array(64);
const START = new Uint32Array(8);

/** The first 32 bits of the fraction of a prime's root, as SHA-256 is defined. */
function fractionOf(value: number): number {
    return ((value - Math.floor(value)) * 2 ** 32) >>> 0;
}

for (let prime = 2, found = 0; found < 64; prime++) {
    let isPrime = true;
    for (let by = 2; by * by <= prime; by++) {
        if (prime % by === 0) isPrime = false;
    }
    if (!isPrime) continue;
    if (found < 8) START[found] = fractionOf(Math.sqrt(prime));
    K[found++] = fractionOf(Math.cbrt(prime));
}

export function createHash(name: "sha256") {
    if (name !== "sha256") throw new Error(`There's no ${String(name)} here`);
    let bytes: Uint8Array = new Uint8Array();
    const hash = {
        update: (content: string | Uint8Array) => {
            bytes =
                typeof content === "string"
                    ? new TextEncoder().encode(content)
                    : content;
            return hash;
        },
        /** Always in hex. */
        digest: () => sha256(bytes)
    };
    return hash;
}

function sha256(bytes: Uint8Array): string {
    const state = START.slice();
    const words = new Uint32Array(64);
    const whole = bytes.length & ~63;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    for (let at = 0; at < whole; at += 64) addBlock(state, words, view, at);
    const left = bytes.subarray(whole);
    const end = new Uint8Array(left.length < 56 ? 64 : 128);
    end.set(left);
    end[left.length] = 0x80;
    const last = new DataView(end.buffer);
    last.setBigUint64(end.length - 8, BigInt(bytes.length) * 8n);
    for (let at = 0; at < end.length; at += 64) {
        addBlock(state, words, last, at);
    }
    return [...state]
        .map((word) => word.toString(16).padStart(8, "0"))
        .join("");
}

function addBlock(
    state: Uint32Array,
    w: Uint32Array,
    view: DataView,
    at: number
): void {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(at + i * 4);
    for (let i = 16; i < 64; i++) {
        const [a, b] = [w[i - 15], w[i - 2]];
        const s0 = turned(a, 7) ^ turned(a, 18) ^ (a >>> 3);
        const s1 = turned(b, 17) ^ turned(b, 19) ^ (b >>> 10);
        w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }
    let [a, b, c, d, e, f, g, h] = state;
    for (let i = 0; i < 64; i++) {
        const s1 = turned(e, 6) ^ turned(e, 11) ^ turned(e, 25);
        const one = (h + s1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const s0 = turned(a, 2) ^ turned(a, 13) ^ turned(a, 22);
        const two = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g;
        g = f;
        f = e;
        e = (d + one) | 0;
        d = c;
        c = b;
        b = a;
        a = (one + two) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((value, i) => (state[i] += value));
}

function turned(word: number, by: number): number {
    return (word >>> by) | (word << (32 - by));
}
