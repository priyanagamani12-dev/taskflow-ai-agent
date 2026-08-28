export interface Task {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high';
  due_date: string;
  status: 'pending' | 'in_progress' | 'completed';
  created_at?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
  toolExecutions?: {
    tool: string;
    args: Record<string, any>;
    result: string;
  }[];
}

export interface SystemHealth {
  status: string;
  version: string;
  agent: string;
  model: string;
  firestore: boolean;
  tasks_count: number;
}
