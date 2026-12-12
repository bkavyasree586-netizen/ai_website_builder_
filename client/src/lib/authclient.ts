import api, { storeAuthToken } from './axios';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  credits: number;
  totalCreations: number;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/api/auth/register', payload);
  storeAuthToken(data.token);
  return data;
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/api/auth/login', payload);
  storeAuthToken(data.token);
  return data;
}
