/**
 * Profile Content Script
 * Scrapes LinkedIn profile information
 */

(async function() {
  'use strict';

  console.log('[LinkedIn Automation] Profile script loaded');

  const SELECTORS = {
    name: '.text-heading-xlarge, .pv-text-details__left-panel h1',
    headline: '.text-body-medium, .pv-text-details__left-panel .text-body-medium',
    location: '.text-body-small.inline, .pv-text-details__left-panel .text-body-small',
    about: '.pv-about-section .inline-show-more-text, #about + * .inline-show-more-text',
    experience: '#experience',
    company: '.pv-text-details__right-panel .inline-show-more-text span[aria-hidden="true"]',
    profileImage: '.pv-top-card-profile-picture__image'
  };

  /**
   * Scrape profile data
   */
  async function scrapeProfile() {
    try {
      console.log('[Profile] Scraping profile data...');

      await new Promise(resolve => setTimeout(resolve, 2000));

      const profile = {
        url: window.location.href,
        name: '',
        title: '',
        company: '',
        location: '',
        summary: ''
      };

      // Name
      const nameEl = document.querySelector(SELECTORS.name);
      if (nameEl) {
        profile.name = nameEl.textContent.trim();
      }

      // Headline (title)
      const headlineEl = document.querySelector(SELECTORS.headline);
      if (headlineEl) {
        const headline = headlineEl.textContent.trim();
        profile.title = headline;

        // Try to extract company from headline
        const atIndex = headline.indexOf(' at ');
        if (atIndex > 0) {
          profile.title = headline.substring(0, atIndex).trim();
          profile.company = headline.substring(atIndex + 4).trim();
        }
      }

      // Location
      const locationEl = document.querySelector(SELECTORS.location);
      if (locationEl) {
        profile.location = locationEl.textContent.trim();
      }

      // About/Summary
      const aboutEl = document.querySelector(SELECTORS.about);
      if (aboutEl) {
        profile.summary = aboutEl.textContent.trim();
        // Limit to first 500 chars
        if (profile.summary.length > 500) {
          profile.summary = profile.summary.substring(0, 500) + '...';
        }
      }

      console.log('[Profile] Scraped profile:', profile);
      return profile;

    } catch (error) {
      console.error('[Profile] Error scraping profile:', error);
      throw error;
    }
  }

  /**
   * Listen for messages
   */
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'scrapeProfile') {
      scrapeProfile()
        .then(profile => sendResponse({ success: true, profile }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    }
  });

  console.log('[LinkedIn Automation] Profile script ready');

})();
