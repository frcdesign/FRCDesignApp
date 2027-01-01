using System;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using SolidWorks.Interop.sldworks;
using SolidWorks.Interop.swpublished;

namespace FRCDesignApp.SolidWorks
{
    /// <summary>What SOLIDWORKS loads; installer.nsi registers it by its GUID.</summary>
    [ComVisible(true)]
    [Guid("6D0B3B0E-5E0C-4B0B-9C5C-0D5B8B1B7A35")]
    [ProgId("FRCDesignApp.AddIn")]
    [ClassInterface(ClassInterfaceType.None)]
    public sealed class AddIn : ISwAddin
    {
        private static readonly int[] IconSizes = { 20, 32, 40, 64, 96, 128 };

        private ITaskpaneView? _view;
        private AppPane? _pane;

        public static string Folder { get; } =
            Path.GetDirectoryName(typeof(AddIn).Assembly.Location)!;

        public bool ConnectToSW(object ThisSW, int Cookie)
        {
            try
            {
                var app = (ISldWorks)ThisSW;
                string[] icons = IconSizes
                    .Select(size => Path.Combine(Folder, "icons", $"{size}.png"))
                    .ToArray();
                _view = (ITaskpaneView)app.CreateTaskpaneView3(icons, "FRCDesignApp");
                _pane = new AppPane(new PartInserter(app), new RobotExporter(app));
                _view.DisplayWindowFromHandlex64(_pane.Handle.ToInt64());
                _pane.Open();
                return true;
            }
            catch (Exception error)
            {
                MessageBox.Show(
                    $"The FRCDesignApp couldn't start.\n\n{error}",
                    "FRCDesignApp"
                );
                return false;
            }
        }

        public bool DisconnectFromSW()
        {
            _pane?.Dispose();
            _view?.DeleteView();
            _pane = null;
            _view = null;
            return true;
        }
    }
}
