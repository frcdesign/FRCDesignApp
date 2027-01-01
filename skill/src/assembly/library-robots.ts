/** Robots that played, built into the app. A leaf: the app, the viewer and the command read it. */
import type { DesignRecord } from "../../../src/backend/features/aster/records-contract.ts";
import chillOut2025 from "../../../robots/chill-out-2025/robot.json" with { type: "json" };
import citrus2022 from "../../../robots/citrus-2022/robot.json" with { type: "json" };
import citrus2023 from "../../../robots/citrus-2023/robot.json" with { type: "json" };
import hawaiianKids2026 from "../../../robots/hawaiian-kids-2026/robot.json" with { type: "json" };
import jackInTheBot2025 from "../../../robots/2910-2025/robot.json" with { type: "json" };
import opRobotics2025 from "../../../robots/2056-2025/robot.json" with { type: "json" };

/** `robots/ID/robot.json`, whose `id` is in urls, so it never changes. */
export interface LibraryRobot {
    id: string;
    name: string;
    /** Its assembly, in the same folder. */
    file: string;
    record: Pick<DesignRecord, "season" | "results" | "cadUrl"> & {
        builtBy: number;
        /** Where the team released it, on Chief Delphi. */
        threadUrl: string;
        builtByName: string;
        /** Where its results are shown. */
        resultsUrl: string;
    };
}

export const LIBRARY_ROBOTS = [
    hawaiianKids2026,
    jackInTheBot2025,
    opRobotics2025,
    citrus2023,
    citrus2022,
    chillOut2025
] satisfies LibraryRobot[] as LibraryRobot[];
