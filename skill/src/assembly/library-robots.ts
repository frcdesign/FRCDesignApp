/** Robots that played, built into the app, and what's worth copying on each. A leaf: the app, the viewer and the command read it. */
import type { ProvenMethod } from "../../../src/backend/features/aster/methods-contract.ts";
import chillOut2025 from "../../../robots/chill-out-2025/robot.json" with { type: "json" };
import citrus2022 from "../../../robots/citrus-2022/robot.json" with { type: "json" };
import citrus2023 from "../../../robots/citrus-2023/robot.json" with { type: "json" };
import jackInTheBot2025 from "../../../robots/2910-2025/robot.json" with { type: "json" };
import type { TopicId } from "./topics.ts";

/** `robots/ID/robot.json`, whose `id` and methods' ids are in urls, so they never change. */
export type LibraryRobot = Pick<ProvenMethod["robot"], "id" | "name"> & {
    /** Its assembly, in the same folder. */
    file: string;
    record: Pick<ProvenMethod["robot"], "season" | "results" | "cadUrl"> & {
        builtBy: number;
        /** Where the team released it, on Chief Delphi. */
        threadUrl: string;
        builtByName: string;
        /** Where its results are shown. */
        resultsUrl: string;
    };
    /** Its mechanisms, to open for what they're about. */
    models: (Pick<ProvenMethod, "topic" | "parts"> & { file: string })[];
    methods: (Pick<
        ProvenMethod,
        | "id"
        | "topic"
        | "title"
        | "works"
        | "change"
        | "file"
        | "parts"
        | "view"
    > & {
        /** In the folder's `pictures`: a JPEG, or a WebP of a view that plays. */
        picture: string;
    })[];
};

export const LIBRARY_ROBOTS = [
    chillOut2025,
    jackInTheBot2025,
    citrus2023,
    citrus2022
] as LibraryRobot[];

/** Where the app serves a method's picture. */
export function libraryPicturePath(robotId: string, picture: string): string {
    return `/library-robots/${robotId}/${picture}`;
}

/** What's worth copying on each, the newest season first. */
export const LIBRARY_METHODS: ProvenMethod[] = LIBRARY_ROBOTS.flatMap(
    ({ id, name, record, methods }) =>
        methods.map(({ picture, ...method }) => ({
            ...method,
            picture: libraryPicturePath(id, picture),
            robot: { id, name, isPublic: true, ...record },
            isApproved: true,
            at: ""
        }))
);

/** A library robot's own model of something, whether or not a method says anything of it. */
export type LibraryModel = LibraryRobot["models"][number] & {
    /** Its assembly's name. */
    title: string;
    robot: ProvenMethod["robot"];
};

export function libraryModelsOn(topic: TopicId | undefined): LibraryModel[] {
    return LIBRARY_ROBOTS.flatMap(({ id, name, record, models }) =>
        models
            .filter((model) => model.topic === topic)
            .map((model) => ({
                ...model,
                title: model.file.replace(".assembly.json", ""),
                robot: { id, name, isPublic: true, ...record }
            }))
    );
}

export function libraryMethodsOn(topic: TopicId | undefined): ProvenMethod[] {
    return LIBRARY_METHODS.filter(
        (method) => topic === undefined || method.topic === topic
    );
}
