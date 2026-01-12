/**
 * Storage Service - Centralized storage management
 * Handles all chrome.storage operations with defaults and validation
 */

const STORAGE_KEYS = {
  // API Keys
  NOTION_TOKEN: 'notionToken',
  NOTION_DATABASE_ID: 'notionDatabaseId',
  CLAUDE_API_KEY: 'claudeApiKey',

  // Auto-Sync Settings
  AUTO_SYNC_ENABLED: 'autoSyncEnabled',
  AUTO_SYNC_INTERVAL: 'autoSyncInterval', // in minutes
  LAST_SYNC_TIME: 'lastSyncTime',

  // Auto-Connect Settings
  AUTO_CONNECT_ENABLED: 'autoConnectEnabled',
  DAILY_CONNECT_LIMIT: 'dailyConnectLimit',
  CONNECTION_NOTE_TEMPLATE: 'connectionNoteTemplate',
  CONNECT_QUEUE: 'connectQueue', // Array of profile URLs to connect with
  DAILY_CONNECT_COUNT: 'dailyConnectCount',
  LAST_CONNECT_RESET: 'lastConnectReset', // Date string for resetting daily count

  // AI Writer Settings
  AI_WRITER_ENABLED: 'aiWriterEnabled',
  CLAUDE_MODEL: 'claudeModel',

  // Safety Settings
  MIN_DELAY: 'minDelay', // seconds
  MAX_DELAY: 'maxDelay', // seconds
  WORKING_HOURS_ONLY: 'workingHoursOnly',
  WORKING_HOURS_START: 'workingHoursStart', // 0-23
  WORKING_HOURS_END: 'workingHoursEnd', // 0-23

  // Activity Log
  ACTIVITY_LOG: 'activityLog', // Array of recent actions

  // Conversation Cache
  CONVERSATION_CACHE: 'conversationCache' // Map of LinkedIn ID -> Notion page ID
};

const DEFAULTS = {
  [STORAGE_KEYS.AUTO_SYNC_ENABLED]: false,
  [STORAGE_KEYS.AUTO_SYNC_INTERVAL]: 360, // 6 hours
  [STORAGE_KEYS.AUTO_CONNECT_ENABLED]: false,
  [STORAGE_KEYS.DAILY_CONNECT_LIMIT]: 20,
  [STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE]: 'Hi {{name}}, I came across your profile and would love to connect!',
  [STORAGE_KEYS.CONNECT_QUEUE]: [],
  [STORAGE_KEYS.DAILY_CONNECT_COUNT]: 0,
  [STORAGE_KEYS.AI_WRITER_ENABLED]: true,
  [STORAGE_KEYS.CLAUDE_MODEL]: 'claude-sonnet-4-5-20250929',
  [STORAGE_KEYS.MIN_DELAY]: 2,
  [STORAGE_KEYS.MAX_DELAY]: 5,
  [STORAGE_KEYS.WORKING_HOURS_ONLY]: true,
  [STORAGE_KEYS.WORKING_HOURS_START]: 9,
  [STORAGE_KEYS.WORKING_HOURS_END]: 18,
  [STORAGE_KEYS.ACTIVITY_LOG]: [],
  [STORAGE_KEYS.CONVERSATION_CACHE]: {}
};

class StorageService {
  /**
   * Get a value from storage with default fallback
   */
  static async get(key) {
    const result = await chrome.storage.local.get(key);
    return result[key] !== undefined ? result[key] : DEFAULTS[key];
  }

  /**
   * Get multiple values from storage
   */
  static async getMultiple(keys) {
    const result = await chrome.storage.local.get(keys);
    const output = {};
    for (const key of keys) {
      output[key] = result[key] !== undefined ? result[key] : DEFAULTS[key];
    }
    return output;
  }

  /**
   * Get all settings
   */
  static async getAll() {
    const result = await chrome.storage.local.get(null);
    return { ...DEFAULTS, ...result };
  }

  /**
   * Set a value in storage
   */
  static async set(key, value) {
    await chrome.storage.local.set({ [key]: value });
  }

  /**
   * Set multiple values in storage
   */
  static async setMultiple(items) {
    await chrome.storage.local.set(items);
  }

  /**
   * Remove a value from storage
   */
  static async remove(key) {
    await chrome.storage.local.remove(key);
  }

  /**
   * Clear all storage
   */
  static async clear() {
    await chrome.storage.local.clear();
  }

  /**
   * Add an entry to the activity log
   */
  static async logActivity(type, message, data = {}) {
    const log = await this.get(STORAGE_KEYS.ACTIVITY_LOG);
    const entry = {
      timestamp: new Date().toISOString(),
      type, // 'sync', 'connect', 'message', 'error'
      message,
      data
    };

    // Keep only last 100 entries
    log.unshift(entry);
    if (log.length > 100) {
      log.pop();
    }

    await this.set(STORAGE_KEYS.ACTIVITY_LOG, log);
  }

  /**
   * Increment daily connection count
   */
  static async incrementConnectCount() {
    await this.resetDailyCountIfNeeded();
    const count = await this.get(STORAGE_KEYS.DAILY_CONNECT_COUNT);
    await this.set(STORAGE_KEYS.DAILY_CONNECT_COUNT, count + 1);
    return count + 1;
  }

  /**
   * Reset daily connection count if it's a new day
   */
  static async resetDailyCountIfNeeded() {
    const lastReset = await this.get(STORAGE_KEYS.LAST_CONNECT_RESET);
    const today = new Date().toDateString();

    if (lastReset !== today) {
      await this.setMultiple({
        [STORAGE_KEYS.DAILY_CONNECT_COUNT]: 0,
        [STORAGE_KEYS.LAST_CONNECT_RESET]: today
      });
    }
  }

  /**
   * Add profiles to connection queue
   */
  static async addToConnectQueue(profiles) {
    const queue = await this.get(STORAGE_KEYS.CONNECT_QUEUE);
    const newQueue = [...queue, ...profiles];
    // Deduplicate by URL
    const uniqueQueue = Array.from(new Map(newQueue.map(p => [p.url, p])).values());
    await this.set(STORAGE_KEYS.CONNECT_QUEUE, uniqueQueue);
    return uniqueQueue.length;
  }

  /**
   * Remove profile from connection queue
   */
  static async removeFromConnectQueue(profileUrl) {
    const queue = await this.get(STORAGE_KEYS.CONNECT_QUEUE);
    const newQueue = queue.filter(p => p.url !== profileUrl);
    await this.set(STORAGE_KEYS.CONNECT_QUEUE, newQueue);
    return newQueue;
  }

  /**
   * Update conversation cache (LinkedIn ID -> Notion page ID mapping)
   */
  static async updateConversationCache(linkedinId, notionPageId) {
    const cache = await this.get(STORAGE_KEYS.CONVERSATION_CACHE);
    cache[linkedinId] = notionPageId;
    await this.set(STORAGE_KEYS.CONVERSATION_CACHE, cache);
  }

  /**
   * Get Notion page ID for a LinkedIn conversation
   */
  static async getNotionPageId(linkedinId) {
    const cache = await this.get(STORAGE_KEYS.CONVERSATION_CACHE);
    return cache[linkedinId];
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { StorageService, STORAGE_KEYS };
}
