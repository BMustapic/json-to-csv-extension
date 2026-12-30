// Loaded by popup.html as a plain script and by the tests with require().
(() => {
  // Keeps the source text of a number, so 0.00000 does not become 0.
  class SourceNumber {
    constructor(text) {
      this.text = text;
    }
  }

  const TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"(\s*:)?|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

  // Tags every token with one letter before parsing: k for a key, s for a text, n for a number.
  // A tagged key is never a whole number, so the engine keeps it in place. A tagged number keeps
  // its source text in browsers where JSON.parse does not give it.
  function parse(text) {
    JSON.parse(text); // Reject bad input before the text changes.
    const tagged = text.replace(TOKEN, (token, colon) => {
      if (token[0] !== '"') return `"n${token}"`;
      return `"${colon ? "k" : "s"}${token.slice(1)}`;
    });
    return JSON.parse(tagged, (key, value) => {
      if (typeof value !== "string") return value;
      return value[0] === "n" ? new SourceNumber(value.slice(1)) : value.slice(1);
    });
  }

  const isObject = (value) =>
    value !== null && typeof value === "object" && !Array.isArray(value) && !(value instanceof SourceNumber);

  const isObjectList = (value) => Array.isArray(value) && value.length > 0 && value.every(isObject);

  const entriesOf = (object) => Object.entries(object).map(([key, value]) => [key.slice(1), value]);

  // The values of one object as [path, value] pairs. Nested objects add to the path.
  function fields(object, path = []) {
    return entriesOf(object).flatMap(([key, value]) =>
      isObject(value) && Object.keys(value).length > 0 ? fields(value, [...path, key]) : [[[...path, key], value]],
    );
  }

  const EMPTY_LIST = Symbol("empty list");

  function toJson(value) {
    if (value instanceof SourceNumber) return value.text;
    if (Array.isArray(value)) return `[${value.map(toJson).join(",")}]`;
    if (!isObject(value)) return JSON.stringify(value);
    return `{${entriesOf(value).map(([key, child]) => `${JSON.stringify(key)}:${toJson(child)}`)}}`;
  }

  function toCell(value) {
    if (value instanceof SourceNumber) return value.text;
    if (Array.isArray(value)) return value.length > 0 ? toJson(value) : EMPTY_LIST;
    if (isObject(value)) return toJson(value);
    return String(value ?? "");
  }

  // A column is known by its full path, so two columns never share a cell. "short" is the path
  // inside the innermost list, and is the header when no other column has the same one.
  function addCell(row, prefix, path, value) {
    const full = [...prefix, ...path];
    row.set(JSON.stringify(full), { full, short: path, cell: toCell(value) });
  }

  // One record gives one row, or one row per item when it holds exactly one list of objects.
  function toRows(record, prefix, splitColumns) {
    const row = new Map();
    if (!isObject(record)) {
      addCell(row, prefix, ["value"], record);
      return [row];
    }

    const all = fields(record);
    const lists = all.filter(([, value]) => isObjectList(value));
    const list = lists.length === 1 ? lists[0] : null;

    for (const field of all) {
      if (field !== list) addCell(row, prefix, ...field);
    }
    if (list === null) return [row];

    const [path, items] = list;
    const listPath = [...prefix, ...path];
    splitColumns.add(JSON.stringify(listPath));
    return items
      .flatMap((item) => toRows(item, listPath, splitColumns))
      .map((child) => new Map([...row, ...child]));
  }

  function headers(columns) {
    const shortNames = columns.map(([, { short }]) => short.join("."));
    const used = new Set();
    return columns.map(([, { full }], index) => {
      const short = shortNames[index];
      const base = shortNames.indexOf(short) === shortNames.lastIndexOf(short) ? short : full.join(".");
      let name = base;
      for (let n = 2; used.has(name); n++) name = `${base}_${n}`;
      used.add(name);
      return name;
    });
  }

  const quote = (cell) => (/[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell);

  // Returns "" when the JSON holds no data.
  function jsonToCsv(text) {
    const value = parse(text);
    const splitColumns = new Set();
    const rows = (Array.isArray(value) ? value : [value]).flatMap((record) => toRows(record, [], splitColumns));

    const found = new Map(rows.flatMap((row) => [...row]));
    // A list that became rows needs no column of its own, even where it was empty.
    const columns = [...found].filter(
      ([id]) => !splitColumns.has(id) || rows.some((row) => row.has(id) && row.get(id).cell !== EMPTY_LIST),
    );
    if (columns.length === 0) return "";

    const lines = rows.map((row) =>
      columns.map(([id]) => {
        const cell = row.get(id)?.cell ?? "";
        if (cell !== EMPTY_LIST) return cell;
        return splitColumns.has(id) ? "" : "[]";
      }),
    );
    return [headers(columns), ...lines].map((line) => line.map(quote).join(",")).join("\r\n");
  }

  if (typeof module === "undefined") globalThis.jsonToCsv = jsonToCsv;
  else module.exports = { jsonToCsv };
})();
