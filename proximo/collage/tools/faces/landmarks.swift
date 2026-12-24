// Finds the face in every photo with the macOS Vision framework.
//
//   landmarks <folder of png files> <output.jsonl> [id id ...]
//
// Writes one JSON line per photo: face box, head angles and landmark points.
// All coordinates are pixels of the photo, y down. It opens no window and uses no network.

import AppKit
import CoreGraphics
import Foundation
import ImageIO
import Vision

typealias JSONObject = [String: Any]

/// Paper grey behind the cut-out, so dark hair and pale skin both keep an edge.
let backdrop = CGColor(red: 0.62, green: 0.62, blue: 0.62, alpha: 1)

func loadPhoto(_ url: URL) -> CGImage? {
    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
    return CGImageSourceCreateImageAtIndex(source, 0, nil)
}

/// Draws a region of the photo on the backdrop, optionally enlarged.
func render(_ photo: CGImage, region: CGRect, zoom: CGFloat) -> CGImage? {
    let width = Int((region.width * zoom).rounded())
    let height = Int((region.height * zoom).rounded())
    guard let context = CGContext(
        data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
        space: CGColorSpace(name: CGColorSpace.sRGB)!,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return nil }
    context.setFillColor(backdrop)
    context.fill(CGRect(x: 0, y: 0, width: width, height: height))
    context.interpolationQuality = .high
    let photoHeight = CGFloat(photo.height)
    let target = CGRect(
        x: -region.minX * zoom,
        y: -(photoHeight - region.maxY) * zoom,
        width: CGFloat(photo.width) * zoom,
        height: photoHeight * zoom
    )
    context.draw(photo, in: target)
    return context.makeImage()
}

func rounded(_ value: CGFloat) -> Double {
    (Double(value) * 100).rounded() / 100
}

/// Maps Vision's bottom-left points back to photo pixels.
struct Mapper {
    let region: CGRect
    let zoom: CGFloat
    let size: CGSize

    func point(_ source: CGPoint) -> [Double] {
        [rounded(region.minX + source.x / zoom), rounded(region.minY + (size.height - source.y) / zoom)]
    }

    func normalized(_ source: CGPoint) -> [Double] {
        point(CGPoint(x: source.x * size.width, y: source.y * size.height))
    }

    func box(_ source: CGRect) -> [Double] {
        let topLeft = normalized(CGPoint(x: source.minX, y: source.maxY))
        let bottomRight = normalized(CGPoint(x: source.maxX, y: source.minY))
        return [topLeft[0], topLeft[1], rounded(CGFloat(bottomRight[0] - topLeft[0])), rounded(CGFloat(bottomRight[1] - topLeft[1]))]
    }
}

func describe(_ face: VNFaceObservation, _ mapper: Mapper) -> JSONObject {
    var result: JSONObject = ["box": mapper.box(face.boundingBox), "confidence": Double(face.confidence)]
    if let roll = face.roll { result["roll"] = roll.doubleValue * 180 / .pi }
    if let yaw = face.yaw { result["yaw"] = yaw.doubleValue * 180 / .pi }
    if let pitch = face.pitch { result["pitch"] = pitch.doubleValue * 180 / .pi }
    guard let landmarks = face.landmarks else { return result }
    result["landmarkConfidence"] = Double(landmarks.confidence)
    let regions: [(String, VNFaceLandmarkRegion2D?)] = [
        ("contour", landmarks.faceContour), ("leftEye", landmarks.leftEye), ("rightEye", landmarks.rightEye),
        ("leftBrow", landmarks.leftEyebrow), ("rightBrow", landmarks.rightEyebrow), ("nose", landmarks.nose),
        ("noseCrest", landmarks.noseCrest), ("median", landmarks.medianLine), ("lips", landmarks.outerLips),
        ("innerLips", landmarks.innerLips), ("leftPupil", landmarks.leftPupil), ("rightPupil", landmarks.rightPupil),
    ]
    for (name, region) in regions {
        guard let region else { continue }
        result[name] = region.pointsInImage(imageSize: mapper.size).map(mapper.point)
    }
    return result
}

/// Runs the face requests on one rendering of the photo. The box request comes first because
/// its third revision is the one that measures continuous head angles.
func findFaces(_ image: CGImage, _ mapper: Mapper) -> [JSONObject] {
    let handler = VNImageRequestHandler(cgImage: image, options: [:])
    let boxes = VNDetectFaceRectanglesRequest()
    boxes.revision = VNDetectFaceRectanglesRequestRevision3
    guard (try? handler.perform([boxes])) != nil, let found = boxes.results, !found.isEmpty else { return [] }
    let request = VNDetectFaceLandmarksRequest()
    request.constellation = .constellation76Points
    request.inputFaceObservations = found
    guard (try? handler.perform([request])) != nil else { return [] }
    return (request.results ?? []).map { describe($0, mapper) }
}

/// Tries the whole photo first, then enlarged upper regions, which helps small and profile faces.
func analyse(_ photo: CGImage) -> JSONObject {
    let width = CGFloat(photo.width)
    let height = CGFloat(photo.height)
    let whole = CGRect(x: 0, y: 0, width: width, height: height)
    let attempts: [(CGRect, CGFloat)] = [
        (whole, 1), (whole, 1.6), (whole, 0.5),
        (whole.insetBy(dx: -width * 0.25, dy: -height * 0.25), 1),
        (whole.insetBy(dx: -width * 0.6, dy: -height * 0.6), 0.8),
        (CGRect(x: 0, y: -height * 0.1, width: width, height: height * 0.8), 1.4),
    ]
    var result: JSONObject = ["width": photo.width, "height": photo.height, "faces": [JSONObject]()]
    for (index, attempt) in attempts.enumerated() {
        guard let image = render(photo, region: attempt.0, zoom: attempt.1) else { continue }
        let mapper = Mapper(region: attempt.0, zoom: attempt.1, size: CGSize(width: image.width, height: image.height))
        let faces = findFaces(image, mapper)
        if !faces.isEmpty {
            result["faces"] = faces
            result["attempt"] = index
            break
        }
    }
    return result
}

let arguments = CommandLine.arguments
guard arguments.count >= 3 else {
    FileHandle.standardError.write(Data("usage: landmarks <photo folder> <output.jsonl> [id ...]\n".utf8))
    exit(2)
}
let folder = URL(fileURLWithPath: arguments[1], isDirectory: true)
let wanted = Set(arguments.dropFirst(3))
let names = ((try? FileManager.default.contentsOfDirectory(atPath: folder.path)) ?? [])
    .filter { $0.hasSuffix(".png") }
    .map { String($0.dropLast(4)) }
    .filter { wanted.isEmpty || wanted.contains($0) }
    .sorted()

var lines = [Data?](repeating: nil, count: names.count)
let lock = NSLock()
DispatchQueue.concurrentPerform(iterations: names.count) { index in
    autoreleasepool {
        var entry: JSONObject = ["id": names[index]]
        if let photo = loadPhoto(folder.appendingPathComponent(names[index] + ".png")) {
            entry.merge(analyse(photo)) { _, new in new }
        } else {
            entry["error"] = "unreadable"
        }
        let line = try? JSONSerialization.data(withJSONObject: entry, options: [.sortedKeys])
        lock.lock()
        lines[index] = line
        lock.unlock()
    }
}
var output = Data()
for line in lines.compactMap({ $0 }) {
    output.append(line)
    output.append(Data("\n".utf8))
}
do {
    try output.write(to: URL(fileURLWithPath: arguments[2]))
} catch {
    FileHandle.standardError.write(Data("cannot write the landmark file\n".utf8))
    exit(1)
}
