/**
 * Background Service Worker
 * Coordinates all extension functionality and handles background tasks
 */

console.log('[LinkedIn Automation] Background service worker loaded');

// Import services (for ES modules in service worker)
// Note: In Manifest V3, we can use importScripts for regular scripts
importScripts(
  '../services/storage.js',
  '../services/notion.js',
  '../services/claude.js'
);

/**
 * Handle extension installation
 */
chrome.runtime.onInstalled.addListener((details) => {
  console.log('[Background] Extension installed:', details.reason);

  if (details.reason === 'install') {
    // Open options page on first install
    chrome.runtime.openOptionsPage();
  }

  // Set up alarms for auto-sync
  setupAutoSync();
});

/**
 * Handle extension startup
 */
chrome.runtime.onStartup.addListener(() => {
  console.log('[Background] Extension started');
  setupAutoSync();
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
    case 'startSync':
      return handleStartSync(sender.tab);

    case 'syncToNotion':
      return handleSyncToNotion(message.conversations);

    case 'startAutoConnect':
      return handleStartAutoConnect();

    case 'pauseAutoConnect':
      return handlePauseAutoConnect();

    case 'addProfilesToQueue':
      return handleAddProfilesToQueue(message.profiles);

    case 'generateAIMessage':
      return handleGenerateAIMessage(message.type, message.context);

    case 'generateConnectionNote':
      return handleGenerateConnectionNote(message.profile);

    case 'scrapeCurrentProfile':
      return handleScrapeProfile(sender.tab);

    case 'logActivity':
      return handleLogActivity(message.type, message.message, message.data);

    case 'settingsUpdated':
      return handleSettingsUpdated(message.settings);

    default:
      return { success: false, error: 'Unknown action' };
  }
}

/**
 * Handle start sync
 */
async function handleStartSync(tab) {
  try {
    console.log('[Background] Starting sync...');

    // Check if we're on LinkedIn messaging
    if (!tab || !tab.url.includes('linkedin.com/messaging')) {
      // Navigate to messaging page
      const messagingUrl = 'https://www.linkedin.com/messaging/';
      const newTab = await chrome.tabs.create({ url: messagingUrl, active: true });

      // Wait for page to load
      await new Promise(resolve => setTimeout(resolve, 5000));

      // Send sync message to the new tab
      const response = await chrome.tabs.sendMessage(newTab.id, {
        action: 'startSync'
      });

      return response;
    } else {
      // Already on messaging page, trigger sync
      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'startSync'
      });

      return response;
    }

  } catch (error) {
    console.error('[Background] Sync error:', error);
    throw error;
  }
}

/**
 * Handle sync to Notion
 */
async function handleSyncToNotion(conversations) {
  try {
    console.log('[Background] Syncing to Notion:', conversations.length, 'conversations');

    // Get Notion credentials
    const settings = await chrome.storage.local.get(['notionToken', 'notionDatabaseId']);

    if (!settings.notionToken || !settings.notionDatabaseId) {
      throw new Error('Notion credentials not configured');
    }

    // Create Notion service
    const notion = new NotionService(settings.notionToken, settings.notionDatabaseId);

    // Sync conversations
    const results = await notion.syncConversations(conversations);

    // Update last sync time
    await chrome.storage.local.set({
      lastSyncTime: new Date().toISOString()
    });

    // Log activity
    await logActivity('sync', `Synced ${results.created + results.updated} conversations (${results.created} new, ${results.updated} updated)`);

    console.log('[Background] Sync complete:', results);
    return { success: true, results };

  } catch (error) {
    console.error('[Background] Notion sync error:', error);
    await logActivity('error', 'Sync failed: ' + error.message);
    throw error;
  }
}

/**
 * Handle start auto-connect
 */
async function handleStartAutoConnect() {
  try {
    console.log('[Background] Starting auto-connect...');

    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // Check if we're on LinkedIn
    if (!tab || !tab.url.includes('linkedin.com')) {
      throw new Error('Not on LinkedIn');
    }

    // Send message to content script to process queue
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'processQueue'
    });

    return response;

  } catch (error) {
    console.error('[Background] Auto-connect error:', error);
    throw error;
  }
}

/**
 * Handle pause auto-connect
 */
async function handlePauseAutoConnect() {
  console.log('[Background] Pausing auto-connect...');
  // Just acknowledge - the content script will handle stopping
  return { success: true };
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
 * Handle generate AI message
 */
async function handleGenerateAIMessage(type, context) {
  try {
    console.log('[Background] Generating AI message:', type);

    // Get Claude API key
    const { claudeApiKey, claudeModel } = await chrome.storage.local.get(['claudeApiKey', 'claudeModel']);

    if (!claudeApiKey) {
      throw new Error('Claude API key not configured');
    }

    // Create Claude service
    const claude = new ClaudeService(claudeApiKey, claudeModel);

    let message;

    switch (type) {
      case 'reply':
        message = await claude.generateReply(context.conversationData);
        break;

      case 'followUp':
        message = await claude.generateFollowUp({
          ...context.conversationData,
          daysSinceLastMessage: 7, // Would need to calculate
          lastMessageBy: 'Them' // Would need to determine
        });
        break;

      case 'connectionNote':
        message = await claude.generateConnectionNote(context.profileData);
        break;

      default:
        throw new Error('Unknown message type: ' + type);
    }

    await logActivity('ai', `Generated ${type} message`);

    return { success: true, message };

  } catch (error) {
    console.error('[Background] AI generation error:', error);
    await logActivity('error', 'AI generation failed: ' + error.message);
    throw error;
  }
}

/**
 * Handle generate connection note
 */
async function handleGenerateConnectionNote(profile) {
  try {
    console.log('[Background] Generating connection note for:', profile.name);

    const { claudeApiKey, claudeModel } = await chrome.storage.local.get(['claudeApiKey', 'claudeModel']);

    if (!claudeApiKey) {
      throw new Error('Claude API key not configured');
    }

    const claude = new ClaudeService(claudeApiKey, claudeModel);
    const note = await claude.generateConnectionNote(profile);

    return { success: true, note };

  } catch (error) {
    console.error('[Background] Connection note generation error:', error);
    throw error;
  }
}

/**
 * Handle scrape profile
 */
async function handleScrapeProfile(tab) {
  try {
    if (!tab || !tab.url.includes('linkedin.com')) {
      throw new Error('Not on LinkedIn');
    }

    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'scrapeProfile'
    });

    return response;

  } catch (error) {
    console.error('[Background] Profile scrape error:', error);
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
 * Handle settings updated
 */
async function handleSettingsUpdated(settings) {
  console.log('[Background] Settings updated');

  // Update auto-sync alarms if interval changed
  if (settings.autoSyncEnabled !== undefined || settings.autoSyncInterval !== undefined) {
    await setupAutoSync();
  }

  return { success: true };
}

/**
 * Set up auto-sync alarms
 */
async function setupAutoSync() {
  try {
    const { autoSyncEnabled, autoSyncInterval } = await chrome.storage.local.get([
      'autoSyncEnabled',
      'autoSyncInterval'
    ]);

    // Clear existing alarm
    await chrome.alarms.clear('autoSync');

    if (autoSyncEnabled && autoSyncInterval) {
      // Create new alarm
      await chrome.alarms.create('autoSync', {
        periodInMinutes: autoSyncInterval
      });

      console.log('[Background] Auto-sync scheduled every', autoSyncInterval, 'minutes');
    } else {
      console.log('[Background] Auto-sync disabled');
    }

  } catch (error) {
    console.error('[Background] Error setting up auto-sync:', error);
  }
}

/**
 * Handle alarm triggers
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
  console.log('[Background] Alarm triggered:', alarm.name);

  if (alarm.name === 'autoSync') {
    try {
      // Check working hours if enabled
      const { workingHoursOnly, workingHoursStart, workingHoursEnd } = await chrome.storage.local.get([
        'workingHoursOnly',
        'workingHoursStart',
        'workingHoursEnd'
      ]);

      if (workingHoursOnly) {
        const hour = new Date().getHours();
        if (hour < workingHoursStart || hour >= workingHoursEnd) {
          console.log('[Background] Outside working hours, skipping auto-sync');
          return;
        }
      }

      // Trigger sync
      console.log('[Background] Starting auto-sync...');

      // Open LinkedIn messaging in background tab
      const tab = await chrome.tabs.create({
        url: 'https://www.linkedin.com/messaging/',
        active: false
      });

      // Wait for page to load
      await new Promise(resolve => setTimeout(resolve, 5000));

      // Trigger sync
      await chrome.tabs.sendMessage(tab.id, { action: 'startSync' });

      // Close tab after sync (give it time to complete)
      setTimeout(() => {
        chrome.tabs.remove(tab.id);
      }, 60000); // 1 minute

    } catch (error) {
      console.error('[Background] Auto-sync error:', error);
      await logActivity('error', 'Auto-sync failed: ' + error.message);
    }
  }
});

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

// Reset count daily at midnight
chrome.alarms.create('resetDailyCount', {
  periodInMinutes: 60, // Check every hour
  delayInMinutes: 1
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'resetDailyCount') {
    resetDailyCountIfNeeded();
  }
});

console.log('[LinkedIn Automation] Background service worker ready');
