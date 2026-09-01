import SwiftUI

struct ContentView: View {
    @ObservedObject var viewModel: InstallerViewModel

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            header
            searchPanel
            HStack(alignment: .top, spacing: 20) {
                installedPanel
                workflowPanel
            }
            HStack(alignment: .top, spacing: 20) {
                assistantPanel
                logPanel
            }
        }
        .padding(24)
        .frame(minWidth: 1180, minHeight: 900)
        .alert("Start install?", isPresented: $viewModel.isShowingInstallConfirmation) {
            Button("Cancel", role: .cancel) {}
            Button("Start") {
                viewModel.startInstall()
            }
        } message: {
            Text(confirmMessage)
        }
        .alert("Uninstall selected components?", isPresented: $viewModel.isShowingUninstallConfirmation) {
            Button("Cancel", role: .cancel) {}
            Button("Uninstall", role: .destructive) {
                viewModel.startUninstall()
            }
        } message: {
            Text(uninstallConfirmMessage)
        }
        .onChange(of: viewModel.installMode) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.xcodeInstallCommand) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.commandLineToolsCommand) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.simulatorRuntimeCommand) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.xcodeUninstallCommand) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.commandLineToolsUninstallCommand) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.simulatorUninstallCommand) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.allowBrewFallback) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.xcodeFallbackCommand) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.commandLineToolsFallbackCommand) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.simulatorFallbackCommand) { _ in viewModel.persistConfigurationState() }
        .onChange(of: viewModel.jamfPolicy) { _ in viewModel.persistConfigurationState() }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Xcode Installer")
                .font(.largeTitle)
                .fontWeight(.semibold)
            Text("Install Xcode, command line tools, and simulator runtimes with dry run support, background-friendly progress caching, searchable logs, and admin-approved backup behavior.")
                .foregroundStyle(.secondary)
            HStack(spacing: 12) {
                Label(viewModel.phaseLabel, systemImage: statusSymbol)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 6)
                    .background(statusColor.opacity(0.14), in: Capsule())
                if let progressValue = viewModel.progressValue {
                    Text(progressValue.formatted(.percent.precision(.fractionLength(0))))
                        .font(.headline)
                        .monospacedDigit()
                }
            }
        }
    }

    private var searchPanel: some View {
        GroupBox("Search") {
            HStack(spacing: 12) {
                TextField("Search installed Xcodes, builds, paths, and activity log", text: $viewModel.searchText)
                    .textFieldStyle(.roundedBorder)
                if !viewModel.searchText.isEmpty {
                    Button("Clear") {
                        viewModel.searchText = ""
                    }
                    .buttonStyle(.bordered)
                }
            }
            .padding(.top, 4)
        }
    }

    private var installedPanel: some View {
        GroupBox("Installed Xcode Versions") {
            VStack(alignment: .leading, spacing: 14) {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Detected in /Applications")
                            .foregroundStyle(.secondary)
                        versionStatusCard
                    }
                    Spacer()
                    HStack {
                        Button("Refresh Apps") {
                            viewModel.refreshInstalledXcodes()
                        }
                        Button("Refresh Version Check") {
                            viewModel.refreshVersionStatus()
                        }
                    }
                }
                if viewModel.filteredInstalledXcodes.isEmpty {
                    VStack(spacing: 10) {
                        Image(systemName: "hammer.circle")
                            .font(.system(size: 42))
                            .foregroundStyle(.secondary)
                        Text(viewModel.installedXcodes.isEmpty ? "No Xcode app found" : "No matching Xcode result")
                            .font(.headline)
                        Text(viewModel.installedXcodes.isEmpty ? "Install Xcode or move it into /Applications to have it appear here." : "Try a different search term or clear the search filter.")
                            .foregroundStyle(.secondary)
                            .multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 24)
                } else {
                    VStack(spacing: 12) {
                        ForEach(viewModel.filteredInstalledXcodes) { item in
                            VStack(alignment: .leading, spacing: 6) {
                                HStack(alignment: .top) {
                                    VStack(alignment: .leading, spacing: 4) {
                                        Text(item.name)
                                            .font(.headline)
                                        Text(versionStatusText(for: item))
                                            .font(.caption)
                                            .foregroundStyle(versionStatusColor(for: item))
                                    }
                                    Spacer()
                                    Text("\(item.version) (\(item.build))")
                                        .foregroundStyle(.secondary)
                                        .monospacedDigit()
                                }
                                Text(item.path)
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                                    .textSelection(.enabled)
                            }
                            .padding(14)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color.secondary.opacity(0.08), in: RoundedRectangle(cornerRadius: 12))
                        }
                    }
                }
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var versionStatusCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 10) {
                Text(viewModel.versionStatusText)
                    .font(.caption)
                    .fontWeight(.semibold)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 5)
                    .background(versionAssessmentColor.opacity(0.14), in: Capsule())
                if let latest = viewModel.latestXcodeVersion?.version {
                    Text("Latest: \(latest)")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .monospacedDigit()
                }
            }
            Text(viewModel.versionStatusSummary)
                .font(.caption)
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.secondary.opacity(0.08), in: RoundedRectangle(cornerRadius: 12))
    }

    private var workflowPanel: some View {
        GroupBox("Install Workflow") {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Picker("Mode", selection: $viewModel.installMode) {
                        ForEach(InstallMode.allCases) { mode in
                            Text(mode.rawValue).tag(mode)
                        }
                    }
                    .pickerStyle(.segmented)

                    GroupBox("Background / Restore") {
                        VStack(alignment: .leading, spacing: 12) {
                            Text(viewModel.backgroundStatusMessage)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                                .fixedSize(horizontal: false, vertical: true)
                            if let restorableWorkflowMessage = viewModel.restorableWorkflowMessage {
                                Text(restorableWorkflowMessage)
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                            HStack {
                                Button("Resume Cached Workflow") {
                                    viewModel.resumeCachedWorkflow()
                                }
                                .buttonStyle(.bordered)
                                .disabled(!viewModel.canResumeCachedWorkflow)

                                Button("Clear Cached Workflow") {
                                    viewModel.clearCachedWorkflow()
                                }
                                .buttonStyle(.bordered)
                            }
                        }
                    }

                    GroupBox("Components") {
                        VStack(alignment: .leading, spacing: 12) {
                            ForEach(InstallComponent.allCases) { component in
                                Toggle(isOn: selectionBinding(for: component)) {
                                    VStack(alignment: .leading, spacing: 4) {
                                        Text(component.title)
                                            .font(.headline)
                                        Text(component.description)
                                            .font(.caption)
                                            .foregroundStyle(.secondary)
                                    }
                                }
                            }
                        }
                    }

                    GroupBox("Jamf Policy / Self Service") {
                        VStack(alignment: .leading, spacing: 14) {
                            HStack {
                                TextField("Policy ID", text: $viewModel.jamfPolicy.policyId)
                                    .textFieldStyle(.roundedBorder)
                                TextField("Custom Trigger", text: $viewModel.jamfPolicy.customTrigger)
                                    .textFieldStyle(.roundedBorder)
                            }
                            Text(viewModel.jamfPolicy.hasRealPolicyID ? "Using real Jamf policy id \(viewModel.jamfPolicy.normalizedPolicyId!)." : "Policy ID is empty or -1, so generated URLs are still placeholders until a real Jamf policy ID is set.")
                                .font(.caption)
                                .foregroundStyle(.secondary)

                            GroupBox("Policy URLs") {
                                VStack(alignment: .leading, spacing: 10) {
                                    copyableValue(title: "Installation URL", value: viewModel.jamfPolicy.installationURL, copyLabel: "installation URL")
                                    copyableValue(title: "Description URL", value: viewModel.jamfPolicy.descriptionURL, copyLabel: "description URL")
                                    TextField("Xcode License Policy ID", text: $viewModel.jamfPolicy.xcodeLicensePolicyId)
                                        .textFieldStyle(.roundedBorder)
                                    copyableValue(title: "Xcode License URL", value: viewModel.jamfPolicy.xcodeLicenseInstallationURL, copyLabel: "Xcode license URL")
                                    Toggle("Use Self Service policy URL for Xcode.app installs when a real policy ID is set", isOn: $viewModel.jamfPolicy.preferSelfServiceForXcodeApp)
                                    Text(viewModel.jamfPolicy.preferSelfServiceForXcodeApp ? "Xcode.app will open Jamf Self Service first when the policy ID is valid." : "Xcode.app will use the Mac App Store handoff instead of Jamf Self Service.")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                    Toggle("Use Self Service policy URL for Xcode license acceptance when a real license policy ID is set", isOn: $viewModel.jamfPolicy.preferSelfServiceForXcodeLicense)
                                    Text(viewModel.jamfPolicy.preferSelfServiceForXcodeLicense ? "The one-script setup will open your Xcode License Self Service item after Xcode appears." : "The one-script setup will accept the Xcode license locally with xcodebuild.")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                            }

                            GroupBox("Self Service") {
                                VStack(alignment: .leading, spacing: 10) {
                                    TextField("Self Service Display Name", text: $viewModel.jamfPolicy.selfServiceDisplayName)
                                        .textFieldStyle(.roundedBorder)
                                    HStack {
                                        TextField("Button Before", text: $viewModel.jamfPolicy.buttonNameBefore)
                                            .textFieldStyle(.roundedBorder)
                                        TextField("Button After", text: $viewModel.jamfPolicy.buttonNameAfter)
                                            .textFieldStyle(.roundedBorder)
                                    }
                                    TextField("Category", text: $viewModel.jamfPolicy.categoryName)
                                        .textFieldStyle(.roundedBorder)
                                    TextField("Description", text: $viewModel.jamfPolicy.description, axis: .vertical)
                                        .textFieldStyle(.roundedBorder)
                                        .lineLimit(3...6)
                                    Toggle("Force users to view the description before the policy runs", isOn: $viewModel.jamfPolicy.forceDescription)
                                    Toggle("Display notifications for the policy", isOn: $viewModel.jamfPolicy.displayNotification)
                                    Toggle("Include in Featured category", isOn: $viewModel.jamfPolicy.includeFeaturedCategory)
                                    Toggle("Include in Device Compliance category", isOn: $viewModel.jamfPolicy.includeDeviceComplianceCategory)
                                    Toggle("Display in Developer Tools", isOn: $viewModel.jamfPolicy.displayInDeveloperTools)
                                }
                            }

                            GroupBox("User Interaction") {
                                VStack(alignment: .leading, spacing: 10) {
                                    Toggle("Show in Jamf Pro Dashboard", isOn: $viewModel.jamfPolicy.showInJamfProDashboard)
                                    TextField("Start Message", text: $viewModel.jamfPolicy.startMessage, axis: .vertical)
                                        .textFieldStyle(.roundedBorder)
                                        .lineLimit(2...4)
                                    TextField("Deferral Type", text: $viewModel.jamfPolicy.deferralType)
                                        .textFieldStyle(.roundedBorder)
                                    TextField("Complete Message", text: $viewModel.jamfPolicy.completeMessage, axis: .vertical)
                                        .textFieldStyle(.roundedBorder)
                                        .lineLimit(2...4)
                                    TextField("Restart Message", text: $viewModel.jamfPolicy.restartMessage, axis: .vertical)
                                        .textFieldStyle(.roundedBorder)
                                        .lineLimit(2...4)
                                }
                            }

                            GroupBox("Execute Command") {
                                VStack(alignment: .leading, spacing: 10) {
                                    TextField("Command to execute as root", text: $viewModel.jamfPolicy.executeCommand, axis: .vertical)
                                        .textFieldStyle(.roundedBorder)
                                        .lineLimit(2...4)
                                    HStack {
                                        Button("Use for Xcode Install Command") {
                                            viewModel.applyJamfPolicyCommandToXcodeInstall()
                                        }
                                        .buttonStyle(.bordered)
                                        Button("Copy Execute Command") {
                                            viewModel.copyToClipboard(viewModel.jamfPolicy.executeCommand, label: "Jamf execute command")
                                        }
                                        .buttonStyle(.bordered)
                                        Spacer()
                                    }
                                }
                            }

                            GroupBox("Export Summary") {
                                VStack(alignment: .leading, spacing: 10) {
                                    Text(viewModel.jamfPolicyExportSummary)
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                        .frame(maxWidth: .infinity, alignment: .leading)
                                        .textSelection(.enabled)
                                    HStack {
                                        Button("Copy Summary") {
                                            viewModel.copyToClipboard(viewModel.jamfPolicyExportSummary, label: "Jamf policy export summary")
                                        }
                                        .buttonStyle(.bordered)
                                        Spacer()
                                    }
                                }
                            }

                            GroupBox("Generated Policy Templates") {
                                VStack(alignment: .leading, spacing: 12) {
                                    ForEach(viewModel.jamfPolicyTemplates) { template in
                                        VStack(alignment: .leading, spacing: 8) {
                                            Text(template.displayName)
                                                .font(.headline)
                                            Text("Trigger: \(template.customTrigger)")
                                                .font(.caption)
                                                .foregroundStyle(.secondary)
                                            Text(template.summary)
                                                .font(.caption)
                                                .foregroundStyle(.secondary)
                                                .frame(maxWidth: .infinity, alignment: .leading)
                                                .textSelection(.enabled)
                                            HStack {
                                                Button("Copy Template") {
                                                    viewModel.copyToClipboard(template.summary, label: "\(template.displayName) template")
                                                }
                                                .buttonStyle(.bordered)
                                                Button("Copy Install URL") {
                                                    viewModel.copyToClipboard(template.installationURL, label: "\(template.displayName) install URL")
                                                }
                                                .buttonStyle(.bordered)
                                                Spacer()
                                            }
                                        }
                                        .padding(12)
                                        .frame(maxWidth: .infinity, alignment: .leading)
                                        .background(Color.secondary.opacity(0.08), in: RoundedRectangle(cornerRadius: 12))
                                    }
                                }
                            }

                            if let clipboardStatusMessage = viewModel.clipboardStatusMessage {
                                Text(clipboardStatusMessage)
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }

                    GroupBox("One-Script Setup") {
                        VStack(alignment: .leading, spacing: 12) {
                            Text("Use this when you want one local command that opens Jamf Self Service or the App Store, waits for Xcode to appear, prompts for an administrator password, accepts the Xcode license, then continues CLI tools and iOS simulator setup with visible progress percentages.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            VStack(alignment: .leading, spacing: 6) {
                                Text("Steps")
                                    .font(.headline)
                                ForEach(Array(viewModel.combinedLocalSetupSteps.enumerated()), id: \.offset) { index, step in
                                    Text("\(index + 1). \(step)")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                            }
                            Text(viewModel.combinedLocalSetupScript)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .textSelection(.enabled)
                            HStack {
                                Button("Use One-Script Setup") {
                                    viewModel.applyCombinedLocalSetupScript()
                                }
                                .buttonStyle(.bordered)
                                Button("Copy One-Script Setup") {
                                    viewModel.copyToClipboard(viewModel.combinedLocalSetupScript, label: "one-script local setup command")
                                }
                                .buttonStyle(.bordered)
                                Spacer()
                            }
                        }
                    }

                    GroupBox("Commands") {
                        VStack(alignment: .leading, spacing: 14) {
                            commandField(
                                title: "Xcode install command",
                                text: $viewModel.xcodeInstallCommand,
                                placeholder: "/usr/local/bin/jamf policy -event install-xcode",
                                note: viewModel.installMode == .appStore
                                    ? "In App Store mode, Xcode.app uses Apple’s listing instead of this command. This field is mainly used in Jamf / Custom Command mode."
                                    : "Use a Jamf custom trigger or other command that installs or updates Xcode.app."
                            )
                            commandField(
                                title: "Command line tools command",
                                text: $viewModel.commandLineToolsCommand,
                                placeholder: "/usr/bin/xcodebuild -runFirstLaunch",
                                note: "The default command prompts for an administrator password, then sets xcode-select, accepts the Xcode license, and runs first-launch setup."
                            )
                            commandField(
                                title: "Simulator runtime command",
                                text: $viewModel.simulatorRuntimeCommand,
                                placeholder: "/usr/bin/xcodebuild -downloadPlatform iOS",
                                note: "Downloads the selected simulator platform when the installed Xcode supports it."
                            )
                        }
                    }

                    GroupBox("Uninstall Commands") {
                        VStack(alignment: .leading, spacing: 14) {
                            Text("These commands are destructive outside Dry Run mode. Review them carefully before using the uninstall button.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            commandField(
                                title: "Xcode uninstall command",
                                text: $viewModel.xcodeUninstallCommand,
                                placeholder: "/bin/rm -rf /Applications/Xcode.app",
                                note: "Removes the Xcode application bundle from /Applications. The default command prompts for an administrator password."
                            )
                            commandField(
                                title: "CLI tools uninstall command",
                                text: $viewModel.commandLineToolsUninstallCommand,
                                placeholder: "/bin/rm -rf /Library/Developer/CommandLineTools",
                                note: "Removes the standalone Command Line Tools directory when it exists."
                            )
                            commandField(
                                title: "Simulator uninstall command",
                                text: $viewModel.simulatorUninstallCommand,
                                placeholder: "Provide a command for your environment",
                                note: "Set the exact cleanup command your team wants to use for simulator runtimes before running uninstall."
                            )
                        }
                    }

                    GroupBox("Uninstall Preview") {
                        VStack(alignment: .leading, spacing: 12) {
                            Text("These are the currently detected local paths tied to the selected components. The uninstall button will use the commands above, so this preview helps you confirm what exists before you remove anything.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            ForEach(viewModel.uninstallPreviewItems) { item in
                                VStack(alignment: .leading, spacing: 8) {
                                    Text(item.component.title)
                                        .font(.headline)
                                    if item.hasDetectedPaths {
                                        ForEach(item.paths, id: \.self) { path in
                                            Text(path)
                                                .font(.caption)
                                                .foregroundStyle(.secondary)
                                                .textSelection(.enabled)
                                        }
                                    } else {
                                        Text("No installed path was detected automatically for this component.")
                                            .font(.caption)
                                            .foregroundStyle(.secondary)
                                    }
                                    Text("Command: \(item.command.isEmpty ? "<not configured>" : item.command)")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                        .textSelection(.enabled)
                                }
                                .padding(12)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(Color.secondary.opacity(0.08), in: RoundedRectangle(cornerRadius: 12))
                            }
                        }
                    }

                    GroupBox("Backup / Fallback") {
                        VStack(alignment: .leading, spacing: 14) {
                            Toggle("Require admin approval before running a fallback command", isOn: $viewModel.allowBrewFallback)
                            Text("Homebrew is not a direct replacement for every Apple install path. Configure only the backup commands your admin actually wants to allow.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            commandField(
                                title: "Xcode fallback command",
                                text: $viewModel.xcodeFallbackCommand,
                                placeholder: "brew install <backup-package>",
                                note: "Optional backup command if the primary Xcode.app step fails."
                            )
                            commandField(
                                title: "CLI tools fallback command",
                                text: $viewModel.commandLineToolsFallbackCommand,
                                placeholder: "brew install <backup-package>",
                                note: "Optional backup command if the primary command line tools step fails."
                            )
                            commandField(
                                title: "Simulator fallback command",
                                text: $viewModel.simulatorFallbackCommand,
                                placeholder: "brew install <backup-package>",
                                note: "Optional backup command if the primary simulator step fails."
                            )
                        }
                    }

                    VStack(alignment: .leading, spacing: 8) {
                        Text(viewModel.statusTitle)
                            .font(.title3)
                            .fontWeight(.medium)
                        Text(viewModel.statusDetail)
                            .foregroundStyle(.secondary)
                            .fixedSize(horizontal: false, vertical: true)
                    }

                    GroupBox("Workflow Steps") {
                        VStack(alignment: .leading, spacing: 10) {
                            if viewModel.workflowDisplaySteps.isEmpty {
                                Text("Choose components and start a workflow to see step-by-step progress here.")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            } else {
                                ForEach(viewModel.workflowDisplaySteps) { step in
                                    VStack(alignment: .leading, spacing: 6) {
                                        HStack(alignment: .top) {
                                            Text("\(step.index + 1). \(step.title)")
                                                .font(.headline)
                                            Spacer()
                                            Text(step.state.title)
                                                .font(.caption)
                                                .fontWeight(.semibold)
                                                .padding(.horizontal, 8)
                                                .padding(.vertical, 4)
                                                .background(stepStatusColor(for: step.state).opacity(0.16), in: Capsule())
                                        }
                                        Text(step.detail)
                                            .font(.caption)
                                            .foregroundStyle(.secondary)
                                            .fixedSize(horizontal: false, vertical: true)
                                    }
                                    .padding(12)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                    .background(Color.secondary.opacity(0.08), in: RoundedRectangle(cornerRadius: 12))
                                }
                            }
                        }
                    }

                    GroupBox("Progress") {
                        VStack(alignment: .leading, spacing: 12) {
                            if let progressValue = viewModel.progressValue {
                                ProgressView(value: progressValue)
                                    .tint(statusColor)
                            } else if viewModel.isBusy {
                                ProgressView()
                                    .controlSize(.large)
                                    .tint(statusColor)
                            } else {
                                ProgressView(value: 0)
                                    .opacity(0.35)
                            }
                            Text(progressHint)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }

                    HStack {
                        Button("Start") {
                            viewModel.requestInstallConfirmation()
                        }
                        .buttonStyle(.borderedProminent)
                        .disabled(!viewModel.canStartInstall)

                        Button("Uninstall Selected") {
                            viewModel.requestUninstallConfirmation()
                        }
                        .buttonStyle(.bordered)
                        .disabled(!viewModel.canStartUninstall)

                        Button("Reset") {
                            viewModel.resetState()
                        }
                        .buttonStyle(.bordered)

                        Spacer()
                    }
                }
                .frame(maxWidth: .infinity, alignment: .topLeading)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .alert(item: $viewModel.pendingFallbackApproval) { approval in
            Alert(
                title: Text("Admin approval required"),
                message: Text("\(approval.component.title) failed with: \(approval.reason)\n\nRun fallback command?\n\n\(approval.command)"),
                primaryButton: .default(Text("Approve"), action: {
                    viewModel.approveFallback()
                }),
                secondaryButton: .cancel(Text("Decline"), action: {
                    viewModel.declineFallback()
                })
            )
        }
    }

    private var assistantPanel: some View {
        GroupBox("Query / Explain") {
            VStack(alignment: .leading, spacing: 14) {
                Text("Ask local questions about installed Xcodes, update status, selected components, current workflow, fallback behavior, or recent activity.")
                    .foregroundStyle(.secondary)
                HStack(spacing: 12) {
                    TextField("Example: which components are selected?", text: $viewModel.queryText)
                        .textFieldStyle(.roundedBorder)
                    Button("Ask") {
                        viewModel.submitQuery()
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(!viewModel.canSubmitQuery)
                }
                VStack(alignment: .leading, spacing: 8) {
                    Text(viewModel.queryResponse.title)
                        .font(.headline)
                    Text(viewModel.queryResponse.body)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .textSelection(.enabled)
                }
                .padding(14)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color.secondary.opacity(0.08), in: RoundedRectangle(cornerRadius: 12))
                VStack(alignment: .leading, spacing: 6) {
                    Text("Suggested prompts")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    Text("• what is installed\n• is Xcode up to date\n• show policy url\n• what is the current status\n• which components are selected\n• describe fallback behavior\n• show recent activity")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
        .frame(maxWidth: .infinity, maxHeight: 260)
    }

    private var logPanel: some View {
        GroupBox("Activity Log") {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 10) {
                    ForEach(viewModel.filteredLogs) { entry in
                        HStack(alignment: .top, spacing: 12) {
                            Text(Self.timestampFormatter.string(from: entry.timestamp))
                                .font(.caption)
                                .foregroundStyle(.secondary)
                                .monospacedDigit()
                                .frame(width: 90, alignment: .leading)
                            Text(entry.message)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .textSelection(.enabled)
                        }
                        .padding(.vertical, 2)
                    }
                    if viewModel.filteredLogs.isEmpty {
                        Text(viewModel.logs.isEmpty ? "No activity yet." : "No log entries match the current search.")
                            .foregroundStyle(.secondary)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .frame(maxWidth: .infinity, maxHeight: 260)
    }

    private func commandField(title: String, text: Binding<String>, placeholder: String, note: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title)
                .font(.headline)
            TextField(placeholder, text: text)
                .textFieldStyle(.roundedBorder)
            Text(note)
                .font(.caption)
                .foregroundStyle(.secondary)
        }
    }

    private func labeledValue(title: String, value: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(.headline)
            Text(value)
                .font(.caption)
                .foregroundStyle(.secondary)
                .textSelection(.enabled)
        }
    }

    private func copyableValue(title: String, value: String, copyLabel: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(title)
                    .font(.headline)
                Spacer()
                Button("Copy") {
                    viewModel.copyToClipboard(value, label: copyLabel)
                }
                .buttonStyle(.bordered)
            }
            Text(value)
                .font(.caption)
                .foregroundStyle(.secondary)
                .textSelection(.enabled)
        }
    }

    private func selectionBinding(for component: InstallComponent) -> Binding<Bool> {
        Binding(
            get: { viewModel.isSelected(component) },
            set: { viewModel.setSelected(component, selected: $0) }
        )
    }

    private var progressHint: String {
        switch viewModel.installMode {
        case .dryRun:
            return "Dry Run simulates Xcode, CLI tool, and simulator install steps so you can validate the workflow, step list, and progress UI safely."
        case .appStore:
            return "App Store mode can open Xcode’s listing and still run local CLI or simulator steps, but Apple does not expose a precise public download percentage for Xcode installs."
        case .customCommand:
            return "If your commands print progress text like 42%, the app will translate that into the progress bar automatically and update the workflow step list."
        }
    }

    private func stepStatusColor(for state: WorkflowDisplayStepState) -> Color {
        switch state {
        case .pending:
            return .secondary
        case .active:
            return .blue
        case .completed:
            return .green
        case .failed:
            return .red
        }
    }

    private var statusColor: Color {
        switch viewModel.phase {
        case .idle:
            return .gray
        case .preparing:
            return .blue
        case .installing:
            return .orange
        case .waitingForExternalInstall:
            return .purple
        case .succeeded:
            return .green
        case .failed:
            return .red
        }
    }

    private var versionAssessmentColor: Color {
        switch viewModel.versionAssessment {
        case .upToDate:
            return .green
        case .updateAvailable:
            return .orange
        case .aheadOfStore:
            return .blue
        case .checking:
            return .purple
        case .noInstall:
            return .gray
        case .unknown, .unavailable:
            return .secondary
        }
    }

    private var statusSymbol: String {
        switch viewModel.phase {
        case .idle:
            return "pause.circle"
        case .preparing:
            return "gearshape"
        case .installing:
            return "arrow.down.circle"
        case .waitingForExternalInstall:
            return "app.badge"
        case .succeeded:
            return "checkmark.circle"
        case .failed:
            return "xmark.octagon"
        }
    }

    private var confirmMessage: String {
        let components = viewModel.selectedComponentsSorted.map(\.title).joined(separator: ", ")
        switch viewModel.installMode {
        case .dryRun:
            return "Start a dry run simulation for: \(components)? No software changes will be made."
        case .appStore:
            return "Start the App Store handoff and local workflow for: \(components)?"
        case .customCommand:
            return "Run the configured commands for: \(components)?"
        }
    }

    private var uninstallConfirmMessage: String {
        let components = viewModel.selectedComponentsSorted.map(\.title).joined(separator: ", ")
        if viewModel.installMode == .dryRun {
            return "Start a dry run uninstall simulation for: \(components)? No files will be removed."
        }
        return "Run the configured uninstall commands for: \(components)? This can remove apps and files from the Mac."
    }

    private func versionStatusText(for item: InstalledXcode) -> String {
        guard let latest = viewModel.latestXcodeVersion?.version else {
            return viewModel.isCheckingLatestVersion ? "Checking latest available version" : "Latest available version unknown"
        }

        switch item.version.compare(latest, options: .numeric) {
        case .orderedSame:
            return "Up to date"
        case .orderedAscending:
            return "Update available (latest: \(latest))"
        case .orderedDescending:
            return "Installed version is newer than current App Store result"
        }
    }

    private func versionStatusColor(for item: InstalledXcode) -> Color {
        guard let latest = viewModel.latestXcodeVersion?.version else {
            return .secondary
        }

        switch item.version.compare(latest, options: .numeric) {
        case .orderedSame:
            return .green
        case .orderedAscending:
            return .orange
        case .orderedDescending:
            return .blue
        }
    }

    private static let timestampFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm:ss"
        return formatter
    }()
}
