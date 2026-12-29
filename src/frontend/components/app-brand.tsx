import { Box, Center, Group, Text, ThemeIcon } from "@mantine/core";
import { type ReactNode } from "react";
import { useNeedsSignIn } from "../features/auth/access-level";
import { useHasRoom } from "../lib/layout";
import { FontWeight, IconSize, maskedImage } from "../lib/style-constants";

import frcDesignBook from "/frc-design-book.svg";

/** The site the app belongs to, which both halves of the brand link out to. */
const FRC_DESIGN_URL = "https://frcdesign.org";

/** The book's share of the tile it sits on. */
const BOOK_SCALE = 2 / 3;

interface BrandTileProps {
    /** An svg's url. */
    mark: string;
    /** The mark's share of the tile. */
    scale: number;
    /** @default IconSize.CONTROL */
    size?: IconSize;
}

/** A mark on a tile in the page's color. */
export function BrandTile(props: BrandTileProps): ReactNode {
    const { mark, scale, size = IconSize.CONTROL } = props;

    return (
        <ThemeIcon
            size={size}
            radius="sm"
            variant="filled"
            // The contrast color flips to black on lighter libraries.
            autoContrast={false}
        >
            {/* Masked, not drawn, so the mark takes the color above rather
                than the file's. */}
            <Box w={size * scale} h={size * scale} style={maskedImage(mark)} />
        </ThemeIcon>
    );
}

type AppBrandMarkProps = Pick<BrandTileProps, "size">;

/** The app's mark: its book. */
export function AppBrandMark(props: AppBrandMarkProps): ReactNode {
    return <BrandTile mark={frcDesignBook} scale={BOOK_SCALE} {...props} />;
}

/**
 * Where the name stops fitting beside the rest of the row, measured: under it
 * the tile stands in, and the name is never shown part-way.
 */
const WORDMARK_MIN_WIDTH = 440;

/**
 * What the sign-in button takes out of the row while it is showing. The only
 * thing in the bar whose width comes and goes, and never there in the panel.
 */
const SIGN_IN_WIDTH = 100;

/** The book and the app's name, in every navbar, linking out to FRCDesign.org. */
export function AppBrand(): ReactNode {
    const needsSignIn = useNeedsSignIn();
    const hasRoomForWordmark = useHasRoom(
        needsSignIn ? WORDMARK_MIN_WIDTH + SIGN_IN_WIDTH : WORDMARK_MIN_WIDTH
    );

    return (
        <Group gap="xs" h="100%">
            <Center component="a" href={FRC_DESIGN_URL} target="_blank">
                <AppBrandMark />
            </Center>
            {hasRoomForWordmark && (
                <Text
                    component="a"
                    href={FRC_DESIGN_URL}
                    target="_blank"
                    fw={FontWeight.BOLD}
                    c="inherit"
                    td="none"
                >
                    FRCDesignApp
                </Text>
            )}
        </Group>
    );
}
