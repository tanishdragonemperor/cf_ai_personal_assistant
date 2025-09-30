# cf_ai_personal_assistant

An AI-powered personal assistant application built on Cloudflare's platform, featuring natural language task management, intelligent conversation handling, and persistent state management.

## 🚀 Features

- **Natural Language Processing**: Powered by Llama 3.3 on Workers AI
- **Task Management**: Create, update, and track tasks through conversational interface
- **Persistent Memory**: Conversation history and state management using Durable Objects
- **Intelligent Workflows**: Multi-step task coordination with automatic retries
- **Real-time Chat**: Interactive web interface for seamless communication
- **Smart Scheduling**: Automatic task reminders and priority suggestions

## 🏗️ Architecture

This application demonstrates all required components for Cloudflare's AI application fast-track review:

### 1. LLM Integration (Workers AI)
- **Model**: Llama 3.3 70B Instruct (`@cf/meta/llama-3.3-70b-instruct`)
- **Capabilities**: Natural language understanding, task extraction, conversation management
- **Features**: Context-aware responses, JSON-structured outputs, error handling

### 2. Workflow Coordination (Cloudflare Workflows)
- **Task Processing**: Multi-step message processing with guaranteed execution
- **State Management**: Persistent workflow state across long-running operations
- **Error Recovery**: Automatic retries and fallback mechanisms
- **Scheduling**: Task reminders and time-based operations

### 3. User Interface (Cloudflare Pages)
- **Chat Interface**: Real-time messaging with the AI assistant
- **Responsive Design**: Works on desktop and mobile devices
- **WebSocket Support**: Real-time communication capabilities
- **Task Dashboard**: Visual task management interface

### 4. Memory & State (Durable Objects + D1)
- **Conversation History**: Persistent chat history with pagination
- **Task Storage**: Reliable task persistence and retrieval
- **User Preferences**: Customizable settings and configurations
- **Session Management**: Stateful user interactions

## 📋 Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [Cloudflare Account](https://dash.cloudflare.com/sign-up)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) (installed globally)

## 🛠️ Setup Instructions

### 1. Clone and Install Dependencies

```bash
git clone <your-repo-url>
cd cf_ai_personal_assistant
npm install
```

### 2. Configure Cloudflare Services

#### A. Workers AI
```bash
# Enable Workers AI in your Cloudflare dashboard
# No additional setup required - included in wrangler.toml
```

#### B. D1 Database (Optional)
```bash
# Create D1 database
wrangler d1 create assistant-db

# Update wrangler.toml with the returned database_id
# Replace "your-database-id" in wrangler.toml with actual ID
```

#### C. Durable Objects
```bash
# Durable Objects are automatically configured in wrangler.toml
# No additional setup required
```

### 3. Authentication Setup

```bash
# Login to Cloudflare
wrangler auth login

# Verify authentication
wrangler whoami
```

### 4. Environment Configuration

Update `wrangler.toml` with your specific configuration:

```toml
# Replace with your domain (for production)
routes = [
  { pattern = "your-domain.com/*", zone_name = "your-domain.com" }
]
```

## 🚀 Running the Application

### Development Mode

```bash
# Start development server
npm run dev

# Alternative using wrangler directly
wrangler dev
```

The application will be available at `http://localhost:8787`

### Local Testing

```bash
# Test specific endpoints
curl -X POST http://localhost:8787/api/chat \
  -H "Content-Type: application/json" \
  -H "X-User-ID: test-user" \
  -H "X-Conversation-ID: test-conversation" \
  -d '{"message": "Create a task to review quarterly reports"}'
```

### Production Deployment

```bash
# Deploy to Cloudflare
npm run deploy

# Or using wrangler directly
wrangler deploy
```

## 📡 API Endpoints

### Chat Interface
```
POST /api/chat
Headers: X-User-ID, X-Conversation-ID
Body: {"message": "Your message here"}
```

### Task Management
```
GET /api/tasks - List all tasks
POST /api/tasks - Create new task
PUT /api/tasks/{id} - Update task
DELETE /api/tasks/{id} - Delete task
```

### Conversation History
```
GET /api/history?limit=50&offset=0 - Get conversation history
POST /api/history - Add message to history
DELETE /api/history - Clear conversation history
```

### User Preferences
```
GET /api/preferences - Get user preferences
POST /api/preferences - Update user preferences
```

## 💬 Usage Examples

### Basic Task Creation
```
User: "I need to prepare for the client meeting tomorrow"
Assistant: "I've created a task for you: 'Prepare for client meeting' with high priority and due date tomorrow. Would you like me to break this down into specific preparation steps?"
```

### Task Management
```
User: "Show me my pending tasks"
Assistant: "You have 3 pending tasks: 1) Prepare for client meeting (due tomorrow), 2) Review quarterly reports (due next week), 3) Update project documentation (no due date). Which would you like to work on first?"
```

### Natural Language Updates
```
User: "Mark the client meeting task as completed"
Assistant: "Great! I've marked 'Prepare for client meeting' as completed. You're making good progress on your tasks!"
```

## 🧪 Testing

### Manual Testing Checklist

- [ ] Chat interface loads correctly
- [ ] Messages are processed by AI
- [ ] Tasks can be created through conversation
- [ ] Task status updates work
- [ ] Conversation history persists
- [ ] User preferences are saved
- [ ] Workflows execute successfully
- [ ] Error handling works properly

### API Testing
```bash
# Test chat endpoint
curl -X POST http://localhost:8787/api/chat \
  -H "Content-Type: application/json" \
  -H "X-User-ID: test" \
  -H "X-Conversation-ID: test" \
  -d '{"message": "Hello, create a task to buy groceries"}'

# Test task retrieval
curl http://localhost:8787/api/tasks \
  -H "X-User-ID: test"
```

## 🔧 Configuration

### Environment Variables
```bash
# Optional: Set in wrangler.toml [vars] section
AI_MODEL="@cf/meta/llama-3.3-70b-instruct"
MAX_CONVERSATION_HISTORY=1000
TASK_REMINDER_HOURS=24
```

### Customization Options

- **AI Model**: Change the model in `ai-service.ts`
- **UI Styling**: Modify the CSS in `index.ts`
- **Workflow Logic**: Update workflow steps in `task-workflow.ts`
- **Storage Limits**: Adjust in Durable Objects classes

## 🚨 Troubleshooting

### Common Issues

**"AI model not available"**
- Ensure Workers AI is enabled in your Cloudflare dashboard
- Verify the model name in `ai-service.ts`

**"Durable Object not found"**
- Check that Durable Objects are properly configured in `wrangler.toml`
- Ensure the binding names match between configuration and code

**"Workflow execution failed"**
- Check Cloudflare dashboard for workflow logs
- Verify workflow binding in `wrangler.toml`

**"CORS errors in browser"**
- Ensure CORS headers are properly set in worker responses
- Check that the frontend is served from the same domain or CORS is configured

### Debug Mode
```bash
# Run with debug logging
wrangler dev --debug

# View logs
wrangler tail
```

## 📚 Additional Resources

- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Workers AI Models](https://developers.cloudflare.com/workers-ai/models/)
- [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- [Durable Objects Guide](https://developers.cloudflare.com/durable-objects/)
- [Cloudflare Pages](https://developers.cloudflare.com/pages/)

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

This project was created for Cloudflare's AI application fast-track review. Contributions and improvements are welcome!

---

**Built with ❤️ using Cloudflare's AI platform**