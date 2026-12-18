# webScrollingText

[Open the standalone HTML file](./offline.html) in a browser after downloading it. A hosted site is pending.

Turn an iPhone, iPad, Android phone or Android tablet into a scrolling sign or a stationary placard. Desktop browsers work too. No account or runtime dependencies are required.

## Show a message

1. Replace the sample text. Tap the small play button to check motion in the preview.
2. Choose a color, size and speed. The arrows set the direction of travel. **Still** fits the message on one line. Use a short phrase for the largest lettering. Tap **LED** to switch between dots and solid text.
3. Tap **Full screen** or press Enter in the text field. Tap anywhere or press Esc to edit again. Rotate your device for more space.

Keep the page visible. Some browsers retain their toolbars, and the device can lock even when the app requests a screen wake lock. The preview favors readability. In full screen, the text scales to the available space. Very small lettering uses solid type. Emoji and available glyphs depend on the device.

## Languages and privacy

Select the globe for 18 interface languages. Automatic uses the browser’s primary language, falling back to English if unsupported. A link such as `?lang=zh-TW` overrides the saved language for that visit. Only your language choice is stored by the app. Messages and display settings stay in memory. The app does not transmit your text or include it in downloads. Analytics are disabled.

## Offline use

- **iPhone and iPad** — Visit the hosted app in Safari. Choose Share → Add to Home Screen → Add.
- **Android phones and tablets** — In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.

Launch once online from the home screen to cache the app. Storage can be cleared by your browser or device. For a separate offline copy, use **Ctrl+S**, **⌘S** or **? → Download offline HTML** on the web page. Open the downloaded `webScrollingText.html` alone in a browser with JavaScript enabled. Some file viewers disable scripts. Download again to update.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the repository root.

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 43172
```

Open [the local preview](http://127.0.0.1:43172/). Change the port for a fresh service worker cache. To regenerate the original app icons, run `node tools/icons.mjs`. Rebuild and commit `offline.html` after changing any embedded source, translation, version or license.

After release authorization and confirmation of the destination, run `node tools/publish.mjs` from a clean `main` with the confirmed `origin`. Check the Pages deployment, live version, behavior and offline download separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Source and licensing notes](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)
