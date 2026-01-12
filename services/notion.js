/**
 * Notion API Service
 * Handles all interactions with Notion API for syncing LinkedIn conversations
 */

const NOTION_API_VERSION = '2022-06-28';

class NotionService {
  constructor(token, databaseId) {
    this.token = token;
    this.databaseId = databaseId;
    this.baseUrl = 'https://api.notion.com/v1';
  }

  /**
   * Make a request to Notion API
   * @private
   */
  async _request(endpoint, method = 'GET', body = null) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Authorization': `Bearer ${this.token}`,
      'Notion-Version': NOTION_API_VERSION,
      'Content-Type': 'application/json'
    };

    const options = {
      method,
      headers
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Notion API error: ${error.message || response.statusText}`);
    }

    return response.json();
  }

  /**
   * Create a new page in the database
   */
  async createPage(properties) {
    return this._request('/pages', 'POST', {
      parent: { database_id: this.databaseId },
      properties: this._formatProperties(properties)
    });
  }

  /**
   * Update an existing page
   */
  async updatePage(pageId, properties) {
    return this._request(`/pages/${pageId}`, 'PATCH', {
      properties: this._formatProperties(properties)
    });
  }

  /**
   * Query database to find existing conversation
   */
  async findPageByLinkedInUrl(linkedInUrl) {
    const response = await this._request('/databases/' + this.databaseId + '/query', 'POST', {
      filter: {
        property: 'LinkedIn URL',
        url: {
          equals: linkedInUrl
        }
      }
    });

    return response.results.length > 0 ? response.results[0] : null;
  }

  /**
   * Sync a conversation to Notion (create or update)
   */
  async syncConversation(conversation) {
    const {
      linkedInUrl,
      name,
      company,
      title,
      lastMessage,
      lastMessageBy,
      lastContact,
      firstContact,
      messageCount,
      myMessageCount,
      theirMessageCount,
      fullHistory,
      conversationStatus = 'Active'
    } = conversation;

    // Check if page already exists
    const existingPage = await this.findPageByLinkedInUrl(linkedInUrl);

    const properties = {
      name,
      linkedInUrl,
      company,
      title,
      lastMessage,
      lastMessageBy,
      lastContact,
      firstContact,
      messageCount,
      myMessageCount,
      theirMessageCount,
      fullHistory,
      conversationStatus,
      lastSynced: new Date().toISOString()
    };

    if (existingPage) {
      // Update existing page
      await this.updatePage(existingPage.id, properties);
      return { action: 'updated', pageId: existingPage.id };
    } else {
      // Create new page
      const newPage = await this.createPage(properties);
      return { action: 'created', pageId: newPage.id };
    }
  }

  /**
   * Batch sync multiple conversations
   */
  async syncConversations(conversations) {
    const results = {
      created: 0,
      updated: 0,
      errors: []
    };

    for (const conversation of conversations) {
      try {
        const result = await this.syncConversation(conversation);
        if (result.action === 'created') {
          results.created++;
        } else if (result.action === 'updated') {
          results.updated++;
        }

        // Rate limiting: wait a bit between requests
        await new Promise(resolve => setTimeout(resolve, 300));
      } catch (error) {
        results.errors.push({
          conversation: conversation.name,
          error: error.message
        });
      }
    }

    return results;
  }

  /**
   * Format properties for Notion API
   * @private
   */
  _formatProperties(props) {
    const formatted = {};

    // Name (Title)
    if (props.name !== undefined) {
      formatted['Name'] = {
        title: [{ text: { content: props.name || 'Unknown' } }]
      };
    }

    // LinkedIn URL
    if (props.linkedInUrl !== undefined) {
      formatted['LinkedIn URL'] = {
        url: props.linkedInUrl
      };
    }

    // Company
    if (props.company !== undefined) {
      formatted['Company'] = {
        rich_text: [{ text: { content: props.company || '' } }]
      };
    }

    // Title
    if (props.title !== undefined) {
      formatted['Title'] = {
        rich_text: [{ text: { content: props.title || '' } }]
      };
    }

    // Last Message
    if (props.lastMessage !== undefined) {
      formatted['Last Message'] = {
        rich_text: [{ text: { content: this._truncate(props.lastMessage, 2000) } }]
      };
    }

    // Last Message By
    if (props.lastMessageBy !== undefined) {
      formatted['Last Message By'] = {
        select: { name: props.lastMessageBy }
      };
    }

    // Last Contact (Date)
    if (props.lastContact !== undefined) {
      formatted['Last Contact'] = {
        date: { start: this._formatDate(props.lastContact) }
      };
    }

    // First Contact (Date)
    if (props.firstContact !== undefined) {
      formatted['First Contact'] = {
        date: { start: this._formatDate(props.firstContact) }
      };
    }

    // Message Count
    if (props.messageCount !== undefined) {
      formatted['Message Count'] = {
        number: props.messageCount
      };
    }

    // My Message Count
    if (props.myMessageCount !== undefined) {
      formatted['My Message Count'] = {
        number: props.myMessageCount
      };
    }

    // Their Message Count
    if (props.theirMessageCount !== undefined) {
      formatted['Their Message Count'] = {
        number: props.theirMessageCount
      };
    }

    // Conversation Status
    if (props.conversationStatus !== undefined) {
      formatted['Conversation Status'] = {
        select: { name: props.conversationStatus }
      };
    }

    // Full History
    if (props.fullHistory !== undefined) {
      formatted['Full History'] = {
        rich_text: [{ text: { content: this._truncate(props.fullHistory, 2000) } }]
      };
    }

    // Last Synced
    if (props.lastSynced !== undefined) {
      formatted['Last Synced'] = {
        date: { start: this._formatDate(props.lastSynced) }
      };
    }

    return formatted;
  }

  /**
   * Format date for Notion API
   * @private
   */
  _formatDate(date) {
    if (!date) return new Date().toISOString().split('T')[0];
    if (typeof date === 'string' && date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return date;
    }
    return new Date(date).toISOString().split('T')[0];
  }

  /**
   * Truncate text to max length
   * @private
   */
  _truncate(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  /**
   * Validate connection to Notion
   */
  async validateConnection() {
    try {
      await this._request(`/databases/${this.databaseId}`);
      return { valid: true };
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { NotionService };
}
