/**
 * Options Page Script - Simplified
 */

const STORAGE_KEYS = {
  DAILY_CONNECT_LIMIT: 'dailyConnectLimit',
  CONNECTION_NOTE_TEMPLATE: 'connectionNoteTemplate',
  MIN_DELAY: 'minDelay',
  MAX_DELAY: 'maxDelay'
};

const DEFAULTS = {
  [STORAGE_KEYS.DAILY_CONNECT_LIMIT]: 20,
  [STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE]: '',
  [STORAGE_KEYS.MIN_DELAY]: 2,
  [STORAGE_KEYS.MAX_DELAY]: 5
};

// Load settings when page loads
document.addEventListener('DOMContentLoaded', loadSettings);

// Save button
document.getElementById('saveSettings').addEventListener('click', saveSettings);

// Reset button
document.getElementById('resetSettings').addEventListener('click', resetSettings);

/**
 * Load settings from storage
 */
async function loadSettings() {
  try {
    const settings = await chrome.storage.local.get(Object.keys(STORAGE_KEYS));

    document.getElementById('dailyConnectLimit').value =
      settings[STORAGE_KEYS.DAILY_CONNECT_LIMIT] ?? DEFAULTS[STORAGE_KEYS.DAILY_CONNECT_LIMIT];
    document.getElementById('connectionNoteTemplate').value =
      settings[STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE] ?? DEFAULTS[STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE];
    document.getElementById('minDelay').value =
      settings[STORAGE_KEYS.MIN_DELAY] ?? DEFAULTS[STORAGE_KEYS.MIN_DELAY];
    document.getElementById('maxDelay').value =
      settings[STORAGE_KEYS.MAX_DELAY] ?? DEFAULTS[STORAGE_KEYS.MAX_DELAY];

  } catch (error) {
    showStatus('Error loading settings: ' + error.message, 'error');
  }
}

/**
 * Save settings to storage
 */
async function saveSettings() {
  try {
    // Validate inputs
    const minDelay = parseInt(document.getElementById('minDelay').value);
    const maxDelay = parseInt(document.getElementById('maxDelay').value);

    if (minDelay >= maxDelay) {
      showStatus('Min delay must be less than max delay', 'error');
      return;
    }

    const settings = {
      [STORAGE_KEYS.DAILY_CONNECT_LIMIT]: parseInt(document.getElementById('dailyConnectLimit').value),
      [STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE]: document.getElementById('connectionNoteTemplate').value.trim(),
      [STORAGE_KEYS.MIN_DELAY]: minDelay,
      [STORAGE_KEYS.MAX_DELAY]: maxDelay
    };

    await chrome.storage.local.set(settings);

    showStatus('Settings saved successfully!', 'success');
  } catch (error) {
    showStatus('Error saving settings: ' + error.message, 'error');
  }
}

/**
 * Reset settings to defaults
 */
async function resetSettings() {
  if (!confirm('Are you sure you want to reset all settings to defaults?')) {
    return;
  }

  try {
    await chrome.storage.local.set(DEFAULTS);
    await loadSettings();
    showStatus('Settings reset to defaults', 'success');
  } catch (error) {
    showStatus('Error resetting settings: ' + error.message, 'error');
  }
}

/**
 * Show status message
 */
function showStatus(message, type = 'success') {
  const statusEl = document.getElementById('statusMessage');
  statusEl.textContent = message;
  statusEl.className = `status-message ${type} show`;

  // Auto-hide after 5 seconds
  setTimeout(() => {
    statusEl.classList.remove('show');
  }, 5000);
}
