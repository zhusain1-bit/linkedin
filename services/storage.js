/**
 * Storage Service - Simplified for Auto-Connect Bot
 * Handles all chrome.storage operations with defaults and validation
 */

const STORAGE_KEYS = {
  // Connection Settings
  DAILY_CONNECT_LIMIT: 'dailyConnectLimit',
  CONNECTION_NOTE_TEMPLATE: 'connectionNoteTemplate',
  CONNECT_QUEUE: 'connectQueue',
  DAILY_CONNECT_COUNT: 'dailyConnectCount',
  LAST_CONNECT_RESET: 'lastConnectReset',

  // Safety Settings
  MIN_DELAY: 'minDelay',
  MAX_DELAY: 'maxDelay',

  // Activity Log
  ACTIVITY_LOG: 'activityLog'
};

const DEFAULTS = {
  [STORAGE_KEYS.DAILY_CONNECT_LIMIT]: 20,
  [STORAGE_KEYS.CONNECTION_NOTE_TEMPLATE]: '',
  [STORAGE_KEYS.CONNECT_QUEUE]: [],
  [STORAGE_KEYS.DAILY_CONNECT_COUNT]: 0,
  [STORAGE_KEYS.MIN_DELAY]: 2,
  [STORAGE_KEYS.MAX_DELAY]: 5,
  [STORAGE_KEYS.ACTIVITY_LOG]: []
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
      type,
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
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { StorageService, STORAGE_KEYS };
}
