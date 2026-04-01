import { apiClient } from '../../../services/api/client';

export type CreateEventInput = {
  title: string;
  description: string;
  date: Date | null;
  time: Date | null;
  location: string;
};

export type EventResponse = {
  id: string;
  title: string;
  description?: string | null;
  locationName?: string;
  formattedAddress?: string | null;
  startTime: string;
  durationMinutes?: number | null;
  category?: string;
  imageUrl?: string | null;
  host?: {
    name?: string;
  };
  attendees?: Array<{
    id?: string;
    userId?: string;
  }>;
  createdAt?: string;
};

export async function createEvent(
  data: CreateEventInput,
): Promise<EventResponse> {
  if (!data.date || !data.time) {
    throw new Error('Date and time are required');
  }

  const eventTime = new Date(data.date);
  eventTime.setHours(data.time.getHours(), data.time.getMinutes(), 0, 0);

  const response = await apiClient.post<EventResponse>('/events', {
    title: data.title,
    description: data.description,
    locationName: data.location,
    time: eventTime.toISOString(),
    duration: '1 hour',
    category: 'General',
  });

  return response.data;
}

export async function getEvents(): Promise<EventResponse[]> {
  const response = await apiClient.get<EventResponse[]>('/events');
  return response.data;
}

export async function getEventById(id: string): Promise<EventResponse> {
  const response = await apiClient.get<EventResponse>(`/events/${id}`);
  return response.data;
}
