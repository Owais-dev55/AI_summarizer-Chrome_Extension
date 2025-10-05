"use strict";
const resultDiv = document.getElementById("result");
const loadingDiv = document.getElementById("loading");
async function fetchSelectedText() {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs.length || !tabs[0].id)
        return "";
    const tabId = tabs[0].id;
    return new Promise((resolve) => {
        chrome.tabs.sendMessage(tabId, { action: "getSelectedText" }, (response) => {
            resolve(response?.selection || "");
        });
    });
}
// ✅ Remove this local summarizeText function
// async function summarizeText(text: string): Promise<string> { ... }
async function main() {
    loadingDiv.style.display = "block";
    resultDiv.textContent = "";
    try {
        const selectedText = await fetchSelectedText();
        if (!selectedText) {
            resultDiv.textContent = "⚠️ No text selected on this page.";
            return;
        }
        // Send message to background instead
        chrome.runtime.sendMessage({ type: "SUMMARIZE_AND_OPEN_POPUP", text: selectedText }, (response) => {
            if (response?.error) {
                resultDiv.textContent = "Error: " + response.error;
            }
            else {
                // Retrieve the summary stored in chrome.storage
                chrome.storage.local.get(["lastSummary"], (res) => {
                    resultDiv.textContent = res.lastSummary || "[No summary returned]";
                });
            }
        });
    }
    catch (err) {
        console.error("Error summarizing:", err);
        resultDiv.textContent = "Error while summarizing: " + (err.message || String(err));
    }
    finally {
        loadingDiv.style.display = "none";
    }
}
main();
