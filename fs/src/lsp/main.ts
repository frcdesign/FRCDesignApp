/** Runs the FeatureScript language server over stdio, or Node IPC when started with `--node-ipc`. */

import { ProposedFeatures, createConnection } from "vscode-languageserver/node";
import { startServer } from "./server.ts";

startServer(createConnection(ProposedFeatures.all));
