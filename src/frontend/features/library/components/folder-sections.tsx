import { Accordion, Text, UnstyledButton } from "@mantine/core";
import { FolderSimpleIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import { SectionChevron } from "../../../components/app-section";
import { ItemTable } from "../../../components/item-row";
import { IconSize } from "../../../lib/style-constants";
import type { FolderSection } from "../folders";
import { InsertableCard } from "./insertable-card";
import styles from "../../../lib/styles.module.css";
import classes from "./folder-sections.module.css";

interface FolderSectionsProps {
    sections: FolderSection[];
}

/** A group's insertables under its document's folders, each folding from its title. */
export function FolderSections(props: FolderSectionsProps): ReactNode {
    const { sections } = props;
    // The closed ones, so a folder a new version adds starts open.
    const [closed, setClosed] = useState<string[]>([]);

    const toggle = (folder: string) =>
        setClosed(
            closed.includes(folder)
                ? closed.filter((each) => each !== folder)
                : [...closed, folder]
        );

    const folders = sections.flatMap((section) =>
        section.folder === undefined ? [] : [section.folder]
    );

    return (
        <Accordion
            multiple
            variant="unstyled"
            value={folders.filter((folder) => !closed.includes(folder))}
            classNames={{ content: classes.content }}
        >
            {sections.map((section) => {
                const rows = (
                    <div className={classes.rows}>
                        <ItemTable>
                            {section.insertables.map((insertable) => (
                                <InsertableCard
                                    key={insertable.id}
                                    insertable={insertable}
                                />
                            ))}
                        </ItemTable>
                    </div>
                );
                const { folder } = section;
                if (folder === undefined) {
                    return (
                        <div key="" className={classes.section}>
                            {rows}
                        </div>
                    );
                }
                return (
                    <Accordion.Item
                        key={folder}
                        value={folder}
                        className={classes.section}
                    >
                        <UnstyledButton
                            className={`${classes.control} interactive`}
                            onClick={() => toggle(folder)}
                        >
                            <FolderSimpleIcon
                                size={IconSize.SMALL}
                                className={`${styles.noShrink} ${styles.titleIcon}`}
                            />
                            <Text className={classes.title} truncate>
                                {folder}
                            </Text>
                            <SectionChevron
                                opened={!closed.includes(folder)}
                                size={IconSize.SMALL}
                            />
                        </UnstyledButton>
                        <Accordion.Panel>{rows}</Accordion.Panel>
                    </Accordion.Item>
                );
            })}
        </Accordion>
    );
}
