import XCTest

@MainActor
final class EatEverythingUITests: XCTestCase {
    private let app = XCUIApplication()

    private func picture(_ title: String) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = title
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    private func tap(_ title: String, file: StaticString = #filePath, line: UInt = #line) {
        let button = app.buttons[title].firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: 12), "Missing button \(title)", file: file, line: line)
        button.tap()
    }

    override func setUpWithError() throws {
        continueAfterFailure = false
    }

    func testOfflineGame() {
        XCUIDevice.shared.orientation = .portrait
        #if DEBUG
        app.launchArguments.append("-ShowGameFPS")
        #endif
        app.launch()
        XCTAssertTrue(app.buttons["Play"].firstMatch.waitForExistence(timeout: 40), app.debugDescription)
        tap("How to play")
        tap("Privacy")
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "plays offline")).firstMatch.waitForExistence(timeout: 5))
        tap("Back")
        tap("Got it")
        XCTAssertTrue(app.buttons["Play"].firstMatch.waitForExistence(timeout: 8))
        picture("01 Home")
        tap("Achievements")
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", "First bites")).firstMatch.waitForExistence(timeout: 5))
        picture("07 Achievements")
        tap("Close")
        tap("Levels")
        picture("02 Levels")
        tap("Close")
        tap("Characters")
        picture("03 Characters")
        tap("Close")
        tap("Play")
        XCTAssertTrue(app.buttons["Dash"].firstMatch.waitForExistence(timeout: 10))
        let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.69))
        let end = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.32))
        start.press(forDuration: 0.1, thenDragTo: end, withVelocity: .slow, thenHoldForDuration: 0.9)
        tap("Dash")
        let size = app.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "Size [2-6]")).firstMatch
        XCTAssertTrue(size.waitForExistence(timeout: 6))
        #if DEBUG
        // Record simulator workload without imposing a device frame-rate threshold.
        let meter = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", " FPS · ")).firstMatch
        if meter.exists { print("Simulator rendering: " + meter.label) }
        #endif
        picture("04 Run")
        tap("Pause")
        XCTAssertTrue(app.buttons["Resume"].firstMatch.waitForExistence(timeout: 5))
        tap("Resume")
        XCUIDevice.shared.orientation = .landscapeLeft
        XCTAssertTrue(app.buttons["Dash"].firstMatch.waitForExistence(timeout: 5))
        let bounds = app.webViews.firstMatch.frame
        XCTAssertGreaterThan(bounds.width, bounds.height)
        XCTAssertTrue(app.buttons["Dash"].firstMatch.isHittable)
        picture("05 Landscape")
        XCUIDevice.shared.press(.home)
        app.activate()
        XCTAssertTrue(app.buttons["Resume"].firstMatch.waitForExistence(timeout: 8))
        picture("06 Paused")
        tap("Home")
        XCUIDevice.shared.orientation = .portrait
        tap("Achievements")
        let total = app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", "total XP")).firstMatch
        XCTAssertTrue(total.waitForExistence(timeout: 5))
        let savedXP = total.label
        XCTAssertFalse(savedXP.hasPrefix("0 "))
        picture("08 New XP")
        tap("Close")

        // Change one preference, relaunch, then restore the original value.
        let muted = app.buttons["Enable sound"].firstMatch.exists
        let original = muted ? "Enable sound" : "Mute sound"
        let flipped = muted ? "Mute sound" : "Enable sound"
        tap(original)
        XCTAssertTrue(app.buttons[flipped].firstMatch.waitForExistence(timeout: 5))
        app.terminate()
        app.launch()
        XCTAssertTrue(app.buttons[flipped].firstMatch.waitForExistence(timeout: 40))
        tap(flipped)
        tap("Achievements")
        XCTAssertTrue(app.staticTexts[savedXP].firstMatch.waitForExistence(timeout: 5))
        tap("Close")
    }
}
