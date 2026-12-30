const status = document.getElementById("status");

// Runs in the page. Chrome shows a raw JSON page as one <pre> directly in <body>. An HTML page
// with elements of its own gives no text, so JSON inside it is not converted.
function readPageText() {
  if (document.contentType === "text/html" && document.body.children.length > 0) return "";
  return (document.querySelector("body > pre") || document.body).textContent;
}

// Both builds use this file. Manifest V3 has chrome.scripting. Chromium 87 has Manifest V2, whose
// APIs take callbacks.
async function readPage() {
  const failed = "The extension cannot read this page.";

  if (chrome.scripting) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const [injection] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPageText });
      return injection.result;
    } catch {
      throw new Error(failed);
    }
  }

  return new Promise((resolve, reject) => {
    chrome.tabs.executeScript({ code: `(${readPageText})()` }, (results) => {
      if (chrome.runtime.lastError) reject(new Error(failed));
      else resolve(results[0]);
    });
  });
}

async function readCsv() {
  const text = await readPage();

  let csv;
  try {
    csv = jsonToCsv(text);
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error("This page is not JSON.");
    throw error;
  }
  if (csv === "") throw new Error("This JSON has no data.");
  return csv;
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

function onClick(id, action, doneMessage) {
  document.getElementById(id).addEventListener("click", async () => {
    status.textContent = "";
    try {
      await action(await readCsv());
      status.textContent = doneMessage;
    } catch (error) {
      status.textContent = error.message;
    }
  });
}

onClick("save", save, "Saved data.csv");
onClick("copy", (csv) => navigator.clipboard.writeText(csv), "Copied");
