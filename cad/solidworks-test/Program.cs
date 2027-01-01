using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Runtime.InteropServices;
using System.Runtime.Remoting.Messaging;
using System.Runtime.Remoting.Proxies;
using System.Threading.Tasks;
using System.Windows.Forms;
using SolidWorks.Interop.sldworks;
using Environment = System.Environment;

namespace FRCDesignApp.SolidWorks
{
    /// <summary>
    /// The add-in in a window of its own, with a stand-in for SOLIDWORKS and a page that inserts parts as the app's
    /// does. Its web view is real, so this runs on Windows alone.
    /// </summary>
    internal static class Program
    {
        private const string Origin = "http://localhost:8931";

        /// <summary>Inserts one part twice and another once, then with no assembly open, and sends back each answer.</summary>
        private const string Page =
            @"<script>
            const webview = window.chrome.webview;
            const answers = [];
            const keys = ['abc', 'abc', 'def', 'unsaved', 'none'];
            const insert = (fileKey) => {
                const id = crypto.randomUUID();
                const text = ['ISO-10303-21;', fileKey];
                const part = { name: 'Bearing 1/2"" hex', partNumber: 'WCP-0027', mass: 0.012 };
                const decal = (z, mapping = 1) => ({
                    image: btoa(`image ${z}`), point: [0, 0, z], across: [1, 0, 0], up: [0, 1, 0],
                    width: 0.03, height: 0.02, mapping
                });
                const decals = JSON.stringify([decal(0.01), decal(0.5), decal(0.02, 0)]);
                const send = (message) => webview.postMessage(JSON.stringify(message));
                send({ type: 'insert', id, fileKey, part, chunks: text.length, decalChunks: 2 });
                [decals.slice(0, 20), decals.slice(20)].forEach((text, index) => send({ type: 'decals', id, index, text }));
                text.forEach((text, index) => send({ type: 'step', id, index, text }));
            };
            const unzip = (text) => {
                const bytes = Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));
                return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
            };
            webview.addEventListener('message', async (event) => {
                const answer = JSON.parse(event.data);
                if (answer.type === 'robot') answer.type = await unzip(answer.text);
                answers.push(answer.problem ? `${answer.problem} ${answer.detail ?? ''}`.trim() : answer.decalProblem ?? answer.type);
                if (answers.length < keys.length) insert(keys[answers.length]);
                else if (answers.length === keys.length) {
                    // Not a page a browser would open
                    webview.postMessage(JSON.stringify({ type: 'export', id: 'robot', url: 'none:?transfer=1' }));
                }
                else fetch('/answers', { method: 'POST', body: location.search + '\n' + answers.join('\n') });
            });
            insert(keys[0]);
            </script>";

        [DllImport("user32.dll")]
        private static extern IntPtr SetParent(IntPtr child, IntPtr parent);

        [STAThread]
        private static int Main()
        {
            Environment.SetEnvironmentVariable("FRCDESIGN_APP_ORIGIN", Origin);
            string folder = Path.Combine(Path.GetTempPath(), $"solidworks-{Guid.NewGuid():N}");
            Directory.CreateDirectory(folder);
            using var window = new Form { Width = 400, Height = 600 };
            var solidworks = new FakeSolidWorks(folder, window);
            var addIn = new AddIn();
            string? answers = null;

            using var server = new HttpListener();
            server.Prefixes.Add(Origin + "/");
            server.Start();
            _ = Serve(
                server,
                body =>
                {
                    answers = body;
                    window.BeginInvoke(new Action(window.Close));
                }
            );
            using var timeout = new Timer { Interval = 60_000, Enabled = true };
            timeout.Tick += (_, _) => window.Close();
            window.Shown += (_, _) => addIn.ConnectToSW(solidworks.App, 1);
            Application.Run(window);
            addIn.DisconnectFromSW();

            string[] lines = (answers ?? "").Split('\n');
            string[] files = Directory
                .GetFiles(Path.Combine(folder, "FRCDesignApp"))
                .Select(Path.GetFileName)
                .OrderBy(name => name)
                .ToArray();
            bool passed = Check("the page got an install id", Guid.TryParse(lines[0].Replace("?install=", "").Replace("&version=2", ""), out _));
            passed &= Check(
                "each insert got its answer",
                lines
                    .Skip(1)
                    .SequenceEqual(
                        new[]
                        {
                            "No face is where it goes.",
                            "inserted",
                            "No face is where it goes.",
                            "unsaved",
                            "no-document",
                            "ISO-10303-21;robot"
                        }
                    )
            );
            passed &= Check(
                "each configuration has one file, whose name Windows takes",
                files.SequenceEqual(new[] { "Bearing 1 2 hex def.SLDPRT", "Bearing 1 2 hex.SLDPRT" })
            );
            passed &= Check(
                "each file holds the whole STEP file",
                File.ReadAllText(Path.Combine(folder, "FRCDesignApp", "Bearing 1 2 hex.SLDPRT")) == "ISO-10303-21;abc"
            );
            passed &= Check(
                "each part has the decal with a face to go on, with its image beside it",
                solidworks.Decals.SequenceEqual(
                    new[] { "abc", "def" }.SelectMany(
                        key =>
                            new[]
                            {
                                $"{key} 1.png = image 0.01, 0.03 wide, on 0.01",
                                // A quarter turn back from the face's middle, whose up is the decal's across
                                $"{key} 3.png = image 0.02, 0.03 wide, on 0.02, at -0.047, 0.01, turned 90"
                            }
                    )
                )
            );
            passed &= Check(
                "the assembly has the first twice, and the second",
                solidworks.Placed.SequenceEqual(
                    new[] { "Bearing 1 2 hex.SLDPRT", "Bearing 1 2 hex.SLDPRT", "Bearing 1 2 hex def.SLDPRT" }
                )
            );
            passed &= Check("no part's window is left open", solidworks.OpenParts == 0);
            passed &= Check("3D Interconnect is on again", solidworks.HasInterconnect);
            passed &= Check("the part weighs what it should", Math.Abs(solidworks.Density - 6000) < 1);
            Console.WriteLine(string.Join("\n", lines.Concat(files).Concat(solidworks.Placed)));
            return passed ? 0 : 1;
        }

        private static bool Check(string what, bool holds)
        {
            Console.WriteLine($"{(holds ? "ok  " : "FAIL")} {what}");
            return holds;
        }

        private static async Task Serve(HttpListener server, Action<string> onAnswers)
        {
            while (server.IsListening)
            {
                HttpListenerContext context = await server.GetContextAsync();
                if (context.Request.HttpMethod == "POST")
                {
                    onAnswers(new StreamReader(context.Request.InputStream).ReadToEnd());
                }
                else
                {
                    context.Response.ContentType = "text/html";
                    using var writer = new StreamWriter(context.Response.OutputStream);
                    writer.Write(Page);
                }
                context.Response.Close();
            }
        }

        /// <summary>As much of SOLIDWORKS as the add-in uses, keeping each part's STEP text as its part file.</summary>
        private sealed class FakeSolidWorks
        {
            private readonly IModelDoc2 _assembly;
            private readonly Dictionary<string, string> _keys = new();
            private bool _isHidden;
            private string _file = "";

            public ISldWorks App { get; }
            public List<string> Placed { get; } = new();
            public List<string> Decals { get; } = new();
            public bool HasInterconnect { get; private set; } = true;
            public double Density { get; private set; } = 1000;
            public int OpenParts { get; private set; }

            public FakeSolidWorks(string folder, Form window)
            {
                int activeAsked = 0;
                var component = Fake<Component2>((_, _) => true);
                var extension = Fake<ModelDocExtension>(
                    (method, args) =>
                    {
                        if (method != "SaveAs") return null;
                        File.WriteAllText((string)args[0], "ISO-10303-21;robot");
                        return true;
                    }
                );
                _assembly = Fake<ModelDoc2>(
                    (method, args) =>
                        method switch
                        {
                            "GetType" => 2,
                            // The page's fourth insert is into an assembly nobody has saved
                            "GetPathName" => activeAsked == 4 ? "" : Path.Combine(folder, "Robot.SLDASM"),
                            "GetTitle" => "Robot",
                            "get_Extension" => extension,
                            "AddComponents3" => new object[] { Place(((string[])args[0])[0], component) },
                            _ => null
                        },
                    typeof(IAssemblyDoc)
                );
                var view = Fake<TaskpaneView>(
                    (method, args) =>
                    {
                        if (method != "DisplayWindowFromHandlex64") return true;
                        SetParent(new IntPtr((long)args[0]), window.Handle);
                        Control.FromHandle(new IntPtr((long)args[0])).Size = window.ClientSize;
                        return true;
                    }
                );
                App = Fake<ISldWorks>(
                    (method, args) =>
                    {
                        switch (method)
                        {
                            case "CreateTaskpaneView3":
                                return view;
                            case "get_IActiveDoc2":
                                activeAsked++;
                                return activeAsked == 5 ? null : _assembly;
                            case "GetUserPreferenceToggle":
                                return HasInterconnect;
                            case "SetUserPreferenceToggle":
                                HasInterconnect = (bool)args[1];
                                return null;
                            case "GetUserPreferenceIntegerValue":
                                return 0;
                            case "SetUserPreferenceIntegerValue":
                                return true;
                            case "LoadFile4":
                                if (HasInterconnect) throw new InvalidOperationException("Linked to the STEP file");
                                _file = File.ReadAllText((string)args[0]);
                                OpenParts++;
                                return Part("");
                            case "OpenDoc6":
                                OpenParts++;
                                return Part((string)args[0]);
                            case "CloseDoc":
                                OpenParts--;
                                return null;
                            case "DocumentVisible":
                                _isHidden = !(bool)args[0];
                                return null;
                            default:
                                return null;
                        }
                    }
                );
            }

            private IComponent2 Place(string file, IComponent2 component)
            {
                Placed.Add(Path.GetFileName(file));
                return component;
            }

            /// <summary>A part of 2 cm^3.</summary>
            private IModelDoc2 Part(string file)
            {
                const double volume = 2e-6;
                var mass = Fake<MassProperty>(
                    (method, _) => method == "get_Volume" ? volume : volume * Density
                );
                var properties = Fake<CustomPropertyManager>(
                    (method, args) =>
                    {
                        bool isKey = (string)args[0] == "FRCDesignApp";
                        if (method == "Get") return isKey && _keys.TryGetValue(file, out string key) ? key : "";
                        if (isKey) _keys[file] = (string)args[2];
                        return 0;
                    }
                );
                var configuration = Fake<Configuration>((_, _) => null);
                var faces = new[] { Face(0), Face(0.01), Face(0.02) };
                var body = Fake<Body2>((_, _) => faces);
                string image = "";
                double width = 0;
                object? decalFace = null;
                var position = new double[3];
                int mapping = -1;
                int decalCount = 0;
                var decal = Fake<RenderMaterial>(
                    (method, args) =>
                    {
                        switch (method)
                        {
                            case "set_TextureFilename":
                                image = (string)args[0];
                                return null;
                            case "set_Width":
                                width = (double)args[0];
                                return null;
                            case "set_MappingType":
                                mapping = (int)args[0];
                                return null;
                            case "set_XPosition":
                                position[0] = (double)args[0];
                                return null;
                            case "set_YPosition":
                                position[1] = (double)args[0];
                                return null;
                            case "set_RotationAngle":
                                position[2] = (double)args[0];
                                return null;
                            case "AddEntity":
                                decalFace = args[0];
                                return true;
                            default:
                                return null;
                        }
                    },
                    typeof(Decal)
                );
                var extension = Fake<ModelDocExtension>(
                    (method, args) =>
                    {
                        switch (method)
                        {
                            case "SaveAs":
                                File.WriteAllText((string)args[0], _file);
                                return true;
                            case "get_CustomPropertyManager":
                                return properties;
                            case "CreateDecal":
                                return decal;
                            case "AddDecal" when _isHidden:
                                return true;
                            case "AddDecal":
                                double[] on = ((IFace2)decalFace!).GetClosestPointOn(0, 0, 0) as double[] ?? [];
                                Decals.Add(
                                    $"{Path.GetFileName(image)} = {File.ReadAllText(image)}, {width} wide, on {on[2]}"
                                        + (
                                            mapping == 0
                                                ? $", at {position[0]:0.###}, {position[1]:0.###}, turned {position[2]:0.#}"
                                                : ""
                                        )
                                );
                                decalCount++;
                                args[1] = 1;
                                return true;
                            case "GetDecalsCount":
                                return decalCount;
                            case "CreateMassProperty":
                                return mass;
                            case "GetUserPreferenceDouble":
                                return Density;
                            case "SetUserPreferenceDouble":
                                Density = (double)args[2];
                                return true;
                            default:
                                return null;
                        }
                    }
                );
                return Fake<ModelDoc2>(
                    (method, _) =>
                        method switch
                        {
                            "get_Extension" => extension,
                            "IGetActiveConfiguration" => configuration,
                            "GetTitle" => "Imported",
                            "Save3" => true,
                            "GetBodies2" => new object[] { body },
                            _ => null
                        },
                    typeof(IPartDoc)
                );
            }

            /// <summary>
            /// Level with one height, and endless. Its parameters are an angle on a 30 mm radius, which runs down, and meters
            /// across.
            /// </summary>
            private static object Face(double height)
            {
                var surface = Fake<Surface>(
                    (_, _) => new[] { 0, 0, height, 0, -0.03, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1 }
                );
                return Fake<Face2>(
                    (method, args) =>
                        method switch
                        {
                            "GetSurface" => surface,
                            "GetUVBounds" => new[] { 2 * Math.PI, 3 * Math.PI, 0, 0.02 },
                            _ => new[] { (double)args[0], (double)args[1], height, 0, 0.02 }
                        }
                );
            }
        }

        private static T Fake<T>(Func<string, object[], object?> answer, params Type[] alsoA) =>
            (T)new FakeProxy(typeof(T), alsoA.Append(typeof(T)).ToArray(), answer).GetTransparentProxy();

        private sealed class FakeProxy(Type type, Type[] isA, Func<string, object[], object?> answer)
            : RealProxy(type),
                System.Runtime.Remoting.IRemotingTypeInfo
        {
            public string? TypeName { get; set; }

            public bool CanCastTo(Type fromType, object o) =>
                isA.Any(fromType.IsAssignableFrom);

            public override IMessage Invoke(IMessage message)
            {
                var call = (IMethodCallMessage)message;
                try
                {
                    object? result = answer(call.MethodName, call.Args);
                    Type returns = ((System.Reflection.MethodInfo)call.MethodBase).ReturnType;
                    if (result == null && returns.IsValueType && returns != typeof(void))
                    {
                        result = Activator.CreateInstance(returns);
                    }
                    return new ReturnMessage(result, call.Args, call.ArgCount, call.LogicalCallContext, call);
                }
                catch (Exception error)
                {
                    return new ReturnMessage(error, call);
                }
            }
        }
    }
}
