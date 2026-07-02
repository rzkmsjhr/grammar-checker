const fs = require('fs');

async function checkModels() {
  try {
    const content = fs.readFileSync('background.js', 'utf8');
    const match = content.match(/GEMINI_API_KEY\s*=\s*["']([^"']+)["']/);
    
    if (!match) {
      console.log('Could not find API key in background.js');
      return;
    }
    
    const key = match[1];
    console.log('Fetching models...');
    
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
    const data = await response.json();
    
    if (data.error) {
      console.log('API Error:', data.error.message);
      return;
    }
    
    console.log('Available Models that support generateContent:');
    if (data.models) {
      data.models.forEach(model => {
        if (model.supportedGenerationMethods && model.supportedGenerationMethods.includes('generateContent')) {
          console.log(`- ${model.name}`);
        }
      });
    } else {
      console.log('No models found in response.');
    }
  } catch (error) {
    console.error('Script error:', error);
  }
}

checkModels();
