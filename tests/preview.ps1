# On a fresh CI machine only. Test the published artifacts, not a local rebuild.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') {
    throw 'Run this test on an isolated GitHub-hosted runner'
}
$work = Join-Path $env:RUNNER_TEMP 'NidaDownload'
New-Item -ItemType Directory -Path $work | Out-Null
Set-Location $work
$base = 'https://github.com/hiihiinnnn-ux/NIDA/releases/download/v0.1.0-preview.3'
$hashes = @{
    'NidaSetup.exe' = '0c017bc7af67cc783f15ff91d0218bf2067d0f0c85d1a38e86d638cd26cff128'
    'Nida.exe' = '681508cff2e82dfb30c9bf795614d364f8d38ba60942337f0379c0975d266426'
}
foreach ($name in @('SHA256SUMS.txt','NidaSetup.exe','Nida.exe')) {
    & curl.exe --fail --silent --show-error --location --retry 2 --max-time 45 "$base/$name" -o $name
    if ($LASTEXITCODE) { throw "Could not download $name" }
    if ($hashes.ContainsKey($name)) {
        $hash = (Get-FileHash $name).Hash.ToLowerInvariant()
        if ($hash -ne $hashes[$name] -or (Get-Content SHA256SUMS.txt) -notcontains "$hash  $name") { throw "Unexpected checksum $name" }
        Write-Host "PASS downloaded $name SHA256 $hash"
    }
}
function Invoke-CheckedProcess([string]$File,[string]$Arguments) {
    $p = Start-Process -FilePath $File -ArgumentList $Arguments -PassThru
    if (!$p.WaitForExit(30000)) { $p.Kill(); throw "Timeout $File" }
    if ($p.ExitCode -ne 0) {
        if (Test-Path test-error.txt) { Get-Content test-error.txt }
        throw "$File exited with $($p.ExitCode)"
    }
}
Invoke-CheckedProcess "$work\Nida.exe" '--self-test'
Write-Host 'PASS portable self-test'
$dest = Join-Path $env:LOCALAPPDATA 'Programs\Nida'
$shortcut = Join-Path ([Environment]::GetFolderPath('Programs')) 'Hey Nida.lnk'
$exe = Join-Path $dest 'Nida.exe'
Invoke-CheckedProcess "$work\NidaSetup.exe" '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART'
try {
    if ((Get-FileHash $exe).Hash -ne $hashes['Nida.exe']) { throw 'Installed binary mismatch' }
    if (!(Test-Path $shortcut)) { throw 'Missing start menu shortcut' }
    $target = (New-Object -ComObject WScript.Shell).CreateShortcut($shortcut).TargetPath
    if ($target -ne $exe) { throw 'Wrong start menu shortcut' }
    Write-Host "PASS installed and verified the Start menu shortcut"
    Invoke-CheckedProcess $exe '--self-test'
    Write-Host 'PASS installed self-test'
    Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Speech
    $recognizers = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers()
    Write-Host "Speech recognizers available = $($recognizers.Count)"
    $app = Start-Process -FilePath $target -PassThru
    function Wait-Until([string]$label, [scriptblock]$condition) {
        for ($i=0; $i -lt 65; $i++) {
            if ($app.HasExited) { throw "Exited during $label with $($app.ExitCode)" }
            if (& $condition) { Write-Host "PASS $label"; return }
            Start-Sleep -Milliseconds 120
        }
        if ($window) { Write-Host "UI at timeout = $(Read-Labels)" }
        throw "Timeout during $label"
    }
    function Find-Control([string]$name) {
        $filter = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty,$name)
        $window.FindFirst([System.Windows.Automation.TreeScope]::Descendants,$filter)
    }
    function Read-Labels {
        $all = $window.FindAll([System.Windows.Automation.TreeScope]::Descendants,[System.Windows.Automation.Condition]::TrueCondition)
        ($all | ForEach-Object { $_.Current.Name }) -join ' | '
    }
    function Click-Button([string]$name) {
        $button = Find-Control $name
        if (!$button) { throw "Missing $name" }
        $button.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
    }
    function Submit-Text([string]$text) {
        $inputBox = Find-Control 'Type a command'
        $inputBox.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).SetValue($text)
        Click-Button 'Run command'
    }
    try {
        Wait-Until 'normal window launch' { $app.Refresh(); $app.MainWindowHandle -ne [IntPtr]::Zero }
        $window = [System.Windows.Automation.AutomationElement]::FromHandle($app.MainWindowHandle)
        Wait-Until 'interactive command box' { Find-Control 'Type a command' }
        Write-Host "Initial UI = $(Read-Labels)"
        Submit-Text 'شكد الساعة؟'
        Wait-Until 'Iraqi time query' { (Read-Labels) -match '\b\d{1,2}:\d{2}\b' }
        Submit-Text 'مؤقت ٥ دقايق'
        Wait-Until 'Iraqi timer' { (Read-Labels) -match 'Timer started' }
        Submit-Text 'Cancel timer'
        Wait-Until 'cancel timer' { (Read-Labels) -match 'Timer cancelled' }
        Submit-Text 'timer 2 seconds'
        Wait-Until 'English timer' { (Read-Labels) -match 'Timer started' }
        Wait-Until 'timer expiration' { (Read-Labels) -match 'Time.s up!' }
        Click-Button 'Collapse or expand'
        Wait-Until 'collapse' { !(Find-Control 'Type a command') -or (Find-Control 'Type a command').Current.IsOffscreen }
        Click-Button 'Collapse or expand'
        Wait-Until 'expand' { (Find-Control 'Type a command').Current.IsEnabled }
        $oldIds = @(Get-Process -Name notepad -ErrorAction SilentlyContinue | ForEach-Object { $_.Id })
        Submit-Text 'Hey Nida, open Notepad'
        Wait-Until 'new Notepad process' { Get-Process -Name notepad -ErrorAction SilentlyContinue | Where-Object { $_.Id -notin $oldIds } }
        Submit-Text 'افتحي الحاسبة'
        Write-Host "Calculator installed = $(Test-Path $env:windir\System32\calc.exe)"
        Start-Sleep -Milliseconds 600
        Write-Host "Calculator UI = $(Read-Labels)"
        Click-Button 'Listen once'
        Wait-Until 'mic feedback' { (Read-Labels) -match 'speech|Listening|microphone|catch that' }
        Write-Host "Mic UI = $(Read-Labels)"
        Wait-Until 'keyboard available after microphone request' { (Find-Control 'Type a command').Current.IsEnabled }
        Submit-Text 'unknown command'
        Wait-Until 'unrecognized text rejected' { (Read-Labels) -match 'Try one of the commands' }
        Click-Button 'Quit Nida and cancel timers'
        if (!$app.WaitForExit(5000) -or $app.ExitCode -ne 0) { throw 'Quit failed' }
        Write-Host 'PASS normal exit'
    } finally {
        if (!$app.HasExited) { $app.Kill(); $app.WaitForExit() }
    }
} finally {
    Invoke-CheckedProcess "$dest\unins000.exe" '/VERYSILENT /NORESTART'
    if ((Test-Path $exe) -or (Test-Path $shortcut)) { throw 'Uninstall incomplete' }
    Write-Host 'PASS uninstall'
}

# A hosted runner normally has no audio input. Test the same speech path with
# WAV input in a separate, disposable build. Never package this test build.
$info = $recognizers | Where-Object { $_.Culture.TwoLetterISOLanguageName -eq 'en' } | Select-Object -First 1
if (!$info) { throw 'No English desktop recognizer available' }
Write-Host "Recognizer $($info.Description)"
$probe = [System.Speech.Recognition.SpeechRecognitionEngine]::new($info)
try {
    $probe.SetInputToDefaultAudioDevice()
    Write-Host 'Default input device available'
} catch {
    Write-Host "Default input probe failed = $($_.Exception.GetBaseException().Message)"
} finally { $probe.Dispose() }

$source = Join-Path $env:GITHUB_WORKSPACE 'windows'
Copy-Item $source .\windows -Recurse
New-Item -ItemType Directory -Path .\website | Out-Null
Copy-Item "$env:GITHUB_WORKSPACE\website\nida.png" .\website\
$code = Get-Content .\windows\App.cs -Raw -Encoding UTF8
if (!$code.Contains('engine.SetInputToDefaultAudioDevice();')) { throw 'Unexpected speech implementation' }
$code = $code.Replace('engine.SetInputToDefaultAudioDevice();','engine.SetInputToWaveFile("command.wav");')
$code = $code.Replace('var result = !cancelled', 'File.AppendAllText("speech-log.txt", args.Error != null ? args.Error.Message : (args.Result == null ? "No recognized words" : args.Result.Text + " confidence " + args.Result.Confidence) + Environment.NewLine); var result = !cancelled')
Set-Content -Encoding UTF8 .\windows\App.cs -Value $code
dotnet build .\windows\Nida.csproj -c Release -o .\wav-test
if ($LASTEXITCODE) { throw 'Could not build WAV test harness' }
$app = Start-Process "$work\wav-test\Nida.exe" -WorkingDirectory $work -PassThru
try {
    Wait-Until 'audio test window launch' { $app.Refresh(); $app.MainWindowHandle -ne [IntPtr]::Zero }
    $window = [System.Windows.Automation.AutomationElement]::FromHandle($app.MainWindowHandle)
    Wait-Until 'audio test ready' { Find-Control 'Listen once' }
    foreach ($sample in @(
        @{Phrase='Open Notepad'; Result='Opening Notepad'},
        @{Phrase='Hey Nida, open calculator'; Result='Opening Calculator'},
        @{Phrase='Start a one minute timer'; Result='Timer started'}
    )) {
        $voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
        try {
            $voice.SetOutputToWaveFile("$work\command.wav")
            $prompt = [System.Speech.Synthesis.PromptBuilder]::new()
            $prompt.AppendBreak([TimeSpan]::FromMilliseconds(350))
            $prompt.AppendText($sample.Phrase)
            $prompt.AppendBreak([TimeSpan]::FromSeconds(1))
            $voice.Speak($prompt)
        } finally { $voice.Dispose() }
        Write-Host "Generated WAV for $($sample.Phrase)"
        Click-Button 'Listen once'
        Wait-Until "audio command $($sample.Phrase)" { (Read-Labels) -match $sample.Result }
    }
} finally {
    if (Test-Path speech-log.txt) { Get-Content speech-log.txt }
    if (!$app.HasExited) { $app.Kill(); $app.WaitForExit() }
}
