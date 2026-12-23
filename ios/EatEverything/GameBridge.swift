import UIKit
import WebKit

// The browser and app share the same profile schema. Store just these values, independent
// of the installation path that iOS may change on an upgrade.
private struct GameSave: Codable {
    // Build 1 has scores only. The game migrates that format at launch.
    let scores: [Int]?
    let xp: Int?
    let cleared: Int?
    let christmas: Int?
    let west: Int?
    let cityStars: Int?
    let trailStars: Int?
    let stageId: Int?
    let bites: Int?
    let dashBites: Int?
    let chain: Int?
    let spare: Int?
    let noDash: Int?
    let character: Int
    let map: Int
    let audio: Bool
    let shareCounts: Bool?
}

final class GameBridge: NSObject, WKScriptMessageHandler {
    private let saveKey = "eat-everything.adventure.1"
    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
        super.init()
    }

    var onFailure: (() -> Void)?
    var onReady: (() -> Void)?

    var savedJSON: String {
        guard let data = defaults.data(forKey: saveKey),
              let save = try? JSONDecoder().decode(GameSave.self, from: data),
              let json = try? JSONEncoder().encode(save) else { return "null" }
        return String(decoding: json, as: UTF8.self)
    }

    func save(_ profile: [String: Any]) {
        guard let json = try? JSONSerialization.data(withJSONObject: profile),
              let save = try? JSONDecoder().decode(GameSave.self, from: json),
              let data = try? JSONEncoder().encode(save) else { return }
        defaults.set(data, forKey: saveKey)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.webView?.url?.isFileURL == true,
              let body = message.body as? [String: Any], let action = body["action"] as? String else { return }
        switch action {
        case "save":
            if let profile = body["profile"] as? [String: Any] { save(profile) }
        case "ready": onReady?()
        case "failed": onFailure?()
        case "dash": UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case "grow": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        case "island": UINotificationFeedbackGenerator().notificationOccurred(.success)
        default: break
        }
    }
}
