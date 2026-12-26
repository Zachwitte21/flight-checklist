import AVFoundation
import ExpoModulesCore

public class AudioDevicesModule: Module {
  private static let headsets: Set<AVAudioSession.Port> = [
    .headphones, .usbAudio, .bluetoothA2DP, .bluetoothHFP, .bluetoothLE,
  ]

  private var connected = false
  private var observer: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("AudioDevices")

    Events("change")

    Function("hasHeadset") { () -> Bool in
      let session = AVAudioSession.sharedInstance()
      // A voice route can hide a Bluetooth headset, so the last answer stands until voice lets go.
      if session.category != .playAndRecord {
        self.connected = session.currentRoute.outputs.contains { Self.headsets.contains($0.portType) }
      }
      return self.connected
    }

    OnStartObserving("change") {
      self.observer = NotificationCenter.default.addObserver(
        forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main
      ) { [weak self] _ in
        self?.sendEvent("change")
      }
    }

    OnStopObserving("change") {
      if let observer = self.observer {
        NotificationCenter.default.removeObserver(observer)
      }
      self.observer = nil
    }
  }
}
