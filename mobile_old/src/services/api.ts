import axios, { AxiosInstance, AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, STORAGE_KEYS, APP_CONFIG } from '../utils/constants';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: APP_CONFIG.TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.api.interceptors.request.use(
      async (config) => {
        const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
            if (refreshToken) {
              const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
                refreshToken,
              });
              await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.accessToken);
              originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
              return this.api(originalRequest);
            }
          } catch (refreshError) {
            // Redirect to login
            await AsyncStorage.multiRemove([
              STORAGE_KEYS.ACCESS_TOKEN,
              STORAGE_KEYS.REFRESH_TOKEN,
            ]);
            // Navigation will be handled by auth context
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      },
    );
  }

  // Chat endpoints
  async getChats() {
    const { data } = await this.api.get('/chats');
    return data;
  }

  async getChat(chatId: string) {
    const { data } = await this.api.get(`/chats/${chatId}`);
    return data;
  }

  async createChat(chatData: { name: string; type: 'direct' | 'group'; userIds?: string[] }) {
    const { data } = await this.api.post('/chats', chatData);
    return data;
  }

  async getMessages(chatId: string) {
    const { data } = await this.api.get(`/chats/${chatId}/messages`);
    return data;
  }

  async sendMessage(chatId: string, text: string) {
    const { data } = await this.api.post(`/chats/${chatId}/messages`, { text });
    return data;
  }

  async markAsRead(chatId: string) {
    const { data } = await this.api.put(`/chats/${chatId}/read`);
    return data;
  }

  // Event endpoints
  async getEvents(params?: { category?: string; location?: string }) {
    const { data } = await this.api.get('/events', { params });
    return data;
  }

  async getEvent(eventId: string) {
    const { data } = await this.api.get(`/events/${eventId}`);
    return data;
  }

  async createEvent(eventData: {
    title: string;
    description?: string;
    location?: string;
    locationName?: string;
    placeId?: string;
    latitude?: number;
    longitude?: number;
    formattedAddress?: string;
    time: string;
    category: string;
    image?: string;
    duration?: string;
    minRating?: number;
  }) {
    const { data } = await this.api.post('/events', eventData);
    return data;
  }

  async updateEvent(eventId: string, eventData: Partial<typeof eventData>) {
    const { data } = await this.api.put(`/events/${eventId}`, eventData);
    return data;
  }

  async deleteEvent(eventId: string) {
    const { data } = await this.api.delete(`/events/${eventId}`);
    return data;
  }

  async joinEvent(eventId: string) {
    const { data } = await this.api.post(`/events/${eventId}/join`);
    return data;
  }

  async leaveEvent(eventId: string) {
    const { data } = await this.api.delete(`/events/${eventId}/join`);
    return data;
  }

  async getNearbyEvents(latitude: number, longitude: number, radius?: number) {
    const { data } = await this.api.get('/events/nearby', {
      params: { latitude, longitude, radius },
    });
    return data;
  }

  // User endpoints
  async getUser(userId: string) {
    const { data } = await this.api.get(`/users/${userId}`);
    return data;
  }

  async updateProfile(userId: string, profileData: {
    name?: string;
    bio?: string;
    profession?: string;
    age?: number;
    interests?: Record<string, number>;
  }) {
    const { data } = await this.api.put(`/users/${userId}`, profileData);
    return data;
  }

  async uploadAvatar(userId: string, imageUri: string) {
    const formData = new FormData();
    formData.append('avatar', {
      uri: imageUri,
      type: 'image/jpeg',
      name: 'avatar.jpg',
    } as any);

    const { data } = await this.api.post(`/users/${userId}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }

  async uploadEventImage(eventId: string, imageUri: string) {
    const formData = new FormData();
    formData.append('image', {
      uri: imageUri,
      type: 'image/jpeg',
      name: 'event-cover.jpg',
    } as any);

    const { data } = await this.api.post(`/events/${eventId}/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }

  async searchUsers(query: string) {
    const { data } = await this.api.get('/users/search', { params: { q: query } });
    return data;
  }

  async getMyConnections() {
    const { data } = await this.api.get('/users/connections/me');
    return data;
  }

  async getPendingConnectionRequests() {
    const { data } = await this.api.get('/users/connections/pending');
    return data;
  }

  async sendConnectionRequest(userId: string) {
    const { data } = await this.api.post(`/users/${userId}/connect`);
    return data;
  }

  async acceptConnectionRequest(connectionId: string) {
    const { data } = await this.api.put(`/users/connections/${connectionId}/accept`);
    return data;
  }

  async declineConnectionRequest(connectionId: string) {
    const { data } = await this.api.put(`/users/connections/${connectionId}/decline`);
    return data;
  }

  async getConnectionStatus(userId: string): Promise<{ status: string | null; connectionId: string | null; isRequester: boolean }> {
    const { data } = await this.api.get(`/users/${userId}/connection-status`);
    return data ?? { status: null, connectionId: null, isRequester: false };
  }

  // Notification endpoints
  async getNotifications() {
    const { data } = await this.api.get('/notifications');
    return data;
  }

  async getUnreadNotificationCount(): Promise<number> {
    const { data } = await this.api.get('/notifications/unread-count');
    return data?.count ?? 0;
  }

  async markNotificationRead(id: string) {
    const { data } = await this.api.patch(`/notifications/${id}/read`);
    return data;
  }

  async markAllNotificationsRead() {
    const { data } = await this.api.patch('/notifications/read-all');
    return data;
  }

  // Visit endpoints
  async checkIn(visitData: {
    placeName: string;
    placeId?: string;
    formattedAddress?: string;
    placeTypes?: string[];
    category?: string;
    latitude: number;
    longitude: number;
  }) {
    const { data } = await this.api.post('/visits/checkin', visitData);
    return data;
  }

  async checkOut(visitId: string) {
    const { data } = await this.api.post(`/visits/${visitId}/checkout`);
    return data;
  }

  async getNearbyVisits(latitude: number, longitude: number, radius?: number) {
    const { data } = await this.api.get('/visits/nearby', {
      params: { latitude, longitude, radius },
    });
    return data;
  }

  async getVisitAttendees(visitId: string) {
    const { data } = await this.api.get(`/visits/${visitId}/attendees`);
    return data;
  }

  // Group/Post endpoints
  async getGroupPosts(groupId: string) {
    const { data } = await this.api.get(`/groups/${groupId}/posts`);
    return data;
  }

  async createPost(groupId: string, content: string) {
    const { data } = await this.api.post(`/groups/${groupId}/posts`, { content });
    return data;
  }

  async toggleLikePost(groupId: string, postId: string) {
    const { data } = await this.api.post(`/groups/${groupId}/posts/${postId}/like`);
    return data;
  }

  // ─── Interest Groups (proximity-based) ──────────────────────────────────

  async getInterestGroups() {
    const { data } = await this.api.get('/interest-groups');
    return data;
  }

  async getInterestGroupMembers(slug: string, latitude: number, longitude: number) {
    const { data } = await this.api.get(`/interest-groups/${slug}/members`, {
      params: { latitude, longitude },
    });
    return data;
  }

  async getInterestGroupPosts(slug: string) {
    const { data } = await this.api.get(`/interest-groups/${slug}/posts`);
    return data;
  }

  async createInterestGroupPost(
    slug: string,
    content: string,
    latitude: number,
    longitude: number,
  ) {
    const { data } = await this.api.post(`/interest-groups/${slug}/posts`, {
      content,
      latitude,
      longitude,
    });
    return data;
  }

  async likeInterestGroupPost(slug: string, postId: string) {
    const { data } = await this.api.post(`/interest-groups/${slug}/posts/${postId}/like`);
    return data;
  }

  async updateLocation(latitude: number, longitude: number) {
    const { data } = await this.api.put('/users/location', { latitude, longitude });
    return data;
  }

  async updateSubscriptionTier(tier: 'free' | 'premium') {
    const { data } = await this.api.put('/users/subscription-tier', { tier });
    return data;
  }

  // Expose the axios instance for custom requests
  get axiosInstance() {
    return this.api;
  }
}

export const apiService = new ApiService();

