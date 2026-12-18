import Foundation

// A test-only executable. Write and read in separate processes, like two app launches.
let arguments = CommandLine.arguments
guard arguments.count == 3, let id = UUID(uuidString: arguments[1]) else { exit(2) }
let suite = "EatEverything.SaveTests." + id.uuidString
guard let defaults = UserDefaults(suiteName: suite) else { exit(3) }
let bridge = GameBridge(defaults: defaults)
if arguments[2] == "read" {
    print(bridge.savedJSON)
    defaults.removePersistentDomain(forName: suite)
} else {
    let json = try JSONSerialization.jsonObject(with: Data(arguments[2].utf8))
    guard let profile = json as? [String: Any] else { exit(4) }
    bridge.save(profile)
    // The process exits immediately instead of entering an app run loop.
    guard defaults.synchronize() else { exit(5) }
}
