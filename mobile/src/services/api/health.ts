import { apiClient } from './client';

export type HealthResponse = {
  ok: boolean;
  db: {
    status: 'up' | 'down';
  };
  uptime: number;
  timestamp: string;
};

export async function getHealth() {
  const response = await apiClient.get<HealthResponse>('/health');
  return response.data;
}
