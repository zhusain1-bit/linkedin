/**
 * Prompt Templates for Claude AI Message Generation
 * These can be customized by users in the options page
 */

const PromptTemplates = {
  connectionNote: {
    name: 'Connection Request Note',
    description: 'Personalized note for connection requests',
    systemPrompt: `You are a professional networking assistant. Generate personalized LinkedIn connection request notes that are:
- Brief (under 200 characters - LinkedIn's limit)
- Professional and friendly
- Specific to the person's background
- Natural, not overly salesy
- Focused on genuine connection`,
    userPrompt: (data) => `Generate a connection request note for:
Name: ${data.name}
Title: ${data.title || 'Unknown'}
Company: ${data.company || 'Unknown'}
${data.summary ? `About: ${data.summary}` : ''}
${data.mutualConnections ? `Mutual connections: ${data.mutualConnections}` : ''}

Write a short, personalized connection request note.`,
    maxTokens: 150
  },

  followUp: {
    name: 'Follow-up Message',
    description: 'Re-engage dormant conversations',
    systemPrompt: `You are a professional networking assistant. Generate follow-up messages that are:
- Natural and conversational
- Reference previous conversation appropriately
- Brief (2-3 sentences max)
- Professional but warm
- Have a clear purpose or call-to-action`,
    userPrompt: (data) => `Generate a follow-up message for ${data.name}.

Previous conversation:
${data.conversationHistory}

It's been ${data.daysSinceLastMessage} days since the last message.
Last message was from: ${data.lastMessageBy}

Write a natural follow-up message.`,
    maxTokens: 300
  },

  reply: {
    name: 'Reply to Message',
    description: 'Respond to received messages',
    systemPrompt: `You are a professional networking assistant. Generate replies that are:
- Direct and responsive to their message
- Professional but personable
- Brief (2-4 sentences)
- Natural, conversational tone
- Move the conversation forward`,
    userPrompt: (data) => `Generate a reply to ${data.name}'s message.

Previous conversation:
${data.conversationHistory || 'No previous messages'}

Their latest message:
"${data.theirMessage}"

Write a thoughtful, professional reply.`,
    maxTokens: 300
  },

  coldOutreach: {
    name: 'Cold Outreach',
    description: 'Initial message to new connections',
    systemPrompt: `You are a professional networking assistant. Generate cold outreach messages that are:
- Personalized and specific
- Clear value proposition
- Professional but friendly
- Brief (3-4 sentences)
- End with a soft call-to-action`,
    userPrompt: (data) => `Generate a cold outreach message for:
Name: ${data.name}
Title: ${data.title || 'Unknown'}
Company: ${data.company || 'Unknown'}
${data.summary ? `About: ${data.summary}` : ''}

Purpose: ${data.purpose || 'General networking'}

Write a personalized, professional outreach message.`,
    maxTokens: 400
  },

  thankYou: {
    name: 'Thank You Message',
    description: 'Express gratitude after meetings/calls',
    systemPrompt: `You are a professional networking assistant. Generate thank you messages that are:
- Sincere and specific
- Reference key discussion points
- Brief (2-3 sentences)
- Professional and warm
- Include next steps if applicable`,
    userPrompt: (data) => `Generate a thank you message for ${data.name}.

Context: ${data.context || 'Recent conversation/meeting'}
${data.keyPoints ? `Key points discussed: ${data.keyPoints}` : ''}
${data.nextSteps ? `Next steps: ${data.nextSteps}` : ''}

Write a sincere, professional thank you message.`,
    maxTokens: 250
  },

  reEngagement: {
    name: 'Re-engagement Message',
    description: 'Reconnect with old contacts',
    systemPrompt: `You are a professional networking assistant. Generate re-engagement messages that are:
- Acknowledge the time gap naturally
- Reference past connection/conversation
- Brief and genuine
- Professional but warm
- Provide a reason for reaching out`,
    userPrompt: (data) => `Generate a re-engagement message for ${data.name}.

Last interaction: ${data.lastInteraction || 'Several months ago'}
${data.sharedHistory ? `Shared history: ${data.sharedHistory}` : ''}
Reason for reconnecting: ${data.reason || 'Catching up'}

Write a natural re-engagement message.`,
    maxTokens: 300
  },

  introduction: {
    name: 'Introduction Request',
    description: 'Ask for introductions to others',
    systemPrompt: `You are a professional networking assistant. Generate introduction request messages that are:
- Clear about who you want to meet
- Explain why the introduction would be valuable
- Make it easy for them to say yes
- Brief (3-4 sentences)
- Professional and respectful of their time`,
    userPrompt: (data) => `Generate an introduction request message for ${data.name}.

You want to be introduced to: ${data.targetPerson}
${data.targetTitle ? `Their role: ${data.targetTitle}` : ''}
Reason: ${data.reason}

Write a professional introduction request.`,
    maxTokens: 350
  },

  congratulations: {
    name: 'Congratulations Message',
    description: 'Celebrate their achievements',
    systemPrompt: `You are a professional networking assistant. Generate congratulatory messages that are:
- Genuine and specific to their achievement
- Brief (2-3 sentences)
- Professional but warm
- Not overly flattering or salesy
- May include offer to help if appropriate`,
    userPrompt: (data) => `Generate a congratulations message for ${data.name}.

Achievement: ${data.achievement}
${data.additionalContext ? `Context: ${data.additionalContext}` : ''}

Write a genuine, professional congratulations message.`,
    maxTokens: 200
  }
};

/**
 * Get template by name
 */
function getTemplate(templateName) {
  return PromptTemplates[templateName] || null;
}

/**
 * List all available templates
 */
function listTemplates() {
  return Object.keys(PromptTemplates).map(key => ({
    key,
    name: PromptTemplates[key].name,
    description: PromptTemplates[key].description
  }));
}

/**
 * Generate prompt from template
 */
function generatePrompt(templateName, data) {
  const template = getTemplate(templateName);
  if (!template) {
    throw new Error(`Template ${templateName} not found`);
  }

  return {
    systemPrompt: template.systemPrompt,
    userPrompt: template.userPrompt(data),
    maxTokens: template.maxTokens
  };
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PromptTemplates,
    getTemplate,
    listTemplates,
    generatePrompt
  };
}
