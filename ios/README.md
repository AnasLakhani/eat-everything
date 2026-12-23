# Eat Everything for iPhone

The Swift app runs the same HTML game in a local WKWebView. It supports iOS 16.4 and newer in portrait and landscape. No Apple account is needed to play. The public repository includes the offline bundle so you can start in the simulator without installing Node.

## Run in Xcode

1. Open `ios/EatEverything.xcodeproj`, choose the **EatEverything** scheme and select an iPhone simulator. Press **Run**.
2. For a physical device, create the ignored file `ios/Signing.local.xcconfig` with your own values.

```xcconfig
DEVELOPMENT_TEAM = YOUR_TEAM_ID
GAME_BUNDLE_ID = com.example.youruniquegame
```

3. Connect your iPhone, select it in Xcode and press **Run**. Use a bundle identifier registered to your own team. Keep signing files, archives and provisioning profiles out of Git.

## Updating the game

- After changing the Three.js game, run `npm ci`, `npm test` and `npm run build` in the parent folder, then rebuild the app in Xcode.
- Only project configuration changes require XcodeGen. Edit `ios/project.yml` and run `xcodegen generate` in this folder to regenerate the project. To regenerate the artwork, run `swift RenderArtwork.swift` in this folder.
- With an iPhone simulator already running, run `node --test ios/SaveTests/roundtrip.test.mjs` from the repository root. To select a specific running simulator, set `SIMULATOR_UDID`. This standalone test sends web profiles through the actual Swift save bridge in two separate processes using isolated preferences. It checks older saves and the one-time Wild West badge reward without installing the game.
- Use **Product → Test** on an iPhone simulator running iOS 17 or newer. The UI test checks startup, help, privacy, level, character and achievement menus, steering, growth, dash, rotation, background pausing and persistence of XP and sound across relaunches. Screenshots are attached to the test result.

The app loads only the bundled HTML in WebKit. Its native bridge stores XP, lifetime badge progress, island clears, selected level, character and sound preference in the app's own defaults. Build 1's completed islands grant 2,000 XP each plus their one-time badge rewards. The original storage key stays the same. Browser saves are independent. The game respects Reduce Motion and disables gameplay haptics when muted. The in-app privacy information is under **How to play → Privacy**.

## Checking frame rate

For an on-device test in Xcode, add `-ShowGameFPS` under **Run → Arguments Passed On Launch** in the Debug scheme. The overlay shows recent animation frames per second, draw calls, triangles and the 3D drawing buffer size. The UI test records a sample when available. Use a real iPhone for performance decisions. The simulator shares the Mac's graphics hardware.

For a separate Safari comparison on the same device, append `#fps` to the local Wi-Fi preview URL and reload. Both diagnostics are local and send no performance data. Release builds ignore the Xcode switch. A new iOS build is required for a change to reach installed copies.

## Sharing and distribution

The default build has no analytics endpoint. The [optional receiver](../ANALYTICS.md) needs separate configuration. Review the privacy manifest, in-game policies and App Store disclosures for the features in your distribution. The arithmetic prompt does not verify parental consent.

`ExportOptions.plist` is a development export template. `TestFlight.plist` is an internal testing upload template. For a build intended for both external TestFlight and App Store review, use `AppStoreExport.plist` to export locally from a signed Release archive. It preserves the archive’s build number and leaves upload as a separate step. Check the latest build number and automatic tester group distribution settings in App Store Connect before uploading. Update both `project.yml` and the generated project when changing the number. The repository does not give access to an existing TestFlight group or App Store record.
