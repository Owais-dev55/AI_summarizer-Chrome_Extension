import fetch from "node-fetch";

const API_KEY = process.env.API_KEY; 
const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const body = {
  contents: [
    {
      role: "user",
      parts: [
        { text: "Summarize this text: Artificial Intelligence is transforming the world by automating tasks and enhancing decision making." }
      ]
    }
  ]
};

async function run() {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": API_KEY
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

run();
