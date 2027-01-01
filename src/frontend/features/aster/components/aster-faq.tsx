import { Accordion, Stack, Text, Title } from "@mantine/core";
import { type ReactNode } from "react";
import { FontWeight } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

const QUESTIONS = [
    { question: m.asterFaqCost, answer: m.asterFaqCostAnswer },
    { question: m.asterFaqAccount, answer: m.asterFaqAccountAnswer },
    { question: m.asterFaqSeen, answer: m.asterFaqSeenAnswer },
    { question: m.asterFaqAgents, answer: m.asterFaqAgentsAnswer },
    { question: m.asterFaqOnshape, answer: m.asterFaqOnshapeAnswer },
    { question: m.asterFaqEdit, answer: m.asterFaqEditAnswer },
    { question: m.asterFaqMaterial, answer: m.asterFaqMaterialAnswer },
    { question: m.asterFaqDecisions, answer: m.asterFaqDecisionsAnswer },
    { question: m.asterFaqTrust, answer: m.asterFaqTrustAnswer }
];

/** What teams ask before they try Aster. */
export function AsterFaq(): ReactNode {
    return (
        <Stack>
            <Title order={3}>{m.asterFaqTitle()}</Title>
            <Accordion variant="separated">
                {QUESTIONS.map(({ question, answer }) => (
                    <Accordion.Item key={question()} value={question()}>
                        <Accordion.Control>
                            <Text fw={FontWeight.SEMI_BOLD}>{question()}</Text>
                        </Accordion.Control>
                        <Accordion.Panel>{answer()}</Accordion.Panel>
                    </Accordion.Item>
                ))}
            </Accordion>
        </Stack>
    );
}
