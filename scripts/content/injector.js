/**
 * Content Script Injector - Simplified
 * Loads appropriate scripts based on the current LinkedIn page
 */

(function() {
  'use strict';

  const currentUrl = window.location.href;

  console.log('[LinkedIn Auto-Connect] Injector loaded on:', currentUrl);

  // Load connect script on search results and profile pages
  if (currentUrl.includes('/search/results/') || currentUrl.includes('/in/')) {
    loadScript('connect.js');
  }

  // Also load profile script if on a profile page
  if (currentUrl.includes('/in/') && !currentUrl.includes('/search/')) {
    loadScript('profile.js');
  }

  /**
   * Load a content script dynamically
   */
  function loadScript(scriptName) {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL(`scripts/content/${scriptName}`);
    script.onload = function() {
      this.remove();
    };
    (document.head || document.documentElement).appendChild(script);
  }

  /**
   * Listen for messages from popup/background
   */
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Forward messages to loaded scripts via custom events
    window.dispatchEvent(new CustomEvent('linkedinAutoConnectMessage', {
      detail: message
    }));

    // Send async response
    return true;
  });

})();
