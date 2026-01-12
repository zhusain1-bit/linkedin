/**
 * LinkedIn DOM Selectors
 * Centralized selectors for LinkedIn's UI elements
 * Update these if LinkedIn changes their HTML structure
 */

const LinkedInSelectors = {
  // Messaging Page
  messaging: {
    conversationList: '.msg-conversations-container__conversations-list',
    conversationItem: '.msg-conversation-listitem',
    conversationLink: '.msg-conversation-listitem__link',
    conversationName: '.msg-conversation-listitem__participant-names',
    conversationPreview: '.msg-conversation-listitem__message-snippet-preview',
    conversationTimestamp: 'time.msg-conversation-listitem__time-stamp',

    // Active conversation
    activeConversation: '.msg-s-event-listitem',
    messageContainer: '.msg-s-message-list',
    messageItem: '.msg-s-event-listitem__message-bubble',
    messageSender: '.msg-s-message-group__profile-link',
    messageText: '.msg-s-event-listitem__body',
    messageTimestamp: 'time.msg-s-message-list__time-heading',

    // Compose
    composeButton: '.msg-form__send-button',
    messageInput: '.msg-form__contenteditable',
    messageTextarea: '.msg-form__textarea'
  },

  // Profile Page
  profile: {
    name: '.text-heading-xlarge',
    headline: '.text-body-medium',
    company: '.inline-show-more-text--is-collapsed span[aria-hidden="true"]',
    profileImage: '.pv-top-card-profile-picture__image',
    connectButton: '.pvs-profile-actions button[aria-label*="Connect"]',
    followButton: '.pvs-profile-actions button[aria-label*="Follow"]',
    moreButton: '.pvs-profile-actions button[aria-label="More actions"]',
    about: '.pv-about-section .inline-show-more-text',

    // Experience
    experienceSection: '#experience',
    experienceItems: '.pvs-list__item--line-separated'
  },

  // Search Results
  search: {
    resultsContainer: '.search-results-container',
    resultItems: '.reusable-search__result-container',
    personName: '.entity-result__title-text a span[aria-hidden="true"]',
    personHeadline: '.entity-result__primary-subtitle',
    personLocation: '.entity-result__secondary-subtitle',
    profileLink: '.app-aware-link[href*="/in/"]',
    connectButton: 'button[aria-label*="Invite"][aria-label*="to connect"]'
  },

  // Connection Request Dialog
  connectionDialog: {
    modal: '.send-invite',
    addNoteButton: 'button[aria-label="Add a note"]',
    noteTextarea: 'textarea[name="message"]',
    sendButton: 'button[aria-label*="Send"]',
    closeButton: 'button[aria-label*="Dismiss"]'
  },

  // Network Page
  network: {
    invitationsSent: '.mn-invitation-list',
    invitationItem: '.invitation-card',
    withdrawButton: 'button[aria-label*="Withdraw"]'
  },

  // Common
  common: {
    loadingSpinner: '.artdeco-spinner',
    errorMessage: '.artdeco-inline-feedback--error',
    successMessage: '.artdeco-inline-feedback--success',
    modal: '.artdeco-modal',
    modalOverlay: '.artdeco-modal__overlay',
    toastMessage: '.artdeco-toast-item__message'
  }
};

/**
 * Wait for an element to appear in the DOM
 * @param {string} selector - CSS selector
 * @param {number} timeout - Timeout in milliseconds
 * @param {Element} parent - Parent element to search within
 * @returns {Promise<Element>}
 */
function waitForElement(selector, timeout = 10000, parent = document) {
  return new Promise((resolve, reject) => {
    // Check if element already exists
    const element = parent.querySelector(selector);
    if (element) {
      resolve(element);
      return;
    }

    // Set up observer
    const observer = new MutationObserver((mutations) => {
      const element = parent.querySelector(selector);
      if (element) {
        observer.disconnect();
        resolve(element);
      }
    });

    observer.observe(parent, {
      childList: true,
      subtree: true
    });

    // Set timeout
    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element ${selector} not found within ${timeout}ms`));
    }, timeout);
  });
}

/**
 * Wait for multiple elements to appear
 * @param {string} selector - CSS selector
 * @param {number} minCount - Minimum number of elements to wait for
 * @param {number} timeout - Timeout in milliseconds
 * @param {Element} parent - Parent element to search within
 * @returns {Promise<NodeList>}
 */
function waitForElements(selector, minCount = 1, timeout = 10000, parent = document) {
  return new Promise((resolve, reject) => {
    // Check if elements already exist
    const elements = parent.querySelectorAll(selector);
    if (elements.length >= minCount) {
      resolve(elements);
      return;
    }

    // Set up observer
    const observer = new MutationObserver((mutations) => {
      const elements = parent.querySelectorAll(selector);
      if (elements.length >= minCount) {
        observer.disconnect();
        resolve(elements);
      }
    });

    observer.observe(parent, {
      childList: true,
      subtree: true
    });

    // Set timeout
    setTimeout(() => {
      observer.disconnect();
      const elements = parent.querySelectorAll(selector);
      if (elements.length >= minCount) {
        resolve(elements);
      } else {
        reject(new Error(`Not enough elements ${selector} found within ${timeout}ms (found ${elements.length}, needed ${minCount})`));
      }
    }, timeout);
  });
}

/**
 * Get text content from element, handling nested spans
 * @param {Element} element - DOM element
 * @returns {string}
 */
function getTextContent(element) {
  if (!element) return '';

  // Try innerText first (respects visibility)
  if (element.innerText) {
    return element.innerText.trim();
  }

  // Fallback to textContent
  return element.textContent.trim();
}

/**
 * Extract profile URL from element
 * @param {Element} element - DOM element containing profile link
 * @returns {string|null}
 */
function extractProfileUrl(element) {
  const link = element.querySelector('a[href*="/in/"]');
  if (!link) return null;

  const href = link.getAttribute('href');
  if (!href) return null;

  // Extract clean profile URL
  const match = href.match(/\/in\/[^\/\?]+/);
  return match ? `https://www.linkedin.com${match[0]}` : null;
}

/**
 * Extract LinkedIn entity ID from URL or element
 * @param {string} url - LinkedIn URL
 * @returns {string|null}
 */
function extractLinkedInId(url) {
  // Extract profile ID: /in/username -> username
  const profileMatch = url.match(/\/in\/([^\/\?]+)/);
  if (profileMatch) return profileMatch[1];

  // Extract conversation ID: messaging/thread/1234 -> 1234
  const threadMatch = url.match(/messaging\/thread\/([^\/\?]+)/);
  if (threadMatch) return threadMatch[1];

  return null;
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    LinkedInSelectors,
    waitForElement,
    waitForElements,
    getTextContent,
    extractProfileUrl,
    extractLinkedInId
  };
}
