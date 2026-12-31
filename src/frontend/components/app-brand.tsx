import { Box, Center, Group, Text, ThemeIcon } from "@mantine/core";
import { type ReactNode } from "react";
import { FontWeight, IconSize, maskedImage } from "../lib/style-constants";
import { useHasRoomForWordmark } from "./navbar-room";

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

/** The book and the app's name, in every navbar, linking out to FRCDesign.org. */
export function AppBrand(): ReactNode {
    const hasRoomForWordmark = useHasRoomForWordmark();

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
