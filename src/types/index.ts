export interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
  dueDate?: Date;
}

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  taskId?: string;
}

export interface AssistantContext {
  userId: string;
  conversationId: string;
  currentTasks: Task[];
  preferences: UserPreferences;
}

export interface UserPreferences {
  timezone: string;
  workingHours: {
    start: string;
    end: string;
  };
  notifications: boolean;
}

export interface WorkflowEvent {
  type: 'create_task' | 'update_task' | 'process_message';
  data: any;
  userId: string;
  timestamp: Date;
}

export interface AIResponse {
  message: string;
  tasks?: Task[];
  followUp?: string;
}