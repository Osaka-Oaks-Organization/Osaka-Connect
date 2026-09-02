import Foundation

enum UserMode: String, CaseIterable, Identifiable {
    case beginner = "Beginner"
    case advanced = "Advanced"

    var id: String { rawValue }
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

    private static func normalizedPolicyIdentifier(from value: String) -> String? {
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

    private static func installationURL(from value: String) -> String? {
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
}
