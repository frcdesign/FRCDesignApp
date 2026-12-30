import { modals } from "@mantine/modals";
import { randomId } from "@mantine/hooks";
import { createContext, type ReactNode, use, useMemo } from "react";
import { AppModalContent } from "./app-modal";
import { APP_MODAL_CLASSES } from "./app-modal-classes";

interface OpenAppModalProps {
    title: ReactNode;
    children: ReactNode;
    size?: string | number;
    onClose?: () => void;
}

const ModalIdContext = createContext<string | undefined>(undefined);

/**
 * The body is unpadded: put content in `AppModalBody` and actions in `AppModalFooter`.
 * Returns what closes it.
 */
export function openAppModal(props: OpenAppModalProps): () => void {
    const { title, children, size, onClose } = props;
    const modalId = randomId();
    modals.open({
        modalId,
        title,
        size,
        children: (
            // One opened as another closes would otherwise take over its state
            <ModalIdContext key={modalId} value={modalId}>
                <AppModalContent>{children}</AppModalContent>
            </ModalIdContext>
        ),
        onClose,
        centered: true,
        classNames: APP_MODAL_CLASSES
    });
    return () => modals.close(modalId);
}

interface AppModalControls {
    setTitle: (title: ReactNode) => void;
    setSize: (size: string | number) => void;
    close: () => void;
}

/** For content opened by `openAppModal`, to change the modal around it. */
export function useAppModal(): AppModalControls {
    const modalId = use(ModalIdContext);
    return useMemo(
        () => ({
            setTitle: (title) => {
                if (modalId) modals.updateModal({ modalId, title });
            },
            setSize: (size) => {
                if (modalId) modals.updateModal({ modalId, size });
            },
            close: () => {
                if (modalId) modals.close(modalId);
            }
        }),
        [modalId]
    );
}
