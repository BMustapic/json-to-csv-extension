// Loaded by popup.html as a plain script and by the tests with require().
(() => {
  // Keeps the source text of a number, so 0.00000 does not become 0.
  class SourceNumber {
    constructor(text) {
      this.text = text;
    }
  }

  // Marks numbers before parsing. This works in browsers where JSON.parse does not give the source text.
  const TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
  const MARK = "\u0000";

  function parse(text) {
    JSON.parse(text); // Reject bad input before the text changes.
    const marked = text.replace(TOKEN, (token) => (token[0] === '"' ? token : `"\\u0000${token}"`));
    return JSON.parse(marked, (key, value) =>
      typeof value === "string" && value.startsWith(MARK) ? new SourceNumber(value.slice(1)) : value,
    );
  }

  const isObject = (value) =>
    value !== null && typeof value === "object" && !Array.isArray(value) && !(value instanceof SourceNumber);

  const isObjectList = (value) => Array.isArray(value) && value.length > 0 && value.every(isObject);

  function toJson(value) {
    if (value instanceof SourceNumber) return value.text;
    if (Array.isArray(value)) return `[${value.map(toJson).join(",")}]`;
    if (!isObject(value)) return JSON.stringify(value);
    const fields = Object.entries(value).map(([key, child]) => `${JSON.stringify(key)}:${toJson(child)}`);
    return `{${fields.join(",")}}`;
  }

  function addCell(row, column, value) {
    if (isObject(value)) {
      for (const [key, child] of Object.entries(value)) addCell(row, `${column}.${key}`, child);
    } else if (!Array.isArray(value)) {
      row.set(column, value instanceof SourceNumber ? value.text : String(value ?? ""));
    } else if (value.length > 0) {
      row.set(column, toJson(value));
    }
  }

  // One record gives one row, or one row per item when it holds exactly one list of objects.
  function toRows(record) {
    if (!isObject(record)) {
      const row = new Map();
      addCell(row, "value", record);
      return [row];
    }

    const lists = Object.keys(record).filter((key) => isObjectList(record[key]));
    const listKey = lists.length === 1 ? lists[0] : null;

    const parent = new Map();
    for (const [key, value] of Object.entries(record)) {
      if (key !== listKey) addCell(parent, key, value);
    }
    if (listKey === null) return [parent];

    return record[listKey].flatMap(toRows).map((child) => {
      const row = new Map(parent);
      for (const [column, cell] of child) row.set(parent.has(column) ? `${listKey}.${column}` : column, cell);
      return row;
    });
  }

  const quote = (cell) => (/[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell);

  function jsonToCsv(text) {
    const value = parse(text);
    const rows = (Array.isArray(value) ? value : [value]).flatMap(toRows);
    const columns = [...new Set(rows.flatMap((row) => [...row.keys()]))];
    const lines = [columns, ...rows.map((row) => columns.map((column) => row.get(column) ?? ""))];
    return lines.map((line) => line.map(quote).join(",")).join("\r\n");
  }

  if (typeof module === "undefined") globalThis.jsonToCsv = jsonToCsv;
  else module.exports = { jsonToCsv };
})();
