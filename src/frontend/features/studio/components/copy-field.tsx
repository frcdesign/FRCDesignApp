import {
    ActionIcon,
    CopyButton,
    Group,
    TextInput,
    Tooltip
} from "@mantine/core";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

interface CopyFieldProps {
    label: string;
    description?: string;
    value: string;
}

/** Text to copy whole, too long to read. */
export function CopyField(props: CopyFieldProps): ReactNode {
    const { label, description, value } = props;
    return (
        <Group gap="xs" align="flex-end">
            <TextInput
                label={label}
                description={description}
                value={value}
                readOnly
                flex={1}
                onFocus={(event) => event.currentTarget.select()}
            />
            <CopyButton value={value}>
                {({ copied, copy }) => (
                    <Tooltip label={copied ? m.studioCopied() : m.studioCopy()}>
                        <ActionIcon size="input-sm" onClick={copy}>
                            {copied ? (
                                <CheckIcon size={IconSize.MEDIUM} />
                            ) : (
                                <CopyIcon size={IconSize.MEDIUM} />
                            )}
                        </ActionIcon>
                    </Tooltip>
                )}
            </CopyButton>
        </Group>
    );
}
