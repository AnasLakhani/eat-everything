# Eat Everything

**You have 45 seconds to eat a city. The last burger runs away.**

<a href="https://apps.apple.com/app/apple-store/id6847920127?pt=127250548&amp;ct=github&amp;mt=8"><img src="docs/images/download-on-the-app-store.svg" width="156" alt="Download Eat Everything on the App Store"></a>

[Play in your browser](https://eat-everything-two.vercel.app/) · [How to play](docs/playing.md) · [Build for iPhone](ios/README.md) · [☕ Buy me a coffee](https://buymeacoffee.com/anaslakhani)

<p align="center">
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/01-Snack-City.png"><img src="docs/images/ios-1.1/snack-city.webp" width="32%" alt="Munch in Snack City between the burger, donut, pizza and fries shops"></a>
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/07-Coral-Pier.png"><img src="docs/images/ios-1.1/coral-pier.webp" width="32%" alt="Bubbles collecting strawberries along the beach at Coral Pier"></a>
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/06-Wild-West.png"><img src="docs/images/ios-1.1/wild-west.webp" width="32%" alt="Sprout surrounded by barrels, cacti and covered wagons in Wild West"></a>
</p>

<details>
<summary>See 7 more iPhone screenshots from version 1.1</summary>

<p align="center">
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/02-Christmas-Village.png"><img src="docs/images/ios-1.1/christmas-village.webp" width="24%" alt="Pip collecting XP between snowy trees in Christmas Village"></a>
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/03-Pizza-Plaza.png"><img src="docs/images/ios-1.1/pizza-plaza.webp" width="24%" alt="Flurry facing a ring of pizza slices around the Pizza Plaza fountain"></a>
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/05-Candy-Cove.png"><img src="docs/images/ios-1.1/candy-cove.webp" width="24%" alt="Taffy eating gumdrops among giant lollipops in Candy Cove"></a>
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/09-Cloud-Kitchen.png"><img src="docs/images/ios-1.1/cloud-kitchen.webp" width="24%" alt="Munch surrounded by pancakes above the clouds in Cloud Kitchen"></a>
</p>

<p align="center">
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/04-Characters.png"><img src="docs/images/ios-1.1/characters.webp" width="32%" alt="All nine playable monsters in the character picker"></a>
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/08-Levels.png"><img src="docs/images/ios-1.1/levels.webp" width="32%" alt="The Levels menu showing the six Toy Box stages and their goals"></a>
  <a href="assets/app-store/1.1/en-US/iphone-1320x2868/10-Volcano-Feast.png"><img src="docs/images/ios-1.1/volcano-feast.webp" width="32%" alt="Munch chasing the dino donut around a lava pool in Volcano Feast"></a>
</p>

</details>

[Full-resolution screenshots](assets/app-store/1.1/en-US/iphone-1320x2868/) · [Browse game assets](assets/README.md)

Start with fries and donuts. Grow big enough to swallow cars, shops and eventually whole towers. When the Mega Burger starts running, cut across the block to catch it.

Eat Everything is a mobile-friendly Three.js arcade game with nine playable monsters, 19 achievements, 36 numbered levels and two special islands. The clock starts on your first move. XP stays with you even on a timeout. Your monster starts small again each round.

## Levels

Open **Levels**, pick a level and press **Play**. Use the numbered shortcuts to jump through the list or the star to find Christmas Village and Wild West. Your selection stays with you when you switch characters or reopen the game.

Levels 1–6 are the original islands. **Next level** on Moon Base takes you to Level 7, Corner Café. You can also jump directly to levels 7–11 from a fresh save. Levels 7–36 span Snack City, Coral Coast, Toy Box, Cloud Kitchen and Dino Valley. Clear four in a group to open its finale and the next group. All six earn a badge and a one-time 500 XP bonus. Clear all 30 to wear a gold crown.

For local playtesting, append `#practice` to a fresh `npm run dev` or `npm run lan` URL with no counts receiver configured. Levels 7–36 are all open and progress stays in memory. Reload the page without the fragment for normal saves and unlocks.

## What's new · December 23, 2026

Tap a spot and your monster turns and walks there. Drag and keyboard controls still work. Play as Pip right away, Bubbles at rank 2 and Ziggy at rank 6. Listen for music on the home screen after your first tap. Look under **What's new** for past updates and **Give feedback** for adult feedback in the hosted game.

Previous updates added Wild West, island obstacles, XP and badges.

## Play a round

- **Phone** — Tap a spot to walk there. Tap again to change direction or drag to steer. Tap **Dash** for a boost.
- **Computer** — Click a spot to walk there. Hold the mouse button, use WASD or press the arrow keys to steer. Press Space to dash and Escape to pause.
- **Offline** — Download [the repository ZIP](https://github.com/AnasLakhani/eat-everything/archive/refs/heads/main.zip), extract it and open `dist/eat-everything.html` in a WebGL 2 browser. Everything needed to play is in that file.

Two special islands are open from your first run. In **Levels**, pick **Wild West** to dodge tumbleweeds and chase the Bandit Bean, or **Christmas Village** to collect golden bells and catch the sleigh. For the other islands, see the [level and unlock guide](docs/playing.md#levels-and-rewards).

No sign-in, ads or in-app purchases. Saves stay on the device. The default open-source build has no analytics connection.

## The prompt that started it

I started with a broad question about making a silly, replayable game for kids and adults. I wanted to see how much a quick movement, a sound and a very short round could do. My first concept felt boring. This was the prompt that changed the project.

> the entire concept was boring. lets try eat everything and build a small demo in three js

I built the game with help from OpenAI Codex. The next two questions shaped the version you can play today.

> But is this mobile friendly?

> add a timer to eat everything because there will be no challenge for the user

The timer gave the game a finish line. Making the final snack run away gave you a reason to save your dash. [Read the original brief and try a starter prompt](docs/prompts.md).

## Run locally

Install Node.js 22 or newer and npm. No account, API key or backend is needed.

```sh
git clone https://github.com/AnasLakhani/eat-everything.git
cd eat-everything
npm ci
npm run dev
```

Open [localhost on port 4174](http://127.0.0.1:4174/) and refresh after edits. To test on a phone, run `npm run lan` and open the printed address on the same trusted Wi-Fi network. Restart the LAN server after edits.

| Command | What it does |
| --- | --- |
| `npm test` | Tests movement, maps, timers, progression, sound and action counts |
| `npm run build` | Creates the single HTML file used by the browser and iPhone app |
| `node web-pages.mjs` | After a build, generates the website and policy pages in `dist/web/` |
| `node build.mjs --serve --bites` | Opens a local animation lab at [port 4186](http://127.0.0.1:4186/) where you can slow down a building bite |
| `npm ci --prefix receiver` | Installs the optional receiver dependencies |
| `node --test receiver/tests/*.test.mjs` | Tests the receiver without sending live events |

For your own deployment, run `SITE_URL=https://game.example node web-pages.mjs` with your HTTPS origin. Publish the full `dist/web/` folder so the home page and `/play/` both have a preview image when shared.

## What's inside

| Technology | What it does in the game |
| --- | --- |
| JavaScript, Three.js and WebGL 2 | Build the monsters, food, shops, islands and movement from code |
| HTML, CSS, SVG, Luckiest Guy and Nunito | Draw menus, badges, lettering and touch controls |
| Web Audio API | Generates and plays bite, dash, button and reward sounds |
| localStorage and iOS UserDefaults | Remember XP, characters, achievements and settings |
| Node.js, esbuild and Node's test runner | Bundle scripts, fonts and styles into one file and test the game |
| Swift, UIKit, WKWebView and XCTest | Run the same game offline on iPhone with native saves, haptics and UI tests |
| XcodeGen | Regenerate the included Xcode project when its configuration changes |
| Vercel and PostHog | Host the live site and process optional game counts through a separate receiver |

Read the [code map](docs/code-map.md) to find a specific mechanic. The [iOS guide](ios/README.md) covers signing your own build. For a fork, review the [optional analytics guide](ANALYTICS.md) and replace the support and policy text in `src/legal.js` before deploying your own site.

## Contribute

What should the next monster eat? [Open an issue](https://github.com/AnasLakhani/eat-everything/issues) with a level idea or a bug you can reproduce. For a code change, run the tests, rebuild the HTML and include a screenshot or short clip for visual changes. Keep local signing files and credentials out of pull requests.

## Support

If you enjoyed the game or used the code in a project, [buy me a coffee ☕](https://buymeacoffee.com/anaslakhani). Sharing your favorite route through Snack City helps too.

## License

The original game code, artwork, sounds and documentation are available under the [MIT License](LICENSE). The bundled Three.js library (MIT), Luckiest Guy (Apache 2.0) and Nunito (SIL Open Font License 1.1) retain their own licenses. The offline HTML includes their notices.

The App Store badge belongs to Apple and is subject to [Apple’s marketing guidelines](https://developer.apple.com/app-store/marketing/guidelines/).
