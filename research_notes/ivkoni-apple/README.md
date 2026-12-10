# Ivkoni Express vs apple.com: measurements (10 Dec 2026)

Behind public/ivkoni-apple-for-dummies.html.

- tokens.js: run in the browser on a page (agent-browser eval). It collects every computed style value in use (colours as hex, font sizes, spacing, radius, padding, backdrop-filter, max-width, nav height).
- tok-*.json: output for apple.com, ivkoni-express.com and the control sites (bdz.bg, samsung.com/bg, stripe.com, vercel.com). store.google.com was dropped because it showed only a consent wall.
- sim2.py: fingerprint test. Takes the apple.com values that none of the other compared sites use, then counts how many each site has. Result: Ivkoni 11, Samsung 4, BDZ 1, Stripe 1, Vercel 1.
- ssim.py: pixel SSIM of the first screen. It does not separate the sites well (Ivkoni 0.63, Vercel 0.67), so the page does not use it as evidence.
- ΔE2000: #1d1d1f and #f5f5f7 are 0.0 (identical). Button #0071e3 vs #2e3192 is 23.3.

## Fonts and composition (added the same day)

- type.js: the type scale of a page (size, weight, letter spacing as em, line height as a ratio), with counts. Output in type-apple.json and type-ivkoni.json.
  - Apple: SF Pro Text and SF Pro Display. 9 sizes: 56 40 34 28 24 21 17 14 12.
  - Ivkoni: Inter only. 14 sizes. 10 are Tailwind defaults (72 60 48 36 24 20 18 16 14 12). The 4 off-scale sizes are 56, 22, 21 and 17, and 56, 21 and 17 are Apple's.
  - 24 of 134 Ivkoni text elements match an Apple style exactly on all four values (nav, button, footer).
- spec.js: renders the same text in the page's own font (SF Pro Display on apple.com, Inter on ivkoni-express.com). Measured from the screenshots, Inter is wider: headline +12%, Cyrillic line +14%, lowercase Latin +8%.
- Tried and dropped from the page (not a good comparison tool): unbanner.js removes Apple's country banner, skel.js turns a page into a skeleton: big media hidden, small visible media (≤48px tall, ≤240px wide: icons, logos, Apple's nav labels, which are SVG) become solid bars, CSS background images off, every text run a bar in its own colour.
- ssim2.py: SSIM of first-screen skeletons (830px from the nav top) against apple.com. Ivkoni 0.81, Vercel 0.71, Stripe 0.57, Samsung 0.48 (consent modal could not be removed), BDZ 0.45. The footer comparison (bottom 330px) did not separate the sites (Ivkoni 0.51, Vercel 0.62), so the page does not use it.
- Below the hero the composition differs: Apple's homepage is centred product tiles and a 2-up grid. Ivkoni has dark navy sections with left-aligned text, a bento card grid, stats and a countdown. Apple's iPhone 18 Pro page did not match the middle part either.

## Layout (chapter 4, "Подредбата")

- ink.py: finds the visible boxes in the first screen from 1440px screenshots (pixels that differ from #f5f5f7), measured from the bottom of the nav. Output in ink.json.
  - Apple: headline 64, subtitle 128, buttons 171, product image 243, grey ends at 692.
  - Ivkoni: 70, 139, 183, 297, grey ends at 723. Both are centred on x = 720.
- blocks.js: coloured page blocks from the DOM (blocks-*.json).
  - Apple: three full-width tiles of 692px, then 3 rows of two 580px half tiles, a 957px media carousel, then the footer.
  - Ivkoni: sections 723 / 798 / 2340 / 1236 / 773 / 1308 / 812, then a 330px footer. The nested navy and grey sections were taken from the earlier section probe.
- rhythm.py: band detection from the screenshot's dominant colour per row. Too noisy (photos and tile gaps), so the page diagram uses the DOM blocks instead.
- Phone (390px): same order on both. Apple's nav is 48px, Ivkoni's 44px. Logo left and menu right is common on phones, so this is weak evidence.
- Controls for the centred hero: Samsung, Stripe and Vercel put the hero text on the left, and BDZ starts with a timetable search.

## Image comparison percentages (chapter 6, "Колко процента са еднакви?")

Captured at 1440px with banners removed (declutter.js). Regions compared: the first screen below the nav (691px), the 44px nav strip and the bottom 110px of the page. Apple is compared with Ivkoni and with the 4 control sites.

| Tool | Hero: Ivkoni (controls) | Nav | Bottom |
|---|---|---|---|
| pixelmatch 7, threshold 0.1 (pm.mjs) | 72% (47–83) | 96.1% (40–95.5) | 95% (4–98) |
| ImageMagick compare -metric AE | 86% (70–88) | 97% (56–92) | 97% (30–97) |
| SSIM, 7×7 window (ssim3.py) | 72% (50–81) | 82% (43–77) | 72% (30–84) |
| Content overlap, 3px tolerance (content.py) | 61% (15–35) | 46% (4–19) | 39% (0–22) |

Pixel-equality tools mostly measure shared empty background, so Vercel scores as high as Ivkoni. Content overlap ignores the dominant background colour and asks whether the non-background pixels sit in the same places; that one separates Ivkoni from every control. overlay.py makes the diff and overlap images used on the page. Raw numbers in results.txt.
