import UniformTypeIdentifiers
import WebKit

/// Serves the jam's production build from inside the app, at `tada-jam://app/`.
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "tada-jam"
    static let home = URL(string: "tada-jam://app/")!

    let root: URL
    private let queue = DispatchQueue(label: "tada.files", qos: .userInitiated, attributes: .concurrent)
    /// The requests still wanted. WebKit raises an exception when a stopped one is answered. Main thread only.
    private var running: Set<ObjectIdentifier> = []

    init(root: URL) {
        self.root = root.standardizedFileURL
    }

    /// The file a URL stands for, or nil for one that is not the app's or leaves its folder.
    func file(for url: URL) -> URL? {
        guard url.scheme == Self.scheme, url.host() == "app" else { return nil }
        let path = url.path(percentEncoded: false)
        let file = root.appending(path: path.hasSuffix("/") ? path + "index.html" : path).standardizedFileURL
        return file.path.hasPrefix(root.path + "/") ? file : nil
    }

    /// WebAssembly and modules are refused under any type but their own.
    static func mimeType(_ ext: String) -> String {
        switch ext.lowercased() {
        case "js", "mjs": "text/javascript"
        case "wasm": "application/wasm"
        case "html": "text/html"
        case "css": "text/css"
        case "json": "application/json"
        case "svg": "image/svg+xml"
        case "webp": "image/webp"
        case "woff": "font/woff"
        case "woff2": "font/woff2"
        case "glb": "model/gltf-binary"
        default: UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
        }
    }

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        let id = ObjectIdentifier(task)
        running.insert(id)
        let url = task.request.url ?? Self.home
        let file = file(for: url)
        queue.async {
            let data = file.flatMap { try? Data(contentsOf: $0, options: .mappedIfSafe) }
            DispatchQueue.main.async {
                guard self.running.remove(id) != nil else { return }
                let type = data == nil ? "text/plain" : Self.mimeType(file?.pathExtension ?? "")
                let response = HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: [
                    "Content-Type": type.hasPrefix("text/") ? type + "; charset=utf-8" : type,
                    "Content-Length": String(data?.count ?? 0),
                    "Cache-Control": "no-cache",
                ])!
                task.didReceive(response)
                task.didReceive(data ?? Data())
                task.didFinish()
            }
        }
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {
        running.remove(ObjectIdentifier(task))
    }
}
