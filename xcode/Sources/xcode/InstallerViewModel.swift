import AppKit
import Foundation

@MainActor
final class InstallerViewModel: ObservableObject {
    @Published var userMode: UserMode = .beginner
    @Published var policy = JamfPolicyConfiguration()
    @Published var installXcodeApp = true
    @Published var installCommandLineTools = true
    @Published var installXcodeLicense = true
    @Published var installSimulatorRuntime = false
    @Published var progress: Double = 0
    @Published var status = "Ready"
    @Published var logs: [String] = []
    @Published var isRunning = false

    private var process: Process?

    var importantLimitations: [String] {
        [
            "This app is Jamf-first. The generated one-script setup does not run local privileged osascript commands.",
            "If a Jamf policy URL is missing, that step is skipped instead of falling back to local root-only commands.",
            "Xcode must install into /Applications/Xcode.app for the wait step to continue.",
            "To stay fully Jamf-only end to end, configure all four policies: Xcode, CLI Tools, Xcode License, and iOS Simulator Runtime.",
        ]
    }

    var combinedScript: String {
        let xcodeOpen: String
        if policy.useJamfForXcodeApp, let url = policy.xcodeInstallationURL {
            xcodeOpen = "echo \"5% Opening Jamf Self Service for Xcode\"; open \"\(url)\""
        } else {
            xcodeOpen = "echo \"5% Opening the Mac App Store for Xcode\"; open \"macappstore://apps.apple.com/app/id497799835\" || open \"https://apps.apple.com/app/id497799835\""
        }

        let cliOpen: String
        if installCommandLineTools, policy.useJamfForCommandLineTools, let url = policy.commandLineToolsInstallationURL {
            cliOpen = "echo \"45% Opening Jamf Self Service for Command Line Tools\"; open \"\(url)\"; sleep 10"
        } else if installCommandLineTools {
            cliOpen = "echo \"45% Skipping Command Line Tools policy\""
        } else {
            cliOpen = "echo \"45% Command Line Tools not selected\""
        }

        let licenseOpen: String
        if installXcodeLicense, policy.useJamfForXcodeLicense, let url = policy.xcodeLicenseInstallationURL {
            licenseOpen = "echo \"60% Opening Jamf Self Service for Xcode License\"; open \"\(url)\"; sleep 10"
        } else if installXcodeLicense {
            licenseOpen = "echo \"60% Skipping Xcode License policy\""
        } else {
            licenseOpen = "echo \"60% Xcode License not selected\""
        }

        let simulatorOpen: String
        if installSimulatorRuntime, policy.useJamfForSimulatorRuntime, let url = policy.simulatorRuntimeInstallationURL {
            simulatorOpen = "echo \"80% Opening Jamf Self Service for iOS Simulator Runtime\"; open \"\(url)\"; sleep 10"
        } else if installSimulatorRuntime {
            simulatorOpen = "echo \"80% Skipping iOS Simulator Runtime policy\""
        } else {
            simulatorOpen = "echo \"80% iOS Simulator Runtime not selected\""
        }

        return #"/bin/bash -lc 'set -euo pipefail; XCODE_APP="/Applications/Xcode.app"; TIMEOUT_SECONDS=14400; SLEEP_SECONDS=15; ELAPSED=0; __XCODE__; echo "15% Waiting for /Applications/Xcode.app"; until [[ -d "$XCODE_APP" ]]; do sleep "$SLEEP_SECONDS"; ELAPSED=$((ELAPSED + SLEEP_SECONDS)); echo "20% Still waiting for Xcode install... ${ELAPSED}s elapsed"; if [[ "$ELAPSED" -ge "$TIMEOUT_SECONDS" ]]; then echo "Timed out waiting for /Applications/Xcode.app"; exit 1; fi; done; echo "35% Found /Applications/Xcode.app"; __CLI__; echo "55% Skipping local xcode-select (Jamf-only flow)"; __LICENSE__; echo "75% Skipping local xcodebuild -runFirstLaunch (Jamf-only flow)"; __SIMULATOR__; echo "100% Setup complete"'"#
            .replacingOccurrences(of: "__XCODE__", with: xcodeOpen)
            .replacingOccurrences(of: "__CLI__", with: cliOpen)
            .replacingOccurrences(of: "__LICENSE__", with: licenseOpen)
            .replacingOccurrences(of: "__SIMULATOR__", with: simulatorOpen)
    }

    func start() {
        stopIfNeeded()
        logs.removeAll()
        progress = 0
        status = "Running combined Jamf setup"
        isRunning = true

        let process = Process()
        let pipe = Pipe()
        process.executableURL = URL(fileURLWithPath: "/bin/bash")
        process.arguments = ["-lc", combinedScript]
        process.standardOutput = pipe
        process.standardError = pipe

        pipe.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let data = handle.availableData
            guard !data.isEmpty, let text = String(data: data, encoding: .utf8) else {
                return
            }
            Task { @MainActor [weak self] in
                self?.consumeOutput(text)
            }
        }

        process.terminationHandler = { [weak self] process in
            Task { @MainActor [weak self] in
                self?.isRunning = false
                self?.status = process.terminationStatus == 0 ? "Completed" : "Failed"
                self?.process = nil
            }
        }

        do {
            try process.run()
            self.process = process
        } catch {
            isRunning = false
            status = "Failed to start"
            logs.append(error.localizedDescription)
        }
    }

    func reset() {
        stopIfNeeded()
        progress = 0
        status = "Ready"
        logs.removeAll()
    }

    func copyScript() {
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(combinedScript, forType: .string)
        status = "Copied script"
    }

    private func stopIfNeeded() {
        process?.terminate()
        process = nil
        isRunning = false
    }

    private func consumeOutput(_ text: String) {
        let lines = text
            .split(whereSeparator: \ .isNewline)
            .map(String.init)
            .filter { !$0.isEmpty }
        for line in lines {
            logs.append(line)
            if let percent = parseProgress(from: line) {
                progress = Double(percent) / 100.0
                status = line
            }
        }
    }

    private func parseProgress(from line: String) -> Int? {
        let prefix = line.prefix { $0.isNumber }
        guard !prefix.isEmpty, line.dropFirst(prefix.count).first == "%", let value = Int(prefix) else {
            return nil
        }
        return min(max(value, 0), 100)
    }
}
