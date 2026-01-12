/**
 * Connect Content Script
 * Handles automatic connection requests on LinkedIn
 */

(async function() {
  'use strict';

  console.log('[LinkedIn Automation] Connect script loaded');

  const SELECTORS = {
    searchResults: '.search-results-container',
    resultItems: '.reusable-search__result-container, .entity-result',
    personName: '.entity-result__title-text a span[aria-hidden="true"], .entity-result__title-text span:first-child',
    personHeadline: '.entity-result__primary-subtitle',
    personLocation: '.entity-result__secondary-subtitle',
    profileLink: '.app-aware-link[href*="/in/"]',
    connectButton: 'button[aria-label*="Invite"][aria-label*="to connect"], button:has-text("Connect")'
  };

  /**
   * Wait for element
   */
  function waitForElement(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
        return;
      }

      const observer = new MutationObserver(() => {
        const element = document.querySelector(selector);
        if (element) {
          observer.disconnect();
          resolve(element);
        }
      });

      observer.observe(document.body, { childList: true, subtree: true });

      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Element ${selector} not found`));
      }, timeout);
    });
  }

  /**
   * Random delay
   */
  function delay(min, max) {
    const ms = (Math.random() * (max - min) + min) * 1000;
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Extract profile URL from element
   */
  function extractProfileUrl(element) {
    const link = element.querySelector('a[href*="/in/"]');
    if (!link) return null;

    const href = link.getAttribute('href');
    const match = href.match(/\/in\/([^\/\?]+)/);
    return match ? `https://www.linkedin.com/in/${match[1]}` : null;
  }

  /**
   * Scrape profiles from search results
   */
  async function scrapeSearchResults() {
    try {
      console.log('[Connect] Scraping search results...');

      await waitForElement(SELECTORS.searchResults);
      await delay(1, 2);

      const profiles = [];
      const items = document.querySelectorAll(SELECTORS.resultItems);

      console.log(`[Connect] Found ${items.length} results`);

      for (const item of items) {
        try {
          const nameEl = item.querySelector(SELECTORS.personName);
          const headlineEl = item.querySelector(SELECTORS.personHeadline);
          const locationEl = item.querySelector(SELECTORS.personLocation);
          const connectBtn = item.querySelector(SELECTORS.connectButton);

          if (!nameEl) continue;

          const name = nameEl.textContent.trim();
          const headline = headlineEl ? headlineEl.textContent.trim() : '';
          const location = locationEl ? locationEl.textContent.trim() : '';
          const profileUrl = extractProfileUrl(item);
          const canConnect = !!connectBtn;

          if (!profileUrl || !canConnect) continue;

          // Extract title and company from headline
          const [title, company] = headline.split(' at ').map(s => s.trim());

          profiles.push({
            name,
            title: title || headline,
            company: company || '',
            location,
            url: profileUrl
          });

        } catch (error) {
          console.error('[Connect] Error scraping result item:', error);
        }
      }

      return profiles;

    } catch (error) {
      console.error('[Connect] Error scraping search results:', error);
      throw error;
    }
  }

  /**
   * Send connection request
   */
  async function sendConnectionRequest(profileUrl, note = '') {
    try {
      console.log('[Connect] Sending request to:', profileUrl);

      // Navigate to profile
      window.location.href = profileUrl;
      await delay(3, 5);

      // Wait for page load
      await waitForElement('.pv-top-card');

      // Find Connect button
      const connectBtn = document.querySelector('button[aria-label*="Connect"], button:has-text("Connect")');
      if (!connectBtn) {
        throw new Error('Connect button not found');
      }

      // Click Connect
      connectBtn.click();
      await delay(1, 2);

      // Check if "Add a note" dialog appears
      if (note) {
        try {
          const addNoteBtn = document.querySelector('button[aria-label*="Add a note"]');
          if (addNoteBtn) {
            addNoteBtn.click();
            await delay(0.5, 1);

            // Type note
            const noteTextarea = document.querySelector('textarea[name="message"]');
            if (noteTextarea) {
              noteTextarea.value = note;
              noteTextarea.dispatchEvent(new Event('input', { bubbles: true }));
              await delay(0.5, 1);
            }
          }
        } catch (noteError) {
          console.warn('[Connect] Could not add note:', noteError);
        }
      }

      // Click Send
      const sendBtn = document.querySelector('button[aria-label*="Send"]');
      if (sendBtn) {
        sendBtn.click();
        await delay(1, 2);
        console.log('[Connect] Request sent successfully');
        return { success: true };
      } else {
        throw new Error('Send button not found');
      }

    } catch (error) {
      console.error('[Connect] Error sending request:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Process connection queue
   */
  async function processQueue() {
    try {
      console.log('[Connect] Processing connection queue...');

      // Get settings
      const settings = await chrome.storage.local.get([
        'connectQueue',
        'dailyConnectLimit',
        'dailyConnectCount',
        'connectionNoteTemplate',
        'aiWriterEnabled',
        'minDelay',
        'maxDelay'
      ]);

      const queue = settings.connectQueue || [];
      const limit = settings.dailyConnectLimit || 20;
      const count = settings.dailyConnectCount || 0;
      const noteTemplate = settings.connectionNoteTemplate || '';
      const useAI = settings.aiWriterEnabled && !noteTemplate;
      const minDelay = settings.minDelay || 2;
      const maxDelay = settings.maxDelay || 5;

      console.log(`[Connect] Queue: ${queue.length}, Sent today: ${count}/${limit}`);

      if (count >= limit) {
        console.log('[Connect] Daily limit reached');
        return { success: false, error: 'Daily limit reached' };
      }

      if (queue.length === 0) {
        console.log('[Connect] Queue is empty');
        return { success: false, error: 'Queue is empty' };
      }

      const remaining = limit - count;
      const toProcess = Math.min(remaining, queue.length);

      console.log(`[Connect] Will process ${toProcess} connections`);

      const results = {
        sent: 0,
        failed: 0,
        errors: []
      };

      for (let i = 0; i < toProcess; i++) {
        const profile = queue[0]; // Always take first item

        try {
          // Generate note
          let note = '';
          if (noteTemplate) {
            note = noteTemplate
              .replace(/\{\{name\}\}/g, profile.name)
              .replace(/\{\{company\}\}/g, profile.company || '')
              .replace(/\{\{title\}\}/g, profile.title || '');
          } else if (useAI) {
            // Request AI note from background
            const aiResponse = await chrome.runtime.sendMessage({
              action: 'generateConnectionNote',
              profile
            });
            if (aiResponse.success) {
              note = aiResponse.note;
            }
          }

          // Send request
          const result = await sendConnectionRequest(profile.url, note);

          if (result.success) {
            results.sent++;

            // Update count
            await chrome.storage.local.set({
              dailyConnectCount: count + results.sent
            });

            // Log activity
            await chrome.runtime.sendMessage({
              action: 'logActivity',
              type: 'connect',
              message: `Connection request sent to ${profile.name}`
            });

          } else {
            results.failed++;
            results.errors.push({ profile: profile.name, error: result.error });
          }

          // Remove from queue
          queue.shift();
          await chrome.storage.local.set({ connectQueue: queue });

          // Delay before next request
          if (i < toProcess - 1) {
            const delayTime = await delay(minDelay, maxDelay);
            console.log(`[Connect] Waiting ${Math.round(delayTime / 1000)}s before next request...`);
          }

        } catch (error) {
          console.error('[Connect] Error processing profile:', error);
          results.failed++;
          results.errors.push({ profile: profile.name, error: error.message });

          // Remove from queue anyway to avoid getting stuck
          queue.shift();
          await chrome.storage.local.set({ connectQueue: queue });
        }
      }

      console.log('[Connect] Processing complete:', results);
      return { success: true, results };

    } catch (error) {
      console.error('[Connect] Error processing queue:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Listen for messages
   */
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'addToQueue') {
      scrapeSearchResults()
        .then(profiles => {
          // Send to background to add to queue
          return chrome.runtime.sendMessage({
            action: 'addProfilesToQueue',
            profiles
          });
        })
        .then(result => sendResponse({ success: true, count: result.count }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    }

    if (message.action === 'processQueue') {
      processQueue()
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    }
  });

  console.log('[LinkedIn Automation] Connect script ready');

})();
