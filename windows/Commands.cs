using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

namespace Nida
{
    internal enum ActionKind { Unknown, Notepad, Calculator, Explorer, Timer, Cancel, Time }

    internal class Command
    {
        public ActionKind Kind;
        public int Seconds;

        private static readonly Dictionary<string, ActionKind> Names =
            new Dictionary<string, ActionKind>
            {
                ["open notepad"] = ActionKind.Notepad, ["افتح المفكره"] = ActionKind.Notepad,
                ["افتحي المفكره"] = ActionKind.Notepad, ["افتح النوت باد"] = ActionKind.Notepad,
                ["open calculator"] = ActionKind.Calculator, ["افتح الحاسبه"] = ActionKind.Calculator,
                ["افتحي الحاسبه"] = ActionKind.Calculator,
                ["open files"] = ActionKind.Explorer, ["open file explorer"] = ActionKind.Explorer,
                ["افتح الملفات"] = ActionKind.Explorer, ["افتحي الملفات"] = ActionKind.Explorer,
                ["what time is it"] = ActionKind.Time, ["شكد الساعه"] = ActionKind.Time,
                ["الغي المؤقت"] = ActionKind.Cancel, ["الغ المؤقت"] = ActionKind.Cancel,
                ["cancel timer"] = ActionKind.Cancel
            };

        private static readonly Dictionary<string, int> Durations = new Dictionary<string, int>
        {
            ["ten seconds"] = 10, ["one minute"] = 60, ["five minutes"] = 300,
            ["ten minutes"] = 600, ["twenty five minutes"] = 1500, ["thirty minutes"] = 1800
        };

        public static string[] SpeechPhrases()
        {
            return Names.Keys.Where(s => s[0] < 128)
                .Concat(Durations.Keys.Select(d => "start a " + d + " timer")).ToArray();
        }

        public static Command Parse(string input)
        {
            if (string.IsNullOrWhiteSpace(input) || input.Length > 140) return new Command();
            var text = input.Trim().ToLowerInvariant().TrimEnd('.', '!', '?', '؟')
                .Replace('أ','ا').Replace('إ','ا').Replace('ة','ه').Replace('-', ' ');
            for (int i = 0; i < 10; i++)
                text = text.Replace((char)('٠'+i), (char)('0'+i)).Replace((char)('۰'+i), (char)('0'+i));
            text = Regex.Replace(text, @"[ً-ْـ]", "");
            text = Regex.Replace(text, @"\s+", " ");
            text = Regex.Replace(text, @"^(hey nida|يا نداء|نداء)[,،]? ", "");
            if (Names.TryGetValue(text, out var kind)) return new Command { Kind = kind };
            foreach (var duration in Durations)
                if (text == "start a " + duration.Key + " timer")
                    return new Command { Kind = ActionKind.Timer, Seconds = duration.Value };
            if (text == "مؤقت عشر ثواني") return new Command { Kind = ActionKind.Timer, Seconds = 10 };
            var match = Regex.Match(text, @"^(?:timer|(?:set |start )?a? ?timer for|(?:اضبط |سوي )?مؤقت) ([0-9]{1,3}) (seconds?|minutes?|ثواني|ثوان|ثانيه|دقيقه|دقايق|دقائق)$");
            if (!match.Success) return new Command();
            int seconds = int.Parse(match.Groups[1].Value);
            if ("mد".Contains(match.Groups[2].Value[0])) seconds *= 60;
            if (seconds < 1 || seconds > 3600) return new Command();
            return new Command { Kind = ActionKind.Timer, Seconds = seconds };
        }
    }
}
