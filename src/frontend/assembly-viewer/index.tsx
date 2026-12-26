/**
 * The page `parts assembly view` serves: an assembly file on this computer, drawn again whenever it's saved.
 * `skill/build.ts` builds it.
 */
import { MantineProvider } from "@mantine/core";
import { createRoot } from "react-dom/client";
import { createAppTheme } from "../theme";
import { LocalViewer } from "./local-viewer";

import "@mantine/core/styles.layer.css";
import "../main.scss";

const theme = createAppTheme("frcGreen");

createRoot(document.getElementById("root")!).render(
    <MantineProvider theme={theme} defaultColorScheme="auto">
        <LocalViewer />
    </MantineProvider>
);
