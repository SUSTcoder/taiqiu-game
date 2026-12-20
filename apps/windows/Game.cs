using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyTitle("斯诺克与台球")]
[assembly: System.Reflection.AssemblyProduct("斯诺克与台球")]

internal sealed class Game : Form
{
    const string Host = "snookerpool.local";
    readonly WebView2 view = new WebView2();
    FormWindowState previousState;

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Game());
    }

    Game()
    {
        Text = "斯诺克与台球";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(9, 22, 27);
        MinimumSize = new Size(800, 540);
        StartPosition = FormStartPosition.CenterScreen;
        WindowState = FormWindowState.Maximized;
        view.Dock = DockStyle.Fill;
        view.DefaultBackgroundColor = BackColor;
        view.AllowExternalDrop = false;
        Controls.Add(view);
    }

    protected override async void OnShown(EventArgs e)
    {
        base.OnShown(e);
        try
        {
            string folder = Path.Combine(Application.StartupPath, "game");
            if (!File.Exists(Path.Combine(folder, "index.html")))
                throw new FileNotFoundException("缺少游戏文件，请重新安装。");
            string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "SnookerPool", "Profile");
            var env = await OpenProfile(data);
            await view.EnsureCoreWebView2Async(env);
            var web = view.CoreWebView2;
            web.SetVirtualHostNameToFolderMapping(Host, folder, CoreWebView2HostResourceAccessKind.Deny);
            web.Settings.AreDefaultContextMenusEnabled = false;
            web.Settings.IsZoomControlEnabled = false;
            web.Settings.AreBrowserAcceleratorKeysEnabled = false;
            web.NavigationStarting += (sender, args) => {
                if (!args.Uri.StartsWith("https://" + Host + "/", StringComparison.OrdinalIgnoreCase))
                    args.Cancel = true;
            };
            web.NewWindowRequested += (sender, args) => args.Handled = true;
            web.ContainsFullScreenElementChanged += (sender, args) => {
                if (web.ContainsFullScreenElement) {
                    previousState = WindowState;
                    WindowState = FormWindowState.Normal;
                    FormBorderStyle = FormBorderStyle.None;
                    WindowState = FormWindowState.Maximized;
                } else {
                    WindowState = FormWindowState.Normal;
                    FormBorderStyle = FormBorderStyle.Sizable;
                    WindowState = previousState;
                }
            };
            web.Navigate("https://" + Host + "/index.html");
            view.Focus();
        }
        catch (WebView2RuntimeNotFoundException)
        {
            Fail("未检测到 Microsoft Edge WebView2 运行时。请安装该运行时后重新打开游戏。");
        }
        catch (Exception error)
        {
            Fail(error.Message);
        }
    }

    static async System.Threading.Tasks.Task<CoreWebView2Environment> OpenProfile(string data)
    {
        try
        {
            Directory.CreateDirectory(data);
            using (File.Create(Path.Combine(data, Path.GetRandomFileName()), 4096, FileOptions.DeleteOnClose)) {}
            return await CoreWebView2Environment.CreateAsync(null, data);
        }
        catch (Exception ex)
        {
            if (!(ex is UnauthorizedAccessException || ex is IOException || ex.HResult == unchecked((int)0x80070005))) throw;
        }
        string local = Path.Combine(Application.StartupPath, "PlayerData");
        Directory.CreateDirectory(local);
        return await CoreWebView2Environment.CreateAsync(null, local);
    }

    void Fail(string message)
    {
        MessageBox.Show(this, message, "游戏启动失败", MessageBoxButtons.OK, MessageBoxIcon.Error);
        Close();
    }
}
