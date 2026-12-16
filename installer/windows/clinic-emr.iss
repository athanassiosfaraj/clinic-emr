; Clinic EMR Windows installer (Inno Setup 6.5 or newer).
; Built by .github/workflows/windows-installer.yml, which first fills the "stage" folder
; using build.ps1. Build by hand:  ISCC.exe /DAppVersion=0.1.0 clinic-emr.iss

#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif
#define AppName "Clinic EMR"

[Setup]
AppId={{6B0E8C1E-3E4A-4C8B-9A61-0C1B5E7D2F41}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher=Clinic EMR (open source)
AppPublisherURL=https://github.com/athanassiosfaraj/clinic-emr
AppSupportURL=https://github.com/athanassiosfaraj/clinic-emr/issues
DefaultDirName={autopf}\Clinic EMR
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
DisableDirPage=auto
DisableReadyPage=no
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
OutputDir=output
OutputBaseFilename=ClinicEMR-Setup-{#AppVersion}
SetupIconFile=stage\clinic.ico
UninstallDisplayIcon={app}\clinic.ico
UninstallDisplayName={#AppName}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ShowLanguageDialog=auto
LanguageDetectionMethod=uilanguage
CloseApplications=no
SetupLogging=yes

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "ar"; MessagesFile: "Arabic.isl"

[CustomMessages]
en.WelcomeExtra=This installs the clinic system on this computer. It will start by itself every time the computer starts, and back up your data every night.%n%nNo internet or Docker is needed.
ar.WelcomeExtra=سيتم تثبيت نظام العيادة على هذا الجهاز. سيعمل تلقائياً عند تشغيل الجهاز، ويحفظ نسخة احتياطية من بياناتك كل ليلة.%n%nلا يحتاج إنترنت ولا Docker.
en.Configuring=Setting up the database and starting the system. This can take a minute...
ar.Configuring=جارٍ إعداد قاعدة البيانات وتشغيل النظام. قد يستغرق ذلك دقيقة...
en.Stopping=Stopping the running system...
ar.Stopping=جارٍ إيقاف النظام الحالي...
en.SetupFailed=The system was installed but did not start correctly.%n%nPlease send this file to whoever helps you with the system:%n%1
ar.SetupFailed=تم التثبيت لكن النظام لم يبدأ بشكل صحيح.%n%nبرجاء إرسال هذا الملف لمن يساعدك في النظام:%n%1
en.OpenNow=Open Clinic EMR now
ar.OpenNow=افتح نظام العيادة الآن
en.Finished=Clinic EMR is running. Open it any time from the "Clinic EMR" icon on the desktop, or at:%n%n%1%n%nOther devices on the clinic network can use http://<this computer's IP>:%2
ar.Finished=النظام يعمل الآن. افتحه في أي وقت من أيقونة "Clinic EMR" على سطح المكتب، أو من:%n%n%1%n%nباقي الأجهزة على شبكة العيادة تفتح: http://<عنوان IP لهذا الجهاز>:%2
en.DataKept=Clinic EMR was removed.%n%nYour patient data and backups were NOT deleted. They are in:%n%1
ar.DataKept=تمت إزالة النظام.%n%nبيانات المرضى والنسخ الاحتياطية لم تُحذف، وهي موجودة في:%n%1
en.BackupsFolder=Backups folder
ar.BackupsFolder=مجلد النسخ الاحتياطية

[InstallDelete]
; old program files from a previous version (data lives in ProgramData and is untouched)
Type: filesandordirs; Name: "{app}\app"

[Files]
Source: "stage\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{cm:BackupsFolder}"; Filename: "{commonappdata}\ClinicEMR\backups"
Name: "{group}\{cm:UninstallProgram,{#AppName}}"; Filename: "{uninstallexe}"

[Run]
Filename: "{code:GetAppUrl}"; Description: "{cm:OpenNow}"; Flags: postinstall shellexec nowait skipifsilent

[UninstallRun]
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; \
  Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\setup\uninstall.ps1"" -AppDir ""{app}"""; \
  Flags: runhidden waituntilterminated; RunOnceId: "RemoveServices"

[Code]
var
  SetupOk: Boolean;

function ConfigValue(Key, Default: String): String;
var
  Lines: TArrayOfString;
  I: Integer;
begin
  Result := Default;
  if LoadStringsFromFile(ExpandConstant('{commonappdata}\ClinicEMR\config.env'), Lines) then
    for I := 0 to GetArrayLength(Lines) - 1 do
      if Pos(Key + '=', Trim(Lines[I])) = 1 then
        Result := Copy(Trim(Lines[I]), Length(Key) + 2, MaxInt);
end;

function GetAppUrl(Param: String): String;
begin
  Result := 'http://localhost:' + ConfigValue('APP_PORT', '8080') + '/';
end;

procedure InitializeWizard;
begin
  WizardForm.WelcomeLabel2.Caption := WizardForm.WelcomeLabel2.Caption + #13#10#13#10 + CustomMessage('WelcomeExtra');
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  Code: Integer;
begin
  Result := '';
  { Upgrade: stop the running services so their files can be replaced }
  WizardForm.StatusLabel.Caption := CustomMessage('Stopping');
  Exec(ExpandConstant('{sys}\net.exe'), 'stop ClinicEMR', '', SW_HIDE, ewWaitUntilTerminated, Code);
  Exec(ExpandConstant('{sys}\net.exe'), 'stop ClinicEMR-Database', '', SW_HIDE, ewWaitUntilTerminated, Code);
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  Code: Integer;
begin
  if CurStep = ssPostInstall then
  begin
    WizardForm.StatusLabel.Caption := CustomMessage('Configuring');
    WizardForm.ProgressGauge.Style := npbstMarquee;
    SetupOk := Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'),
      '-NoProfile -ExecutionPolicy Bypass -File "' + ExpandConstant('{app}\setup\setup.ps1') + '" -AppDir "' + ExpandConstant('{app}') + '"',
      '', SW_HIDE, ewWaitUntilTerminated, Code) and (Code = 0);
    WizardForm.ProgressGauge.Style := npbstNormal;
    Log('setup.ps1 exit code: ' + IntToStr(Code));
    if not SetupOk then
      SuppressibleMsgBox(FmtMessage(CustomMessage('SetupFailed'), [ExpandConstant('{commonappdata}\ClinicEMR\logs\install.log')]),
        mbError, MB_OK, IDOK);
  end;
end;

procedure CurPageChanged(CurPageID: Integer);
begin
  if (CurPageID = wpFinished) and SetupOk then
    WizardForm.FinishedLabel.Caption := FmtMessage(CustomMessage('Finished'), [GetAppUrl(''), ConfigValue('APP_PORT', '8080')]);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usPostUninstall then
    SuppressibleMsgBox(FmtMessage(CustomMessage('DataKept'), [ExpandConstant('{commonappdata}\ClinicEMR')]), mbInformation, MB_OK, IDOK);
end;
