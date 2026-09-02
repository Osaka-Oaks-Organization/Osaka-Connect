import Foundation

enum UserMode: String, CaseIterable, Identifiable {
    case beginner = "Beginner"
    case advanced = "Advanced"

    var id: String { rawValue }
}

enum JamfPolicyKind: String, CaseIterable, Identifiable {
    case xcode = "Xcode.app"
    case commandLineTools = "Command Line Tools"
    case xcodeLicense = "Xcode License"
    case simulatorRuntime = "iOS Simulator Runtime"

    var id: String { rawValue }
}

struct PolicyExecutionTarget: Equatable {
    let kind: JamfPolicyKind
    let enabled: Bool
    let url: String?

    var shouldOpen: Bool {
        enabled && url != nil
    }
}

struct JamfPolicyConfiguration: Codable, Equatable {
    var xcodePolicy: String = ""
    var commandLineToolsPolicy: String = ""
    var xcodeLicensePolicy: String = ""
    var simulatorRuntimePolicy: String = ""
    var useJamfForXcodeApp: Bool = true
    var useJamfForCommandLineTools: Bool = true
    var useJamfForXcodeLicense: Bool = true
    var useJamfForSimulatorRuntime: Bool = true

    static func normalizedPolicyIdentifier(from value: String) -> String? {
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, trimmed != "-1" else {
            return nil
        }
        if trimmed.allSatisfy(\.isNumber) {
            return trimmed
        }
        if let components = URLComponents(string: trimmed),
           let policyId = components.queryItems?.first(where: { $0.name == "id" })?.value,
           !policyId.isEmpty {
            return policyId
        }
        return nil
    }

    static func installationURL(from value: String) -> String? {
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.hasPrefix("jamfselfservice://") {
            return trimmed
        }
        guard let id = normalizedPolicyIdentifier(from: value) else {
            return nil
        }
        return "jamfselfservice://content?entity=policy&id=\(id)&action=execute"
    }

    var xcodeInstallationURL: String? { Self.installationURL(from: xcodePolicy) }
    var commandLineToolsInstallationURL: String? { Self.installationURL(from: commandLineToolsPolicy) }
    var xcodeLicenseInstallationURL: String? { Self.installationURL(from: xcodeLicensePolicy) }
    var simulatorRuntimeInstallationURL: String? { Self.installationURL(from: simulatorRuntimePolicy) }

    var hasXcodePolicy: Bool { xcodeInstallationURL != nil }
    var hasCommandLineToolsPolicy: Bool { commandLineToolsInstallationURL != nil }
    var hasXcodeLicensePolicy: Bool { xcodeLicenseInstallationURL != nil }
    var hasSimulatorRuntimePolicy: Bool { simulatorRuntimeInstallationURL != nil }

    func target(for kind: JamfPolicyKind) -> PolicyExecutionTarget {
        switch kind {
        case .xcode:
            return PolicyExecutionTarget(kind: kind, enabled: useJamfForXcodeApp, url: xcodeInstallationURL)
        case .commandLineTools:
            return PolicyExecutionTarget(kind: kind, enabled: useJamfForCommandLineTools, url: commandLineToolsInstallationURL)
        case .xcodeLicense:
            return PolicyExecutionTarget(kind: kind, enabled: useJamfForXcodeLicense, url: xcodeLicenseInstallationURL)
        case .simulatorRuntime:
            return PolicyExecutionTarget(kind: kind, enabled: useJamfForSimulatorRuntime, url: simulatorRuntimeInstallationURL)
        }
    }
}
