/**
 * The solids of mecanum and vectored intake wheels that are neither turned nor prisms, as `lib/measureMecanum.ts`
 * reports them, measured by hand off their STEP files: each a revolve or an extrude, with cuts, in the wheel's frame.
 * A family of wheels to a file.
 */

import type { MecanumSolid } from "./mecanum.ts";
import { SOLIDS as HD4 } from "./mecanumHand/hd4.ts";
import { SOLIDS as MK8 } from "./mecanumHand/mk8.ts";
import { SOLIDS as SR6 } from "./mecanumHand/sr6.ts";
import { SOLIDS as TTB } from "./mecanumHand/ttb.ts";
import { SOLIDS as VECTORED225 } from "./mecanumHand/vectored225.ts";
import { SOLIDS as WCP } from "./mecanumHand/wcp.ts";

export const HAND_MEASURED: Record<string, MecanumSolid[]> = { ...HD4, ...SR6, ...MK8, ...VECTORED225, ...TTB, ...WCP };
