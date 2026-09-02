import SwiftUI

struct ContentView: View {
    @StateObject private var viewModel = InstallerViewModel()

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            if viewModel.showTopWarningBanner {
                topWarningBanner
            }
            header
            modePicker
            selectionSection
            policySection
            currentStepCard
            progressSection
            if viewModel.showLicenseHelp {
                licenseHelpSection
            }
            limitationSection

            if viewModel.userMode == .advanced {
                advancedSection
            }

            logSection
        }
        .padding(20)
        .frame(minWidth: 900, minHeight: 820)
    }

    private var topWarningBanner: some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: viewModel.showLicenseHelp ? "exclamationmark.shield.fill" : "exclamationmark.triangle.fill")
                .foregroundStyle(.orange)
                .font(.title3)
            VStack(alignment: .leading, spacing: 4) {
                Text(viewModel.topWarningTitle)
                    .font(.headline)
                Text(viewModel.topWarningMessage)
                    .foregroundStyle(.secondary)
            }
            Spacer()
            if viewModel.canReopenActivePolicy {
                Button(viewModel.activePolicyButtonTitle) { viewModel.reopenActivePolicy() }
                    .buttonStyle(.borderedProminent)
            } else if viewModel.canOpenLicensePolicy {
                Button("Open Xcode License Policy") { viewModel.openLicensePolicy() }
                    .buttonStyle(.borderedProminent)
            }
        }
        .padding(14)
        .background(.orange.opacity(0.12), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Xcode Installer")
                .font(.largeTitle.bold())
            Text("Jamf-first Xcode setup with a simpler beginner view and an advanced script/debug view.")
                .foregroundStyle(.secondary)
        }
    }

    private var modePicker: some View {
        HStack {
            Spacer()
            Picker("Mode", selection: $viewModel.userMode) {
                ForEach(UserMode.allCases) { mode in
                    Text(mode.rawValue).tag(mode)
                }
            }
            .pickerStyle(.segmented)
            .frame(width: 240)
        }
    }

    private var selectionSection: some View {
        GroupBox(viewModel.userMode == .beginner ? "1. Choose what to install" : "Install selection") {
            VStack(alignment: .leading, spacing: 12) {
                Toggle("Xcode.app", isOn: $viewModel.installXcodeApp)
                Toggle("Command Line Tools", isOn: $viewModel.installCommandLineTools)
                Toggle("Xcode License", isOn: $viewModel.installXcodeLicense)
                Toggle("iOS Simulator Runtime", isOn: $viewModel.installSimulatorRuntime)
            }
        }
    }

    private var policySection: some View {
        GroupBox(viewModel.userMode == .beginner ? "2. Paste Jamf policy URLs" : "Jamf policy URLs and options") {
            VStack(alignment: .leading, spacing: 12) {
                TextField("Xcode Policy ID or URL", text: $viewModel.policy.xcodePolicy)
                    .textFieldStyle(.roundedBorder)
                TextField("CLI Tools Policy ID or URL", text: $viewModel.policy.commandLineToolsPolicy)
                    .textFieldStyle(.roundedBorder)
                TextField("Xcode License Policy ID or URL", text: $viewModel.policy.xcodeLicensePolicy)
                    .textFieldStyle(.roundedBorder)
                TextField("Simulator Runtime Policy ID or URL", text: $viewModel.policy.simulatorRuntimePolicy)
                    .textFieldStyle(.roundedBorder)

                if viewModel.userMode == .advanced {
                    Divider()
                    Toggle("Use Jamf for Xcode.app", isOn: $viewModel.policy.useJamfForXcodeApp)
                    Toggle("Use Jamf for Command Line Tools", isOn: $viewModel.policy.useJamfForCommandLineTools)
                    Toggle("Use Jamf for Xcode License", isOn: $viewModel.policy.useJamfForXcodeLicense)
                    Toggle("Use Jamf for iOS Simulator Runtime", isOn: $viewModel.policy.useJamfForSimulatorRuntime)
                }
            }
        }
    }

    private var currentStepCard: some View {
        GroupBox("Current step") {
            HStack(alignment: .top, spacing: 14) {
                Image(systemName: currentStepIconName)
                    .font(.title2)
                    .foregroundStyle(currentStepAccentColor)
                VStack(alignment: .leading, spacing: 6) {
                    Text(viewModel.workflowHeadline)
                        .font(.title3.weight(.semibold))
                    Text(viewModel.currentStepDetail)
                        .foregroundStyle(.secondary)
                    Text(viewModel.workflowSummary)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                if viewModel.canReopenActivePolicy {
                    Button(viewModel.activePolicyButtonTitle) { viewModel.reopenActivePolicy() }
                        .buttonStyle(.bordered)
                }
            }
            .padding(6)
        }
    }

    private var progressSection: some View {
        GroupBox(viewModel.userMode == .beginner ? "3. Start setup" : "Progress") {
            VStack(alignment: .leading, spacing: 14) {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(viewModel.workflowHeadline)
                            .font(.title3.weight(.semibold))
                        Text(viewModel.workflowSummary)
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    Text(viewModel.progressPercentText)
                        .font(.headline.monospacedDigit())
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(.quaternary, in: Capsule())
                }

                ProgressView(value: viewModel.progress)
                    .controlSize(.large)

                VStack(alignment: .leading, spacing: 10) {
                    ForEach(viewModel.stepPresentations) { step in
                        HStack(alignment: .top, spacing: 10) {
                            Image(systemName: stepIconName(for: step.state))
                                .foregroundStyle(stepAccentColor(for: step.state))
                                .frame(width: 16)
                            Rectangle()
                                .fill(stepAccentColor(for: step.state).opacity(0.35))
                                .frame(width: 3)
                                .clipShape(RoundedRectangle(cornerRadius: 2))
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(step.message)
                                        .font(.subheadline.weight(.semibold))
                                    Spacer()
                                    Text("\(step.progress)%")
                                        .font(.caption.monospacedDigit())
                                        .foregroundStyle(.secondary)
                                }
                                Text(step.state.rawValue)
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(stepAccentColor(for: step.state))
                            }
                        }
                        .padding(10)
                        .background(stepBadgeBackground(for: step.state), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                    }
                }

                HStack {
                    Button("Start") { viewModel.start() }
                        .disabled(viewModel.isRunning || !viewModel.canStart)
                    Button("Reset") { viewModel.reset() }
                    Button("Copy One-Script Setup") { viewModel.copyScript() }
                    Spacer()
                }
            }
        }
    }

    private var licenseHelpSection: some View {
        GroupBox("Xcode License Help") {
            VStack(alignment: .leading, spacing: 10) {
                Text(viewModel.licenseHelpMessage)
                    .foregroundStyle(.secondary)
                if !viewModel.lastLicenseOutput.isEmpty {
                    Text(viewModel.lastLicenseOutput)
                        .font(.caption.monospaced())
                        .textSelection(.enabled)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                HStack {
                    if viewModel.canOpenLicensePolicy {
                        Button("Open Xcode License Policy") { viewModel.openLicensePolicy() }
                    }
                    Button("Copy sudo xcodebuild -license accept") { viewModel.copyTerminalLicenseCommand() }
                    Button("Dismiss") { viewModel.dismissLicenseHelp() }
                    Spacer()
                }
            }
        }
    }

    private var limitationSection: some View {
        GroupBox("Important limitations") {
            VStack(alignment: .leading, spacing: 8) {
                ForEach(viewModel.importantLimitations, id: \.self) { item in
                    Text("• \(item)")
                        .foregroundStyle(.secondary)
                }
            }
        }
    }

    private var advancedSection: some View {
        VStack(alignment: .leading, spacing: 18) {
            GroupBox("Resolved Jamf URLs") {
                VStack(alignment: .leading, spacing: 8) {
                    if viewModel.resolvedPolicyRows.isEmpty {
                        Text("No valid Jamf execute URLs detected yet.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(viewModel.resolvedPolicyRows, id: \.label) { row in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(row.label)
                                    .font(.headline)
                                Text(row.url)
                                    .font(.caption.monospaced())
                                    .textSelection(.enabled)
                            }
                        }
                    }
                }
            }

            GroupBox("Generated one-script setup") {
                ScrollView {
                    Text(viewModel.combinedScript)
                        .textSelection(.enabled)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .font(.caption.monospaced())
                }
                .frame(minHeight: 150)
            }
        }
    }

    private var logSection: some View {
        GroupBox("Activity Log") {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 6) {
                    ForEach(Array(viewModel.logs.enumerated()), id: \.offset) { _, line in
                        Text(line)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .font(.caption.monospaced())
                    }
                    if viewModel.logs.isEmpty {
                        Text("No output yet.")
                            .foregroundStyle(.secondary)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
            }
            .frame(minHeight: 180)
        }
    }

    private var currentStepAccentColor: Color {
        if viewModel.showLicenseHelp {
            return .orange
        }
        if viewModel.status == "Completed" {
            return .green
        }
        if viewModel.status == "Failed" || viewModel.status == "Failed to start" {
            return .red
        }
        return .blue
    }

    private var currentStepIconName: String {
        if viewModel.showLicenseHelp {
            return "exclamationmark.shield.fill"
        }
        if viewModel.status == "Completed" {
            return "checkmark.circle.fill"
        }
        if viewModel.status == "Failed" || viewModel.status == "Failed to start" {
            return "xmark.octagon.fill"
        }
        return "arrow.triangle.2.circlepath.circle.fill"
    }

    private func stepBadgeBackground(for state: WorkflowStepState) -> Color {
        stepAccentColor(for: state).opacity(0.12)
    }

    private func stepAccentColor(for state: WorkflowStepState) -> Color {
        switch state {
        case .pending:
            return .gray
        case .active:
            return .blue
        case .completed:
            return .green
        }
    }

    private func stepIconName(for state: WorkflowStepState) -> String {
        switch state {
        case .pending:
            return "circle"
        case .active:
            return "arrow.triangle.2.circlepath.circle.fill"
        case .completed:
            return "checkmark.circle.fill"
        }
    }
}
