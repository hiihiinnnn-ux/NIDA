using System;
using System.IO;
using System.Windows;
namespace Nida
{
    internal static class Tests
    {
        static void Expect(string text, ActionKind expected, int seconds = 0)
        {
            var command = Command.Parse(text);
            if (command.Kind != expected || command.Seconds != seconds) throw new Exception(text);
        }
        public static int Run()
        {
            try {
                foreach (var phrase in Command.SpeechPhrases())
                    if (Command.Parse("Hey Nida, "+phrase).Kind == ActionKind.Unknown) throw new Exception(phrase);
                Expect("افتحي الحاسبة",ActionKind.Calculator);
                Expect("يا نداء، افتح المفكرة",ActionKind.Notepad);
                Expect("مؤقت ٥ دقايق",ActionKind.Timer,300);
                Expect("Start a ten seconds timer",ActionKind.Timer,10);
                Expect("timer 60 minutes",ActionKind.Timer,3600);
                Expect("timer 61 minutes",ActionKind.Unknown);
                Expect("timer 0 seconds",ActionKind.Unknown);
                Expect("Open files",ActionKind.Explorer);
                Expect("cancel timer",ActionKind.Cancel);
                Expect("Open Notepad & other",ActionKind.Unknown);
                Expect("open file.exe",ActionKind.Unknown);
                var window = new Assistant();
                window.Measure(new Size(395,400));
                if (window.Icon == null || window.Content == null) throw new Exception("Missing UI");
                return 0;
            } catch (Exception e) {
                File.WriteAllText("test-error.txt",e.ToString());
                return 1;
            }
        }
    }
}
