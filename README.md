# Scrolling text

**[Open Scrolling text](https://peterkuo.github.io/scrolling-text/)** · [Browse all apps](https://peterkuo.github.io/webApps/)

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. The new version takes effect on the next launch. Clearing site data removes the installed copy. Save the offline HTML first to keep this version. Saved files never update themselves.

Turn an iPhone, iPad, Android phone or Android tablet into a scrolling sign or a stationary placard. Desktop browsers work too. No account or installation is required.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/scrolling-text/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Show a message

1. Replace the sample text. Tap the small play button to check motion in the preview.
2. Choose a color, size and speed. The arrows set the direction of travel. **Still** fits the message on one line. Use a short phrase for the largest lettering. Tap **LED** to switch between dots and solid text.
3. Optionally turn on **Blink** for a slow change in text brightness or **Chase** for lights that travel around the border. Both effects work with stationary text. Pause the preview to stop the effects.
4. Tap **Full screen** or press Enter in the text field. Scrolling text glides in from the edge. Tap anywhere on the screen to reveal alignment controls (restart, rewind/fast-forward, pause, flip direction, `A−`/`A+` text size, and exit), or press Esc to return immediately. Rotate your device for more space.

Keep the page visible. Some browsers retain their toolbars, and the device can lock even when the app requests a screen wake lock. The preview favors readability. Full screen starts at 100% text size. In landscape the app measures the visible letters to fill most of the screen height. Still mode keeps the entire message visible. Choose from eight LED colors, starting with red. Very small lettering uses solid type. Emoji and available glyphs depend on the device.

## Tile multiple screens

1. Set the message and style on one device, then tap **Tile screens** in the top bar. **Share this app** in Help sends the app link without your message.
2. Friends can scan the QR code with their camera or open the copied link to load the exact same message and settings (`#s=...` fragment).
3. Line up phones side by side, match letter height with `A−`/`A+` (or the text size slider), and tap **Full screen** one by one so the text flows naturally across screens. Use the tap-to-reveal full-screen bar (pause, rewind/fast-forward, restart, flip direction, `A−`/`A+`) to fine-tune alignment.

Because scrolling velocity scales with letter height, phones adjusted to the same visual letter height scroll at the same physical speed. Border Chase runs independently on each screen.

## Languages and privacy

Select the globe for 18 interface languages. Automatic uses the browser’s primary language, falling back to English if unsupported. A link such as `?lang=zh-TW` overrides the saved language for that visit. Only your language choice is stored by the app. Local messages and settings stay in memory and are excluded from downloads. Shared links embed them in the URL fragment (`#s=`), which is not sent to the server; anyone with the link can read them. The app clears the fragment after loading, but browsers, clipboards and scanners can retain copies. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) logs visitor IP addresses for security.

[English](https://peterkuo.github.io/scrolling-text/?lang=en) · [繁體中文](https://peterkuo.github.io/scrolling-text/?lang=zh-TW) · [简体中文](https://peterkuo.github.io/scrolling-text/?lang=zh-CN) · [日本語](https://peterkuo.github.io/scrolling-text/?lang=ja) · [한국어](https://peterkuo.github.io/scrolling-text/?lang=ko) · [Español](https://peterkuo.github.io/scrolling-text/?lang=es) · [Português](https://peterkuo.github.io/scrolling-text/?lang=pt) · [Français](https://peterkuo.github.io/scrolling-text/?lang=fr) · [Deutsch](https://peterkuo.github.io/scrolling-text/?lang=de) · [Italiano](https://peterkuo.github.io/scrolling-text/?lang=it) · [Русский](https://peterkuo.github.io/scrolling-text/?lang=ru) · [Türkçe](https://peterkuo.github.io/scrolling-text/?lang=tr) · [العربية](https://peterkuo.github.io/scrolling-text/?lang=ar) · [हिन्दी](https://peterkuo.github.io/scrolling-text/?lang=hi) · [বাংলা](https://peterkuo.github.io/scrolling-text/?lang=bn) · [Bahasa Indonesia](https://peterkuo.github.io/scrolling-text/?lang=id) · [Tiếng Việt](https://peterkuo.github.io/scrolling-text/?lang=vi) · [ไทย](https://peterkuo.github.io/scrolling-text/?lang=th)

## Offline use

- **iPhone and iPad** — Visit the hosted app in Safari. Choose Share → Add to Home Screen → Add.
- **Android phones and tablets** — In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.

Launch once online from the home screen to cache the app. Storage can be cleared by your browser or device. For a separate offline copy, use **Ctrl+S**, **⌘S** or **? → Download offline HTML** on the web page. Open the downloaded `scrolling-text.html` alone in a browser with JavaScript enabled. Some file viewers disable scripts. Download again to update.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. Run from the repository root.

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 43183
```

Open [the local preview](http://127.0.0.1:43183/). Change the port for a fresh service worker cache. To regenerate the original app icons, run `node tools/icons.mjs`. Rebuild and commit `offline.html` after changing any embedded source, translation, version or license.

GitHub Pages serves the root of `main` in [peterkuo/scrolling-text](https://github.com/peterkuo/scrolling-text). For an authorized release, run `node tools/publish.mjs` from a clean `main`. Check the Pages deployment, live version, behavior and offline download separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Third-party licenses](THIRD_PARTY.txt) · [Source and licensing notes](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
