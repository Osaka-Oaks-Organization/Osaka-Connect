import Foundation

struct CachedWorkflowState: Codable, Equatable {
    let installMode: InstallMode
    let xcodeInstallCommand: String
    let commandLineToolsCommand: String
    let simulatorRuntimeCommand: String
    let xcodeUninstallCommand: String
    let commandLineToolsUninstallCommand: String
    let simulatorUninstallCommand: String
    let allowBrewFallback: Bool
    let xcodeFallbackCommand: String
    let commandLineToolsFallbackCommand: String
    let simulatorFallbackCommand: String
    let jamfPolicy: JamfPolicyConfiguration
    let selectedComponents: [InstallComponent]
    let statusTitle: String
    let statusDetail: String
    let progressValue: Double?
    let phase: InstallPhase
    let currentWorkflowKind: WorkflowKind?
    let logs: [InstallLog]
    let latestXcodeVersion: LatestXcodeVersion?
    let latestVersionErrorMessage: String?
    let monitoredSignature: [String]?
    let resumeStepIndex: Int?
    let savedAt: Date
}

struct WorkflowRecovery {
    let resumeStepIndex: Int?
    let message: String?
    let shouldResumeMonitoring: Bool

    var canResume: Bool {
        resumeStepIndex != nil || shouldResumeMonitoring
    }
}

enum WorkflowRecoveryPlanner {
    static func plan(from state: CachedWorkflowState) -> WorkflowRecovery {
        let componentTitles = state.selectedComponents.map(\.title).joined(separator: ", ")
        let workflowTitle = state.currentWorkflowKind?.title.lowercased() ?? "workflow"

        if state.phase == .waitingForExternalInstall, state.monitoredSignature?.isEmpty == false {
            return WorkflowRecovery(
                resumeStepIndex: nil,
                message: "Restored cached workflow for \(componentTitles). Continue running in the background while the app watches for the Xcode install to appear in /Applications.",
                shouldResumeMonitoring: true
            )
        }

        if let resumeStepIndex = state.resumeStepIndex,
           state.phase == .installing || state.phase == .preparing || state.phase == .failed {
            return WorkflowRecovery(
                resumeStepIndex: resumeStepIndex,
                message: "Restored cached \(workflowTitle) for \(componentTitles). Resume to continue from the last saved step.",
                shouldResumeMonitoring: false
            )
        }

        return WorkflowRecovery(
            resumeStepIndex: nil,
            message: nil,
            shouldResumeMonitoring: false
        )
    }
}

struct WorkflowStatePersistence {
    private let fileManager: FileManager
    private let cacheURL: URL

    init(fileManager: FileManager = .default, baseURL: URL? = nil) {
        self.fileManager = fileManager
        let rootURL = baseURL ?? fileManager.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        cacheURL = rootURL
            .appendingPathComponent("XcodeInstaller", isDirectory: true)
            .appendingPathComponent("workflow-state.json", isDirectory: false)
    }

    func load() -> CachedWorkflowState? {
        guard let data = try? Data(contentsOf: cacheURL) else {
            return nil
        }
        return try? JSONDecoder().decode(CachedWorkflowState.self, from: data)
    }

    func save(_ state: CachedWorkflowState) {
        let directory = cacheURL.deletingLastPathComponent()
        try? fileManager.createDirectory(at: directory, withIntermediateDirectories: true)
        guard let data = try? JSONEncoder().encode(state) else {
            return
        }
        try? data.write(to: cacheURL, options: .atomic)
    }

    func clear() {
        try? fileManager.removeItem(at: cacheURL)
    }
}
