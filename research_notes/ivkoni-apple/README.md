# Ivkoni Express vs apple.com: measurements (10 Dec 2026)

Behind public/ivkoni-apple-for-dummies.html.

- tokens.js: run in the browser on a page (agent-browser eval). It collects every computed style value in use (colours as hex, font sizes, spacing, radius, padding, backdrop-filter, max-width, nav height).
- tok-*.json: output for apple.com, ivkoni-express.com and the control sites (bdz.bg, samsung.com/bg, stripe.com, vercel.com). store.google.com was dropped because it showed only a consent wall.
- sim2.py: fingerprint test. Takes the apple.com values that none of the other compared sites use, then counts how many each site has. Result: Ivkoni 11, Samsung 4, BDZ 1, Stripe 1, Vercel 1.
- ssim.py: pixel SSIM of the first screen. It does not separate the sites well (Ivkoni 0.63, Vercel 0.67), so the page does not use it as evidence.
- ΔE2000: #1d1d1f and #f5f5f7 are 0.0 (identical). Button #0071e3 vs #2e3192 is 23.3.
