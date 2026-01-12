/**
 * Delay Utilities - Human-like timing and behavior simulation
 */

/**
 * Sleep for a random duration between min and max seconds
 * @param {number} minSeconds - Minimum delay in seconds
 * @param {number} maxSeconds - Maximum delay in seconds
 * @returns {Promise<number>} - Actual delay used in milliseconds
 */
async function randomDelay(minSeconds, maxSeconds) {
  const min = minSeconds * 1000;
  const max = maxSeconds * 1000;
  const delay = Math.random() * (max - min) + min;
  await sleep(delay);
  return delay;
}

/**
 * Sleep for exact milliseconds
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Check if current time is within working hours
 * @param {number} startHour - Start hour (0-23)
 * @param {number} endHour - End hour (0-23)
 * @returns {boolean}
 */
function isWorkingHours(startHour = 9, endHour = 18) {
  const now = new Date();
  const hour = now.getHours();
  return hour >= startHour && hour < endHour;
}

/**
 * Check if it's a weekday (Monday-Friday)
 * @returns {boolean}
 */
function isWeekday() {
  const day = new Date().getDay();
  return day >= 1 && day <= 5; // 1 = Monday, 5 = Friday
}

/**
 * Wait until working hours if needed
 * @param {number} startHour - Start hour (0-23)
 * @param {number} endHour - End hour (0-23)
 * @param {boolean} weekdaysOnly - Only run on weekdays
 * @returns {Promise<void>}
 */
async function waitForWorkingHours(startHour = 9, endHour = 18, weekdaysOnly = true) {
  while (true) {
    if (weekdaysOnly && !isWeekday()) {
      // Wait 1 hour and check again
      await sleep(60 * 60 * 1000);
      continue;
    }

    if (isWorkingHours(startHour, endHour)) {
      return;
    }

    // Wait 10 minutes and check again
    await sleep(10 * 60 * 1000);
  }
}

/**
 * Simulate human-like scrolling
 * @param {Element} element - Element to scroll
 * @param {number} targetY - Target scroll position
 * @param {number} duration - Duration in milliseconds
 * @returns {Promise<void>}
 */
async function smoothScroll(element, targetY, duration = 1000) {
  const startY = element.scrollTop;
  const distance = targetY - startY;
  const startTime = performance.now();

  return new Promise((resolve) => {
    function scroll() {
      const currentTime = performance.now();
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease-in-out function for smooth scrolling
      const easeProgress = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      element.scrollTop = startY + distance * easeProgress;

      if (progress < 1) {
        requestAnimationFrame(scroll);
      } else {
        resolve();
      }
    }

    requestAnimationFrame(scroll);
  });
}

/**
 * Simulate human-like mouse movement to an element
 * @param {Element} element - Target element
 */
function simulateMouseMovement(element) {
  const rect = element.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;

  const events = ['mouseover', 'mouseenter', 'mousemove'];
  events.forEach(eventType => {
    const event = new MouseEvent(eventType, {
      view: window,
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y
    });
    element.dispatchEvent(event);
  });
}

/**
 * Human-like click simulation
 * @param {Element} element - Element to click
 * @param {Object} options - Click options
 * @returns {Promise<void>}
 */
async function humanClick(element, options = {}) {
  const {
    beforeDelay = 100,
    afterDelay = 300
  } = options;

  // Wait a bit before clicking
  await sleep(beforeDelay);

  // Simulate mouse movement
  simulateMouseMovement(element);

  // Wait for hover effect
  await sleep(50);

  // Click
  element.click();

  // Wait after clicking
  await sleep(afterDelay);
}

/**
 * Type text like a human (with random delays between keystrokes)
 * @param {HTMLInputElement|HTMLTextAreaElement} element - Input element
 * @param {string} text - Text to type
 * @param {Object} options - Typing options
 * @returns {Promise<void>}
 */
async function humanType(element, text, options = {}) {
  const {
    minDelay = 50,
    maxDelay = 150,
    typoChance = 0.02 // 2% chance of typo then correction
  } = options;

  element.focus();
  element.value = '';

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    // Simulate occasional typo
    if (Math.random() < typoChance && i < text.length - 1) {
      // Type wrong character
      const wrongChar = String.fromCharCode(char.charCodeAt(0) + 1);
      element.value += wrongChar;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      await randomDelay(minDelay / 1000, maxDelay / 1000);

      // Delete it
      element.value = element.value.slice(0, -1);
      element.dispatchEvent(new Event('input', { bubbles: true }));
      await randomDelay(minDelay / 1000, maxDelay / 1000);
    }

    // Type correct character
    element.value += char;
    element.dispatchEvent(new Event('input', { bubbles: true }));

    // Random delay between keystrokes
    await randomDelay(minDelay / 1000, maxDelay / 1000);
  }

  // Dispatch change event
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    randomDelay,
    sleep,
    isWorkingHours,
    isWeekday,
    waitForWorkingHours,
    smoothScroll,
    simulateMouseMovement,
    humanClick,
    humanType
  };
}
