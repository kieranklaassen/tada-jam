import AVFoundation

/// The home's small sounds, made on the spot: a soft plop when a finger lands on a picture, each picture on its own
/// note of a pentatonic scale, and three notes going up for the die. Quiet with the ringer switch off.
@MainActor
final class HomeSound {
    static let shared = HomeSound()

    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private let format = AVAudioFormat(standardFormatWithSampleRate: 44_100, channels: 1)!
    private lazy var notes: [AVAudioPCMBuffer] = [0, 2, 4, 7, 9, 12, 14].map { Self.plop(frequency: 392 * pow(2, Double($0) / 12), format: format) }
    private var started = false

    private init() {
        engine.attach(player)
        engine.connect(player, to: engine.mainMixerNode, format: format)
        engine.mainMixerNode.outputVolume = 0.5
    }

    /// The note that belongs to a name, so each picture has its own.
    func plop(_ seed: String) {
        var hash: UInt32 = 0
        for scalar in seed.unicodeScalars { hash = hash &* 31 &+ scalar.value }
        play(notes[Int(hash % UInt32(notes.count))])
    }

    func rattle() {
        let rising = [notes[2], notes[4], notes[5]]
        Task { @MainActor in
            for note in rising {
                play(note)
                try? await Task.sleep(for: .milliseconds(70))
            }
        }
    }

    /// Lets the audio rest while the home is not seen.
    func hush() {
        guard started else { return }
        engine.pause()
        started = false
    }

    private func play(_ buffer: AVAudioPCMBuffer) {
        if !started {
            try? AVAudioSession.sharedInstance().setCategory(.ambient, options: .mixWithOthers)
            engine.prepare()
            guard (try? engine.start()) != nil else { return }
            player.play()
            started = true
        }
        player.scheduleBuffer(buffer, at: nil, options: [], completionHandler: nil)
    }

    /// A sine that falls a fifth into its note in 50 ms and dies away.
    private static func plop(frequency: Double, format: AVAudioFormat) -> AVAudioPCMBuffer {
        let rate = format.sampleRate
        let length = AVAudioFrameCount(rate * 0.24)
        let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: length)!
        buffer.frameLength = length
        let samples = buffer.floatChannelData![0]
        var phase = 0.0
        for index in 0..<Int(length) {
            let time = Double(index) / rate
            let pitch = frequency * (1 + 0.5 * max(0, 1 - time / 0.05))
            phase += 2 * .pi * pitch / rate
            let rise = min(1, time / 0.012)
            samples[index] = Float(sin(phase) * rise * exp(-time * 18) * 0.35)
        }
        return buffer
    }
}
