import WebKit
import XCTest
#if WALDORF
@testable import Waldorf
#else
@testable import TadaJam
#endif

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
        // The page that is going away gets a mark first, also the one the app opened by itself: it can take a moment to go.
        _ = try? await js("window.stale = true; return true")
        jam.load()
        try await until("the home page", seconds: 60) { try await self.js("return !window.stale && (document.querySelectorAll('img').length > 20 || !!document.querySelector('[data-native-home]'))") as? Bool == true }
        _ = try await js("window.wrong = []; window.lost = 0; addEventListener('webglcontextlost', () => { window.lost++ }, true); addEventListener('error', (e) => { if (!String(e.message).includes('ResizeObserver loop')) window.wrong.push(e.message) }); const log = console.error; console.error = (...a) => { if (String(a[0]).includes('[jam-shell] crash')) window.wrong.push(String(a[1])); log(...a) }; addEventListener('unhandledrejection', (e) => window.wrong.push(String(e.reason))); return true")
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

    private let repo = URL(filePath: #filePath).deletingLastPathComponent().appending(path: "../..").standardizedFileURL

    /// The simulator reads the Mac's disk, so the games are the repo's own: every folder, or the pictures on the Waldorf app's wall.
    private func gameKeys() throws -> [String] {
        #if WALDORF
        // games.test.ts holds the pictures on its wall to its list of games.
        return try FileManager.default.contentsOfDirectory(atPath: repo.appending(path: "apps/waldorf/covers").path)
            .filter { $0.hasSuffix(".webp") }.map { String($0.dropLast(5)) }.sorted()
        #else
        return try FileManager.default.contentsOfDirectory(at: repo.appending(path: "games"), includingPropertiesForKeys: nil)
            .filter { FileManager.default.fileExists(atPath: $0.appending(path: "index.ts").path) }
            .map(\.lastPathComponent).sorted()
        #endif
    }

    #if WALDORF
    func testAGameOffTheListIsNotInTheApp() async throws {
        _ = try await js("location.hash = '#/play/fruit-slicer'; return true")
        try await Task.sleep(for: .seconds(1))
        let home = try await js("return !document.querySelector('.jam-shell') && !!document.querySelector('.wall')") as? Bool
        XCTAssertEqual(home, true)
        let demos = try await js("return (await fetch('lab/arcade/catalog.json')).status") as? Int
        XCTAssertEqual(demos, 404)
    }

    /// Both apps' Swift files are one folder, and an exception in the project keeps the jam's own colours and settings out.
    func testNothingOfTheJamsLookIsInTheApp() throws {
        var red: CGFloat = 1, green: CGFloat = 1, blue: CGFloat = 1
        try XCTUnwrap(UIColor(named: "Paper")).getRed(&red, green: &green, blue: &blue, alpha: nil)
        XCTAssertEqual([red, green, blue], [0, 0, 0])
        XCTAssertNil(Bundle.main.url(forResource: "Settings", withExtension: "bundle"))
    }
    #endif

    func testTheAppHasItsName() throws {
        let name = Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String
        #if WALDORF
        let config = try String(contentsOf: repo.appending(path: "ios/Config/Waldorf.xcconfig"), encoding: .utf8)
        XCTAssertEqual(name, try XCTUnwrap(config.firstMatch(of: #/APP_DISPLAY_NAME = (.+)/#)).1.description)
        #else
        XCTAssertEqual(name, "Tada Jam")
        #endif
    }

    func testEveryGameOpensFromTheApp() async throws {
        let keys = try gameKeys()
        #if WALDORF
        let shown = try await js("return document.querySelectorAll('.wall-frame').length") as? Int
        XCTAssertGreaterThan(keys.count, 20)
        XCTAssertEqual(shown, keys.count)
        #else
        XCTAssertGreaterThan(keys.count, 50)
        #endif
        for key in keys {
            _ = try? await js("location.hash = ''; return true")
            do { try await until("home before \(key)", seconds: 60) { try await self.js("return !document.querySelector('.jam-shell')") as? Bool == true } } catch { XCTFail("\(error)"); try await home() }
            let start = Date()
            _ = try await js("window.wrong.length = 0; window.lost = 0; location.hash = '#/play/\(key)'; return true")
            do {
                let drawn = "const c = document.querySelector('.jam-mount canvas, .jam-mount svg'); return !!c && c.getBoundingClientRect().width > 100"
                // A simulator in CI draws without a GPU: a heavy game's first frame takes it far longer than the wait it needs on a phone.
                try await until(key, seconds: 90) { try await self.js(drawn) as? Bool == true }
                let opened = Date().timeIntervalSince(start)
                // A pixel read back comes after all that was drawn. Without it a game that draws for long passes, and the next one waits for it and fails.
                _ = try await js("const g = document.createElement('canvas').getContext('2d'); g.fillRect(0, 0, 1, 1); return g.getImageData(0, 0, 1, 1).data[3]")
                let lost = try await js("return window.lost") as? Int ?? 0
                // In the log of a green run too: a game that gets slow here is the next one to fail.
                print("opened \(key) in \(String(format: "%.1f", opened)) s, drawn in \(String(format: "%.1f", Date().timeIntervalSince(start))) s, WebGL lost \(lost) times")
                try await Task.sleep(for: .milliseconds(700))
                let still = try await js(drawn) as? Bool
                XCTAssertEqual(still, true, key)
                let wrong = try await js("return window.wrong.join(' | ')") as? String ?? "page gone"
                XCTAssertEqual(wrong, "", key)
                XCTAssertTrue(jam.playing, key)
                XCTAssertEqual(jam.preferredScreenEdgesDeferringSystemGestures, .all, key)
            } catch {
                XCTFail("\(key): \(error)")
                // iOS may have ended the page; go on with the next game.
                try await home()
            }
        }
    }

    #if !WALDORF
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
    #endif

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
        // On the home page the iPad's own swipes at the edges work at once.
        XCTAssertEqual(jam.preferredScreenEdgesDeferringSystemGestures, [])
    }

    #if !WALDORF
    /// The home is SwiftUI's: the page hands over every game and demo, a picture opens its game, and the page's own
    /// way home brings the home back.
    func testTheHomeIsDrawnInSwift() async throws {
        let model = try XCTUnwrap(jam.home)
        try await until("the shelves", seconds: 30) { model.catalog.map { $0.shelves.flatMap(\.tiles).count > 50 } == true }
        XCTAssertTrue(jam.homeShown)
        let tiles = model.shelves.flatMap(\.tiles)
        XCTAssertEqual(Set(tiles.map(\.id)).count, tiles.count, "a picture is on two shelves")
        XCTAssertGreaterThan(tiles.filter { $0.picture != nil }.count, 50)
        let game = try XCTUnwrap(tiles.first { $0.demo != true })
        model.open(game, .zero)
        try await until("the game") { try await self.js("return location.hash") as? String == "#/play/\(game.key)" && !self.jam.homeShown }
        _ = try await js("location.hash = ''; return true")
        try await until("the home again") { self.jam.homeShown }
    }

    func testAnAgeChosenAtHomeIsTheGamesToo() async throws {
        let model = try XCTUnwrap(jam.home)
        model.choose(age: 7)
        try await until("the age in the page") { try await self.js("return JSON.parse(localStorage.getItem('tada-jam:prefs')).childAge") as? Int == 7 }
        XCTAssertEqual(HomeModel.age(fromPrefs: jam.saves.entries[HomeModel.prefsKey]), 7)
        model.choose(age: nil)
        try await until("any age") { try await self.js("return JSON.parse(localStorage.getItem('tada-jam:prefs')).childAge === null") as? Bool == true }
    }
    #endif
}
