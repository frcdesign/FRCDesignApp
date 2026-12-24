/** Joining a solid to one it sits on, in brepkit's JSON for a solid: see `Solids.seated`. */

import type { Brep } from "./offset-faces.ts";

/**
 * `solid` and `on` as one, without `solid`'s face at `face`, whose outline is a hole in `on`'s at `beneath`. Its faces
 * are `solid`'s but that one, then `on`'s, in their order.
 */
export function joinedThrough(solid: Brep, on: Brep, face: number, beneath: number): Brep {
    const above = (items: readonly { id: number }[]) => Math.max(-1, ...items.map(({ id }) => id)) + 1;
    const [vertices, edges, faces] = [above(solid.vertices), above(solid.edges), above(solid.faces)];
    const contact = solid.faces[face]!;
    const moved = on.faces.map((each) => ({
        ...each,
        id: each.id + faces,
        outerWireEdges: each.outerWireEdges.map((edge) => edge + edges),
        innerWires: each.innerWires.map((wire) => ({ ...wire, edges: wire.edges.map((edge) => edge + edges) }))
    }));
    // The faces are opposite, so the outline already goes round the other way, as a hole's does
    moved[beneath]!.innerWires.push({ edges: contact.outerWireEdges, orientations: contact.outerWireOrientations });
    return {
        ...solid,
        vertices: [...solid.vertices, ...on.vertices.map((each) => ({ ...each, id: each.id + vertices }))],
        edges: [
            ...solid.edges,
            ...on.edges.map((each) => ({ ...each, id: each.id + edges, startVertex: each.startVertex + vertices, endVertex: each.endVertex + vertices }))
        ],
        faces: [...solid.faces.filter((each) => each !== contact), ...moved]
    };
}
