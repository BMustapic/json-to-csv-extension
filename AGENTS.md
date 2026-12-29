# AGENTS.md

A browser extension that turns a raw JSON page into CSV. `README.md` describes its behavior.

## Commands

- Test: `node --test`. There is no build, lint or install step.

## Constraints

- **Target browser is Chromium 87.** It cannot load Manifest V3, so stay on Manifest V2 and callback-style `chrome.*` APIs. Use only JavaScript, CSS and extension APIs that Chromium 87 has. Node runs newer features than the target, so passing tests do not prove this.
- **Numbers keep their source text** (`0.00000` stays `0.00000`). `csv.js` marks numbers before it parses, because the target has no source-text access in `JSON.parse`.
- **No dependencies and no build step.** The repository folder loads unpacked as it is.
- **The repository is public.** Use made-up data in new tests and docs.

## Layout

- `csv.js` holds all conversion logic as pure functions, tested in `csv.test.js`. It loads both as a popup script and with `require()`.
- `popup.js` holds all browser calls.

## Checking a change

The tests cover `csv.js` only. After a change to the popup or the manifest, load the extension unpacked, open a JSON page and use both buttons.
