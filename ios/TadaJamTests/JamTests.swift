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
        await jam.ready.value
        try await home()
    }

    private func home() async throws {
        jam.load()
        // Not the page that is going away: a mark on it must be gone.
        try await until("the home page", seconds: 60) { try await self.js("return !window.stale && document.querySelectorAll('img').length > 20") as? Bool == true }
        _ = try await js("window.stale = true; window.wrong = []; addEventListener('error', (e) => { if (!String(e.message).includes('ResizeObserver loop')) window.wrong.push(e.message) }); const log = console.error; console.error = (...a) => { if (String(a[0]).includes('[jam-shell] crash')) window.wrong.push(String(a[1])); log(...a) }; addEventListener('unhandledrejection', (e) => window.wrong.push(String(e.reason))); return true")
    }

    private func js(_ body: String) async throws -> Any? {
        // The Objective-C call under WebKit's Swift one, whose library a test bundle cannot load in an iOS 18 simulator.
        try await withCheckedThrowingContinuation { (done: CheckedContinuation<Any?, Error>) in
            page.__callAsyncJavaScript(body, arguments: [:], inFrame: nil, in: .page) { value, error in
                if let error { done.resume(throwing: error) } else { done.resume(returning: value) }
            }
        }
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
            _ = try? await js("location.hash = ''; return true")
            do { try await until("home before \(key)", seconds: 60) { try await self.js("return !document.querySelector('.jam-shell')") as? Bool == true } } catch { XCTFail("\(error)"); try await home() }
            _ = try await js("window.wrong.length = 0; location.hash = '#/play/\(key)'; return true")
            do {
                let drawn = "const c = document.querySelector('.jam-mount canvas, .jam-mount svg'); return !!c && c.getBoundingClientRect().width > 100"
                // A simulator in CI draws without a GPU: a heavy game's first frame takes it far longer than the wait it needs on a phone.
                try await until(key, seconds: 90) { try await self.js(drawn) as? Bool == true }
                try await Task.sleep(for: .milliseconds(700))
                let still = try await js(drawn) as? Bool
                XCTAssertEqual(still, true, key)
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
        do {
            try await until("the demo", seconds: 60) {
                try await self.js("return !!document.querySelector('iframe')?.contentDocument?.querySelector('canvas')") as? Bool == true
            }
        } catch {
            let found = try? await js("const f = document.querySelector('iframe'), d = f?.contentDocument; return JSON.stringify({ hash: location.hash, frame: f?.src ?? null, at: f ? String(f.contentWindow?.location.href) : null, state: d?.readyState, html: d?.documentElement?.outerHTML.slice(0, 1500), wrong: window.wrong })")
            XCTFail("\(error): \(found.flatMap { $0 as? String } ?? "no answer")")
        }
    }

    func testSavesComeBackWhenTheWebViewLosesThem() async throws {
        _ = try await js("localStorage.setItem('tada-jam:slot:test', '{\"a\":1}'); return true")
        try await until("the mirror") { self.jam.saves.entries["tada-jam:slot:test"] == "{\"a\":1}" }
        await WKWebsiteDataStore.default().removeData(ofTypes: [WKWebsiteDataTypeLocalStorage], modifiedSince: .distantPast)
        try await home()
        let back = try await js("return localStorage.getItem('tada-jam:slot:test')") as? String
        XCTAssertEqual(back, "{\"a\":1}")
        // After a crash the web view can be behind the file.
        _ = try await js("localStorage.setItem('tada-jam:slot:test', 'new'); return true")
        try await until("the newer save") { self.jam.saves.entries["tada-jam:slot:test"] == "new" }
        _ = try await js("localStorage['tada-jam:slot:test'] = 'old'; localStorage['tada:rev'] = '0'; return true")
        try await home()
        let newer = try await js("return localStorage.getItem('tada-jam:slot:test')") as? String
        XCTAssertEqual(newer, "new")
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
