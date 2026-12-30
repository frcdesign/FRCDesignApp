import { NumberInput, TextInput } from "@mantine/core";
import type { ReactNode } from "react";
import {
    FIRST_SEASON,
    MAX_RESULTS_LENGTH,
    MAX_TEAM_NUMBER,
    MAX_URL_LENGTH
} from "@backend/features/aster/methods-contract";
import { m } from "../../../paraglide/messages";
import { latestSeason, type RecordValues, urlProblem } from "../record-values";

interface RecordFieldsProps {
    values: RecordValues;
    onChange: (values: RecordValues) => void;
}

/** When a past robot played, how it did, and where its CAD is. */
export function RecordFields(props: RecordFieldsProps): ReactNode {
    const { values, onChange } = props;
    return (
        <>
            <NumberInput
                label={m.asterSeason()}
                value={values.season}
                min={FIRST_SEASON}
                max={latestSeason()}
                allowDecimal={false}
                onChange={(season) => onChange({ ...values, season })}
            />
            <NumberInput
                label={m.asterBuiltBy()}
                description={m.asterBuiltByDescription()}
                value={values.builtBy}
                min={1}
                max={MAX_TEAM_NUMBER}
                allowDecimal={false}
                onChange={(builtBy) => onChange({ ...values, builtBy })}
            />
            <TextInput
                label={m.asterResults()}
                placeholder={m.asterResultsPlaceholder()}
                value={values.results}
                maxLength={MAX_RESULTS_LENGTH}
                onChange={(event) =>
                    onChange({ ...values, results: event.currentTarget.value })
                }
            />
            <TextInput
                label={m.asterMethodUrl()}
                value={values.cadUrl}
                maxLength={MAX_URL_LENGTH}
                error={urlProblem(values.cadUrl)}
                onChange={(event) =>
                    onChange({ ...values, cadUrl: event.currentTarget.value })
                }
            />
        </>
    );
}
