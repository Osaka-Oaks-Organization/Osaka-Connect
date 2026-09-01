import Foundation

enum PrivilegedShell {
    static func command(_ shellCommand: String) -> String {
        let escaped = shellCommand
            .replacingOccurrences(of: "\\", with: "\\\\")
            .replacingOccurrences(of: "\"", with: "\\\"")
        return #"/usr/bin/osascript -e 'do shell script "\#(escaped)" with administrator privileges'"#
    }

    static func stepped(progress: Int, detail: String, shellCommand: String) -> String {
        #"echo "\#(progress)% \#(detail)"; \#(command(shellCommand))"#
    }
}

enum DefaultInstallCommands {
    static let xcodeSelectDeveloper = #"/usr/bin/xcode-select -s "/Applications/Xcode.app/Contents/Developer""#

    static let commandLineTools = [
        PrivilegedShell.stepped(
            progress: 20,
            detail: "Setting xcode-select for Command Line Tools",
            shellCommand: xcodeSelectDeveloper
        ),
        PrivilegedShell.stepped(
            progress: 55,
            detail: "Accepting the Xcode license",
            shellCommand: "/usr/bin/xcodebuild -license accept"
        ),
        PrivilegedShell.stepped(
            progress: 100,
            detail: "Running xcodebuild -runFirstLaunch",
            shellCommand: "/usr/bin/xcodebuild -runFirstLaunch"
        ),
    ].joined(separator: "; ")

    static let simulatorRuntime = [
        PrivilegedShell.stepped(
            progress: 20,
            detail: "Setting xcode-select for Simulator Runtime",
            shellCommand: xcodeSelectDeveloper
        ),
        #"echo "100% Downloading iOS simulator platform"; /usr/bin/xcodebuild -downloadPlatform iOS"#,
    ].joined(separator: "; ")

    static let xcodeUninstall = [
        PrivilegedShell.stepped(
            progress: 15,
            detail: "Removing /Applications/Xcode.app",
            shellCommand: #"/bin/rm -rf "/Applications/Xcode.app""#
        ),
        #"echo "100% Removed /Applications/Xcode.app""#,
    ].joined(separator: "; ")

    static let commandLineToolsUninstall = [
        PrivilegedShell.stepped(
            progress: 15,
            detail: "Removing /Library/Developer/CommandLineTools",
            shellCommand: "/bin/rm -rf /Library/Developer/CommandLineTools"
        ),
        #"echo "100% Removed /Library/Developer/CommandLineTools""#,
    ].joined(separator: "; ")
}

enum LocalSetupScriptBuilder {
    static func steps(components: [InstallComponent], jamfPolicy: JamfPolicyConfiguration) -> [String] {
        let firstStep = jamfPolicy.preferSelfServiceForXcodeApp && jamfPolicy.hasRealPolicyID
            ? "Open Jamf Self Service to the configured Xcode policy."
            : "Open the Mac App Store to the Xcode listing."
        let licenseStep = jamfPolicy.preferSelfServiceForXcodeLicense && jamfPolicy.hasRealXcodeLicensePolicyID
            ? "Open the configured Xcode License Self Service policy."
            : "Accept the Xcode license locally with an administrator prompt."

        var steps = [
            firstStep,
            "Wait until /Applications/Xcode.app is present.",
            "Switch xcode-select to /Applications/Xcode.app/Contents/Developer.",
            licenseStep,
        ]

        if components.contains(.commandLineTools) {
            steps.append("Run xcodebuild -runFirstLaunch.")
        }

        if components.contains(.iosSimulator) {
            steps.append("Download the iOS simulator platform.")
        }

        return steps
    }

    static func script(components: [InstallComponent], jamfPolicy: JamfPolicyConfiguration) -> String {
        let handoffCommand: String
        if jamfPolicy.preferSelfServiceForXcodeApp, jamfPolicy.hasRealPolicyID {
            handoffCommand = #"echo "5% Opening Jamf Self Service for Xcode"; open "\#(jamfPolicy.installationURL)""#
        } else {
            handoffCommand = #"echo "5% Opening the Mac App Store for Xcode"; open "macappstore://apps.apple.com/app/id497799835" || open "https://apps.apple.com/app/id497799835""#
        }

        let switchCommand = PrivilegedShell.stepped(
            progress: 45,
            detail: "Setting xcode-select to /Applications/Xcode.app/Contents/Developer",
            shellCommand: DefaultInstallCommands.xcodeSelectDeveloper
        )

        let licenseCommand: String
        if jamfPolicy.preferSelfServiceForXcodeLicense, jamfPolicy.hasRealXcodeLicensePolicyID {
            licenseCommand = #"echo "55% Opening Jamf Self Service for Xcode License"; open "\#(jamfPolicy.xcodeLicenseInstallationURL)"; sleep 10"#
        } else {
            licenseCommand = PrivilegedShell.stepped(
                progress: 55,
                detail: "Accepting the Xcode license",
                shellCommand: "/usr/bin/xcodebuild -license accept"
            )
        }

        let firstLaunchCommand = components.contains(.commandLineTools)
            ? PrivilegedShell.stepped(
                progress: 75,
                detail: "Running xcodebuild -runFirstLaunch",
                shellCommand: "/usr/bin/xcodebuild -runFirstLaunch"
            )
            : #"echo "75% Skipping Command Line Tools setup""#
        let simulatorCommand = components.contains(.iosSimulator)
            ? #"echo "90% Downloading iOS simulator platform"; /usr/bin/xcodebuild -downloadPlatform iOS; echo "95% Opening Simulator"; open -a Simulator || true"#
            : #"echo "90% Skipping iOS simulator runtime setup""#
        let summary = components.map(\.title).joined(separator: ", ")

        return """
        set -euo pipefail
        XCODE_APP="/Applications/Xcode.app"
        TIMEOUT_SECONDS=14400
        SLEEP_SECONDS=15
        ELAPSED=0
        \(handoffCommand)
        echo "15% Waiting for /Applications/Xcode.app"
        until [[ -d "$XCODE_APP" ]]; do
          sleep "$SLEEP_SECONDS"
          ELAPSED=$((ELAPSED + SLEEP_SECONDS))
          echo "20% Still waiting for Xcode install... ${ELAPSED}s elapsed"
          if [[ "$ELAPSED" -ge "$TIMEOUT_SECONDS" ]]; then
            echo "Timed out waiting for /Applications/Xcode.app"
            exit 1
          fi
        done
        echo "35% Found /Applications/Xcode.app"
        \(switchCommand)
        \(licenseCommand)
        \(firstLaunchCommand)
        \(simulatorCommand)
        echo "100% Setup complete for \(summary)"
        """
        .trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
