[Setup]
AppId=EL.Nida.Desktop
AppName=Hey Nida
AppVersion=0.1.0-preview.2
AppPublisher=Ali Raed Hadi
AppPublisherURL=https://nida.elsai.space/
DefaultDirName={localappdata}\Programs\Nida
PrivilegesRequired=lowest
DisableProgramGroupPage=yes
OutputDir=..\out
OutputBaseFilename=NidaSetup
SetupIconFile=Nida.ico
UninstallDisplayIcon={app}\Nida.exe
MinVersion=10.0
WizardStyle=modern
Compression=lzma2

[Files]
Source: "..\out\Nida.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{userprograms}\Hey Nida"; Filename: "{app}\Nida.exe"
