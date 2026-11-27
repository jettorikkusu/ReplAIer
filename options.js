// ReplAIer - Options Page Script
// Handles API key and setting configuration

document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('api-key');
  const saveBtn = document.getElementById('save-btn');

  // Load saved settings
  chrome.storage.local.get(['apiKey'], result => {
    const hasKey = !!result.apiKey;
    apiKeyInput.value = hasKey ? result.apiKey : '';
  });

  // Save button click handler
  saveBtn.addEventListener('click', () => {
    const apiKey = apiKeyInput.value.trim();

    chrome.storage.local.set({ apiKey }, () => {
      // Provide feedback after save completes
      saveBtn.textContent = '✓ Saved!';
      saveBtn.style.background = '#10b981';

      setTimeout(() => {
        saveBtn.textContent = 'Save Settings';
        saveBtn.style.background = '';
      }, 2000);
    });
  });
});