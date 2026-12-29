const status = document.getElementById("status");

// Chrome shows a raw JSON page as one <pre> directly in <body>.
const READ_PAGE = '(document.querySelector("body > pre") || document.body).textContent';

// Manifest V2 APIs take callbacks in Chromium 87.
function readPage() {
  return new Promise((resolve, reject) => {
    chrome.tabs.executeScript({ code: READ_PAGE }, (results) => {
      if (chrome.runtime.lastError) reject(new Error("The extension cannot read this page."));
      else resolve(results[0]);
    });
  });
}

async function readCsv() {
  const text = await readPage();

  try {
    return jsonToCsv(text);
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error("This page is not JSON.");
    throw error;
  }
}

function save(csv) {
  // The byte order mark makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "data.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function onClick(id, action, done) {
  document.getElementById(id).addEventListener("click", async () => {
    status.textContent = "";
    try {
      await action(await readCsv());
      status.textContent = done;
    } catch (error) {
      status.textContent = error.message;
    }
  });
}

onClick("save", save, "Saved data.csv");
onClick("copy", (csv) => navigator.clipboard.writeText(csv), "Copied");
