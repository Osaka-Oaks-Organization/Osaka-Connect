import AppKit
import Foundation

struct GeneratedStep: Equatable {
    let progress: Int
    let message: String
    let shellLine: String
    let policyKind: JamfPolicyKind?
}

enum WorkflowStepState: String {
    case pending = "Pending"
    case active = "Running"
    case completed = "Done"
}

struct WorkflowStepPresentation: Identifiable, Equatable {
    let id: Int
    let progress: Int
    let message: String
    let state: WorkflowStepState
    let policyKind: JamfPolicyKind?
}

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
    @Published var showLicenseHelp = false
    @Published var licenseHelpMessage = ""
    @Published var lastLicenseOutput = ""

    private var process: Process?

    var canStart: Bool {
        installXcodeApp
    }

    var progressPercentValue: Int {
        min(max(Int((progress * 100).rounded()), 0), 100)
    }

    var progressPercentText: String {
        "\(progressPercentValue)%"
    }

    var workflowHeadline: String {
        if showLicenseHelp {
            return "Needs Xcode license attention"
        }
        if isRunning {
            return currentStepTitle
        }
        if status == "Completed" {
            return "Setup complete"
        }
        if status == "Failed" || status == "Failed to start" {
            return "Setup failed"
        }
        return "Ready to start"
    }

    var workflowSummary: String {
        if isRunning {
            return "Step \(activeStepNumber) of \(generatedSteps.count)"
        }
        if status == "Completed" {
            return "All selected Jamf setup steps finished."
        }
        if showLicenseHelp {
            return "Use the in-app license actions below instead of reading raw terminal text."
        }
        return "Paste Jamf policy URLs, then press Start."
    }

    var currentStepDetail: String {
        if let active = stepPresentations.first(where: { $0.state == .active }) {
            if let policyKind = active.policyKind {
                return "Current Jamf handoff: \(policyKind.rawValue)"
            }
            return "Current phase: \(active.message)"
        }
        return workflowSummary
    }

    var showTopWarningBanner: Bool {
        showLicenseHelp || status == "Failed" || status == "Failed to start"
    }

    var topWarningTitle: String {
        if showLicenseHelp {
            return "Xcode license action needed"
        }
        return "Setup needs attention"
    }

    var topWarningMessage: String {
        if showLicenseHelp {
            return licenseHelpMessage
        }
        return logs.suffix(3).joined(separator: " ")
    }

    var canOpenLicensePolicy: Bool {
        policy.target(for: .xcodeLicense).shouldOpen
    }

    var canReopenActivePolicy: Bool {
        activePolicyTarget?.shouldOpen == true
    }

    var activePolicyButtonTitle: String {
        if let kind = activePolicyTarget?.kind {
            return "Re-open \(kind.rawValue) policy"
        }
        return "Re-open Jamf policy"
    }

    var currentStepTitle: String {
        guard let activeStep = stepPresentations.first(where: { $0.state == .active }) else {
            return status
        }
        return activeStep.message
    }

    var activeStepNumber: Int {
        guard let activeIndex = stepPresentations.firstIndex(where: { $0.state == .active }) else {
            return min(stepPresentations.count, max(1, completedStepCount))
        }
        return activeIndex + 1
    }

    var completedStepCount: Int {
        stepPresentations.filter { $0.state == .completed }.count
    }

    var importantLimitations: [String] {
        [
            "This app is Jamf-first. The generated one-script setup does not run local osascript or sudo fallback commands.",
            "If a Jamf policy URL is missing, that step is skipped instead of falling back to a local privileged command.",
            "Xcode must install into /Applications/Xcode.app for the wait step to continue.",
            "For a fully Jamf-only workflow, configure all four policies: Xcode.app, Command Line Tools, Xcode License, and iOS Simulator Runtime.",
            "The Apple license itself is still a command-line workflow. This app can guide you and open the Jamf license policy, but it does not embed Apple's interactive license viewer.",
        ]
    }

    var setupSteps: [String] {
        generatedSteps.map { "\($0.progress)% \($0.message)" }
    }

    var resolvedPolicyRows: [(label: String, url: String)] {
        [
            ("Xcode.app", policy.xcodeInstallationURL),
            ("Command Line Tools", policy.commandLineToolsInstallationURL),
            ("Xcode License", policy.xcodeLicenseInstallationURL),
            ("iOS Simulator Runtime", policy.simulatorRuntimeInstallationURL),
        ].compactMap { entry in
            guard let url = entry.1 else {
                return nil
            }
            return (entry.0, url)
        }
    }

    var combinedScriptBody: String {
        generatedSteps.map(\.shellLine).joined(separator: "; ")
    }

    var combinedScript: String {
        "/bin/bash -lc '\(combinedScriptBody)'"
    }

    var generatedSteps: [GeneratedStep] {
        var steps: [GeneratedStep] = []
        steps.append(openStep(for: policy.target(for: .xcode), progress: 5, fallbackMessage: "Opening the Mac App Store for Xcode", fallbackShellLine: "open \"macappstore://apps.apple.com/app/id497799835\" || open \"https://apps.apple.com/app/id497799835\""))
        steps.append(waitForXcodeStep())

        if installCommandLineTools {
            steps.append(openStep(for: policy.target(for: .commandLineTools), progress: 45, fallbackMessage: "Skipping Command Line Tools policy", fallbackShellLine: "true"))
            steps.append(skipStep(progress: 55, message: "Skipping local xcode-select (Jamf-only flow)"))
        }

        if installXcodeLicense {
            steps.append(openStep(for: policy.target(for: .xcodeLicense), progress: 65, fallbackMessage: "Skipping Xcode License policy", fallbackShellLine: "true"))
        }

        if installCommandLineTools {
            steps.append(skipStep(progress: 75, message: "Skipping local xcodebuild -runFirstLaunch (Jamf-only flow)"))
        }

        if installSimulatorRuntime {
            steps.append(openStep(for: policy.target(for: .simulatorRuntime), progress: 85, fallbackMessage: "Skipping iOS Simulator Runtime policy", fallbackShellLine: "true"))
            steps.append(skipStep(progress: 95, message: "Skipping local simulator download (Jamf-only flow)"))
        }

        steps.append(skipStep(progress: 100, message: "Setup complete"))
        return steps
    }

    var stepPresentations: [WorkflowStepPresentation] {
        let currentProgress = progressPercentValue
        let activeIndex: Int?
        if status == "Completed" {
            activeIndex = nil
        } else if let lastReached = generatedSteps.lastIndex(where: { currentProgress >= $0.progress }) {
            activeIndex = min(lastReached, generatedSteps.count - 1)
        } else if isRunning {
            activeIndex = 0
        } else {
            activeIndex = nil
        }

        return generatedSteps.enumerated().map { index, step in
            let state: WorkflowStepState
            if status == "Completed" || currentProgress > step.progress {
                state = .completed
            } else if currentProgress == step.progress, isRunning {
                state = .active
            } else if activeIndex == index, isRunning {
                state = .active
            } else {
                state = .pending
            }
            return WorkflowStepPresentation(id: index, progress: step.progress, message: step.message, state: state, policyKind: step.policyKind)
        }
    }

    private var activePolicyTarget: PolicyExecutionTarget? {
        guard let activePolicyKind = stepPresentations.first(where: { $0.state == .active })?.policyKind else {
            return nil
        }
        return policy.target(for: activePolicyKind)
    }

    func start() {
        stopIfNeeded()
        logs.removeAll()
        progress = 0
        status = "Running combined Jamf setup"
        showLicenseHelp = false
        licenseHelpMessage = ""
        lastLicenseOutput = ""
        isRunning = true

        let process = Process()
        let pipe = Pipe()
        process.executableURL = URL(fileURLWithPath: "/bin/bash")
        process.arguments = ["-lc", combinedScriptBody]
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
        showLicenseHelp = false
        licenseHelpMessage = ""
        lastLicenseOutput = ""
    }

    func copyScript() {
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(combinedScript, forType: .string)
        status = "Copied script"
    }

    func openLicensePolicy() {
        openPolicy(for: .xcodeLicense)
    }

    func reopenActivePolicy() {
        guard let target = activePolicyTarget else {
            return
        }
        openPolicy(for: target.kind)
    }

    func copyTerminalLicenseCommand() {
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString("sudo xcodebuild -license accept", forType: .string)
        status = "Copied license command"
    }

    func dismissLicenseHelp() {
        showLicenseHelp = false
    }

    private func stopIfNeeded() {
        process?.terminate()
        process = nil
        isRunning = false
    }

    private func openPolicy(for kind: JamfPolicyKind) {
        let target = policy.target(for: kind)
        guard let urlString = target.url,
              let url = URL(string: urlString) else {
            return
        }
        NSWorkspace.shared.open(url)
        status = "Opened \(kind.rawValue) policy"
    }

    private func openStep(for target: PolicyExecutionTarget, progress: Int, fallbackMessage: String, fallbackShellLine: String) -> GeneratedStep {
        if target.shouldOpen, let url = target.url {
            return GeneratedStep(
                progress: progress,
                message: "Opening Jamf Self Service for \(target.kind.rawValue)",
                shellLine: "echo \"\(progress)% Opening Jamf Self Service for \(target.kind.rawValue)\"; open \"\(url)\"; sleep 10",
                policyKind: target.kind
            )
        }

        return GeneratedStep(
            progress: progress,
            message: fallbackMessage,
            shellLine: "echo \"\(progress)% \(fallbackMessage)\"; \(fallbackShellLine)",
            policyKind: nil
        )
    }

    private func waitForXcodeStep() -> GeneratedStep {
        GeneratedStep(
            progress: 15,
            message: "Waiting for /Applications/Xcode.app",
            shellLine: "echo \"15% Waiting for /Applications/Xcode.app\"; XCODE_APP=\"/Applications/Xcode.app\"; TIMEOUT_SECONDS=14400; SLEEP_SECONDS=15; ELAPSED=0; until [[ -d \"$XCODE_APP\" ]]; do sleep \"$SLEEP_SECONDS\"; ELAPSED=$((ELAPSED + SLEEP_SECONDS)); echo \"20% Still waiting for Xcode install... ${ELAPSED}s elapsed\"; if [[ \"$ELAPSED\" -ge \"$TIMEOUT_SECONDS\" ]]; then echo \"Timed out waiting for /Applications/Xcode.app\"; exit 1; fi; done; echo \"35% Found /Applications/Xcode.app\"",
            policyKind: nil
        )
    }

    private func skipStep(progress: Int, message: String) -> GeneratedStep {
        GeneratedStep(
            progress: progress,
            message: message,
            shellLine: "echo \"\(progress)% \(message)\"",
            policyKind: nil
        )
    }

    private func consumeOutput(_ text: String) {
        let lines = text
            .split(whereSeparator: \.isNewline)
            .map(String.init)
            .filter { !$0.isEmpty }
        for line in lines {
            logs.append(line)
            detectLicenseIssue(from: line)
            if let percent = parseProgress(from: line) {
                progress = Double(percent) / 100.0
                status = line
            }
        }
    }

    private func detectLicenseIssue(from line: String) {
        let lowercased = line.lowercased()
        let triggers = [
            "you have not agreed to the xcode and apple sdks license",
            "license requires admin privileges",
            "sudo xcodebuild -license accept",
            "press enter to display the license",
        ]
        guard triggers.contains(where: { lowercased.contains($0) }) else {
            return
        }
        showLicenseHelp = true
        lastLicenseOutput = line
        licenseHelpMessage = "Xcode needs its Apple SDK license accepted before development tools can run. Use the Jamf Xcode License policy from this app when possible. If Jamf is not available, copy the terminal command and run it as an administrator."
    }

    private func parseProgress(from line: String) -> Int? {
        let prefix = line.prefix { $0.isNumber }
        guard !prefix.isEmpty, line.dropFirst(prefix.count).first == "%", let value = Int(prefix) else {
            return nil
        }
        return min(max(value, 0), 100)
    }
}
