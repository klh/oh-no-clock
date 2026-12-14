import SwiftUI
import AVFoundation
import Combine
import CryptoKit

@main
struct ClockApp: App {
    var body: some Scene {
        WindowGroup { ClockScreen() }
    }
}

struct Film: Decodable {
    let id: String
    let sha256: String
    let scene: String
    static let bundled = (try? JSONDecoder().decode([Film].self, from: Data(contentsOf: Bundle.main.url(forResource: "films", withExtension: "json")!))) ?? []
    static var folder: URL { URL.cachesDirectory.appending(path: "Films", directoryHint: .isDirectory) }
    var url: URL {
        if Self.bundled.contains(where: { $0.id == id && $0.sha256 == sha256 }) {
            return Bundle.main.url(forResource: id, withExtension: "mp4", subdirectory: "films")!
        }
        return Self.folder.appending(path: sha256 + ".mp4")
    }
    static func updates() async throws -> [Film] {
        let home = URL(string:"https://klh.github.io/oh-no-clock/")!
        let session = URLSession(configuration: .ephemeral)
        let (manifest, _) = try await session.data(from: home.appending(path:"films.json"))
        guard manifest.count < 65536 else { throw URLError(.dataLengthExceedsMaximum) }
        let films = try JSONDecoder().decode([Film].self, from: manifest)
        guard (3...100).contains(films.count), Set(films.map(\.sha256)).count == films.count else { throw URLError(.badServerResponse) }
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        for f in films {
            guard f.id.wholeMatch(of: /[a-z0-9_-]{1,48}/) != nil, f.sha256.wholeMatch(of: /[a-f0-9]{64}/) != nil else { throw URLError(.badURL) }
            if FileManager.default.fileExists(atPath:f.url.path) { continue }
            let (temp, response) = try await session.download(from: home.appending(path:"films/"+f.id+".mp4"))
            guard response.url?.host == home.host, response.expectedContentLength <= 33554432 else { throw URLError(.badServerResponse) }
            let data = try Data(contentsOf: temp, options:.mappedIfSafe)
            guard data.count <= 33554432, SHA256.hash(data:data).map({String(format:"%02x",$0)}).joined() == f.sha256 else { throw URLError(.cannotDecodeContentData) }
            try data.write(to:f.url,options:.atomic)
        }
        return films
    }
}

@MainActor
final class Playback: ObservableObject {
    let player = AVPlayer()
    private var shore: AVAudioPlayer?
    private var seen = Set<String>()
    private var recent = [String]()
    private var cue: Task<Void,Never>?
    @Published var library = Film.bundled
    @Published var visible = false
    @Published var ambient = false
    @Published var scene = ""
    @Published var accent = 0
    @Published var checkStatus = ""
    private var nextColour = Date.now.addingTimeInterval(8)
    var active = false
    var dances = true
    init() {
        player.isMuted = true
        player.actionAtItemEnd = .pause
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode:.default)
        if let file = Bundle.main.url(forResource:"shore",withExtension:"m4a") {
            shore = try? AVAudioPlayer(contentsOf:file)
            shore?.numberOfLoops = -1
        }
    }
    func tick(_ date: Date) {
        if date >= nextColour {
            accent = (accent+1) % Dial.colors.count
            nextColour = date.addingTimeInterval(8)
        }
    }
    func setSound(_ on: Bool) {
        ambient = on
        if on && active { shore?.play() } else { shore?.pause() }
    }
    func run(_ on: Bool, films: Bool) {
        guard active != on || dances != films else { return }
        active = on
        dances = films
        setSound(ambient)
        next()
    }
    func next() {
        cue?.cancel()
        player.pause()
        if visible { nextColour = Date.now.addingTimeInterval(8) }
        visible = false
        player.replaceCurrentItem(with:nil)
        guard active && dances else { return }
        let available = library.filter { !recent.contains($0.sha256) }
        var pool = available.filter { !seen.contains($0.sha256) }
        if pool.isEmpty { seen.removeAll(); pool = available }
        guard let film = pool.randomElement() else { return }
        scene = film.scene
        let item = AVPlayerItem(url:film.url)
        player.replaceCurrentItem(with:item)
        cue = Task { [weak self] in
            do {
                try await Task.sleep(for:.seconds(5))
                guard let self, self.player.currentItem === item else { return }
                self.player.play()
                for _ in 0..<120 {
                    try await Task.sleep(for:.milliseconds(20))
                    if item.status == .failed { break }
                    if self.player.timeControlStatus == .playing {
                        self.seen.insert(film.sha256)
                        self.recent = Array((self.recent + [film.sha256]).suffix(2))
                        self.visible = true
                        return
                    }
                }
                self.next()
            } catch {}
        }
    }
    func refresh() async {
        checkStatus = "Checking…"
        do {
            library = try await Film.updates()
            checkStatus = "\(library.count) films available"
        } catch { checkStatus = "Offline · Playing saved films" }
    }
}

final class FilmSurface: UIView {
    let film = AVPlayerLayer()
    var anchor: CGPoint = .init(x:0.5,y:0.5)
    override init(frame: CGRect) {
        super.init(frame:frame)
        clipsToBounds = true
        film.videoGravity = .resizeAspectFill
        layer.addSublayer(film)
    }
    required init?(coder: NSCoder) { nil }
    override func layoutSubviews() {
        super.layoutSubviews()
        let w = max(bounds.width, bounds.height*1.5)
        let h = w/1.5
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        film.frame = CGRect(x:(bounds.width-w)*anchor.x,y:(bounds.height-h)*anchor.y,width:w,height:h)
        CATransaction.commit()
    }
}
struct Movie: UIViewRepresentable {
    let player: AVPlayer
    let scene: String
    func makeUIView(context: Context) -> FilmSurface { FilmSurface(frame:.zero) }
    func updateUIView(_ view: FilmSurface, context: Context) {
        view.film.player = player
        view.anchor = CGPoint(x:["lake":0.82,"sea":0.68,"solo":0.56][scene] ?? 0.5,y:scene=="lake" ? 0.78 : 0.5)
        view.setNeedsLayout()
    }
}

struct ClockScreen: View {
    @StateObject private var show = Playback()
    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var reduced
    @State private var options = false
    @State private var films = true
    @State private var awake = false
    @State private var controls = true
    @State private var now = Date()
    @State private var prior = Color.white
    private let ticker = Timer.publish(every:0.05,on:.main,in:.common).autoconnect()
    private let website = URL(string:"https://oh-ai.com/oh-no-clock/")!
    private var second: Int { Int(now.timeIntervalSince1970) }
    private var edge: Edge { [Edge.leading,.bottom,.trailing,.top][second%4] }
    private var ink: Color { Dial.colors[show.accent] }
    private func sync() {
        UIApplication.shared.isIdleTimerDisabled = awake && phase == .active
        show.run(phase == .active && !options, films:films)
    }
    var body: some View {
        let light = second%2 == 1
        let foreground: Color = show.visible || !light ? .white : ink
        ZStack {
            Movie(player:show.player,scene:show.scene).ignoresSafeArea()
            if !show.visible {
                prior.ignoresSafeArea()
                ZStack {
                    (light ? Color.white : ink).ignoresSafeArea()
                        .id(second).transition(.asymmetric(insertion:.move(edge:edge),removal:.identity))
                }.animation(reduced ? nil : .easeInOut(duration:0.245),value:second)
                GeometryReader { geo in
                    ClockDigits().frame(width:geo.size.width*0.94,height:geo.size.height*0.48)
                        .position(x:geo.size.width/2,y:geo.size.height/2)
                }.ignoresSafeArea()
            }
            Color.clear.contentShape(Rectangle()).onTapGesture { controls.toggle() }
            if controls {
                VStack {
                    HStack(spacing:8) {
                        Hands(date:now).frame(width:26,height:26)
                        Text("OH NO CLOCK").font(.headline.weight(.black)).tracking(-0.7)
                        Spacer()
                        Button { show.setSound(!show.ambient) } label: {
                            Image(systemName: show.ambient ? "speaker.wave.2.fill" : "speaker.slash.fill").frame(width:44,height:44)
                        }.accessibilityLabel(show.ambient ? "Mute shore sounds" : "Play shore sounds")
                        Button { options = true } label: {
                            Image(systemName:"ellipsis.circle").frame(width:44,height:44)
                        }.accessibilityLabel("Clock settings")
                    }
                    Spacer()
                    HStack {
                        Image(systemName:"globe")
                        Text(TimeZone.current.identifier.split(separator:"/").last.map(String.init)?.replacingOccurrences(of:"_",with:" ") ?? "Local")
                        Spacer()
                        Text(now,format:.dateTime.weekday().month().day())
                    }.font(.subheadline.bold()).padding(.bottom,10)
                }.padding(.horizontal,20).padding(.vertical,8)
                 .shadow(color:show.visible ? .black.opacity(0.32) : .clear,radius:5,y:1)
            }
        }
        .foregroundStyle(foreground)
        .statusBarHidden().persistentSystemOverlays(.hidden)
        .onAppear { sync() }
        .onChange(of:phase) { sync() }
        .onChange(of:options) { sync() }
        .onReceive(ticker) { date in
            guard phase == .active && Int(date.timeIntervalSince1970) != second else { return }
            prior = second%2 == 1 ? .white : ink
            show.tick(date)
            now = date
        }
        .onReceive(NotificationCenter.default.publisher(for:.AVPlayerItemDidPlayToEndTime)) { event in
            if let item = event.object as? AVPlayerItem, item === show.player.currentItem { show.next() }
        }
        .onReceive(NotificationCenter.default.publisher(for:.AVPlayerItemFailedToPlayToEndTime)) { event in
            if let item = event.object as? AVPlayerItem, item === show.player.currentItem { show.next() }
        }
        .task {
            while !Task.isCancelled {
                if phase == .active { await show.refresh() }
                do { try await Task.sleep(for:.seconds(3600)) } catch { return }
            }
        }
        .sheet(isPresented:$options) {
            NavigationStack {
                Form {
                    Section {
                        Toggle("Dance films",isOn:$films)
                        Toggle("Keep screen awake",isOn:$awake)
                        Toggle("Shore sounds",isOn:Binding(get:{show.ambient},set:show.setSound))
                    } footer: { Text("Tap the clock to hide or show controls. Films play silently between five seconds of local time.") }
                    Section {
                        Button("Check for new films") { Task { await show.refresh() } }.disabled(show.checkStatus=="Checking…")
                    } footer: { Text(show.checkStatus) }
                    Section {
                        ShareLink(item:website) { Label("Share Oh No Clock",systemImage:"square.and.arrow.up") }
                        Link("Privacy and support ↗",destination:URL(string:"https://oh-ai.com/oh-no-clock/ios/")!)
                        Link("A Threads thing ↗",destination:URL(string:"https://threads.dk/work/oh-no-clock/")!)
                    } footer: { Text("The dance films were created with Midjourney. The clock works offline and checks for new films when connected.") }
                }
                .navigationTitle("Oh No Clock")
                .toolbar { Button("Done") { options = false } }
            }.presentationDetents([.medium,.large])
        }
    }
}
