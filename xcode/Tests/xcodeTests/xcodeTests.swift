import XCTest
@testable import xcode

final class xcodeTests: XCTestCase {
    func testNumericPolicyConvertsToJamfExecuteURL() {
        XCTAssertEqual(
            JamfPolicyConfiguration.installationURL(from: "660"),
            "jamfselfservice://content?entity=policy&id=660&action=execute"
        )
    }

    func testJamfExecuteURLIsPreserved() {
        let url = "jamfselfservice://content?entity=policy&id=6338&action=execute"
        XCTAssertEqual(JamfPolicyConfiguration.installationURL(from: url), url)
    }

    @MainActor
    func testCombinedScriptUsesJamfPoliciesAndSkipsLocalPrivilegedCommands() {
        let viewModel = InstallerViewModel()
        viewModel.policy.xcodePolicy = "jamfselfservice://content?entity=policy&id=100&action=execute"
        viewModel.policy.commandLineToolsPolicy = "660"
        viewModel.policy.xcodeLicensePolicy = "6338"
        viewModel.policy.simulatorRuntimePolicy = "7000"
        viewModel.installSimulatorRuntime = true

        let script = viewModel.combinedScriptBody

        XCTAssertTrue(script.contains("jamfselfservice://content?entity=policy&id=100&action=execute"))
        XCTAssertTrue(script.contains("jamfselfservice://content?entity=policy&id=660&action=execute"))
        XCTAssertTrue(script.contains("jamfselfservice://content?entity=policy&id=6338&action=execute"))
        XCTAssertTrue(script.contains("jamfselfservice://content?entity=policy&id=7000&action=execute"))
        XCTAssertTrue(script.contains("Skipping local xcode-select (Jamf-only flow)"))
        XCTAssertTrue(script.contains("Skipping local xcodebuild -runFirstLaunch (Jamf-only flow)"))
        XCTAssertTrue(script.contains("Skipping local simulator download (Jamf-only flow)"))
        XCTAssertFalse(script.contains("with administrator privileges"))
        XCTAssertFalse(script.contains("osascript"))
        XCTAssertFalse(script.contains("sudo"))
    }

    @MainActor
    func testResolvedPolicyRowsOnlyIncludeValidPolicies() {
        let viewModel = InstallerViewModel()
        viewModel.policy.xcodePolicy = "100"
        viewModel.policy.commandLineToolsPolicy = ""
        viewModel.policy.xcodeLicensePolicy = "6338"

        let rows = viewModel.resolvedPolicyRows

        XCTAssertEqual(rows.count, 2)
        XCTAssertEqual(rows.map(\.label), ["Xcode.app", "Xcode License"])
    }

    @MainActor
    func testActiveStepExposesReopenPolicyAction() {
        let viewModel = InstallerViewModel()
        viewModel.policy.xcodePolicy = "100"
        viewModel.policy.commandLineToolsPolicy = "660"
        viewModel.progress = 0.45
        viewModel.status = "45% Opening Jamf Self Service for Command Line Tools"
        viewModel.isRunning = true

        XCTAssertTrue(viewModel.canReopenActivePolicy)
        XCTAssertEqual(viewModel.activePolicyButtonTitle, "Re-open Command Line Tools policy")
    }
}
