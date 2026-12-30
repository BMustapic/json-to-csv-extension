# JSON to CSV

A Chromium extension that saves or copies the JSON on a page as CSV. It works on a raw JSON page, such as an API URL opened in a tab. It sends no data anywhere.

## Install

The extension uses Manifest V2 and works with Chromium 87. Current Chrome releases do not load Manifest V2 extensions.

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on "Developer mode".
3. Click "Load unpacked" and select the repository folder.

After you update the files, click the reload arrow on the extension card.

## Use

Open a JSON page and click the extension icon.

- "Save CSV" downloads `data.csv`.
- "Copy" puts the same CSV on the clipboard.

## How JSON becomes CSV

```json
[{ "region": "CORE", "data": [{ "time": "22:00", "quantity": 0.00000 }, { "time": "22:15", "quantity": 1.50000 }] }]
```

```text
region,time,quantity
CORE,22:00,0.00000
CORE,22:15,1.50000
```

- When an item holds one list of objects, directly or inside a nested object, each object in the list becomes a row. The other fields repeat on each row.
- A nested object becomes dotted columns, such as `price.value`.
- Any other list stays as JSON text in one cell. An empty list is `[]` and an empty object is `{}`.
- A column uses the short field name. When two columns would have the same name, they use the full path, and `_2` if that is also taken.
- Numbers stay as written.

## Limits

- JSON inside an HTML page, or JSON that a page loads in the background, is not supported.
- The file is comma-separated. Excel with a comma as the decimal separator can show each row in one cell.
- Excel can run a cell that starts with `=` as a formula. Take care with JSON from sites you do not trust.

## Tests

```powershell
node --test
```
