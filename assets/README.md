# Eat Everything assets

[iOS 1.1 screenshots](app-store/1.1/en-US/iphone-1320x2868/) · [Release text](app-store/1.1/en-US/) · [Character portraits](game/characters/) · [Logo](brand/eat-everything-logo.png)

To browse the collection offline, [download the repository](https://github.com/AnasLakhani/eat-everything/archive/refs/heads/main.zip), extract it and open `assets/index.html`. Search by character, level or filename, preview sounds, or open the [CSV inventory](inventory.csv).

![The ten iPhone screenshots for version 1.1 in App Store order](app-store/1.1/en-US/gallery.png)

## App Store

| Version | Full-resolution iPhone images | Copy |
| --- | --- | --- |
| 1.1 · build 6 | [10 screenshots](app-store/1.1/en-US/iphone-1320x2868/) | [What’s New](app-store/1.1/en-US/whats-new.txt) · [Description](app-store/1.1/en-US/description.txt) · [Promotional text](app-store/1.1/en-US/promotional-text.txt) |
| 1.0 | [7 screenshots](app-store/1.0/en-US/iphone-1320x2868/) | [Original listing files](app-store/1.0/en-US/) |

The numbered PNGs preserve the filenames and order used in App Store Connect. Only the files inside the device folder are upload images. The gallery is a small preview. The [header and search artwork](app-store/product-page/) have separate uses.

## Game and brand

| Folder | What it contains |
| --- | --- |
| [Brand](brand/) | Logo, app icon, social avatar, link preview, launch images and fonts with their licenses |
| [Characters](game/characters/) | Munch, Sprout, Flurry, Nova, Taffy, Orbit, Pip, Bubbles and Ziggy |
| [Islands](game/islands/) | Eight transparent map thumbnails |
| [Items](game/icons/) · [Controls](game/ui/) | 36 level and badge images and 12 scalable interface symbols |
| [Other screenshots](screenshots/) | Menu and progression screens by version |
| [Sound effects](audio/effects/) · [Sound previews](audio/previews/) | Individual WAV effects and listening samples |
| [Social](social/) | Web game QR code, previous launch copy and links to the 1.1 announcements |
| [Video](video/) | Storyboard, master prompt, edit timeline, captions, voiceover script and stills from the original trailer |

The transparent 320 × 320 PNGs come from the [Three.js gallery](../src/gallery.js). The [interface symbols](../src/index.html) and [native image catalog](../ios/EatEverything/Assets.xcassets/) remain in their runtime locations. These exports can be used for marketing without changing the game.

## Working with the collection

Keep future screenshots in `app-store/<version>/<locale>/<device>-<width>x<height>/`. Use two-digit prefixes for display order. Keep release text alongside the device folder. Give reusable art descriptive lowercase names separated by hyphens.

The video guide and shot list refer to the original trailer. Use the 1.1 screenshots for the current controls, levels and characters. Original video masters, alternate captures and packaged ZIPs are kept outside Git.

Keep the [MIT license](../LICENSE) with redistributed game files. The two fonts have their own [license notices](brand/fonts/).
