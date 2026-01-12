/**
 * Options Page Script
 * Handles settings management for the LinkedIn Automation extension
 */

// Import storage service (will be available via service worker in manifest v3)
// For now, we'll use chrome.storage directly

const STORAGE_KEYS = {
  NOTION_TOKEN: 'notionToken',
  NOTION_DATABASE_ID: 'notionDatabaseId',
  CLAUDE_API_KEY: 'claudeApiKey',
  AUTO_SYNC_ENABLED: 'autoSyncEnabled',
  AUTO_SYNC_INTERVAL: 'autoSyncInterval',
  AUTO_CONNECT_ENABLED: 'autoConnectEnabled',
  DAILY_CONNECT_LIMIT: 'dailyConnectLimit',
  CONNECTION_NOTE_TEMPLATE: 'connectionNoteTemplate',
  AI_WRITER_ENABLED: 'aiWriterEnabled',
  CLAUDE_MODEL: 'claudeModel',
  MIN_DELAY: 'minDelay',
  MAX_DELAY: 'maxDelay',
  WORKING_HOURS_ONLY: 'workingHoursOnly',
  WORKING_HOURS_START: 'workingHoursStart',
  WORKING_HOURS_END: 'workingHoursEnd'
};

const DEFAULTS = {
  [STORAGE_KEYS.AUTO_SYNC_ENABLED]: false,
  [STORAGE_KEYS.AUTO_SYNC_INTERVAL]: 360,
  [STORAGE_KEYS.AUTO_CONNECT_ENABLED]: false,
  [STORAGE_KEYS.DAILY_CONNECT_LIMIT]: 20,
  [STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE]: '',
  [STORAGE_KEYS.AI_WRITER_ENABLED]: true,
  [STORAGE_KEYS.CLAUDE_MODEL]: 'claude-sonnet-4-5-20250929',
  [STORAGE_KEYS.MIN_DELAY]: 2,
  [STORAGE_KEYS.MAX_DELAY]: 5,
  [STORAGE_KEYS.WORKING_HOURS_ONLY]: true,
  [STORAGE_KEYS.WORKING_HOURS_START]: 9,
  [STORAGE_KEYS.WORKING_HOURS_END]: 18
};

// Load settings when page loads
document.addEventListener('DOMContentLoaded', loadSettings);

// Save button
document.getElementById('saveSettings').addEventListener('click', saveSettings);

// Reset button
document.getElementById('resetSettings').addEventListener('click', resetSettings);

// Test connection button
document.getElementById('testConnection').addEventListener('click', testConnections);

/**
 * Load settings from storage
 */
async function loadSettings() {
  try {
    const settings = await chrome.storage.local.get(Object.keys(STORAGE_KEYS));

    // API Keys
    document.getElementById('notionToken').value = settings[STORAGE_KEYS.NOTION_TOKEN] || '';
    document.getElementById('notionDatabaseId').value = settings[STORAGE_KEYS.NOTION_DATABASE_ID] || '';
    document.getElementById('claudeApiKey').value = settings[STORAGE_KEYS.CLAUDE_API_KEY] || '';

    // Auto-Sync
    document.getElementById('autoSyncEnabled').checked =
      settings[STORAGE_KEYS.AUTO_SYNC_ENABLED] ?? DEFAULTS[STORAGE_KEYS.AUTO_SYNC_ENABLED];
    document.getElementById('autoSyncInterval').value =
      settings[STORAGE_KEYS.AUTO_SYNC_INTERVAL] ?? DEFAULTS[STORAGE_KEYS.AUTO_SYNC_INTERVAL];

    // Auto-Connect
    document.getElementById('autoConnectEnabled').checked =
      settings[STORAGE_KEYS.AUTO_CONNECT_ENABLED] ?? DEFAULTS[STORAGE_KEYS.AUTO_CONNECT_ENABLED];
    document.getElementById('dailyConnectLimit').value =
      settings[STORAGE_KEYS.DAILY_CONNECT_LIMIT] ?? DEFAULTS[STORAGE_KEYS.DAILY_CONNECT_LIMIT];
    document.getElementById('connectionNoteTemplate').value =
      settings[STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE] ?? DEFAULTS[STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE];

    // AI Writer
    document.getElementById('aiWriterEnabled').checked =
      settings[STORAGE_KEYS.AI_WRITER_ENABLED] ?? DEFAULTS[STORAGE_KEYS.AI_WRITER_ENABLED];
    document.getElementById('claudeModel').value =
      settings[STORAGE_KEYS.CLAUDE_MODEL] ?? DEFAULTS[STORAGE_KEYS.CLAUDE_MODEL];

    // Safety
    document.getElementById('minDelay').value =
      settings[STORAGE_KEYS.MIN_DELAY] ?? DEFAULTS[STORAGE_KEYS.MIN_DELAY];
    document.getElementById('maxDelay').value =
      settings[STORAGE_KEYS.MAX_DELAY] ?? DEFAULTS[STORAGE_KEYS.MAX_DELAY];
    document.getElementById('workingHoursOnly').checked =
      settings[STORAGE_KEYS.WORKING_HOURS_ONLY] ?? DEFAULTS[STORAGE_KEYS.WORKING_HOURS_ONLY];
    document.getElementById('workingHoursStart').value =
      settings[STORAGE_KEYS.WORKING_HOURS_START] ?? DEFAULTS[STORAGE_KEYS.WORKING_HOURS_START];
    document.getElementById('workingHoursEnd').value =
      settings[STORAGE_KEYS.WORKING_HOURS_END] ?? DEFAULTS[STORAGE_KEYS.WORKING_HOURS_END];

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
      // API Keys
      [STORAGE_KEYS.NOTION_TOKEN]: document.getElementById('notionToken').value.trim(),
      [STORAGE_KEYS.NOTION_DATABASE_ID]: document.getElementById('notionDatabaseId').value.trim(),
      [STORAGE_KEYS.CLAUDE_API_KEY]: document.getElementById('claudeApiKey').value.trim(),

      // Auto-Sync
      [STORAGE_KEYS.AUTO_SYNC_ENABLED]: document.getElementById('autoSyncEnabled').checked,
      [STORAGE_KEYS.AUTO_SYNC_INTERVAL]: parseInt(document.getElementById('autoSyncInterval').value),

      // Auto-Connect
      [STORAGE_KEYS.AUTO_CONNECT_ENABLED]: document.getElementById('autoConnectEnabled').checked,
      [STORAGE_KEYS.DAILY_CONNECT_LIMIT]: parseInt(document.getElementById('dailyConnectLimit').value),
      [STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE]: document.getElementById('connectionNoteTemplate').value.trim(),

      // AI Writer
      [STORAGE_KEYS.AI_WRITER_ENABLED]: document.getElementById('aiWriterEnabled').checked,
      [STORAGE_KEYS.CLAUDE_MODEL]: document.getElementById('claudeModel').value,

      // Safety
      [STORAGE_KEYS.MIN_DELAY]: minDelay,
      [STORAGE_KEYS.MAX_DELAY]: maxDelay,
      [STORAGE_KEYS.WORKING_HOURS_ONLY]: document.getElementById('workingHoursOnly').checked,
      [STORAGE_KEYS.WORKING_HOURS_START]: parseInt(document.getElementById('workingHoursStart').value),
      [STORAGE_KEYS.WORKING_HOURS_END]: parseInt(document.getElementById('workingHoursEnd').value)
    };

    await chrome.storage.local.set(settings);

    // Notify background script to update alarms if auto-sync settings changed
    chrome.runtime.sendMessage({
      action: 'settingsUpdated',
      settings
    });

    showStatus('Settings saved successfully!', 'success');
  } catch (error) {
    showStatus('Error saving settings: ' + error.message, 'error');
  }
}

/**
 * Reset settings to defaults
 */
async function resetSettings() {
  if (!confirm('Are you sure you want to reset all settings to defaults? API keys will be preserved.')) {
    return;
  }

  try {
    // Get current API keys to preserve them
    const current = await chrome.storage.local.get([
      STORAGE_KEYS.NOTION_TOKEN,
      STORAGE_KEYS.NOTION_DATABASE_ID,
      STORAGE_KEYS.CLAUDE_API_KEY
    ]);

    // Clear storage
    await chrome.storage.local.clear();

    // Restore API keys
    await chrome.storage.local.set({
      [STORAGE_KEYS.NOTION_TOKEN]: current[STORAGE_KEYS.NOTION_TOKEN] || '',
      [STORAGE_KEYS.NOTION_DATABASE_ID]: current[STORAGE_KEYS.NOTION_DATABASE_ID] || '',
      [STORAGE_KEYS.CLAUDE_API_KEY]: current[STORAGE_KEYS.CLAUDE_API_KEY] || ''
    });

    // Reload settings
    await loadSettings();

    showStatus('Settings reset to defaults', 'success');
  } catch (error) {
    showStatus('Error resetting settings: ' + error.message, 'error');
  }
}

/**
 * Test API connections
 */
async function testConnections() {
  const btn = document.getElementById('testConnection');
  btn.disabled = true;
  btn.textContent = 'Testing...';

  try {
    const notionToken = document.getElementById('notionToken').value.trim();
    const notionDbId = document.getElementById('notionDatabaseId').value.trim();
    const claudeKey = document.getElementById('claudeApiKey').value.trim();

    const results = [];

    // Test Notion
    if (notionToken && notionDbId) {
      try {
        const notionResponse = await fetch(`https://api.notion.com/v1/databases/${notionDbId}`, {
          headers: {
            'Authorization': `Bearer ${notionToken}`,
            'Notion-Version': '2022-06-28'
          }
        });

        if (notionResponse.ok) {
          results.push('✓ Notion connection successful');
        } else {
          results.push('✗ Notion connection failed: ' + notionResponse.statusText);
        }
      } catch (error) {
        results.push('✗ Notion connection error: ' + error.message);
      }
    } else {
      results.push('⚠ Notion credentials not provided');
    }

    // Test Claude
    if (claudeKey) {
      try {
        const claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': claudeKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json'
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-5-20250929',
            max_tokens: 10,
            messages: [{ role: 'user', content: 'Hi' }]
          })
        });

        if (claudeResponse.ok) {
          results.push('✓ Claude API connection successful');
        } else {
          results.push('✗ Claude API connection failed: ' + claudeResponse.statusText);
        }
      } catch (error) {
        results.push('✗ Claude API connection error: ' + error.message);
      }
    } else {
      results.push('⚠ Claude API key not provided');
    }

    showStatus(results.join('\n'), results.some(r => r.includes('✗')) ? 'error' : 'success');

  } catch (error) {
    showStatus('Error testing connections: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Test Connections';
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
