Unicode true
RequestExecutionLevel user
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
!include "FileFunc.nsh"
!define TITLE "斯诺克与台球"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\SnookerPool"
Name "${TITLE}"
OutFile "${SETUP}"
InstallDir "$EXEDIR\SnookerPool"
AllowRootDirInstall true
AllowSkipFiles off
SetCompressor /SOLID lzma
SetCompressorDictSize 16
BrandingText "${TITLE}   ·   ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${TITLE}"
VIAddVersionKey "FileDescription" "${TITLE} 安装程序"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "详见安装目录中的许可文件"

!define MUI_ICON "game.ico"
!define MUI_UNICON "game.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\SnookerPool.exe"
!define MUI_FINISHPAGE_RUN_TEXT "启动游戏"
!define MUI_FINISHPAGE_SHOWREADME "desktop"
!define MUI_FINISHPAGE_SHOWREADME_TEXT "创建桌面快捷方式"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION DesktopIcon
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE CheckDestination
!define MUI_DIRECTORYPAGE_TEXT_TOP "选择游戏安装目录。直接输入 E:\ 等盘符时，游戏会安装在该盘的 SnookerPool 文件夹中。"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Function .onInit
  ${IfNot} ${RunningX64}
  ${OrIfNot} ${AtLeastWin10}
    MessageBox MB_ICONSTOP "需要 64 位 Windows 10 或更高版本。"
    Abort
  ${EndIf}
  SetShellVarContext current
FunctionEnd

Function DesktopIcon
  CreateShortcut "$DESKTOP\${TITLE}.lnk" "$INSTDIR\SnookerPool.exe"
FunctionEnd

Function CheckDestination
  ${GetRoot} "$INSTDIR" $0
  StrCmp $0 "" denied
  ${If} $INSTDIR == "$0\"
  ${OrIf} $INSTDIR == "$0"
    StrCpy $INSTDIR "$0\SnookerPool"
  ${EndIf}
  ClearErrors
  CreateDirectory "$INSTDIR"
  IfErrors denied
  GetTempFileName $0 "$INSTDIR"
  IfErrors denied
  Delete "$0"
  IfErrors denied
  !include "check.nsh"
  Return
  locked:
    MessageBox MB_OK|MB_ICONEXCLAMATION "无法更新 $1。请先退出游戏，再重试或选择其他空文件夹。" /SD IDOK
    Goto stop
  denied:
    MessageBox MB_OK|MB_ICONEXCLAMATION "Windows 拒绝写入 $INSTDIR。请检查磁盘空间和目录权限。如果从受限目录运行，请将安装包复制到目标盘的普通文件夹后再打开，或完整解压免安装版。" /SD IDOK
  stop:
    IfSilent 0 +2
    SetErrorLevel 2
    Abort
FunctionEnd

Section "游戏"
  Call CheckDestination
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ${If} $0 == ""
    ReadRegStr $0 HKCU "SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ${EndIf}
  ${If} $0 == ""
  ${OrIf} $0 == "0.0.0.0"
    MessageBox MB_OKCANCEL|MB_ICONINFORMATION "此电脑需要 Microsoft Edge WebView2 运行时。点击确定后将联网下载并安装运行时。" /SD IDCANCEL IDOK installRuntime
    Abort
    installRuntime:
    InitPluginsDir
    SetOutPath "$PLUGINSDIR"
    File "tools\MicrosoftEdgeWebview2Setup.exe"
    ExecWait '"$PLUGINSDIR\MicrosoftEdgeWebview2Setup.exe" /install' $1
    ${If} $1 != 0
      MessageBox MB_ICONSTOP "未能安装 WebView2 运行时。请检查网络后重试。" /SD IDOK
      Abort
    ${EndIf}
  ${EndIf}
  SetOutPath "$INSTDIR"
  !include "files.nsh"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  SetRegView 64
  ClearErrors
  CreateShortcut "$SMPROGRAMS\${TITLE}.lnk" "$INSTDIR\SnookerPool.exe"
  IfErrors 0 +2
    CreateShortcut "$INSTDIR\${TITLE}.lnk" "$INSTDIR\SnookerPool.exe"
  ClearErrors
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${TITLE}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\SnookerPool.exe"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  IfErrors 0 +2
    MessageBox MB_ICONINFORMATION "游戏已安装。系统未能登记卸载信息，如需卸载请运行安装目录中的 Uninstall.exe。" /SD IDOK
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  SetRegView 64
  Delete "$INSTDIR\${TITLE}.lnk"
  Delete "$DESKTOP\${TITLE}.lnk"
  Delete "$SMPROGRAMS\${TITLE}.lnk"
  DeleteRegKey HKCU "${UNKEY}"
  !include "remove.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
