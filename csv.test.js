const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { jsonToCsv } = require("./chromium-87/csv.js");

const csv = (...lines) => lines.join("\r\n");

test("repeats the group fields on each data row and keeps numbers as written", () => {
  const input = `[
    {"nemo":"10X-EXAMPLE-GRID","timeframe":"DA","region":"CORE","border":"AT->CZ","data":[
      {"marketDate":"2026-10-09T22:00:00","quantity":0.00000,"grossCI":0.00000},
      {"marketDate":"2026-10-09T22:15:00","quantity":12.50000,"grossCI":-3.10000}]},
    {"nemo":"10X-EXAMPLE-GRID","timeframe":"IDA1","region":"CORE","border":"AT->CZ","data":[
      {"marketDate":"2026-10-08T22:00:00","quantity":0.00000,"grossCI":0.00000}]}
  ]`;

  assert.equal(
    jsonToCsv(input),
    csv(
      "nemo,timeframe,region,border,marketDate,quantity,grossCI",
      "10X-EXAMPLE-GRID,DA,CORE,AT->CZ,2026-10-09T22:00:00,0.00000,0.00000",
      "10X-EXAMPLE-GRID,DA,CORE,AT->CZ,2026-10-09T22:15:00,12.50000,-3.10000",
      "10X-EXAMPLE-GRID,IDA1,CORE,AT->CZ,2026-10-08T22:00:00,0.00000,0.00000",
    ),
  );
});

test("turns a nested object into dotted columns", () => {
  assert.equal(jsonToCsv('[{"price":{"value":1.0,"unit":"EUR"}}]'), csv("price.value,price.unit", "1.0,EUR"));
});

test("keeps lists as JSON text when an item has more than one", () => {
  assert.equal(
    jsonToCsv('[{"a":[{"x":1.50}],"b":[{"y":2}]}]'),
    csv("a,b", '"[{""x"":1.50}]","[{""y"":2}]"'),
  );
});

test("keeps a list of plain values in one cell", () => {
  assert.equal(jsonToCsv('[{"tags":["a","b"]}]'), csv("tags", '"[""a"",""b""]"'));
});

test("joins the columns of all rows in the order they first appear", () => {
  assert.equal(jsonToCsv('[{"a":1},{"b":2,"a":3}]'), csv("a,b", "1,", "3,2"));
});

test("quotes commas, quotes and line breaks, and leaves null empty", () => {
  assert.equal(
    jsonToCsv('[{"a":"x,y","b":"say \\"hi\\"","c":"1\\n2","d":null,"e":false}]'),
    csv("a,b,c,d,e", '"x,y","say ""hi""","1\n2",,false'),
  );
});

test("does not let a child field overwrite a parent field", () => {
  assert.equal(jsonToCsv('[{"id":1,"data":[{"id":2}]}]'), csv("id,data.id", "1,2"));
});

test("keeps the group row when its data list is empty", () => {
  assert.equal(
    jsonToCsv('[{"n":"a","data":[]},{"n":"b","data":[{"q":1}]}]'),
    csv("n,q", "a,", "b,1"),
  );
});

test("accepts a single object and a list of plain values", () => {
  assert.equal(jsonToCsv('{"a":1}'), csv("a", "1"));
  assert.equal(jsonToCsv("[1,2]"), csv("value", "1", "2"));
});

test("rejects text that is not JSON", () => {
  assert.throws(() => jsonToCsv("<html>"), SyntaxError);
});

test("keeps numbers as written in a browser older than Chrome 114", (t) => {
  const parse = JSON.parse;
  const rawJSON = JSON.rawJSON;
  t.after(() => Object.assign(JSON, { parse, rawJSON }));
  // Older engines give the reviver no source text and have no JSON.rawJSON.
  JSON.parse = (text, reviver) =>
    parse(text, reviver && function (key, value) { return reviver.call(this, key, value); });
  delete JSON.rawJSON;

  assert.equal(
    jsonToCsv('[{"s":"a \\"1.50\\" b","n":-1.50e+3,"a":[{"x":0.00}],"b":[{"y":2}]}]'),
    csv("s,n,a,b", '"a ""1.50"" b",-1.50e+3,"[{""x"":0.00}]","[{""y"":2}]"'),
  );
});

test("keeps both values when two columns have the same name", () => {
  assert.equal(jsonToCsv('{"a.b":1,"a":{"b":2}}'), csv("a.b,a.b_2", "1,2"));
});

test("keeps the column of an empty list or object", () => {
  assert.equal(jsonToCsv('[{"n":1,"tags":[],"meta":{}}]'), csv("n,tags,meta", "1,[],{}"));
});

test("keeps keys that are numbers in their place", () => {
  assert.equal(jsonToCsv('{"b":"x","2024":5}'), csv("b,2024", "x,5"));
});

test("splits a list inside a wrapper object into rows", () => {
  assert.equal(jsonToCsv('{"ok":true,"response":{"data":[{"q":1},{"q":2}]}}'), csv("ok,q", "true,1", "true,2"));
});

test("keeps a text value that starts with the NUL character", () => {
  assert.equal(jsonToCsv('{"a":"\\u0000abc"}'), csv("a", "\u0000abc"));
});

test("gives no text for JSON without data", () => {
  assert.equal(jsonToCsv("[]"), "");
  assert.equal(jsonToCsv("{}"), "");
});

test("both builds hold the same files apart from the manifest", () => {
  const files = (folder) =>
    fs
      .readdirSync(path.join(__dirname, folder), { recursive: true, withFileTypes: false })
      .filter((name) => name !== "manifest.json")
      .sort();
  const names = files("chromium-87");

  assert.deepEqual(files("chromium-latest"), names);
  for (const name of names) {
    const [old, latest] = ["chromium-87", "chromium-latest"].map((folder) => path.join(__dirname, folder, name));
    if (fs.statSync(old).isFile()) assert.ok(fs.readFileSync(old).equals(fs.readFileSync(latest)), name);
  }
});
