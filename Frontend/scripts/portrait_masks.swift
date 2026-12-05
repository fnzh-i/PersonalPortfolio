import Foundation
import Vision
import CoreVideo

// Generate only foreground masks. The original photos are never rewritten.
let root = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
let output = root.appendingPathComponent("artwork/portraits/masks", isDirectory: true)
try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
let sources = [
    ("default", "public/images/evert-matias-default.png"),
    ("hover", "public/images/evert-matias-hover.png"),
] + ["left", "right", "up", "down", "up-left", "up-right", "down-left", "down-right"].map { ($0, "artwork/portraits/\($0).png") }

for (name, path) in sources {
    let handler = VNImageRequestHandler(url: root.appendingPathComponent(path), options: [:])
    let request = VNGenerateForegroundInstanceMaskRequest()
    try handler.perform([request])
    guard let result = request.results?.first, !result.allInstances.isEmpty else {
        throw NSError(domain: "PortraitMask", code: 1, userInfo: [NSLocalizedDescriptionKey: "No subject found for \(name)"])
    }
    let mask = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
    CVPixelBufferLockBaseAddress(mask, .readOnly)
    let width = CVPixelBufferGetWidth(mask)
    let height = CVPixelBufferGetHeight(mask)
    let stride = CVPixelBufferGetBytesPerRow(mask)
    let format = CVPixelBufferGetPixelFormatType(mask)
    let base = CVPixelBufferGetBaseAddress(mask)!
    var pixels = [UInt8](repeating: 0, count: width * height)
    for y in 0..<height {
        for x in 0..<width {
            let value: Float
            if format == kCVPixelFormatType_OneComponent32Float {
                value = base.advanced(by: y * stride).assumingMemoryBound(to: Float.self)[x]
            } else if format == kCVPixelFormatType_OneComponent8 {
                value = Float(base.advanced(by: y * stride).assumingMemoryBound(to: UInt8.self)[x]) / 255
            } else {
                fatalError("Unsupported foreground mask format: \(format)")
            }
            pixels[y * width + x] = UInt8(max(0, min(255, Int(value * 255))))
        }
    }
    CVPixelBufferUnlockBaseAddress(mask, .readOnly)
    var data = Data("P5\n\(width) \(height)\n255\n".utf8)
    data.append(contentsOf: pixels)
    try data.write(to: output.appendingPathComponent("\(name).pgm"))
    print("\(name): \(width)×\(height), \(result.allInstances.count) foreground instance(s)")
}
