import { Group, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../../skill/src/assembly/scene.ts";
import { PartNumber } from "../../../components/part-number";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { categoryName } from "../category-name";
import { formatMass } from "../format-mass";

/** The most kinds of part named one by one. */
const MOST_NAMES = 4;

interface PartDetailsProps {
    scene: AssemblyScene;
    /** At least one. */
    picked: ScenePart[];
}

/** What's picked: one kind of part, or how many of several. */
export function PartDetails(props: PartDetailsProps): ReactNode {
    const { scene, picked } = props;
    const names = [...new Set(picked.map(({ entry }) => entry))];
    if (names.length > 1) {
        return (
            <Text>
                {names.length > MOST_NAMES
                    ? m.assemblyViewerPartCount({ count: picked.length })
                    : names.map(labelOf).join(", ")}
            </Text>
        );
    }
    const [first] = picked;
    const model = scene.models[first.model];
    const facts = [
        categoryName(first.category),
        first.modified,
        model.vendor,
        model.material,
        model.massGrams !== undefined &&
            formatMass(model.massGrams, scene.units)
    ].filter(Boolean);
    return (
        <Stack gap={2}>
            <Text fw={FontWeight.SEMI_BOLD}>
                {labelOf(picked.length > 1 ? first.entry : first.id)}
            </Text>
            <Text>{model.name}</Text>
            <Group gap="sm" c={StatusColor.DIMMED}>
                {model.partNumber && (
                    <PartNumber partNumber={model.partNumber} url={model.url} />
                )}
                <Text inherit truncate>
                    {facts.join(" · ")}
                </Text>
            </Group>
        </Stack>
    );
}
