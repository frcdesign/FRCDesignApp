import { Select, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import {
    COMMENT_TYPES,
    type CommentType
} from "../../../../../skill/src/assembly/comment.ts";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { commentTypeHelp, commentTypeName } from "../comment-type-name";

interface CommentTypeSelectProps {
    value: CommentType;
    onChange: (type: CommentType) => void;
    /** Whether there's something to try an experiment in a copy of. */
    canPropose: boolean;
}

/** Picks what a comment is after, which says how far an AI goes. */
export function CommentTypeSelect(props: CommentTypeSelectProps): ReactNode {
    const { value, onChange, canPropose } = props;
    return (
        <Select
            label={m.assemblyViewerCommentType()}
            description={commentTypeHelp(value)}
            value={value}
            onChange={(type) => type !== null && onChange(type)}
            data={COMMENT_TYPES.filter(
                (type) => canPropose || type !== "proposal"
            ).map((type) => ({ value: type, label: commentTypeName(type) }))}
            renderOption={({ option }) => (
                <Stack gap={0}>
                    <Text size="sm">{option.label}</Text>
                    <Text size="xs" c={StatusColor.DIMMED}>
                        {commentTypeHelp(option.value)}
                    </Text>
                </Stack>
            )}
            // All of them at once, to compare
            maxDropdownHeight="24rem"
            allowDeselect={false}
        />
    );
}
