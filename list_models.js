const fs = require('fs');
async function listModels() {
  try {
    const content = fs.readFileSync('background.js', 'utf8');
    const match = content.match(/GEMINI_API_KEY\s*=\s*["']([^"']+)["']/);
    if (!match) return console.log('Key not found');
    const key = match[1];
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
    const res = await fetch(url);
    const data = await res.json();
    data.models.forEach(m => {
      if (m.name.includes('flash') || m.name.includes('gemini') || m.name.includes('gemma')) {
        console.log(m.name, m.supportedGenerationMethods);
      }
    });
  } catch (e) { console.log(e); }
}
listModels();
