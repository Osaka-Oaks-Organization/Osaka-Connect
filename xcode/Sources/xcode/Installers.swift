import AppKit
import Foundation

protocol InstallerBackend {
    func run() -> AsyncThrowingStream<InstallerEvent, Error>
}

struct DryRunInstaller: InstallerBackend {
    let component: InstallComponent
    let kind: WorkflowKind

    func run() -> AsyncThrowingStream<InstallerEvent, Error> {
        AsyncThrowingStream { continuation in
            Task {
                continuation.yield(.status(title: "Preparing \(component.title)", detail: dryRunDescription(for: component)))
                try await Task.sleep(for: .seconds(0.5))

                let phases = dryRunPhases(for: component)
                for (detail, progress) in phases {
                    continuation.yield(.progress(value: progress, detail: detail))
                    try await Task.sleep(for: .seconds(0.7))
                }

                continuation.yield(.completed(detail: "Dry run finished for \(component.title). No software changes were made."))
                continuation.finish()
            }
        }
    }

    private func dryRunDescription(for component: InstallComponent) -> String {
        switch kind {
        case .install:
            return component.description
        case .uninstall:
            return "Simulate removing \(component.title) without changing any software."
        }
    }

    private func dryRunPhases(for component: InstallComponent) -> [(String, Double)] {
        switch kind {
        case .install:
            switch component {
            case .xcodeApp:
                return [
                    ("Planning App Store handoff for Xcode.app", 0.2),
                    ("Validating free space for Xcode.app", 0.45),
                    ("Simulating Xcode.app download", 0.7),
                    ("Simulating Xcode.app installation", 1.0),
                ]
            case .commandLineTools:
                return [
                    ("Checking developer tool prerequisites", 0.3),
                    ("Simulating first-launch package installation", 0.65),
                    ("Simulating command line tools completion", 1.0),
                ]
            case .iosSimulator:
                return [
                    ("Checking Xcode simulator platform availability", 0.25),
                    ("Simulating iOS runtime download", 0.6),
                    ("Simulating simulator runtime installation", 1.0),
                ]
            }
        case .uninstall:
            switch component {
            case .xcodeApp:
                return [
                    ("Checking whether Xcode.app is present", 0.25),
                    ("Simulating removal of /Applications/Xcode.app", 0.65),
                    ("Simulating cleanup of Xcode.app support files", 1.0),
                ]
            case .commandLineTools:
                return [
                    ("Checking for Command Line Tools assets", 0.3),
                    ("Simulating removal of /Library/Developer/CommandLineTools", 0.7),
                    ("Simulating command line tools cleanup", 1.0),
                ]
            case .iosSimulator:
                return [
                    ("Checking simulator runtime usage", 0.25),
                    ("Simulating simulator runtime cleanup", 0.65),
                    ("Simulating simulator artifact removal", 1.0),
                ]
            }
        }
    }
}

struct ShellCommandInstaller: InstallerBackend {
    let title: String
    let command: String

    func run() -> AsyncThrowingStream<InstallerEvent, Error> {
        AsyncThrowingStream { continuation in
            let process = Process()
            let pipe = Pipe()

            continuation.onTermination = { _ in
                if process.isRunning {
                    process.terminate()
                }
            }

            Task {
                let trimmedCommand = command.trimmingCharacters(in: .whitespacesAndNewlines)
                guard !trimmedCommand.isEmpty else {
                    continuation.finish(throwing: InstallerError.invalidCommand)
                    return
                }

                process.executableURL = URL(fileURLWithPath: "/bin/zsh")
                process.arguments = ["-lc", trimmedCommand]
                process.standardOutput = pipe
                process.standardError = pipe

                continuation.yield(.status(title: title, detail: trimmedCommand))

                do {
                    try process.run()

                    for try await rawLine in pipe.fileHandleForReading.bytes.lines {
                        let line = rawLine.trimmingCharacters(in: .whitespacesAndNewlines)
                        guard !line.isEmpty else { continue }
                        if let progress = ProgressParser.extractProgress(from: line) {
                            continuation.yield(.progress(value: progress, detail: line))
                        } else {
                            continuation.yield(.status(title: title, detail: line))
                        }
                    }

                    process.waitUntilExit()
                    if process.terminationStatus == 0 {
                        continuation.yield(.completed(detail: "\(title) finished successfully."))
                        continuation.finish()
                    } else {
                        continuation.finish(throwing: InstallerError.commandFailed(code: process.terminationStatus))
                    }
                } catch {
                    continuation.finish(throwing: error)
                }
            }
        }
    }
}

struct SelfServiceInstaller: InstallerBackend {
    let url: String

    func run() -> AsyncThrowingStream<InstallerEvent, Error> {
        AsyncThrowingStream { continuation in
            Task {
                continuation.yield(.status(title: "Opening Jamf Self Service", detail: "Handing off to the configured Xcode policy URL."))
                let opened = await MainActor.run {
                    guard let primary = URL(string: url) else {
                        return false
                    }
                    return NSWorkspace.shared.open(primary)
                }

                if opened {
                    continuation.yield(.completed(detail: "Jamf Self Service was opened. This app will keep watching /Applications for a new or updated Xcode install."))
                    continuation.finish()
                } else {
                    continuation.finish(throwing: InstallerError.unableToOpenAppStore)
                }
            }
        }
    }
}

struct AppStoreInstaller: InstallerBackend {
    func run() -> AsyncThrowingStream<InstallerEvent, Error> {
        AsyncThrowingStream { continuation in
            Task {
                continuation.yield(.status(title: "Opening the Mac App Store", detail: "Handing off to Apple’s Xcode listing."))
                let opened = await MainActor.run {
                    let primary = URL(string: "macappstore://apps.apple.com/app/id497799835")!
                    let fallback = URL(string: "https://apps.apple.com/app/id497799835")!
                    return NSWorkspace.shared.open(primary) || NSWorkspace.shared.open(fallback)
                }

                if opened {
                    continuation.yield(.completed(detail: "The App Store was opened. This app will keep watching /Applications for a new or updated Xcode install."))
                    continuation.finish()
                } else {
                    continuation.finish(throwing: InstallerError.unableToOpenAppStore)
                }
            }
        }
    }
}
