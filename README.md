<p align="center"><img src="website/nida.png?v=3" width="96" alt="Nida"></p>

# Hey Nida

A tiny voice assistant for Windows by [EL.ai](https://elsai.space). Open apps, check the time and set a timer from a little blue dot on your desktop.

[Visit Nida](https://nida.elsai.space/) · [Try the interactive demo](https://nida.elsai.space/#demo) · [Windows previews](https://github.com/hiihiinnnn-ux/NIDA/releases)

## Windows preview

Install with **NidaSetup.exe** for the current user or run **Nida.exe** directly. Both require Windows 10 or 11 and .NET Framework 4.8. Preview builds are unsigned. Check the SHA-256 of the file against the accompanying SHA256SUMS.txt before running it. Remove an installed copy through Windows Settings → Apps.

Click the mic or press **Ctrl + Alt + N** for one English command. The optional “Hey Nida” prefix is recognized during that session only. Press Esc or click again to cancel. Speech requires a microphone and an installed English Windows speech recognizer. You can type in English or Iraqi Arabic and press Enter even when voice input is unavailable.

| Try speaking or typing | Or type in Iraqi Arabic |
| --- | --- |
| Hey Nida, open Notepad | نداء، افتحي المفكرة |
| Open Calculator | افتحي الحاسبة |
| Open files | افتح الملفات |
| What time is it? | شكد الساعة؟ |
| Start a five minute timer | مؤقت ٥ دقايق |
| Cancel timer | الغي المؤقت |

Drag the title to move the window. Collapse it to keep the timer visible. One timer runs at a time and closing the app cancels it. Spoken durations are 10 seconds or 1, 5, 10, 25 and 30 minutes. Type a duration such as “timer 45 seconds” for other intervals up to one hour.

## Privacy and scope

Nida uses a local Windows speech grammar and a fixed set of actions. It does not run arbitrary shell commands, record the screen, save voice clips or send commands to a server. The website playground simulates commands in your browser and stores only your language and background preferences in your browser. EL.ai cloud chat and a native EL-OS edition are separate future work.

## Development

- Serve the static site with `python -m http.server 8109 -d website`. Run `npm install --no-save playwright-core@1.56.1` and `node tests/site.cjs` with Chrome installed to check both languages at five sizes.
- On Windows with a .NET SDK and .NET Framework 4.8 targeting pack, run `dotnet build windows/Nida.csproj -c Release -o out` and then `Start-Process .\out\Nida.exe -ArgumentList '--self-test' -Wait -PassThru`. Check that ExitCode is zero. Compile windows/Setup.iss with Inno Setup 6 for the per-user installer.
- Windows CI checks command parsing and window construction, installs into a temporary folder, checks the installed binary, repeats the self-test and uninstalls it. Physical microphone accuracy and desktop shortcut conflicts need hands-on testing.

Created by Ali Raed Hadi
