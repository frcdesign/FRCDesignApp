import { skipToken, useQuery } from "@tanstack/react-query";
import { loadImage } from "../../../lib/api-client";
import { isInvalidConfiguration, loadRenderedImage } from "../render-wait";
import { loadRenderedHere, type RenderSource, startRender } from "../queries";
import {
    renderQueryKey,
    storedThumbnailQueryKey
} from "../../../lib/query-keys";
import { ElementType } from "@backend/lib/onshape/element-type";
import { ThumbnailSize } from "@backend/features/thumbnails/contract";
import {
    PartFileKind,
    RENDERER_VERSION
} from "@backend/features/generated-parts/render-contract";
import { ElementPath } from "@backend/lib/onshape/path";
import { Box, Card, Center, Loader, Stack } from "@mantine/core";
import { AppHoverCard } from "../../../components/app-hover-card";
import { QuestionIcon } from "@phosphor-icons/react";

import { PropsWithChildren, ReactNode, useState } from "react";
import {
    type ConfigurationKey,
    DEFAULT_CONFIGURATION_KEY,
    type PartialSelection
} from "@backend/features/configurations/contract";
import { thumbnailUrl } from "@backend/features/thumbnails/keys";
import type { FeatureStatus } from "../../../../../fs/src/eval/build-part.ts";
import { FeatureStatusCallout } from "../../generated-parts/components/feature-status-callout";
import { SectionNotice, ErrorIcon } from "../../../components/app-notice";
import { RENDER_BACKGROUND } from "../../../lib/style-constants";
import { useTargetElementType } from "../../insert/insert-hooks";
import { useIsFetchingConfiguration } from "../../insert/queries";
import { useAccessData } from "../../auth/access-level";
import { useIsConnectedToOnshape } from "../../../lib/onshape-params";
import { m } from "../../../paraglide/messages";
import {
    PartModel,
    PartModelPreview
} from "../../generated-parts/components/part-model";
import { type ModelSource, useMeshQuery } from "../../generated-parts/queries";
import { UnbuildableError } from "../../generated-parts/renderer";

const FIT_INSIDE_BOX = {
    objectFit: "contain",
    maxWidth: "100%",
    maxHeight: "100%"
} as const;

interface HeightAndWidth {
    height: number;
    width: number;
}

function getHeightAndWidth(
    size: ThumbnailSize,
    multiplier = 1
): HeightAndWidth {
    const parts = size.split("x");
    return {
        width: parseInt(parts[0]) * multiplier,
        height: parseInt(parts[1]) * multiplier
    };
}

/** Rows know a configuration, not whether it is rendered; the route falls back. */
interface ThumbnailTarget {
    elementId: string;
    microversionId: string;
    /** Empty means the element default. */
    configurationKey: ConfigurationKey;
    /** Drawn by the app's renderer, whose version is part of its url. */
    isGenerated: boolean;
    /**
     * Starts a render on a miss: a configuration's only where the user picked
     * it, so a search doesn't start one per row, and a generated part's default
     * wherever it's given.
     */
    renderSource?: RenderSource;
    /** The configuration a generated part's hover shows the model of; `renderSource`'s when omitted. */
    model?: Pick<RenderSource, "insertableId" | "selection">;
}

interface CardThumbnailProps {
    smallThumbnailUrl?: string;
    largeThumbnailUrl?: string;
    /** Omit for the element's default. */
    target?: ThumbnailTarget;
    /** Hovered in place of the small thumbnail, as a list row's icon is: no small render is fetched. */
    trigger?: ReactNode;
}

/** Both sizes come from one configuration, so a row and its hover never disagree. */
export function CardThumbnail(props: CardThumbnailProps): ReactNode {
    const { smallThumbnailUrl, largeThumbnailUrl, target, trigger } = props;

    // Always asked for by key, so a row that can't start a render still shows one
    // that something else started.
    const configuredTarget =
        target && target.configurationKey !== DEFAULT_CONFIGURATION_KEY
            ? target
            : undefined;

    const urlFor = (size: ThumbnailSize, stored?: string) =>
        configuredTarget
            ? thumbnailUrl({
                  ...configuredTarget,
                  size,
                  renderer: configuredTarget.isGenerated
                      ? RENDERER_VERSION
                      : undefined
              })
            : stored;

    const fallbackFor = (stored?: string) =>
        configuredTarget ? stored : undefined;

    // Only a row that can start the render waits for one.
    const renderSource =
        configuredTarget?.renderSource ??
        (target?.isGenerated ? target.renderSource : undefined);
    const loaderFor = (
        kind: PartFileKind.LARGE | PartFileKind.SMALL
    ): RenderLoader | undefined => {
        if (renderSource === undefined) {
            return undefined;
        }
        // Shown from this browser's render, which it also uploads when signed in.
        if (renderSource.isGenerated) {
            return (url, signal) =>
                loadRenderedHere(url, renderSource, kind, signal);
        }
        return (url, signal) =>
            loadRenderedImage(url, () => startRender(renderSource), signal);
    };

    const modelOf = target?.isGenerated
        ? (target.model ?? target.renderSource)
        : undefined;
    const modelSource: ModelSource | undefined = modelOf && {
        insertableId: modelOf.insertableId,
        selection: modelOf.selection,
        microversionId: target!.microversionId,
        configurationKey: target!.configurationKey
    };
    const largeSize = getHeightAndWidth(ThumbnailSize.LARGE, 0.6);

    return (
        <AppHoverCard
            openDelay={150}
            closeDelay={50}
            position="right"
            arrowSize={20}
            padding="xs"
            // Held open while the model is turned.
            interactive={modelSource !== undefined}
            target={
                trigger ?? (
                    <Thumbnail
                        url={urlFor(ThumbnailSize.SMALL, smallThumbnailUrl)}
                        fallbackUrl={fallbackFor(smallThumbnailUrl)}
                        heightAndWidth={getHeightAndWidth(
                            ThumbnailSize.SMALL,
                            0.8
                        )}
                        spinnerSize={25}
                        loadRendered={loaderFor(PartFileKind.SMALL)}
                    />
                )
            }
        >
            <PartModelPreview source={modelSource} {...largeSize}>
                <Thumbnail
                    url={urlFor(ThumbnailSize.LARGE, largeThumbnailUrl)}
                    fallbackUrl={fallbackFor(largeThumbnailUrl)}
                    heightAndWidth={largeSize}
                    spinnerSize={48}
                    loadRendered={loaderFor(PartFileKind.LARGE)}
                />
            </PartModelPreview>
        </AppHoverCard>
    );
}

/** Nothing is rendering it, so a miss is worth one more try and no more. */
const STORED_RETRIES = 1;

interface ThumbnailProps {
    url?: string;
    /** Shown once `url` misses. */
    fallbackUrl?: string;
    spinnerSize: number;
    heightAndWidth: HeightAndWidth;
    /** Loads `url`, rendering it on a miss, which is then worth waiting out. */
    loadRendered?: RenderLoader;
}

type RenderLoader = (url: string, signal: AbortSignal) => Promise<string>;

function Thumbnail(props: ThumbnailProps): ReactNode {
    const { url, fallbackUrl, heightAndWidth, spinnerSize, loadRendered } =
        props;
    // The one url the element itself has rejected; kept rather than a flag, so
    // a new url is tried afresh without an effect to clear anything.
    const [brokenUrl, setBrokenUrl] = useState<string>();

    const imageQuery = useQuery({
        queryKey: storedThumbnailQueryKey(url),
        queryFn: url
            ? ({ signal }) =>
                  loadRendered
                      ? loadRendered(url, signal)
                      : loadImage(url, signal)
            : skipToken,
        // A row whose configuration changes keeps its picture until the next loads.
        placeholderData: url ? (previousData) => previousData : undefined,
        // A render waits itself out; retrying would restart the wait.
        retry: loadRendered ? false : STORED_RETRIES
    });
    // By its data, which a failed refetch keeps.
    const isLoaded =
        imageQuery.data !== undefined && !imageQuery.isPlaceholderData;
    // A count, not `isError`, which clears while a missed row refetches.
    const hasMissed = !isLoaded && imageQuery.errorUpdateCount > 0;
    const fallbackQuery = useQuery({
        queryKey: storedThumbnailQueryKey(fallbackUrl),
        queryFn: fallbackUrl
            ? ({ signal }) => loadImage(fallbackUrl, signal)
            : skipToken,
        retry: STORED_RETRIES,
        enabled: hasMissed
    });

    const shownUrl = hasMissed ? fallbackQuery.data : imageQuery.data;
    const isBroken = shownUrl !== undefined && shownUrl === brokenUrl;

    let content;
    if (shownUrl !== undefined && !isBroken) {
        content = (
            <img
                src={shownUrl}
                {...heightAndWidth}
                style={FIT_INSIDE_BOX}
                // Bytes that are gone, or a url the browser was refused: the
                // placeholder, rather than the broken-image glyph.
                onError={() => setBrokenUrl(shownUrl)}
            />
        );
    } else if (
        url === undefined ||
        isBroken ||
        (imageQuery.isError && !fallbackQuery.isLoading)
    ) {
        content = <QuestionIcon size={spinnerSize} />;
    } else {
        content = <Loader size={spinnerSize} />;
    }

    return (
        <Center w={heightAndWidth.width} h={heightAndWidth.height}>
            {content}
        </Center>
    );
}

interface PreviewImageCardProps extends PreviewImageProps {
    /** The configuration isn't known yet, so there is nothing to show. */
    isSettling?: boolean;
    /** What a generated part's feature says of the configuration. */
    status?: FeatureStatus;
}

export function PreviewImageCard(props: PreviewImageCardProps): ReactNode {
    const { isSettling = false, status, ...previewProps } = props;
    return (
        <Stack gap="xs">
            <Card pos="relative" p="xs" radius="sm" bg={RENDER_BACKGROUND}>
                <Center>
                    {isSettling ? (
                        <PreviewSpinner />
                    ) : (
                        <PreviewImage {...previewProps} />
                    )}
                </Center>
            </Card>
            {status && <FeatureStatusCallout status={status} />}
        </Stack>
    );
}

interface PreviewImageProps {
    path: ElementPath;
    /** Names the stored render; derived from `selection`. */
    configurationKey: ConfigurationKey;
    /** The selection a render is asked for with. */
    selection: PartialSelection;
    /** Part of the thumbnail key, so an updated document renders again. */
    microversionId: string;
    /** What the render resolves the element from. */
    insertableId: string;
    /** Rendered in the browser, never by Onshape. */
    isGenerated: boolean;
    /** Stored thumbnail, shown instead of the live preview when not signed in, unless the part is generated. */
    largeThumbnailUrl?: string;
}

/** A stored size, so the bytes a preview fetch returns are worth caching. */
const PREVIEW_SIZE = ThumbnailSize.LARGE;

const PREVIEW_SPINNER_SIZE = 36;

const PREVIEW_HEIGHT_AND_WIDTH = getHeightAndWidth(PREVIEW_SIZE, 0.7);

/** The most of the panel's height it takes: it's pinned, above what scrolls. */
const PREVIEW_PANEL_SHARE = 0.26;

/** Smaller in a short panel, as of when the menu opened. */
function usePreviewSize(): HeightAndWidth {
    const [size] = useState(() => {
        const { height, width } = PREVIEW_HEIGHT_AND_WIDTH;
        const scale = Math.min(
            1,
            (window.innerHeight * PREVIEW_PANEL_SHARE) / height
        );
        return {
            height: Math.round(height * scale),
            width: Math.round(width * scale)
        };
    });
    return size;
}

/**
 * The first ask starts the render; later asks start nothing more. A generated
 * part is rendered here, and shown as soon as it is.
 */
function usePreviewThumbnail(props: PreviewImageProps, enabled: boolean) {
    const {
        path,
        insertableId,
        microversionId,
        configurationKey,
        selection,
        isGenerated
    } = props;
    const url = thumbnailUrl({
        elementId: path.elementId,
        microversionId,
        size: PREVIEW_SIZE,
        configurationKey,
        renderer: isGenerated ? RENDERER_VERSION : undefined
    });

    return useQuery({
        queryKey: renderQueryKey(url),
        queryFn: ({ signal }) => {
            const source = { insertableId, selection, isGenerated };
            return isGenerated
                ? loadRenderedHere(url, source, PartFileKind.LARGE, signal)
                : loadRenderedImage(url, () => startRender(source), signal);
        },
        // Keeps the previous render up while this one is waited on.
        placeholderData: (previousData) => previousData,
        retry: false,
        enabled
    });
}

interface PreviewBoxProps extends PropsWithChildren {
    heightAndWidth: HeightAndWidth;
}

/** Holds the preview's own footprint, whatever is being shown in it. */
function PreviewBox(props: PreviewBoxProps): ReactNode {
    const { heightAndWidth, children } = props;
    return (
        <Center w={heightAndWidth.width} h={heightAndWidth.height}>
            {children}
        </Center>
    );
}

function PreviewSpinner(): ReactNode {
    const heightAndWidth = usePreviewSize();
    return (
        <PreviewBox heightAndWidth={heightAndWidth}>
            <Loader size={PREVIEW_SPINNER_SIZE} />
        </PreviewBox>
    );
}

function PreviewImage(props: PreviewImageProps): ReactNode {
    const { insertableId, microversionId, largeThumbnailUrl, isGenerated } =
        props;
    const { signedIn, isPending } = useAccessData();
    const isConnected = useIsConnectedToOnshape();
    const isFetchingConfiguration = useIsFetchingConfiguration(
        insertableId,
        microversionId
    );
    const targetElementType = useTargetElementType();
    const heightAndWidth = usePreviewSize();
    // A generated part renders in this browser, so it needs no Onshape session.
    const isLive = signedIn || isGenerated;
    const isEnabled = !isFetchingConfiguration && !isPending && isLive;
    const query = usePreviewThumbnail(props, isEnabled);
    const meshQuery = useMeshQuery(
        isGenerated
            ? {
                  insertableId,
                  microversionId,
                  configurationKey: props.configurationKey,
                  selection: props.selection
              }
            : undefined,
        { keepPrevious: true, enabled: isEnabled }
    );

    const spinner = <PreviewSpinner />;

    // Otherwise the stored thumbnail flashes before the live preview.
    if (isPending) {
        return spinner;
    }

    if (!isLive) {
        return (
            <Thumbnail
                url={largeThumbnailUrl}
                heightAndWidth={heightAndWidth}
                spinnerSize={PREVIEW_SPINNER_SIZE}
            />
        );
    }

    const mesh = meshQuery.data;
    // The feature's own error comes with a model of what's wrong, and its message is under the preview.
    const isRefused =
        query.error instanceof UnbuildableError &&
        query.error.refusal !== undefined;
    if (query.isError && !isRefused) {
        // The part itself failed to regenerate, not the thumbnail.
        if (isInvalidConfiguration(query.error)) {
            return (
                <PreviewBox heightAndWidth={heightAndWidth}>
                    <SectionNotice
                        icon={<ErrorIcon />}
                        title={m.insertPreviewNoPart()}
                        description={m.insertPreviewNoPartDescription()}
                    />
                </PreviewBox>
            );
        }

        const canStill =
            targetElementType === ElementType.ASSEMBLY
                ? m.insertPreviewCanInsert()
                : m.insertPreviewCanDerive();
        return (
            <PreviewBox heightAndWidth={heightAndWidth}>
                <SectionNotice
                    icon={<ErrorIcon />}
                    title={m.insertPreviewFailed()}
                    description={isConnected ? canStill : undefined}
                />
            </PreviewBox>
        );
    }

    const image = query.data ? (
        <Box pos="relative" w={heightAndWidth.width} h={heightAndWidth.height}>
            <img src={query.data} {...heightAndWidth} style={FIT_INSIDE_BOX} />
        </Box>
    ) : (
        spinner
    );
    if (mesh !== undefined) {
        return (
            <PartModel
                mesh={mesh}
                {...heightAndWidth}
                isUpdating={meshQuery.isPlaceholderData}
                fill
            >
                {mesh.status?.type === "ERROR" ? (
                    <PreviewBox heightAndWidth={heightAndWidth}>
                        <ErrorIcon />
                    </PreviewBox>
                ) : (
                    image
                )}
            </PartModel>
        );
    }
    if (!query.data) {
        return spinner;
    }

    return (
        <>
            {image}
            {/* What is on screen is the previous configuration's render, not
                the one that was asked for. */}
            {query.isPlaceholderData && (
                <Loader pos="absolute" bottom={15} right={15} size={18} />
            )}
        </>
    );
}
