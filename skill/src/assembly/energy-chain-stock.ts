/** The energy chains teams buy, in millimeters, from each vendor's own page. */
export interface ChainStock {
    vendor: string;
    partNumber: string;
    name: string;
    url: string;
    /** From one link to the next. */
    pitch: number;
    /** The tightest it bends, to the middle of its links. */
    bend: number;
    /** Across a link, then its height, from outside. */
    size: [number, number];
    /** The room for wires inside it. */
    inside: [number, number];
    gramsPerLink?: number;
    /** How many links a length of it has. igus counts out as many as you order. */
    soldLinks?: number;
    /** What bolts its ends down. */
    brackets?: string;
}

interface Series {
    name: string;
    url: string;
    pitch: number;
    brackets: string;
    height: number;
    insideHeight: number;
    bends: number[];
    /** By its inside width: its outside one, then kilograms a meter. */
    widths: Record<number, [outside: number, kgPerMeter: number]>;
}

const IGUS: Series[] = [
    {
        name: "045",
        url: "https://www.igus.com/us/pdf/s045.pdf",
        pitch: 13,
        brackets: "0450",
        height: 12.5,
        insideHeight: 10.3,
        bends: [18, 28, 38],
        widths: {
            6: [12, 0.09],
            10: [16, 0.1],
            16: [22, 0.11],
            20: [26, 0.13],
            30: [36, 0.16],
            64: [70, 0.19]
        }
    },
    {
        name: "E06",
        url: "https://www.igus.com/us/pdf/se06.pdf",
        pitch: 20,
        brackets: "060",
        height: 15,
        insideHeight: 10.7,
        bends: [18, 28, 38],
        widths: { 10: [16.5, 0.14], 16: [22.5, 0.16], 20: [26.5, 0.18] }
    },
    {
        name: "E08",
        url: "https://www.igus.com/us/pdf/se08.pdf",
        pitch: 20,
        brackets: "080",
        height: 19.3,
        insideHeight: 14.6,
        bends: [28, 38, 48],
        widths: {
            10: [18.2, 0.21],
            16: [24.2, 0.24],
            20: [28.2, 0.25],
            30: [38.2, 0.28],
            40: [48.2, 0.31],
            50: [58.2, 0.37]
        }
    }
];

const igus = IGUS.flatMap(
    ({ name, url, pitch, height, insideHeight, brackets, ...series }) =>
        Object.entries(series.widths).flatMap(
            ([width, [outside, kgPerMeter]]) =>
                series.bends.map((bend): ChainStock => {
                    const partNumber = `${name}-${width}-0${bend}-0`;
                    return {
                        vendor: "igus",
                        partNumber,
                        name: `${partNumber} energy chain`,
                        url,
                        pitch,
                        bend,
                        size: [outside, height],
                        inside: [Number(width), insideHeight],
                        gramsPerLink: kgPerMeter * pitch,
                        brackets: `${brackets}-${width}-12`
                    };
                })
        )
);

/** Only ones that bend one way, as those that hang in a loop do. */
export const CHAIN_STOCK: readonly ChainStock[] = [
    ...igus,
    {
        ...igus.find(({ partNumber }) => partNumber === "E08-30-028-0")!,
        vendor: "AndyMark",
        partNumber: "am-4695",
        name: "igus E08-30-028-0 energy chain",
        url: "https://andymark.com/products/igus-energy-chain",
        soldLinks: 30,
        brackets: "am-4696"
    },
    ...(
        [
            ["WCP-0157", "15mm x 30mm", 39.4, 30.4],
            ["WCP-0159", "15mm x 45mm", 49.3, 40.3]
        ] as const
    ).map(
        ([partNumber, title, across, inside]): ChainStock => ({
            vendor: "WCP",
            partNumber,
            name: `${title} Semi-Enclosed Energy Chain`,
            url: "https://wcproducts.com/products/cable-carriers",
            pitch: 20,
            bend: 27.94,
            size: [across, 19.5],
            inside: [inside, 15],
            soldLinks: 50
        })
    )
];
