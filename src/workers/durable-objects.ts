import { DurableObject } from 'cloudflare:workers';
import { Task, ConversationMessage, UserPreferences, AssistantContext } from '../types';

export class AssistantState extends DurableObject {
  private tasks: Map<string, Task> = new Map();
  private preferences: UserPreferences | null = null;
  private initialized = false;

  constructor(ctx: DurableObjectState, env: any) {
    super(ctx, env);
  }

  async initialize() {
    if (this.initialized) return;
    
    // Load existing data from storage
    const tasksData = await this.ctx.storage.get<Task[]>('tasks') || [];
    this.tasks = new Map(tasksData.map(task => [task.id, task]));
    
    this.preferences = await this.ctx.storage.get<UserPreferences>('preferences') || null;
    this.initialized = true;
  }

  async fetch(request: Request): Promise<Response> {
    await this.initialize();
    
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    try {
      switch (method) {
        case 'GET':
          return await this.handleGet(path);
        case 'POST':
          return await this.handlePost(path, request);
        case 'PUT':
          return await this.handlePut(path, request);
        case 'DELETE':
          return await this.handleDelete(path);
        default:
          return new Response('Method not allowed', { status: 405 });
      }
    } catch (error) {
      console.error('AssistantState error:', error);
      return new Response('Internal server error', { status: 500 });
    }
  }

  private async handleGet(path: string): Promise<Response> {
    switch (path) {
      case '/tasks':
        return Response.json(Array.from(this.tasks.values()));
      
      case '/preferences':
        return Response.json(this.preferences);
      
      case '/context':
        return Response.json({
          tasks: Array.from(this.tasks.values()),
          preferences: this.preferences
        });
      
      default:
        if (path.startsWith('/tasks/')) {
          const taskId = path.split('/')[2];
          const task = this.tasks.get(taskId);
          return task ? Response.json(task) : new Response('Task not found', { status: 404 });
        }
        return new Response('Not found', { status: 404 });
    }
  }

  private async handlePost(path: string, request: Request): Promise<Response> {
    const data = await request.json() as any;
    
    switch (path) {
      case '/tasks':
        return await this.createTask(data);
      
      case '/preferences':
        return await this.updatePreferences(data);
      
      default:
        return new Response('Not found', { status: 404 });
    }
  }

  private async handlePut(path: string, request: Request): Promise<Response> {
    const data = await request.json() as any;
    
    if (path.startsWith('/tasks/')) {
      const taskId = path.split('/')[2];
      return await this.updateTask(taskId, data);
    }
    
    return new Response('Not found', { status: 404 });
  }

  private async handleDelete(path: string): Promise<Response> {
    if (path.startsWith('/tasks/')) {
      const taskId = path.split('/')[2];
      return await this.deleteTask(taskId);
    }
    
    return new Response('Not found', { status: 404 });
  }

  private async createTask(taskData: Partial<Task>): Promise<Response> {
    const task: Task = {
      id: crypto.randomUUID(),
      title: taskData.title || 'Untitled Task',
      description: taskData.description || '',
      priority: taskData.priority || 'medium',
      status: taskData.status || 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
      dueDate: taskData.dueDate ? new Date(taskData.dueDate) : undefined
    };

    this.tasks.set(task.id, task);
    await this.saveToStorage();
    
    return Response.json(task, { status: 201 });
  }

  private async updateTask(taskId: string, updates: Partial<Task>): Promise<Response> {
    const existingTask = this.tasks.get(taskId);
    if (!existingTask) {
      return new Response('Task not found', { status: 404 });
    }

    const updatedTask: Task = {
      ...existingTask,
      ...updates,
      id: taskId, // Ensure ID doesn't change
      updatedAt: new Date()
    };

    this.tasks.set(taskId, updatedTask);
    await this.saveToStorage();
    
    return Response.json(updatedTask);
  }

  private async deleteTask(taskId: string): Promise<Response> {
    if (!this.tasks.has(taskId)) {
      return new Response('Task not found', { status: 404 });
    }

    this.tasks.delete(taskId);
    await this.saveToStorage();
    
    return new Response('Task deleted', { status: 200 });
  }

  private async updatePreferences(preferences: UserPreferences): Promise<Response> {
    this.preferences = preferences;
    await this.ctx.storage.put('preferences', preferences);
    
    return Response.json(preferences);
  }

  private async saveToStorage(): Promise<void> {
    const tasksArray = Array.from(this.tasks.values());
    await this.ctx.storage.put('tasks', tasksArray);
  }
}

export class ConversationHistory extends DurableObject {
  private messages: ConversationMessage[] = [];
  private initialized = false;

  constructor(ctx: DurableObjectState, env: any) {
    super(ctx, env);
  }

  async initialize() {
    if (this.initialized) return;
    
    this.messages = await this.ctx.storage.get<ConversationMessage[]>('messages') || [];
    this.initialized = true;
  }

  async fetch(request: Request): Promise<Response> {
    await this.initialize();
    
    const url = new URL(request.url);
    const method = request.method;

    try {
      switch (method) {
        case 'GET':
          return await this.getMessages(url);
        case 'POST':
          return await this.addMessage(request);
        case 'DELETE':
          return await this.clearHistory();
        default:
          return new Response('Method not allowed', { status: 405 });
      }
    } catch (error) {
      console.error('ConversationHistory error:', error);
      return new Response('Internal server error', { status: 500 });
    }
  }

  private async getMessages(url: URL): Promise<Response> {
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');
    
    const paginatedMessages = this.messages
      .slice(-limit - offset, this.messages.length - offset)
      .reverse(); // Most recent first
    
    return Response.json({
      messages: paginatedMessages,
      total: this.messages.length
    });
  }

  private async addMessage(request: Request): Promise<Response> {
    const messageData = await request.json() as any;
    
    const message: ConversationMessage = {
      id: crypto.randomUUID(),
      role: messageData.role,
      content: messageData.content,
      timestamp: new Date(),
      taskId: messageData.taskId
    };

    this.messages.push(message);
    
    // Keep only last 1000 messages to prevent unlimited growth
    if (this.messages.length > 1000) {
      this.messages = this.messages.slice(-1000);
    }
    
    await this.saveToStorage();
    
    return Response.json(message, { status: 201 });
  }

  private async clearHistory(): Promise<Response> {
    this.messages = [];
    await this.saveToStorage();
    
    return new Response('Conversation history cleared', { status: 200 });
  }

  private async saveToStorage(): Promise<void> {
    await this.ctx.storage.put('messages', this.messages);
  }
}