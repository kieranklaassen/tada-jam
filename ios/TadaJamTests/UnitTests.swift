import XCTest
#if WALDORF
@testable import Waldorf
#else
@testable import TadaJam
#endif

final class FilesTests: XCTestCase {
    let files = BundleSchemeHandler(root: URL(filePath: "/app/web"))

    func testAFolderIsItsIndexPage() {
        XCTAssertEqual(files.file(for: BundleSchemeHandler.home)?.path, "/app/web/index.html")
        XCTAssertEqual(files.file(for: URL(string: "tada-jam://app/lab/arcade/catalog.json?x=1#y")!)?.path, "/app/web/lab/arcade/catalog.json")
    }

    func testNothingOutsideTheFolderIsServed() {
        for address in ["tada-jam://app/../secret", "tada-jam://app/%2e%2e/%2e%2e/secret", "tada-jam://app/a/../../secret", "tada-jam://elsewhere/index.html", "https://app/index.html"] {
            XCTAssertNil(files.file(for: URL(string: address)!), address)
        }
    }

    func testTypesWebKitInsistsOn() {
        XCTAssertEqual(BundleSchemeHandler.mimeType("js"), "text/javascript")
        XCTAssertEqual(BundleSchemeHandler.mimeType("wasm"), "application/wasm")
        XCTAssertEqual(BundleSchemeHandler.mimeType("svg"), "image/svg+xml")
    }
}

final class SaveMirrorTests: XCTestCase {
    var file: URL!

    override func setUp() {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        try! FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        file = folder.appending(path: "saves.json")
    }

    func testWhatIsSavedComesBack() {
        let saves = SaveMirror(file: file)
        saves.set("a", "{\"text\":\"</script> \u{2028}\"}")
        saves.set("b", "2")
        saves.remove("b")
        saves.flush()
        XCTAssertEqual(SaveMirror(file: file).entries, ["a": "{\"text\":\"</script> \u{2028}\"}"])
    }

    func testAnUnreadableFileIsPutAside() throws {
        try Data("not json".utf8).write(to: file)
        let saves = SaveMirror(file: file)
        XCTAssertTrue(saves.entries.isEmpty)
        saves.set("a", "1")
        saves.flush()
        let names = try FileManager.default.contentsOfDirectory(atPath: file.deletingLastPathComponent().path)
        XCTAssertEqual(names.count, 2, "the unreadable file is kept beside the new one: \(names)")
    }

    func testAValueTooLongLeavesNoOldCopy() {
        let saves = SaveMirror(file: file)
        saves.set("a", "1")
        saves.set("a", String(repeating: "x", count: SaveMirror.longestValue + 1))
        XCTAssertNil(saves.entries["a"])
    }
}
