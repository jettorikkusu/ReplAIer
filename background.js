// ReplAIer - Background Service Worker
// Keeps the service worker alive and handles extension install events.

// Only set defaults if storage is still empty — never overwrite
// a user's saved API key on install/update.
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['apiKey'], result => {
    if (!result.apiKey) {
      chrome.storage.local.set({ apiKey: '' });
    }
  });

  console.log('ReplAIer extension installed');
});
