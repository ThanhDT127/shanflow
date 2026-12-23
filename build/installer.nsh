; electron-builder's NSIS include (picked up from build/ by name).
!include FileFunc.nsh
!include LogicLib.nsh

; B-139: electron-builder's own check for a running app starts powershell.exe, which Sophos and others stop as malicious.
; These two macros replace it and start no program. Like the original, they look at every program in the install folder,
; not only ShanFlow.exe: a claude.exe or codex.exe left running there would keep its file in use.

; $R0 = how many programs run from the install folder, this one and the uninstaller left out. _END = 1 also ends them.
!macro installFolderPrograms _END
  Push $1
  Push $2
  Push $3
  Push $4
  Push $5
  Push $6
  Push $7
  Push $8
  Push $9
  StrCpy $R0 0
  StrLen $6 "$INSTDIR\"
  System::Call 'kernel32::GetCurrentProcessId() i .r7'
  System::Alloc 65536
  Pop $1
  System::Call 'psapi::EnumProcesses(p r1, i 65536, *i .r2)'
  IntOp $2 $2 / 4
  StrCpy $3 0
  ${While} $3 < $2
    IntOp $4 $3 * 4
    IntOp $4 $4 + $1
    System::Call '*$4(i .r4)'
    IntOp $3 $3 + 1
    ; PROCESS_QUERY_LIMITED_INFORMATION: enough for the path, also of a program that runs as administrator
    System::Call 'kernel32::OpenProcess(i 0x1000, i 0, i r4) p .r5'
    ${If} $5 <> 0
      System::Call 'kernel32::QueryFullProcessImageNameW(p r5, i 0, w .r8, *i ${NSIS_MAX_STRLEN}) i .r9'
      System::Call 'kernel32::CloseHandle(p r5)'
      ${If} $9 = 0
        StrCpy $8 ""
      ${EndIf}
      StrCpy $9 $8 $6
      ${If} $9 == "$INSTDIR\"
      ${AndIf} $8 != "$INSTDIR\${UNINSTALL_FILENAME}"
      ${AndIf} $4 <> $7
        IntOp $R0 $R0 + 1
        !if ${_END} == 1
          ; PROCESS_TERMINATE | SYNCHRONIZE
          System::Call 'kernel32::OpenProcess(i 0x100001, i 0, i r4) p .r5'
          ${If} $5 <> 0
            System::Call 'kernel32::TerminateProcess(p r5, i 1)'
            System::Call 'kernel32::WaitForSingleObject(p r5, i 5000)'
            System::Call 'kernel32::CloseHandle(p r5)'
          ${EndIf}
        !endif
      ${EndIf}
    ${EndIf}
  ${EndWhile}
  System::Free $1
  Pop $9
  Pop $8
  Pop $7
  Pop $6
  Pop $5
  Pop $4
  Pop $3
  Pop $2
  Pop $1
!macroend

; The installer and the uninstaller both run this before they touch a file. Same questions and waits as the original.
!macro customCheckAppRunning
  ${If} ${isUpdated}
    ; the app is quitting to install the update: let it finish
    Sleep 300
  ${EndIf}
  !insertmacro installFolderPrograms 0
  ${If} $R0 > 0
    ${If} ${isUpdated}
      Sleep 1000
    ${ElseIf} ${Cmd} `MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "$(appRunning)" /SD IDOK IDCANCEL`
      Quit
    ${EndIf}
    DetailPrint "$(appClosing)"
    StrCpy $R1 0
    ${Do}
      !insertmacro installFolderPrograms 1
      Sleep 300
      !insertmacro installFolderPrograms 0
      ${If} $R0 = 0
        ${ExitDo}
      ${EndIf}
      IntOp $R1 $R1 + 1
      ${If} $R1 > 2
      ${AndIf} ${Cmd} `MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(appCannotBeClosed)" /SD IDCANCEL IDCANCEL`
        Quit
      ${EndIf}
      Sleep 1000
    ${Loop}
  ${EndIf}
!macroend

; FR-108: on a real uninstall, ask why on shanflow.dev. An update or a reinstall runs this uninstaller with /S and
; --updated, and a silent uninstall passes /S: neither opens the page. It runs in the uninstall section, because the
; one-click uninstaller ends that section with Quit and no un.onUninstSuccess ever runs. It checks the /S switch, not
; ${Silent}: the one-click un.onInit turns silent mode on for a real uninstall too.
!macro customUnInstall
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/S" $R1
  ${If} ${Errors}
    ClearErrors
    ${GetOptions} $R0 "--updated" $R1
    ${If} ${Errors}
      ExecShell "open" "https://shanflow.dev/feedback/uninstall?version=${VERSION}"
    ${EndIf}
  ${EndIf}
!macroend
