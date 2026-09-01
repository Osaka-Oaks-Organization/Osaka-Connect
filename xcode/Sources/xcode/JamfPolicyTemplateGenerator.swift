import Foundation

struct GeneratedJamfPolicyTemplate: Identifiable, Equatable {
    let component: InstallComponent
    let displayName: String
    let customTrigger: String
    let executeCommand: String
    let installationURL: String
    let descriptionURL: String
    let summary: String

    var id: String { component.rawValue }
}

enum JamfPolicyTemplateGenerator {
    static func generate(
        base: JamfPolicyConfiguration,
        xcodeInstallCommand: String,
        commandLineToolsCommand: String,
        simulatorRuntimeCommand: String
    ) -> [GeneratedJamfPolicyTemplate] {
        [
            template(
                component: .xcodeApp,
                displayName: "Xcode",
                triggerSuffix: "xcode",
                command: xcodeInstallCommand,
                description: "Install or update the full Xcode application from your managed workflow.",
                base: base
            ),
            template(
                component: .commandLineTools,
                displayName: "Xcode Command Line Tools",
                triggerSuffix: "cli-tools",
                command: commandLineToolsCommand,
                description: "Install Xcode command line tools and first-launch developer components.",
                base: base
            ),
            template(
                component: .iosSimulator,
                displayName: "iOS Simulator Runtime",
                triggerSuffix: "ios-simulator",
                command: simulatorRuntimeCommand,
                description: "Install the iOS simulator platform/runtime for the current Xcode version.",
                base: base
            ),
        ]
    }

    private static func template(
        component: InstallComponent,
        displayName: String,
        triggerSuffix: String,
        command: String,
        description: String,
        base: JamfPolicyConfiguration
    ) -> GeneratedJamfPolicyTemplate {
        let normalizedBaseTrigger = base.customTrigger.trimmingCharacters(in: .whitespacesAndNewlines)
        let baseTrigger = normalizedBaseTrigger.isEmpty ? "install" : normalizedBaseTrigger
        let generatedTrigger = baseTrigger == triggerSuffix ? baseTrigger : "\(baseTrigger)-\(triggerSuffix)"
        let placeholderID = "<set-policy-id>"
        let installationURL = "jamfselfservice://content?entity=policy&id=\(placeholderID)&action=execute"
        let descriptionURL = "jamfselfservice://content?entity=policy&id=\(placeholderID)&action=view"

        let summary = [
            "Display Name: \(displayName)",
            "Custom Trigger: \(generatedTrigger)",
            "Description: \(description)",
            "Category: \(base.categoryName)",
            "Button Before: \(base.buttonNameBefore)",
            "Button After: \(base.buttonNameAfter)",
            "Force Description: \(base.forceDescription ? "Yes" : "No")",
            "Display Notification: \(base.displayNotification ? "Yes" : "No")",
            "Featured Category: \(base.includeFeaturedCategory ? "Yes" : "No")",
            "Device Compliance Category: \(base.includeDeviceComplianceCategory ? "Yes" : "No")",
            "Display in Developer Tools: \(base.displayInDeveloperTools ? "Yes" : "No")",
            "Start Message: \(base.startMessage)",
            "Deferral Type: \(base.deferralType)",
            "Complete Message: \(base.completeMessage)",
            "Restart Message: \(base.restartMessage)",
            "Execute Command: \(command)",
            "Installation URL: \(installationURL)",
            "Description URL: \(descriptionURL)",
        ].joined(separator: "\n")

        return GeneratedJamfPolicyTemplate(
            component: component,
            displayName: displayName,
            customTrigger: generatedTrigger,
            executeCommand: command,
            installationURL: installationURL,
            descriptionURL: descriptionURL,
            summary: summary
        )
    }
}
