import { Container } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useCallback, useMemo } from "react";
import * as z from "zod";
import { MAX_DESIGN_NAME_LENGTH } from "@backend/features/aster/contract";
import { DesignList } from "../../features/aster/components/design-list";
import { useCountVisit } from "../../features/aster/queries";

/** What a CAD program's add-in opens Aster with. */
const SearchType = z.object({
    transfer: z.uuid().optional().catch(undefined),
    name: z.coerce.string().optional().catch(undefined)
});

export const Route = createFileRoute("/aster/")({
    component: AsterPage,
    validateSearch: SearchType
});

function AsterPage(): ReactNode {
    const { transfer: id, name = "" } = Route.useSearch();
    const navigate = Route.useNavigate();
    useCountVisit();
    const transfer = useMemo(
        () => id && { id, name: name.slice(0, MAX_DESIGN_NAME_LENGTH) },
        [id, name]
    );
    // So that a reload doesn't ask again
    const forget = useCallback(
        () => void navigate({ search: {}, replace: true }),
        [navigate]
    );
    return (
        <Container size="xl" py="xl">
            <DesignList transfer={transfer || undefined} onAsked={forget} />
        </Container>
    );
}
