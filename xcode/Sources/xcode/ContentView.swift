import SwiftUI

struct ContentView: View {
    @StateObject private var viewModel = InstallerViewModel()

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Xcode Installer")
                        .font(.largeTitle.bold())
                    Text("Jamf-first Xcode setup for beginner and advanced users.")
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Picker("Mode", selection: $viewModel.userMode) {
                    ForEach(UserMode.allCases) { mode in
                        Text(mode.rawValue).tag(mode)
                    }
                }
                .pickerStyle(.segmented)
                .frame(width: 220)
            }

            GroupBox(viewModel.userMode == .beginner ? "Beginner Setup" : "Advanced Setup") {
                VStack(alignment: .leading, spacing: 12) {
                    Toggle("Install Xcode.app", isOn: $viewModel.installXcodeApp)
                    Toggle("Install Command Line Tools", isOn: $viewModel.installCommandLineTools)
                    Toggle("Install Xcode License step", isOn: $viewModel.installXcodeLicense)
                    Toggle("Install iOS Simulator Runtime", isOn: $viewModel.installSimulatorRuntime)

                    TextField("Xcode Policy ID or URL", text: $viewModel.policy.xcodePolicy)
                        .textFieldStyle(.roundedBorder)
                    TextField("CLI Tools Policy ID or URL", text: $viewModel.policy.commandLineToolsPolicy)
                        .textFieldStyle(.roundedBorder)
                    TextField("Xcode License Policy ID or URL", text: $viewModel.policy.xcodeLicensePolicy)
                        .textFieldStyle(.roundedBorder)
                    TextField("Simulator Runtime Policy ID or URL", text: $viewModel.policy.simulatorRuntimePolicy)
                        .textFieldStyle(.roundedBorder)

                    if viewModel.userMode == .advanced {
                        Toggle("Use Jamf for Xcode", isOn: $viewModel.policy.useJamfForXcodeApp)
                        Toggle("Use Jamf for CLI Tools", isOn: $viewModel.policy.useJamfForCommandLineTools)
                        Toggle("Use Jamf for Xcode License", isOn: $viewModel.policy.useJamfForXcodeLicense)
                        Toggle("Use Jamf for Simulator Runtime", isOn: $viewModel.policy.useJamfForSimulatorRuntime)
                    }
                }
            }

            GroupBox("Progress") {
                VStack(alignment: .leading, spacing: 10) {
                    ProgressView(value: viewModel.progress)
                    Text(viewModel.status)
                        .font(.headline)
                    HStack {
                        Button("Start") { viewModel.start() }
                            .disabled(viewModel.isRunning || !viewModel.installXcodeApp)
                        Button("Reset") { viewModel.reset() }
                        Button("Copy One-Script Setup") { viewModel.copyScript() }
                        Spacer()
                    }
                }
            }

            GroupBox("Important limitations") {
                VStack(alignment: .leading, spacing: 8) {
                    ForEach(viewModel.importantLimitations, id: \.self) { item in
                        Text("• \(item)")
                            .foregroundStyle(.secondary)
                    }
                }
            }

            if viewModel.userMode == .advanced {
                GroupBox("Generated one-script setup") {
                    ScrollView {
                        Text(viewModel.combinedScript)
                            .textSelection(.enabled)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .font(.caption.monospaced())
                    }
                    .frame(minHeight: 120)
                }
            }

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
        .padding(20)
        .frame(minWidth: 860, minHeight: 760)
    }
}
