# Project Notes

## Build
- `swift build`

## Test
- `swift test`

## Run
- `swift run`

## Package for Jamf
- `./package-for-jamf.sh` builds `.app` + `.pkg`
- `./package-for-jamf.sh --dmg` builds `.app` + `.dmg`
- `./package-for-jamf.sh --all` builds `.app` + `.pkg` + `.dmg`
- Outputs artifacts to `dist/`
- Optional signing overrides: `SIGNING_IDENTITY="Developer ID Application: ..." PKG_SIGNING_IDENTITY="Developer ID Installer: ..." ./package-for-jamf.sh --all`

## Environment
- `XCODE_INSTALLER_MODE=dry-run|appstore|jamf`
- `XCODE_JAMF_TRIGGER="install-xcode"`
- `XCODE_INSTALL_COMMAND="/usr/local/bin/jamf policy -event install-xcode"`
- `XCODE_CLI_COMMAND="/usr/bin/xcodebuild -runFirstLaunch"` (default wraps license/xcode-select/first-launch in an administrator prompt)
- `XCODE_SIMULATOR_COMMAND="/usr/bin/xcodebuild -downloadPlatform iOS"`
- `XCODE_XCODEAPP_UNINSTALL_COMMAND="/bin/rm -rf /Applications/Xcode.app"` (default prompts for administrator rights)
- `XCODE_CLI_UNINSTALL_COMMAND="/bin/rm -rf /Library/Developer/CommandLineTools"`
- `XCODE_SIMULATOR_UNINSTALL_COMMAND="<your simulator cleanup command>"`
- `XCODE_XCODEAPP_FALLBACK_COMMAND="brew install <backup-package>"`
- `XCODE_CLI_FALLBACK_COMMAND="brew install <backup-package>"`
- `XCODE_SIMULATOR_FALLBACK_COMMAND="brew install <backup-package>"`
- `XCODE_INSTALLER_CONSOLE_LOGS=0|1`

## Version Check
- Latest Xcode version is looked up from Apple’s iTunes/App Store metadata endpoint for app id `497799835`

## Background / Restore
- Workflow state is cached to Application Support so the app can restore the last known progress, status, logs, selected components, and resume point after relaunch
- App Store wait states can resume monitoring automatically after reopen; command-driven steps restore the last saved step and can be resumed from there
