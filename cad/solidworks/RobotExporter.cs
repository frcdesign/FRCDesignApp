using System;
using System.IO;
using System.IO.Compression;
using SolidWorks.Interop.sldworks;
using SolidWorks.Interop.swconst;

namespace FRCDesignApp.SolidWorks
{
    internal sealed class OpenRobot(IModelDoc2 document, string name)
    {
        public IModelDoc2 Document { get; } = document;
        public string Name { get; } = name;
    }

    /// <summary>Writes the open assembly, or part, as a STEP file.</summary>
    internal sealed class RobotExporter(ISldWorks app)
    {
        public OpenRobot Open()
        {
            var document = app.IActiveDoc2;
            if (
                document == null
                || document.GetType() == (int)swDocumentTypes_e.swDocDRAWING
            )
            {
                throw new InsertProblem("no-document");
            }
            string path = document.GetPathName();
            return new OpenRobot(
                document,
                string.IsNullOrEmpty(path)
                    ? document.GetTitle()
                    : Path.GetFileNameWithoutExtension(path)
            );
        }

        /// <returns>The STEP file, gzipped.</returns>
        public byte[] Export(OpenRobot robot)
        {
            string file = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.step");
            const int protocol = (int)swUserPreferenceIntegerValue_e.swStepAP;
            int hadProtocol = app.GetUserPreferenceIntegerValue(protocol);
            try
            {
                // The one that holds colors
                app.SetUserPreferenceIntegerValue(protocol, 214);
                // A lightweight part has no solids to write
                (robot.Document as IAssemblyDoc)?.ResolveAllLightWeightComponents(false);
                int errors = 0;
                int warnings = 0;
                bool isSaved = robot.Document.Extension.SaveAs(
                    file,
                    (int)swSaveAsVersion_e.swSaveAsCurrentVersion,
                    (int)swSaveAsOptions_e.swSaveAsOptions_Silent,
                    null,
                    ref errors,
                    ref warnings
                );
                if (!isSaved || !File.Exists(file))
                {
                    throw new InvalidOperationException(
                        $"SOLIDWORKS didn't export it ({errors})."
                    );
                }
                return Zip(file);
            }
            finally
            {
                app.SetUserPreferenceIntegerValue(protocol, hadProtocol);
                File.Delete(file);
            }
        }

        private static byte[] Zip(string file)
        {
            using var zipped = new MemoryStream();
            using (var zip = new GZipStream(zipped, CompressionLevel.Optimal))
            using (FileStream step = File.OpenRead(file))
            {
                step.CopyTo(zip);
            }
            return zipped.ToArray();
        }
    }
}
