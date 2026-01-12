# LinkedIn Automation Suite

A comprehensive Chrome extension for automating LinkedIn tasks including message syncing to Notion, automated connection requests, and AI-powered message generation.

## ⚠️ Important Disclaimer

This extension automates interactions with LinkedIn, which may violate LinkedIn's Terms of Service. Use at your own risk. The developers are not responsible for any account restrictions or bans that may result from using this tool.

## Features

### 📬 Message Sync to Notion
- Scrapes all LinkedIn conversations with full message history
- Syncs to a Notion database automatically
- Tracks conversation metrics (message counts, last contact date, etc.)
- Auto-sync on schedule (configurable interval)

### 🤝 Auto-Connect Bot
- Automatically sends connection requests from a queue
- Daily limit protection (default: 20/day)
- Human-like random delays between actions
- Optional personalized notes (template or AI-generated)

### ✍️ AI Message Writer
- Generate replies to received messages
- Write follow-up messages for cold conversations
- Create personalized connection request notes
- Powered by Claude AI (Anthropic)

## Installation

1. **Create Notion Database** with the required properties (see Wiki)
2. **Load Extension** in Chrome (`chrome://extensions/` → Load unpacked)
3. **Configure Settings** with your Notion token, database ID, and Claude API key
4. **Start Using** - Click the extension icon to access the control panel

## Quick Start

1. Click extension icon → Settings (⚙️)
2. Add your API keys (Notion + Claude)
3. Navigate to LinkedIn
4. Click "Sync Now" to sync messages
5. Use "Auto-Connect" to automate connection requests
6. Use "AI Writer" to generate messages

## Documentation

See the inline comments and code documentation for detailed information about each module.

## Project Structure

```
linkedin-automation/
├── manifest.json          # Extension config
├── popup/                 # Main UI
├── options/               # Settings page
├── scripts/
│   ├── background.js      # Service worker
│   └── content/           # Content scripts
├── services/              # API integrations (Notion, Claude)
├── utils/                 # Utilities (delays, selectors)
└── templates/             # AI prompt templates
```

## Safety Features

- Random delays between actions
- Daily connection limits
- Working hours restrictions
- Rate limiting protection

## License

MIT License
