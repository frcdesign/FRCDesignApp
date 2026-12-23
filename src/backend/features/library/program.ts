import { LibraryId } from "./library-id";

/** The competition a library's parts, and the app's picker, are for. */
export enum Program {
    FRC = "FRC",
    FTC = "FTC"
}

/** Which competition each library serves. */
export const LIBRARY_PROGRAM: Record<LibraryId, Program> = {
    [LibraryId.FRC_DESIGN_LIB]: Program.FRC,
    [LibraryId.MKCAD]: Program.FRC,
    [LibraryId.CONFIG_LIB]: Program.FTC
};
