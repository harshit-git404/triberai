import apiClient from '../../../services/api/client';

export type RecentVisit = {
  id: string;
  placeName: string;
  formattedAddress?: string | null;
  checkInTime: string;
  checkOutTime?: string | null;
  createdAt?: string;
};

export async function getRecentVisits() {
  const response = await apiClient.get<RecentVisit[]>('/visits/recent');
  return response.data;
}
