import ExpoModulesCore
import PDFKit
import UIKit

final class SketchError: Exception, @unchecked Sendable {
  private let message: String
  init(_ message: String, file: String = #fileID, line: UInt = #line, function: String = #function) {
    self.message = message
    super.init(file: file, line: line, function: function)
  }
  override var reason: String { message }
}

public class SketchNativeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SketchNative")

    /// Converts a .hwp/.hwpx file into a PDF and returns the page count.
    AsyncFunction("hwpToPdf") { (input: URL, output: URL) async throws -> Int in
      try await HwpConverter().convert(input, to: output)
    }

    /// Renders the given zero-based pages as JPEG files and returns their URLs.
    AsyncFunction("pdfToImages") { (input: URL, folder: URL, pages: [Int], dpi: Double) throws -> [String] in
      guard let doc = PDFDocument(url: input) else { throw SketchError("PDF를 열 수 없습니다") }
      guard !doc.isLocked else { throw SketchError("암호가 걸린 PDF는 이미지로 바꿀 수 없습니다") }
      return try pages.map { index in
        try autoreleasepool {
          guard let page = doc.page(at: index) else { throw SketchError("\(index + 1)쪽을 찾을 수 없습니다") }
          let url = folder.appendingPathComponent("\(index + 1).jpg")
          try Self.jpeg(page, dpi: dpi).write(to: url)
          return url.absoluteString
        }
      }
    }

    /// Opens one share sheet for several files.
    AsyncFunction("shareFiles") { (files: [URL]) throws in
      guard let top = self.appContext?.utilities?.currentViewController() else {
        throw SketchError("공유 화면을 열 수 없습니다")
      }
      let sheet = UIActivityViewController(activityItems: files, applicationActivities: nil)
      sheet.popoverPresentationController?.sourceView = top.view
      sheet.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY, width: 0, height: 0)
      top.present(sheet, animated: true)
    }.runOnQueue(.main)
  }

  private static func jpeg(_ page: PDFPage, dpi: Double) throws -> Data {
    var size = page.bounds(for: .cropBox).size
    if page.rotation % 180 != 0 { size = CGSize(width: size.height, height: size.width) }
    guard size.width > 0, size.height > 0 else { throw SketchError("쪽 크기를 읽을 수 없습니다") }
    // Very large pages are capped, so that one poster cannot use up the memory.
    let scale = min(dpi / 72, 5000 / max(size.width, size.height))
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    let pixels = CGSize(width: (size.width * scale).rounded(), height: (size.height * scale).rounded())
    return UIGraphicsImageRenderer(size: pixels, format: format).jpegData(withCompressionQuality: 0.9) { r in
      UIColor.white.setFill()
      r.fill(CGRect(origin: .zero, size: pixels))
      r.cgContext.translateBy(x: 0, y: pixels.height)
      r.cgContext.scaleBy(x: scale, y: -scale)
      page.draw(with: .cropBox, to: r.cgContext)
    }
  }
}
