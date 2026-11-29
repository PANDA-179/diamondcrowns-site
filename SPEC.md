# Spec

## Feeling

The visitor should feel as if they are standing in the label's fitting room at night: velvet, a single warm light and stones that answer when you move. The signature moment is the atelier: compose a crown and watch every stone catch the light as it rebuilds. The mirror then puts that crown on your own photo.

## Thread

One crown travels the page. It opens the hero, becomes yours in the atelier, sits on your head in the mirror and arrives in the fitting message as a summary and a link.

## Sections and layout families

| Section | Layout |
| --- | --- |
| Hero | Full-bleed live 3D, headline bottom-left (bottom on phones) |
| Collection | Numbered list beside a sticky arched photograph; cards on phones |
| Interlude | One centred quote |
| Atelier | Sticky stage beside a scrolling panel of choices |
| Mirror | Copy beside an arched mirror |
| In detail | Photo mosaic with three numbered notes |
| Fitting | Sticky heading beside the form card |

## System

- **Palette.** Oxblood velvet, champagne gold (the one accent) and ivory. The light theme is an ivory salon with deeper gold ink.
- **Type.** Bodoni Moda for display, Inter for text.
- **Shape.**
  - Pills for buttons and chips.
  - Arches for photographs and the mirror.
  - 24px cards, 12px inputs.
- **3D.**
  - Stones are procedural brilliant cuts (round, pear, marquise, oval). They use one instanced shader that refracts a studio of emissive panels.
  - Four light presets. Each panel stays at intensity 25 or below so bloom keeps detail.
  - The hero frames the crown off centre with a view offset, so text and crown never share space.

## Honesty

- No prices, reviews, ratings or stock counts.
- No payment fields and no account.
- The engraving and the composed crown are design studies; the footer and the atelier note say the label confirms everything at the fitting.

## Acceptance

- No console errors.
- Works at 1440 x 900 and 390 x 844, in both themes and with reduced motion.
- Every flow works end to end: collection, dialogs, tray, atelier, share link, render, mirror and the fitting message with the design.
- HTML typed into a field shows as text.
- No em dashes, no emoji, no stock photos.
