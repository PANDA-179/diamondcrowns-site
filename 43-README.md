# Diamond Crowns

A concept storefront for **diamondcrowns**, a bridal jewellery label that sells crystal crowns, tiaras and parures.

This is a design concept, not a live shop. Nothing is for sale, no order is taken, and no price is shown. The fitting form composes a message you can paste into Instagram; it does not send anything.

## What is here

- `index.html`: one page: hero, the crown assembly, the collection, a detail study, the atelier, the fitting form.
- `styles.css`: dark velvet theme by default, an ivory "salon" theme via the toggle in the header. Theme choice is remembered.
- `app.js`: theme toggle, sticky nav, reveal on scroll, the tray (a shortlist of pieces), the piece dialogs, and the fitting form.
- `store.js`: the five pieces and their copy, plus the message builder.
- `scene.js`: the crystal crown, drawn in WebGL with Three.js. No model files: the crown is built from geometry at load time.
- `three.module.js`: Three.js r161, vendored so the page has no third-party requests.
- `*.jpg`: product photographs, cropped from the label's own Instagram posts at their native width.
- `*.woff2`: Bodoni Moda and Inter, self-hosted.

## Photography

The eleven photographs come from the label's Instagram grid. Each was cropped to remove the app interface (header, carousel counter, caption, footer) and exported at the source width of 738px, so nothing was upscaled. Some of the label's posts are marked by Instagram as AI-generated; the images are used as they were published.

## Running it

Open `index.html`, or serve the folder:

```
python3 -m http.server 8000
```

The page is static: no build step, no dependencies to install.

## Notes

- Copy that appears in quotation marks ("it's a statement of elegance", "Made to be noticed, never to be overlooked") is the label's own caption text.
- Names, descriptions and specifications are written for the concept and are placeholders.
- `robots.txt` keeps the page out of search results while it is a concept.
