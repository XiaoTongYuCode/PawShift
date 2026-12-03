#include "..\dist\version.iss"

[Setup]
AppId=studio.pawshift.companion
AppName=PawShift
AppVersion={#PawVersion}
DefaultDirName={localappdata}\Programs\PawShift
DefaultGroupName=PawShift
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\dist
OutputBaseFilename=PawShift-{#PawVersion}-Windows-x64-setup
SetupIconFile=..\assets\icon.ico
UninstallDisplayIcon={app}\PawShift.exe
Compression=lzma2/fast
SolidCompression=yes
LanguageDetectionMethod=uilanguage
ShowLanguageDialog=auto
[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "chinese"; MessagesFile: "languages\ChineseSimplified.isl"
[Files]
Source: "..\dist\PawShift-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"
[Icons]
Name: "{group}\PawShift"; Filename: "{app}\PawShift.exe"
Name: "{autodesktop}\PawShift"; Filename: "{app}\PawShift.exe"; Tasks: desktopicon
[Run]
Filename: "{app}\PawShift.exe"; Description: "{cm:LaunchProgram,PawShift}"; Flags: nowait postinstall skipifsilent

