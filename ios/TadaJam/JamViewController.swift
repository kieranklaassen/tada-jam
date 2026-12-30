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
    // A child's swipe at an edge plays the game; leaving takes a second swipe. (Hiding the home indicator would undo this.)
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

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
    }

    /// Whether a game or a demo is open with the child at it: the page says so (harness/haptics.ts).
    private(set) var playing = false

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

    // A game may listen while the child holds it open (Δ6 in AGENTS.md). iOS itself asks once, in its own words and
    // ours (NSMicrophoneUsageDescription); the page does not ask a second time. No game uses the camera.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void) {
        let ours = origin.protocol == BundleSchemeHandler.scheme
        decisionHandler(ours && type == .microphone ? .grant : .deny)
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
