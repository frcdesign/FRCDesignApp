import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import * as vscode from "vscode";
import { LanguageClient, type LanguageClientOptions, type ServerOptions, TransportKind } from "vscode-languageclient/node";
import { UiPreview, featureNames } from "./uiPreview";

const CONFIG_FILE = "fs.toml";
// Where `fs audit --open` asks for a feature's preview (see fs/src/cli/audit.ts's OPEN_REQUEST)
const OPEN_REQUEST = ".fs-audit/open.json";

let client: LanguageClient | undefined;
let serverModule = "";

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  serverModule = context.asAbsolutePath(path.join("out", "server.js"));
  const output = vscode.window.createOutputChannel("FeatureScript Language Server");
  context.subscriptions.push(output);

  context.subscriptions.push(
    vscode.commands.registerCommand("featurescript.restartServer", async () => {
      await stopClient();
      await startClient(output);
    }),
    vscode.commands.registerCommand("featurescript.push", () => runFs(["push"])),
    vscode.commands.registerCommand("featurescript.pushFile", (uri?: vscode.Uri) => {
      const target = uri ?? vscode.window.activeTextEditor?.document.uri;
      if (!target || target.scheme !== "file") {
        void vscode.window.showWarningMessage("Open a FeatureScript file to push it.");
        return;
      }
      return runFs(["push", target.fsPath]);
    }),
    vscode.commands.registerCommand("featurescript.pull", () => runFs(["pull"])),
    vscode.commands.registerCommand("featurescript.sync", () => runFs(["sync"])),
    vscode.commands.registerCommand("featurescript.status", () => runFs(["status"])),
    vscode.commands.registerCommand("featurescript.previewUi", (uri?: vscode.Uri) => {
      const target = uri ?? vscode.window.activeTextEditor?.document.uri;
      const root = repoRoot();
      if (!target || target.scheme !== "file" || !root || !isRepoRoot(root)) {
        void vscode.window.showWarningMessage("Open a FeatureScript file defining a feature in the repo to preview it.");
        return;
      }
      UiPreview.show(target, () => client);
    }),
    vscode.workspace.onDidSaveTextDocument((document) => UiPreview.saved(document)),
    vscode.window.onDidChangeActiveColorTheme(() => UiPreview.renderAll()),
    // Shows the preview button for files defining a feature
    vscode.window.onDidChangeActiveTextEditor(updateDefinesFeature),
    vscode.workspace.onDidChangeTextDocument((event) => {
      UiPreview.changed(event.document);
      if (event.document === vscode.window.activeTextEditor?.document) {
        updateDefinesFeature(vscode.window.activeTextEditor);
      }
    })
  );
  updateDefinesFeature(vscode.window.activeTextEditor);
  watchOpenRequests(context);

  await startClient(output);
}

function updateDefinesFeature(editor: vscode.TextEditor | undefined): void {
  const defines = editor?.document.languageId === "featurescript" && featureNames(editor.document.getText()).length > 0;
  void vscode.commands.executeCommand("setContext", "featurescript.definesFeature", defines);
}

/** Shows the previews `fs audit --open` asks for, when it writes its request. */
function watchOpenRequests(context: vscode.ExtensionContext): void {
  const root = repoRoot();
  if (!root || !isRepoRoot(root)) {
    return;
  }
  const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(root, OPEN_REQUEST));
  // Writing the file can be seen as it's created and then changed
  let last = { text: "", time: 0 };
  const open = async (uri: vscode.Uri): Promise<void> => {
    let request: { file?: unknown; feature?: unknown };
    try {
      const text = Buffer.from(await vscode.workspace.fs.readFile(uri)).toString("utf8");
      if (text === last.text && Date.now() - last.time < 1000) {
        return;
      }
      last = { text, time: Date.now() };
      request = JSON.parse(text);
    } catch {
      return;
    }
    if (typeof request.file === "string") {
      UiPreview.show(vscode.Uri.file(request.file), () => client, typeof request.feature === "string" ? request.feature : undefined);
    }
  };
  context.subscriptions.push(watcher, watcher.onDidCreate(open), watcher.onDidChange(open));
}

export async function deactivate(): Promise<void> {
  await stopClient();
}

/** Whether a folder is the repo root: it holds fs.toml, which configures the fs CLI. */
function isRepoRoot(folder: string): boolean {
  return fs.existsSync(path.join(folder, CONFIG_FILE));
}

/** The repo root, falling back to the first workspace folder. */
function repoRoot(): string | undefined {
  const folders = (vscode.workspace.workspaceFolders ?? []).map((folder) => folder.uri.fsPath);
  return folders.find(isRepoRoot) ?? folders[0];
}

/** A command setting (`featurescript.server.command` or `featurescript.fs.command`), if it's set. */
function configuredCommand(setting: string): { command: string; args: string[] } | undefined {
  const configured = vscode.workspace.getConfiguration("featurescript").get<string[]>(setting, []);
  return configured.length > 0 ? { command: configured[0]!, args: configured.slice(1) } : undefined;
}

/**
 * The language server: the configured command (over stdio); else the repo's own source, run with Node and tsx; else
 * the one bundled with the extension. The repo's source comes first because part sets' definitions are `.ts` modules
 * that import the repo's configured-studios.ts, which only the unbundled server shares with them.
 */
function serverOptions(root: string | undefined): ServerOptions {
  const configured = configuredCommand("server.command");
  if (configured) {
    return { command: configured.command, args: configured.args, options: root ? { cwd: root } : {} };
  }
  const source = root ? path.join(root, "fs", "src", "lsp", "main.ts") : undefined;
  const loader = root ? path.join(root, "node_modules", "tsx", "dist", "loader.mjs") : undefined;
  const fromSource = source && loader && fs.existsSync(source) && fs.existsSync(loader);
  const module = fromSource ? source : serverModule;
  const execArgv = fromSource ? ["--import", pathToFileURL(loader).href] : [];
  const options = { ...(root ? { cwd: root } : {}), execArgv };
  return {
    run: { module, transport: TransportKind.ipc, options },
    debug: { module, transport: TransportKind.ipc, options: { ...options, execArgv: [...execArgv, "--nolazy", "--inspect=6009"] } }
  };
}

/** The fs CLI: the configured command, or the repo's TypeScript run with tsx. */
function fsCommand(): { command: string; args: string[] } {
  return configuredCommand("fs.command") ?? { command: "npx", args: ["tsx", "fs/src/cli/main.ts"] };
}

async function startClient(output: vscode.OutputChannel): Promise<void> {
  const root = repoRoot();
  const server = serverOptions(root);
  const clientOptions: LanguageClientOptions = {
    documentSelector: [{ language: "featurescript" }],
    outputChannel: output
  };
  client = new LanguageClient("featurescript", "FeatureScript Language Server", server, clientOptions);
  try {
    await client.start();
  } catch (error) {
    client = undefined;
    const message = error instanceof Error ? error.message : String(error);
    const choice = await vscode.window.showErrorMessage(
      `Failed to start the FeatureScript language server: ${message}. Rebuild the extension (\`npm run build\` in fs/vscode-extension), or set featurescript.server.command.`,
      "Open Settings"
    );
    if (choice === "Open Settings") {
      await vscode.commands.executeCommand("workbench.action.openSettings", "featurescript.server.command");
    }
  }
}

async function stopClient(): Promise<void> {
  const running = client;
  client = undefined;
  if (running) {
    await running.stop();
  }
}

/** Runs the fs CLI in a terminal so its output (and any conflicts) are visible. */
async function runFs(fsArgs: string[]): Promise<void> {
  const root = repoRoot();
  if (!root || !isRepoRoot(root)) {
    void vscode.window.showWarningMessage(`Open the repo (which holds ${CONFIG_FILE}) to use FeatureScript commands.`);
    return;
  }
  // The CLI reads files from disk
  await vscode.workspace.saveAll(false);
  const { command, args } = fsCommand();
  const task = new vscode.Task(
    { type: "shell", fs: fsArgs.join(" ") },
    vscode.TaskScope.Workspace,
    `fs ${fsArgs.map((arg) => path.isAbsolute(arg) ? path.relative(root, arg) : arg).join(" ")}`,
    "featurescript",
    new vscode.ShellExecution(command, [...args, ...fsArgs], { cwd: root })
  );
  task.presentationOptions = {
    reveal: vscode.TaskRevealKind.Always,
    panel: vscode.TaskPanelKind.Shared,
    clear: true
  };
  await vscode.tasks.executeTask(task);
}
