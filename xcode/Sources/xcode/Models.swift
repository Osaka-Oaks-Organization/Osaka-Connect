import Foundation

enum InstallMode: String, CaseIterable, Identifiable, Codable {
    case dryRun = "Dry Run"
    case appStore = "App Store Handoff"
    case customCommand = "Jamf / Custom Command"

    var id: String { rawValue }

    init(defaultingToAppStore value: String?) {
        switch value?.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() {
        case "dry-run", "dryrun", "dry":
            self = .dryRun
        case "command", "custom", "jamf":
            self = .customCommand
        default:
            self = .appStore
        }
    }
}

enum InstallComponent: String, CaseIterable, Identifiable, Hashable, Codable {
    case xcodeApp
    case commandLineTools
    case iosSimulator

    var id: String { rawValue }

    var title: String {
        switch self {
        case .xcodeApp:
            return "Xcode.app"
        case .commandLineTools:
            return "Command Line Tools"
        case .iosSimulator:
            return "iOS Simulator Runtime"
        }
    }

    var description: String {
        switch self {
        case .xcodeApp:
            return "Install or update the full Xcode application."
        case .commandLineTools:
            return "Install first-launch packages and command line tooling."
        case .iosSimulator:
            return "Download the iOS simulator platform/runtime for Xcode."
        }
    }
}

enum WorkflowKind: String, Codable {
    case install
    case uninstall

    var title: String {
        switch self {
        case .install:
            return "Install"
        case .uninstall:
            return "Uninstall"
        }
    }

    var gerund: String {
        switch self {
        case .install:
            return "Installing"
        case .uninstall:
            return "Uninstalling"
        }
    }

    var pastTense: String {
        switch self {
        case .install:
            return "Installed"
        case .uninstall:
            return "Uninstalled"
        }
    }
}

struct UninstallPreviewItem: Identifiable, Equatable {
    let component: InstallComponent
    let paths: [String]
    let command: String

    var id: String { component.rawValue }
    var hasDetectedPaths: Bool { !paths.isEmpty }
}

enum WorkflowDisplayStepState: Equatable {
    case pending
    case active
    case completed
    case failed

    var title: String {
        switch self {
        case .pending:
            return "Pending"
        case .active:
            return "Running"
        case .completed:
            return "Done"
        case .failed:
            return "Failed"
        }
    }
}

struct WorkflowDisplayStep: Identifiable, Equatable {
    let index: Int
    let component: InstallComponent
    var title: String
    var detail: String
    var state: WorkflowDisplayStepState

    var id: Int { index }
}

struct WorkflowStep {
    enum Action {
        case dryRun
        case appStore
        case selfService(url: String)
        case shell(command: String)
    }

    let component: InstallComponent
    let action: Action
    let fallbackCommand: String?
}

struct JamfPolicyConfiguration: Codable, Equatable {
    var policyId: String
    var customTrigger: String
    var selfServiceDisplayName: String
    var buttonNameBefore: String
    var buttonNameAfter: String
    var description: String
    var forceDescription: Bool
    var displayNotification: Bool
    var categoryName: String
    var includeFeaturedCategory: Bool
    var includeDeviceComplianceCategory: Bool
    var displayInDeveloperTools: Bool
    var executeCommand: String
    var showInJamfProDashboard: Bool
    var startMessage: String
    var deferralType: String
    var completeMessage: String
    var restartMessage: String
    var preferSelfServiceForXcodeApp: Bool
    var xcodeLicensePolicyId: String
    var preferSelfServiceForXcodeLicense: Bool

    var normalizedPolicyId: String? {
        let trimmed = policyId.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, trimmed != "-1" else {
            return nil
        }
        return trimmed
    }

    var normalizedXcodeLicensePolicyId: String? {
        let trimmed = xcodeLicensePolicyId.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, trimmed != "-1" else {
            return nil
        }
        return trimmed
    }

    var installationURL: String {
        let id = normalizedPolicyId ?? "-1"
        return "jamfselfservice://content?entity=policy&id=\(id)&action=execute"
    }

    var descriptionURL: String {
        let id = normalizedPolicyId ?? "-1"
        return "jamfselfservice://content?entity=policy&id=\(id)&action=view"
    }

    var xcodeLicenseInstallationURL: String {
        let id = normalizedXcodeLicensePolicyId ?? "-1"
        return "jamfselfservice://content?entity=policy&id=\(id)&action=execute"
    }

    var hasRealPolicyID: Bool {
        normalizedPolicyId != nil
    }

    var hasRealXcodeLicensePolicyID: Bool {
        normalizedXcodeLicensePolicyId != nil
    }

    static let `default` = JamfPolicyConfiguration(
        policyId: "",
        customTrigger: "install-xcode",
        selfServiceDisplayName: "Xcode Command Line Tools",
        buttonNameBefore: "Install",
        buttonNameAfter: "Reinstall",
        description: "Install Xcode, command line tools, and related developer components.",
        forceDescription: true,
        displayNotification: true,
        categoryName: "Developer Tools",
        includeFeaturedCategory: false,
        includeDeviceComplianceCategory: false,
        displayInDeveloperTools: true,
        executeCommand: "/usr/local/bin/jamf policy -event install-xcode",
        showInJamfProDashboard: false,
        startMessage: "This install may take a while because Xcode is a large download.",
        deferralType: "No Deferral",
        completeMessage: "Xcode installation is complete.",
        restartMessage: "This computer will restart in 5 minutes. Please save your work and sign out if prompted.",
        preferSelfServiceForXcodeApp: true,
        xcodeLicensePolicyId: "",
        preferSelfServiceForXcodeLicense: true
    )
}

enum InstallPhase: String, Codable {
    case idle
    case preparing
    case installing
    case waitingForExternalInstall
    case succeeded
    case failed
}

struct InstalledXcode: Identifiable, Equatable, Codable {
    let name: String
    let version: String
    let build: String
    let path: String

    var id: String { path }
    var signature: String { "\(path)#\(version)#\(build)" }
}

struct LatestXcodeVersion: Equatable, Codable {
    let name: String
    let version: String
    let fetchedAt: Date
}

enum VersionAssessment: Equatable {
    case unavailable
    case noInstall(latest: String?)
    case checking(local: String?)
    case upToDate(local: String, latest: String)
    case updateAvailable(local: String, latest: String)
    case aheadOfStore(local: String, latest: String)
    case unknown(local: String, latest: String?)

    var badgeText: String {
        switch self {
        case .unavailable:
            return "Unknown"
        case let .noInstall(latest):
            return latest == nil ? "Not Installed" : "Install Available"
        case .checking:
            return "Checking"
        case .upToDate:
            return "Up to Date"
        case .updateAvailable:
            return "Update Available"
        case .aheadOfStore:
            return "Ahead of Store"
        case .unknown:
            return "Unknown"
        }
    }

    var summary: String {
        switch self {
        case .unavailable:
            return "Could not determine the latest available Xcode version."
        case let .noInstall(latest):
            if let latest {
                return "No Xcode installation was found. Latest known App Store version: \(latest)."
            }
            return "No Xcode installation was found."
        case let .checking(local):
            if let local {
                return "Installed version \(local) found. Checking the latest App Store version now."
            }
            return "Checking the latest App Store version now."
        case let .upToDate(local, latest):
            return "Installed version \(local) matches the latest known App Store version \(latest)."
        case let .updateAvailable(local, latest):
            return "Installed version \(local) is older than the latest known App Store version \(latest)."
        case let .aheadOfStore(local, latest):
            return "Installed version \(local) is newer than the latest App Store result \(latest)."
        case let .unknown(local, latest):
            if let latest {
                return "Installed version \(local) could not be compared cleanly against the latest known version \(latest)."
            }
            return "Installed version \(local) is present, but the latest available version is unknown."
        }
    }
}

enum VersionStatusEvaluator {
    static func assess(installed: [InstalledXcode], latest: LatestXcodeVersion?, isChecking: Bool) -> VersionAssessment {
        let local = installed
            .map(\.version)
            .sorted { $0.compare($1, options: .numeric) == .orderedDescending }
            .first

        if isChecking {
            return .checking(local: local)
        }

        guard let local else {
            return .noInstall(latest: latest?.version)
        }

        guard let latest else {
            return .unknown(local: local, latest: nil)
        }

        switch local.compare(latest.version, options: .numeric) {
        case .orderedSame:
            return .upToDate(local: local, latest: latest.version)
        case .orderedAscending:
            return .updateAvailable(local: local, latest: latest.version)
        case .orderedDescending:
            return .aheadOfStore(local: local, latest: latest.version)
        }
    }
}

struct InstallLog: Identifiable, Equatable, Codable {
    let id: UUID
    let timestamp: Date
    let message: String

    init(id: UUID = UUID(), timestamp: Date, message: String) {
        self.id = id
        self.timestamp = timestamp
        self.message = message
    }
}

struct QueryResponse: Equatable {
    let title: String
    let body: String
}

struct PendingFallbackApproval: Identifiable, Equatable {
    let id = UUID()
    let component: InstallComponent
    let command: String
    let reason: String
}

enum InstallerEvent: Equatable {
    case status(title: String, detail: String)
    case progress(value: Double, detail: String)
    case completed(detail: String)
}

enum InstallerError: LocalizedError {
    case invalidCommand
    case unableToOpenAppStore
    case commandFailed(code: Int32)

    var errorDescription: String? {
        switch self {
        case .invalidCommand:
            return "Enter a command to run, such as a Jamf custom trigger."
        case .unableToOpenAppStore:
            return "Could not open the Mac App Store to the Xcode page."
        case let .commandFailed(code):
            return "The install command exited with status \(code)."
        }
    }
}

enum ProgressParser {
    static func extractProgress(from line: String) -> Double? {
        let pattern = #"(100|[1-9]?\d)%"#
        guard let regex = try? NSRegularExpression(pattern: pattern) else {
            return nil
        }
        let range = NSRange(line.startIndex..., in: line)
        guard let match = regex.firstMatch(in: line, range: range),
              let captureRange = Range(match.range(at: 1), in: line),
              let percent = Double(line[captureRange]) else {
            return nil
        }
        return percent / 100
    }
}
