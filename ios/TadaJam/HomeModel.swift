import ImageIO
import SwiftUI
import UIKit

/// One picture on the home: a game, or a demo (a first version) that opens in the demo player.
struct HomeTile: Decodable, Identifiable, Hashable {
    let key: String
    let name: String
    let ages: [Int]
    let emoji: String
    let picture: String?
    let demo: Bool?
    let first: Bool?

    var id: String { demo == true ? "first/\(key)" : key }
    /// The page's address for it (harness/main.tsx).
    var route: String { demo == true ? "#/demo/\(key)" : "#/play/\(key)" }

    /// A grown-up's age puts what is made for it first and hides nothing.
    func fits(_ age: Int?) -> Bool {
        guard let age, ages.count == 2 else { return true }
        return ages[0] <= age && age <= ages[1]
    }
}

struct HomeShelf: Decodable, Identifiable {
    let id: String
    let title: String
    let label: String
    let tiles: [HomeTile]
}

/// What the page hands over (harness/nativeHome.ts).
struct HomeCatalog: Decodable {
    let shelves: [HomeShelf]
    let landscape: String?
}

/// What the home shows, and what a grown-up set. Main thread only.
@MainActor
final class HomeModel: ObservableObject {
    static let prefsKey = "tada-jam:prefs"

    @Published private(set) var catalog: HomeCatalog?
    @Published private(set) var childAge: Int?
    @Published var query = ""
    @Published private(set) var featured: HomeTile?

    /// Opens a picture: the tile and where on the screen it was touched.
    var open: (HomeTile, CGRect) -> Void = { _, _ in }
    /// Keeps a grown-up's age where the page keeps it.
    var storeAge: (Int?) -> Void = { _ in }

    private let pictures: Pictures

    init(root: URL, prefs: String?) {
        pictures = Pictures(root: root)
        childAge = Self.age(fromPrefs: prefs)
    }

    /// The page's own rule (harness/prefs.ts): no prefs means 4, a stored `null` means any age.
    static func age(fromPrefs prefs: String?) -> Int? {
        guard let data = prefs?.data(using: .utf8), let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any], object.keys.contains("childAge") else { return 4 }
        guard let age = object["childAge"] as? Int, (2...12).contains(age) else { return object["childAge"] is NSNull ? nil : 4 }
        return age
    }

    func take(_ json: String) {
        guard let next = try? JSONDecoder().decode(HomeCatalog.self, from: Data(json.utf8)) else { return }
        catalog = next
        if featured == nil { roll() }
    }

    func choose(age: Int?) {
        childAge = age
        storeAge(age)
    }

    /// The die: another game made for the age, never the one shown.
    func roll() {
        let games = (catalog?.shelves ?? []).flatMap(\.tiles).filter { $0.demo != true }
        let fitting = games.filter { $0.fits(childAge) && $0 != featured }
        featured = fitting.randomElement() ?? games.randomElement()
    }

    /// The shelves as shown: for a word, everything that has it; otherwise the age's pictures on their shelves and the rest after.
    var shelves: [HomeShelf] {
        let all = catalog?.shelves ?? []
        let word = query.trimmingCharacters(in: .whitespaces)
        if !word.isEmpty {
            let found = all.flatMap(\.tiles).filter { $0.name.localizedCaseInsensitiveContains(word) }
            return found.isEmpty ? [] : [HomeShelf(id: "found", title: "Found", label: "Found", tiles: found)]
        }
        let now = all.map { HomeShelf(id: $0.id, title: $0.title, label: $0.label, tiles: $0.tiles.filter { $0.fits(childAge) }) }
        let other = HomeShelf(id: "other", title: "Made for other ages", label: "Other ages", tiles: all.flatMap(\.tiles).filter { !$0.fits(childAge) })
        return (now + [other]).filter { !$0.tiles.isEmpty }
    }

    func picture(_ path: String?, width: CGFloat) async -> UIImage? {
        guard let path else { return nil }
        return await pictures.image(path, width: width)
    }
}

/// The pictures of the build inside the app, made small for the size they are shown at, and kept.
actor Pictures {
    private let root: URL
    private let kept = NSCache<NSString, UIImage>()

    init(root: URL) {
        self.root = root.standardizedFileURL
        kept.countLimit = 400
    }

    func image(_ path: String, width: CGFloat) -> UIImage? {
        let pixels = Int(width * 2)
        let name = "\(path)@\(pixels)" as NSString
        if let image = kept.object(forKey: name) { return image }
        let file = root.appending(path: path.hasPrefix("/") ? String(path.dropFirst()) : path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let source = CGImageSourceCreateWithURL(file as CFURL, nil) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: pixels,
        ]
        guard let small = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
        let image = UIImage(cgImage: small)
        kept.setObject(image, forKey: name)
        return image
    }
}
