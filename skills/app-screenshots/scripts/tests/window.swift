// A small app for testing the Mac tools: one window whose title counts button presses.
import AppKit

final class Delegate: NSObject, NSApplicationDelegate {
    let window = NSWindow(contentRect: NSRect(x: 200, y: 200, width: 400, height: 300),
                          styleMask: [.titled, .resizable], backing: .buffered, defer: false)
    var presses = 0

    func applicationDidFinishLaunching(_ note: Notification) {
        window.title = "Presses 0"
        window.contentView = NSView(frame: NSRect(x: 0, y: 0, width: 400, height: 300))
        let button = NSButton(title: "Press Me", target: self, action: #selector(press))
        button.frame = NSRect(x: 140, y: 130, width: 120, height: 32)
        window.contentView?.addSubview(button)
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        DispatchQueue.main.asyncAfter(deadline: .now() + 60) { exit(0) }
    }

    @objc func press() { presses += 1; window.title = "Presses \(presses)" }
}

let app = NSApplication.shared
app.setActivationPolicy(.regular)
let delegate = Delegate()
app.delegate = delegate
app.run()
