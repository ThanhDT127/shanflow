; electron-builder's NSIS include (picked up from build/ by name).
!include FileFunc.nsh
!include LogicLib.nsh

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
