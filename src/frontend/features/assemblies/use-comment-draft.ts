import { useSessionStorage } from "@mantine/hooks";

/** What's written and not sent yet, kept when its box closes or the page reloads. */
export function useCommentDraft<Draft = string>(
    /** What it's on. */
    about: string,
    empty: Draft
) {
    return useSessionStorage<Draft>({
        key: `comment-draft ${about}`,
        defaultValue: empty,
        getInitialValueInEffect: false
    });
}
