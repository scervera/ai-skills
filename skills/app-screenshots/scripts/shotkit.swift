// shotkit: the Mac tools a screenshot session needs, in one program.
//   swiftc -O shotkit.swift -o shotkit && ./shotkit
// Coordinates are in points from the top left of the main display. Needs Accessibility (to click
// and read controls) and Screen Recording (to see window titles) for the app that runs it.
import AppKit
import ApplicationServices
import CoreGraphics

let usage = """
shotkit check                          are Screen Recording and Accessibility allowed?
shotkit windows [--all]                list windows: id, app, title, x y w h, layer (--all adds panels)
shotkit window <app> [title]           print one window's id (title is matched exactly)
shotkit frontmost                      name of the app in front
shotkit modes                          list the main display's 2x modes, with the current mode first
shotkit display <w> <h> <pixelw> [hz]  change the main display's mode until logout
shotkit ax <app> [filter]              list controls: role, label, x y w h
shotkit press <app> <button label>     press a button through Accessibility (exact label)
shotkit pointer                        print the pointer's position
shotkit park                           move the pointer to the bottom right corner
shotkit move|click|double|right <x> <y>
shotkit scroll <x> <y> <pixels>        negative scrolls down
shotkit drag <x1> <y1> <x2> <y2> [seconds]
shotkit backdrop <seconds> [white|black|gray]   cover the main display with a plain colour
"""

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

let args = Array(CommandLine.arguments.dropFirst())
guard let command = args.first else { print(usage); exit(0) }

func text(_ i: Int) -> String { args.count > i ? args[i] : "" }
func number(_ i: Int) -> Double {
    guard args.count > i, let n = Double(args[i]), n.isFinite, abs(n) < 1_000_000 else {
        fail("\(command): argument \(i) must be a number\n\n\(usage)")
    }
    return n
}

// MARK: Windows

struct Window {
    let id: Int, owner: String, title: String, frame: CGRect, layer: Int
    var line: String {
        "\(id)\t\(owner)\t\(title)\t\(Int(frame.minX)) \(Int(frame.minY)) \(Int(frame.width)) \(Int(frame.height))\t\(layer)"
    }
}

/// Front to back.
func windows(all: Bool) -> [Window] {
    let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
    return list.compactMap { w in
        guard let id = w[kCGWindowNumber as String] as? Int,
              let bounds = w[kCGWindowBounds as String] as? NSDictionary,
              let frame = CGRect(dictionaryRepresentation: bounds) else { return nil }
        let layer = w[kCGWindowLayer as String] as? Int ?? 0
        guard all || layer == 0 else { return nil }
        return Window(id: id, owner: w[kCGWindowOwnerName as String] as? String ?? "",
                      title: w[kCGWindowName as String] as? String ?? "", frame: frame, layer: layer)
    }
}

// MARK: Display

func describe(_ m: CGDisplayMode) -> String { "\(m.width) \(m.height) \(m.pixelWidth) \(m.refreshRate)" }

func displayModes() -> [CGDisplayMode] {
    let options = [kCGDisplayShowDuplicateLowResolutionModes: true] as CFDictionary
    let modes = CGDisplayCopyAllDisplayModes(CGMainDisplayID(), options) as? [CGDisplayMode] ?? []
    return modes.filter { $0.isUsableForDesktopGUI() }
}

// MARK: Accessibility

func requireAccessibility() {
    if !AXIsProcessTrusted() {
        fail("Accessibility isn't allowed. System Settings > Privacy & Security > Accessibility: turn on the app that runs this command.")
    }
}

func element(of name: String) -> AXUIElement {
    requireAccessibility()
    let apps = NSWorkspace.shared.runningApplications.filter { $0.localizedName == name }
    guard let app = apps.first else { fail("No running app is called \"\(name)\"") }
    if apps.count > 1 { fail("\(apps.count) running apps are called \"\(name)\". Quit the ones you started, or ask the user.") }
    let e = AXUIElementCreateApplication(app.processIdentifier)
    AXUIElementSetMessagingTimeout(e, 5)
    return e
}

func attribute(_ e: AXUIElement, _ key: String) -> AnyObject? {
    var value: AnyObject?
    AXUIElementCopyAttributeValue(e, key as CFString, &value)
    return value
}

func labels(_ e: AXUIElement) -> [String] {
    ["AXTitle", "AXDescription", "AXValue", "AXHelp", "AXIdentifier"]
        .compactMap { attribute(e, $0) as? String }.filter { !$0.isEmpty }
}

func frame(_ e: AXUIElement) -> CGRect {
    var origin = CGPoint.zero, size = CGSize.zero
    if let v = attribute(e, "AXPosition"), CFGetTypeID(v) == AXValueGetTypeID() { AXValueGetValue(v as! AXValue, .cgPoint, &origin) }
    if let v = attribute(e, "AXSize"), CFGetTypeID(v) == AXValueGetTypeID() { AXValueGetValue(v as! AXValue, .cgSize, &size) }
    return CGRect(origin: origin, size: size)
}

/// Visits every control. The menu bar is skipped unless asked for.
func walk(_ e: AXUIElement, menus: Bool, depth: Int = 0, _ visit: (AXUIElement, String) -> Void) {
    let role = attribute(e, "AXRole") as? String ?? ""
    if depth > 40 || (role == "AXMenuBar" && !menus) { return }
    visit(e, role)
    for child in attribute(e, "AXChildren") as? [AXUIElement] ?? [] {
        walk(child, menus: menus, depth: depth + 1, visit)
    }
}

// MARK: Pointer

func post(_ type: CGEventType, _ p: CGPoint, _ button: CGMouseButton = .left, clicks: Int64 = 1) {
    guard let e = CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: p, mouseButton: button) else { return }
    if type != .mouseMoved { e.setIntegerValueField(.mouseEventClickState, value: clicks) }
    e.post(tap: .cghidEventTap)
    usleep(60_000)
}

func point(_ i: Int) -> CGPoint { CGPoint(x: number(i), y: number(i + 1)) }

// MARK: Commands

switch command {
case "check":
    let screen = CGPreflightScreenCaptureAccess(), control = AXIsProcessTrusted()
    print("Screen Recording:", screen ? "allowed" : "NOT allowed")
    print("Accessibility:", control ? "allowed" : "NOT allowed")
    exit(screen && control ? 0 : 1)

case "windows":
    windows(all: args.contains("--all")).forEach { print($0.line) }

case "window":
    let owner = text(1), title = text(2)
    guard let w = windows(all: false).first(where: { $0.owner == owner && (title.isEmpty || $0.title == title) }) else {
        fail("No window on screen for \"\(owner)\"\(title.isEmpty ? "" : " titled \"\(title)\""). Run: shotkit windows --all")
    }
    print(w.id)

case "frontmost":
    print(NSWorkspace.shared.frontmostApplication?.localizedName ?? "")

case "modes":
    guard let current = CGDisplayCopyDisplayMode(CGMainDisplayID()) else { fail("No main display") }
    print(describe(current), "(current)")
    let doubled = displayModes().filter { $0.pixelWidth == 2 * $0.width }
    Set(doubled.map(describe)).sorted { $0.compare($1, options: .numeric) == .orderedAscending }.forEach { print($0) }

case "display":
    let (w, h, pixels) = (Int(number(1)), Int(number(2)), Int(number(3)))
    guard let current = CGDisplayCopyDisplayMode(CGMainDisplayID()) else { fail("No main display") }
    let hz = args.count > 4 ? number(4) : current.refreshRate
    let found = displayModes().filter { $0.width == w && $0.height == h && $0.pixelWidth == pixels }
    guard let mode = found.first(where: { $0.refreshRate == hz }) ?? found.max(by: { $0.refreshRate < $1.refreshRate }) else {
        fail("The main display has no \(w) x \(h) mode with \(pixels) pixels across. Run: shotkit modes")
    }
    print("was", describe(current))
    if describe(mode) != describe(current) {
        var config: CGDisplayConfigRef?
        guard CGBeginDisplayConfiguration(&config) == .success else { fail("Couldn't start changing the display") }
        CGConfigureDisplayWithDisplayMode(config, CGMainDisplayID(), mode, nil)
        guard CGCompleteDisplayConfiguration(config, .forSession) == .success else { fail("The display refused the mode") }
    }
    if let now = CGDisplayCopyDisplayMode(CGMainDisplayID()) { print("now", describe(now)) }

case "ax":
    let filter = text(2).lowercased()
    walk(element(of: text(1)), menus: filter.hasPrefix("axmenu")) { e, role in
        let label = labels(e).joined(separator: " ~ ").replacingOccurrences(of: "\n", with: " ")
        if filter.isEmpty ? !label.isEmpty : "\(role) \(label)".lowercased().contains(filter) {
            let f = frame(e)
            print("\(role)\t\(label.prefix(140))\t\(Int(f.minX)) \(Int(f.minY)) \(Int(f.width)) \(Int(f.height))")
        }
    }

case "press":
    let wanted = text(2)
    guard !wanted.isEmpty else { fail(usage) }
    var matches: [AXUIElement] = []
    walk(element(of: text(1)), menus: false) { e, role in
        if role == "AXButton", labels(e).contains(wanted) { matches.append(e) }
    }
    // Pressing a guess could delete or send something.
    guard matches.count == 1 else { fail("\(matches.count) buttons are labelled \"\(wanted)\"; expected exactly one") }
    let result = AXUIElementPerformAction(matches[0], kAXPressAction as CFString)
    // A button that opens a dialog may answer only once the dialog closes.
    guard result == .success || result == .cannotComplete else { fail("Pressing it failed (\(result.rawValue))") }
    print(result == .success ? "pressed" : "pressed, but the app hasn't answered yet: look at the screen")

case "pointer":
    let p = CGEvent(source: nil)?.location ?? .zero
    print(Int(p.x), Int(p.y))

case "park":
    requireAccessibility()
    let b = CGDisplayBounds(CGMainDisplayID())
    post(.mouseMoved, CGPoint(x: b.maxX - 3, y: b.maxY - 3))

case "move", "click", "double", "right":
    let p = point(1)
    requireAccessibility()
    post(.mouseMoved, p)
    switch command {
    case "click": post(.leftMouseDown, p); post(.leftMouseUp, p)
    case "double":
        post(.leftMouseDown, p); post(.leftMouseUp, p)
        post(.leftMouseDown, p, clicks: 2); post(.leftMouseUp, p, clicks: 2)
    case "right": post(.rightMouseDown, p, .right); post(.rightMouseUp, p, .right)
    default: break
    }

case "scroll":
    let p = point(1), delta = Int32(number(3))
    requireAccessibility()
    post(.mouseMoved, p)
    CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 1, wheel1: delta, wheel2: 0, wheel3: 0)?.post(tap: .cghidEventTap)
    usleep(60_000)

case "drag":
    // Eases in and out along a slight arc, so it also looks natural in a recording.
    let from = point(1), to = point(3), seconds = args.count > 5 ? number(5) : 0.6
    requireAccessibility()
    func at(_ type: CGEventType, _ p: CGPoint) {
        CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: p, mouseButton: .left)?.post(tap: .cghidEventTap)
    }
    at(.mouseMoved, from); usleep(300_000)
    at(.leftMouseDown, from); usleep(250_000)
    let steps = max(10, Int(seconds * 60))
    let arc = min(60, hypot(to.x - from.x, to.y - from.y) / 10)
    for i in 1...steps {
        let t = Double(i) / Double(steps), s = t * t * (3 - 2 * t)
        at(.leftMouseDragged, CGPoint(x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s - arc * sin(.pi * t)))
        usleep(16_000)
    }
    usleep(600_000) // time for the target to show that it accepts the drop
    at(.leftMouseUp, to)

case "backdrop":
    let seconds = number(1)
    let app = NSApplication.shared
    app.setActivationPolicy(.accessory)
    let w = NSWindow(contentRect: NSScreen.screens[0].frame, styleMask: .borderless, backing: .buffered, defer: false)
    w.backgroundColor = ["black": .black, "gray": .gray][text(2)] ?? .white
    w.level = .floating
    w.orderFrontRegardless()
    DispatchQueue.main.asyncAfter(deadline: .now() + seconds) { exit(0) }
    app.run()

default:
    fail("Unknown command \"\(command)\"\n\n\(usage)")
}
