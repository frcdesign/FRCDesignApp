// WCP-2115 #10-32 x .156" L Alignment Pin, FRCDesignLib's "Elevator Block Alignment Pin (WCP)", from WCP's STEP
// (WCP-2115.STEP). It screws into a block's tapped hole, its plain end locating the next part.
// Kit frame: its axis is Z, the step between its thread and its pin on XY at the origin, the pin up +Z, the thread down.
import type { Block } from "../block.ts";
import type { P2 } from "../blockGeometry.ts";
import { cut, polygon, prism, revolved } from "../blockGeometry.ts";

const THREAD = 0.166;
const PIN = 0.178;
// A 3/32 in hex socket in the pin's end
const SOCKET_ACROSS = 0.094;
const SOCKET_DEPTH = 0.099;

const socket = polygon(
    Array.from({ length: 6 }, (_, i): P2 => {
        const r = SOCKET_ACROSS / Math.sqrt(3);
        const a = (i * Math.PI) / 3;
        return [r * Math.cos(a), r * Math.sin(a)];
    })
);

export const BLOCKS: Block[] = [
    {
        vendor: "WCP",
        blockType: { id: "ALIGNMENT_PIN", name: "Alignment pin" },
        choices: [],
        name: "#10-32 x .156\" L Alignment Pin (Steel, Black Oxide)",
        partNumber: "WCP-2115",
        kit: {
            bodies: [
                {
                    name: "#10-32 x 0.156\" L Alignment Pin (Steel, Black Oxide)",
                    vendor: "West Coast Products",
                    partNumber: "WCP-2115",
                    material: "STEEL",
                    color: [40, 40, 40],
                    steps: [
                        // The #10-32 thread at its pitch diameter, so it weighs what WCP's threaded model does, then the 0.194 in pin
                        revolved([0, 0, -THREAD], [0, 0, 1], [
                            [0, 0],
                            [0.072, 0],
                            [0.086, 0.014],
                            [0.086, THREAD],
                            [0.097, THREAD],
                            [0.097, THREAD + PIN],
                            [0, THREAD + PIN]
                        ]),
                        cut(prism("z", [PIN - SOCKET_DEPTH, PIN], [socket]))
                    ]
                }
            ],
            bearings: [],
            screws: []
        }
    }
];
