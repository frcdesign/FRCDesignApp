import { ActionIcon, FileButton, Menu } from "@mantine/core";
import {
    DotsThreeIcon,
    DownloadSimpleIcon,
    FileArrowUpIcon,
    TrashIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useRef } from "react";
import type { Article } from "../../../../../skill/src/assembly/articles.ts";
import { openDeleteConfirm } from "../../../components/alerts";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { saveArticleFile } from "../article-file";
import { ARTICLES_URL } from "../navigation";
import {
    useArticlesQuery,
    useDeleteArticleMutation,
    useReplaceArticleMutation
} from "../queries";

interface ArticleMenuProps {
    /** A team's own. */
    id: string;
    article: Article;
}

/** What a team does with its own article: takes its file, sends it back changed, or deletes it. */
export function ArticleMenu(props: ArticleMenuProps): ReactNode {
    const { id, article } = props;
    const navigate = useNavigate();
    const { data } = useArticlesQuery();
    const replace = useReplaceArticleMutation(id, article.version);
    const remove = useDeleteArticleMutation(id);
    const resetRef = useRef<() => void>(null);
    const canDelete = data?.mine?.find((each) => each.id === id)?.canDelete;
    const confirmDelete = () =>
        openDeleteConfirm({
            title: m.asterArticleDelete(),
            text: m.asterArticleDeleteConfirm({ title: article.title }),
            confirmLabel: m.asterArticleDelete(),
            onConfirm: () =>
                remove.mutate(undefined, {
                    onSuccess: () => void navigate({ to: ARTICLES_URL })
                })
        });
    return (
        <FileButton
            accept="application/json"
            resetRef={resetRef}
            onChange={(file) => {
                if (file) replace.mutate(file);
                // Or the browser ignores the same file once it's changed again
                resetRef.current?.();
            }}
        >
            {({ onClick: chooseFile }) => (
                <Menu position="bottom-end">
                    <Menu.Target>
                        <ActionIcon
                            title={m.asterArticleOptions()}
                            variant="default"
                            size="input-sm"
                            loading={replace.isPending || remove.isPending}
                        >
                            <DotsThreeIcon size={IconSize.CONTROL} />
                        </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                        <Menu.Item
                            leftSection={<DownloadSimpleIcon />}
                            onClick={() => saveArticleFile(article)}
                        >
                            {m.asterArticleDownload()}
                        </Menu.Item>
                        <Menu.Item
                            leftSection={<FileArrowUpIcon />}
                            onClick={chooseFile}
                        >
                            {m.asterArticleUpdate()}
                        </Menu.Item>
                        {canDelete && (
                            <Menu.Item
                                color={StatusColor.ERROR}
                                leftSection={<TrashIcon />}
                                onClick={confirmDelete}
                            >
                                {m.asterArticleDelete()}
                            </Menu.Item>
                        )}
                    </Menu.Dropdown>
                </Menu>
            )}
        </FileButton>
    );
}
