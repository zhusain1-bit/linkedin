/**
 * Content Script Injector
 * Determines which scripts to load based on the current LinkedIn page
 */

(function() {
  'use strict';

  const currentUrl = window.location.href;

  console.log('[LinkedIn Automation] Injector loaded on:', currentUrl);

  // Determine which page we're on and load appropriate scripts
  if (currentUrl.includes('/messaging/')) {
    loadScript('messaging.js');
  } else if (currentUrl.includes('/in/') && !currentUrl.includes('/search/')) {
    loadScript('profile.js');
  } else if (currentUrl.includes('/search/results/')) {
    loadScript('connect.js');
  }

  // Always load actions script (for AI generation, etc.)
  loadScript('actions.js');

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
    window.dispatchEvent(new CustomEvent('linkedinAutomationMessage', {
      detail: message
    }));

    // Send async response
    return true;
  });

})();
