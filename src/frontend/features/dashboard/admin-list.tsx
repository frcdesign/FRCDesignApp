/** What the dashboard's pages for admins share: who sees them, and a long list that's read a page at a time. */
import {
    Accordion,
    Button,
    Card,
    Code,
    Group,
    SegmentedControl,
    TextInput
} from "@mantine/core";
import { useDebouncedCallback } from "@mantine/hooks";
import {
    ListMagnifyingGlassIcon,
    LockIcon,
    MagnifyingGlassIcon,
    SignInIcon
} from "@phosphor-icons/react";
import type {
    InfiniteData,
    UseInfiniteQueryResult
} from "@tanstack/react-query";
import { type ReactNode } from "react";
import {
    PageLoading,
    PageNotice,
    SectionError,
    SectionLoading
} from "../../components/app-notice";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { useSignIn } from "../accounts/use-sign-in";
import { useAccessData } from "../auth/access-level";
import { DashboardEmpty } from "./dashboard-state";

interface AdminsOnlyProps {
    allowed: boolean;
    loading: string;
    children: ReactNode;
}

export function AdminsOnly(props: AdminsOnlyProps): ReactNode {
    const { allowed, loading, children } = props;
    const { isPending, signedIn } = useAccessData();
    const signIn = useSignIn();
    if (allowed) return children;
    if (isPending) return <PageLoading title={loading} />;
    return (
        <PageNotice
            icon={<LockIcon size={IconSize.SECTION} />}
            title={m.adminPageOnly()}
            action={
                !signedIn && (
                    <Button leftSection={<SignInIcon />} onClick={signIn}>
                        {m.teamDashboardSignInButton()}
                    </Button>
                )
            }
        />
    );
}

const SEARCH_WAIT_MS = 300;

interface ListFiltersProps {
    placeholder: string;
    search: string | undefined;
    onSearch: (search: string | undefined) => void;
    kinds: { value: string; label: string }[];
    kind: string;
    onKind: (kind: string) => void;
    children?: ReactNode;
}

/** A search, which the page's url keeps, and what kind to show. */
export function ListFilters(props: ListFiltersProps): ReactNode {
    const { placeholder, search, onSearch, kinds, kind, onKind, children } =
        props;
    const searchSoon = useDebouncedCallback(
        (text: string) => onSearch(text.trim() || undefined),
        SEARCH_WAIT_MS
    );
    return (
        <Group wrap="wrap" gap="sm">
            <TextInput
                flex={1}
                miw={220}
                placeholder={placeholder}
                leftSection={<MagnifyingGlassIcon />}
                defaultValue={search}
                onChange={(event) => searchSoon(event.currentTarget.value)}
            />
            {children}
            <SegmentedControl data={kinds} value={kind} onChange={onKind} />
        </Group>
    );
}

interface PagedListProps<Page> {
    query: UseInfiniteQueryResult<InfiniteData<Page>>;
    /** Takes the form "Loading {thing}...". */
    loading: string;
    failed: string;
    empty: string;
    /** Each page's rows, as `Accordion.Item`s. */
    renderPage: (page: Page) => ReactNode[];
}

export function PagedList<Page>(props: PagedListProps<Page>): ReactNode {
    const { query, loading, failed, empty, renderPage } = props;
    if (query.isPending) return <SectionLoading title={loading} />;
    if (query.isError) {
        return (
            <SectionError
                title={failed}
                error={query.error}
                action={
                    <Button
                        variant="default"
                        onClick={() => void query.refetch()}
                    >
                        {m.dashboardTryAgain()}
                    </Button>
                }
            />
        );
    }
    const rows = query.data.pages.flatMap(renderPage);
    if (rows.length === 0) {
        return <DashboardEmpty title={empty} icon={ListMagnifyingGlassIcon} />;
    }
    return (
        <>
            <Card p={0}>
                {/* Unmounted while closed: a page holds a hundred stacks. */}
                <Accordion multiple keepMounted={false}>
                    {rows}
                </Accordion>
            </Card>
            {query.hasNextPage && (
                <Group justify="center">
                    <Button
                        variant="default"
                        loading={query.isFetchingNextPage}
                        onClick={() => void query.fetchNextPage()}
                    >
                        {m.adminPageLoadMore()}
                    </Button>
                </Group>
            )}
        </>
    );
}

interface LinesProps {
    children: string;
}

/** Text as it was logged, its long lines wrapped. */
export function Lines({ children }: LinesProps): ReactNode {
    return (
        <Code
            block
            style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
        >
            {children}
        </Code>
    );
}
