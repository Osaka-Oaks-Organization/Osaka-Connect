import Foundation
import Testing
@testable import xcode

@Test func extractsProgressFromPercentOutput() async throws {
    #expect(ProgressParser.extractProgress(from: "Downloading... 42% complete") == 0.42)
    #expect(ProgressParser.extractProgress(from: "Done 100%") == 1)
}

@Test func ignoresLinesWithoutPercentages() async throws {
    #expect(ProgressParser.extractProgress(from: "Installing Xcode.app") == nil)
}

@Test func mapsInstallModeFromEnvironmentValues() async throws {
    #expect(InstallMode(defaultingToAppStore: "dry-run") == .dryRun)
    #expect(InstallMode(defaultingToAppStore: "jamf") == .customCommand)
    #expect(InstallMode(defaultingToAppStore: nil) == .appStore)
}

@Test func identifiesCandidateXcodeApps() async throws {
    #expect(XcodeDetector.isCandidateApp(URL(fileURLWithPath: "/Applications/Xcode.app")))
    #expect(XcodeDetector.isCandidateApp(URL(fileURLWithPath: "/Applications/Xcode-beta.app")))
    #expect(!XcodeDetector.isCandidateApp(URL(fileURLWithPath: "/Applications/Safari.app")))
}

@Test func jamfPolicyGeneratesPlaceholderURLsWithoutRealID() async throws {
    let policy = JamfPolicyConfiguration.default
    #expect(policy.installationURL.contains("id=-1"))
    #expect(policy.descriptionURL.contains("action=view"))
    #expect(!policy.hasRealPolicyID)
}

@Test func jamfPolicyGeneratesURLsWithRealID() async throws {
    var policy = JamfPolicyConfiguration.default
    policy.policyId = "123"
    #expect(policy.installationURL == "jamfselfservice://content?entity=policy&id=123&action=execute")
    #expect(policy.descriptionURL == "jamfselfservice://content?entity=policy&id=123&action=view")
    #expect(policy.hasRealPolicyID)
}

@Test func jamfTemplateGeneratorBuildsThreeTemplates() async throws {
    let templates = JamfPolicyTemplateGenerator.generate(
        base: .default,
        xcodeInstallCommand: "/usr/local/bin/jamf policy -event install-xcode",
        commandLineToolsCommand: "/usr/bin/xcodebuild -runFirstLaunch",
        simulatorRuntimeCommand: "/usr/bin/xcodebuild -downloadPlatform iOS"
    )

    #expect(templates.count == 3)
    #expect(templates[0].summary.contains("Display Name: Xcode"))
    #expect(templates[1].summary.contains("Command Line Tools"))
    #expect(templates[2].summary.contains("ios-simulator"))
}

@Test func versionAssessmentDetectsUpdateAvailable() async throws {
    let installed = [InstalledXcode(name: "Xcode", version: "26.5", build: "17F42", path: "/Applications/Xcode.app")]
    let latest = LatestXcodeVersion(name: "Xcode", version: "26.6", fetchedAt: Date())

    let assessment = VersionStatusEvaluator.assess(installed: installed, latest: latest, isChecking: false)
    #expect(assessment == .updateAvailable(local: "26.5", latest: "26.6"))
}

@Test func versionAssessmentDetectsUpToDate() async throws {
    let installed = [InstalledXcode(name: "Xcode", version: "26.6", build: "17F99", path: "/Applications/Xcode.app")]
    let latest = LatestXcodeVersion(name: "Xcode", version: "26.6", fetchedAt: Date())

    let assessment = VersionStatusEvaluator.assess(installed: installed, latest: latest, isChecking: false)
    #expect(assessment == .upToDate(local: "26.6", latest: "26.6"))
}

@Test func cachedWorkflowStateRoundTrips() async throws {
    let savedAt = Date()
    var policy = JamfPolicyConfiguration.default
    policy.policyId = "123"

    let state = CachedWorkflowState(
        installMode: .customCommand,
        xcodeInstallCommand: "install-xcode",
        commandLineToolsCommand: "install-cli",
        simulatorRuntimeCommand: "install-sim",
        xcodeUninstallCommand: "uninstall-xcode",
        commandLineToolsUninstallCommand: "uninstall-cli",
        simulatorUninstallCommand: "uninstall-sim",
        allowBrewFallback: true,
        xcodeFallbackCommand: "brew install xcode-backup",
        commandLineToolsFallbackCommand: "brew install cli-backup",
        simulatorFallbackCommand: "brew install sim-backup",
        jamfPolicy: policy,
        selectedComponents: [.xcodeApp, .commandLineTools],
        statusTitle: "Installing",
        statusDetail: "Step 1",
        progressValue: 0.4,
        phase: .installing,
        currentWorkflowKind: .install,
        logs: [InstallLog(timestamp: savedAt, message: "Started")],
        latestXcodeVersion: LatestXcodeVersion(name: "Xcode", version: "26.6", fetchedAt: savedAt),
        latestVersionErrorMessage: nil,
        monitoredSignature: ["/Applications/Xcode.app#26.5#17F42"],
        resumeStepIndex: 1,
        savedAt: savedAt
    )

    let data = try JSONEncoder().encode(state)
    let decoded = try JSONDecoder().decode(CachedWorkflowState.self, from: data)
    #expect(decoded == state)
}

@Test func workflowRecoveryPlannerCreatesResumeMessage() async throws {
    let state = CachedWorkflowState(
        installMode: .customCommand,
        xcodeInstallCommand: "install-xcode",
        commandLineToolsCommand: "install-cli",
        simulatorRuntimeCommand: "install-sim",
        xcodeUninstallCommand: "uninstall-xcode",
        commandLineToolsUninstallCommand: "uninstall-cli",
        simulatorUninstallCommand: "uninstall-sim",
        allowBrewFallback: false,
        xcodeFallbackCommand: "",
        commandLineToolsFallbackCommand: "",
        simulatorFallbackCommand: "",
        jamfPolicy: .default,
        selectedComponents: [.xcodeApp, .commandLineTools],
        statusTitle: "Failed",
        statusDetail: "Step failed",
        progressValue: 0.5,
        phase: .failed,
        currentWorkflowKind: .uninstall,
        logs: [],
        latestXcodeVersion: nil,
        latestVersionErrorMessage: nil,
        monitoredSignature: nil,
        resumeStepIndex: 1,
        savedAt: Date()
    )

    let recovery = WorkflowRecoveryPlanner.plan(from: state)
    #expect(recovery.resumeStepIndex == 1)
    #expect(recovery.canResume)
    #expect(recovery.message?.contains("Resume") == true)
}

@Test func localQueryAssistantDescribesInstalledVersions() async throws {
    let context = QueryContext(
        installMode: .dryRun,
        phase: .idle,
        progressValue: nil,
        selectedComponents: [.xcodeApp],
        installedXcodes: [InstalledXcode(name: "Xcode", version: "26.0", build: "17A123", path: "/Applications/Xcode.app")],
        latestXcodeVersion: LatestXcodeVersion(name: "Xcode", version: "26.6", fetchedAt: Date()),
        versionAssessment: .updateAvailable(local: "26.0", latest: "26.6"),
        jamfPolicy: .default,
        logs: [],
        statusTitle: "Ready",
        statusDetail: "Waiting",
        fallbackEnabled: false
    )

    let response = LocalQueryAssistant.respond(to: "what is installed", context: context)
    #expect(response.title == "Installed Xcode versions")
    #expect(response.body.contains("version 26.0"))
}

@Test func localQueryAssistantDescribesVersionStatus() async throws {
    let context = QueryContext(
        installMode: .dryRun,
        phase: .idle,
        progressValue: nil,
        selectedComponents: [.xcodeApp],
        installedXcodes: [InstalledXcode(name: "Xcode", version: "26.5", build: "17F42", path: "/Applications/Xcode.app")],
        latestXcodeVersion: LatestXcodeVersion(name: "Xcode", version: "26.6", fetchedAt: Date()),
        versionAssessment: .updateAvailable(local: "26.5", latest: "26.6"),
        jamfPolicy: .default,
        logs: [],
        statusTitle: "Ready",
        statusDetail: "Waiting",
        fallbackEnabled: false
    )

    let response = LocalQueryAssistant.respond(to: "is Xcode up to date", context: context)
    #expect(response.title == "Version status")
    #expect(response.body.contains("26.5"))
    #expect(response.body.contains("26.6"))
}

@Test func localQueryAssistantDescribesJamfPolicyURLs() async throws {
    var policy = JamfPolicyConfiguration.default
    policy.policyId = "321"

    let context = QueryContext(
        installMode: .customCommand,
        phase: .idle,
        progressValue: nil,
        selectedComponents: [.xcodeApp],
        installedXcodes: [],
        latestXcodeVersion: nil,
        versionAssessment: .unknown(local: "26.5", latest: nil),
        jamfPolicy: policy,
        logs: [],
        statusTitle: "Ready",
        statusDetail: "Waiting",
        fallbackEnabled: false
    )

    let response = LocalQueryAssistant.respond(to: "show policy url", context: context)
    #expect(response.title == "Jamf policy")
    #expect(response.body.contains("id=321"))
    #expect(response.body.contains("action=execute"))
}

@Test func localQueryAssistantDescribesStatus() async throws {
    let context = QueryContext(
        installMode: .customCommand,
        phase: .installing,
        progressValue: 0.42,
        selectedComponents: [.commandLineTools, .iosSimulator],
        installedXcodes: [],
        latestXcodeVersion: nil,
        versionAssessment: .checking(local: nil),
        jamfPolicy: .default,
        logs: [],
        statusTitle: "Installing",
        statusDetail: "Downloading payload",
        fallbackEnabled: true
    )

    let response = LocalQueryAssistant.respond(to: "current status", context: context)
    #expect(response.title == "Current status")
    #expect(response.body.contains("42%"))
    #expect(response.body.contains("Downloading payload"))
}

@Test func localQueryAssistantDescribesFallbackBehavior() async throws {
    let context = QueryContext(
        installMode: .customCommand,
        phase: .idle,
        progressValue: nil,
        selectedComponents: [.xcodeApp, .commandLineTools],
        installedXcodes: [],
        latestXcodeVersion: nil,
        versionAssessment: .unknown(local: "26.5", latest: nil),
        jamfPolicy: .default,
        logs: [],
        statusTitle: "Ready",
        statusDetail: "Waiting",
        fallbackEnabled: true
    )

    let response = LocalQueryAssistant.respond(to: "describe fallback behavior", context: context)
    #expect(response.title == "Fallback behavior")
    #expect(response.body.contains("admin approval"))
}

@Test func localQueryAssistantDescribesSelectedComponents() async throws {
    let context = QueryContext(
        installMode: .dryRun,
        phase: .idle,
        progressValue: nil,
        selectedComponents: [.commandLineTools, .iosSimulator],
        installedXcodes: [],
        latestXcodeVersion: nil,
        versionAssessment: .unknown(local: "26.5", latest: nil),
        jamfPolicy: .default,
        logs: [],
        statusTitle: "Ready",
        statusDetail: "Waiting",
        fallbackEnabled: false
    )

    let response = LocalQueryAssistant.respond(to: "which components are selected", context: context)
    #expect(response.title == "Selected components")
    #expect(response.body.contains("Command Line Tools"))
    #expect(response.body.contains("iOS Simulator Runtime"))
}

@Test func privilegedShellWrapsCommandsForAdministratorPrompt() async throws {
    let command = PrivilegedShell.command("/usr/bin/xcodebuild -license accept")
    #expect(command.contains("/usr/bin/osascript"))
    #expect(command.contains("<<'APPLESCRIPT'"))
    #expect(command.contains("with administrator privileges"))
    #expect(command.contains("xcodebuild -license accept"))
    try assertValidZsh(command)
}

@Test func privilegedShellEscapesQuotedPaths() async throws {
    let command = PrivilegedShell.command(#"/usr/bin/xcode-select -s "/Applications/Xcode.app/Contents/Developer""#)
    #expect(command.contains(#"\"/Applications/Xcode.app/Contents/Developer\""#))
    try assertValidZsh(command)
}

@Test func defaultCommandLineToolsCommandRequestsAdministratorPrivileges() async throws {
    #expect(DefaultInstallCommands.commandLineTools.contains("with administrator privileges"))
    #expect(DefaultInstallCommands.commandLineTools.contains("xcodebuild -license accept"))
    #expect(!DefaultInstallCommands.commandLineTools.contains("/bin/bash -lc"))
    try assertValidZsh(DefaultInstallCommands.commandLineTools)
}

@Test func combinedLocalSetupScriptRequestsAdminWithoutBrokenBashQuoting() async throws {
    let script = CombinedLocalSetupBuilder.script(
        components: [.xcodeApp, .commandLineTools, .iosSimulator],
        jamfPolicy: .default
    )

    #expect(!script.contains("/bin/bash -lc"))
    #expect(script.contains("<<'APPLESCRIPT'"))
    #expect(script.contains("with administrator privileges"))
    #expect(script.contains("xcodebuild -license accept"))
    #expect(script.contains("xcode-select"))
    #expect(script.contains("xcodebuild -downloadPlatform iOS"))
    try assertValidZsh(script)
}

@Test func combinedLocalSetupScriptUsesSelfServiceWhenPolicyIDIsReal() async throws {
    var policy = JamfPolicyConfiguration.default
    policy.policyId = "123"
    policy.preferSelfServiceForXcodeApp = true

    let script = CombinedLocalSetupBuilder.script(components: [.xcodeApp], jamfPolicy: policy)
    #expect(script.contains("jamfselfservice://content?entity=policy&id=123"))
    try assertValidZsh(script)
}

private func assertValidZsh(_ script: String) throws {
    let process = Process()
    process.executableURL = URL(fileURLWithPath: "/bin/zsh")
    process.arguments = ["-n", "-c", script]
    let pipe = Pipe()
    process.standardError = pipe
    try process.run()
    process.waitUntilExit()
    let stderr = String(data: pipe.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8) ?? ""
    #expect(process.terminationStatus == 0, "zsh rejected script: \(stderr)\n\(script)")
}
