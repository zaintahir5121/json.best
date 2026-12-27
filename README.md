# json.best

Free JSON tools that run in the browser: viewer, formatter, validator, repair, CSV, Excel and compare. No upload.

- `public/assets/core.js`: the JSON engine, tested in `test/`
- `public/assets/app.js`, `style.css`: the page
- `src/content.mjs`: the words of every page. `npm run build` writes the HTML into `public/`
- `original/`: the first version from January 2026

`npm test` runs the tests. Hosted on Cloudflare Pages. To turn on ads, write the AdSense publisher ID in `src/build.mjs` and build again.
