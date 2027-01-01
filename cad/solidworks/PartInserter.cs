using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using SolidWorks.Interop.sldworks;
using SolidWorks.Interop.swconst;

namespace FRCDesignApp.SolidWorks
{
    /// <summary>Something the person can put right; the page has the words.</summary>
    internal sealed class InsertProblem(string problem) : Exception(problem);

    internal sealed class PartToInsert(string fileKey, PartInfo info, PartDecal[] decals)
    {
        /// <summary>Names the configuration, the same in every release.</summary>
        public string FileKey { get; } = fileKey;
        public PartInfo Info { get; } = info;
        public PartDecal[] Decals { get; } = decals;
    }

    /// <summary>Puts a STEP file into the open assembly, as a part file kept beside it.</summary>
    internal sealed class PartInserter(ISldWorks app)
    {
        private const string PartsFolder = "FRCDesignApp";
        private const string DecalsFolder = "decals";

        /// <summary>The custom property that says which configuration a part is.</summary>
        private const string KeyProperty = "FRCDesignApp";

        /// <summary>`IRenderMaterial.MappingType`: wraps a face as a label does.</summary>
        private const int SurfaceMapping = 0;

        /// <returns>Why any of its decals are missing.</returns>
        public string? Insert(PartToInsert part, string step)
        {
            var assembly = app.IActiveDoc2;
            if (assembly?.GetType() != (int)swDocumentTypes_e.swDocASSEMBLY)
            {
                throw new InsertProblem("no-document");
            }
            string assemblyPath = assembly.GetPathName();
            if (string.IsNullOrEmpty(assemblyPath)) throw new InsertProblem("unsaved");

            string folder = Path.Combine(
                Path.GetDirectoryName(assemblyPath)!,
                PartsFolder
            );
            Directory.CreateDirectory(folder);
            string plain = Path.Combine(folder, $"{FileName(part.Info.name)}.SLDPRT");
            string? made = Find(folder, plain, part.FileKey);
            if (made != null)
            {
                Place(assembly, made);
                return null;
            }
            string file = IsTaken(plain)
                ? Path.Combine(folder, $"{FileName(part.Info.name)} {part.FileKey}.SLDPRT")
                : plain;
            Import(step, file);
            string? decalProblem = Finish(part, file);
            int activated = 0;
            app.ActivateDoc3(
                assembly.GetTitle(),
                false,
                (int)swRebuildOnActivation_e.swDontRebuildActiveDoc,
                ref activated
            );
            Place(assembly, file);
            return decalProblem;
        }

        /// <summary>The file already made of this configuration.</summary>
        private string? Find(string folder, string plain, string fileKey)
        {
            string? coded = Directory
                .EnumerateFiles(folder, $"* {fileKey}.SLDPRT")
                // SOLIDWORKS keeps a lock file of this name beside each open one
                .FirstOrDefault(file => !Path.GetFileName(file).StartsWith("~$"));
            if (coded != null) return coded;
            return File.Exists(plain) && ReadKey(plain) == fileKey ? plain : null;
        }

        /// <summary>SOLIDWORKS takes two open files of one name for the same part, wherever they are.</summary>
        private bool IsTaken(string file)
        {
            if (File.Exists(file)) return true;
            object? open = app.GetDocuments();
            return (open as object[] ?? [])
                .OfType<IModelDoc2>()
                .Any(document =>
                    string.Equals(
                        Path.GetFileName(document.GetPathName()),
                        Path.GetFileName(file),
                        StringComparison.OrdinalIgnoreCase
                    )
                );
        }

        private string ReadKey(string file)
        {
            if (app.GetOpenDocumentByName(file) is IModelDoc2 open) return KeyOf(open);
            const int part = (int)swDocumentTypes_e.swDocPART;
            app.DocumentVisible(false, part);
            try
            {
                IModelDoc2 document = OpenPart(file);
                string key = KeyOf(document);
                app.CloseDoc(document.GetTitle());
                return key;
            }
            finally
            {
                app.DocumentVisible(true, part);
            }
        }

        private static string KeyOf(IModelDoc2 document) =>
            document.Extension.get_CustomPropertyManager("").Get(KeyProperty);

        private static string FileName(string name)
        {
            string clean = Regex.Replace(name, @"[\\/:*?""<>|@\x00-\x1f\s]+", " ");
            clean = clean.Trim(' ', '.');
            if (clean.Length > 80) clean = clean.Substring(0, 80).Trim();
            return clean.Length > 0 ? clean : "Part";
        }

        private void Import(string step, string file)
        {
            string stepFile = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.step");
            const int interconnect = (int)
                swUserPreferenceToggle_e.swMultiCAD_Enable3DInterconnect;
            const int saveAs = (int)
                swUserPreferenceIntegerValue_e.swSaveAssemblyAsPartOptions;
            bool hadInterconnect = app.GetUserPreferenceToggle(interconnect);
            int hadSaveAs = app.GetUserPreferenceIntegerValue(saveAs);
            try
            {
                File.WriteAllText(stepFile, step);
                // It would keep the part linked to the STEP file
                app.SetUserPreferenceToggle(interconnect, false);
                // A file of several parts opens as an assembly, saved here as one part
                app.SetUserPreferenceIntegerValue(
                    saveAs,
                    (int)swSaveAsmAsPartOptions_e.swSaveAsmAsPart_AllComponents
                );
                int errors = 0;
                var imported = (IModelDoc2?)app.LoadFile4(stepFile, "r", null, ref errors);
                if (imported == null)
                {
                    throw new InvalidOperationException(
                        $"SOLIDWORKS didn't import the file ({errors})."
                    );
                }
                try
                {
                    Save(imported, file);
                }
                finally
                {
                    app.CloseDoc(imported.GetTitle());
                }
            }
            finally
            {
                app.SetUserPreferenceToggle(interconnect, hadInterconnect);
                app.SetUserPreferenceIntegerValue(saveAs, hadSaveAs);
                File.Delete(stepFile);
            }
        }

        private static void Save(IModelDoc2 document, string file)
        {
            int errors = 0;
            int warnings = 0;
            bool isSaved = document.Extension.SaveAs(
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
                    $"SOLIDWORKS didn't save the part ({errors})."
                );
            }
        }

        private IModelDoc2 OpenPart(string file)
        {
            int errors = 0;
            int warnings = 0;
            return app.OpenDoc6(
                    file,
                    (int)swDocumentTypes_e.swDocPART,
                    (int)swOpenDocOptions_e.swOpenDocOptions_Silent,
                    "",
                    ref errors,
                    ref warnings
                )
                ?? throw new InvalidOperationException(
                    $"SOLIDWORKS didn't open the part ({errors})."
                );
        }

        /// <summary>Adds what a STEP file leaves out.</summary>
        /// <returns>Why any of its decals are missing.</returns>
        private string? Finish(PartToInsert part, string file)
        {
            // In a window: SOLIDWORKS drops a hidden part's decals, and says it added them
            IModelDoc2 document = OpenPart(file);
            try
            {
                string folder = Path.GetDirectoryName(file)!;
                string? problem = AddDecals(document, part.Decals, folder, part.FileKey);
                Describe(document, part);
                return problem;
            }
            finally
            {
                app.CloseDoc(document.GetTitle());
            }
        }

        /// <summary>
        /// Puts back the decals a STEP file leaves out. SOLIDWORKS reads their images from beside the part each time it's
        /// opened.
        /// </summary>
        /// <returns>Why any are missing.</returns>
        private static string? AddDecals(
            IModelDoc2 document,
            PartDecal[] decals,
            string folder,
            string fileKey
        )
        {
            string? problem = null;
            for (int i = 0; i < decals.Length; i++)
            {
                try
                {
                    string images = Path.Combine(folder, DecalsFolder);
                    Directory.CreateDirectory(images);
                    string image = Path.Combine(images, $"{fileKey} {i + 1}.png");
                    File.WriteAllBytes(image, Convert.FromBase64String(decals[i].image));
                    AddDecal(document, decals[i], image);
                }
                catch (Exception error)
                {
                    Trace.TraceError($"FRCDesignApp: couldn't add a decal: {error}");
                    problem ??= error.Message;
                }
            }
            return problem;
        }

        private static void AddDecal(IModelDoc2 document, PartDecal decal, string image)
        {
            IModelDocExtension extension = document.Extension;
            object made =
                extension.CreateDecal()
                ?? throw new InvalidOperationException("SOLIDWORKS didn't make it.");
            var material = (IRenderMaterial)made;
            IFace2 face = FaceAt((IPartDoc)document, decal.point);
            if (!material.AddEntity(face))
            {
                throw new InvalidOperationException("SOLIDWORKS didn't take its face.");
            }
            material.TextureFilename = image;
            material.MappingType = decal.mapping;
            material.FixedAspectRatio = false;
            material.FitWidth = false;
            material.FitHeight = false;
            if (decal.mapping == SurfaceMapping)
            {
                PlaceOnSurface(material, face, decal);
            }
            else
            {
                material.SetCenterPoint2(decal.point[0], decal.point[1], decal.point[2]);
                material.SetUDirection2(decal.across[0], decal.across[1], decal.across[2]);
                material.SetVDirection2(decal.up[0], decal.up[1], decal.up[2]);
            }
            material.Width = decal.width;
            material.Height = decal.height;
            // The image's own clear pixels
            const int alphaChannel = 3;
            ((IDecal)made).MaskType = alphaChannel;
            int before = extension.GetDecalsCount();
            if (
                !extension.AddDecal((Decal)made, out _)
                || extension.GetDecalsCount() <= before
            )
            {
                throw new InvalidOperationException("SOLIDWORKS didn't add it.");
            }
        }

        /// <summary>
        /// This mapping ignores a decal's center and directions. It measures from the middle of the face, along the face's
        /// own directions.
        /// </summary>
        private static void PlaceOnSurface(
            IRenderMaterial material,
            IFace2 face,
            PartDecal decal
        )
        {
            // A point and its two parameters
            object closest = face.GetClosestPointOn(
                decal.point[0],
                decal.point[1],
                decal.point[2]
            );
            object limits = face.GetUVBounds();
            var (on, bounds) = ((double[])closest, (double[])limits);
            const double turn = 2 * Math.PI;
            double middle = (bounds[0] + bounds[1]) / 2;
            double around = on[3] - middle;
            around -= turn * Math.Round(around / turn);

            // The point, then how far it moves with each parameter
            object surface = face.GetSurface();
            object evaluated = ((ISurface)surface).Evaluate(on[3], on[4], 1, 1);
            double[] u = ((double[])evaluated).Skip(3).Take(3).ToArray();
            double[] v = ((double[])evaluated).Skip(6).Take(3).ToArray();
            double perU = Math.Sqrt(Dot(u, u));
            double perV = Math.Sqrt(Dot(v, v));
            material.XPosition = around * perU;
            material.YPosition = (on[4] - (bounds[2] + bounds[3]) / 2) * perV;
            double angle = Math.Atan2(Dot(decal.across, v) / perV, Dot(decal.across, u) / perU);
            material.RotationAngle = angle * 180 / Math.PI;
        }

        private static double Dot(double[] a, double[] b) =>
            a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

        private static IFace2 FaceAt(IPartDoc part, double[] point)
        {
            // In meters. The page works from a mesh, which strays this far from the part
            double distance = 1e-4;
            IFace2? nearest = null;
            object? bodies = part.GetBodies2((int)swBodyType_e.swSolidBody, false);
            foreach (IBody2 body in bodies as object[] ?? [])
            {
                object? faces = body.GetFaces();
                foreach (IFace2 face in faces as object[] ?? [])
                {
                    object? closest = face.GetClosestPointOn(point[0], point[1], point[2]);
                    if (closest is not double[] on) continue;
                    double away = Math.Sqrt(
                        Math.Pow(on[0] - point[0], 2)
                            + Math.Pow(on[1] - point[1], 2)
                            + Math.Pow(on[2] - point[2], 2)
                    );
                    if (away >= distance) continue;
                    nearest = face;
                    distance = away;
                }
            }
            return nearest
                ?? throw new InvalidOperationException("No face is where it goes.");
        }

        /// <summary>Its part number, supplier and mass. The part is worth having without them.</summary>
        private static void Describe(IModelDoc2 document, PartToInsert part)
        {
            try
            {
                SetProperties(document, part);
                SetMass(document, part.Info.mass);
                int errors = 0;
                int warnings = 0;
                document.Save3(
                    (int)swSaveAsOptions_e.swSaveAsOptions_Silent,
                    ref errors,
                    ref warnings
                );
            }
            catch (Exception error)
            {
                Trace.TraceError($"FRCDesignApp: couldn't describe a part: {error}");
            }
        }

        private static void SetProperties(IModelDoc2 document, PartToInsert part)
        {
            PartInfo info = part.Info;
            ICustomPropertyManager properties =
                document.Extension.get_CustomPropertyManager("");
            Set(KeyProperty, part.FileKey);
            Set("Description", info.name);
            Set("Vendor", info.vendor);
            Set("PartNumber", info.partNumber);
            Set("URL", info.url);
            if (string.IsNullOrEmpty(info.partNumber)) return;
            IConfiguration configuration = document.IGetActiveConfiguration();
            configuration.AlternateName = info.partNumber;
            configuration.UseAlternateNameInBOM = true;
            configuration.BOMPartNoSource = (int)
                swBOMPartNumberSource_e.swBOMPartNumber_UserSpecified;

            void Set(string name, string? value)
            {
                if (string.IsNullOrEmpty(value)) return;
                properties.Add3(
                    name,
                    (int)swCustomInfoType_e.swCustomInfoText,
                    value,
                    (int)swCustomPropertyAddOption_e.swCustomPropertyReplaceValue
                );
            }
        }

        /// <summary>Through the density, which changes with the part if somebody edits it.</summary>
        private static void SetMass(IModelDoc2 document, double? mass)
        {
            if (mass is not > 0) return;
            const int density = (int)
                swUserPreferenceDoubleValue_e.swMaterialPropertyDensity;
            const int option = (int)
                swUserPreferenceOption_e.swDetailingNoOptionSpecified;
            IModelDocExtension extension = document.Extension;
            double volume = ((IMassProperty)extension.CreateMassProperty()).Volume;
            if (volume <= 0) return;
            double before = extension.GetUserPreferenceDouble(density, option);
            extension.SetUserPreferenceDouble(density, option, mass.Value / volume);
            double made = ((IMassProperty)extension.CreateMassProperty()).Mass;
            if (Math.Abs(made - mass.Value) > 0.02 * mass.Value)
            {
                extension.SetUserPreferenceDouble(density, option, before);
            }
        }

        private static void Place(IModelDoc2 assembly, string file)
        {
            // Its origin on the assembly's: `AddComponent5` takes the middle of its box instead
            double[] transform = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
            object? added = ((IAssemblyDoc)assembly).AddComponents3(
                new[] { file },
                transform,
                new[] { "" }
            );
            var component = (added as object[])?.FirstOrDefault() as IComponent2;
            if (component == null)
            {
                throw new InvalidOperationException("SOLIDWORKS didn't add the part.");
            }
            assembly.ClearSelection2(true);
            component.Select4(false, null, false);
        }
    }
}
