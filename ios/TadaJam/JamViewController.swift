import SwiftUI
import UIKit
import WebKit

/// The jam, full screen, from files inside the app.
final class JamViewController: UIViewController {
    let saves: SaveMirror
    private(set) var webView: WKWebView!
    private(set) var haptics: Haptics!
    private let files: BundleSchemeHandler
    /// Done once the content rules stand and the home page was asked for.
    private(set) var ready: Task<Void, Never>!
    /// The jam's home, drawn in SwiftUI over the page (HomeView.swift). The Waldorf app keeps the page's own wall.
    private(set) var home: HomeModel?
    private var homeView: UIView?
    #if WALDORF
    static let drawsHome = false
    #else
    static let drawsHome = true
    #endif

    /// Nothing the page loads may come from anywhere but the app.
    static let blockRules = #"[{"trigger":{"url-filter":"^https?://"},"action":{"type":"block"}},{"trigger":{"url-filter":"^wss?://"},"action":{"type":"block"}}]"#

    init(saves: SaveMirror = .standard(), root: URL = Bundle.main.bundleURL.appending(path: "web")) {
        self.saves = saves
        files = BundleSchemeHandler(root: root)
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("made in code") }

    override var prefersStatusBarHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    // In a game a child's swipe at an edge plays the game, and leaving takes a second swipe. On the home page iOS's
    // own swipes work at once, as in any app. (Hiding the home indicator would undo this.)
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { playing ? .all : [] }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Paper")

        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(files, forURLScheme: BundleSchemeHandler.scheme)
        configuration.allowsInlineMediaPlayback = true
        configuration.userContentController.add(WeakMessageHandler(self), name: "tada")

        webView = WKWebView(frame: view.bounds, configuration: configuration)
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.isOpaque = false
        webView.backgroundColor = .clear
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.bounces = false
        webView.allowsLinkPreview = false
        webView.allowsBackForwardNavigationGestures = false
        webView.navigationDelegate = self
        webView.uiDelegate = self
        #if DEBUG
        webView.isInspectable = true
        #endif
        view.addSubview(webView)

        if Self.drawsHome { addHome() }

        haptics = Haptics(view: webView)
        let landing = LandingRecognizer()
        landing.cancelsTouchesInView = false
        landing.delegate = self
        landing.landed = { [weak self] in self?.fingerLanded() }
        webView.addGestureRecognizer(landing)

        ready = Task { await start() }
    }

    private func start() async {
        // Without the rules the page is not loaded: nothing may be requested unguarded.
        guard let rules = try? await WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "tada-nothing-leaves", encodedContentRuleList: Self.blockRules) else {
            NSLog("[tada] the content rules did not compile")
            return
        }
        webView.configuration.userContentController.add(rules)
        load()
    }

    /// Opens the home page afresh, with the newest saves to put back.
    func load() {
        playing = false
        let content = webView.configuration.userContentController
        content.removeAllUserScripts()
        content.addUserScript(WKUserScript(source: shim(), injectionTime: .atDocumentStart, forMainFrameOnly: false))
        var address = BundleSchemeHandler.home
        #if DEBUG
        // `-route "#/play/balloon-pop-parade"` opens a game, for a screenshot.
        if let route = UserDefaults.standard.string(forKey: "route"), let url = URL(string: address.absoluteString + route) { address = url }
        #endif
        webView.load(URLRequest(url: address))
    }

    private func shim() -> String {
        let source = try! String(contentsOf: Bundle.main.url(forResource: "shim", withExtension: "js")!, encoding: .utf8)
        // A dictionary of strings always encodes, and JSON is JavaScript.
        let json = String(decoding: try! JSONEncoder().encode(saves.entries), as: UTF8.self)
        return source.replacing("const saves = SAVES", with: "const saves = \(json)", maxReplacements: 1)
            .replacing("haptics: HAPTICS", with: "haptics: \(haptics.supported)", maxReplacements: 1)
            .replacing("nativeHome: NATIVE_HOME", with: "nativeHome: \(Self.drawsHome)", maxReplacements: 1)
    }

    /// Whether a game or a demo is open with the child at it: the page says so (harness/haptics.ts).
    private(set) var playing = false {
        didSet { if playing != oldValue { setNeedsUpdateOfScreenEdgesDeferringSystemGestures() } }
    }

    private func fingerLanded() {
        if playing { haptics.touch() }
    }

    func saveBeforeSuspension() {
        var task = UIBackgroundTaskIdentifier.invalid
        let finish = { [saves] in
            saves.flush()
            UIApplication.shared.endBackgroundTask(task)
            task = .invalid
        }
        task = UIApplication.shared.beginBackgroundTask { finish() }
        // What the page has already sent is written at once; what it sends as it hides is written a second later.
        saves.flush()
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { if task != .invalid { finish() } }
    }
}

// MARK: - The home

extension JamViewController {
    /// An address the page knows: a game or a demo by its key (harness/main.tsx).
    static let route = #/^#\/(play|demo)\/[a-z0-9]+(-[a-z0-9]+)*$/#

    private func addHome() {
        let model = HomeModel(root: files.root, prefs: saves.entries[HomeModel.prefsKey])
        model.open = { [weak self] tile, frame in self?.open(tile, from: frame) }
        model.storeAge = { [weak self] age in self?.storeAge(age) }
        let host = UIHostingController(rootView: HomeView(model: model))
        host.view.backgroundColor = .clear
        addChild(host)
        host.view.frame = view.bounds
        host.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(host.view)
        host.didMove(toParent: self)
        home = model
        homeView = host.view
    }

    /// The picture that was touched grows to fill the screen, and the game opens behind it.
    func open(_ tile: HomeTile, from frame: CGRect) {
        guard let homeView, tile.route.wholeMatch(of: Self.route) != nil else { return }
        haptics.play(.pick)
        webView.evaluateJavaScript("location.hash = '\(tile.route)'")
        let growing = frame.width > 0 ? homeView.resizableSnapshotView(from: frame, afterScreenUpdates: false, withCapInsets: .zero) : nil
        showHome(false)
        guard let growing, !UIAccessibility.isReduceMotionEnabled else { return }
        growing.frame = frame
        growing.layer.cornerRadius = 28
        growing.layer.cornerCurve = .continuous
        growing.clipsToBounds = true
        view.addSubview(growing)
        UIView.animate(withDuration: 0.38, delay: 0, usingSpringWithDamping: 0.9, initialSpringVelocity: 0) {
            growing.frame = self.view.bounds
            growing.layer.cornerRadius = 0
        } completion: { _ in
            UIView.animate(withDuration: 0.25, delay: 0.12) { growing.alpha = 0 } completion: { _ in growing.removeFromSuperview() }
        }
    }

    /// The page says whether it is at home: the home comes back, or goes for the game.
    func showHome(_ on: Bool) {
        guard let homeView, homeView.isHidden == on else { return }
        if on {
            homeView.isHidden = false
            homeView.alpha = 0
            homeView.transform = CGAffineTransform(scaleX: 0.96, y: 0.96)
            UIView.animate(withDuration: 0.4, delay: 0, usingSpringWithDamping: 0.8, initialSpringVelocity: 0) {
                homeView.alpha = 1
                homeView.transform = .identity
            }
        } else {
            homeView.isHidden = true
            HomeSound.shared.hush()
        }
    }

    /// Where the page keeps it (harness/prefs.ts), so a game sees it as ctx.childAge.
    private func storeAge(_ age: Int?) {
        let value = age.map { "\($0)" } ?? "null"
        webView.evaluateJavaScript("(() => { const key = '\(HomeModel.prefsKey)'; let prefs = {}; try { prefs = JSON.parse(localStorage.getItem(key)) || {} } catch {} prefs.childAge = \(value); localStorage.setItem(key, JSON.stringify(prefs)) })()")
    }

    var homeShown: Bool { homeView.map { !$0.isHidden } ?? false }
}

extension JamViewController: UIGestureRecognizerDelegate {
    func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
}

extension JamViewController: WKScriptMessageHandler {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.securityOrigin.protocol == BundleSchemeHandler.scheme, let body = message.body as? [String: Any] else { return }
        let key = body["key"] as? String
        switch body["type"] as? String {
        case "haptic":
            if let kind = (body["kind"] as? String).flatMap(HapticKind.init) { haptics.play(kind) }
        case "felt":
            playing = body["on"] as? Bool == true
        case "set":
            if let key, let value = body["value"] as? String { saves.set(key, value) }
        case "remove":
            if let key { saves.remove(key) }
        case "clear":
            saves.removeAll()
        case "home":
            showHome(body["on"] as? Bool == true)
        case "catalog":
            if let json = body["json"] as? String { home?.take(json) }
        default:
            break
        }
    }
}

extension JamViewController: WKNavigationDelegate, WKUIDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        let scheme = action.request.url?.scheme
        return scheme == BundleSchemeHandler.scheme || scheme == "about" ? .allow : .cancel
    }

    // iOS ended the page, most often for memory. The home page comes back, not the game that may have done it.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        saves.flush()
        load()
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? { nil }

    // No game uses the camera or the microphone, so no child is ever asked.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void) {
        decisionHandler(.deny)
    }
}

/// A content controller holds its handlers for good; this lets the view controller go.
private final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    private weak var target: JamViewController?
    init(_ target: JamViewController) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}
