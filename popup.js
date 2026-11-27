// ReplAIer - Popup Script
// Handles UI state, style selection, and Gemini API calls

document.addEventListener('DOMContentLoaded', () => {
  const noKeyScreen = document.getElementById('no-key-screen');
  const mainScreen = document.getElementById('main-screen');
  const setupBtn = document.getElementById('setup-btn');
  const statusDot = document.getElementById('status-dot');
  const generateBtn = document.getElementById('generate-btn');
  const textInput = document.getElementById('text-input');
  const customPrompt = document.getElementById('custom-prompt');
  const modelSelect = document.getElementById('model-select');
  const modelHint = document.getElementById('model-hint');
  const styleChips = document.getElementById('style-chips');
  const resultArea = document.getElementById('result-area');
  const resultText = document.getElementById('result-text');
  const copyBtn = document.getElementById('copy-btn');

  let selectedStyle = null;

  // ===== API key check & state restore =====
  chrome.storage.local.get(['apiKey', 'lastCustom', 'lastText', 'lastReply'], result => {
    const hasKey = !!result.apiKey;

    if (hasKey) {
      // Show main screen with text fields
      noKeyScreen.style.display = 'none';
      mainScreen.style.display = 'block';
      statusDot.classList.add('active');

      // Restore the main text field
      if (result.lastText) {
        textInput.value = result.lastText;
      }

      // Restore last custom instruction used
      if (result.lastCustom) {
        customPrompt.value = result.lastCustom;
        customPrompt.dispatchEvent(new Event('input'));
      }

      // Restore the generated reply if there was one
      if (result.lastReply) {
        resultText.textContent = result.lastReply;
        resultArea.style.display = 'block';
      }

      // Load the available models for this API key
      loadModels(result.apiKey);
    } else {
      // Show empty state with Set API Key button
      noKeyScreen.style.display = 'flex';
      mainScreen.style.display = 'none';
      statusDot.classList.remove('active');
    }
  });

  // ===== Persist main text as the user types (debounced) =====
  let textSaveTimer = null;
  textInput.addEventListener('input', () => {
    clearTimeout(textSaveTimer);
    textSaveTimer = setTimeout(() => {
      chrome.storage.local.set({ lastText: textInput.value });
    }, 300);
  });

  // Also persist custom instructions live (debounced)
  let customSaveTimer = null;
  customPrompt.addEventListener('input', () => {
    clearTimeout(customSaveTimer);
    customSaveTimer = setTimeout(() => {
      chrome.storage.local.set({ lastCustom: customPrompt.value });
    }, 300);
  });

  // ===== Fetch available models from Gemini API =====
  async function loadModels(apiKey) {
    modelHint.textContent = 'Loading available models...';

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=50`
      );

      if (!response.ok) {
        throw new Error('Could not load models');
      }

      const data = await response.json();
      const models = (data.models || [])
        .filter(m => m.supportedGenerationMethods?.includes('generateContent'))
        .map(m => m.name.replace('models/', ''));

      if (models.length === 0) {
        throw new Error('No models found');
      }

      // Populate the dropdown
      modelSelect.innerHTML = '';
      models.forEach(model => {
        const option = document.createElement('option');
        option.value = model;
        option.textContent = model;
        modelSelect.appendChild(option);
      });

      // Restore last used model if still available
      chrome.storage.local.get(['model'], saved => {
        if (saved.model && models.includes(saved.model)) {
          modelSelect.value = saved.model;
        } else {
          // Default to the newest flash model
          const flash = models.filter(m => m.includes('flash')).sort().pop();
          if (flash) modelSelect.value = flash;
        }
        modelHint.textContent = `${models.length} models available`;
      });

      // Save selection when changed
      modelSelect.addEventListener('change', () => {
        chrome.storage.local.set({ model: modelSelect.value });
      });

    } catch (e) {
      modelHint.textContent = 'Using default model list';
    }
  }

  // ===== Set API Key button =====
  setupBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // ===== Style chip selection (click again to unselect) =====
  styleChips.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const wasActive = chip.classList.contains('active');
      styleChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));

      if (wasActive) {
        // Unselect — no style preset
        selectedStyle = null;
      } else {
        chip.classList.add('active');
        selectedStyle = chip.dataset.style;
      }
      // Persist the choice
      chrome.storage.local.set({ lastStyle: selectedStyle });
    });
  });

  // Restore last used style (null = none selected)
  chrome.storage.local.get(['lastStyle'], result => {
    const saved = result.lastStyle;
    if (saved) {
      const chip = styleChips.querySelector(`[data-style="${saved}"]`);
      if (chip) {
        chip.classList.add('active');
        selectedStyle = chip.dataset.style;
      }
    }
  });

  // ===== Expandable custom instructions textarea =====
  function autoResize() {
    customPrompt.style.height = 'auto';
    customPrompt.style.height = Math.min(customPrompt.scrollHeight, 200) + 'px';
  }

  // Grow as the user types, shrink when cleared
  customPrompt.addEventListener('input', autoResize);
  customPrompt.addEventListener('paste', () => setTimeout(autoResize, 0));

  // ===== Saved custom instructions =====
  const saveInstructionBtn = document.getElementById('save-instruction-btn');
  const savedInstructionsDiv = document.getElementById('saved-instructions');

  // Render saved instruction chips from storage
  function renderSavedInstructions() {
    chrome.storage.local.get(['savedInstructions'], result => {
      const saved = result.savedInstructions || [];

      savedInstructionsDiv.innerHTML = '';

      if (saved.length === 0) {
        savedInstructionsDiv.style.display = 'none';
        return;
      }

      savedInstructionsDiv.style.display = 'flex';

      saved.forEach(instruction => {
        const chip = document.createElement('div');
        chip.className = 'saved-chip';

        const textSpan = document.createElement('span');
        textSpan.className = 'saved-chip-text';
        textSpan.textContent = instruction;
        textSpan.title = instruction;
        // Click the text to use it
        textSpan.addEventListener('click', () => {
          customPrompt.value = instruction;
          customPrompt.focus();
          customPrompt.dispatchEvent(new Event('input'));
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'saved-chip-delete';
        deleteBtn.textContent = '×';
        deleteBtn.title = 'Delete this instruction';
        deleteBtn.addEventListener('click', () => {
          const updated = saved.filter(i => i !== instruction);
          chrome.storage.local.set({ savedInstructions: updated }, renderSavedInstructions);
        });

        chip.appendChild(textSpan);
        chip.appendChild(deleteBtn);
        savedInstructionsDiv.appendChild(chip);
      });
    });
  }

  // Save current instruction
  saveInstructionBtn.addEventListener('click', () => {
    const value = customPrompt.value.trim();

    if (!value) {
      alert('Type an instruction first, then click save.');
      return;
    }

    chrome.storage.local.get(['savedInstructions'], result => {
      const saved = result.savedInstructions || [];

      if (saved.includes(value)) {
        alert('That instruction is already saved.');
        return;
      }

      saved.push(value);
      chrome.storage.local.set({ savedInstructions: saved }, () => {
        renderSavedInstructions();
        saveInstructionBtn.textContent = '✓';
        setTimeout(() => { saveInstructionBtn.textContent = '💾'; }, 1200);
      });
    });
  });

  // Show saved instructions on load
  renderSavedInstructions();

  // ===== Generate reply =====
  generateBtn.addEventListener('click', async () => {
    const text = textInput.value.trim();
    const custom = customPrompt.value.trim();

    if (!text || text.length < 5) {
      alert('Please paste at least a few words to reply to.');
      return;
    }

    // Save this custom instruction as the last one used
    chrome.storage.local.set({ lastCustom: custom });

    // Loading state
    generateBtn.disabled = true;
    generateBtn.textContent = 'Generating...';
    resultArea.style.display = 'none';

    try {
      const reply = await generateReply(text, selectedStyle, custom);

      resultText.textContent = reply;
      resultArea.style.display = 'block';
      chrome.storage.local.set({ lastReply: reply });

      // Auto-scroll the reply into view
      setTimeout(() => {
        resultArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);

    } catch (error) {
      handleModelError(error, text, custom);
    } finally {
      generateBtn.disabled = false;
      generateBtn.textContent = 'Generate Reply';
    }
  });

  // ===== Auto-recover when the selected model fails =====
  async function handleModelError(error, text, custom) {
    const msg = error.message || '';

    // Detect model-unavailable errors (retired model, 404, bad request naming a model)
    const isModelError =
      /no longer available/i.test(msg) ||
      /model.*not found/i.test(msg) ||
      /not found.*model/i.test(msg) ||
      /models\/[\w.-]+ is not supported/i.test(msg) ||
      /unsupported model/i.test(msg) ||
      /\b404\b/.test(msg) && /model/i.test(msg);

    if (!isModelError) {
      alert('Error: ' + msg);
      return;
    }

    modelHint.textContent = 'Model unavailable — switching...';

    // Pick a working model: prefer flash models, newest last
    const options = Array.from(modelSelect.options).map(o => o.value);
    const fallbacks = options.filter(m => m !== modelSelect.value)
      .sort((a, b) => {
        const aFlash = a.includes('flash') ? 0 : 1;
        const bFlash = b.includes('flash') ? 0 : 1;
        return aFlash - bFlash || a.localeCompare(b);
      });

    if (fallbacks.length === 0) {
      alert('Error: ' + msg);
      return;
    }

    // Try each fallback until one works
    for (const candidate of fallbacks) {
      try {
        modelSelect.value = candidate;
        chrome.storage.local.set({ model: candidate });
        modelHint.textContent = `Switched to ${candidate}`;

        const reply = await generateReply(text, selectedStyle, custom);

        resultText.textContent = reply;
        resultArea.style.display = 'block';
        chrome.storage.local.set({ lastReply: reply });
        setTimeout(() => {
          resultArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 50);
        return;
      } catch (e) {
        // Try the next candidate
        continue;
      }
    }

    // All fallbacks failed
    alert('Error: ' + msg + '\n\nTried switching models but none worked. Check your API key and model availability.');
  }

  // ===== Copy to clipboard =====
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(resultText.textContent);
      copyBtn.textContent = 'Copied!';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = 'Copy to clipboard';
        copyBtn.classList.remove('copied');
      }, 2000);
    } catch (e) {
      alert('Failed to copy. Please select the text manually.');
    }
  });
});

// ===== Gemini API call =====
async function generateReply(text, style, custom) {
  const settings = await new Promise(resolve => {
    chrome.storage.local.get(['apiKey', 'model'], result => resolve(result));
  });

  const apiKey = settings.apiKey;
  const model = settings.model || document.getElementById('model-select').value || 'gemini-3.8-flash';

  if (!apiKey) {
    throw new Error('No API key set. Open settings to add your Gemini API key.');
  }

  // Build instruction from style preset (style may be null = unselected)
  let instruction = '';
  switch (style) {
    case 'professional':
      instruction = 'Write a professional, business-appropriate reply. Keep it concise.';
      break;
    case 'friendly':
      instruction = 'Write a warm, friendly, casual reply.';
      break;
    case 'concise':
      instruction = 'Write a very brief, to-the-point reply.';
      break;
    case 'helpful':
      instruction = 'Write a helpful, informative reply that addresses the message.';
      break;
    case 'correction':
      instruction = 'Correct the grammar, spelling, and clarity of this text. Return only the corrected version.';
      break;
    case 'followup':
      instruction = 'Write a thoughtful follow-up question or message that continues the conversation.';
      break;
    default:
      instruction = 'Write a fitting reply to the following text.';
  }

  // Custom instructions refine the preset (or stand alone if no style)
  if (custom) {
    instruction = instruction
      ? `${instruction} Additionally, follow these user instructions: ${custom}`
      : `Follow these user instructions: ${custom}`;
  }

  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `You are helping the user write a reply. ${instruction}\n\nHere is the text to reply to:\n"""\n${text}\n"""Respond with ONLY the reply text, nothing else. No preamble, no quotes, no explanation.`
        }]
      }]
    })
  });

  if (!response.ok) {
    let errorMsg = 'Failed to generate reply';
    try {
      const errorData = await response.json();
      errorMsg = errorData.error?.message || errorMsg;
    } catch (e) {
      errorMsg = `${response.status} ${response.statusText}`;
    }
    throw new Error(errorMsg);
  }

  const data = await response.json();
  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!reply) {
    throw new Error('Empty response from Gemini. Try again.');
  }

  return reply.trim();
}