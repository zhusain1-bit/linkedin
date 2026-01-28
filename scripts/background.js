/**
 * Background Service Worker - Simplified for Auto-Connect with Manual Approval
 */

console.log('[LinkedIn Auto-Connect] Background service worker loaded');

/**
 * Handle extension installation
 */
chrome.runtime.onInstalled.addListener((details) => {
  console.log('[Background] Extension installed:', details.reason);

  if (details.reason === 'install') {
    // Open options page on first install
    chrome.runtime.openOptionsPage();
  }

  // Reset daily count if needed
  resetDailyCountIfNeeded();
});

/**
 * Handle extension startup
 */
chrome.runtime.onStartup.addListener(() => {
  console.log('[Background] Extension started');
  resetDailyCountIfNeeded();
});

/**
 * Handle messages from content scripts and popup
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Background] Received message:', message.action);

  // Handle async messages
  handleMessage(message, sender)
    .then(response => sendResponse(response))
    .catch(error => {
      console.error('[Background] Message handler error:', error);
      sendResponse({ success: false, error: error.message });
    });

  return true; // Keep channel open for async response
});

/**
 * Main message handler
 */
async function handleMessage(message, sender) {
  const { action } = message;

  switch (action) {
    case 'sendConnectionRequest':
      return handleSendConnectionRequest(message.profile, message.note, sender.tab);

    case 'addProfilesToQueue':
      return handleAddProfilesToQueue(message.profiles);

    case 'logActivity':
      return handleLogActivity(message.type, message.message, message.data);

    default:
      return { success: false, error: 'Unknown action' };
  }
}

/**
 * Handle send connection request
 */
async function handleSendConnectionRequest(profile, note, tab) {
  try {
    console.log('[Background] Sending connection request to:', profile.name);

    // Get current tab or create one
    let targetTab = tab;
    if (!targetTab || !targetTab.url.includes('linkedin.com')) {
      // Open profile in new tab
      targetTab = await chrome.tabs.create({
        url: profile.url,
        active: false
      });

      // Wait for page to load
      await new Promise(resolve => setTimeout(resolve, 5000));
    }

    // Send message to content script to send the request
    const response = await chrome.tabs.sendMessage(targetTab.id, {
      action: 'sendConnectionRequest',
      profileUrl: profile.url,
      note: note
    });

    if (response.success) {
      await logActivity('success', `Connection request sent to ${profile.name}`);
    }

    // Close tab if we created it
    if (!tab && targetTab) {
      setTimeout(() => {
        chrome.tabs.remove(targetTab.id);
      }, 2000);
    }

    return response;

  } catch (error) {
    console.error('[Background] Send connection request error:', error);
    await logActivity('error', `Failed to send request to ${profile.name}: ${error.message}`);
    throw error;
  }
}

/**
 * Handle add profiles to queue
 */
async function handleAddProfilesToQueue(profiles) {
  try {
    console.log('[Background] Adding profiles to queue:', profiles.length);

    // Get current queue
    const { connectQueue = [] } = await chrome.storage.local.get('connectQueue');

    // Add new profiles (deduplicate by URL)
    const existingUrls = new Set(connectQueue.map(p => p.url));
    const newProfiles = profiles.filter(p => !existingUrls.has(p.url));

    const updatedQueue = [...connectQueue, ...newProfiles];

    // Save
    await chrome.storage.local.set({ connectQueue: updatedQueue });

    await logActivity('connect', `Added ${newProfiles.length} profiles to connection queue`);

    return { success: true, count: newProfiles.length, total: updatedQueue.length };

  } catch (error) {
    console.error('[Background] Error adding to queue:', error);
    throw error;
  }
}

/**
 * Handle log activity
 */
async function handleLogActivity(type, message, data = {}) {
  await logActivity(type, message, data);
  return { success: true };
}

/**
 * Log activity
 */
async function logActivity(type, message, data = {}) {
  try {
    const { activityLog = [] } = await chrome.storage.local.get('activityLog');

    const entry = {
      timestamp: new Date().toISOString(),
      type,
      message,
      data
    };

    activityLog.unshift(entry);

    // Keep only last 100 entries
    if (activityLog.length > 100) {
      activityLog.pop();
    }

    await chrome.storage.local.set({ activityLog });

  } catch (error) {
    console.error('[Background] Error logging activity:', error);
  }
}

/**
 * Reset daily connection count if it's a new day
 */
async function resetDailyCountIfNeeded() {
  try {
    const { lastConnectReset, dailyConnectCount } = await chrome.storage.local.get([
      'lastConnectReset',
      'dailyConnectCount'
    ]);

    const today = new Date().toDateString();

    if (lastConnectReset !== today && dailyConnectCount > 0) {
      console.log('[Background] Resetting daily connection count');
      await chrome.storage.local.set({
        dailyConnectCount: 0,
        lastConnectReset: today
      });
    }

  } catch (error) {
    console.error('[Background] Error resetting daily count:', error);
  }
}

console.log('[LinkedIn Auto-Connect] Background service worker ready');
