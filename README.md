# Abdul Muntakim — personal website

Static personal portfolio, online CV and educational insights, published on GitHub Pages.

- `index.html` and `portfolio.css`: responsive portfolio in ivory and forest green.
- `cv.html` and `cv.css`: online CV, including a browser print layout. `Abdul-Muntakim-CV.pdf` is generated from `cv.html` (A4, print styles) — regenerate it whenever the CV changes.
- `og-image.png`: 1200×630 link-preview image used by LinkedIn, WhatsApp etc.
- `404.html`: custom not-found page.
- `src/scenes.js` → `scenes.js`: all Three.js scenes, mounted on `[data-3d]` elements: `layers` (homepage hero, objects between the name and its outline), `story` (scroll-driven "My journey" chart), `coin` (engraved coin in Contact) and `orb` (particle orb on work.html). Scenes render only while on screen; without WebGL the page falls back to plain layouts.
- `work.html` and `images/work/`: web & 3D design showcase. `concepts/halfpenny/` is a design concept (fictional brand) using `src/concept3d.js` → `concept3d.js`.
- `insights/` and `reading.css`: educational articles, source links and author profiles.
- `portfolio.js`: accessible mobile navigation and active section indicator.
- `fonts/`: self-hosted Source Serif 4 variable font (SIL Open Font License, see `fonts/OFL.txt`) used for headings on every page.
- `src/effects.js`: optional motion. Staggered list reveals, nav state, and Vanilla Tilt 3D depth on the hero identity card and the certificate and article cards. The hero entrance itself is CSS-only. All content is visible without JavaScript. Touch devices and reduced-motion preferences disable tilt; preference changes cancel active animations.

Run `npm ci` and `npm run build` after editing animation source, and commit the generated `effects.js`. It runs locally with no CDN or API key. Retain `THIRD_PARTY_NOTICES.md`.

Preview with `python3 -m http.server 8000`. Push to the default branch to publish through GitHub Pages.
