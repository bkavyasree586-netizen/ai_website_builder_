export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  projectId?: string;
}

export interface Version {
  id: string;
  code: string;
  description?: string;
  timestamp: string;
  projectId?: string;
}

export interface Project {
  id: string;
  name: string;
  initial_prompt: string;
  current_code?: string;
  current_version_index: string;
  isPublished: boolean;
  userId?: string;
  createdAt: string;
  updatedAt: string;
  conversation: Message[];
  versions: Version[];
  user?: { id: string; name: string; email?: string };
}