"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AIService = void 0;
class AIService {
    ai;
    constructor(ai) {
        this.ai = ai;
    }
    async processMessage(message, context, currentTasks) {
        const systemPrompt = this.buildSystemPrompt(currentTasks);
        const conversationHistory = this.formatConversationHistory(context);
        const prompt = `${systemPrompt}

Conversation History:
${conversationHistory}

User: ${message}

Please respond with:
1. A helpful message addressing the user's request
2. Any tasks that need to be created, updated, or completed
3. Follow-up suggestions if appropriate

Response format: Provide a JSON response with message, tasks (array), and followUp (optional).`;
        try {
            const response = await this.ai.run('@cf/meta/llama-3.3-70b-instruct', {
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: `${conversationHistory}\n\nUser: ${message}` }
                ],
                max_tokens: 1024,
                temperature: 0.7
            });
            return this.parseAIResponse(response.response || response);
        }
        catch (error) {
            console.error('AI processing error:', error);
            return {
                message: "I'm having trouble processing your request right now. Please try again.",
                tasks: [],
                followUp: "Is there anything else I can help you with?"
            };
        }
    }
    buildSystemPrompt(currentTasks) {
        const tasksContext = currentTasks.length > 0
            ? `Current tasks:\n${currentTasks.map(t => `- ${t.title} (${t.status})`).join('\n')}`
            : 'No current tasks.';
        return `You are a helpful AI personal assistant. Your role is to help users manage their tasks and productivity.

Key capabilities:
- Create, update, and track tasks
- Provide intelligent scheduling suggestions  
- Understand natural language requests
- Maintain conversation context
- Offer productivity tips

${tasksContext}

Guidelines:
- Be concise but helpful
- Ask clarifying questions when needed
- Suggest task priorities and deadlines
- Break down complex requests into actionable tasks
- Maintain a friendly, professional tone`;
    }
    formatConversationHistory(messages) {
        return messages
            .slice(-5) // Keep last 5 messages for context
            .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
            .join('\n');
    }
    parseAIResponse(response) {
        try {
            // Try to parse as JSON first
            const parsed = JSON.parse(response);
            return {
                message: parsed.message || response,
                tasks: parsed.tasks || [],
                followUp: parsed.followUp
            };
        }
        catch {
            // Fallback to plain text response
            return {
                message: response,
                tasks: [],
                followUp: undefined
            };
        }
    }
    async extractTaskFromMessage(message) {
        const prompt = `Analyze this message and extract task information if it contains a task request:

Message: "${message}"

If this is a task request, respond with JSON containing:
- title: Brief task title
- description: Detailed description
- priority: low, medium, or high
- dueDate: ISO date string if mentioned (or null)

If not a task request, respond with "null".`;
        try {
            const response = await this.ai.run('@cf/meta/llama-3.3-70b-instruct', {
                messages: [{ role: 'user', content: prompt }],
                max_tokens: 256,
                temperature: 0.3
            });
            const result = (response.response || response).trim();
            if (result === 'null')
                return null;
            return JSON.parse(result);
        }
        catch (error) {
            console.error('Task extraction error:', error);
            return null;
        }
    }
}
exports.AIService = AIService;
