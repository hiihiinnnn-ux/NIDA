using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Media;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Speech.Recognition;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

namespace Nida
{
    internal sealed class Assistant : Window
    {
        [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr handle, int id, uint modifiers, uint key);
        [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr handle, int id);
        private const int Shortcut = 51;
        private IntPtr handle;
        private bool registered, closing, cancelled;
        private readonly TextBox input = new TextBox { MaxLength = 140, FontSize = 16,
            Padding = new Thickness(10,7,10,7), Background = Brushes.AliceBlue, BorderThickness = new Thickness(0) };
        private readonly TextBlock status = Label("Type a command or click the mic.", 14);
        private readonly Button mic = KeyButton("\uE720", "Listen once");
        private readonly Button send = KeyButton("\uE724", "Run command");
        private readonly Button fold = KeyButton("\uE70E", "Collapse or expand");
        private readonly StackPanel panel = new StackPanel();
        private readonly TextBlock heading = Label("Hey Nida", 18);
        private readonly DispatcherTimer timer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(250) };
        private readonly DispatcherTimer limit = new DispatcherTimer { Interval = TimeSpan.FromSeconds(10) };
        private DateTime? deadline;
        private SpeechRecognitionEngine engine;

        static TextBlock Label(string text, int size) => new TextBlock {
            Text = text, FontSize = size, Foreground = Brushes.White, VerticalAlignment = VerticalAlignment.Center,
            TextWrapping = TextWrapping.Wrap, Margin = new Thickness(6,4,4,4)
        };
        static Button KeyButton(string glyph, string title)
        {
            var b = new Button { Content = glyph, ToolTip = title, Width = 35, Height = 35,
                FontFamily = new FontFamily("Segoe MDL2 Assets"), FontSize = 16, Cursor = Cursors.Hand,
                Foreground = Brushes.MidnightBlue, Background = Brushes.LightBlue, BorderThickness = new Thickness(0),
                Margin = new Thickness(4,0,0,0) };
            System.Windows.Automation.AutomationProperties.SetName(b,title);
            return b;
        }

        public Assistant()
        {
            Title = "Hey Nida";
            WindowStyle = WindowStyle.None;
            ResizeMode = ResizeMode.NoResize;
            AllowsTransparency = true;
            Background = Brushes.Transparent;
            Topmost = true;
            SizeToContent = SizeToContent.Height;
            Width = Math.Min(395, SystemParameters.WorkArea.Width);
            Left = SystemParameters.WorkArea.Left + (SystemParameters.WorkArea.Width-Width)/2;
            Top = SystemParameters.WorkArea.Top + 14;
            var stack = new StackPanel();
            Content = new Border { Background = new SolidColorBrush(Color.FromRgb(18,39,71)),
                CornerRadius = new CornerRadius(23), Padding = new Thickness(13,9,13,9), Child = stack };
            var row = new DockPanel();
            stack.Children.Add(row);
            var art = new BitmapImage();
            using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Nida.png"))
            {
                art.BeginInit(); art.CacheOption = BitmapCacheOption.OnLoad;
                art.StreamSource = stream; art.EndInit(); art.Freeze();
            }
            Icon = art;
            row.Children.Add(new Image { Source = art, Width = 39, Height = 39, Margin = new Thickness(3) });
            var quit = KeyButton("\uE8BB", "Quit Nida and cancel timers");
            foreach (var button in new[]{ quit,fold,mic }) {
                DockPanel.SetDock(button, Dock.Right); row.Children.Add(button);
            }
            heading.FontWeight = FontWeights.SemiBold;
            heading.Cursor = Cursors.SizeAll;
            heading.MouseLeftButtonDown += (s,e) => { if (e.ButtonState == MouseButtonState.Pressed) DragMove(); };
            row.Children.Add(heading);
            stack.Children.Add(panel);
            var entry = new DockPanel { Margin = new Thickness(3,8,0,6) };
            DockPanel.SetDock(send, Dock.Right);
            entry.Children.Add(send); entry.Children.Add(input);
            System.Windows.Automation.AutomationProperties.SetName(input,"Type a command");
            panel.Children.Add(entry);
            panel.Children.Add(status);
            var help = Label("Open Notepad  ·  Open Calculator  ·  Open files\nTimer 5 minutes  ·  Cancel timer  ·  افتحي الحاسبة", 13);
            help.Foreground = Brushes.LightBlue; panel.Children.Add(help);
            quit.Click += (s,e) => Close();
            fold.Click += (s,e) => Expand(!panel.IsVisible);
            mic.Click += (s,e) => Listen();
            send.Click += (s,e) => Submit();
            input.KeyDown += (s,e) => { if (e.Key == Key.Enter) { Submit(); e.Handled = true; } };
            PreviewKeyDown += (s,e) => {
                if (e.Key == Key.Escape) { if (engine != null) CancelListening(); else Expand(false); }
            };
            timer.Tick += (s,e) => Tick();
            limit.Tick += (s,e) => CancelListening();
            SourceInitialized += (s,e) => {
                handle = new WindowInteropHelper(this).Handle;
                HwndSource.FromHwnd(handle).AddHook(OnMessage);
                registered = RegisterHotKey(handle, Shortcut, 0x4003, 0x4E);
                status.Text = registered ? "Ctrl + Alt + N to speak  ·  Enter to run" : "Shortcut busy. Use the mic or type below.";
                input.Focus();
            };
            Closed += (s,e) => {
                closing = true; timer.Stop(); limit.Stop();
                if (registered) UnregisterHotKey(handle, Shortcut);
                if (engine != null) { engine.Dispose(); engine = null; }
            };
        }

        IntPtr OnMessage(IntPtr hwnd,int msg,IntPtr wp,IntPtr lp,ref bool handled)
        {
            if (msg == 0x312 && wp.ToInt32() == Shortcut) {
                handled = true; Dispatcher.BeginInvoke(new Action(Listen));
            }
            return IntPtr.Zero;
        }
        void Expand(bool show)
        {
            if (!show && engine != null) CancelListening();
            panel.Visibility = show ? Visibility.Visible : Visibility.Collapsed;
            fold.Content = show ? "\uE70E" : "\uE70D";
            Width = Math.Min(show ? 395 : 320, SystemParameters.WorkArea.Width);
            Left = Math.Max(SystemParameters.WorkArea.Left, Math.Min(Left,SystemParameters.WorkArea.Right-Width));
            Top = Math.Max(SystemParameters.WorkArea.Top,Math.Min(Top,SystemParameters.WorkArea.Bottom-(show ? 260 : 75)));
        }

        void Submit()
        {
            if (engine != null) return;
            if (Execute(input.Text)) input.Clear();
        }
        bool Execute(string text)
        {
            var cmd = Command.Parse(text);
            switch(cmd.Kind)
            {
                case ActionKind.Notepad: return Open("notepad.exe","Notepad");
                case ActionKind.Calculator: return Open("calc.exe","Calculator");
                case ActionKind.Explorer: return Open("explorer.exe","Files",true);
                case ActionKind.Time: status.Text = DateTime.Now.ToShortTimeString(); break;
                case ActionKind.Timer:
                    if (deadline.HasValue) { status.Text = "Cancel your current timer first."; return false; }
                    deadline = DateTime.UtcNow.AddSeconds(cmd.Seconds);
                    status.Text = "Timer started. Keep Nida open."; timer.Start(); Tick(); break;
                case ActionKind.Cancel:
                    status.Text = deadline.HasValue ? "Timer cancelled." : "No timer is running.";
                    deadline = null; Tick(); break;
                default: status.Text = "Try one of the commands below."; return false;
            }
            return true;
        }
        bool Open(string executable,string name,bool root = false)
        {
            try {
                string folder = root ? Environment.GetFolderPath(Environment.SpecialFolder.Windows) : Environment.SystemDirectory;
                if (!Path.IsPathRooted(folder)) throw new IOException();
                Process.Start(new ProcessStartInfo(Path.Combine(folder, executable)){ UseShellExecute = false })?.Dispose();
                status.Text = "Opening " + name + "…"; return true;
            } catch (Exception) { status.Text = "Couldn't open " + name + "."; return false; }
        }
        void Tick()
        {
            if (deadline.HasValue) {
                int left = (int)Math.Ceiling((deadline.Value-DateTime.UtcNow).TotalSeconds);
                if (left > 0) { heading.Text = "Nida   " + (left/60).ToString("00") + ":" + (left%60).ToString("00"); return; }
                deadline = null; Expand(true); status.Text = "Time’s up!"; SystemSounds.Exclamation.Play();
            }
            timer.Stop(); heading.Text = "Hey Nida";
        }
        void CancelListening()
        {
            if (engine == null || cancelled) return;
            cancelled = true; limit.Stop(); engine.RecognizeAsyncCancel();
        }
        void ReleaseMic()
        {
            limit.Stop();
            var old = engine; engine = null;
            old?.Dispose();
            input.IsEnabled = send.IsEnabled = true;
            mic.Content = "\uE720"; mic.ToolTip = "Listen once";
        }
        void Listen()
        {
            if (closing) return;
            if (engine != null) { CancelListening(); return; }
            WindowState = WindowState.Normal; Expand(true); Activate();
            try {
                var info = SpeechRecognitionEngine.InstalledRecognizers().FirstOrDefault(r => r.Culture.TwoLetterISOLanguageName == "en");
                if (info == null) { status.Text = "Install English speech in Windows Settings or type a command."; return; }
                engine = new SpeechRecognitionEngine(info);
                var grammar = new GrammarBuilder { Culture = info.Culture };
                grammar.Append("hey nida",0,1); grammar.Append(new Choices(Command.SpeechPhrases()));
                engine.LoadGrammar(new Grammar(grammar));
                engine.InitialSilenceTimeout = TimeSpan.FromSeconds(5);
                engine.SetInputToDefaultAudioDevice();
                cancelled = false;
                engine.RecognizeCompleted += (sender,args) => Dispatcher.BeginInvoke(new Action(() => {
                    if (closing || sender != engine) return;
                    var result = !cancelled && !args.Cancelled && args.Error == null ? args.Result : null;
                    ReleaseMic();
                    if (cancelled) status.Text = "Listening stopped.";
                    else if (args.Error != null) status.Text = "Speech unavailable. Try typing.";
                    else if (result == null || result.Confidence < 0.65f) status.Text = "Didn't catch that. Try again.";
                    else Execute(result.Text);
                }));
                input.IsEnabled = send.IsEnabled = false;
                mic.Content = "\uE71A"; mic.ToolTip = "Stop listening";
                status.Text = "Listening…  Esc to stop";
                engine.RecognizeAsync(RecognizeMode.Single); limit.Start();
            } catch (Exception) {
                ReleaseMic(); status.Text = "Check microphone permissions and English speech, or type a command.";
            }
        }

        [STAThread]
        static int Main(string[] args)
        {
            var app = new Application();
            if (args.SequenceEqual(new[]{"--self-test"})) return Tests.Run();
            return app.Run(new Assistant());
        }
    }
}
