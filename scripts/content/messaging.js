/**
 * Messaging Content Script
 * Scrapes LinkedIn conversations and full message history
 */

(async function() {
  'use strict';

  console.log('[LinkedIn Automation] Messaging script loaded');

  // Import selectors (these will be defined inline for now)
  const SELECTORS = {
    conversationList: '.msg-conversations-container__conversations-list, .msg-conversations-container__convo-item-container',
    conversationItem: '.msg-conversation-listitem, .msg-conversation-card',
    conversationLink: '.msg-conversation-listitem__link, .msg-conversation-card__link',
    conversationName: '.msg-conversation-listitem__participant-names, .msg-conversation-card__participant-names',
    conversationPreview: '.msg-conversation-listitem__message-snippet',
    conversationTimestamp: 'time',
    messageContainer: '.msg-s-message-list-container, .msg-s-event-listitem__container',
    messageItem: '.msg-s-event-listitem',
    messageBubble: '.msg-s-event-listitem__message-bubble',
    messageText: '.msg-s-event-listitem__body, .msg-s-message-list__event',
    messageSender: '.msg-s-message-group__profile-link, .msg-s-message-group__name',
    messageTimestamp: 'time.msg-s-message-list__time-heading, time'
  };

  /**
   * Wait for element to appear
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

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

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
   * Scrape conversation list
   */
  async function scrapeConversationList() {
    console.log('[Messaging] Starting conversation list scrape...');

    try {
      // Wait for conversation list to load
      await waitForElement(SELECTORS.conversationList);
      await delay(1, 2);

      const conversations = [];
      const items = document.querySelectorAll(SELECTORS.conversationItem);

      console.log(`[Messaging] Found ${items.length} conversations`);

      for (const item of items) {
        try {
          const nameEl = item.querySelector(SELECTORS.conversationName);
          const previewEl = item.querySelector(SELECTORS.conversationPreview);
          const timestampEl = item.querySelector(SELECTORS.conversationTimestamp);
          const linkEl = item.querySelector(SELECTORS.conversationLink);

          if (!nameEl || !linkEl) continue;

          const name = nameEl.textContent.trim();
          const preview = previewEl ? previewEl.textContent.trim() : '';
          const timestamp = timestampEl ? timestampEl.getAttribute('datetime') : null;
          const href = linkEl.getAttribute('href');

          // Extract conversation/profile ID
          const threadMatch = href.match(/thread\/([^\/\?]+)/);
          const profileMatch = href.match(/in\/([^\/\?]+)/);
          const conversationId = threadMatch ? threadMatch[1] : (profileMatch ? profileMatch[1] : null);

          if (!conversationId) continue;

          const profileUrl = profileMatch ? `https://www.linkedin.com/in/${profileMatch[1]}` : null;

          conversations.push({
            conversationId,
            name,
            preview,
            timestamp,
            profileUrl,
            threadHref: href
          });

        } catch (error) {
          console.error('[Messaging] Error scraping conversation item:', error);
        }
      }

      return conversations;

    } catch (error) {
      console.error('[Messaging] Error scraping conversation list:', error);
      throw error;
    }
  }

  /**
   * Scrape full message history for a conversation
   */
  async function scrapeFullConversation(conversationHref) {
    try {
      console.log('[Messaging] Scraping conversation:', conversationHref);

      // Navigate to conversation (click the link)
      const conversationLink = document.querySelector(`a[href*="${conversationHref}"]`);
      if (!conversationLink) {
        throw new Error('Conversation link not found');
      }

      // Simulate human click
      conversationLink.click();
      await delay(2, 3);

      // Wait for messages to load
      await waitForElement(SELECTORS.messageContainer);
      await delay(1, 2);

      // Scroll to load all messages
      await scrollToLoadAllMessages();

      // Extract messages
      const messages = [];
      const messageItems = document.querySelectorAll(SELECTORS.messageItem);

      console.log(`[Messaging] Found ${messageItems.length} messages`);

      let currentSender = null;
      let currentTime = null;

      for (const item of messageItems) {
        try {
          // Check for sender name (appears at start of message groups)
          const senderEl = item.querySelector(SELECTORS.messageSender);
          if (senderEl) {
            currentSender = senderEl.textContent.trim();
          }

          // Check for timestamp
          const timestampEl = item.querySelector(SELECTORS.messageTimestamp);
          if (timestampEl) {
            currentTime = timestampEl.getAttribute('datetime') || timestampEl.textContent.trim();
          }

          // Get message text
          const textEl = item.querySelector(SELECTORS.messageText);
          if (!textEl) continue;

          const text = textEl.textContent.trim();
          if (!text) continue;

          messages.push({
            sender: currentSender || 'Unknown',
            text,
            timestamp: currentTime
          });

        } catch (error) {
          console.error('[Messaging] Error scraping message:', error);
        }
      }

      return messages;

    } catch (error) {
      console.error('[Messaging] Error scraping full conversation:', error);
      throw error;
    }
  }

  /**
   * Scroll to load all messages in conversation
   */
  async function scrollToLoadAllMessages() {
    const container = document.querySelector(SELECTORS.messageContainer);
    if (!container) return;

    // Scroll to top to load older messages
    let lastHeight = container.scrollHeight;
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      container.scrollTo(0, 0);
      await delay(1, 2);

      const newHeight = container.scrollHeight;
      if (newHeight === lastHeight) {
        break; // No more messages to load
      }

      lastHeight = newHeight;
      attempts++;
    }

    // Scroll back to bottom
    container.scrollTo(0, container.scrollHeight);
    await delay(0.5, 1);
  }

  /**
   * Get current user's name (to distinguish "Me" vs "Them")
   */
  function getCurrentUserName() {
    // Try to get from profile button or other UI elements
    const profileButton = document.querySelector('.global-nav__me-photo, .global-nav__primary-link--me');
    if (profileButton) {
      const name = profileButton.getAttribute('alt') || profileButton.getAttribute('aria-label');
      if (name) return name.replace('View profile for ', '').trim();
    }

    // Fallback: try to get from messages sent by "You"
    return null;
  }

  /**
   * Format conversation data for Notion
   */
  function formatConversationForNotion(conversationData, messages, currentUserName) {
    const {
      conversationId,
      name,
      profileUrl
    } = conversationData;

    // Determine message counts
    const myMessages = messages.filter(m =>
      m.sender === currentUserName ||
      m.sender.includes('You') ||
      m.sender === 'You'
    );
    const theirMessages = messages.filter(m =>
      m.sender !== currentUserName &&
      !m.sender.includes('You') &&
      m.sender !== 'You'
    );

    // Get first and last message
    const firstMessage = messages[0];
    const lastMessage = messages[messages.length - 1];

    // Build full history text
    const fullHistory = messages.map(m =>
      `[${m.timestamp || 'Unknown time'}] ${m.sender}: ${m.text}`
    ).join('\n\n');

    return {
      linkedInUrl: profileUrl || `https://www.linkedin.com/messaging/thread/${conversationId}`,
      name,
      company: '', // Would need to scrape profile for this
      title: '', // Would need to scrape profile for this
      lastMessage: lastMessage ? lastMessage.text : '',
      lastMessageBy: lastMessage && (lastMessage.sender === currentUserName || lastMessage.sender === 'You') ? 'Me' : 'Them',
      lastContact: lastMessage ? lastMessage.timestamp : null,
      firstContact: firstMessage ? firstMessage.timestamp : null,
      messageCount: messages.length,
      myMessageCount: myMessages.length,
      theirMessageCount: theirMessages.length,
      fullHistory,
      conversationStatus: 'Active'
    };
  }

  /**
   * Main sync function
   */
  async function syncAllConversations() {
    try {
      console.log('[Messaging] Starting full sync...');

      // Get settings
      const settings = await chrome.storage.local.get(['minDelay', 'maxDelay']);
      const minDelay = settings.minDelay || 2;
      const maxDelay = settings.maxDelay || 5;

      // Get current user name
      const currentUserName = getCurrentUserName();
      console.log('[Messaging] Current user:', currentUserName);

      // Step 1: Scrape conversation list
      const conversations = await scrapeConversationList();
      console.log(`[Messaging] Scraped ${conversations.length} conversations`);

      // Step 2: Scrape full history for each conversation
      const allConversationData = [];

      for (let i = 0; i < conversations.length; i++) {
        const conv = conversations[i];

        try {
          console.log(`[Messaging] Processing conversation ${i + 1}/${conversations.length}: ${conv.name}`);

          // Scrape full history
          const messages = await scrapeFullConversation(conv.threadHref);

          // Format for Notion
          const notionData = formatConversationForNotion(conv, messages, currentUserName);
          allConversationData.push(notionData);

          // Random delay between conversations
          if (i < conversations.length - 1) {
            await delay(minDelay, maxDelay);
          }

        } catch (error) {
          console.error(`[Messaging] Error processing conversation ${conv.name}:`, error);
          // Continue with next conversation
        }
      }

      // Step 3: Send to background for Notion sync
      console.log('[Messaging] Sending data to background for Notion sync...');

      const response = await chrome.runtime.sendMessage({
        action: 'syncToNotion',
        conversations: allConversationData
      });

      console.log('[Messaging] Sync complete:', response);
      return response;

    } catch (error) {
      console.error('[Messaging] Sync error:', error);
      throw error;
    }
  }

  /**
   * Listen for messages from popup/background
   */
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'startSync') {
      syncAllConversations()
        .then(result => sendResponse({ success: true, result }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true; // Keep channel open for async response
    }
  });

  console.log('[LinkedIn Automation] Messaging script ready');

})();
