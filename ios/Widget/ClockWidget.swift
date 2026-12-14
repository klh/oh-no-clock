import SwiftUI
import WidgetKit

struct Moment: TimelineEntry {
    let date: Date
    var step: Int { Int(date.timeIntervalSince1970 / 300) }
    var frame: String? {
        guard step % 3 == 2 else { return nil }
        return ["lake-turn","mist-arch","sea-fan","solo-turn","5"][step / 3 % 5]
    }
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Moment { Moment(date: .now) }
    func getSnapshot(in context: Context, completion: @escaping (Moment) -> Void) {
        completion(Moment(date: .now))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Moment>) -> Void) {
        let start = Date.now
        let entries = (0..<36).map { Moment(date: start.addingTimeInterval(Double($0 * 300))) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

struct WidgetFace: View {
    let entry: Moment
    @Environment(\.accessibilityReduceMotion) var reduced
    var body: some View {
        let ink = Dial.colors[entry.step / 3 % 4]
        let inverted = entry.step % 3 == 1
        ZStack {
            ZStack {
                inverted ? Color.white : ink
                if let name = entry.frame, let url = Bundle.main.url(forResource: name, withExtension: "jpg", subdirectory: "Frames"),
                   let image = UIImage(contentsOfFile: url.path) {
                    GeometryReader { geo in
                        Image(uiImage: image).resizable().scaledToFill()
                            .frame(width: geo.size.width,height: geo.size.height).clipped()
                            .overlay(.black.opacity(0.26))
                    }
                }
            }.id(entry.step).transition(Dial.wipe(entry.step))
            ClockDigits().padding(.horizontal, 9).foregroundStyle(inverted ? ink : .white)
                .transaction { $0.animation = nil }
        }
        .clipped()
        .animation(reduced ? nil : Dial.wipeTiming, value: entry.step)
        .containerBackground(for: .widget) { Color.white }
    }
}

@main
struct ClockWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "OhNoClock", provider: Provider()) { WidgetFace(entry: $0) }
            .configurationDisplayName("Oh No Clock")
            .description("Local time in colour, with stills from the dance films.")
            .contentMarginsDisabled()
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
