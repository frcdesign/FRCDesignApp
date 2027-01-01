/** Marking the wiki's own articles green, yellow or red, for its admins. */
import { createContext, useContext } from "react";
import {
    AccessLevel,
    isWithinAccessLevel
} from "@backend/features/auth/access-level";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import type {
    Mark,
    ReviewedPiece
} from "../../../../skill/src/assembly/article-marks.ts";
import { isArticleId } from "../../../../skill/src/assembly/read-article.ts";
import { useEveryLibraryAccess } from "../auth/access-level";
import { useArticleReviewsQuery, useMarkArticleMutation } from "./queries";

/** Whoever comments on Aster's own articles, and marks them. */
export function useIsWikiAdmin(): boolean {
    const access = useEveryLibraryAccess()[DEFAULT_LIBRARY];
    // Whatever it's viewed as, as on an example robot
    return (
        access.signedIn &&
        isWithinAccessLevel(AccessLevel.ADMIN, access.maxAccessLevel)
    );
}

/** By topic. Undefined for whoever isn't an admin. */
export function useReviews(): Record<string, ReviewedPiece[]> | undefined {
    const isAdmin = useIsWikiAdmin();
    const { data } = useArticleReviewsQuery(isAdmin);
    return isAdmin ? data?.reviews : undefined;
}

export interface Review {
    topic: string;
    pieces: ReviewedPiece[];
    mark: (target: string, mark: Mark | undefined) => void;
    /** Keeps the mark of a piece that changed since. */
    keep: (piece: string) => void;
    /** What's being saved. */
    saving?: string;
}

/** An article being reviewed. Undefined for a team's own, and for whoever isn't an admin. */
export function useReview(topic: string, version: number): Review | undefined {
    const pieces = useReviews()?.[topic];
    const { mutate, isPending, variables } = useMarkArticleMutation(topic);
    if (!pieces || !isArticleId(topic)) return undefined;
    const saved =
        variables && "piece" in variables ? variables.piece : variables?.target;
    return {
        topic,
        pieces,
        mark: (target, mark) => mutate({ version, target, mark: mark ?? null }),
        keep: (piece) => mutate({ version, piece }),
        saving: isPending ? saved : undefined
    };
}

const ReviewContext = createContext<Review | undefined>(undefined);

export const ReviewProvider = ReviewContext.Provider;

export function useOpenReview(): Review | undefined {
    return useContext(ReviewContext);
}
