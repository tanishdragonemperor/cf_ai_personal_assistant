import { AIService } from './ai-service';
import { AssistantState, ConversationHistory } from './durable-objects';
import { TaskWorkflow } from '../workflows/task-workflow';
import { ConversationMessage, Task, AssistantContext } from '../types';

export { AssistantState, ConversationHistory, TaskWorkflow };

interface Env {
  AI: Ai;
  ASSISTANT_STATE: DurableObjectNamespace<AssistantState>;
  CONVERSATION_HISTORY: DurableObjectNamespace<ConversationHistory>;
  TASK_WORKFLOW: Workflow;
  DB: D1Database;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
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
    } catch (error) {
      console.error('Worker error:', error);
      return new Response('Internal Server Error', { 
        status: 500,
        headers: corsHeaders
      });
    }
  },
};

async function handleRequest(request: Request, env: Env): Promise<Response> {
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

async function handleApiRequest(
  request: Request, 
  env: Env, 
  userId: string, 
  conversationId: string
): Promise<Response> {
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

async function handleChatRequest(
  request: Request,
  env: Env,
  userId: string,
  conversationId: string
): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { message } = await request.json() as any;
  
  if (!message) {
    return new Response('Message is required', { status: 400 });
  }

  try {
    console.log('Processing message:', message);
    console.log('User ID:', userId);
    console.log('Conversation ID:', conversationId);
    
    // Process message with AI
    const aiService = new AIService(env.AI);
    const context = await getUserContext(env, userId, conversationId);
    const response = await aiService.processMessage(message, context.messages, context.tasks);
    
    console.log('AI response:', response);
    
    // Save conversation history
    const historyId = env.CONVERSATION_HISTORY.idFromName(conversationId);
    const history = env.CONVERSATION_HISTORY.get(historyId);
    await history.fetch(new Request('http://localhost/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'user',
        content: message,
        timestamp: new Date().toISOString()
      })
    }));
    
    await history.fetch(new Request('http://localhost/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'assistant',
        content: response.message,
        timestamp: new Date().toISOString()
      })
    }));
    
    return Response.json(response);
  } catch (error) {
    console.error('Chat processing error:', error);
    
    return Response.json({
      message: "I'm having trouble processing your request right now. Please try again.",
      tasks: [],
      followUp: "Is there anything else I can help you with?"
    });
  }
}

async function handleTasksRequest(
  request: Request,
  env: Env,
  userId: string
): Promise<Response> {
  const assistantStateId = env.ASSISTANT_STATE.idFromName(userId);
  const assistantState = env.ASSISTANT_STATE.get(assistantStateId);
  
  // Forward request to Durable Object
  return await assistantState.fetch(request);
}

async function handleHistoryRequest(
  request: Request,
  env: Env,
  conversationId: string
): Promise<Response> {
  const historyId = env.CONVERSATION_HISTORY.idFromName(conversationId);
  const history = env.CONVERSATION_HISTORY.get(historyId);
  
  // Forward request to Durable Object
  return await history.fetch(request);
}

async function handlePreferencesRequest(
  request: Request,
  env: Env,
  userId: string
): Promise<Response> {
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

async function handleStaticRequest(request: Request): Promise<Response> {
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

async function getUserContext(
  env: Env,
  userId: string,
  conversationId: string
): Promise<{ messages: ConversationMessage[], tasks: Task[] }> {
  try {
    // Get conversation history
    const historyId = env.CONVERSATION_HISTORY.idFromName(conversationId);
    const history = env.CONVERSATION_HISTORY.get(historyId);
    const historyResponse = await history.fetch(new Request('http://localhost/'));
    const historyData = await historyResponse.json() as any;
    
    // Get user tasks
    const assistantStateId = env.ASSISTANT_STATE.idFromName(userId);
    const assistantState = env.ASSISTANT_STATE.get(assistantStateId);
    const tasksResponse = await assistantState.fetch(new Request('http://localhost/tasks'));
    const tasks = await tasksResponse.json() as Task[];
    
    return {
      messages: historyData.messages || [],
      tasks: tasks || []
    };
  } catch (error) {
    console.error('Error fetching user context:', error);
    return { messages: [], tasks: [] };
  }
}