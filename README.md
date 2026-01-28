# LinkedIn Auto-Connect Bot

A Chrome extension that automates LinkedIn connection requests with **manual approval** for each request. No external APIs or accounts required!

## ⚠️ Important Disclaimer

This extension automates interactions with LinkedIn, which may violate LinkedIn's Terms of Service. Use at your own risk. The developers are not responsible for any account restrictions or bans that may result from using this tool.

**Use responsibly:**
- Respect LinkedIn's daily limits (20/day recommended)
- Only connect with relevant people
- Use personalized connection notes
- Monitor your LinkedIn account for warnings

## ✨ Features

### 🤝 Manual Approval Workflow
- Add profiles from LinkedIn search results to a queue
- Review each profile before sending connection request
- Edit connection notes for each person
- Skip profiles you don't want to connect with
- Track sent requests and daily limits

### 🛡️ Safety Features
- **Manual approval required** - No requests sent without your confirmation
- Daily connection limit (default: 20/day)
- Random delays between actions (2-5 seconds)
- Human-like behavior simulation
- Activity logging

### 🎯 Completely Standalone
- **No APIs required** - No Notion, no Claude AI, no external services
- Works entirely in your browser
- No subscriptions or accounts needed
- 100% privacy-focused

## 📦 Installation

### Step 1: Download Extension

Clone or download this repository:
```bash
git clone https://github.com/yourusername/linkedin-auto-connect.git
```

### Step 2: Load in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable **"Developer mode"** (toggle in top right)
3. Click **"Load unpacked"**
4. Select the folder containing this extension
5. Extension icon should appear in your toolbar

### Step 3: Add Icons (Optional)

The extension needs icon files to display properly:
- Create or download 16x16, 48x48, and 128x128 PNG images
- Save them as `icon16.png`, `icon48.png`, `icon128.png` in the `icons/` folder
- Or use any placeholder PNG images for testing

## 🚀 How to Use

### 1. Configure Settings

1. Click the extension icon in your toolbar
2. Click the **⚙️ Settings** button
3. Configure your preferences:
   - **Daily Connection Limit**: How many requests per day (default: 20)
   - **Connection Note Template**: Optional template with placeholders
     - Example: `Hi {{name}}, I'd love to connect!`
     - Placeholders: `{{name}}`, `{{company}}`, `{{title}}`
   - **Min/Max Delay**: Random delay between actions (default: 2-5 seconds)
4. Click **Save Settings**

### 2. Add Profiles to Queue

1. Go to LinkedIn: https://www.linkedin.com
2. Use the search to find people:
   - Example: Search for "Product Managers in New York"
   - Filter to "People" results
3. With search results showing, click the extension icon
4. Click **"Add from Search"**
5. Extension will scrape visible profiles and add them to your queue

### 3. Review and Approve Connections

1. Click the extension icon
2. You'll see the first profile in queue with:
   - Name, title, and company
   - Link to view their full profile
   - Pre-filled connection note (editable)
3. **Review the profile** - Click "View Profile" to see their LinkedIn page
4. **Edit the note** if desired (or leave blank for no note)
5. Click **"✓ Send Request"** to approve and send
6. Or click **"⏭ Skip"** to remove from queue without sending

The extension will automatically show the next profile after each action.

### 4. Manage Your Queue

- Click **"📋 View Queue"** to see all profiles in queue
- Remove individual profiles by clicking the **×** button
- Clear entire queue with **"Clear Queue"** button
- Queue persists across browser sessions

### 5. Monitor Activity

- The **Recent Activity** section shows:
  - Connection requests sent
  - Profiles added to queue
  - Errors or issues encountered
- Click **"Clear"** to clear the activity log

## ⚙️ Settings Explained

### Connection Settings

**Daily Connection Limit**
- Maximum requests you can send per day
- Default: 20 (conservative and safe)
- Limit: 50 (more aggressive, higher risk)
- Resets automatically at midnight

**Connection Note Template**
- Optional message to include with requests
- Leave blank to send requests without notes
- Use placeholders for personalization:
  - `{{name}}` → Person's name
  - `{{company}}` → Their company
  - `{{title}}` → Their job title
- Example: `Hi {{name}}, I'm impressed by your work at {{company}}. Let's connect!`

### Safety Settings

**Min/Max Delay**
- Random delay between each action
- Simulates human behavior
- Default: 2-5 seconds
- Higher delays = safer but slower

## 🔒 Privacy & Security

- **No external services** - Everything runs locally in your browser
- **No data collection** - Extension doesn't send data anywhere except LinkedIn
- **No accounts required** - No sign-ups, no APIs, no subscriptions
- **Open source** - Review all code before installing

## ⚠️ Important Notes

### LinkedIn's Limits

LinkedIn has unofficial limits on automation:
- **Connection requests**: ~100-200 per week
- **Profile views**: ~100 per day
- Exceeding limits may trigger account restrictions

### Best Practices

1. **Start slow**: Begin with 10-15 requests/day
2. **Be selective**: Only connect with relevant people
3. **Personalize notes**: Use templates with placeholders
4. **Monitor your account**: Watch for LinkedIn warnings
5. **Take breaks**: Don't use daily - skip some days
6. **Use real interactions**: Mix automated requests with manual activity

### LinkedIn May Detect Automation

Signs LinkedIn detected automation:
- Warning messages in your inbox
- Temporary restrictions on sending requests
- Required CAPTCHA challenges
- Account review notices

**If you see warnings**:
- Stop using the extension immediately
- Wait a few days before resuming
- Reduce daily limit
- Increase delays between actions

## 🐛 Troubleshooting

### Extension Not Working

**Problem**: Extension icon doesn't appear
- **Solution**: Make sure you loaded the unpacked extension correctly
- Check `chrome://extensions/` shows the extension as enabled

**Problem**: "Add from Search" doesn't work
- **Solution**: Make sure you're on a LinkedIn search results page
- The URL should include `/search/results/people`
- Refresh the page and try again

**Problem**: Connection requests not sending
- **Solution**: LinkedIn's UI may have changed
- Check browser console (F12) for errors
- LinkedIn selectors may need updating in `scripts/content/connect.js`

### No Profiles Being Scraped

**Problem**: Clicking "Add from Search" returns 0 profiles
- **Solution**: Make sure search results are loaded and visible
- Scroll down to load more results
- Check that profiles have "Connect" buttons (not "Follow" or "Message")

### Daily Limit Not Resetting

**Problem**: Counter doesn't reset at midnight
- **Solution**: Close and reopen Chrome
- Or manually reset by clearing extension storage:
  - Go to `chrome://extensions/`
  - Click "Details" on the extension
  - Click "Clear storage"

## 📁 Project Structure

```
linkedin-auto-connect/
├── manifest.json              # Extension configuration
├── popup/
│   ├── popup.html            # Main UI
│   ├── popup.css             # Styling
│   └── popup.js              # UI logic
├── options/
│   ├── options.html          # Settings page
│   └── options.js            # Settings logic
├── scripts/
│   ├── background.js         # Background service worker
│   └── content/
│       ├── injector.js       # Script loader
│       ├── connect.js        # Connection automation
│       └── profile.js        # Profile scraping
├── services/
│   └── storage.js            # Storage management
└── utils/
    ├── delay.js              # Timing utilities
    └── linkedin-selectors.js # DOM selectors
```

## 🔧 For Developers

### Updating LinkedIn Selectors

LinkedIn frequently changes their HTML structure. If scraping stops working:

1. Open `utils/linkedin-selectors.js`
2. Use Chrome DevTools to inspect LinkedIn elements
3. Update CSS selectors to match current structure
4. Common selectors to check:
   - Search result items
   - Profile names and titles
   - Connect buttons
   - Note textarea

### Adding Features

The codebase is modular and easy to extend:
- Add UI elements in `popup/popup.html`
- Add logic in `popup/popup.js`
- Add content script actions in `scripts/content/connect.js`
- Add background handlers in `scripts/background.js`

## 📝 License

MIT License - See LICENSE file

## 🙏 Contributing

Contributions welcome! Please:
- Test changes thoroughly
- Follow existing code style
- Update README if adding features
- Respect LinkedIn's ToS in feature requests

## ⚡ Quick Reference

### Keyboard Shortcuts (in popup)
- None currently - all actions via buttons

### Daily Workflow
1. Open extension → Add profiles from search
2. Review each profile → Send or Skip
3. Check activity log → Monitor sent requests
4. Repeat next day (limit resets automatically)

### Recommended Settings
- **Daily Limit**: 15-20 (conservative)
- **Delays**: 3-7 seconds (safer)
- **Notes**: Always use personalized templates

---

**Remember**: This tool is for legitimate networking. Use responsibly, respect people's privacy, and follow LinkedIn's Terms of Service as much as possible.
