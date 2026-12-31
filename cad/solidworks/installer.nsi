; Installs the SOLIDWORKS add-in for everybody on the computer. Built by scripts/cad-addins.ts, which defines
; SOURCE (the folder to install) and OUTPUT (the installer to write) and ICON.

Unicode true
!include LogicLib.nsh
!include x64.nsh
!include MUI2.nsh

!define NAME "FRCDesignApp for SOLIDWORKS"
!define DLL "FRCDesignApp.SolidWorks.dll"
!define ASSEMBLY "FRCDesignApp.SolidWorks, Version=1.0.0.0, Culture=neutral, PublicKeyToken=null"
!define CLASS "FRCDesignApp.SolidWorks.AddIn"
!define PROG_ID "FRCDesignApp.AddIn"
; AddIn.cs's
!define GUID "{6D0B3B0E-5E0C-4B0B-9C5C-0D5B8B1B7A35}"
!define CLSID "Software\Classes\CLSID\${GUID}"
!define UNINSTALL "Software\Microsoft\Windows\CurrentVersion\Uninstall\FRCDesignApp.SolidWorks"

Name "${NAME}"
OutFile "${OUTPUT}"
InstallDir "$PROGRAMFILES64\FRCDesignApp for SOLIDWORKS"
; SOLIDWORKS reads its add-ins from the computer's part of the registry, which takes an administrator
RequestExecutionLevel admin
SetCompressor /SOLID lzma

!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_FINISHPAGE_TITLE "Installed"
!define MUI_FINISHPAGE_TEXT "Open SOLIDWORKS, and pick the FRCDesignApp in the Task Pane on the right."
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

!macro CloseSolidWorks
    retry:
    ${If} ${FileExists} "$INSTDIR\${DLL}"
        ClearErrors
        FileOpen $0 "$INSTDIR\${DLL}" a
        ${If} ${Errors}
            MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Close SOLIDWORKS first." /SD IDCANCEL IDRETRY retry
            SetErrorLevel 1
            Quit
        ${EndIf}
        FileClose $0
    ${EndIf}
!macroend

Function .onInit
    ${IfNot} ${RunningX64}
        MessageBox MB_OK|MB_ICONSTOP "SOLIDWORKS needs 64-bit Windows." /SD IDOK
        Abort
    ${EndIf}
    SetRegView 64
FunctionEnd

Function un.onInit
    SetRegView 64
FunctionEnd

Section
    !insertmacro CloseSolidWorks
    SetOutPath "$INSTDIR"
    File /r "${SOURCE}/*"
    WriteUninstaller "$INSTDIR\Uninstall.exe"

    ; What RegAsm would write
    WriteRegStr HKLM "Software\Classes\${PROG_ID}" "" "${CLASS}"
    WriteRegStr HKLM "Software\Classes\${PROG_ID}\CLSID" "" "${GUID}"
    WriteRegStr HKLM "${CLSID}" "" "${CLASS}"
    WriteRegStr HKLM "${CLSID}\ProgId" "" "${PROG_ID}"
    WriteRegStr HKLM "${CLSID}\InprocServer32" "" "mscoree.dll"
    WriteRegStr HKLM "${CLSID}\InprocServer32" "ThreadingModel" "Both"
    WriteRegStr HKLM "${CLSID}\InprocServer32" "Class" "${CLASS}"
    WriteRegStr HKLM "${CLSID}\InprocServer32" "Assembly" "${ASSEMBLY}"
    WriteRegStr HKLM "${CLSID}\InprocServer32" "RuntimeVersion" "v4.0.30319"
    WriteRegStr HKLM "${CLSID}\InprocServer32" "CodeBase" "$INSTDIR\${DLL}"

    ; 1 starts it with SOLIDWORKS, unless a person turns it off in Tools > Add-Ins
    WriteRegDWORD HKLM "Software\SolidWorks\AddIns\${GUID}" "" 1
    WriteRegStr HKLM "Software\SolidWorks\AddIns\${GUID}" "Title" "FRCDesignApp"
    WriteRegStr HKLM "Software\SolidWorks\AddIns\${GUID}" "Description" "Insert FRCDesignLib parts."
    WriteRegDWORD HKCU "Software\SolidWorks\AddInsStartup\${GUID}" "" 1

    WriteRegStr HKLM "${UNINSTALL}" "DisplayName" "${NAME}"
    WriteRegStr HKLM "${UNINSTALL}" "DisplayIcon" "$INSTDIR\Uninstall.exe"
    WriteRegStr HKLM "${UNINSTALL}" "Publisher" "FRCDesign.org"
    WriteRegStr HKLM "${UNINSTALL}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
    WriteRegDWORD HKLM "${UNINSTALL}" "NoModify" 1
    WriteRegDWORD HKLM "${UNINSTALL}" "NoRepair" 1
SectionEnd

Section "Uninstall"
    !insertmacro CloseSolidWorks
    DeleteRegKey HKLM "Software\Classes\${PROG_ID}"
    DeleteRegKey HKLM "${CLSID}"
    DeleteRegKey HKLM "Software\SolidWorks\AddIns\${GUID}"
    DeleteRegKey HKCU "Software\SolidWorks\AddInsStartup\${GUID}"
    DeleteRegKey HKLM "${UNINSTALL}"
    RMDir /r "$INSTDIR\icons"
    Delete "$INSTDIR\*.dll"
    Delete "$INSTDIR\origin.txt"
    Delete "$INSTDIR\WebView2 license.txt"
    Delete "$INSTDIR\Uninstall.exe"
    RMDir "$INSTDIR"
SectionEnd
