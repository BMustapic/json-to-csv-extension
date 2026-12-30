# AGENTS.md

A browser extension that turns a raw JSON page into CSV. `README.md` describes its behavior.

## Commands

- Test: `node --test`. There is no build, lint or install step.

## Constraints

- **Two builds, one code.** `chromium-87/` (Manifest V2) and `chromium-latest/` (Manifest V3) differ only in `manifest.json`. Make each other change in both folders. A test fails when they differ.
- **Shared code must run on Chromium 87.** Use only JavaScript, CSS and extension APIs that Chromium 87 has, or check for the API first, as `popup.js` does with `chrome.scripting`. Node runs newer features than the target, so passing tests do not prove this.
- **Numbers keep their source text** (`0.00000` stays `0.00000`). `csv.js` marks numbers before it parses, because the target has no source-text access in `JSON.parse`.
- **No dependencies and no build step.** Each build folder loads unpacked as it is.
- **The repository is public.** Use made-up data in new tests and docs.

## Layout

- `csv.js` holds all conversion logic as pure functions, tested in `csv.test.js` at the root. It loads both as a popup script and with `require()`.
- `popup.js` holds all browser calls.

## Checking a change

The tests cover `csv.js` only. After a change to the popup or the manifest, load both builds unpacked, open a JSON page and use both buttons.
