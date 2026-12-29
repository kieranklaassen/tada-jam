import SwiftUI

// The jam app's home, in SwiftUI: one screen like an app a child opens. The games stand in a row that turns sideways
// under a finger, shelf after shelf; a dock at the bottom jumps to a shelf; one big game comes first, with a die for
// another. What a grown-up sets, the child's age and a word to look for, is behind a button held for a second.

private enum Palette {
    static let ink = Color(red: 0, green: 0.235, blue: 0.208)
    static let cream = Color(red: 0.984, green: 0.973, blue: 0.894)
    static let sky = Color(red: 0.75, green: 0.9, blue: 0.96)
    static let warm = LinearGradient(colors: [Color(red: 0.82, green: 0.106, blue: 0.643), Color(red: 1, green: 0.514, blue: 0.259)], startPoint: .topLeading, endPoint: .bottomTrailing)
}

/// The sizes of one screen: a sideways phone is compact, an upright iPad has three rows.
private struct Layout {
    let rows: Int
    let compact: Bool
    let tile: CGSize
    let gap: CGFloat
    let top: CGFloat
    let dock: CGFloat
    let hero: CGSize

    init(_ size: CGSize) {
        compact = size.height < 520
        rows = size.height > size.width ? 3 : 2
        gap = compact ? 10 : 18
        top = compact ? 44 : 64
        dock = compact ? 76 : 118
        let title: CGFloat = compact ? 30 : 42
        let fitsHeight = (size.height - dock - top - title - gap * CGFloat(rows - 1) - 12) / CGFloat(rows)
        let height = rows == 3 ? min(fitsHeight, (size.width - 80) / 2.4) : fitsHeight
        tile = CGSize(width: (height * 4 / 3).rounded(), height: height.rounded())
        let heroRows = min(rows, 2)
        let heroHeight = tile.height * CGFloat(heroRows) + gap * CGFloat(heroRows - 1)
        hero = CGSize(width: min(tile.height * 2.2, size.width - 140), height: heroHeight)
    }
}

struct HomeView: View {
    @ObservedObject var model: HomeModel
    @State private var shown: String?
    @State private var grownUps = false

    var body: some View {
        GeometryReader { screen in
            let layout = Layout(screen.size)
            ZStack(alignment: .top) {
                Sky(model: model, landscape: model.catalog?.landscape)
                row(layout)
                    .padding(.bottom, layout.dock)
                Mark(compact: layout.compact)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.leading, 28)
                    .padding(.top, layout.compact ? 10 : 16)
                GrownUpButton { grownUps = true }
                    .frame(maxWidth: .infinity, alignment: .trailing)
                    .padding(.trailing, 16)
                    .padding(.top, 12)
                Dock(model: model, shelves: model.shelves, shown: shown, compact: layout.compact) { id in
                    withAnimation(.spring(response: 0.6, dampingFraction: 0.85)) { shown = id }
                }
                .frame(maxHeight: .infinity, alignment: .bottom)
                .padding(.bottom, layout.compact ? 6 : 14)
            }
        }
        .ignoresSafeArea()
        .sheet(isPresented: $grownUps) {
            GrownUps(model: model) { grownUps = false }
                .presentationDetents([.height(320)])
                .presentationCornerRadius(28)
        }
    }

    private func row(_ layout: Layout) -> some View {
        ScrollView(.horizontal, showsIndicators: false) {
            LazyHStack(alignment: .top, spacing: layout.compact ? 24 : 40) {
                if let featured = model.featured, model.query.isEmpty {
                    Hero(model: model, tile: featured, size: layout.hero, compact: layout.compact)
                        .padding(.top, layout.compact ? 30 : 42)
                        .id("hero")
                }
                ForEach(model.shelves) { shelf in
                    ShelfView(model: model, shelf: shelf, layout: layout)
                        .id(shelf.id)
                }
                if model.shelves.isEmpty, !model.query.isEmpty {
                    Button("Show all games") { model.query = "" }
                        .buttonStyle(Pill())
                        .padding(.top, 200)
                }
            }
            .scrollTargetLayout()
            .padding(.horizontal, 28)
            .padding(.top, layout.top)
        }
        .scrollPosition(id: $shown, anchor: .leading)
    }
}

// MARK: - The sky

private struct Sky: View {
    let model: HomeModel
    let landscape: String?
    @State private var land: UIImage?

    var body: some View {
        ZStack(alignment: .bottom) {
            LinearGradient(colors: [Palette.sky, Palette.cream], startPoint: .top, endPoint: UnitPoint(x: 0.5, y: 0.7))
            if let land {
                Image(uiImage: land)
                    .resizable()
                    .aspectRatio(contentMode: .fill)
                    .frame(maxWidth: .infinity)
                    .frame(height: UIScreen.main.bounds.height * 0.46, alignment: .bottom)
                    .clipped()
                    .opacity(0.6)
            }
            Clouds()
        }
        .ignoresSafeArea()
        .task(id: landscape) { land = await model.picture(landscape, width: 1400) }
    }
}

/// Two clouds crossing the top of the sky, very slowly.
private struct Clouds: View {
    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 30)) { context in
            GeometryReader { box in
                let time = context.date.timeIntervalSinceReferenceDate
                ForEach(0..<2, id: \.self) { index in
                    let span = box.size.width * 1.5
                    let period = index == 0 ? 70.0 : 95.0
                    let x = (time / period + Double(index) * 0.5).truncatingRemainder(dividingBy: 1) * span - box.size.width * 0.2
                    Image(systemName: "cloud.fill")
                        .font(.system(size: index == 0 ? 90 : 60))
                        .foregroundStyle(.white.opacity(0.9))
                        .position(x: x, y: index == 0 ? 20 : 34)
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

private struct Mark: View {
    let compact: Bool

    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: "sparkles.rectangle.stack.fill")
                .font(.system(size: compact ? 20 : 24, weight: .semibold))
                .foregroundStyle(Palette.warm)
            Text("jam")
                .font(.system(size: compact ? 12 : 15, weight: .bold, design: .rounded))
                .foregroundStyle(.white)
                .padding(.horizontal, 12)
                .padding(.vertical, 4)
                .background(Palette.warm, in: Capsule())
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("tada.computer jam")
    }
}

// MARK: - Pictures

/// A picture of a game, filling its box; its emoji on a colour of its own until it loads or where there is none.
private struct Picture: View {
    let model: HomeModel
    let tile: HomeTile
    let width: CGFloat
    @State private var image: UIImage?

    var body: some View {
        ZStack {
            LinearGradient(colors: Self.colours(tile.id), startPoint: .bottomLeading, endPoint: .topTrailing)
            if let image {
                Image(uiImage: image)
                    .resizable()
                    .aspectRatio(contentMode: .fill)
                    .transition(.opacity)
            } else if tile.picture == nil {
                Text(tile.emoji).font(.system(size: width / 5))
            }
        }
        .clipped()
        .task(id: tile.id) {
            let loaded = await model.picture(tile.picture, width: width)
            withAnimation(.easeOut(duration: 0.2)) { image = loaded }
        }
    }

    static func colours(_ key: String) -> [Color] {
        let pairs: [(UInt32, UInt32)] = [(0xd055b1, 0xea82d0), (0x2f7fd8, 0x7fc0f5), (0x2f9c7a, 0x8fdcb4), (0xe0763a, 0xf7c16a), (0x7a5bd6, 0xb9a4f5), (0xc9453e, 0xf29a7a), (0x3a8f9e, 0x8fd3d6), (0xb5842c, 0xf0d27a)]
        var hash: UInt32 = 0
        for scalar in key.unicodeScalars { hash = hash &* 31 &+ scalar.value }
        let (from, to) = pairs[Int(hash % UInt32(pairs.count))]
        return [Color(hex: from), Color(hex: to)]
    }
}

private extension Color {
    init(hex: UInt32) {
        self.init(red: Double(hex >> 16 & 0xff) / 255, green: Double(hex >> 8 & 0xff) / 255, blue: Double(hex & 0xff) / 255)
    }
}

/// Squashes under the finger with a plop, and springs back.
private struct Squish: ButtonStyle {
    let seed: String

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.94 : 1)
            .animation(configuration.isPressed ? .easeOut(duration: 0.08) : .spring(response: 0.35, dampingFraction: 0.45), value: configuration.isPressed)
            .onChange(of: configuration.isPressed) { _, pressed in
                if pressed { HomeSound.shared.plop(seed) }
            }
    }
}

private struct TileButton: View {
    let model: HomeModel
    let tile: HomeTile
    let size: CGSize
    let compact: Bool
    let order: Int
    @State private var here = false

    var body: some View {
        // The frame is read when the finger lifts, for the picture that grows into the game.
        GeometryReader { box in
            button { model.open(tile, box.frame(in: .global)) }
        }
        .frame(width: size.width, height: size.height)
        // The home opens like a toy box: the pictures pop up one after another.
        .scaleEffect(here ? 1 : 0.85)
        .offset(y: here ? 0 : 40)
        .opacity(here ? 1 : 0)
        .onAppear {
            withAnimation(.spring(response: 0.55, dampingFraction: 0.62).delay(Double(min(order, 14)) * 0.045)) { here = true }
        }
    }

    private func button(_ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            ZStack(alignment: .bottomLeading) {
                Picture(model: model, tile: tile, width: size.width)
                    .frame(width: size.width, height: size.height)
                if !compact {
                    NameTag(name: tile.name, dark: tile.demo == true, size: 16)
                        .padding(10)
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: compact ? 18 : 28, style: .continuous))
            .shadow(color: Palette.ink.opacity(0.14), radius: 14, y: 8)
        }
        .buttonStyle(Squish(seed: tile.key))
        .accessibilityLabel(tile.demo == true && tile.first == true ? "\(tile.name), first version" : tile.name)
    }
}

private struct NameTag: View {
    let name: String
    let dark: Bool
    let size: CGFloat

    var body: some View {
        Text(name)
            .font(.system(size: size, weight: .bold, design: .rounded))
            .lineLimit(1)
            .foregroundStyle(dark ? Color.white : Palette.ink)
            .padding(.horizontal, 12)
            .padding(.vertical, 6)
            .background(dark ? AnyShapeStyle(Palette.ink.opacity(0.85)) : AnyShapeStyle(Color.white.opacity(0.92)), in: Capsule())
    }
}

private struct ShelfView: View {
    let model: HomeModel
    let shelf: HomeShelf
    let layout: Layout

    var body: some View {
        VStack(alignment: .leading, spacing: layout.compact ? 6 : 8) {
            Text(shelf.title)
                .font(.system(size: layout.compact ? 16 : 20, weight: .bold, design: .rounded))
                .foregroundStyle(Palette.ink)
                .padding(.horizontal, 14)
                .padding(.vertical, 4)
                .background(.white.opacity(0.6), in: Capsule())
            LazyHGrid(rows: Array(repeating: GridItem(.fixed(layout.tile.height), spacing: layout.gap), count: layout.rows), spacing: layout.gap) {
                ForEach(Array(shelf.tiles.enumerated()), id: \.element.id) { index, tile in
                    TileButton(model: model, tile: tile, size: layout.tile, compact: layout.compact, order: index)
                }
            }
        }
    }
}

// MARK: - The one to play first

private struct Hero: View {
    @ObservedObject var model: HomeModel
    let tile: HomeTile
    let size: CGSize
    let compact: Bool
    @State private var breathe = false
    @State private var drift = false
    @State private var spin = 0.0

    var body: some View {
        ZStack(alignment: .topTrailing) {
            GeometryReader { box in
                picture { model.open(tile, box.frame(in: .global)) }
            }
            .id(tile.id)
            .transition(.scale(scale: 0.85).combined(with: .opacity))

            Button {
                HomeSound.shared.rattle()
                withAnimation(.spring(response: 0.5, dampingFraction: 0.5)) {
                    spin += 360
                    model.roll()
                }
            } label: {
                Image(systemName: "die.face.5")
                    .font(.system(size: compact ? 22 : 32, weight: .semibold))
                    .foregroundStyle(Palette.ink)
                    .frame(width: compact ? 44 : 64, height: compact ? 44 : 64)
                    .background(.white.opacity(0.92), in: RoundedRectangle(cornerRadius: compact ? 14 : 20, style: .continuous))
                    .shadow(color: .black.opacity(0.18), radius: 7, y: 4)
                    .rotationEffect(.degrees(spin))
            }
            .buttonStyle(Squish(seed: "die"))
            .padding(compact ? 8 : 16)
            .accessibilityLabel("Another game")
        }
        .frame(width: size.width, height: size.height)
        .onAppear {
            withAnimation(.easeInOut(duration: 1.2).repeatForever()) { breathe = true }
            withAnimation(.easeInOut(duration: 24).repeatForever()) { drift = true }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Play \(tile.name)")
    }

    private func picture(_ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            ZStack(alignment: .bottomLeading) {
                Picture(model: model, tile: tile, width: size.width)
                    .scaleEffect(drift ? 1.12 : 1, anchor: .topLeading)
                    .frame(width: size.width, height: size.height)
                    .clipped()
                NameTag(name: tile.name, dark: false, size: compact ? 15 : 22)
                    .padding(compact ? 10 : 16)
                Circle()
                    .fill(Palette.warm)
                    .frame(width: compact ? 56 : 104, height: compact ? 56 : 104)
                    .overlay(Image(systemName: "play.fill").font(.system(size: compact ? 24 : 42)).foregroundStyle(.white).offset(x: compact ? 2 : 4))
                    .shadow(color: Color(red: 0.82, green: 0.1, blue: 0.64).opacity(0.45), radius: 12, y: 8)
                    .scaleEffect(breathe ? 1.08 : 1)
                    .padding(compact ? 10 : 18)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
            }
            .clipShape(RoundedRectangle(cornerRadius: compact ? 22 : 36, style: .continuous))
            .shadow(color: Palette.ink.opacity(0.16), radius: 16, y: 10)
        }
        .buttonStyle(Squish(seed: tile.key))
    }
}

// MARK: - The dock

private struct Dock: View {
    let model: HomeModel
    let shelves: [HomeShelf]
    let shown: String?
    let compact: Bool
    let go: (String) -> Void

    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 6) {
                ForEach(shelves) { shelf in
                    let here = shown == shelf.id
                    Button { go(shelf.id) } label: {
                        VStack(spacing: 4) {
                            if let face = shelf.tiles.first(where: { $0.demo != true }) ?? shelf.tiles.first {
                                Picture(model: model, tile: face, width: 56)
                                    .frame(width: compact ? 46 : 56, height: compact ? 46 : 56)
                                    .clipShape(RoundedRectangle(cornerRadius: compact ? 13 : 16, style: .continuous))
                            }
                            if !compact {
                                Text(shelf.label)
                                    .font(.system(size: 13, weight: .bold, design: .rounded))
                                    .foregroundStyle(Palette.ink)
                                    .lineLimit(1)
                                    .fixedSize()
                            }
                        }
                        .padding(.horizontal, compact ? 4 : 8)
                        .padding(.vertical, compact ? 4 : 6)
                        .frame(minWidth: compact ? 52 : 76)
                        .background(here ? Color.white : Color.clear, in: RoundedRectangle(cornerRadius: compact ? 16 : 22, style: .continuous))
                        .offset(y: here ? -4 : 0)
                        .animation(.spring(response: 0.35, dampingFraction: 0.6), value: here)
                    }
                    .buttonStyle(Squish(seed: shelf.id))
                    .accessibilityLabel(shelf.title)
                    .accessibilityAddTraits(here ? .isSelected : [])
                }
            }
            .padding(compact ? 5 : 8)
        }
        .fixedSize(horizontal: true, vertical: false)
        .frame(maxWidth: UIScreen.main.bounds.width - 120)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: compact ? 22 : 30, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: compact ? 22 : 30, style: .continuous).strokeBorder(.white.opacity(0.7)))
        .shadow(color: Palette.ink.opacity(0.18), radius: 15, y: 10)
    }
}

// MARK: - For grown-ups

/// A press held for a second, so a child's tap does nothing; a ring fills while it is held.
private struct GrownUpButton: View {
    let opened: () -> Void
    @State private var held = 0.0

    var body: some View {
        Image(systemName: "gearshape.fill")
            .font(.system(size: 20, weight: .semibold))
            .foregroundStyle(Palette.ink.opacity(0.55 + 0.45 * held))
            .frame(width: 48, height: 48)
            .background(.white.opacity(0.5), in: Circle())
            .overlay(Circle().trim(from: 0, to: held).stroke(Palette.ink, style: StrokeStyle(lineWidth: 4, lineCap: .round)).rotationEffect(.degrees(-90)))
            .scaleEffect(1 + 0.2 * held)
            .contentShape(Circle())
            .onLongPressGesture(minimumDuration: 1) {
                held = 0
                opened()
            } onPressingChanged: { pressing in
                withAnimation(pressing ? .linear(duration: 1) : .spring(response: 0.3)) { held = pressing ? 1 : 0 }
            }
            .accessibilityLabel("For grown-ups, hold")
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { opened() }
    }
}

private struct GrownUps: View {
    @ObservedObject var model: HomeModel
    let done: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Text("For grown-ups").font(.system(size: 20, weight: .bold, design: .rounded))
                Spacer()
                Button("Done", action: done).buttonStyle(Pill())
            }
            TextField("Find a game", text: $model.query)
                .font(.system(size: 17))
                .padding(.horizontal, 16)
                .frame(height: 48)
                .background(.white, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                .autocorrectionDisabled()
                .submitLabel(.search)
            Text("Playing today").font(.system(size: 16, weight: .bold, design: .rounded))
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 4) {
                    ForEach([nil] + Array(2...12).map { Optional($0) }, id: \.self) { age in
                        let chosen = model.childAge == age
                        Button {
                            withAnimation(.spring(response: 0.3)) { model.choose(age: age) }
                        } label: {
                            Text(age.map { "\($0)" } ?? "any")
                                .font(.system(size: 17, weight: .bold, design: .rounded))
                                .foregroundStyle(chosen ? Color.white : Palette.ink)
                                .frame(minWidth: 48, minHeight: 48)
                                .padding(.horizontal, age == nil ? 6 : 0)
                                .background(chosen ? Palette.ink : Color.white, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }
                        .buttonStyle(Squish(seed: "age\(age ?? 0)"))
                        .accessibilityLabel(age.map { "age \($0)" } ?? "any age")
                        .accessibilityAddTraits(chosen ? .isSelected : [])
                    }
                }
            }
        }
        .foregroundStyle(Palette.ink)
        .padding(24)
        .frame(maxHeight: .infinity, alignment: .top)
        .background(Palette.cream)
    }
}

private struct Pill: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 16, weight: .bold, design: .rounded))
            .foregroundStyle(.white)
            .padding(.horizontal, 18)
            .padding(.vertical, 10)
            .background(Palette.ink, in: Capsule())
            .scaleEffect(configuration.isPressed ? 0.94 : 1)
    }
}
