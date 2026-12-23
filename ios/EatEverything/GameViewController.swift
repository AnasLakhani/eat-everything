import UIKit
import WebKit

final class GameViewController: UIViewController, WKNavigationDelegate {
    private let file = Bundle.main.url(forResource: "eat-everything", withExtension: "html")
    private let bridge = GameBridge()
    private var webView: WKWebView!
    private let cover = UIImageView(image: UIImage(named: "LaunchArt"))
    private var recoveryAttempts = 0

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(bridge, name: "eatEverything")
        let game = WKWebView(frame: .zero, configuration: config)
        game.navigationDelegate = self
        game.allowsBackForwardNavigationGestures = false
        game.allowsLinkPreview = false
        game.isOpaque = false
        game.backgroundColor = UIColor(named: "LaunchBackground")
        game.scrollView.backgroundColor = .clear
        game.scrollView.contentInsetAdjustmentBehavior = .never
        game.scrollView.bounces = false
        game.scrollView.isScrollEnabled = false
        self.webView = game
        self.view = game

        // Keep the launch artwork up while WebKit creates the 3D scene.
        cover.frame = game.bounds
        cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        cover.backgroundColor = game.backgroundColor
        cover.contentMode = .center
        cover.isUserInteractionEnabled = true
        game.addSubview(cover)
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        bridge.onFailure = { [weak self] in self?.showRetry() }
        bridge.onReady = { [weak self] in
            self?.recoveryAttempts = 0
            self?.cover.isHidden = true
        }
        loadGame()
    }

    private func loadGame(retry: Bool = false) {
        cover.isHidden = false
        guard let file else {
            showRetry()
            return
        }
        let content = webView.configuration.userContentController
        content.removeAllUserScripts()
        // Restore at document start so level selection and unlocks are correct on the first frame.
        content.addUserScript(WKUserScript(
            source: "window.eatEverythingSave = \(bridge.savedJSON); window.eatEverythingRetry = \(retry);",
            injectionTime: .atDocumentStart, forMainFrameOnly: true
        ))
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-ShowGameFPS") {
            content.addUserScript(WKUserScript(source: "window.eatEverythingShowFPS = true;",
                                               injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        webView.loadFileURL(file, allowingReadAccessTo: file)
    }

    func setActive(_ active: Bool) {
        guard isViewLoaded else { return }
        if !active {
            // Enter the game's pause screen before iOS suspends the web content process.
            webView.evaluateJavaScript("window.dispatchEvent(new Event('blur'))", completionHandler: nil)
        }
        webView.setAllMediaPlaybackSuspended(!active, completionHandler: nil)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, url.isFileURL,
              url.standardizedFileURL == file?.standardizedFileURL,
              navigationAction.targetFrame?.isMainFrame == true else {
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        recoveryAttempts += 1
        if recoveryAttempts == 1 { loadGame() } else { showRetry() }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { showRetry() }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { showRetry() }
    }

    private func showRetry() {
        guard presentedViewController == nil else { return }
        let alert = UIAlertController(title: "Couldn’t start the game",
                                      message: "Your unlocked levels are still saved.",
                                      preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Try again", style: .default) { [weak self] _ in
            self?.loadGame(retry: true)
        })
        present(alert, animated: true)
    }
}
