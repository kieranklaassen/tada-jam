import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UserDefaults.standard.register(defaults: [Haptics.settingKey: true])
        return true
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = JamViewController()
        window.makeKeyAndVisible()
        self.window = window
    }

    // The page hides a moment after this and flushes the last save then, so the file is written once that has come in.
    func sceneDidEnterBackground(_ scene: UIScene) {
        (window?.rootViewController as? JamViewController)?.saveBeforeSuspension()
    }
}
