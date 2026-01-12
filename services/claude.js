/**
 * Claude API Service
 * Handles AI-powered message generation using Claude API
 */

class ClaudeService {
  constructor(apiKey, model = 'claude-sonnet-4-5-20250929') {
    this.apiKey = apiKey;
    this.model = model;
    this.baseUrl = 'https://api.anthropic.com/v1';
  }

  /**
   * Make a request to Claude API
   * @private
   */
  async _request(endpoint, body) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'x-api-key': this.apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    };

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Claude API error: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  /**
   * Generate a message using Claude
   * @param {string} systemPrompt - System prompt
   * @param {string} userPrompt - User prompt
   * @param {number} maxTokens - Max tokens to generate
   * @returns {Promise<string>}
   */
  async generateMessage(systemPrompt, userPrompt, maxTokens = 300) {
    const response = await this._request('/messages', {
      model: this.model,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userPrompt
        }
      ]
    });

    return response.content[0].text;
  }

  /**
   * Generate a connection request note
   * @param {Object} profile - Target profile information
   * @returns {Promise<string>}
   */
  async generateConnectionNote(profile) {
    const { name, title, company, summary, mutualConnections } = profile;

    const systemPrompt = `You are a professional networking assistant. Generate personalized LinkedIn connection request notes that are:
- Brief (under 200 characters)
- Professional and friendly
- Specific to the person's background
- Natural, not overly salesy
- Focused on genuine connection`;

    const userPrompt = `Generate a connection request note for:
Name: ${name}
Title: ${title || 'Unknown'}
Company: ${company || 'Unknown'}
${summary ? `About: ${summary}` : ''}
${mutualConnections ? `Mutual connections: ${mutualConnections}` : ''}

Write a short, personalized connection request note.`;

    return this.generateMessage(systemPrompt, userPrompt, 150);
  }

  /**
   * Generate a follow-up message
   * @param {Object} context - Conversation context
   * @returns {Promise<string>}
   */
  async generateFollowUp(context) {
    const { name, conversationHistory, daysSinceLastMessage, lastMessageBy } = context;

    const systemPrompt = `You are a professional networking assistant. Generate follow-up messages that are:
- Natural and conversational
- Reference previous conversation appropriately
- Brief (2-3 sentences max)
- Professional but warm
- Have a clear purpose or call-to-action`;

    const userPrompt = `Generate a follow-up message for ${name}.

Previous conversation:
${conversationHistory}

It's been ${daysSinceLastMessage} days since the last message.
Last message was from: ${lastMessageBy}

Write a natural follow-up message.`;

    return this.generateMessage(systemPrompt, userPrompt, 300);
  }

  /**
   * Generate a reply to a received message
   * @param {Object} context - Message context
   * @returns {Promise<string>}
   */
  async generateReply(context) {
    const { name, theirMessage, conversationHistory } = context;

    const systemPrompt = `You are a professional networking assistant. Generate replies that are:
- Direct and responsive to their message
- Professional but personable
- Brief (2-4 sentences)
- Natural, conversational tone
- Move the conversation forward`;

    const userPrompt = `Generate a reply to ${name}'s message.

Previous conversation:
${conversationHistory || 'No previous messages'}

Their latest message:
"${theirMessage}"

Write a thoughtful, professional reply.`;

    return this.generateMessage(systemPrompt, userPrompt, 300);
  }

  /**
   * Generate cold outreach message
   * @param {Object} profile - Target profile information
   * @param {string} purpose - Purpose of outreach
   * @returns {Promise<string>}
   */
  async generateColdOutreach(profile, purpose) {
    const { name, title, company, summary } = profile;

    const systemPrompt = `You are a professional networking assistant. Generate cold outreach messages that are:
- Personalized and specific
- Clear value proposition
- Professional but friendly
- Brief (3-4 sentences)
- End with a soft call-to-action`;

    const userPrompt = `Generate a cold outreach message for:
Name: ${name}
Title: ${title || 'Unknown'}
Company: ${company || 'Unknown'}
${summary ? `About: ${summary}` : ''}

Purpose: ${purpose}

Write a personalized, professional outreach message.`;

    return this.generateMessage(systemPrompt, userPrompt, 400);
  }

  /**
   * Analyze conversation and suggest next action
   * @param {Object} conversation - Full conversation data
   * @returns {Promise<Object>}
   */
  async analyzeConversation(conversation) {
    const { name, messages, daysSinceLastMessage, lastMessageBy } = conversation;

    const systemPrompt = `You are a networking strategy assistant. Analyze conversations and provide:
1. Current status (Active/Waiting/Cold/Closed)
2. Suggested next action
3. Brief reasoning

Be concise and actionable.`;

    const conversationText = messages.map(m =>
      `[${m.sender}]: ${m.text}`
    ).join('\n');

    const userPrompt = `Analyze this conversation with ${name}:

${conversationText}

Days since last message: ${daysSinceLastMessage}
Last message by: ${lastMessageBy}

Provide:
1. Status: (Active/Waiting/Cold/Closed)
2. Action: (specific next step)
3. Reason: (brief explanation)

Format as JSON: {"status": "...", "action": "...", "reason": "..."}`;

    const response = await this.generateMessage(systemPrompt, userPrompt, 200);

    try {
      return JSON.parse(response);
    } catch (e) {
      // Fallback if response isn't valid JSON
      return {
        status: 'Unknown',
        action: 'Review manually',
        reason: 'Unable to analyze'
      };
    }
  }

  /**
   * Validate API connection
   */
  async validateConnection() {
    try {
      await this.generateMessage(
        'You are a helpful assistant.',
        'Reply with just the word "OK"',
        10
      );
      return { valid: true };
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ClaudeService };
}
