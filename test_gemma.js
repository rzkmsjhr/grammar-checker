const fs = require('fs');

async function testGemma() {
  try {
    const content = fs.readFileSync('background.js', 'utf8');
    const match = content.match(/GEMINI_API_KEY\s*=\s*["']([^"']+)["']/);
    if (!match) return console.log('Key not found');
    const key = match[1];
    
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemma-4-31b-it:generateContent?key=${key}`;
    console.log('Fetching from Gemma...');
    const start = Date.now();
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: 'Fix this grammar: i is going to the store'
          }]
        }]
      })
    });
    
    const data = await response.json();
    console.log(`Time taken: ${Date.now() - start}ms`);
    console.log(JSON.stringify(data, null, 2));
    
  } catch (error) {
    console.error('Test error:', error);
  }
}

testGemma();
