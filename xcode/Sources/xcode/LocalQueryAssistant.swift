import Foundation

struct QueryContext {
    let installMode: InstallMode
    let phase: InstallPhase
    let progressValue: Double?
    let selectedComponents: [InstallComponent]
    let installedXcodes: [InstalledXcode]
    let latestXcodeVersion: LatestXcodeVersion?
    let versionAssessment: VersionAssessment
    let jamfPolicy: JamfPolicyConfiguration
    let logs: [InstallLog]
    let statusTitle: String
    let statusDetail: String
    let fallbackEnabled: Bool
}

enum LocalQueryAssistant {
    static func respond(to prompt: String, context: QueryContext) -> QueryResponse {
        let normalized = prompt
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .lowercased()

        if normalized.isEmpty {
            return QueryResponse(
                title: "Enter a question",
                body: "Ask about installed Xcode versions, update status, current install status, selected components, fallback behavior, mode behavior, or recent activity."
            )
        }

        if matches(normalized, terms: ["up to date", "uptodate", "update", "latest", "current version", "version status"]) {
            return versionResponse(context: context)
        }

        if matches(normalized, terms: ["installed", "version", "versions", "what is installed", "what's installed"]) {
            return installedResponse(context: context)
        }

        if matches(normalized, terms: ["status", "progress", "currently installed", "being installed", "current install", "what is happening", "what's happening"]) {
            return statusResponse(context: context)
        }

        if matches(normalized, terms: ["component", "components", "cli", "simulator", "runtime"]) {
            return componentResponse(context: context)
        }

        if matches(normalized, terms: ["fallback", "brew", "backup", "approval", "admin"]) {
            return fallbackResponse(context: context)
        }

        if matches(normalized, terms: ["policy", "self service", "url", "jamf url", "policy url"]) {
            return jamfPolicyResponse(context: context)
        }

        if matches(normalized, terms: ["mode", "app store", "jamf", "dry run", "workflow", "how does", "explain", "describe"]) {
            return modeResponse(context: context)
        }

        if matches(normalized, terms: ["log", "logs", "activity", "history", "recent"]) {
            return logResponse(context: context)
        }

        return QueryResponse(
            title: "Supported local questions",
            body: "Try asking: 'what is installed', 'is Xcode up to date', 'what is the current status', 'which components are selected', 'describe fallback behavior', or 'show recent activity'."
        )
    }

    private static func versionResponse(context: QueryContext) -> QueryResponse {
        let latestText = context.latestXcodeVersion.map { "Latest known App Store version: \($0.version)." } ?? "Latest known App Store version is unavailable right now."
        return QueryResponse(
            title: "Version status",
            body: "\(context.versionAssessment.summary) \(latestText)"
        )
    }

    private static func installedResponse(context: QueryContext) -> QueryResponse {
        guard !context.installedXcodes.isEmpty else {
            return QueryResponse(
                title: "Installed Xcode versions",
                body: "No Xcode.app bundle is currently detected in /Applications."
            )
        }

        let summary = context.installedXcodes
            .map { "• \($0.name): version \($0.version), build \($0.build), path \($0.path)" }
            .joined(separator: "\n")

        return QueryResponse(
            title: "Installed Xcode versions",
            body: summary
        )
    }

    private static func statusResponse(context: QueryContext) -> QueryResponse {
        let progressText = context.progressValue.map {
            " Progress is \($0.formatted(.percent.precision(.fractionLength(0))))."
        } ?? ""

        return QueryResponse(
            title: "Current status",
            body: "Phase: \(label(for: context.phase)). Status: \(context.statusTitle). \(context.statusDetail)\(progressText)"
        )
    }

    private static func componentResponse(context: QueryContext) -> QueryResponse {
        guard !context.selectedComponents.isEmpty else {
            return QueryResponse(
                title: "Selected components",
                body: "No install components are currently selected."
            )
        }

        let summary = context.selectedComponents
            .map { "• \($0.title): \($0.description)" }
            .joined(separator: "\n")

        return QueryResponse(
            title: "Selected components",
            body: summary
        )
    }

    private static func fallbackResponse(context: QueryContext) -> QueryResponse {
        QueryResponse(
            title: "Fallback behavior",
            body: context.fallbackEnabled
                ? "Homebrew fallback is enabled. If a primary command fails and a fallback command exists for that component, the app will request admin approval before running the backup command."
                : "Homebrew fallback is currently disabled. Primary workflow failures will stop the install until you change the configuration."
        )
    }

    private static func jamfPolicyResponse(context: QueryContext) -> QueryResponse {
        let policy = context.jamfPolicy
        let policyIDText = policy.hasRealPolicyID ? "Policy ID: \(policy.normalizedPolicyId!)." : "Policy ID is still a placeholder, so the URLs currently use id=-1."
        let licenseText = policy.hasRealXcodeLicensePolicyID
            ? " License Policy ID: \(policy.normalizedXcodeLicensePolicyId!). License URL: \(policy.xcodeLicenseInstallationURL)."
            : " License Policy ID is not configured yet."
        return QueryResponse(
            title: "Jamf policy",
            body: "\(policyIDText) Install URL: \(policy.installationURL) View URL: \(policy.descriptionURL).\(licenseText) Self Service display name: \(policy.selfServiceDisplayName). Trigger: \(policy.customTrigger)."
        )
    }

    private static func modeResponse(context: QueryContext) -> QueryResponse {
        let description: String
        switch context.installMode {
        case .dryRun:
            description = "Dry Run simulates the install workflow locally so you can test the UI, progress behavior, CLI tooling steps, simulator steps, fallback prompts, and version-state messaging without changing software on disk."
        case .appStore:
            description = "App Store Handoff opens Apple’s Xcode listing and can still report local state, but exact App Store download percentage is not available through a public API."
        case .customCommand:
            description = "Jamf / Custom Command runs local commands for the selected components, such as Jamf triggers, xcodebuild first-launch tasks, or simulator downloads. If a command prints percentages like 42%, this app can reflect them in the progress bar."
        }

        return QueryResponse(
            title: "Current install mode",
            body: description
        )
    }

    private static func logResponse(context: QueryContext) -> QueryResponse {
        guard !context.logs.isEmpty else {
            return QueryResponse(
                title: "Recent activity",
                body: "No activity has been recorded yet in this session."
            )
        }

        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm:ss"
        let summary = context.logs.suffix(5)
            .map { "• \(formatter.string(from: $0.timestamp)) — \($0.message)" }
            .joined(separator: "\n")

        return QueryResponse(
            title: "Recent activity",
            body: summary
        )
    }

    private static func matches(_ text: String, terms: [String]) -> Bool {
        terms.contains { text.contains($0) }
    }

    private static func label(for phase: InstallPhase) -> String {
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
}
