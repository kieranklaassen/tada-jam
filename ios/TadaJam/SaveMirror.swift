import Foundation

/// A copy of the page's localStorage in Application Support. iOS may empty a web view's own storage when the disk
/// fills; this file is the app's, and is in the device's backup. Main thread only.
final class SaveMirror {
    static let longestValue = 1024 * 1024

    private(set) var entries: [String: String]
    private let file: URL
    private var pending: DispatchWorkItem?
    private var dirty = false

    init(file: URL) {
        self.file = file
        do {
            entries = try JSONDecoder().decode([String: String].self, from: Data(contentsOf: file))
        } catch {
            entries = [:]
            // An unreadable file is put aside, never written over.
            if FileManager.default.fileExists(atPath: file.path) {
                try? FileManager.default.moveItem(at: file, to: file.appendingPathExtension("unreadable-\(Int(Date().timeIntervalSince1970))"))
            }
        }
    }

    static func standard() -> SaveMirror {
        let folder = URL.applicationSupportDirectory.appending(path: "Saves")
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return SaveMirror(file: folder.appending(path: "saves.json"))
    }

    func set(_ key: String, _ value: String) {
        // Too long to mirror: no copy is better than an old one.
        guard value.utf8.count <= Self.longestValue else { return remove(key) }
        guard entries[key] != value else { return }
        entries[key] = value
        changed()
    }

    func remove(_ key: String) {
        guard entries.removeValue(forKey: key) != nil else { return }
        changed()
    }

    func removeAll() {
        guard !entries.isEmpty else { return }
        entries = [:]
        changed()
    }

    func flush() {
        pending?.cancel()
        pending = nil
        guard dirty else { return }
        do {
            try JSONEncoder().encode(entries).write(to: file, options: .atomic)
            dirty = false
        } catch {
            // Stays dirty: the next change or put-away tries again.
            NSLog("[tada] saves not written: %@", String(describing: error))
        }
    }

    private func changed() {
        dirty = true
        pending?.cancel()
        let work = DispatchWorkItem { [weak self] in self?.flush() }
        pending = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5, execute: work)
    }
}
