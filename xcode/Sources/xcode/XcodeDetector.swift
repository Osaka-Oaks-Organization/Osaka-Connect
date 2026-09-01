import Foundation

struct XcodeDetector {
    func discover(fileManager: FileManager = .default) -> [InstalledXcode] {
        let applicationsURL = URL(fileURLWithPath: "/Applications", isDirectory: true)
        guard let appURLs = try? fileManager.contentsOfDirectory(
            at: applicationsURL,
            includingPropertiesForKeys: nil,
            options: [.skipsHiddenFiles]
        ) else {
            return []
        }

        return appURLs
            .filter(Self.isCandidateApp)
            .compactMap(loadInstalledXcode)
            .sorted { lhs, rhs in
                if lhs.name == rhs.name {
                    return lhs.version.compare(rhs.version, options: .numeric) == .orderedDescending
                }
                return lhs.name.localizedCaseInsensitiveCompare(rhs.name) == .orderedAscending
            }
    }

    static func isCandidateApp(_ url: URL) -> Bool {
        url.pathExtension == "app" && url.deletingPathExtension().lastPathComponent.hasPrefix("Xcode")
    }

    private func loadInstalledXcode(at url: URL) -> InstalledXcode? {
        let infoPlistURL = url.appendingPathComponent("Contents/Info.plist")
        guard let plist = NSDictionary(contentsOf: infoPlistURL) as? [String: Any] else {
            return nil
        }

        let name = (plist["CFBundleDisplayName"] as? String)
            ?? (plist["CFBundleName"] as? String)
            ?? url.deletingPathExtension().lastPathComponent
        let version = (plist["CFBundleShortVersionString"] as? String) ?? "Unknown"
        let build = (plist["ProductBuildVersion"] as? String)
            ?? (plist["DTXcodeBuild"] as? String)
            ?? "Unknown"

        return InstalledXcode(
            name: name,
            version: version,
            build: build,
            path: url.path
        )
    }
}
