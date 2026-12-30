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
                const decal = (z) => ({
                    image: btoa(`image ${z}`), point: [0, 0, z], across: [1, 0, 0], up: [0, 1, 0],
                    width: 0.03, height: 0.02, mapping: 1
                });
                const decals = JSON.stringify([decal(0.01), decal(0.5)]);
                const send = (message) => webview.postMessage(JSON.stringify(message));
                send({ type: 'insert', id, fileKey, part, chunks: text.length, decalChunks: 2 });
                [decals.slice(0, 20), decals.slice(20)].forEach((text, index) => send({ type: 'decals', id, index, text }));
                text.forEach((text, index) => send({ type: 'step', id, index, text }));
            };
            webview.addEventListener('message', (event) => {
                const answer = JSON.parse(event.data);
                answers.push(answer.problem ? `${answer.problem} ${answer.detail ?? ''}`.trim() : answer.decalProblem ?? answer.type);
                if (answers.length < keys.length) insert(keys[answers.length]);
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
            bool passed = Check("the page got an install id", Guid.TryParse(lines[0].Replace("?install=", ""), out _));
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
                            "no-document"
                        }
                    )
            );
            passed &= Check(
                "each configuration has one file, whose name Windows takes",
                files.SequenceEqual(new[] { "Bearing 1 2 hex abc.SLDPRT", "Bearing 1 2 hex def.SLDPRT" })
            );
            passed &= Check(
                "each file holds the whole STEP file",
                File.ReadAllText(Path.Combine(folder, "FRCDesignApp", "Bearing 1 2 hex abc.SLDPRT")) == "ISO-10303-21;abc"
            );
            passed &= Check(
                "each part has the decal with a face to go on, with its image beside it",
                solidworks.Decals.SequenceEqual(
                    new[] { "abc 1.png = image 0.01, 0.03 wide, on 0.01", "def 1.png = image 0.01, 0.03 wide, on 0.01" }
                )
            );
            passed &= Check("the assembly has all three", solidworks.Placed.Count == 3);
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
            private string _file = "";

            public ISldWorks App { get; }
            public List<string> Placed { get; } = new();
            public List<string> Decals { get; } = new();
            public bool HasInterconnect { get; private set; } = true;
            public double Density { get; private set; } = 1000;

            public FakeSolidWorks(string folder, Form window)
            {
                int activeAsked = 0;
                var component = Fake<Component2>((_, _) => true);
                _assembly = Fake<ModelDoc2>(
                    (method, args) =>
                        method switch
                        {
                            "GetType" => 2,
                            // The page's fourth insert is into an assembly nobody has saved
                            "GetPathName" => activeAsked == 4 ? "" : Path.Combine(folder, "Robot.SLDASM"),
                            "GetTitle" => "Robot",
                            "AddComponent5" => Place((string)args[0], component),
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
                                return Part();
                            case "OpenDoc6":
                                return Part();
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
            private IModelDoc2 Part()
            {
                const double volume = 2e-6;
                var mass = Fake<MassProperty>(
                    (method, _) => method == "get_Volume" ? volume : volume * Density
                );
                var properties = Fake<CustomPropertyManager>((_, _) => 0);
                var configuration = Fake<Configuration>((_, _) => null);
                var faces = new[] { Face(0), Face(0.01), Face(0.02) };
                var body = Fake<Body2>((_, _) => faces);
                string image = "";
                double width = 0;
                object? decalFace = null;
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
                            case "AddDecal":
                                double[] on = ((IFace2)decalFace!).GetClosestPointOn(0, 0, 0) as double[] ?? [];
                                Decals.Add(
                                    $"{Path.GetFileName(image)} = {File.ReadAllText(image)}, {width} wide, on {on[2]}"
                                );
                                args[1] = 1;
                                return true;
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

            /// <summary>Level with one height, and endless.</summary>
            private static object Face(double height) =>
                Fake<Face2>((_, args) => new[] { (double)args[0], (double)args[1], height, 0, 0 });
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
