import Foundation

struct LatestXcodeVersionService {
    private let session: URLSession
    private let lookupURL = URL(string: "https://itunes.apple.com/lookup?id=497799835")!

    init(session: URLSession = .shared) {
        self.session = session
    }

    func fetchLatestVersion() async throws -> LatestXcodeVersion {
        let (data, _) = try await session.data(from: lookupURL)
        let response = try JSONDecoder().decode(LookupResponse.self, from: data)
        guard let app = response.results.first else {
            throw URLError(.badServerResponse)
        }
        return LatestXcodeVersion(name: app.trackName, version: app.version, fetchedAt: Date())
    }
}

private struct LookupResponse: Decodable {
    let results: [LookupResult]
}

private struct LookupResult: Decodable {
    let trackName: String
    let version: String
}
