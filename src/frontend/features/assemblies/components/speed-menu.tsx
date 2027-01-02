import { Button, Input, Menu, SegmentedControl, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { USUAL_AMPS } from "../../../../../skill/src/assembly/travel-time.ts";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Playing } from "../assembly-stage";
import type { Speed } from "../playback";
import { isKnown, type Timed } from "../real-time";
import { useSpeed } from "../use-speed";
import styles from "./play-bar.module.css";

const TIMES = [0.5, 1, 2];

interface SpeedProps {
    /** Absent where there's no one time to give, such as for several movements. */
    real?: Playing["real"];
}

/** How fast animations play, or this one as fast as it really goes. */
export function SpeedMenu(props: SpeedProps): ReactNode {
    const { real } = props;
    const { shown, choices, pick } = useChoices(real);
    return (
        <Menu position="top-end" shadow="md" width="15rem">
            <Menu.Target>
                <Button
                    variant="subtle"
                    size="compact-sm"
                    color={StatusColor.NEUTRAL}
                    flex="none"
                >
                    {shown === "real" && isKnown(real)
                        ? m.assemblyViewerSeconds({
                              seconds: secondsOf(real.there)
                          })
                        : m.assemblyViewerSpeedTimes({ times: String(shown) })}
                </Button>
            </Menu.Target>
            <Menu.Dropdown>
                <Menu.Label>{m.assemblyViewerSpeed()}</Menu.Label>
                <Menu.RadioGroup value={String(shown)} onChange={pick}>
                    {choices.map(({ value, label, disabled }) => (
                        <Menu.RadioItem
                            key={value}
                            value={value}
                            disabled={disabled}
                            closeMenuOnClick
                        >
                            {label}
                        </Menu.RadioItem>
                    ))}
                </Menu.RadioGroup>
                {real && (
                    <div className={styles.help}>
                        <RealTimeHelp real={real} />
                    </div>
                )}
            </Menu.Dropdown>
        </Menu>
    );
}

/** The same, among other settings. */
export function SpeedSwitch(props: SpeedProps): ReactNode {
    const { real } = props;
    const { shown, choices, pick } = useChoices(real);
    return (
        <Input.Wrapper label={m.assemblyViewerSpeed()} maw="16rem">
            <SegmentedControl
                fullWidth
                data={choices}
                value={String(shown)}
                onChange={pick}
            />
            {real && <RealTimeHelp real={real} />}
        </Input.Wrapper>
    );
}

function RealTimeHelp(props: Required<SpeedProps>): ReactNode {
    const { real } = props;
    return (
        <Text fz="xs" c={StatusColor.DIMMED}>
            {isKnown(real)
                ? m.assemblyViewerRealTimeHelp({
                      there: secondsOf(real.there),
                      back: secondsOf(real.back),
                      amps: String(USUAL_AMPS)
                  })
                : m.assemblyViewerRealTimeUnknown()}
            {isKnown(real) && real.unweighed > 0 && (
                <>
                    {" "}
                    {m.assemblyViewerRealTimeUnweighed({
                        count: real.unweighed
                    })}
                </>
            )}
        </Text>
    );
}

function useChoices(real: SpeedProps["real"]) {
    const [speed, setSpeed] = useSpeed();
    const isRealKnown = isKnown(real);
    // One that's not known plays at the usual speed
    const shown: Speed = speed === "real" && !isRealKnown ? 1 : speed;
    const choices = [
        ...TIMES.map((times) => ({
            value: String(times),
            label: m.assemblyViewerSpeedTimes({ times: String(times) }),
            disabled: false
        })),
        ...(real
            ? [
                  {
                      value: "real" satisfies Speed,
                      label: m.assemblyViewerRealTime(),
                      disabled: !isRealKnown
                  }
              ]
            : [])
    ];
    const pick = (value: string) =>
        setSpeed(value === "real" ? "real" : Number(value));
    return { shown, choices, pick };
}

function secondsOf(times: readonly Timed[]): string {
    return times[times.length - 1].seconds.toFixed(2);
}
