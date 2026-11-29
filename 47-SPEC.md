# Spec

## Goal

A single-page concept storefront for the bridal jewellery label diamondcrowns, built to show the brand at its best on a phone and on a desktop. It is a portfolio piece, not a shop.

## Constraints

- Static files only. No build step, no CDN, no third-party requests at runtime.
- Photography at source resolution (738px wide), cropped free of the Instagram interface, never upscaled.
- No invented commerce: no prices, no stock claims, no reviews, no checkout. The only call to action is a message the visitor sends themselves.
- Keep out of search results while it is a concept (`robots.txt`).

## Structure

| File | Role |
| --- | --- |
| `index.html` | Page structure and copy |
| `styles.css` | Design tokens, two themes, layout, motion |
| `app.js` | Theme, nav, reveals, tray, dialogs, fitting form |
| `store.js` | Piece data and message builder |
| `scene.js` | Procedural crown in WebGL |
| `three.module.js` | Three.js r161 (vendored) |

## Sections

1. **Hero**: the claim, the crown in WebGL, two calls to action.
2. **The crown**: the crown assembles as you scroll: band, arches, peaks, drops, light. Sticky stage, four steps of copy.
3. **The collection**: five pieces: one feature, one split, three bento tiles. Each opens a dialog with its photographs and specifications.
4. **Detail**: a close study of facets and setting.
5. **Atelier**: how a piece is put together, with the photographs that show it.
6. **Fitting**: a form that composes a message for Instagram. Validated in the browser, copied to the clipboard, never sent.

## The tray

Pieces can be added to a tray (a shortlist). The tray is stored in `localStorage`, shows a count in the header, and feeds the fitting message so a visitor can ask about several pieces at once.

## Motion

Reveals are IntersectionObserver driven. The crown is drawn only while its section is on screen, and the renderer is paused when the tab is hidden. `prefers-reduced-motion` turns off the assembly animation, the ticker and the reveals; the crown is drawn in its finished state.

## Accessibility

- Landmarks, skip link, focus-visible outlines.
- Dialogs are native `<dialog>` elements: Escape closes them, focus is trapped while open.
- Form fields have labels and inline error text tied by `aria-describedby`; errors are announced.
- Contrast checked against both themes.

## Browser support

Current Chrome, Safari, Firefox and Edge. WebGL is required for the crown; without it the page falls back to a still frame of the same section with the copy intact.
