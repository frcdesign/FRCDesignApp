/** Tests for reading profiles out of STEP files. */

import { describe, expect, it } from "vitest";
import { Arc, FitSpline, Line } from "../src/cli/sketches.ts";
import { StepError, StepFile } from "../src/cli/step.ts";

// A planar face at z = 1mm bounded by a quarter circle, a cubic Bezier, and a line, in millimeters
const STEP = `ISO-10303-21;
HEADER;
FILE_NAME('test.step', '', (''), (''), '', '', '');
ENDSEC;
DATA;
#1 = CARTESIAN_POINT('', (0., 0., 1.));
#2 = DIRECTION('', (0., 0., 1.));
#3 = DIRECTION('', (1., 0., 0.));
#4 = AXIS2_PLACEMENT_3D('', #1, #2, #3);
#5 = PLANE('', #4);
#10 = CARTESIAN_POINT('', (1., 0., 1.));
#11 = VERTEX_POINT('', #10);
#12 = CARTESIAN_POINT('', (0., 1., 1.));
#13 = VERTEX_POINT('', #12);
#14 = CARTESIAN_POINT('', (-1., 0., 1.));
#15 = VERTEX_POINT('', #14);
#20 = CIRCLE('', #4, 1.);
#21 = EDGE_CURVE('', #11, #13, #20, .T.);
#31 = CARTESIAN_POINT('', (-0.5, 1.2, 1.));
#32 = CARTESIAN_POINT('', (-1., 0.5, 1.));
#34 = B_SPLINE_CURVE_WITH_KNOTS('', 3, (#12, #31, #32, #14), .UNSPECIFIED., .F., .F., (4, 4), (0., 1.), .UNSPECIFIED.);
#35 = EDGE_CURVE('', #13, #15, #34, .T.);
#41 = VECTOR('', #3, 2.);
#40 = LINE('', #14, #41);
#42 = EDGE_CURVE('', #15, #11, #40, .T.);
#50 = ORIENTED_EDGE('', *, *, #21, .T.);
#51 = ORIENTED_EDGE('', *, *, #35, .T.);
#52 = ORIENTED_EDGE('', *, *, #42, .T.);
#53 = EDGE_LOOP('', (#50, #51, #52));
#54 = FACE_OUTER_BOUND('', #53, .T.);
#55 = ADVANCED_FACE('', (#54), #5, .T.);
#60 = ( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI., .METRE.) );
#61 = ( GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNIT_ASSIGNED_CONTEXT((#60)) REPRESENTATION_CONTEXT('', '') );
#62 = ADVANCED_BREP_SHAPE_REPRESENTATION('', (#55), #61);
ENDSEC;
END-ISO-10303-21;
`;

const MM = 1 / 25.4;

const step = (): StepFile => new StepFile(STEP);

describe("STEP files", () => {
    it("units", () => {
        expect(step().inchesPerUnit).toBeCloseTo(MM, 12);
    });

    it("profile", () => {
        const [arc, spline, line] = step().profile({ tolerance: 1e-6 });
        expect(arc).toBeInstanceOf(Arc);
        expect(spline).toBeInstanceOf(FitSpline);
        expect(line).toBeInstanceOf(Line);
        const a = arc as Arc;
        const s = spline as FitSpline;
        const l = line as Line;
        // The arc goes counterclockwise from (1, 0) to (0, 1)
        expect(a.mid.x).toBeCloseTo(MM * Math.sqrt(0.5), 12);
        expect(a.mid.y).toBeCloseTo(MM * Math.sqrt(0.5), 12);
        // Each entity ends exactly where the next starts, so the profile closes
        expect(s.start.equals(a.end) && s.end.equals(l.start) && l.end.equals(a.start)).toBe(true);
        // The spline's points lie on the Bezier
        const control = [
            [0, 1],
            [-0.5, 1.2],
            [-1, 0.5],
            [-1, 0]
        ];
        const bezier = (t: number): [number, number] => {
            const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
            return [0, 1].map((c) => MM * weights.reduce((sum, w, i) => sum + w * control[i]![c]!, 0)) as [number, number];
        };
        const curve = Array.from({ length: 2001 }, (_, i) => bezier(i / 2000));
        for (const point of s.points) {
            expect(Math.min(...curve.map(([x, y]) => Math.hypot(point.x - x, point.y - y)))).toBeLessThan(1e-5);
        }
        expect(s.points.length).toBeGreaterThanOrEqual(3);
    });

    it("profile needs a face", () => {
        expect(() => step().profile({ z: 5 })).toThrow(StepError);
        expect(() => step().profile({ z: 5 })).toThrow(/z = 5/);
        expect(step().profile({ z: 1 * MM }).length).toBe(3);
    });

    it("trimmed", () => {
        // A second solid's entities, which the face doesn't need
        const extra = new StepFile(
            STEP.replace("ENDSEC;\nEND", "#70 = CARTESIAN_POINT('', (5., 5., 5.));\n#71 = VERTEX_POINT('', #70);\nENDSEC;\nEND")
        );
        const kept = new StepFile(extra.trimmed());
        expect(kept.entities.has(70)).toBe(false);
        expect(kept.entities.has(55)).toBe(true);
        expect(kept.inchesPerUnit).toBeCloseTo(MM, 12);
        expect(kept.profile({ tolerance: 1e-6 })).toEqual(step().profile({ tolerance: 1e-6 }));
    });
});
