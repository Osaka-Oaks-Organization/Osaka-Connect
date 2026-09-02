// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "xcode",
    platforms: [
        .macOS(.v13),
    ],
    products: [
        .executable(name: "XcodeInstaller", targets: ["xcode"]),
    ],
    targets: [
        .executableTarget(
            name: "xcode",
            path: "Sources/xcode"
        ),
        .testTarget(
            name: "xcodeTests",
            dependencies: ["xcode"],
            path: "Tests/xcodeTests"
        ),
    ]
)
