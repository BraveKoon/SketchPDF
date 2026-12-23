import UIKit
import WebKit

/// Lays the document out with the bundled converter page (rhwp) in a hidden web view,
/// then prints every page into one PDF. Nothing leaves the device.
@MainActor
final class HwpConverter: NSObject, WKNavigationDelegate {
  private var loading: CheckedContinuation<Void, Error>?

  func convert(_ input: URL, to output: URL) async throws -> Int {
    guard let bundleURL = Bundle(for: HwpConverter.self).url(forResource: "SketchNativeResources", withExtension: "bundle")
            ?? Bundle.main.url(forResource: "SketchNativeResources", withExtension: "bundle"),
          let html = Bundle(url: bundleURL)?.url(forResource: "hwp", withExtension: "html") else {
      throw SketchError("HWP 변환기를 찾을 수 없습니다")
    }
    let data = try Data(contentsOf: input)

    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    let web = WKWebView(frame: CGRect(x: 0, y: 0, width: 794, height: 1123), configuration: config)
    web.navigationDelegate = self
    web.scrollView.contentInsetAdjustmentBehavior = .never
    web.isUserInteractionEnabled = false
    web.accessibilityElementsHidden = true
    // iOS suspends web views that are in no window, so keep it behind the app's own view.
    let window = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.windows.first }.first
    window?.insertSubview(web, at: 0)
    defer { web.removeFromSuperview() }

    try await withCheckedThrowingContinuation { (c: CheckedContinuation<Void, Error>) in
      loading = c
      web.loadFileURL(html, allowingReadAccessTo: html.deletingLastPathComponent())
    }

    let opened = try await run(web, "return await openHwp(data)", ["data": data.base64EncodedString()]) as? [String: Any]
    if let message = opened?["error"] as? String { throw SketchError(message) }
    guard let sizes = opened?["pages"] as? [[Double]], !sizes.isEmpty else { throw SketchError("문서에 쪽이 없습니다") }

    guard let pdf = CGContext(output as CFURL, mediaBox: nil, nil) else { throw SketchError("PDF를 만들 수 없습니다") }
    for (index, size) in sizes.enumerated() {
      let rect = CGRect(x: 0, y: 0, width: size[0], height: size[1])
      web.frame = CGRect(x: 0, y: 0, width: ceil(size[0]), height: ceil(size[1]))
      _ = try await run(web, "await showPage(index); return true", ["index": index])
      let shot = WKPDFConfiguration()
      shot.rect = rect
      let data = try await web.pdf(configuration: shot)
      guard let provider = CGDataProvider(data: data as CFData),
            let page = CGPDFDocument(provider)?.page(at: 1) else { throw SketchError("\(index + 1)쪽을 만들 수 없습니다") }
      // CSS pixels (96 per inch) to PDF points (72 per inch).
      var box = CGRect(x: 0, y: 0, width: rect.width * 0.75, height: rect.height * 0.75)
      let source = page.getBoxRect(.mediaBox)
      let info = [kCGPDFContextMediaBox as String: Data(bytes: &box, count: MemoryLayout<CGRect>.size)] as CFDictionary
      pdf.beginPDFPage(info)
      pdf.scaleBy(x: box.width / source.width, y: box.height / source.height)
      pdf.translateBy(x: -source.minX, y: -source.minY)
      pdf.drawPDFPage(page)
      pdf.endPDFPage()
    }
    pdf.closePDF()
    return sizes.count
  }

  /// WebKit's own error only says that "a JavaScript exception occurred"; this keeps the reason.
  private func run(_ web: WKWebView, _ script: String, _ arguments: [String: Any]) async throws -> Any? {
    do {
      return try await web.callAsyncJavaScript(script, arguments: arguments, contentWorld: .page)
    } catch {
      let reason = (error as NSError).userInfo["WKJavaScriptExceptionMessage"] as? String ?? error.localizedDescription
      let page = try? await web.evaluateJavaScript("pageErrors.join(' / ')") as? String
      throw SketchError("한글 문서를 변환하지 못했습니다. (\(reason) \(page ?? ""))")
    }
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { finish(nil) }
  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { finish(error) }
  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { finish(error) }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { finish(SketchError("문서가 너무 커서 변환하지 못했습니다")) }

  private func finish(_ error: Error?) {
    let c = loading
    loading = nil
    if let error { c?.resume(throwing: error) } else { c?.resume() }
  }
}
