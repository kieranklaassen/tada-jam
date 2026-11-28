import WebKit
import XCTest
@testable import TadaJam

/// The app itself, running in the simulator with the real build inside it.
@MainActor
final class JamTests: XCTestCase {
    private var jam: JamViewController!
    private var page: WKWebView { jam.webView }

    override func setUp() async throws {
        let scene = try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene)
        jam = try XCTUnwrap(scene.windows.first?.rootViewController as? JamViewController)
        try await home()
    }

    private func home() async throws {
        jam.load()
        // Not the page that is going away: a mark on it must be gone.
        try await until("the home page", seconds: 60) { try await self.js("return !window.stale && document.querySelectorAll('img').length > 20") as? Bool == true }
        _ = try await js("window.stale = true; window.wrong = []; addEventListener('error', (e) => window.wrong.push(e.message)); addEventListener('unhandledrejection', (e) => window.wrong.push(String(e.reason))); return true")
    }

    private func js(_ body: String) async throws -> Any? {
        try await page.callAsyncJavaScript(body, arguments: [:], in: nil, contentWorld: .page)
    }

    private func until(_ what: String, seconds: Double = 20, _ met: () async throws -> Bool) async throws {
        let end = Date().addingTimeInterval(seconds)
        while Date() < end {
            if (try? await met()) == true { return }
            try await Task.sleep(for: .milliseconds(100))
        }
        throw Missing(what: what)
    }
    private struct Missing: Error, CustomStringConvertible {
        let what: String
        var description: String { "never came: \(what)" }
    }

    /// The simulator reads the Mac's disk, so the games are the repo's own folders.
    private func gameKeys() throws -> [String] {
        let games = URL(filePath: #filePath).deletingLastPathComponent().appending(path: "../../games").standardizedFileURL
        return try FileManager.default.contentsOfDirectory(at: games, includingPropertiesForKeys: nil)
            .filter { FileManager.default.fileExists(atPath: $0.appending(path: "index.ts").path) }
            .map(\.lastPathComponent).sorted()
    }

    func testEveryGameOpensFromTheApp() async throws {
        let keys = try gameKeys()
        XCTAssertGreaterThan(keys.count, 50)
        for key in keys {
            _ = try await js("window.wrong.length = 0; location.hash = '#/play/\(key)'; return true")
            do {
                try await until(key) {
                    try await self.js("const c = document.querySelector('.jam-mount canvas, .jam-mount svg'); return !!c && c.getBoundingClientRect().width > 100") as? Bool == true
                }
                try await Task.sleep(for: .milliseconds(700))
                let wrong = try await js("return window.wrong.join(' | ')") as? String ?? "page gone"
                XCTAssertEqual(wrong, "", key)
                XCTAssertTrue(jam.playing, key)
            } catch {
                XCTFail("\(key): \(error)")
                // iOS may have ended the page; go on with the next game.
                try await home()
            }
        }
    }

    func testADemoPlaysInItsFrame() async throws {
        let key = try await js("const c = await (await fetch('lab/arcade/catalog.json')).json(); return c.groups[0].demos[0].key") as? String
        _ = try await js("location.hash = '#/demo/\(try XCTUnwrap(key))'; return true")
        try await until("the demo") {
            try await self.js("return !!document.querySelector('iframe')?.contentDocument?.querySelector('canvas')") as? Bool == true
        }
    }

    func testSavesComeBackWhenTheWebViewLosesThem() async throws {
        _ = try await js("localStorage.setItem('tada-jam:slot:test', '{\"a\":1}'); return true")
        try await until("the mirror") { self.jam.saves.entries["tada-jam:slot:test"] == "{\"a\":1}" }
        await WKWebsiteDataStore.default().removeData(ofTypes: [WKWebsiteDataTypeLocalStorage], modifiedSince: .distantPast)
        try await home()
        let back = try await js("return localStorage.getItem('tada-jam:slot:test')") as? String
        XCTAssertEqual(back, "{\"a\":1}")
        _ = try await js("localStorage.removeItem('tada-jam:slot:test'); return true")
        try await until("the removal") { self.jam.saves.entries["tada-jam:slot:test"] == nil }
    }

    func testNothingLeavesTheDevice() async throws {
        // no-cors would be answered, were it not blocked.
        let answer = try await js("try { await fetch('https://example.com/', { mode: 'no-cors' }); return 'answered' } catch { return 'blocked' }") as? String
        XCTAssertEqual(answer, "blocked")
        _ = try await js("location.href = 'https://example.com/'; return true")
        try await Task.sleep(for: .seconds(1))
        XCTAssertEqual(page.url?.scheme, BundleSchemeHandler.scheme)
    }

    func testTheHomePageIsNotPlaying() {
        XCTAssertFalse(jam.playing)
    }
}
