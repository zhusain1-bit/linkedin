/**
 * Connect Content Script - Simplified for Manual Approval
 * Handles profile scraping and connection request sending
 */

(async function() {
  'use strict';

  console.log('[LinkedIn Auto-Connect] Connect script loaded');

  const SELECTORS = {
    searchResults: '.search-results-container',
    resultItems: '.reusable-search__result-container, .entity-result',
    personName: '.entity-result__title-text a span[aria-hidden="true"], .entity-result__title-text span:first-child',
    personHeadline: '.entity-result__primary-subtitle',
    personLocation: '.entity-result__secondary-subtitle',
    profileLink: '.app-aware-link[href*="/in/"]',
    
    // Profile page selectors
    connectButton: 'button[aria-label*="Connect"]',
    moreButton: 'button[aria-label="More actions"]',
    addNoteButton: 'button[aria-label="Add a note"]',
    noteTextarea: 'textarea[name="message"]',
    sendButton: 'button[aria-label*="Send"]',
    closeButton: 'button[aria-label*="Dismiss"]'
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

          if (!nameEl) continue;

          const name = nameEl.textContent.trim();
          const headline = headlineEl ? headlineEl.textContent.trim() : '';
          const location = locationEl ? locationEl.textContent.trim() : '';
          const profileUrl = extractProfileUrl(item);

          if (!profileUrl) continue;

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
      console.log('[Connect] Sending request, current URL:', window.location.href);

      // Navigate to profile if not already there
      if (!window.location.href.includes(profileUrl)) {
        window.location.href = profileUrl;
        await delay(3, 5);
      }

      // Wait for page load
      await waitForElement('.pv-top-card, .profile-topcard');
      await delay(1, 2);

      // Find Connect button
      let connectBtn = document.querySelector(SELECTORS.connectButton);
      
      // If not found, try the More button
      if (!connectBtn) {
        const moreBtn = document.querySelector(SELECTORS.moreButton);
        if (moreBtn) {
          moreBtn.click();
          await delay(0.5, 1);
          connectBtn = document.querySelector(SELECTORS.connectButton);
        }
      }

      if (!connectBtn) {
        throw new Error('Connect button not found');
      }

      // Click Connect
      connectBtn.click();
      await delay(1, 2);

      // Check if "Add a note" dialog appears
      if (note) {
        try {
          const addNoteBtn = document.querySelector(SELECTORS.addNoteButton);
          if (addNoteBtn) {
            addNoteBtn.click();
            await delay(0.5, 1);

            // Type note
            const noteTextarea = document.querySelector(SELECTORS.noteTextarea);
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
      const sendBtn = document.querySelector(SELECTORS.sendButton);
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
   * Listen for messages
   */
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'scrapeSearchResults') {
      scrapeSearchResults()
        .then(profiles => sendResponse({ success: true, profiles }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    }

    if (message.action === 'sendConnectionRequest') {
      sendConnectionRequest(message.profileUrl, message.note)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    }
  });

  console.log('[LinkedIn Auto-Connect] Connect script ready');

})();
