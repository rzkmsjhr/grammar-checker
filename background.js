// Hardcoded Gemini API Key for initial testing. 
// REPLACE WITH YOUR ACTUAL KEY
const GEMINI_API_KEY = "";

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fixGrammar") {
    callGeminiAPI(request.text)
      .then(correctedText => {
        sendResponse({ success: true, correctedText });
      })
      .catch(error => {
        console.error("Gemini API Error:", error);
        sendResponse({ success: false, error: error.toString() });
      });
    return true; // Indicates we will send response asynchronously
  }
});

async function callGeminiAPI(text) {
  // Check storage for custom API key preference
  const storage = await chrome.storage.local.get(['useCustomKey', 'customGeminiKey']);
  const activeKey = (storage.useCustomKey && storage.customGeminiKey) ? storage.customGeminiKey : GEMINI_API_KEY;

  if (!activeKey || activeKey.trim() === "") {
    throw new Error("No API key found! Please click the extension icon in your toolbar to open the Setup Dialog and enter your API key.");
  }


  // Using gemini-3.1-flash-lite which has 500 RPD on your current free tier
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${activeKey}`;
  
  const prompt = `You are an AI grammar checker. Fix the grammar, spelling, and punctuation of the following text. 
Only return the corrected text, without any explanations or markdown formatting. If the text is already correct, return it exactly as is.

Text to fix:
"${text}"`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: prompt
        }]
      }]
    })
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error?.message || "API request failed");
  }

  // Extract the text from the response
  if (data.candidates && data.candidates.length > 0) {
    return data.candidates[0].content.parts[0].text.trim();
  } else {
    throw new Error("No candidates returned from Gemini");
  }
}
