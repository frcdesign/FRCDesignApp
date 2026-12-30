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
            string file =
                Find(folder, part)
                ?? Path.Combine(folder, $"{FileName(part.Info.name)} {part.FileKey}.SLDPRT");

            bool isNew = !File.Exists(file);
            if (isNew)
            {
                Import(step, file);
                int activated = 0;
                app.ActivateDoc3(
                    assembly.GetTitle(),
                    false,
                    (int)swRebuildOnActivation_e.swDontRebuildActiveDoc,
                    ref activated
                );
            }
            IModelDoc2 document = Open(file);
            string? decalProblem = null;
            if (isNew)
            {
                decalProblem = AddDecals(document, part.Decals, folder, part.FileKey);
                Describe(document, part.Info);
            }
            Place(assembly, file);
            return decalProblem;
        }

        /// <summary>The file already made of this configuration, whatever it was called then.</summary>
        private static string? Find(string folder, PartToInsert part) =>
            Directory
                .EnumerateFiles(folder, $"* {part.FileKey}.SLDPRT")
                // SOLIDWORKS keeps a lock file of this name beside each open one
                .FirstOrDefault(file => !Path.GetFileName(file).StartsWith("~$"));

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

        /// <summary>A part must be open to go into an assembly; this opens it without a window.</summary>
        private IModelDoc2 Open(string file)
        {
            if (app.GetOpenDocumentByName(file) is IModelDoc2 open) return open;
            const int part = (int)swDocumentTypes_e.swDocPART;
            int errors = 0;
            int warnings = 0;
            app.DocumentVisible(false, part);
            try
            {
                IModelDoc2? opened = app.OpenDoc6(
                    file,
                    part,
                    (int)swOpenDocOptions_e.swOpenDocOptions_Silent,
                    "",
                    ref errors,
                    ref warnings
                );
                return opened
                    ?? throw new InvalidOperationException(
                        $"SOLIDWORKS didn't open the part ({errors})."
                    );
            }
            finally
            {
                app.DocumentVisible(true, part);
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
            if (!material.AddEntity(FaceAt((IPartDoc)document, decal.point)))
            {
                throw new InvalidOperationException("SOLIDWORKS didn't take its face.");
            }
            material.TextureFilename = image;
            material.MappingType = decal.mapping;
            material.FixedAspectRatio = false;
            material.FitWidth = false;
            material.FitHeight = false;
            material.SetCenterPoint2(decal.point[0], decal.point[1], decal.point[2]);
            material.SetUDirection2(decal.across[0], decal.across[1], decal.across[2]);
            material.SetVDirection2(decal.up[0], decal.up[1], decal.up[2]);
            material.Width = decal.width;
            material.Height = decal.height;
            // The image's own clear pixels
            const int alphaChannel = 3;
            ((IDecal)made).MaskType = alphaChannel;
            if (!extension.AddDecal((Decal)made, out _))
            {
                throw new InvalidOperationException("SOLIDWORKS didn't add it.");
            }
        }

        private static object FaceAt(IPartDoc part, double[] point)
        {
            // In meters. The page works from a mesh, which strays this far from the part
            double distance = 1e-4;
            object? nearest = null;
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
        private static void Describe(IModelDoc2 document, PartInfo info)
        {
            try
            {
                SetProperties(document, info);
                SetMass(document, info.mass);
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

        private static void SetProperties(IModelDoc2 document, PartInfo info)
        {
            ICustomPropertyManager properties =
                document.Extension.get_CustomPropertyManager("");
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
            var component = (IComponent2?)
                ((IAssemblyDoc)assembly).AddComponent5(
                    file,
                    (int)
                        swAddComponentConfigOptions_e.swAddComponentConfigOptions_CurrentSelectedConfig,
                    "",
                    false,
                    "",
                    0,
                    0,
                    0
                );
            if (component == null)
            {
                throw new InvalidOperationException("SOLIDWORKS didn't add the part.");
            }
            assembly.ClearSelection2(true);
            component.Select4(false, null, false);
        }
    }
}
