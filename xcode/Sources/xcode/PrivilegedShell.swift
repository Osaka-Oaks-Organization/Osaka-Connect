import Foundation

/// Builds root-only commands that are safe to pass to `zsh -lc`.
///
/// `osascript` with a heredoc avoids nested single quotes. The previous
/// `/bin/bash -lc '… osascript -e 'do shell script …'` wrapper broke quoting,
/// so `xcodebuild -license accept` ran without root and failed with
/// "This application must be run as root."
enum PrivilegedShell {
    static func command(
        _ shellCommand: String,
        progress: Int? = nil,
        detail: String? = nil
    ) -> String {
        let forAppleScript = shellCommand
            .replacingOccurrences(of: "\\", with: "\\\\")
            .replacingOccurrences(of: "\"", with: "\\\"")
        let osascript = """
        /usr/bin/osascript <<'APPLESCRIPT'
        do shell script "\(forAppleScript)" with administrator privileges
        APPLESCRIPT
        """
        if let progress, let detail {
            return "echo \"\(progress)% \(detail)\"\n\(osascript)"
        }
        return osascript
    }
}

enum DefaultInstallCommands {
    static let xcodeSelectDeveloper = "/usr/bin/xcode-select -s /Applications/Xcode.app/Contents/Developer"

    static let commandLineTools = [
        PrivilegedShell.command(
            xcodeSelectDeveloper,
            progress: 20,
            detail: "Setting xcode-select for Command Line Tools"
        ),
        PrivilegedShell.command(
            "/usr/bin/xcodebuild -license accept",
            progress: 55,
            detail: "Accepting the Xcode license"
        ),
        PrivilegedShell.command(
            "/usr/bin/xcodebuild -runFirstLaunch",
            progress: 100,
            detail: "Running xcodebuild -runFirstLaunch"
        ),
    ].joined(separator: "\n")

    static let simulatorRuntime = [
        PrivilegedShell.command(
            xcodeSelectDeveloper,
            progress: 20,
            detail: "Setting xcode-select for Simulator Runtime"
        ),
        #"echo "100% Downloading iOS simulator platform""#,
        "/usr/bin/xcodebuild -downloadPlatform iOS",
    ].joined(separator: "\n")

    static let xcodeUninstall = [
        PrivilegedShell.command(
            "/bin/rm -rf /Applications/Xcode.app",
            progress: 15,
            detail: "Removing /Applications/Xcode.app"
        ),
        #"echo "100% Removed /Applications/Xcode.app""#,
    ].joined(separator: "\n")

    static let commandLineToolsUninstall = [
        PrivilegedShell.command(
            "/bin/rm -rf /Library/Developer/CommandLineTools",
            progress: 15,
            detail: "Removing /Library/Developer/CommandLineTools"
        ),
        #"echo "100% Removed /Library/Developer/CommandLineTools""#,
    ].joined(separator: "\n")
}

enum CombinedLocalSetupBuilder {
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
        script(
            components: components,
            preferSelfServiceForXcodeApp: jamfPolicy.preferSelfServiceForXcodeApp,
            hasRealPolicyID: jamfPolicy.hasRealPolicyID,
            installationURL: jamfPolicy.installationURL,
            preferSelfServiceForXcodeLicense: jamfPolicy.preferSelfServiceForXcodeLicense,
            hasRealXcodeLicensePolicyID: jamfPolicy.hasRealXcodeLicensePolicyID,
            xcodeLicenseInstallationURL: jamfPolicy.xcodeLicenseInstallationURL
        )
    }

    static func script(
        components: [InstallComponent],
        preferSelfServiceForXcodeApp: Bool,
        hasRealPolicyID: Bool,
        installationURL: String,
        preferSelfServiceForXcodeLicense: Bool,
        hasRealXcodeLicensePolicyID: Bool,
        xcodeLicenseInstallationURL: String
    ) -> String {
        let handoff: String
        if preferSelfServiceForXcodeApp, hasRealPolicyID {
            handoff = """
            echo "5% Opening Jamf Self Service for Xcode"
            open "\(installationURL)"
            """
        } else {
            handoff = """
            echo "5% Opening the Mac App Store for Xcode"
            open "macappstore://apps.apple.com/app/id497799835" || open "https://apps.apple.com/app/id497799835"
            """
        }

        let switchSelect = PrivilegedShell.command(
            DefaultInstallCommands.xcodeSelectDeveloper,
            progress: 45,
            detail: "Setting xcode-select to /Applications/Xcode.app/Contents/Developer"
        )

        let license: String
        if preferSelfServiceForXcodeLicense, hasRealXcodeLicensePolicyID {
            license = """
            echo "55% Opening Jamf Self Service for Xcode License"
            open "\(xcodeLicenseInstallationURL)"
            sleep 10
            """
        } else {
            license = PrivilegedShell.command(
                "/usr/bin/xcodebuild -license accept",
                progress: 55,
                detail: "Accepting the Xcode license"
            )
        }

        let firstLaunch = components.contains(.commandLineTools)
            ? PrivilegedShell.command(
                "/usr/bin/xcodebuild -runFirstLaunch",
                progress: 75,
                detail: "Running xcodebuild -runFirstLaunch"
            )
            : "echo \"75% Skipping Command Line Tools setup\""

        let simulator = components.contains(.iosSimulator)
            ? """
            echo "90% Downloading iOS simulator platform"
            /usr/bin/xcodebuild -downloadPlatform iOS
            echo "95% Opening Simulator"
            open -a Simulator || true
            """
            : "echo \"90% Skipping iOS simulator runtime setup\""

        let summary = components.map(\.title).joined(separator: ", ")

        return """
        set -euo pipefail
        XCODE_APP="/Applications/Xcode.app"
        TIMEOUT_SECONDS=14400
        SLEEP_SECONDS=15
        ELAPSED=0
        \(handoff)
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
        \(switchSelect)
        \(license)
        \(firstLaunch)
        \(simulator)
        echo "100% Setup complete for \(summary)"
        """
        .trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
