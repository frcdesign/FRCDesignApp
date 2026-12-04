import { Button, Menu, Stack, Text, TextInput } from "@mantine/core";
import {
    ArrowUUpLeftIcon,
    CaretDownIcon,
    CheckIcon,
    GearIcon,
    GitPullRequestIcon,
    PlantIcon,
    SignInIcon,
    UploadSimpleIcon
} from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { type EnvironmentInfo } from "@backend/features/environments/contract";
import { EnvironmentKind } from "@backend/features/environments/environment";
import {
    SEED_PREVIEW,
    STAGING_URL
} from "@backend/features/environments/names";
import { type PreviewSettings } from "@backend/features/environments/picker-contract";
import {
    AppModal,
    AppModalBody,
    AppModalFooter
} from "../../../components/app-modal";
import { MenuSection } from "../../../components/app-menu";
import { SectionLoading, SectionNotice } from "../../../components/app-notice";
import { AppError } from "../../../lib/errors";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { useIsSignedIn } from "../../auth/access-level";
import { startSignIn } from "../../auth/sign-in";
import {
    chooseEnvironment,
    ENVIRONMENTS_QUERY_KEY,
    createFeatureScriptDocument,
    saveFeatureScriptDocument,
    useEnvironmentList,
    useLaunchQuery
} from "../picker-queries";
import { useEnvironmentInfo } from "../queries";
import { startPushFeatureScripts } from "./push-featurescripts";
import { m } from "../../../paraglide/messages";

/**
 * The navbar's build menu on staging and Previews: which build this is, and on
 * staging, which one this browser's panel opens. Nothing in production.
 */
export function EnvironmentMenu(): ReactNode {
    const info = useEnvironmentInfo();
    switch (info?.kind) {
        case EnvironmentKind.STAGING:
            return <StagingMenu />;
        case EnvironmentKind.PREVIEW:
            return <PreviewMenu info={info} />;
        case EnvironmentKind.PRODUCTION:
        case EnvironmentKind.DEVELOPMENT:
        case undefined:
            return null;
    }
}

interface EnvironmentButtonProps {
    label: string;
}

function EnvironmentButton(props: EnvironmentButtonProps): ReactNode {
    return (
        <Menu.Target>
            <Button
                variant="light"
                color={StatusColor.WARNING}
                size="compact-sm"
                my="auto"
                rightSection={<CaretDownIcon size={IconSize.SMALL} />}
            >
                {props.label}
            </Button>
        </Menu.Target>
    );
}

function StagingMenu(): ReactNode {
    const [settingsOpened, setSettingsOpened] = useState(false);
    return (
        <>
            <Menu position="bottom-end" width={260}>
                <EnvironmentButton label={m.environmentMenuStaging()} />
                {/* Mounted on opening, so GitHub is asked only then. */}
                <Menu.Dropdown>
                    <StagingBuilds />
                    <Menu.Divider />
                    <Menu.Item
                        leftSection={<GearIcon size={IconSize.MEDIUM} />}
                        onClick={() => setSettingsOpened(true)}
                    >
                        {m.environmentMenuPreviewSettings()}
                    </Menu.Item>
                </Menu.Dropdown>
            </Menu>
            <AppModal
                opened={settingsOpened}
                onClose={() => setSettingsOpened(false)}
                title={m.environmentMenuPreviewSettings()}
            >
                <PreviewSettingsForm />
            </AppModal>
        </>
    );
}

/** Through `/init`, which opens the build just chosen. */
function reopenPanel(): void {
    window.location.href = `/init${window.location.search}`;
}

/** Staging and the live Previews, each reopening the panel through `/init`. */
function StagingBuilds(): ReactNode {
    const signedIn = useIsSignedIn();
    const { data, isPending, error } = useEnvironmentList();
    const [choosing, setChoosing] = useState(false);

    if (!signedIn) {
        return (
            <Menu.Item
                leftSection={<SignInIcon size={IconSize.MEDIUM} />}
                onClick={startSignIn}
            >
                {m.environmentMenuSignIn()}
            </Menu.Item>
        );
    }
    if (isPending) {
        return <Menu.Item disabled>{m.environmentMenuLoading()}</Menu.Item>;
    }
    if (error) {
        const rateLimited =
            error instanceof AppError && error.request?.status === 429;
        return (
            <Menu.Item disabled>
                {rateLimited
                    ? m.environmentMenuRateLimited()
                    : m.environmentMenuFailed()}
            </Menu.Item>
        );
    }

    const choose = async (preview: string | null) => {
        setChoosing(true);
        await chooseEnvironment(preview);
        reopenPanel();
    };

    const item = (
        preview: string | null,
        label: string,
        description?: string
    ) => {
        const chosen = (data.chosen ?? null) === preview;
        return (
            <Menu.Item
                key={preview ?? "staging"}
                disabled={choosing || chosen}
                leftSection={
                    <CheckIcon
                        size={IconSize.MEDIUM}
                        visibility={chosen ? "visible" : "hidden"}
                    />
                }
                onClick={() => void choose(preview)}
            >
                <Stack gap={0}>
                    <Text size="sm" lineClamp={1}>
                        {label}
                    </Text>
                    {description && (
                        <Text size="xs" c={StatusColor.DIMMED} lineClamp={1}>
                            {description}
                        </Text>
                    )}
                </Stack>
            </Menu.Item>
        );
    };

    return (
        <>
            <MenuSection label={m.environmentMenuOpenInPanel()}>
                {item(null, m.environmentMenuStaging())}
                {data.previews.map((preview) =>
                    item(
                        preview.name,
                        m.environmentMenuPrTitle({
                            number: preview.number,
                            title: preview.title
                        }),
                        preview.branch
                    )
                )}
                {data.previews.length === 0 && (
                    <Menu.Item disabled>{m.environmentMenuNone()}</Menu.Item>
                )}
            </MenuSection>
            {data.canOpenSeed && (
                <MenuSection label={m.environmentMenuOwner()}>
                    {item(SEED_PREVIEW, m.environmentMenuSeed())}
                </MenuSection>
            )}
        </>
    );
}

interface PreviewMenuProps {
    info: EnvironmentInfo;
}

function PreviewMenu(props: PreviewMenuProps): ReactNode {
    const { pr } = props.info;
    const launchQuery = useLaunchQuery();
    return (
        <Menu position="bottom-end" width={220}>
            <EnvironmentButton
                label={
                    pr
                        ? m.environmentMenuPr({ number: pr.number })
                        : m.environmentMenuSeed()
                }
            />
            <Menu.Dropdown>
                {pr ? (
                    <>
                        <Menu.Item
                            component="a"
                            href={pr.url}
                            target="_blank"
                            rel="noreferrer"
                            leftSection={
                                <GitPullRequestIcon size={IconSize.MEDIUM} />
                            }
                        >
                            {m.environmentMenuPullRequest()}
                        </Menu.Item>
                        <Menu.Item
                            leftSection={
                                <UploadSimpleIcon size={IconSize.MEDIUM} />
                            }
                            onClick={() =>
                                void startPushFeatureScripts(launchQuery)
                            }
                        >
                            {m.pushFeatureScripts()}
                        </Menu.Item>
                    </>
                ) : (
                    <Menu.Item
                        component="a"
                        href="/seed"
                        leftSection={<PlantIcon size={IconSize.MEDIUM} />}
                    >
                        {m.environmentMenuBuildSeed()}
                    </Menu.Item>
                )}
                <Menu.Divider />
                <Menu.Item
                    component="a"
                    href={`${STAGING_URL}/api/environments/back?${launchQuery}`}
                    leftSection={<ArrowUUpLeftIcon size={IconSize.MEDIUM} />}
                >
                    {m.environmentMenuBackToStaging()}
                </Menu.Item>
            </Menu.Dropdown>
        </Menu>
    );
}

/** What staging grants a Preview: the document Push FeatureScripts writes to. */
function PreviewSettingsForm(): ReactNode {
    const { data, error } = useEnvironmentList();
    if (error) {
        return (
            <AppModalBody>
                <SectionNotice title={m.environmentMenuSettingsFailed()} />
            </AppModalBody>
        );
    }
    if (!data) {
        return (
            <AppModalBody>
                <SectionLoading title={m.environmentMenuSettingsLoading()} />
            </AppModalBody>
        );
    }
    return <FeatureScriptDocumentInput settings={data.settings} />;
}

interface FeatureScriptDocumentInputProps {
    settings: PreviewSettings;
}

function FeatureScriptDocumentInput(
    props: FeatureScriptDocumentInputProps
): ReactNode {
    const queryClient = useQueryClient();
    const [value, setValue] = useState(
        props.settings.featureScriptDocumentId ?? ""
    );
    const [error, setError] = useState<string>();
    const [creating, setCreating] = useState(false);

    const save = async (document: string | null) => {
        setError(undefined);
        try {
            await saveFeatureScriptDocument(document);
            await queryClient.invalidateQueries({
                queryKey: ENVIRONMENTS_QUERY_KEY
            });
        } catch {
            setError(m.environmentMenuSettingsInvalid());
        }
    };

    const create = async () => {
        setError(undefined);
        setCreating(true);
        try {
            const settings = await createFeatureScriptDocument();
            setValue(settings.featureScriptDocumentId ?? "");
            await queryClient.invalidateQueries({
                queryKey: ENVIRONMENTS_QUERY_KEY
            });
        } catch (failure) {
            console.error("Create document failed", failure);
            setError(m.environmentMenuCreateDocumentFailed());
        } finally {
            setCreating(false);
        }
    };

    return (
        <>
            <AppModalBody>
                <TextInput
                    label={m.environmentMenuFeatureScriptDocument()}
                    description={m.environmentMenuFeatureScriptDocumentDescription()}
                    value={value}
                    error={error}
                    onChange={(event) => setValue(event.currentTarget.value)}
                />
            </AppModalBody>
            <AppModalFooter>
                <Button
                    variant="default"
                    loading={creating}
                    onClick={() => void create()}
                >
                    {m.environmentMenuCreateDocument()}
                </Button>
                <Button
                    ml="auto"
                    onClick={() => void save(value.trim() || null)}
                >
                    {m.environmentMenuSave()}
                </Button>
            </AppModalFooter>
        </>
    );
}
