// Every block, a file of them per FRCDesignLib tab, in the order its Elevator Blocks folder lists them; the first is the
// studio's default
import type { Block } from "../block.ts";
import { BLOCKS as REV_BEARING_BLOCK } from "./revBearingBlock.ts";
import { BLOCKS as REV_CLAMPING } from "./revClamping.ts";
import { BLOCKS as REV_MAXLIFT_END } from "./revMaxLiftEnd.ts";
import { BLOCKS as REV_MAXLIFT_FACE } from "./revMaxLiftFace.ts";
import { BLOCKS as SDS_BEARING_BLOCK } from "./sdsBearingBlock.ts";
import { BLOCKS as TTB_BEARING_BLOCK } from "./ttbBearingBlock.ts";
import { BLOCKS as WCP_ALIGNMENT_PIN } from "./wcpAlignmentPin.ts";
import { BLOCKS as WCP_BELT_IN_TUBE } from "./wcpBeltInTube.ts";
import { BLOCKS as WCP_CLAMPING } from "./wcpClamping.ts";
import { BLOCKS as WCP_CORNER } from "./wcpCorner.ts";
import { BLOCKS as WCP_INLINE } from "./wcpInline.ts";
import { BLOCKS as WCP_INLINE_CLAMPING } from "./wcpInlineClamping.ts";
import { BLOCKS as WCP_PLATE } from "./wcpPlate.ts";

export const BLOCKS: Block[] = [
    ...WCP_BELT_IN_TUBE,
    ...WCP_ALIGNMENT_PIN,
    ...WCP_PLATE,
    ...WCP_INLINE,
    ...WCP_INLINE_CLAMPING,
    ...WCP_CLAMPING,
    ...WCP_CORNER,
    ...SDS_BEARING_BLOCK,
    ...TTB_BEARING_BLOCK,
    ...REV_BEARING_BLOCK,
    ...REV_CLAMPING,
    ...REV_MAXLIFT_FACE,
    ...REV_MAXLIFT_END
];
