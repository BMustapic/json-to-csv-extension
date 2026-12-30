---
todos:
  - id: convert
    status: completed
    content: Write the JSON to CSV converter in csv.js with tests in csv.test.js
  - id: popup
    status: completed
    content: Write popup.html and popup.js with the Save CSV and Copy buttons
  - id: manifest
    status: completed
    content: Write manifest.json
  - id: verify
    status: pending
    content: Run the tests, then load the extension and check it on the real JSON page
name: JSON to CSV saver
overview: A Chromium extension that saves the JSON on a page as a CSV file when you click.
isProject: false
---

# JSON to CSV saver

## Approach

A Manifest V2 extension (the target browser is Chromium 87, and V3 needs 88) with plain JavaScript, no dependencies and no build step.

- Nothing runs until you click the extension icon. The page does not change.
- The click opens a small popup with two buttons.
- "Save CSV" saves a `.csv` file through the browser's normal download.
- "Copy" puts the same text on the clipboard.
- If the page is not JSON, the popup says so.
- The extension sends no data and asks only for `activeTab`.

Conversion rules:

- Each item in a nested list of objects (here `data`) becomes one row.
- The fields of its parent (`nemo`, `timeframe`, `region`, `border`) repeat on each row.
- A nested object becomes dotted columns, such as `price.value`. A list inside a nested object also becomes rows.
- Two columns with the same name never share a cell. The header uses the full path, then `_2`.
- If one item has more than one nested list, those lists stay as JSON text in one cell.
- Columns are the union of all keys, in the order they first appear.
- Numbers stay as written (`0.00000`). The converter marks each number before it parses, so it works in Chromium 87.

Expected output for your page:

```text
nemo,timeframe,region,border,marketDate,quantity,grossCI
10X-EXAMPLE-GRID,DA,CORE,AT->CZ,2026-10-09T22:00:00,0.00000,0.00000
```

## Builds

`chromium-87/` is Manifest V2, version 1.0.87. `chromium-latest/` is Manifest V3, version 1.0.159. The files below are in both folders. Only the manifest differs. `csv.test.js` is at the root.

## Files

| Path | Change |
| ---- | ------ |
| `manifest.json` | New. MV2, popup action, `activeTab` |
| `popup.html` | New. Two buttons and a status line |
| `popup.js` | New. Read the page text, convert it, save or copy |
| `csv.js` | New. Pure conversion, usable in the popup and in tests |
| `csv.test.js` | New. `node --test`, built into Node |

## Steps

1. `convert`: write the tests from the sample above and the conversion rules, then write `csv.js`.
2. `popup`: read the page with `chrome.tabs.executeScript`, then save or copy the result.
3. `manifest`: add the manifest.
4. `verify`: run `node --test`. Load the folder at `chrome://extensions` with "Load unpacked". Check the row count, the saved file and the copy button.

## Out of scope

- JSON inside HTML pages or JSON that a page loads in the background.
- Automatic conversion without a click.
- Changing how the page looks.
- Publishing to the Chrome Web Store.

## Open questions

- Does your Excel use a comma as the decimal separator? If it does, the file needs `;` between columns and `0,00000` for numbers, or Excel puts each row in one cell. Until you say so, the file is a standard comma CSV.
