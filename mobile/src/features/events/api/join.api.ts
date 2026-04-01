import { apiClient } from '../../../services/api/client';

export type JoinEventResponse = {
  id: string;
  eventId: string;
  userId: string;
  status: string;
  createdAt: string;
};

export async function joinEvent(eventId: string): Promise<JoinEventResponse> {
  const response = await apiClient.post<JoinEventResponse>(`/events/${eventId}/join`);
  return response.data;
}

export async function leaveEvent(eventId: string): Promise<void> {
  await apiClient.delete(`/events/${eventId}/join`);
}
