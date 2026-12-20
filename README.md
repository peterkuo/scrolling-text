# webScrollingText

**[Open webScrollingText](https://peterkuo.github.io/webScrollingText/)** · [Browse all apps](https://peterkuo.github.io/webApps/)

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. The new version takes effect on the next launch. Clearing site data removes the installed copy. Save the offline HTML first to keep this version. Saved files never update themselves.

Turn an iPhone, iPad, Android phone or Android tablet into a scrolling sign or a stationary placard. Desktop browsers work too. No account or installation is required.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/webScrollingText/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Show a message

1. Replace the sample text. Tap the small play button to check motion in the preview.
2. Choose a color, size and speed. The arrows set the direction of travel. **Still** fits the message on one line. Use a short phrase for the largest lettering. Tap **LED** to switch between dots and solid text.
3. Optionally turn on **Blink** for a slow change in text brightness or **Chase** for lights that travel around the border. Both effects work with stationary text. Pause the preview to stop the effects.
4. Tap **Full screen** or press Enter in the text field. Tap anywhere or press Esc to edit again. Rotate your device for more space.

Keep the page visible. Some browsers retain their toolbars, and the device can lock even when the app requests a screen wake lock. The preview favors readability. Full screen starts at 100% text size. In landscape the app measures the visible letters to fill most of the screen height. Still mode keeps the entire message visible. Choose from eight LED colors, starting with red. Very small lettering uses solid type. Emoji and available glyphs depend on the device.

## Join 2–5 screens

1. Set the text and style on one device. Tap the two-screen icon (**Wall**) and choose the number of screens. Place the devices side by side in landscape with their centers aligned. Positions run from left to right.
2. For a quick test, tap **Invite**. Scan the code on each other device, or use **Wall → Join** inside an already loaded app and scan or paste the invitation. Select a different position on each device. Tap **Full screen** on all devices in any order. Tap the screen to return.
3. For a better fit, open **Size & timing**. The default is 140 × 65 mm per screen with a 4 mm gap. Measure the visible width and height of each display, or match the yellow line to a 5 cm ruler in landscape. Enter the distance between adjacent lit areas including bezels. The shortest screen sets the shared letter height. Taller screens have black margins. Adjust timing per device in 50 ms steps.

**Invite** includes one copy of the message, style, dimensions and start time. Set each device clock to automatic before going offline. Share again after changes. For completely offline use, open the app on every device beforehand or use the downloaded HTML and the built-in scanner. Opening a link in a fresh browser requires internet access.

**Live** uses a local WebRTC data channel. Connect to the same Wi-Fi. On the host choose **Live → Pair one screen**. On the next device choose **Wall → Join** and scan the host code. On the host tap **Scan reply** and scan the other screen. Repeat for each additional device. A green dot marks connected positions. The host can edit the Wall text, guests can calibrate their own screens and the app estimates clock differences. Closing the panel keeps the session active. Choose **Leave wall** to disconnect. Playback continues with the last received settings if the connection drops.

Some browsers restrict cameras or direct connections. Guest Wi-Fi and hotspots may isolate devices. Use a trusted network, paste the code if camera access is unavailable or use **Invite** if pairing fails. Differences in local fonts, device clocks and refresh rates can leave visible seams.

## Languages and privacy

Select the globe for 18 interface languages. Automatic uses the browser’s primary language, falling back to English if unsupported. A link such as `?lang=zh-TW` overrides the saved language for that visit. Only your language choice is stored by the app. Local messages and settings stay in memory and are excluded from downloads. Invites embed them in the URL fragment. Anyone with the link can read them. The app clears the fragment after loading, but browsers, clipboards and scanners can retain copies. Live pairing exchanges connection details and sends Wall updates directly to peers. Share codes only with people you trust. Camera frames are decoded on the device. No signaling or relay service is used.  [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) logs visitor IP addresses for security.

[English](https://peterkuo.github.io/webScrollingText/?lang=en) · [繁體中文](https://peterkuo.github.io/webScrollingText/?lang=zh-TW) · [简体中文](https://peterkuo.github.io/webScrollingText/?lang=zh-CN) · [日本語](https://peterkuo.github.io/webScrollingText/?lang=ja) · [한국어](https://peterkuo.github.io/webScrollingText/?lang=ko) · [Español](https://peterkuo.github.io/webScrollingText/?lang=es) · [Português](https://peterkuo.github.io/webScrollingText/?lang=pt) · [Français](https://peterkuo.github.io/webScrollingText/?lang=fr) · [Deutsch](https://peterkuo.github.io/webScrollingText/?lang=de) · [Italiano](https://peterkuo.github.io/webScrollingText/?lang=it) · [Русский](https://peterkuo.github.io/webScrollingText/?lang=ru) · [Türkçe](https://peterkuo.github.io/webScrollingText/?lang=tr) · [العربية](https://peterkuo.github.io/webScrollingText/?lang=ar) · [हिन्दी](https://peterkuo.github.io/webScrollingText/?lang=hi) · [বাংলা](https://peterkuo.github.io/webScrollingText/?lang=bn) · [Bahasa Indonesia](https://peterkuo.github.io/webScrollingText/?lang=id) · [Tiếng Việt](https://peterkuo.github.io/webScrollingText/?lang=vi) · [ไทย](https://peterkuo.github.io/webScrollingText/?lang=th)

## Offline use

- **iPhone and iPad** — Visit the hosted app in Safari. Choose Share → Add to Home Screen → Add.
- **Android phones and tablets** — In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.

Launch once online from the home screen to cache the app. Storage can be cleared by your browser or device. For a separate offline copy, use **Ctrl+S**, **⌘S** or **? → Download offline HTML** on the web page. Open the downloaded `webScrollingText.html` alone in a browser with JavaScript enabled. Some file viewers disable scripts. Download again to update.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. Run from the repository root.

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 43183
```

Open [the local preview](http://127.0.0.1:43183/). Change the port for a fresh service worker cache. To regenerate the original app icons, run `node tools/icons.mjs`. Rebuild and commit `offline.html` after changing any embedded source, translation, version or license.

GitHub Pages serves the root of `main` in [peterkuo/webScrollingText](https://github.com/peterkuo/webScrollingText). For an authorized release, run `node tools/publish.mjs` from a clean `main`. Check the Pages deployment, live version, behavior and offline download separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Third-party licenses](THIRD_PARTY.txt) · [Source and licensing notes](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
