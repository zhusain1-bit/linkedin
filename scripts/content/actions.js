/**
 * Actions Content Script
 * Handles AI message generation and other user actions
 */

(async function() {
  'use strict';

  console.log('[LinkedIn Automation] Actions script loaded');

  /**
   * Show notification on page
   */
  function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${type === 'success' ? '#d4edda' : '#f8d7da'};
      color: ${type === 'success' ? '#155724' : '#721c24'};
      padding: 16px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 10000;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      max-width: 400px;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.remove();
    }, 5000);
  }

  /**
   * Generate AI message
   */
  async function generateAI(type) {
    try {
      console.log('[Actions] Generating AI message:', type);

      showNotification('Generating AI message...', 'info');

      // Get context based on page
      const context = await getContext(type);

      // Send to background for AI generation
      const response = await chrome.runtime.sendMessage({
        action: 'generateAIMessage',
        type,
        context
      });

      if (response.success) {
        // Insert message into compose box
        await insertMessage(response.message);
        showNotification('AI message generated! Review and send when ready.', 'success');
      } else {
        showNotification('Failed to generate message: ' + response.error, 'error');
      }

    } catch (error) {
      console.error('[Actions] Error generating AI message:', error);
      showNotification('Error: ' + error.message, 'error');
    }
  }

  /**
   * Get context for AI generation
   */
  async function getContext(type) {
    const context = {
      type,
      url: window.location.href
    };

    if (type === 'reply' || type === 'followUp') {
      // Get conversation context
      context.conversationData = await getConversationContext();
    } else if (type === 'connectionNote') {
      // Get profile context
      context.profileData = await getProfileContext();
    }

    return context;
  }

  /**
   * Get conversation context from messaging page
   */
  async function getConversationContext() {
    try {
      const data = {
        name: '',
        theirMessage: '',
        conversationHistory: ''
      };

      // Get participant name
      const nameEl = document.querySelector('.msg-thread__link-to-profile, .msg-overlay-conversation-bubble__participant-name');
      if (nameEl) {
        data.name = nameEl.textContent.trim();
      }

      // Get last few messages
      const messages = document.querySelectorAll('.msg-s-event-listitem__message-bubble');
      const lastMessages = Array.from(messages).slice(-5);

      data.conversationHistory = lastMessages.map(msg => {
        const text = msg.querySelector('.msg-s-event-listitem__body');
        return text ? text.textContent.trim() : '';
      }).join('\n\n');

      // Get their last message
      if (messages.length > 0) {
        const lastMsg = messages[messages.length - 1];
        const text = lastMsg.querySelector('.msg-s-event-listitem__body');
        if (text) {
          data.theirMessage = text.textContent.trim();
        }
      }

      return data;

    } catch (error) {
      console.error('[Actions] Error getting conversation context:', error);
      return null;
    }
  }

  /**
   * Get profile context
   */
  async function getProfileContext() {
    try {
      // Request profile scrape
      const response = await chrome.runtime.sendMessage({
        action: 'scrapeCurrentProfile'
      });

      return response.success ? response.profile : null;

    } catch (error) {
      console.error('[Actions] Error getting profile context:', error);
      return null;
    }
  }

  /**
   * Insert message into compose box
   */
  async function insertMessage(message) {
    try {
      // Find compose box
      let composeBox = document.querySelector('.msg-form__contenteditable');

      if (!composeBox) {
        // Try alternative selectors
        composeBox = document.querySelector('.msg-form__textarea, [contenteditable="true"]');
      }

      if (!composeBox) {
        throw new Error('Could not find message compose box');
      }

      // Insert message
      if (composeBox.contentEditable === 'true') {
        // ContentEditable div
        composeBox.focus();
        composeBox.innerHTML = `<p>${message}</p>`;
        composeBox.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (composeBox.tagName === 'TEXTAREA') {
        // Textarea
        composeBox.focus();
        composeBox.value = message;
        composeBox.dispatchEvent(new Event('input', { bubbles: true }));
      }

      console.log('[Actions] Message inserted successfully');

    } catch (error) {
      console.error('[Actions] Error inserting message:', error);
      throw error;
    }
  }

  /**
   * Listen for messages
   */
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'generateAI') {
      generateAI(message.type)
        .then(() => sendResponse({ success: true }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    }
  });

  console.log('[LinkedIn Automation] Actions script ready');

})();
