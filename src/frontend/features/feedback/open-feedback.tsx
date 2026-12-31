/** Separate so the component file exports only components, which React Refresh needs. */
import { FlagIcon, MegaphoneIcon, WarningIcon } from "@phosphor-icons/react";
import {
    FeedbackSource,
    FeedbackTopic,
    libraryTopic
} from "@backend/features/feedback/contract";
import { type FeatureScriptOut } from "@backend/features/featurescripts/contract";
import { type LibraryId } from "@backend/features/library/library-id";
import { openAppModal } from "../../components/open-app-modal";
import { AppTitle } from "../../components/app-title";
import { IconSize } from "../../lib/style-constants";
import { ASTER_URL } from "../aster/navigation";
import { m } from "../../paraglide/messages";
import {
    FeedbackForm,
    type ReportedPartChoice
} from "./components/feedback-form";
import { type ReportedError } from "./diagnostics";

const REPORT_MODAL_SIZE = 500;

function isOnAster(): boolean {
    const { pathname } = window.location;
    return pathname === ASTER_URL || pathname.startsWith(`${ASTER_URL}/`);
}

/** The navbar's form: about Aster on its pages, and anything about the app or a library elsewhere. */
export function openFeedbackForm(): void {
    const initialTopic = isOnAster()
        ? FeedbackTopic.ASTER
        : FeedbackTopic.FRC_DESIGN_LIB;
    openAppModal({
        title: (
            <AppTitle
                title={m.feedbackFormTitle()}
                icon={<MegaphoneIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: REPORT_MODAL_SIZE,
        children: (
            <FeedbackForm
                initialTopic={initialTopic}
                source={FeedbackSource.GENERAL}
            />
        )
    });
}

/** From a part's menu: about that part, in its library. */
export function openPartReport(
    libraryId: LibraryId,
    part: ReportedPartChoice
): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.feedbackPartReportTitle({
                    part: part.insertable.name
                })}
                icon={<FlagIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: REPORT_MODAL_SIZE,
        children: (
            <FeedbackForm
                initialTopic={libraryTopic(libraryId)}
                source={FeedbackSource.PART}
                part={part}
            />
        )
    });
}

/** From a FeatureScript's menu: about that feature. */
export function openFeatureScriptReport(feature: FeatureScriptOut): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.feedbackFeatureScriptReportTitle({
                    name: feature.name
                })}
                icon={<FlagIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: REPORT_MODAL_SIZE,
        children: (
            <FeedbackForm
                initialTopic={FeedbackTopic.FEATURESCRIPTS}
                source={FeedbackSource.FEATURESCRIPT}
                featureScript={feature}
            />
        )
    });
}

interface ErrorReportOptions {
    /** @default Aster on its pages, else the app */
    topic?: FeedbackTopic;
    /** The part the error was about, such as one that failed to insert. */
    part?: ReportedPartChoice;
}

/** From an error's Report button, carrying the error. */
export function openErrorReport(
    error: ReportedError,
    options: ErrorReportOptions = {}
): void {
    const { part } = options;
    const topic =
        options.topic ??
        (isOnAster() ? FeedbackTopic.ASTER : FeedbackTopic.APP);
    openAppModal({
        title: (
            <AppTitle
                title={m.feedbackErrorReportTitle()}
                icon={<WarningIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: REPORT_MODAL_SIZE,
        children: (
            <FeedbackForm
                initialTopic={topic}
                source={FeedbackSource.ERROR}
                error={error}
                part={part}
            />
        )
    });
}
