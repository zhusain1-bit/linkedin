/**
 * Popup Script
 * Main control panel for LinkedIn Automation extension
 */

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', init);

let state = {
  syncRunning: false,
  connectRunning: false,
  settings: {}
};

async function init() {
  // Load initial state
  await loadState();
  setupEventListeners();
  startPolling();
}

/**
 * Load state from storage and background
 */
async function loadState() {
  try {
    // Get settings
    state.settings = await chrome.storage.local.get(null);

    // Update UI
    updateSyncStatus();
    updateConnectStatus();
    updateActivityLog();

    // Get last sync time
    const lastSync = state.settings.lastSyncTime;
    if (lastSync) {
      document.getElementById('lastSyncTime').textContent = formatTime(lastSync);
    }

    // Update auto-sync status
    const autoSync = state.settings.autoSyncEnabled;
    document.getElementById('autoSyncStatus').textContent = autoSync ? 'ON ⏰' : 'OFF';

    // Update daily connect count
    await updateDailyCount();

    // Update queue size
    const queue = state.settings.connectQueue || [];
    document.getElementById('queueSize').textContent = `${queue.length} profiles`;

  } catch (error) {
    console.error('Error loading state:', error);
  }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Settings button
  document.getElementById('openSettings').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // Sync Now button
  document.getElementById('syncNow').addEventListener('click', startSync);

  // Auto-connect buttons
  document.getElementById('startConnect').addEventListener('click', startAutoConnect);
  document.getElementById('pauseConnect').addEventListener('click', pauseAutoConnect);
  document.getElementById('manageQueue').addEventListener('click', openQueueModal);

  // AI Writer buttons
  document.getElementById('generateReply').addEventListener('click', () => generateAI('reply'));
  document.getElementById('generateFollowUp').addEventListener('click', () => generateAI('followUp'));
  document.getElementById('generateConnectionNote').addEventListener('click', () => generateAI('connectionNote'));

  // Activity log
  document.getElementById('clearLog').addEventListener('click', clearActivityLog);
  document.getElementById('viewFullLog').addEventListener('click', viewFullLog);

  // Queue modal
  document.getElementById('closeQueueModal').addEventListener('click', closeQueueModal);
  document.getElementById('addToQueue').addEventListener('click', addToQueue);
  document.getElementById('clearQueue').addEventListener('click', clearQueue);
}

/**
 * Start message sync
 */
async function startSync() {
  try {
    // Check if API keys are configured
    if (!state.settings.notionToken || !state.settings.notionDatabaseId) {
      alert('Please configure Notion API credentials in Settings first.');
      chrome.runtime.openOptionsPage();
      return;
    }

    // Disable button
    const btn = document.getElementById('syncNow');
    btn.disabled = true;
    btn.innerHTML = '<span class="btn-icon">⏳</span>Syncing...';

    // Update status
    document.getElementById('syncStatus').textContent = 'Running';
    document.getElementById('syncStatus').className = 'status-badge running';

    // Show progress bar
    const progressBar = document.getElementById('syncProgress');
    progressBar.style.display = 'block';

    // Send message to background to start sync
    const response = await chrome.runtime.sendMessage({
      action: 'startSync'
    });

    if (response.success) {
      addLog('sync', 'Message sync completed successfully');
      document.getElementById('lastSyncTime').textContent = formatTime(new Date());
    } else {
      addLog('error', 'Sync failed: ' + response.error);
    }

  } catch (error) {
    console.error('Sync error:', error);
    addLog('error', 'Sync error: ' + error.message);
  } finally {
    // Re-enable button
    const btn = document.getElementById('syncNow');
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">🔄</span>Sync Now';

    // Hide progress bar
    document.getElementById('syncProgress').style.display = 'none';

    // Update status
    updateSyncStatus();
  }
}

/**
 * Start auto-connect bot
 */
async function startAutoConnect() {
  try {
    // Check if API keys are configured (if using AI notes)
    if (state.settings.aiWriterEnabled && !state.settings.claudeApiKey) {
      alert('Please configure Claude API key in Settings for AI-generated connection notes.');
      chrome.runtime.openOptionsPage();
      return;
    }

    // Check if queue has profiles
    const queue = state.settings.connectQueue || [];
    if (queue.length === 0) {
      alert('Connection queue is empty. Add profiles first.');
      return;
    }

    // Update UI
    document.getElementById('startConnect').style.display = 'none';
    document.getElementById('pauseConnect').style.display = 'inline-flex';
    document.getElementById('connectStatus').textContent = 'Running';
    document.getElementById('connectStatus').className = 'status-badge running';

    // Send message to background
    const response = await chrome.runtime.sendMessage({
      action: 'startAutoConnect'
    });

    if (response.success) {
      addLog('connect', 'Auto-connect started');
    } else {
      addLog('error', 'Failed to start auto-connect: ' + response.error);
      pauseAutoConnect();
    }

  } catch (error) {
    console.error('Auto-connect error:', error);
    addLog('error', 'Auto-connect error: ' + error.message);
    pauseAutoConnect();
  }
}

/**
 * Pause auto-connect bot
 */
async function pauseAutoConnect() {
  try {
    // Update UI
    document.getElementById('startConnect').style.display = 'inline-flex';
    document.getElementById('pauseConnect').style.display = 'none';

    // Send message to background
    await chrome.runtime.sendMessage({
      action: 'pauseAutoConnect'
    });

    addLog('connect', 'Auto-connect paused');
    updateConnectStatus();

  } catch (error) {
    console.error('Pause error:', error);
  }
}

/**
 * Generate AI message
 */
async function generateAI(type) {
  try {
    // Check if Claude API key is configured
    if (!state.settings.claudeApiKey) {
      alert('Please configure Claude API key in Settings first.');
      chrome.runtime.openOptionsPage();
      return;
    }

    // Check if we're on LinkedIn
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab.url.includes('linkedin.com')) {
      alert('Please navigate to LinkedIn first.');
      return;
    }

    // Send message to content script
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'generateAI',
      type
    });

    if (response && response.success) {
      addLog('ai', `Generated ${type} message`);
    } else {
      addLog('error', 'Failed to generate message');
    }

  } catch (error) {
    console.error('AI generation error:', error);
    addLog('error', 'AI error: ' + error.message);
  }
}

/**
 * Update sync status
 */
function updateSyncStatus() {
  const status = document.getElementById('syncStatus');
  status.textContent = 'Idle';
  status.className = 'status-badge';
}

/**
 * Update connect status
 */
function updateConnectStatus() {
  const status = document.getElementById('connectStatus');
  status.textContent = 'Idle';
  status.className = 'status-badge';
}

/**
 * Update daily connect count
 */
async function updateDailyCount() {
  const count = state.settings.dailyConnectCount || 0;
  const limit = state.settings.dailyConnectLimit || 20;
  document.getElementById('dailyCount').textContent = `${count}/${limit} sent`;
}

/**
 * Update activity log
 */
async function updateActivityLog() {
  const log = state.settings.activityLog || [];
  const logContainer = document.getElementById('activityLog');

  if (log.length === 0) {
    logContainer.innerHTML = '<div class="log-item empty">No recent activity</div>';
    return;
  }

  // Show last 5 entries
  logContainer.innerHTML = log.slice(0, 5).map(entry => `
    <div class="log-item ${entry.type === 'error' ? 'error' : 'success'}">
      <div class="log-time">${formatTime(entry.timestamp)}</div>
      <div class="log-message">${entry.message}</div>
    </div>
  `).join('');
}

/**
 * Add log entry
 */
async function addLog(type, message) {
  // Add to storage
  const log = state.settings.activityLog || [];
  log.unshift({
    timestamp: new Date().toISOString(),
    type,
    message
  });

  // Keep only last 100
  if (log.length > 100) {
    log.pop();
  }

  await chrome.storage.local.set({ activityLog: log });
  state.settings.activityLog = log;

  // Update UI
  updateActivityLog();
}

/**
 * Clear activity log
 */
async function clearActivityLog() {
  if (confirm('Clear activity log?')) {
    await chrome.storage.local.set({ activityLog: [] });
    state.settings.activityLog = [];
    updateActivityLog();
  }
}

/**
 * View full log
 */
function viewFullLog() {
  // Open a new page with full log
  const logWindow = window.open('', 'Activity Log', 'width=600,height=800');
  const log = state.settings.activityLog || [];

  logWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Activity Log</title>
      <style>
        body { font-family: monospace; padding: 20px; }
        .entry { padding: 10px; margin-bottom: 10px; border-left: 3px solid #0a66c2; background: #f8f9fa; }
        .error { border-left-color: #cc1016; background: #fff5f5; }
        .time { color: #999; font-size: 12px; }
      </style>
    </head>
    <body>
      <h1>Activity Log</h1>
      ${log.map(entry => `
        <div class="entry ${entry.type === 'error' ? 'error' : ''}">
          <div class="time">${formatTime(entry.timestamp)}</div>
          <div>${entry.message}</div>
        </div>
      `).join('')}
    </body>
    </html>
  `);
}

/**
 * Open queue modal
 */
async function openQueueModal() {
  const modal = document.getElementById('queueModal');
  modal.style.display = 'flex';

  // Load queue
  const queue = state.settings.connectQueue || [];
  const queueList = document.getElementById('queueList');

  if (queue.length === 0) {
    queueList.innerHTML = '<div style="text-align: center; color: #999; padding: 20px;">Queue is empty</div>';
  } else {
    queueList.innerHTML = queue.map((profile, index) => `
      <div class="queue-item" data-index="${index}">
        <div class="queue-item-info">
          <div class="queue-item-name">${profile.name}</div>
          <div class="queue-item-details">${profile.title || ''} ${profile.company ? '• ' + profile.company : ''}</div>
        </div>
        <button class="queue-item-remove" onclick="removeFromQueue(${index})">×</button>
      </div>
    `).join('');
  }
}

/**
 * Close queue modal
 */
function closeQueueModal() {
  document.getElementById('queueModal').style.display = 'none';
}

/**
 * Remove from queue
 */
window.removeFromQueue = async function(index) {
  const queue = state.settings.connectQueue || [];
  queue.splice(index, 1);
  await chrome.storage.local.set({ connectQueue: queue });
  state.settings.connectQueue = queue;
  openQueueModal(); // Refresh
  document.getElementById('queueSize').textContent = `${queue.length} profiles`;
};

/**
 * Add to queue
 */
async function addToQueue() {
  // Check if we're on LinkedIn
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab.url.includes('linkedin.com')) {
    alert('Please navigate to LinkedIn search results or a profile page.');
    return;
  }

  try {
    // Send message to content script to scrape profiles
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'addToQueue'
    });

    if (response && response.success) {
      addLog('connect', `Added ${response.count} profiles to queue`);
      await loadState(); // Refresh state
      openQueueModal(); // Refresh modal
    } else {
      alert('Failed to add profiles. Make sure you\'re on a search results page.');
    }
  } catch (error) {
    console.error('Add to queue error:', error);
    alert('Error adding profiles to queue: ' + error.message);
  }
}

/**
 * Clear queue
 */
async function clearQueue() {
  if (confirm('Clear entire connection queue?')) {
    await chrome.storage.local.set({ connectQueue: [] });
    state.settings.connectQueue = [];
    openQueueModal(); // Refresh
    document.getElementById('queueSize').textContent = '0 profiles';
    addLog('connect', 'Queue cleared');
  }
}

/**
 * Start polling for updates
 */
function startPolling() {
  setInterval(async () => {
    await loadState();
  }, 5000); // Poll every 5 seconds
}

/**
 * Format time
 */
function formatTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;

  // Less than 1 minute
  if (diff < 60000) {
    return 'Just now';
  }

  // Less than 1 hour
  if (diff < 3600000) {
    const minutes = Math.floor(diff / 60000);
    return `${minutes} min ago`;
  }

  // Less than 24 hours
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  }

  // More than 24 hours
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
}
