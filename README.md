# Diamond Crowns

A concept site for **diamondcrowns**, a bridal label that makes crystal crowns, tiaras and parures.

This is a design concept, not a live shop. Nothing is for sale, no order is taken and no price is shown. The fitting form builds a message you paste into Instagram; it sends nothing. The page is `noindex`.

## What a visitor can do

- **Hero.** A swag tiara rendered live on velvet. Every stone is a real brilliant cut, lit by a small photo studio that turns with the cursor.
- **Collection.** The five pieces as a numbered list that lights the matching photograph. Each opens a detail dialog and can go in the tray.
- **Atelier.** A tiara or full crown made up of choices: motif (swags, starburst, dome cluster, gothic spires), metal tone, accent stone, accent cut, height, an engraving inside the band and four lights (atelier, ballroom, garden, candlelight). From there the visitor can:
  - save a 2000 x 1500 render;
  - copy a link that reopens the same crown;
  - bring the design into the fitting message.
- **Mirror.** Add a photo, or use the camera, then drag, size and tilt the composed crown on it and save the picture. Nothing leaves the device.
- **Fitting.** Name, piece, day, time and a note, plus the composed crown if there is one. The result is a message to copy into Instagram.

## Files

- `index.html`, `styles.css`: the page. The dark velvet theme is the default; an ivory theme comes from the header toggle and is remembered.
- `js/app.js`: theme, nav, reveal, collection, tray, dialogs, fitting form. Loads the 3D modules only when they come near the screen.
- `js/store.js`: the pieces, the tray, the saved design and the message builder.
- `js/stage.js`: the renderer, the studio lights, the velvet backdrop, the star glints, bloom, orbit and snapshots.
- `js/crown.js`: builds the crown from the chosen options, with no model files.
- `js/gems.js`: the cut geometry and the diamond shader (refraction from the studio, Fresnel, fire).
- `js/hero.js`, `js/atelier.js`, `js/mirror.js`: the three 3D sections.
- `vendor/three.js`: Three.js 0.187 with the post-processing passes, bundled into one file so the page makes no third-party requests.
- `assets/img`: photographs from the label's own Instagram posts, cropped at their native 738px width.
- `assets/fonts`: Bodoni Moda and Inter, self-hosted.
- `tools/lab.html`: a dev page that shows any crown on its own, for example `tools/lab.html?form=crown&motif=spire&light=candle`.

## Running it

Serve the folder; the modules need http, not `file://`:

```
python -m http.server 8000
```

There is no build step and nothing to install. Browsers without WebGL 2 get the photographs and the forms; the 3D sections say what they need.
