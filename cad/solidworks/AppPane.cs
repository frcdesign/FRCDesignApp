using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace FRCDesignApp.SolidWorks
{
    /// <summary>
    /// The app in the Task Pane. What its page and this say to each other is in
    /// src/frontend/features/cad/bridge.ts.
    /// </summary>
    internal sealed class AppPane : UserControl
    {
        private static readonly string DataFolder = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "FRCDesignApp"
        );

        /// <summary>Counts up with each message the page can send: an older add-in ignores a newer one.</summary>
        private const int Version = 2;

        /// <summary>Characters of an exported robot in each message.</summary>
        private const int PieceLength = 4 * 1024 * 1024;

        private readonly PartInserter _inserter;
        private readonly RobotExporter _exporter;
        private readonly WebView2 _browser = new() { Dock = DockStyle.Fill };
        private readonly JavaScriptSerializer _json = new()
        {
            MaxJsonLength = int.MaxValue
        };

        // Parts whose file is still arriving, by the page's id
        private readonly Dictionary<string, Arriving> _arriving = new();

        private sealed class Arriving(PageMessage insert)
        {
            public PageMessage Insert { get; } = insert;
            public string?[] Steps { get; } = new string?[insert.chunks];
            public string?[] Decals { get; } = new string?[insert.decalChunks];
        }

        public AppPane(PartInserter inserter, RobotExporter exporter)
        {
            _inserter = inserter;
            _exporter = exporter;
            Controls.Add(_browser);
        }

        private static string AppOrigin { get; } =
            (
                Environment.GetEnvironmentVariable("FRCDESIGN_APP_ORIGIN")
                ?? File.ReadAllText(Path.Combine(AddIn.Folder, "origin.txt"))
            )
                .Trim()
                .TrimEnd('/');

        public async void Open()
        {
            try
            {
                CoreWebView2Environment.SetLoaderDllFolderPath(AddIn.Folder);
                var environment = await CoreWebView2Environment.CreateAsync(
                    null,
                    Path.Combine(DataFolder, "WebView2")
                );
                await _browser.EnsureCoreWebView2Async(environment);
                var core = _browser.CoreWebView2;
                core.WebMessageReceived += OnMessage;
                core.NavigationStarting += (_, args) =>
                {
                    if (IsAppUrl(args.Uri)) return;
                    args.Cancel = true;
                    OpenExternally(args.Uri);
                };
                core.NewWindowRequested += (_, args) =>
                {
                    args.Handled = true;
                    OpenExternally(args.Uri);
                };
                core.Navigate($"{AppOrigin}/solidworks?install={InstallId()}&version={Version}");
            }
            catch (WebView2RuntimeNotFoundException)
            {
                ShowText("Install Microsoft's WebView2 Runtime, then restart SOLIDWORKS.");
            }
            catch (Exception error)
            {
                ShowText($"The FRCDesignApp couldn't open.\n\n{error.Message}");
            }
        }

        private void ShowText(string text)
        {
            Controls.Clear();
            Controls.Add(
                new Label
                {
                    Text = text,
                    Dock = DockStyle.Fill,
                    Padding = new Padding(12),
                    ForeColor = SystemColors.ControlText
                }
            );
        }

        /// <summary>Random, and the only thing that tells one copy of the add-in from another.</summary>
        private static string InstallId()
        {
            string path = Path.Combine(DataFolder, "solidworks-install-id");
            if (File.Exists(path) && Guid.TryParse(File.ReadAllText(path), out Guid kept))
            {
                return kept.ToString();
            }
            string made = Guid.NewGuid().ToString();
            Directory.CreateDirectory(DataFolder);
            File.WriteAllText(path, made);
            return made;
        }

        private static bool IsAppUrl(string url) =>
            url.StartsWith(AppOrigin + "/", StringComparison.Ordinal);

        private static void OpenExternally(string url)
        {
            if (
                Uri.TryCreate(url, UriKind.Absolute, out Uri? uri)
                && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
            )
            {
                Process.Start(
                    new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true }
                );
            }
        }

        private void OnMessage(
            object? sender,
            CoreWebView2WebMessageReceivedEventArgs args
        )
        {
            if (!IsAppUrl(args.Source)) return;
            var message = _json.Deserialize<PageMessage>(args.TryGetWebMessageAsString());
            switch (message.type)
            {
                case "insert":
                    _arriving[message.id!] = new Arriving(message);
                    break;
                case "decals":
                    _arriving[message.id!].Decals[message.index] = message.text;
                    break;
                case "step":
                    Arriving arriving = _arriving[message.id!];
                    arriving.Steps[message.index] = message.text;
                    if (arriving.Steps.Contains(null)) return;
                    _arriving.Remove(message.id!);
                    // SOLIDWORKS runs a message loop of its own as it imports, which this event can't be inside
                    BeginInvoke(
                        () => Answer(message.id!, arriving)
                    );
                    break;
                case "export":
                    BeginInvoke(() => Export(message.id!, message.url!));
                    break;
                case "open-url":
                    OpenExternally(message.url!);
                    break;
            }
        }

        private void BeginInvoke(Action action) => base.BeginInvoke(action);

        private void Answer(string id, Arriving arriving)
        {
            Reply(id, () => Insert(id, arriving));
        }

        /// <summary>Opens the page that takes it first, so the person can sign in while SOLIDWORKS is busy.</summary>
        private void Export(string id, string url) =>
            Reply(
                id,
                () =>
                {
                    OpenRobot robot = _exporter.Open();
                    OpenExternally($"{url}&name={Uri.EscapeDataString(robot.Name)}");
                    string file = Convert.ToBase64String(_exporter.Export(robot));
                    int pieces = (file.Length + PieceLength - 1) / PieceLength;
                    for (int index = 0; index < pieces; index++)
                    {
                        int start = index * PieceLength;
                        string text = file.Substring(
                            start,
                            Math.Min(PieceLength, file.Length - start)
                        );
                        Post(new { type = "robot", id, index, pieces, text });
                    }
                }
            );

        private void Insert(string id, Arriving arriving)
        {
            PageMessage insert = arriving.Insert;
            string decals = string.Concat(arriving.Decals);
            var part = new PartToInsert(
                insert.fileKey!,
                insert.part!,
                decals.Length > 0 ? _json.Deserialize<PartDecal[]>(decals) : []
            );
            string? decalProblem = _inserter.Insert(part, string.Concat(arriving.Steps));
            Post(
                decalProblem == null
                    ? new { type = "inserted", id }
                    : new { type = "inserted", id, decalProblem }
            );
        }

        /// <summary>Does what the page asked, or says why it can't be done.</summary>
        private void Reply(string id, Action action)
        {
            try
            {
                action();
            }
            catch (InsertProblem problem)
            {
                Post(new { type = "problem", id, problem = problem.Message });
            }
            catch (Exception error)
            {
                Post(
                    new
                    {
                        type = "problem",
                        id,
                        problem = "failed",
                        detail = error.Message
                    }
                );
            }
        }

        private void Post(object message) =>
            _browser.CoreWebView2.PostWebMessageAsString(_json.Serialize(message));
    }

    /// <summary>Any of the page's messages, with the fields its type has.</summary>
    internal sealed class PageMessage
    {
        public string? type { get; set; }
        public string? id { get; set; }
        public string? fileKey { get; set; }
        public PartInfo? part { get; set; }
        public int chunks { get; set; }
        public int decalChunks { get; set; }
        public int index { get; set; }
        public string? text { get; set; }
        public string? url { get; set; }
    }

    /// <summary>One of a part's decals, in the part's own meters.</summary>
    internal sealed class PartDecal
    {
        public string image { get; set; } = "";
        public double[] point { get; set; } = [];
        public double[] across { get; set; } = [];
        public double[] up { get; set; } = [];
        public double width { get; set; }
        public double height { get; set; }
        public int mapping { get; set; }
    }

    internal sealed class PartInfo
    {
        public string name { get; set; } = "Part";
        public string? vendor { get; set; }
        public string? partNumber { get; set; }
        public string? url { get; set; }
        public double? mass { get; set; }
    }
}
