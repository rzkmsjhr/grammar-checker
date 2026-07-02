document.addEventListener('DOMContentLoaded', () => {
  const radioDefault = document.querySelector('input[value="default"]');
  const radioCustom = document.querySelector('input[value="custom"]');
  const customKeyContainer = document.getElementById('customKeyContainer');
  const customApiKeyInput = document.getElementById('customApiKey');
  const saveBtn = document.getElementById('saveBtn');
  const statusMessage = document.getElementById('statusMessage');

  // Load saved settings
  chrome.storage.local.get(['useCustomKey', 'customGeminiKey'], (result) => {
    if (result.useCustomKey) {
      radioCustom.checked = true;
      customKeyContainer.classList.remove('hidden');
    } else {
      radioDefault.checked = true;
    }
    
    if (result.customGeminiKey) {
      customApiKeyInput.value = result.customGeminiKey;
    }
  });

  // Toggle input visibility based on radio selection
  radioDefault.addEventListener('change', () => {
    customKeyContainer.classList.add('hidden');
  });

  radioCustom.addEventListener('change', () => {
    customKeyContainer.classList.remove('hidden');
  });

  // Save settings
  saveBtn.addEventListener('click', () => {
    const useCustomKey = radioCustom.checked;
    const customGeminiKey = customApiKeyInput.value.trim();

    chrome.storage.local.set({
      useCustomKey: useCustomKey,
      customGeminiKey: customGeminiKey
    }, () => {
      // Show success message briefly
      statusMessage.classList.remove('hidden');
      setTimeout(() => {
        statusMessage.classList.add('hidden');
      }, 2000);
    });
  });
});
