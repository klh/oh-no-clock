import XCTest

@MainActor
final class ClockUITests: XCTestCase {
    func testSettings() {
        let app = XCUIApplication()
        app.launch()
        let settings = app.buttons["Clock settings"]
        XCTAssertTrue(settings.waitForExistence(timeout: 10))
        settings.tap()
        let toggle = app.switches["Dance films"].firstMatch
        XCTAssertTrue(toggle.waitForExistence(timeout: 5))
        toggle.tap()
        app.buttons["Done"].firstMatch.tap()
        XCTAssertTrue(settings.waitForExistence(timeout: 5))
    }
}
