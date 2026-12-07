export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  projectId?: string;
  project_id?: string;
  timestamp: string;
}

export interface Version {
  id: string;
  code: string;
  description?: string;
  projectId?: string;
  project_id?: string;
  timestamp: string;
}

export interface Project {
  id: string;
  name: string;
  initialPrompt?: string;
  initial_prompt?: string;
  currentCode?: string;
  current_code?: string;
  currentVersionIndex?: string;
  current_version_index?: string;
  isPublished?: boolean;
  is_published?: boolean;
  userId?: string;
  user_id?: string;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  conversations?: Message[];
  versions?: Version[];
}
