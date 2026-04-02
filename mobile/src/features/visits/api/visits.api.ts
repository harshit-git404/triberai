import apiClient from '../../../services/api/client';

export type RecentVisit = {
  id: string;
  placeName: string;
  placeId?: string | null;
  formattedAddress?: string | null;
  checkInTime: string;
  checkOutTime?: string | null;
  createdAt?: string;
};

export type NearbyPerson = {
  id: string;
  name: string;
  avatar?: string | null;
  bio?: string | null;
  profession?: string | null;
  distanceMeters?: number;
};

export async function getRecentVisits() {
  const response = await apiClient.get<RecentVisit[]>('/visits/recent');
  return response.data;
}

export async function checkOutVisit(visitId: string) {
  const response = await apiClient.post<RecentVisit>(`/visits/${visitId}/checkout`);
  return response.data;
}

export async function getNearbyPeople(placeId: string) {
  const response = await apiClient.get<NearbyPerson[]>(`/visits/${placeId}/nearby`);
  return response.data;
}
