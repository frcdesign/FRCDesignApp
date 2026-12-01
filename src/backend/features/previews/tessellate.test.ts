import { describe, expect, it } from "vitest";
import {
    decodePreviewMesh,
    DEFAULT_PREVIEW_COLOR,
    encodePreviewMesh
} from "./contract";
import { toPreviewMesh } from "./tessellate";

/** Two triangles sharing an edge, a unit square in z = 0, facing +Z. */
const SQUARE = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 0, 0],
    [1, 1, 0],
    [0, 1, 0]
];
const UP = [0, 0, 1];

const facets = (points: number[][]) => [
    {
        vertices: points.slice(0, 3),
        normals: [UP, UP, UP]
    },
    {
        vertices: points.slice(3, 6),
        normals: [UP, UP, UP]
    }
];

const EDGES = [
    {
        id: "JHC",
        edges: [
            {
                id: "JHD",
                vertices: [
                    [0, 0, 0],
                    [1, 0, 0],
                    [1, 1, 0]
                ]
            }
        ]
    }
];

describe("toPreviewMesh", () => {
    it("merges vertices facets share, keeping every triangle", () => {
        const mesh = toPreviewMesh(
            [{ id: "JHC", faces: [{ id: "JHF", facets: facets(SQUARE) }] }],
            EDGES
        );

        expect(mesh.positions).toHaveLength(4 * 3);
        expect(mesh.indices).toHaveLength(6);
        expect(Array.from(mesh.normals.slice(0, 3))).toEqual(UP);
        // A polyline of three points is two segments.
        expect(mesh.edges).toHaveLength(2 * 2 * 3);
    });

    it("reads bodies under `bodies` and points written as objects", () => {
        const asObject = ([x, y, z]: number[]) => ({ x, y, z });
        const faces = {
            bodies: [
                {
                    faces: [
                        {
                            facets: [
                                {
                                    vertices: SQUARE.slice(0, 3).map(asObject),
                                    normal: asObject(UP)
                                }
                            ]
                        }
                    ]
                }
            ]
        };

        const mesh = toPreviewMesh(faces, { bodies: EDGES });

        expect(mesh.indices).toHaveLength(3);
        expect(Array.from(mesh.normals.slice(0, 3))).toEqual(UP);
        expect(mesh.edges).toHaveLength(12);
    });

    it("reads corners from a body's index table", () => {
        const mesh = toPreviewMesh(
            [
                {
                    facetPoints: [
                        [0, 0, 0],
                        [1, 0, 0],
                        [0, 1, 0]
                    ],
                    faces: [{ facets: [{ indices: [0, 1, 2] }] }]
                }
            ],
            []
        );

        expect(Array.from(mesh.positions)).toEqual([0, 0, 0, 1, 0, 0, 0, 1, 0]);
        // No normal sent: the facet's own, from its winding.
        expect(Array.from(mesh.normals.slice(0, 3))).toEqual(UP);
    });

    it("groups triangles by their face's color, else their body's", () => {
        const mesh = toPreviewMesh(
            [
                {
                    color: "#ff0000",
                    faces: [
                        { facets: facets(SQUARE) },
                        {
                            appearance: { color: [0, 0, 255], opacity: 128 },
                            facets: facets(SQUARE).slice(0, 1)
                        }
                    ]
                },
                { faces: [{ facets: facets(SQUARE).slice(0, 1) }] }
            ],
            []
        );

        expect(mesh.groups).toEqual([
            { start: 0, count: 6, color: [1, 0, 0, 1] },
            { start: 6, count: 3, color: [0, 0, 1, 128 / 255] },
            { start: 9, count: 3, color: DEFAULT_PREVIEW_COLOR }
        ]);
    });

    it.each([
        ["bytes, dark ones too", [1, 1, 1], [1 / 255, 1 / 255, 1 / 255, 1]],
        ["signed bytes", [-1, 0, -128], [1, 0, 128 / 255, 1]],
        ["base64 bytes", btoa("ÿ\u0000\u0080"), [1, 0, 128 / 255, 1]],
        ["hex without its #", "c0c0c0", [192 / 255, 192 / 255, 192 / 255, 1]],
        // Base64 of more than four bytes is no color
        [
            "the default",
            btoa("\u0001\u0002\u0003\u0004\u0005"),
            DEFAULT_PREVIEW_COLOR
        ]
    ])("reads an appearance's color as %s", (_name, color, expected) => {
        const mesh = toPreviewMesh(
            [{ appearance: { color }, faces: [{ facets: facets(SQUARE) }] }],
            []
        );

        expect(mesh.groups[0]?.color).toEqual(expected);
    });

    it("takes an appearance's rgbaColor, alpha and all", () => {
        const mesh = toPreviewMesh(
            [
                {
                    appearance: {
                        rgbaColor: [0, 255, 0, 51],
                        color: [9, 9, 9]
                    },
                    faces: [{ facets: facets(SQUARE) }]
                }
            ],
            []
        );

        expect(mesh.groups[0]?.color).toEqual([0, 1, 0, 51 / 255]);
    });

    it("answers an empty mesh for an answer it can't read", () => {
        const mesh = toPreviewMesh({ message: "Not found" }, undefined);

        expect(mesh.indices).toHaveLength(0);
        expect(mesh.edges).toHaveLength(0);
    });
});

describe("the preview mesh format", () => {
    it("round-trips a mesh", () => {
        const mesh = toPreviewMesh(
            [{ color: [255, 0, 51], faces: [{ facets: facets(SQUARE) }] }],
            EDGES
        );

        const decoded = decodePreviewMesh(encodePreviewMesh(mesh));

        expect(decoded).toEqual(mesh);
    });

    it.each([
        ["too short", new ArrayBuffer(8)],
        ["the wrong magic", new Uint32Array([1, 1, 0, 0, 0, 0]).buffer],
        [
            "an index past its vertices",
            encodePreviewMesh({
                positions: new Float32Array(3),
                normals: new Float32Array(3),
                indices: Uint32Array.from([0, 0, 1]),
                edges: new Float32Array(0),
                groups: []
            })
        ],
        [
            "a group past its indices",
            encodePreviewMesh({
                positions: new Float32Array(9),
                normals: new Float32Array(9),
                indices: Uint32Array.from([0, 1, 2]),
                edges: new Float32Array(0),
                groups: [{ start: 0, count: 6, color: DEFAULT_PREVIEW_COLOR }]
            })
        ]
    ])("refuses %s", (_name, buffer) => {
        expect(decodePreviewMesh(buffer)).toBeUndefined();
    });
});
