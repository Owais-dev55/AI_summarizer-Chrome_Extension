"use strict";
// src/background.ts
// MV3-safe background: summarize text and store it
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "SUMMARIZE_TEXT") {
        (async () => {
            try {
                const text = message.text || "";
                if (!text)
                    throw new Error("No text provided to summarize.");
                const summary = await summarizeText(text);
                // store summary in local storage
                await chrome.storage.local.set({ lastSummary: summary });
                sendResponse({ summary });
            }
            catch (err) {
                console.error("Background summarize error:", err);
                sendResponse({ error: err?.message || String(err) });
            }
        })();
        return true; // keep the channel open
    }
    if (message?.type === "GET_LAST_SUMMARY") {
        chrome.storage.local.get(["lastSummary"], (res) => {
            sendResponse({ summary: res.lastSummary || "" });
        });
        return true;
    }
});
// Gemini API call
async function summarizeText(input) {
    const API_KEY = "AIzaSyAYMobPUro1n30-kdk-6vPWj7A8YnCL5BI"; // <-- replace with your Gemini key
    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent";
    const body = {
        contents: [{ role: "user", parts: [{ text: `Summarize this text:\n\n${input}` }] }]
    };
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
        body: JSON.stringify(body)
    });
    const data = await res.json();
    if (data.error?.message)
        throw new Error(data.error.message);
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text)
        throw new Error("No summary returned from Gemini.");
    return text;
}
