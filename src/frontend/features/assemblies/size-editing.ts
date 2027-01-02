/** How someone tries another value for a size. */
export interface SizeEditing {
    /** While the robot is being built with the last one. */
    isBusy: boolean;
    /** Builds it with this value, by the size's id. Nothing is saved. */
    onTry: (size: string, value: number) => void;
}
