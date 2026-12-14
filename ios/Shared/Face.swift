import SwiftUI

enum Dial {
    static let wipeTiming = Animation.timingCurve(0.22, 0.7, 0.2, 1, duration: 0.245)

    static func wipe(_ beat: Int) -> AnyTransition {
        let edge: Edge = [.leading, .bottom, .trailing, .top][beat % 4]
        return .asymmetric(insertion: .move(edge: edge), removal: .identity)
    }

    static let colors = [0xe31f26, 0xfcb315, 0x1949ed, 0xa36aa5].map { n in
        Color(.sRGB, red: Double(n >> 16) / 255, green: Double((n >> 8) & 255) / 255, blue: Double(n & 255) / 255)
    }
    static var format: Date.VerbatimFormatStyle {
        .init(format: "\(hour: .twoDigits(clock: .twentyFourHour, hourCycle: .zeroBased)):\(minute: .twoDigits):\(second: .twoDigits)", locale: Locale(identifier: "en_GB"), timeZone: .autoupdatingCurrent, calendar: .autoupdatingCurrent)
    }
}

struct ClockDigits: View {
    var body: some View {
        Text(.currentDate, format: Dial.format)
            .font(.system(size: 400, weight: .bold)).monospacedDigit()
            .lineLimit(1).minimumScaleFactor(0.01).allowsTightening(false)
            .contentTransition(.identity)
    }
}

struct Hands: View {
    let date: Date
    var body: some View {
        Canvas { context, size in
            let minutes = Double(Calendar.current.component(.minute, from: date)) + Double(Calendar.current.component(.second, from: date)) / 60
            let hours = Double(Calendar.current.component(.hour, from: date) % 12) + minutes / 60
            let r = size.width / 2
            context.translateBy(x: r, y: r)
            for i in 0..<14 {
                var copy = context
                copy.rotate(by: .degrees(i == 12 ? minutes * 6 : i == 13 ? hours * 30 : Double(i * 30)))
                copy.fill(Path(CGRect(x: i < 12 ? -r/20 : -r/10, y: -r, width: i < 12 ? r/10 : r/5, height: i < 12 ? r/2 : i == 12 ? r*1.05 : r*0.9)), with: .foreground)
            }
        }.accessibilityHidden(true)
    }
}
