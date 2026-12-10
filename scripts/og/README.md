# Share images (og:image)

HTML templates for the 1200×630 share images, in the site's style. To redraw one, open it at a 1200×630 viewport and screenshot it:

```bash
agent-browser set viewport 1200 630
agent-browser open "file://$PWD/scripts/og/home.html"   # → public/og-home.png
agent-browser screenshot public/og-home.png
agent-browser open "file://$PWD/scripts/og/sofia.html"  # → public/og-sofia.png
agent-browser screenshot public/og-sofia.png
```

| Template | Image | Used by |
|---|---|---|
| home.html | og-home.png | index.html |
| sofia.html | og-sofia.png | sofia-mayors.html, sofia-mayors-report.html |
| taxes.html | og-taxes-2027.png | taxes-2027-for-dummies.html |
| state-pay.html | og-state-pay.png | state-pay-for-dummies.html |
| ivkoni-apple.html | og-ivkoni-apple.png | ivkoni-apple-for-dummies.html |

The taxes chart is drawn from `payslip()` in src/pages/taxes2027.js (share of labour cost, 2027). If rates change, redraw it.
Guides at `#/…` get their entry page from `share` and `og` in src/articles.js (see scripts/share-pages.mjs).

The budget image (public/og-budget-2027.png) was made separately with the budget page.
