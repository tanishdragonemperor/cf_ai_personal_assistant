"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskWorkflow = exports.ConversationHistory = exports.AssistantState = void 0;
const ai_service_1 = require("./ai-service");
const durable_objects_1 = require("./durable-objects");
Object.defineProperty(exports, "AssistantState", { enumerable: true, get: function () { return durable_objects_1.AssistantState; } });
Object.defineProperty(exports, "ConversationHistory", { enumerable: true, get: function () { return durable_objects_1.ConversationHistory; } });
const task_workflow_1 = require("../workflows/task-workflow");
Object.defineProperty(exports, "TaskWorkflow", { enumerable: true, get: function () { return task_workflow_1.TaskWorkflow; } });
exports.default = {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        // Enable CORS for frontend
        const corsHeaders = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        };
        if (request.method === 'OPTIONS') {
            return new Response(null, { headers: corsHeaders });
        }
        try {
            const response = await handleRequest(request, env);
            // Add CORS headers to response
            Object.entries(corsHeaders).forEach(([key, value]) => {
                response.headers.set(key, value);
            });
            return response;
        }
        catch (error) {
            console.error('Worker error:', error);
            return new Response('Internal Server Error', {
                status: 500,
                headers: corsHeaders
            });
        }
    },
};
async function handleRequest(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    // Get user ID from headers or generate one
    const userId = request.headers.get('X-User-ID') || 'anonymous';
    const conversationId = request.headers.get('X-Conversation-ID') || 'default';
    // Route API requests
    if (path.startsWith('/api/')) {
        return await handleApiRequest(request, env, userId, conversationId);
    }
    // Serve static files for Pages integration
    return await handleStaticRequest(request);
}
async function handleApiRequest(request, env, userId, conversationId) {
    const url = new URL(request.url);
    const path = url.pathname.replace('/api', '');
    const method = request.method;
    switch (path) {
        case '/chat':
            return await handleChatRequest(request, env, userId, conversationId);
        case '/tasks':
            return await handleTasksRequest(request, env, userId);
        case '/history':
            return await handleHistoryRequest(request, env, conversationId);
        case '/preferences':
            return await handlePreferencesRequest(request, env, userId);
        default:
            return new Response('API endpoint not found', { status: 404 });
    }
}
async function handleChatRequest(request, env, userId, conversationId) {
    if (request.method !== 'POST') {
        return new Response('Method not allowed', { status: 405 });
    }
    const { message } = await request.json();
    if (!message) {
        return new Response('Message is required', { status: 400 });
    }
    try {
        // Trigger workflow to process the message
        const instance = await env.TASK_WORKFLOW.create({
            params: {
                type: 'process_message',
                data: {
                    message,
                    userId,
                    conversationId
                }
            }
        });
        // Wait for initial response (with timeout)
        const result = await instance.status();
        return Response.json({
            success: true,
            workflowId: instance.id,
            status: result.status
        });
    }
    catch (error) {
        console.error('Chat processing error:', error);
        // Fallback to direct AI processing
        const aiService = new ai_service_1.AIService(env.AI);
        const context = await getUserContext(env, userId, conversationId);
        const response = await aiService.processMessage(message, context.messages, context.tasks);
        return Response.json(response);
    }
}
async function handleTasksRequest(request, env, userId) {
    const assistantStateId = env.ASSISTANT_STATE.idFromName(userId);
    const assistantState = env.ASSISTANT_STATE.get(assistantStateId);
    // Forward request to Durable Object
    return await assistantState.fetch(request);
}
async function handleHistoryRequest(request, env, conversationId) {
    const historyId = env.CONVERSATION_HISTORY.idFromName(conversationId);
    const history = env.CONVERSATION_HISTORY.get(historyId);
    // Forward request to Durable Object
    return await history.fetch(request);
}
async function handlePreferencesRequest(request, env, userId) {
    const assistantStateId = env.ASSISTANT_STATE.idFromName(userId);
    const assistantState = env.ASSISTANT_STATE.get(assistantStateId);
    // Create new request with preferences path
    const url = new URL(request.url);
    url.pathname = '/preferences';
    const newRequest = new Request(url.toString(), {
        method: request.method,
        headers: request.headers,
        body: request.body
    });
    return await assistantState.fetch(newRequest);
}
async function handleStaticRequest(request) {
    // This would typically serve the React frontend
    // For now, return a simple HTML page
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>AI Personal Assistant</title>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
            body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
            .chat-container { border: 1px solid #ccc; height: 400px; overflow-y: scroll; padding: 10px; margin-bottom: 10px; }
            .input-container { display: flex; gap: 10px; }
            input { flex: 1; padding: 10px; border: 1px solid #ccc; }
            button { padding: 10px 20px; background: #007bff; color: white; border: none; cursor: pointer; }
        </style>
    </head>
    <body>
        <h1>AI Personal Assistant</h1>
        <div id="chat-container" class="chat-container"></div>
        <div class="input-container">
            <input type="text" id="message-input" placeholder="Type your message..." onkeypress="handleKeyPress(event)">
            <button onclick="sendMessage()">Send</button>
        </div>
        
        <script>
            function handleKeyPress(event) {
                if (event.key === 'Enter') {
                    sendMessage();
                }
            }
            
            async function sendMessage() {
                const input = document.getElementById('message-input');
                const message = input.value.trim();
                if (!message) return;
                
                addMessageToChat('You', message);
                input.value = '';
                
                try {
                    const response = await fetch('/api/chat', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-User-ID': 'demo-user',
                            'X-Conversation-ID': 'demo-conversation'
                        },
                        body: JSON.stringify({ message })
                    });
                    
                    const data = await response.json();
                    addMessageToChat('Assistant', data.message || 'Processing your request...');
                } catch (error) {
                    addMessageToChat('Assistant', 'Sorry, I encountered an error processing your request.');
                }
            }
            
            function addMessageToChat(sender, message) {
                const container = document.getElementById('chat-container');
                const messageDiv = document.createElement('div');
                messageDiv.innerHTML = \`<strong>\${sender}:</strong> \${message}\`;
                messageDiv.style.marginBottom = '10px';
                container.appendChild(messageDiv);
                container.scrollTop = container.scrollHeight;
            }
        </script>
    </body>
    </html>
  `;
    return new Response(html, {
        headers: { 'Content-Type': 'text/html' }
    });
}
async function getUserContext(env, userId, conversationId) {
    try {
        // Get conversation history
        const historyId = env.CONVERSATION_HISTORY.idFromName(conversationId);
        const history = env.CONVERSATION_HISTORY.get(historyId);
        const historyResponse = await history.fetch(new Request('http://localhost/'));
        const historyData = await historyResponse.json();
        // Get user tasks
        const assistantStateId = env.ASSISTANT_STATE.idFromName(userId);
        const assistantState = env.ASSISTANT_STATE.get(assistantStateId);
        const tasksResponse = await assistantState.fetch(new Request('http://localhost/tasks'));
        const tasks = await tasksResponse.json();
        return {
            messages: historyData.messages || [],
            tasks: tasks || []
        };
    }
    catch (error) {
        console.error('Error fetching user context:', error);
        return { messages: [], tasks: [] };
    }
}
