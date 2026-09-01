import AppKit
import Foundation
import SwiftUI

@MainActor
final class InstallerViewModel: ObservableObject {
    @Published var installedXcodes: [InstalledXcode] = []
    @Published var installMode: InstallMode
    @Published var xcodeInstallCommand: String
    @Published var commandLineToolsCommand: String
    @Published var simulatorRuntimeCommand: String
    @Published var xcodeUninstallCommand: String
    @Published var commandLineToolsUninstallCommand: String
    @Published var simulatorUninstallCommand: String
    @Published var allowBrewFallback: Bool
    @Published var xcodeFallbackCommand: String
    @Published var commandLineToolsFallbackCommand: String
    @Published var simulatorFallbackCommand: String
    @Published var selectedComponents: Set<InstallComponent>
    @Published var statusTitle = "Ready"
    @Published var statusDetail = "Choose a mode, select components, and start when ready."
    @Published var progressValue: Double?
    @Published var phase: InstallPhase = .idle
    @Published var logs: [InstallLog] = []
    @Published var isBusy = false
    @Published var searchText = ""
    @Published var queryText = ""
    @Published var queryResponse = QueryResponse(
        title: "Ask this app",
        body: "Ask about installed Xcode versions, update status, current status, selected components, fallback behavior, mode behavior, or recent activity."
    )
    @Published var isShowingInstallConfirmation = false
    @Published var isShowingUninstallConfirmation = false
    @Published var pendingFallbackApproval: PendingFallbackApproval?
    @Published var currentWorkflowKind: WorkflowKind?
    @Published var jamfPolicy: JamfPolicyConfiguration
    @Published var latestXcodeVersion: LatestXcodeVersion?
    @Published var isCheckingLatestVersion = false
    @Published var latestVersionErrorMessage: String?
    @Published var backgroundStatusMessage = "You can minimize or close the window while installs continue in the background. The current workflow state is also cached for restore after relaunch."
    @Published var restorableWorkflowMessage: String?
    @Published var clipboardStatusMessage: String?
    @Published var workflowDisplaySteps: [WorkflowDisplayStep] = []

    private let detector = XcodeDetector()
    private let latestVersionService = LatestXcodeVersionService()
    private let persistence = WorkflowStatePersistence()
    private let fileManager = FileManager.default
    private let shouldMirrorLogsToConsole: Bool
    private var installTask: Task<Void, Never>?
    private var refreshTask: Task<Void, Never>?
    private var monitoredSignature: Set<String>?
    private var fallbackApprovalContinuation: CheckedContinuation<Bool, Never>?
    private var resumeStepIndex: Int?
    private var isRestoringCache = false

    init() {
        let environment = ProcessInfo.processInfo.environment
        let defaultTrigger = environment["XCODE_JAMF_TRIGGER"] ?? "install-xcode"
        let defaultExecuteCommand = environment["XCODE_INSTALL_COMMAND"] ?? "/usr/local/bin/jamf policy -event \(defaultTrigger)"
        let consoleLogsEnabled = environment["XCODE_INSTALLER_CONSOLE_LOGS"].map { $0 != "0" } ?? true
        shouldMirrorLogsToConsole = consoleLogsEnabled
        installMode = environment["XCODE_INSTALLER_MODE"].map(InstallMode.init(defaultingToAppStore:)) ?? .dryRun
        xcodeInstallCommand = defaultExecuteCommand
        commandLineToolsCommand = environment["XCODE_CLI_COMMAND"] ?? #"/bin/bash -lc 'echo "20% Setting xcode-select for Command Line Tools"; /usr/bin/xcode-select -s "/Applications/Xcode.app/Contents/Developer"; echo "55% Accepting the Xcode license"; /usr/bin/xcodebuild -license accept; echo "100% Running xcodebuild -runFirstLaunch"; /usr/bin/xcodebuild -runFirstLaunch'"#
        simulatorRuntimeCommand = environment["XCODE_SIMULATOR_COMMAND"] ?? #"/bin/bash -lc 'echo "20% Setting xcode-select for Simulator Runtime"; /usr/bin/xcode-select -s "/Applications/Xcode.app/Contents/Developer"; echo "100% Downloading iOS simulator platform"; /usr/bin/xcodebuild -downloadPlatform iOS'"#
        xcodeUninstallCommand = environment["XCODE_XCODEAPP_UNINSTALL_COMMAND"] ?? #"/bin/bash -lc 'echo "15% Removing /Applications/Xcode.app"; /bin/rm -rf "/Applications/Xcode.app"; echo "100% Removed /Applications/Xcode.app"'"#
        commandLineToolsUninstallCommand = environment["XCODE_CLI_UNINSTALL_COMMAND"] ?? #"/bin/bash -lc 'echo "15% Removing /Library/Developer/CommandLineTools"; /bin/rm -rf "/Library/Developer/CommandLineTools"; echo "100% Removed /Library/Developer/CommandLineTools"'"#
        simulatorUninstallCommand = environment["XCODE_SIMULATOR_UNINSTALL_COMMAND"] ?? ""
        allowBrewFallback = false
        xcodeFallbackCommand = environment["XCODE_XCODEAPP_FALLBACK_COMMAND"] ?? ""
        commandLineToolsFallbackCommand = environment["XCODE_CLI_FALLBACK_COMMAND"] ?? ""
        simulatorFallbackCommand = environment["XCODE_SIMULATOR_FALLBACK_COMMAND"] ?? ""
        jamfPolicy = {
            var policy = JamfPolicyConfiguration.default
            policy.customTrigger = defaultTrigger
            policy.executeCommand = defaultExecuteCommand
            return policy
        }()
        selectedComponents = Set(InstallComponent.allCases)

        restoreCachedStateIfAvailable()
        refreshInstalledXcodes()
        Task { [weak self] in
            await self?.refreshLatestVersion()
        }
        refreshTask = Task { [weak self] in
            await self?.refreshLoop()
        }
    }

    deinit {
        installTask?.cancel()
        refreshTask?.cancel()
        fallbackApprovalContinuation?.resume(returning: false)
    }

    var canStartInstall: Bool {
        canRunWorkflow(kind: .install)
    }

    var canStartUninstall: Bool {
        canRunWorkflow(kind: .uninstall)
    }

    var canResumeCachedWorkflow: Bool {
        !isBusy && (resumeStepIndex != nil || (phase == .waitingForExternalInstall && monitoredSignature != nil))
    }

    var canSubmitQuery: Bool {
        !queryText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    var filteredInstalledXcodes: [InstalledXcode] {
        let term = normalizedSearchText
        guard !term.isEmpty else {
            return installedXcodes
        }
        return installedXcodes.filter {
            $0.name.localizedCaseInsensitiveContains(term)
                || $0.version.localizedCaseInsensitiveContains(term)
                || $0.build.localizedCaseInsensitiveContains(term)
                || $0.path.localizedCaseInsensitiveContains(term)
        }
    }

    var filteredLogs: [InstallLog] {
        let term = normalizedSearchText
        guard !term.isEmpty else {
            return logs
        }
        return logs.filter { $0.message.localizedCaseInsensitiveContains(term) }
    }

    var phaseLabel: String {
        switch phase {
        case .idle:
            return "Idle"
        case .preparing:
            return "Preparing"
        case .installing:
            return "Installing"
        case .waitingForExternalInstall:
            return "Waiting for App Store"
        case .succeeded:
            return "Complete"
        case .failed:
            return "Failed"
        }
    }

    var versionAssessment: VersionAssessment {
        VersionStatusEvaluator.assess(
            installed: installedXcodes,
            latest: latestXcodeVersion,
            isChecking: isCheckingLatestVersion
        )
    }

    var versionStatusText: String {
        versionAssessment.badgeText
    }

    var versionStatusSummary: String {
        if let latestVersionErrorMessage {
            return "\(versionAssessment.summary) Last check error: \(latestVersionErrorMessage)"
        }
        return versionAssessment.summary
    }

    var jamfPolicyExportSummary: String {
        [
            "Policy ID: \(jamfPolicy.normalizedPolicyId ?? "<set-policy-id>")",
            "Custom Trigger: \(jamfPolicy.customTrigger)",
            "Self Service Display Name: \(jamfPolicy.selfServiceDisplayName)",
            "Button Name Before Initiation: \(jamfPolicy.buttonNameBefore)",
            "Button Name After Initiation: \(jamfPolicy.buttonNameAfter)",
            "Description: \(jamfPolicy.description)",
            "Ensure Users View Description: \(jamfPolicy.forceDescription ? "Yes" : "No")",
            "Display Notification: \(jamfPolicy.displayNotification ? "Yes" : "No")",
            "Category: \(jamfPolicy.categoryName)",
            "Include Featured Category: \(jamfPolicy.includeFeaturedCategory ? "Yes" : "No")",
            "Include Device Compliance Category: \(jamfPolicy.includeDeviceComplianceCategory ? "Yes" : "No")",
            "Display in Developer Tools: \(jamfPolicy.displayInDeveloperTools ? "Yes" : "No")",
            "Show in Jamf Pro Dashboard: \(jamfPolicy.showInJamfProDashboard ? "Yes" : "No")",
            "Start Message: \(jamfPolicy.startMessage)",
            "Deferral Type: \(jamfPolicy.deferralType)",
            "Complete Message: \(jamfPolicy.completeMessage)",
            "Restart Message: \(jamfPolicy.restartMessage)",
            "Prefer Self Service For Xcode.app: \(jamfPolicy.preferSelfServiceForXcodeApp ? "Yes" : "No")",
            "Xcode License Policy ID: \(jamfPolicy.normalizedXcodeLicensePolicyId ?? "<optional-license-policy-id>")",
            "Prefer Self Service For Xcode License: \(jamfPolicy.preferSelfServiceForXcodeLicense ? "Yes" : "No")",
            "Execute Command: \(jamfPolicy.executeCommand)",
            "Installation URL: \(jamfPolicy.installationURL)",
            "Description URL: \(jamfPolicy.descriptionURL)",
            "Xcode License URL: \(jamfPolicy.xcodeLicenseInstallationURL)",
        ].joined(separator: "\n")
    }

    var jamfPolicyTemplates: [GeneratedJamfPolicyTemplate] {
        JamfPolicyTemplateGenerator.generate(
            base: jamfPolicy,
            xcodeInstallCommand: xcodeInstallCommand,
            commandLineToolsCommand: commandLineToolsCommand,
            simulatorRuntimeCommand: simulatorRuntimeCommand
        )
    }

    var uninstallPreviewItems: [UninstallPreviewItem] {
        selectedComponentsSorted.map { component in
            UninstallPreviewItem(
                component: component,
                paths: detectedUninstallPaths(for: component),
                command: uninstallCommand(for: component)
            )
        }
    }

    private var combinedLocalSetupComponents: [InstallComponent] {
        let selectedSetupComponents = selectedComponentsSorted.filter {
            $0 == .xcodeApp || $0 == .commandLineTools || $0 == .iosSimulator
        }
        return selectedSetupComponents.isEmpty ? [.xcodeApp, .commandLineTools, .iosSimulator] : selectedSetupComponents
    }

    var combinedLocalSetupSteps: [String] {
        combinedLocalSetupSteps(for: combinedLocalSetupComponents)
    }

    var combinedLocalSetupScript: String {
        combinedLocalSetupScript(for: combinedLocalSetupComponents)
    }

    private func combinedLocalSetupSteps(for components: [InstallComponent]) -> [String] {
        let firstStep = jamfPolicy.preferSelfServiceForXcodeApp && jamfPolicy.hasRealPolicyID
            ? "Open Jamf Self Service to the configured Xcode policy."
            : "Open the Mac App Store to the Xcode listing."
        let licenseStep = jamfPolicy.preferSelfServiceForXcodeLicense && jamfPolicy.hasRealXcodeLicensePolicyID
            ? "Open the configured Xcode License Self Service policy."
            : "Accept the Xcode license locally with xcodebuild."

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

    private func combinedLocalSetupScript(for components: [InstallComponent]) -> String {
        let handoffCommand: String
        if jamfPolicy.preferSelfServiceForXcodeApp, jamfPolicy.hasRealPolicyID {
            handoffCommand = "echo \"5% Opening Jamf Self Service for Xcode\"; open \"\(jamfPolicy.installationURL)\""
        } else {
            handoffCommand = "echo \"5% Opening the Mac App Store for Xcode\"; open \"macappstore://apps.apple.com/app/id497799835\" || open \"https://apps.apple.com/app/id497799835\""
        }

        let switchCommand = administratorCommand(
            progress: 45,
            detail: "Setting xcode-select to /Applications/Xcode.app/Contents/Developer",
            shellCommand: #"/usr/bin/xcode-select -s "/Applications/Xcode.app/Contents/Developer""#
        )

        let licenseCommand: String
        if jamfPolicy.preferSelfServiceForXcodeLicense, jamfPolicy.hasRealXcodeLicensePolicyID {
            licenseCommand = "echo \"55% Opening Jamf Self Service for Xcode License\"; open \"\(jamfPolicy.xcodeLicenseInstallationURL)\"; sleep 10"
        } else {
            licenseCommand = administratorCommand(
                progress: 55,
                detail: "Accepting the Xcode license",
                shellCommand: "/usr/bin/xcodebuild -license accept"
            )
        }

        let firstLaunchCommand = components.contains(.commandLineTools)
            ? administratorCommand(
                progress: 75,
                detail: "Running xcodebuild -runFirstLaunch",
                shellCommand: "/usr/bin/xcodebuild -runFirstLaunch"
            )
            : "echo \"75% Skipping Command Line Tools setup\""
        let simulatorCommand = components.contains(.iosSimulator)
            ? administratorCommand(
                progress: 90,
                detail: "Downloading iOS simulator platform",
                shellCommand: "/usr/bin/xcodebuild -downloadPlatform iOS"
            ) + "; echo \"95% Opening Simulator\"; open -a Simulator || true"
            : "echo \"90% Skipping iOS simulator runtime setup\""
        let summary = components.map(\.title).joined(separator: ", ")

        return #"/bin/bash -lc 'set -euo pipefail; XCODE_APP="/Applications/Xcode.app"; TIMEOUT_SECONDS=14400; SLEEP_SECONDS=15; ELAPSED=0; __HANDOFF__; echo "15% Waiting for /Applications/Xcode.app"; until [[ -d "$XCODE_APP" ]]; do sleep "$SLEEP_SECONDS"; ELAPSED=$((ELAPSED + SLEEP_SECONDS)); echo "20% Still waiting for Xcode install... ${ELAPSED}s elapsed"; if [[ "$ELAPSED" -ge "$TIMEOUT_SECONDS" ]]; then echo "Timed out waiting for /Applications/Xcode.app"; exit 1; fi; done; echo "35% Found /Applications/Xcode.app"; __SWITCH__; __LICENSE__; __FIRST_LAUNCH__; __SIMULATOR__; echo "100% Setup complete for __SUMMARY__"'"#
            .replacingOccurrences(of: "__HANDOFF__", with: handoffCommand)
            .replacingOccurrences(of: "__SWITCH__", with: switchCommand)
            .replacingOccurrences(of: "__LICENSE__", with: licenseCommand)
            .replacingOccurrences(of: "__FIRST_LAUNCH__", with: firstLaunchCommand)
            .replacingOccurrences(of: "__SIMULATOR__", with: simulatorCommand)
            .replacingOccurrences(of: "__SUMMARY__", with: summary)
    }

    private func administratorCommand(progress: Int, detail: String, shellCommand: String) -> String {
        let escaped = shellCommand
            .replacingOccurrences(of: "\\", with: "\\\\")
            .replacingOccurrences(of: "\"", with: "\\\"")
        return "echo \"\(progress)% \(detail)\"; /usr/bin/osascript -e 'do shell script \"\(escaped)\" with administrator privileges'"
    }

    var selectedComponentsSorted: [InstallComponent] {
        InstallComponent.allCases.filter(selectedComponents.contains)
    }

    func isSelected(_ component: InstallComponent) -> Bool {
        selectedComponents.contains(component)
    }

    func setSelected(_ component: InstallComponent, selected: Bool) {
        if selected {
            selectedComponents.insert(component)
        } else {
            selectedComponents.remove(component)
        }
        persistCurrentState()
    }

    func refreshInstalledXcodes() {
        let discovered = detector.discover()
        installedXcodes = discovered

        guard let monitoredSignature, signature(for: discovered) != monitoredSignature else {
            persistCurrentState()
            return
        }

        self.monitoredSignature = nil
        resumeStepIndex = nil
        currentWorkflowKind = nil
        restorableWorkflowMessage = nil
        phase = .succeeded
        isBusy = false
        progressValue = 1
        statusTitle = "Detected Xcode update"
        statusDetail = "A new or updated Xcode install was found in /Applications."
        appendLog("Detected a change in installed Xcode versions.")
        persistCurrentState()
    }

    func refreshVersionStatus() {
        Task { [weak self] in
            await self?.refreshLatestVersion()
        }
    }

    func resetState() {
        installTask?.cancel()
        monitoredSignature = nil
        resumeStepIndex = nil
        currentWorkflowKind = nil
        workflowDisplaySteps = []
        resolveFallbackApproval(false)
        isShowingUninstallConfirmation = false
        isBusy = false
        phase = .idle
        progressValue = nil
        statusTitle = "Ready"
        statusDetail = "Choose a mode, select components, and start when ready."
        logs.removeAll()
        queryText = ""
        queryResponse = QueryResponse(
            title: "Ask this app",
            body: "Ask about installed Xcode versions, update status, current status, selected components, fallback behavior, mode behavior, or recent activity."
        )
        restorableWorkflowMessage = nil
        persistence.clear()
        refreshInstalledXcodes()
    }

    func requestInstallConfirmation() {
        guard canStartInstall else {
            return
        }
        isShowingInstallConfirmation = true
    }

    func requestUninstallConfirmation() {
        guard canStartUninstall else {
            return
        }
        isShowingUninstallConfirmation = true
    }

    func approveFallback() {
        resolveFallbackApproval(true)
    }

    func declineFallback() {
        resolveFallbackApproval(false)
    }

    func submitQuery() {
        queryResponse = LocalQueryAssistant.respond(
            to: queryText,
            context: QueryContext(
                installMode: installMode,
                phase: phase,
                progressValue: progressValue,
                selectedComponents: selectedComponentsSorted,
                installedXcodes: installedXcodes,
                latestXcodeVersion: latestXcodeVersion,
                versionAssessment: versionAssessment,
                jamfPolicy: jamfPolicy,
                logs: logs,
                statusTitle: statusTitle,
                statusDetail: statusDetail,
                fallbackEnabled: allowBrewFallback
            )
        )
        appendLog("Answered local query: \(queryText)")
    }

    func persistConfigurationState() {
        persistCurrentState()
    }

    func copyToClipboard(_ value: String, label: String) {
        let pasteboard = NSPasteboard.general
        pasteboard.clearContents()
        pasteboard.setString(value, forType: .string)
        clipboardStatusMessage = "Copied \(label) to the clipboard."
        appendLog("Copied \(label) to the clipboard.")
    }

    func applyJamfPolicyCommandToXcodeInstall() {
        xcodeInstallCommand = jamfPolicy.executeCommand
        persistCurrentState()
    }

    func applyCombinedLocalSetupScript() {
        let targets = combinedLocalSetupComponents
        installMode = .customCommand
        selectedComponents = Set(targets)
        xcodeInstallCommand = combinedLocalSetupScript(for: targets)
        statusTitle = "One-script setup ready"
        statusDetail = "The Xcode install command now installs \(targets.map(\.title).joined(separator: ", ")) in order: launch Xcode, wait for it to appear, accept the license, then run the remaining selected setup steps."
        appendLog("Applied the one-script local setup command to \(targets.map(\.title).joined(separator: ", ")).")
        persistCurrentState()
    }

    func startInstall() {
        guard canStartInstall else {
            return
        }

        currentWorkflowKind = .install
        isShowingInstallConfirmation = false
        beginWorkflowRun(
            kind: .install,
            initialStatusDetail: "Building the selected install workflow.",
            startedMessage: "Starting \(installMode.rawValue) workflow for \(selectedComponentsSorted.map(\.title).joined(separator: ", "))."
        )
    }

    func startUninstall() {
        guard canStartUninstall else {
            return
        }

        currentWorkflowKind = .uninstall
        isShowingUninstallConfirmation = false
        beginWorkflowRun(
            kind: .uninstall,
            initialStatusDetail: "Building the selected uninstall workflow.",
            startedMessage: "Starting uninstall workflow for \(selectedComponentsSorted.map(\.title).joined(separator: ", "))."
        )
    }

    func resumeCachedWorkflow() {
        if phase == .waitingForExternalInstall, monitoredSignature != nil {
            isBusy = true
            restorableWorkflowMessage = nil
            statusTitle = "Resumed background watch"
            statusDetail = "Continuing to watch /Applications for the Xcode install to appear or update."
            appendLog("Resumed cached App Store monitoring state.")
            persistCurrentState()
            return
        }

        guard let startIndex = resumeStepIndex else {
            return
        }

        let kind = currentWorkflowKind ?? .install
        let steps = buildSteps(for: kind)
        syncWorkflowDisplayStepsForResume(kind: kind, startIndex: startIndex)
        guard steps.indices.contains(startIndex) else {
            statusTitle = "Resume unavailable"
            statusDetail = "The cached workflow no longer matches the selected components."
            restorableWorkflowMessage = nil
            resumeStepIndex = nil
            persistCurrentState()
            return
        }

        isBusy = true
        phase = .preparing
        restorableWorkflowMessage = nil
        appendLog("Resuming cached workflow from step \(startIndex + 1) of \(steps.count).")
        persistCurrentState()
        installTask = Task { [weak self] in
            await self?.runWorkflow(steps: steps, startingAt: startIndex, kind: kind)
        }
    }

    func clearCachedWorkflow() {
        resumeStepIndex = nil
        monitoredSignature = nil
        currentWorkflowKind = nil
        restorableWorkflowMessage = nil
        persistence.clear()
        appendLog("Cleared cached workflow state.")
    }

    private func canRunWorkflow(kind: WorkflowKind) -> Bool {
        if isBusy || selectedComponents.isEmpty {
            return false
        }

        return selectedComponentsSorted.allSatisfy { component in
            switch workflowAction(for: component, kind: kind) {
            case .dryRun, .appStore, .selfService:
                return true
            case let .shell(command):
                return !command.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            }
        }
    }

    private func beginWorkflowRun(kind: WorkflowKind, initialStatusDetail: String, startedMessage: String) {
        restorableWorkflowMessage = nil
        resolveFallbackApproval(false)
        installTask?.cancel()
        logs.removeAll()
        isBusy = true
        phase = .preparing
        progressValue = nil
        statusTitle = "Preparing"
        statusDetail = initialStatusDetail
        resumeStepIndex = 0
        workflowDisplaySteps = buildWorkflowDisplaySteps(for: kind)
        appendLog(startedMessage)

        if kind == .uninstall {
            for item in uninstallPreviewItems {
                if item.paths.isEmpty {
                    appendLog("\(item.component.title): no installed paths were detected automatically. Command: \(item.command)")
                } else {
                    for path in item.paths {
                        appendLog("\(item.component.title): will target \(path)")
                    }
                }
            }
        }

        if kind == .install && installMode == .appStore && selectedComponents.contains(.xcodeApp) {
            monitoredSignature = signature(for: installedXcodes)
        } else {
            monitoredSignature = nil
        }

        let steps = buildSteps(for: kind)
        persistCurrentState()
        installTask = Task { [weak self] in
            await self?.runWorkflow(steps: steps, startingAt: 0, kind: kind)
        }
    }

    private func buildSteps(for kind: WorkflowKind) -> [WorkflowStep] {
        if shouldUseCombinedLocalSetup(for: kind) {
            return [
                WorkflowStep(
                    component: .xcodeApp,
                    action: .shell(command: combinedLocalSetupScript(for: combinedLocalSetupComponents)),
                    fallbackCommand: normalizedFallbackCommand(for: .xcodeApp)
                )
            ]
        }

        return selectedComponentsSorted.map { component in
            WorkflowStep(
                component: component,
                action: workflowAction(for: component, kind: kind),
                fallbackCommand: kind == .install ? normalizedFallbackCommand(for: component) : nil
            )
        }
    }

    private func buildWorkflowDisplaySteps(for kind: WorkflowKind) -> [WorkflowDisplayStep] {
        if shouldUseCombinedLocalSetup(for: kind) {
            let combinedTitle = combinedLocalSetupComponents.map(\.title).joined(separator: " + ")
            return [
                WorkflowDisplayStep(
                    index: 0,
                    component: .xcodeApp,
                    title: "Install \(combinedTitle)",
                    detail: "Runs Xcode installation first, then follows with the dependent setup steps in one command.",
                    state: .pending
                )
            ]
        }

        return selectedComponentsSorted.enumerated().map { index, component in
            WorkflowDisplayStep(
                index: index,
                component: component,
                title: "\(kind.title) \(component.title)",
                detail: kind == .install ? component.description : "Prepare to remove \(component.title).",
                state: .pending
            )
        }
    }

    private func updateWorkflowDisplayStep(index: Int, state: WorkflowDisplayStepState? = nil, detail: String? = nil) {
        guard workflowDisplaySteps.indices.contains(index) else {
            return
        }
        if let state {
            workflowDisplaySteps[index].state = state
        }
        if let detail {
            workflowDisplaySteps[index].detail = detail
        }
    }

    private func shouldUseCombinedLocalSetup(for kind: WorkflowKind) -> Bool {
        guard kind == .install else {
            return false
        }
        guard installMode != .dryRun else {
            return false
        }
        guard selectedComponents.contains(.xcodeApp) else {
            return false
        }
        guard selectedComponents.contains(.commandLineTools) || selectedComponents.contains(.iosSimulator) else {
            return false
        }
        return installedXcodes.isEmpty
    }

    private func syncWorkflowDisplayStepsForResume(kind: WorkflowKind, startIndex: Int) {
        workflowDisplaySteps = buildWorkflowDisplaySteps(for: kind)
        for index in workflowDisplaySteps.indices where index < startIndex {
            workflowDisplaySteps[index].state = .completed
        }
        if workflowDisplaySteps.indices.contains(startIndex) {
            workflowDisplaySteps[startIndex].state = .active
            workflowDisplaySteps[startIndex].detail = "Resuming from the last saved step."
        }
    }

    private func workflowAction(for component: InstallComponent, kind: WorkflowKind) -> WorkflowStep.Action {
        switch kind {
        case .install:
            switch installMode {
            case .dryRun:
                return .dryRun
            case .appStore:
                if component == .xcodeApp {
                    if jamfPolicy.preferSelfServiceForXcodeApp, jamfPolicy.hasRealPolicyID {
                        return .selfService(url: jamfPolicy.installationURL)
                    }
                    return .appStore
                }
                return .shell(command: primaryCommand(for: component))
            case .customCommand:
                return .shell(command: primaryCommand(for: component))
            }
        case .uninstall:
            if installMode == .dryRun {
                return .dryRun
            }
            return .shell(command: uninstallCommand(for: component))
        }
    }

    private func primaryCommand(for component: InstallComponent) -> String {
        switch component {
        case .xcodeApp:
            return xcodeInstallCommand
        case .commandLineTools:
            return commandLineToolsCommand
        case .iosSimulator:
            return simulatorRuntimeCommand
        }
    }

    private func uninstallCommand(for component: InstallComponent) -> String {
        switch component {
        case .xcodeApp:
            return xcodeUninstallCommand
        case .commandLineTools:
            return commandLineToolsUninstallCommand
        case .iosSimulator:
            return simulatorUninstallCommand
        }
    }

    private func detectedUninstallPaths(for component: InstallComponent) -> [String] {
        switch component {
        case .xcodeApp:
            return installedXcodes.map(\.path)
        case .commandLineTools:
            let path = "/Library/Developer/CommandLineTools"
            return fileManager.fileExists(atPath: path) ? [path] : []
        case .iosSimulator:
            let candidatePaths = [
                "/Library/Developer/CoreSimulator/Profiles/Runtimes",
                fileManager.homeDirectoryForCurrentUser
                    .appendingPathComponent("Library/Developer/CoreSimulator/Profiles/Runtimes", isDirectory: true)
                    .path,
            ]

            return candidatePaths.flatMap { path -> [String] in
                guard let contents = try? fileManager.contentsOfDirectory(atPath: path) else {
                    return []
                }
                return contents
                    .filter { $0.hasSuffix(".simruntime") }
                    .map { path + "/" + $0 }
            }
        }
    }

    private func normalizedFallbackCommand(for component: InstallComponent) -> String? {
        let command: String
        switch component {
        case .xcodeApp:
            command = xcodeFallbackCommand
        case .commandLineTools:
            command = commandLineToolsFallbackCommand
        case .iosSimulator:
            command = simulatorFallbackCommand
        }

        let trimmed = command.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }

    private func runWorkflow(steps: [WorkflowStep], startingAt startIndex: Int, kind: WorkflowKind) async {
        guard !steps.isEmpty else {
            phase = .failed
            isBusy = false
            statusTitle = "No workflow steps"
            statusDetail = "Select at least one component before starting the workflow."
            persistCurrentState()
            return
        }

        for index in startIndex..<steps.count {
            if Task.isCancelled {
                persistCurrentState()
                return
            }

            let step = steps[index]
            resumeStepIndex = index
            let stepPrefix = "Step \(index + 1) of \(steps.count): \(step.component.title)"
            updateWorkflowDisplayStep(index: index, state: .active, detail: stepPrefix)
            appendLog(stepPrefix)
            persistCurrentState()

            do {
                try await run(step: step, index: index, total: steps.count, kind: kind)
            } catch {
                appendLog("Primary step failed for \(step.component.title): \(error.localizedDescription)")

                if allowBrewFallback, let fallbackCommand = step.fallbackCommand {
                    let approved = await requestFallbackApproval(
                        component: step.component,
                        command: fallbackCommand,
                        reason: error.localizedDescription
                    )

                    guard approved else {
                        updateWorkflowDisplayStep(index: index, state: .failed, detail: "Fallback was declined.")
                        failWorkflow(detail: "Fallback was declined for \(step.component.title).")
                        return
                    }

                    appendLog("Admin approved Homebrew fallback for \(step.component.title).")

                    do {
                        try await run(
                            step: WorkflowStep(
                                component: step.component,
                                action: .shell(command: fallbackCommand),
                                fallbackCommand: nil
                            ),
                            index: index,
                            total: steps.count,
                            kind: kind,
                            titleOverride: "Homebrew fallback for \(step.component.title)"
                        )
                    } catch {
                        failWorkflow(detail: "Fallback failed for \(step.component.title): \(error.localizedDescription)")
                        return
                    }
                } else {
                    failWorkflow(detail: "\(kind.title) failed for \(step.component.title): \(error.localizedDescription)")
                    return
                }
            }

            updateWorkflowDisplayStep(index: index, state: .completed, detail: "Step completed successfully.")
            refreshInstalledXcodes()
            if index + 1 < steps.count {
                resumeStepIndex = index + 1
            }
            persistCurrentState()
        }

        if kind == .install && installMode == .appStore && selectedComponents.contains(.xcodeApp) {
            phase = .waitingForExternalInstall
            isBusy = true
            progressValue = steps.count == 1 ? nil : progressValue
            statusTitle = "Waiting for App Store installation"
            statusDetail = "Complete the Xcode install in the App Store. This window will refresh automatically when /Applications changes."
            restorableWorkflowMessage = "This app can stay open in the background while it watches for the App Store install. If you reopen later, the last known waiting state will be restored from cache."
            appendLog("Watching /Applications for a new or updated Xcode.app.")
        } else {
            phase = .succeeded
            isBusy = false
            progressValue = 1
            statusTitle = "\(kind.title) workflow finished"
            statusDetail = "All selected components completed successfully."
            resumeStepIndex = nil
            currentWorkflowKind = nil
            restorableWorkflowMessage = nil
        }
        persistCurrentState()
    }

    private func run(step: WorkflowStep, index: Int, total: Int, kind: WorkflowKind, titleOverride: String? = nil) async throws {
        let installer: InstallerBackend
        let title = titleOverride ?? "\(kind.gerund) \(step.component.title)"

        switch step.action {
        case .dryRun:
            installer = DryRunInstaller(component: step.component, kind: kind)
        case .appStore:
            installer = AppStoreInstaller()
        case let .selfService(url):
            installer = SelfServiceInstaller(url: url)
        case let .shell(command):
            installer = ShellCommandInstaller(title: title, command: command)
        }

        for try await event in installer.run() {
            apply(event, index: index, total: total, component: step.component)
        }
    }

    private func apply(_ event: InstallerEvent, index: Int, total: Int, component: InstallComponent) {
        let totalCount = Double(max(total, 1))
        let stepOffset = Double(index) / totalCount
        let stepScale = 1 / totalCount

        let workflowKind = currentWorkflowKind ?? .install

        switch event {
        case let .status(title, detail):
            if phase == .preparing || phase == .idle {
                phase = .installing
            }
            statusTitle = title
            statusDetail = detail
            updateWorkflowDisplayStep(index: index, state: .active, detail: detail)
            appendLog("\(component.title): \(detail)")
        case let .progress(value, detail):
            phase = .installing
            let overallProgress = min(max(stepOffset + (value * stepScale), 0), 1)
            progressValue = overallProgress
            statusTitle = "\(workflowKind.gerund) \(component.title)"
            statusDetail = detail
            updateWorkflowDisplayStep(index: index, state: .active, detail: detail)
            appendLog("\(component.title): \(detail)")
            mirrorConsole("[progress] \(overallProgress.formatted(.percent.precision(.fractionLength(0)))) \(component.title): \(detail)")
        case let .completed(detail):
            progressValue = min(max(stepOffset + stepScale, 0), 1)
            statusTitle = "\(workflowKind.pastTense) \(component.title)"
            statusDetail = detail
            updateWorkflowDisplayStep(index: index, state: .completed, detail: detail)
            appendLog("\(component.title): \(detail)")
        }
        persistCurrentState()
    }

    private func requestFallbackApproval(component: InstallComponent, command: String, reason: String) async -> Bool {
        await withCheckedContinuation { continuation in
            pendingFallbackApproval = PendingFallbackApproval(component: component, command: command, reason: reason)
            fallbackApprovalContinuation = continuation
        }
    }

    private func resolveFallbackApproval(_ approved: Bool) {
        guard let continuation = fallbackApprovalContinuation else {
            pendingFallbackApproval = nil
            return
        }

        fallbackApprovalContinuation = nil
        pendingFallbackApproval = nil
        continuation.resume(returning: approved)
        persistCurrentState()
    }

    private func failWorkflow(detail: String) {
        let workflowKind = currentWorkflowKind ?? .install
        if let failedIndex = workflowDisplaySteps.firstIndex(where: { $0.state == .active }) {
            updateWorkflowDisplayStep(index: failedIndex, state: .failed, detail: detail)
        }
        monitoredSignature = nil
        resolveFallbackApproval(false)
        phase = .failed
        isBusy = false
        progressValue = nil
        statusTitle = "\(workflowKind.title) failed"
        statusDetail = detail
        restorableWorkflowMessage = "The last workflow was cached. You can resume from the last saved step after fixing the issue or changing commands."
        appendLog(detail)
        persistCurrentState()
    }

    private func refreshLatestVersion() async {
        isCheckingLatestVersion = true
        latestVersionErrorMessage = nil
        persistCurrentState()
        do {
            let latest = try await latestVersionService.fetchLatestVersion()
            latestXcodeVersion = latest
            appendLog("Latest known Xcode version is \(latest.version).")
        } catch {
            latestVersionErrorMessage = error.localizedDescription
            appendLog("Could not fetch latest Xcode version: \(error.localizedDescription)")
        }
        isCheckingLatestVersion = false
        persistCurrentState()
    }

    private func refreshLoop() async {
        while !Task.isCancelled {
            refreshInstalledXcodes()
            try? await Task.sleep(for: .seconds(5))
        }
    }

    private func restoreCachedStateIfAvailable() {
        guard let cached = persistence.load() else {
            return
        }

        isRestoringCache = true
        installMode = cached.installMode
        xcodeInstallCommand = cached.xcodeInstallCommand
        commandLineToolsCommand = cached.commandLineToolsCommand
        simulatorRuntimeCommand = cached.simulatorRuntimeCommand
        xcodeUninstallCommand = cached.xcodeUninstallCommand
        commandLineToolsUninstallCommand = cached.commandLineToolsUninstallCommand
        simulatorUninstallCommand = cached.simulatorUninstallCommand
        allowBrewFallback = cached.allowBrewFallback
        xcodeFallbackCommand = cached.xcodeFallbackCommand
        commandLineToolsFallbackCommand = cached.commandLineToolsFallbackCommand
        simulatorFallbackCommand = cached.simulatorFallbackCommand
        jamfPolicy = cached.jamfPolicy
        selectedComponents = Set(cached.selectedComponents)
        statusTitle = cached.statusTitle
        statusDetail = cached.statusDetail
        progressValue = cached.progressValue
        phase = cached.phase
        logs = cached.logs
        latestXcodeVersion = cached.latestXcodeVersion
        latestVersionErrorMessage = cached.latestVersionErrorMessage
        monitoredSignature = cached.monitoredSignature.map(Set.init)
        resumeStepIndex = cached.resumeStepIndex
        currentWorkflowKind = cached.currentWorkflowKind

        let recovery = WorkflowRecoveryPlanner.plan(from: cached)
        restorableWorkflowMessage = recovery.message
        if recovery.shouldResumeMonitoring {
            isBusy = true
            statusTitle = "Restored background watch"
            statusDetail = "Recovered the cached waiting state. Leave the app running in the background to continue watching /Applications for an updated Xcode install."
        } else {
            isBusy = false
        }

        backgroundStatusMessage = "This workflow was last cached at \(Self.relativeFormatter.localizedString(for: cached.savedAt, relativeTo: Date())). You can minimize the app and reopen it later to restore the last known state."
        isRestoringCache = false
    }

    private func persistCurrentState() {
        guard !isRestoringCache else {
            return
        }

        let state = CachedWorkflowState(
            installMode: installMode,
            xcodeInstallCommand: xcodeInstallCommand,
            commandLineToolsCommand: commandLineToolsCommand,
            simulatorRuntimeCommand: simulatorRuntimeCommand,
            xcodeUninstallCommand: xcodeUninstallCommand,
            commandLineToolsUninstallCommand: commandLineToolsUninstallCommand,
            simulatorUninstallCommand: simulatorUninstallCommand,
            allowBrewFallback: allowBrewFallback,
            xcodeFallbackCommand: xcodeFallbackCommand,
            commandLineToolsFallbackCommand: commandLineToolsFallbackCommand,
            simulatorFallbackCommand: simulatorFallbackCommand,
            jamfPolicy: jamfPolicy,
            selectedComponents: selectedComponentsSorted,
            statusTitle: statusTitle,
            statusDetail: statusDetail,
            progressValue: progressValue,
            phase: phase,
            currentWorkflowKind: currentWorkflowKind,
            logs: Array(logs.suffix(200)),
            latestXcodeVersion: latestXcodeVersion,
            latestVersionErrorMessage: latestVersionErrorMessage,
            monitoredSignature: monitoredSignature.map(Array.init),
            resumeStepIndex: resumeStepIndex,
            savedAt: Date()
        )
        persistence.save(state)
    }

    private var normalizedSearchText: String {
        searchText.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private func appendLog(_ message: String) {
        logs.append(InstallLog(timestamp: Date(), message: message))
        mirrorConsole("[log] \(message)")
    }

    private func mirrorConsole(_ message: String) {
        guard shouldMirrorLogsToConsole,
              let data = "\(message)\n".data(using: .utf8) else {
            return
        }
        FileHandle.standardOutput.write(data)
    }

    private func signature(for installs: [InstalledXcode]) -> Set<String> {
        Set(installs.map(\.signature))
    }

    private static let relativeFormatter: RelativeDateTimeFormatter = {
        let formatter = RelativeDateTimeFormatter()
        formatter.unitsStyle = .full
        return formatter
    }()
}
