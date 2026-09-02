import SwiftUI

struct ContentView: View {
    @StateObject private var viewModel = InstallerViewModel()

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            header
            modePicker
            selectionSection
            policySection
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
        .frame(minWidth: 900, minHeight: 780)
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

    private var progressSection: some View {
        GroupBox(viewModel.userMode == .beginner ? "3. Start setup" : "Progress") {
            VStack(alignment: .leading, spacing: 12) {
                ProgressView(value: viewModel.progress)
                Text(viewModel.status)
                    .font(.headline)
                if viewModel.userMode == .beginner {
                    VStack(alignment: .leading, spacing: 6) {
                        ForEach(viewModel.setupSteps, id: \.self) { step in
                            Text("• \(step)")
                                .foregroundStyle(.secondary)
                        }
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
}
