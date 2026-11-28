import CoreHaptics
import UIKit
import UIKit.UIGestureRecognizerSubclass

/// What a game can be felt as. The names are the jam's `HapticKind` (harness/haptics.ts).
enum HapticKind: String, CaseIterable {
    case pick, settle, bump, burst
}

final class Haptics {
    static let settingKey = "haptics"
    /// Closer together than this, taps blur into a buzz.
    static let gap: CFTimeInterval = 0.03

    let supported = CHHapticEngine.capabilitiesForHardware().supportsHaptics
    private let soft: UIImpactFeedbackGenerator
    private let light: UIImpactFeedbackGenerator
    private let rigid: UIImpactFeedbackGenerator
    private let medium: UIImpactFeedbackGenerator
    private let heavy: UIImpactFeedbackGenerator
    private var last: CFTimeInterval = 0

    init(view: UIView) {
        soft = UIImpactFeedbackGenerator(style: .soft, view: view)
        light = UIImpactFeedbackGenerator(style: .light, view: view)
        rigid = UIImpactFeedbackGenerator(style: .rigid, view: view)
        medium = UIImpactFeedbackGenerator(style: .medium, view: view)
        heavy = UIImpactFeedbackGenerator(style: .heavy, view: view)
    }

    private var on: Bool { supported && UserDefaults.standard.bool(forKey: Self.settingKey) && UIApplication.shared.applicationState == .active }

    /// A finger landed. Does not hold back what the game asks for next.
    func touch() {
        guard on else { return }
        soft.impactOccurred(intensity: 0.55)
        soft.prepare()
    }

    func play(_ kind: HapticKind) {
        let now = CACurrentMediaTime()
        guard on, now - last >= Self.gap else { return }
        last = now
        switch kind {
        case .pick: light.impactOccurred(intensity: 0.7)
        case .settle: rigid.impactOccurred(intensity: 0.6)
        case .bump: medium.impactOccurred(intensity: 0.8)
        case .burst: heavy.impactOccurred(intensity: 1)
        }
    }
}

/// Sees a finger land and takes nothing from the page.
final class LandingRecognizer: UIGestureRecognizer {
    var landed: () -> Void = {}

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        landed()
        state = .failed
    }
}
