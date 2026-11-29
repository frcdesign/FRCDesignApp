/** Python's number formatting and a few of its numeric types, for output that must match the Python's byte for byte. */

function shortest(value: number): { negative: boolean; digits: string; exponent: number } {
    const [mantissa, exponent] = Math.abs(value).toExponential().split("e") as [string, string];
    return { negative: value < 0 || Object.is(value, -0), digits: mantissa.replace(".", ""), exponent: Number(exponent) };
}

function placeDigits(digits: string, exponent: number): string {
    if (exponent < 0) return "0." + "0".repeat(-exponent - 1) + digits;
    if (digits.length <= exponent + 1) return digits + "0".repeat(exponent + 1 - digits.length);
    return digits.slice(0, exponent + 1) + "." + digits.slice(exponent + 1);
}

function pyExponent(exponent: number): string {
    return (exponent < 0 ? "-" : "+") + String(Math.abs(exponent)).padStart(2, "0");
}

/** `repr(float(value))`: e.g. `1.0`, `0.3125`, `1e-05`, `1e+16`. */
export function pyFloatRepr(value: number): string {
    if (Number.isNaN(value)) return "nan";
    if (!Number.isFinite(value)) return value > 0 ? "inf" : "-inf";
    if (value === 0) return Object.is(value, -0) ? "-0.0" : "0.0";
    const { negative, digits, exponent } = shortest(value);
    const sign = negative ? "-" : "";
    if (exponent >= -4 && exponent < 16) {
        const fixed = placeDigits(digits, exponent);
        return sign + (fixed.includes(".") ? fixed : fixed + ".0");
    }
    const mantissa = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
    return `${sign}${mantissa}e${pyExponent(exponent)}`;
}

/** `repr` of a Python number that's an int where it's whole (as `int(value)` would make it), else a float. */
export function pyIntOrFloat(value: number): string {
    if (Number.isInteger(value)) return BigInt(value).toString();
    return pyFloatRepr(value);
}

/** `f"{value:g}"` (six significant digits). */
export function pyFormatG(value: number, precision = 6): string {
    if (Number.isNaN(value)) return "nan";
    if (!Number.isFinite(value)) return value > 0 ? "inf" : "-inf";
    if (value === 0) return Object.is(value, -0) ? "-0" : "0";
    const [mantissa, exponentText] = Math.abs(value).toExponential(precision - 1).split("e") as [string, string];
    const exponent = Number(exponentText);
    const sign = value < 0 ? "-" : "";
    const digits = mantissa.replace(".", "").replace(/0+$/, "") || "0";
    if (exponent >= -4 && exponent < precision) return sign + placeDigits(digits, exponent);
    const rest = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
    return `${sign}${rest}e${pyExponent(exponent)}`;
}

/** `round(value, digits)`, correctly rounded as Python's is. */
export function pyRound(value: number, digits: number): number {
    if (!Number.isFinite(value) || Math.abs(value) >= 1e21) return value;
    const rounded = Number(pyFixed(value, digits));
    return rounded === 0 && value < 0 ? -0 : rounded;
}

/** `f"{value:.{digits}f}"`: the exact value rounded to `digits` places, ties to even (toFixed breaks them upward). */
export function pyFixed(value: number, digits: number): string {
    const text = value.toFixed(digits);
    const exact = Math.abs(value).toFixed(100);
    const point = exact.indexOf(".");
    if (!/^50*$/.test(exact.slice(point + 1 + digits))) return text;
    const kept = digits ? exact.slice(0, point + 1 + digits) : exact.slice(0, point);
    if (Number(kept[kept.length - 1]) % 2 !== 0) return text;
    return (value < 0 ? "-" : "") + kept;
}

/** `round(value)`: to the nearest integer, ties to even. */
export function pyRoundInt(value: number): number {
    const floor = Math.floor(value);
    const fraction = value - floor;
    if (fraction > 0.5) return floor + 1;
    if (fraction < 0.5) return floor;
    return floor % 2 === 0 ? floor : floor + 1;
}

/** Python's `%` (the result takes the divisor's sign). */
export function pyMod(a: number, b: number): number {
    const result = a % b;
    return result !== 0 && result < 0 !== b < 0 ? result + b : result;
}

function gcd(a: bigint, b: bigint): bigint {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b) [a, b] = [b, a % b];
    return a;
}

/** Python's `fractions.Fraction`, as far as the definitions use it. */
export class Fraction {
    readonly numerator: bigint;
    readonly denominator: bigint;

    constructor(numerator: bigint | number, denominator: bigint | number = 1n) {
        let n = BigInt(numerator);
        let d = BigInt(denominator);
        if (d === 0n) throw new RangeError("Fraction with a zero denominator");
        if (d < 0n) [n, d] = [-n, -d];
        const divisor = gcd(n, d) || 1n;
        this.numerator = n / divisor;
        this.denominator = d / divisor;
    }

    /** `Fraction("1/4")`, `Fraction("0.031")`, `Fraction("2")`, or `Fraction(1.5)` (a float's exact value). */
    static from(value: string | number | Fraction): Fraction {
        if (value instanceof Fraction) return value;
        if (typeof value === "number") {
            if (Number.isInteger(value)) return new Fraction(BigInt(value));
            let denominator = 1n;
            let scaled = value;
            while (!Number.isInteger(scaled)) {
                scaled *= 2;
                denominator *= 2n;
            }
            return new Fraction(BigInt(scaled), denominator);
        }
        const text = value.trim();
        const match = /^([-+]?)(\d*)(?:\.(\d*))?(?:[eE]([-+]?\d+))?(?:\s*\/\s*(\d+))?$/.exec(text);
        if (!match || (match[2] === "" && !match[3])) throw new RangeError(`Invalid literal for Fraction: ${value}`);
        const [, sign, whole, decimals = "", exponent, over] = match;
        let numerator = BigInt((whole || "0") + decimals);
        let denominator = 10n ** BigInt(decimals.length);
        if (exponent) {
            const power = Number(exponent);
            if (power >= 0) numerator *= 10n ** BigInt(power);
            else denominator *= 10n ** BigInt(-power);
        }
        if (over) denominator *= BigInt(over);
        return new Fraction(sign === "-" ? -numerator : numerator, denominator);
    }

    add(other: Fraction | number): Fraction {
        const o = Fraction.from(other);
        return new Fraction(this.numerator * o.denominator + o.numerator * this.denominator, this.denominator * o.denominator);
    }

    sub(other: Fraction | number): Fraction {
        const o = Fraction.from(other);
        return new Fraction(this.numerator * o.denominator - o.numerator * this.denominator, this.denominator * o.denominator);
    }

    mul(other: Fraction | number): Fraction {
        const o = Fraction.from(other);
        return new Fraction(this.numerator * o.numerator, this.denominator * o.denominator);
    }

    div(other: Fraction | number): Fraction {
        const o = Fraction.from(other);
        return new Fraction(this.numerator * o.denominator, this.denominator * o.numerator);
    }

    compare(other: Fraction | number): number {
        const o = Fraction.from(other);
        const difference = this.numerator * o.denominator - o.numerator * this.denominator;
        return difference < 0n ? -1 : difference > 0n ? 1 : 0;
    }

    equals(other: Fraction | number): boolean {
        return this.compare(other) === 0;
    }

    /** `divmod(self, 1)`: its whole part (floored) and what's left. */
    divmodOne(): [bigint, Fraction] {
        let whole = this.numerator / this.denominator;
        if (this.numerator < 0n && whole * this.denominator !== this.numerator) whole -= 1n;
        return [whole, this.sub(new Fraction(whole))];
    }

    /** `float(self)`, correctly rounded. */
    toNumber(): number {
        if (this.denominator === 1n) return Number(this.numerator);
        // Correctly rounded via a decimal string long enough to pin the double down
        const negative = this.numerator < 0n;
        let n = negative ? -this.numerator : this.numerator;
        const whole = n / this.denominator;
        n %= this.denominator;
        let digits = "";
        for (let i = 0; i < 40; i++) {
            n *= 10n;
            digits += String(n / this.denominator);
            n %= this.denominator;
        }
        // A remainder past the digits kept breaks a tie upward
        const tail = n === 0n ? "" : "1";
        return Number(`${negative ? "-" : ""}${whole}.${digits}${tail}`);
    }

    /** `str(self)`: `7/16`, or `2` when whole. */
    toString(): string {
        return this.denominator === 1n ? String(this.numerator) : `${this.numerator}/${this.denominator}`;
    }
}

/** A dict keyed by values compared by a key string (Python's tuple and dataclass keys), in insertion order. */
export class KeyMap<K, V> {
    private entries_ = new Map<string, [K, V]>();

    constructor(
        private keyOf: (key: K) => string,
        entries: Iterable<[K, V]> = []
    ) {
        for (const [key, value] of entries) this.set(key, value);
    }

    get size(): number {
        return this.entries_.size;
    }

    has(key: K): boolean {
        return this.entries_.has(this.keyOf(key));
    }

    get(key: K): V | undefined {
        return this.entries_.get(this.keyOf(key))?.[1];
    }

    set(key: K, value: V): this {
        const id = this.keyOf(key);
        const existing = this.entries_.get(id);
        if (existing) existing[1] = value;
        else this.entries_.set(id, [key, value]);
        return this;
    }

    /** `setdefault`. */
    setDefault(key: K, make: () => V): V {
        const id = this.keyOf(key);
        const existing = this.entries_.get(id);
        if (existing) return existing[1];
        const value = make();
        this.entries_.set(id, [key, value]);
        return value;
    }

    delete(key: K): boolean {
        return this.entries_.delete(this.keyOf(key));
    }

    keys(): K[] {
        return [...this.entries_.values()].map(([key]) => key);
    }

    values(): V[] {
        return [...this.entries_.values()].map(([, value]) => value);
    }

    items(): [K, V][] {
        return [...this.entries_.values()].map(([key, value]) => [key, value]);
    }

    [Symbol.iterator](): Iterator<[K, V]> {
        return this.items()[Symbol.iterator]();
    }
}

/** A stable sort by a key compared as Python compares tuples of numbers, strings, booleans and Fractions. */
export function sortedByKey<T>(items: Iterable<T>, key: (item: T) => unknown[]): T[] {
    return [...items]
        .map((item) => ({ item, key: key(item) }))
        .sort((a, b) => compareKeys(a.key, b.key))
        .map(({ item }) => item);
}

export function compareKeys(a: readonly unknown[], b: readonly unknown[]): number {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
        const order = compareValue(a[i], b[i]);
        if (order !== 0) return order;
    }
    return a.length - b.length;
}

function compareValue(a: unknown, b: unknown): number {
    if (a instanceof Fraction || b instanceof Fraction) {
        return Fraction.from(a as number | Fraction).compare(b as number | Fraction);
    }
    if (Array.isArray(a) && Array.isArray(b)) return compareKeys(a, b);
    if (typeof a === "boolean" || typeof b === "boolean") return Number(a) - Number(b);
    if (typeof a === "number" && typeof b === "number") return a < b ? -1 : a > b ? 1 : 0;
    const x = String(a);
    const y = String(b);
    return x < y ? -1 : x > y ? 1 : 0;
}
