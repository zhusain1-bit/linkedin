/**
 * Popup Script - Simplified for Auto-Connect with Manual Approval
 */

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', init);

let currentProfile = null;

async function init() {
  // Load initial state
  await loadState();
  setupEventListeners();

  // Check if there's a profile to review
  await showNextProfile();

  // Start polling for updates
  startPolling();
}

/**
 * Load state from storage
 */
async function loadState() {
  try {
    const settings = await chrome.storage.local.get(null);

    // Update queue size
    const queue = settings.connectQueue || [];
    document.getElementById('queueSize').textContent = `${queue.length} profile${queue.length !== 1 ? 's' : ''}`;

    // Update daily count
    await updateDailyCount();

    // Update activity log
    updateActivityLog(settings.activityLog || []);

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

  // Add to queue button
  document.getElementById('addToQueue').addEventListener('click', addToQueue);

  // View queue button
  document.getElementById('viewQueue').addEventListener('click', openQueueModal);

  // Queue modal
  document.getElementById('closeQueueModal').addEventListener('click', closeQueueModal);
  document.getElementById('clearQueue').addEventListener('click', clearQueue);

  // Approval buttons
  document.getElementById('approveConnection').addEventListener('click', approveConnection);
  document.getElementById('skipConnection').addEventListener('click', skipConnection);

  // Activity log
  document.getElementById('clearLog').addEventListener('click', clearActivityLog);
}

/**
 * Show next profile to review
 */
async function showNextProfile() {
  try {
    const { connectQueue = [], dailyConnectCount = 0, dailyConnectLimit = 20 } =
      await chrome.storage.local.get(['connectQueue', 'dailyConnectCount', 'dailyConnectLimit']);

    // Check if daily limit reached
    if (dailyConnectCount >= dailyConnectLimit) {
      document.getElementById('reviewModule').style.display = 'none';
      document.getElementById('queueStatus').textContent = 'Daily Limit Reached';
      document.getElementById('queueStatus').className = 'status-badge error';
      addLog('info', 'Daily connection limit reached. Try again tomorrow.');
      return;
    }

    // Check if queue has items
    if (connectQueue.length === 0) {
      document.getElementById('reviewModule').style.display = 'none';
      document.getElementById('queueStatus').textContent = 'Queue Empty';
      document.getElementById('queueStatus').className = 'status-badge';
      return;
    }

    // Show first profile
    currentProfile = connectQueue[0];
    document.getElementById('reviewModule').style.display = 'block';
    document.getElementById('queueStatus').textContent = 'Awaiting Approval';
    document.getElementById('queueStatus').className = 'status-badge running';

    // Fill in profile details
    document.getElementById('reviewName').textContent = currentProfile.name;
    document.getElementById('reviewDetails').textContent =
      `${currentProfile.title || 'Title not available'}${currentProfile.company ? ' • ' + currentProfile.company : ''}`;
    document.getElementById('reviewUrl').href = currentProfile.url;

    // Generate connection note from template
    const { connectionNoteTemplate = '' } = await chrome.storage.local.get('connectionNoteTemplate');
    let note = connectionNoteTemplate
      .replace(/\{\{name\}\}/g, currentProfile.name)
      .replace(/\{\{company\}\}/g, currentProfile.company || '')
      .replace(/\{\{title\}\}/g, currentProfile.title || '');

    document.getElementById('connectionNote').value = note;

  } catch (error) {
    console.error('Error showing next profile:', error);
  }
}

/**
 * Approve connection request
 */
async function approveConnection() {
  try {
    if (!currentProfile) return;

    const note = document.getElementById('connectionNote').value.trim();

    // Disable buttons
    document.getElementById('approveConnection').disabled = true;
    document.getElementById('skipConnection').disabled = true;

    addLog('connect', `Sending connection request to ${currentProfile.name}...`);

    // Send request via background script
    const response = await chrome.runtime.sendMessage({
      action: 'sendConnectionRequest',
      profile: currentProfile,
      note: note
    });

    if (response.success) {
      addLog('success', `✓ Connection request sent to ${currentProfile.name}`);

      // Increment daily count
      const { dailyConnectCount = 0 } = await chrome.storage.local.get('dailyConnectCount');
      await chrome.storage.local.set({ dailyConnectCount: dailyConnectCount + 1 });

      // Remove from queue
      await removeFirstFromQueue();

      // Update UI
      await loadState();
      await showNextProfile();
    } else {
      addLog('error', `✗ Failed to send request to ${currentProfile.name}: ${response.error}`);
    }

  } catch (error) {
    console.error('Error approving connection:', error);
    addLog('error', 'Error sending connection request: ' + error.message);
  } finally {
    // Re-enable buttons
    document.getElementById('approveConnection').disabled = false;
    document.getElementById('skipConnection').disabled = false;
  }
}

/**
 * Skip current profile
 */
async function skipConnection() {
  try {
    if (!currentProfile) return;

    addLog('info', `Skipped ${currentProfile.name}`);

    // Remove from queue
    await removeFirstFromQueue();

    // Update UI
    await loadState();
    await showNextProfile();

  } catch (error) {
    console.error('Error skipping profile:', error);
  }
}

/**
 * Remove first profile from queue
 */
async function removeFirstFromQueue() {
  const { connectQueue = [] } = await chrome.storage.local.get('connectQueue');
  connectQueue.shift();
  await chrome.storage.local.set({ connectQueue });
}

/**
 * Add profiles to queue from LinkedIn search
 */
async function addToQueue() {
  try {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // Check if we're on LinkedIn
    if (!tab || !tab.url.includes('linkedin.com')) {
      alert('Please navigate to a LinkedIn search results page first.\n\nExample: Search for "Product Managers in NYC" and then click "Add from Search".');
      return;
    }

    // Check if we're on a search results page
    if (!tab.url.includes('/search/results/')) {
      alert('Please navigate to LinkedIn search results.\n\nGo to LinkedIn → Search for people → Then click "Add from Search".');
      return;
    }

    addLog('info', 'Scraping profiles from search results...');

    // Send message to content script
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'scrapeSearchResults'
    });

    if (response && response.success) {
      // Add profiles to queue
      await chrome.runtime.sendMessage({
        action: 'addProfilesToQueue',
        profiles: response.profiles
      });

      addLog('success', `✓ Added ${response.profiles.length} profiles to queue`);
      await loadState();
      await showNextProfile();
    } else {
      alert('Failed to scrape profiles. Make sure you\'re on a LinkedIn search results page.');
    }

  } catch (error) {
    console.error('Add to queue error:', error);
    alert('Error adding profiles to queue. Make sure you\'re on a LinkedIn search results page and the extension has permission to access it.');
  }
}

/**
 * Update daily connect count
 */
async function updateDailyCount() {
  const { dailyConnectCount = 0, dailyConnectLimit = 20 } =
    await chrome.storage.local.get(['dailyConnectCount', 'dailyConnectLimit']);
  document.getElementById('dailyCount').textContent = `${dailyConnectCount}/${dailyConnectLimit}`;
}

/**
 * Update activity log
 */
function updateActivityLog(log) {
  const logContainer = document.getElementById('activityLog');

  if (log.length === 0) {
    logContainer.innerHTML = '<div class="log-item empty">No recent activity</div>';
    return;
  }

  // Show last 5 entries
  logContainer.innerHTML = log.slice(0, 5).map(entry => `
    <div class="log-item ${entry.type === 'error' ? 'error' : (entry.type === 'success' ? 'success' : '')}">
      <div class="log-time">${formatTime(entry.timestamp)}</div>
      <div class="log-message">${entry.message}</div>
    </div>
  `).join('');
}

/**
 * Add log entry
 */
async function addLog(type, message) {
  const { activityLog = [] } = await chrome.storage.local.get('activityLog');

  activityLog.unshift({
    timestamp: new Date().toISOString(),
    type,
    message
  });

  // Keep only last 100
  if (activityLog.length > 100) {
    activityLog.pop();
  }

  await chrome.storage.local.set({ activityLog });
  updateActivityLog(activityLog);
}

/**
 * Clear activity log
 */
async function clearActivityLog() {
  if (confirm('Clear activity log?')) {
    await chrome.storage.local.set({ activityLog: [] });
    updateActivityLog([]);
  }
}

/**
 * Open queue modal
 */
async function openQueueModal() {
  const modal = document.getElementById('queueModal');
  modal.style.display = 'flex';

  // Load queue
  const { connectQueue = [] } = await chrome.storage.local.get('connectQueue');
  const queueList = document.getElementById('queueList');

  if (connectQueue.length === 0) {
    queueList.innerHTML = '<div style="text-align: center; color: #999; padding: 20px;">Queue is empty</div>';
  } else {
    queueList.innerHTML = connectQueue.map((profile, index) => `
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
  const { connectQueue = [] } = await chrome.storage.local.get('connectQueue');
  const removedProfile = connectQueue[index];
  connectQueue.splice(index, 1);
  await chrome.storage.local.set({ connectQueue });
  addLog('info', `Removed ${removedProfile.name} from queue`);
  openQueueModal(); // Refresh
  await loadState();
  await showNextProfile();
};

/**
 * Clear queue
 */
async function clearQueue() {
  if (confirm('Clear entire connection queue?')) {
    await chrome.storage.local.set({ connectQueue: [] });
    addLog('info', 'Queue cleared');
    closeQueueModal();
    await loadState();
    await showNextProfile();
  }
}

/**
 * Start polling for updates
 */
function startPolling() {
  setInterval(async () => {
    await loadState();
  }, 10000); // Poll every 10 seconds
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
