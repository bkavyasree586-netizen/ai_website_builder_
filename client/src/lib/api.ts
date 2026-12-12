import api from './axios';
import type { Message, Project, Version } from '../types';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  credits: number;
  totalCreations: number;
}

interface RawMessage {
  id?: string;
  _id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
  createdAt?: string;
  projectId?: string;
}

interface RawVersion {
  id?: string;
  _id?: string;
  code: string;
  description?: string;
  timestamp?: string;
  createdAt?: string;
  projectId?: string;
}

interface RawProject {
  id?: string;
  _id?: string;
  name?: string;
  initialPrompt?: string;
  initial_prompt?: string;
  currentCode?: string;
  current_code?: string;
  currentVersionIndex?: string;
  current_version_index?: string;
  isPublished?: boolean;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
  conversations?: RawMessage[];
  conversation?: RawMessage[];
  versions?: RawVersion[];
  user?: { id?: string; _id?: string; name: string; email?: string };
}

function normalizeMessage(raw: RawMessage): Message {
  return {
    id: String(raw.id ?? raw._id ?? ''),
    role: raw.role === 'user' ? 'user' : 'assistant',
    content: raw.content,
    timestamp: raw.timestamp ?? raw.createdAt ?? new Date().toISOString(),
    projectId: raw.projectId ? String(raw.projectId) : undefined,
  };
}

function normalizeVersion(raw: RawVersion): Version {
  return {
    id: String(raw.id ?? raw._id ?? ''),
    code: raw.code ?? '',
    description: raw.description,
    timestamp: raw.timestamp ?? raw.createdAt ?? new Date().toISOString(),
    projectId: raw.projectId ? String(raw.projectId) : undefined,
  };
}

export function normalizeProject(raw: RawProject): Project {
  const rawConversation = raw.conversations ?? raw.conversation ?? [];
  const rawVersions = raw.versions ?? [];

  return {
    id: String(raw.id ?? raw._id ?? ''),
    name: raw.name ?? 'Untitled Project',
    initial_prompt: raw.initial_prompt ?? raw.initialPrompt ?? '',
    current_code: raw.current_code ?? raw.currentCode ?? '',
    current_version_index:
      raw.current_version_index ?? raw.currentVersionIndex ?? '',
    isPublished: Boolean(raw.isPublished),
    userId: raw.userId ? String(raw.userId) : undefined,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    conversation: rawConversation.map(normalizeMessage),
    versions: rawVersions.map(normalizeVersion),
    user: raw.user
      ? {
          id: String(raw.user.id ?? raw.user._id ?? ''),
          name: raw.user.name,
          email: raw.user.email,
        }
      : undefined,
  };
}

// User endpoints
export async function getUserProfile(): Promise<UserProfile> {
  const { data } = await api.get<{
    user: {
      _id?: string;
      id?: string;
      name: string;
      email: string;
      credits: number;
      totalCreations: number;
    };
  }>('/api/user/profile');

  return {
    id: String(data.user.id ?? data.user._id ?? ''),
    name: data.user.name,
    email: data.user.email,
    credits: data.user.credits ?? 0,
    totalCreations: data.user.totalCreations ?? 0,
  };
}

export async function getUserProjects(): Promise<Project[]> {
  const { data } = await api.get<{ projects: RawProject[] }>('/api/user/projects');
  return (data.projects ?? []).map(normalizeProject);
}

export async function createCheckoutSession(payload: {
  planId: string;
}): Promise<string> {
  const { data } = await api.post<{ url: string }>('/api/user/checkout', payload);
  if (!data.url) {
    throw new Error('Checkout URL was not returned by the server.');
  }
  return data.url;
}

// Project endpoints (protected)
export async function createProject(
  prompt: string
): Promise<{ projectId: string; project: Project; message: string }> {
  const { data } = await api.post<{
    message: string;
    projectId: string;
    project: RawProject;
  }>('/api/project/create', { prompt });

  const project = normalizeProject(data.project);
  return {
    message: data.message,
    projectId: String(data.projectId ?? project.id),
    project,
  };
}

export async function getProject(projectId: string): Promise<Project> {
  const { data } = await api.get<{ project: RawProject }>(`/api/project/${projectId}`);
  return normalizeProject(data.project);
}

export async function reviseProject(
  projectId: string,
  message: string
): Promise<{ message: string; project: Project }> {
  const { data } = await api.post<{ message: string; project: RawProject }>(
    `/api/project/revision/${projectId}`,
    { message }
  );
  return {
    message: data.message,
    project: normalizeProject(data.project),
  };
}

export async function saveProjectCode(
  projectId: string,
  code: string
): Promise<{ message: string; version: Version }> {
  const { data } = await api.put<{ message: string; version: RawVersion }>(
    `/api/project/save/${projectId}`,
    { code }
  );
  return { message: data.message, version: normalizeVersion(data.version) };
}

export async function rollbackProjectVersion(
  projectId: string,
  versionId: string
): Promise<{ message: string; project: Project }> {
  const { data } = await api.post<{ message: string; project: RawProject }>(
    `/api/project/rollback/${projectId}/${versionId}`
  );
  return {
    message: data.message,
    project: normalizeProject(data.project),
  };
}

export async function togglePublishProject(
  projectId: string
): Promise<{ message: string; isPublished: boolean }> {
  const { data } = await api.patch<{ message: string; isPublished: boolean }>(
    `/api/project/publish-toggle/${projectId}`
  );
  return data;
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<string> {
  const { data } = await api.patch<{ message: string }>('/api/user/password', payload);
  return data.message;
}

export async function deleteUserAccount(password: string): Promise<string> {
  const { data } = await api.delete<{ message: string }>('/api/user/account', {
    data: { password },
  });
  return data.message;
}

export async function deleteProjectById(projectId: string): Promise<string> {
  const { data } = await api.delete<{ message: string }>(`/api/project/${projectId}`);
  return data.message;
}

// Project endpoints (public)
export async function getPublishedProjects(): Promise<Project[]> {
  const { data } = await api.get<{ projects: RawProject[] }>('/api/project/published/all');
  return (data.projects ?? []).map(normalizeProject);
}

export async function getPublishedProjectCode(projectId: string): Promise<string> {
  const { data } = await api.get<{ code: string }>(`/api/project/published/${projectId}`);
  return data.code ?? '';
}
