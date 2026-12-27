import { useMediaQuery } from "@mantine/hooks";

/**
 * Whether the window is at least this wide, for a control with a roomier form
 * and a narrower one. Read on the first render rather than an effect a frame
 * later, which would show the wrong form and swap it.
 */
export function useHasRoom(minWidth: number): boolean {
    return useMediaQuery(`(min-width: ${minWidth}px)`, false, {
        getInitialValueInEffect: false
    });
}

/** Whether the window is a phone held upright, for a page made for a whole window. */
export function useIsNarrow(): boolean {
    return useMediaQuery("(max-width: 700px)", false, {
        getInitialValueInEffect: false
    });
}

/** Whether the window is a phone, held either way. */
export function useIsPhone(): boolean {
    // One query, or turning it would briefly match neither
    return useMediaQuery(
        "(max-width: 700px), (max-height: 500px) and (pointer: coarse)",
        false,
        { getInitialValueInEffect: false }
    );
}

export function useIsTouchscreen(): boolean {
    return useMediaQuery("(pointer: coarse)", false, {
        getInitialValueInEffect: false
    });
}

/**
 * Whether a short list should search as it's typed in. On a touchscreen a
 * search field opens the keyboard, which moves the field out from under its list.
 */
export function useSearchesSelects(): boolean {
    return !useIsTouchscreen();
}
