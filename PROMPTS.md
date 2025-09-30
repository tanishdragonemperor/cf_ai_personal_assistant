# AI Prompts Documentation

This document contains all AI prompts used in the cf_ai_personal_assistant application, as required for Cloudflare's fast-track review process.

## 📋 Overview

The application uses various prompts to interact with the Llama 3.3 model on Workers AI for different functionalities:

1. **Conversation Processing** - Main chat interface interactions
2. **Task Extraction** - Identifying tasks from natural language
3. **System Context** - Building context for AI responses

## 🤖 Core AI Prompts

### 1. System Prompt for Conversation Processing

**Location**: `src/workers/ai-service.ts` - `buildSystemPrompt()` method

```
You are a helpful AI personal assistant. Your role is to help users manage their tasks and productivity.

Key capabilities:
- Create, update, and track tasks
- Provide intelligent scheduling suggestions  
- Understand natural language requests
- Maintain conversation context
- Offer productivity tips

{tasksContext}

Guidelines:
- Be concise but helpful
- Ask clarifying questions when needed
- Suggest task priorities and deadlines
- Break down complex requests into actionable tasks
- Maintain a friendly, professional tone
```

**Variables**:
- `{tasksContext}`: Dynamic context showing current user tasks or "No current tasks" if empty

**Purpose**: Establishes the AI's role and capabilities as a personal productivity assistant

### 2. Conversation Processing Prompt

**Location**: `src/workers/ai-service.ts` - `processMessage()` method

```
{systemPrompt}

Conversation History:
{conversationHistory}

User: {message}

Please respond with:
1. A helpful message addressing the user's request
2. Any tasks that need to be created, updated, or completed
3. Follow-up suggestions if appropriate

Response format: Provide a JSON response with message, tasks (array), and followUp (optional).
```

**Variables**:
- `{systemPrompt}`: The system prompt defined above
- `{conversationHistory}`: Last 5 conversation messages for context
- `{message}`: Current user message

**Purpose**: Main prompt for processing user messages and generating contextual responses

### 3. Task Extraction Prompt

**Location**: `src/workers/ai-service.ts` - `extractTaskFromMessage()` method

```
Analyze this message and extract task information if it contains a task request:

Message: "{message}"

If this is a task request, respond with JSON containing:
- title: Brief task title
- description: Detailed description
- priority: low, medium, or high
- dueDate: ISO date string if mentioned (or null)

If not a task request, respond with "null".
```

**Variables**:
- `{message}`: User's message to analyze

**Purpose**: Specifically designed to identify and extract task information from natural language

## 🎯 Prompt Engineering Strategies

### 1. Structured Output
- All prompts requesting JSON responses include explicit format specifications
- Clear field definitions and expected data types
- Fallback handling for non-JSON responses

### 2. Context Management
- Conversation history limited to last 5 messages to prevent token overflow
- Current tasks included in system context for relevant responses
- Dynamic context building based on user state

### 3. Role Definition
- Clear establishment of AI assistant's capabilities and limitations
- Specific behavioral guidelines for consistent interactions
- Professional but friendly tone specification

### 4. Error Handling
- Graceful fallback when JSON parsing fails
- "null" response option for non-applicable requests
- Default responses for AI processing errors

## 📊 Prompt Performance Considerations

### Token Management
- **System Prompt**: ~200 tokens (consistent)
- **Conversation History**: ~50-300 tokens (variable, last 5 messages)
- **User Message**: Variable length
- **Response Limit**: 1024 tokens max for main processing, 256 for task extraction

### Temperature Settings
- **Conversation Processing**: 0.7 (balanced creativity and consistency)
- **Task Extraction**: 0.3 (lower for more predictable structured output)

### Model Selection
- **Primary Model**: `@cf/meta/llama-3.3-70b-instruct`
- **Reason**: Large context window, good instruction following, JSON output capability

## 🔄 Prompt Evolution

### Version 1.0 (Current)
- Initial implementation with basic task management
- JSON-structured responses
- Context-aware conversation handling

### Future Improvements Considered
- Multi-language support prompts
- Specialized prompts for different task types
- Enhanced scheduling and reminder prompts
- Integration with external calendar systems

## 🧪 Testing Prompts

### Example Conversations for Testing

#### Task Creation Test
**Input**: "I need to prepare for the client meeting tomorrow"
**Expected Output**: JSON with task creation and helpful response

#### Task Update Test  
**Input**: "Mark the client meeting task as completed"
**Expected Output**: JSON with task update confirmation

#### General Query Test
**Input**: "What's the weather like?"
**Expected Output**: Helpful response acknowledging limitation, redirect to task management

## 🔍 Prompt Monitoring

### Success Metrics
- JSON parse success rate
- Task extraction accuracy
- Response relevance and helpfulness
- User satisfaction with AI interactions

### Common Failure Cases
- Ambiguous task requests
- Complex multi-step instructions
- Non-English language inputs
- Very long conversation contexts

## 📝 Prompt Maintenance

### Regular Review Items
- Effectiveness of system prompt guidelines
- Accuracy of task extraction
- Appropriateness of response tone
- Token usage optimization

### Update Process
1. Identify improvement opportunities through user feedback
2. Test new prompts in development environment
3. A/B test with subset of users
4. Deploy updates with monitoring
5. Document changes in this file

---

**Note**: All prompts are designed to work within Cloudflare Workers AI constraints and are optimized for the Llama 3.3 model's capabilities and limitations.