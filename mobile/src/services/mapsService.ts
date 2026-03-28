import axios, { AxiosInstance } from 'axios';
import { API_BASE_URL } from '../utils/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../utils/constants';

export interface Place {
  placeId: string;
  name: string;
  formattedAddress: string;
  location: {
    lat: number;
    lng: number;
  };
  types?: string[];
  rating?: number;
  photos?: string[];
  phoneNumber?: string;
  website?: string;
  openingHours?: {
    openNow: boolean;
    weekdayText?: string[];
  };
}

export interface GeocodeResult {
  lat: number;
  lng: number;
  formattedAddress: string;
  placeId?: string;
}

export interface ReverseGeocodeResult {
  formattedAddress: string;
  placeId?: string;
  location: {
    lat: number;
    lng: number;
  };
}

class MapsService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor to add auth token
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
  }

  /**
   * Search for places using text query
   */
  async searchPlaces(
    query: string,
    location?: { lat: number; lng: number },
    radius?: number,
  ): Promise<Place[]> {
    const params: any = { q: query };
    if (location) {
      params.lat = location.lat.toString();
      params.lng = location.lng.toString();
    }
    if (radius) {
      params.radius = radius.toString();
    }

    const { data } = await this.api.get('/maps/search', { params });
    return data;
  }

  /**
   * Find nearby places
   */
  async findNearbyPlaces(
    lat: number,
    lng: number,
    radius: number = 1000,
    type?: string,
  ): Promise<Place[]> {
    const params: any = {
      lat: lat.toString(),
      lng: lng.toString(),
      radius: radius.toString(),
    };
    if (type) {
      params.type = type;
    }

    const { data } = await this.api.get('/maps/nearby', { params });
    return data;
  }

  /**
   * Get detailed information about a place
   */
  async getPlaceDetails(placeId: string): Promise<Place> {
    const { data } = await this.api.get(`/maps/place/${placeId}`);
    return data;
  }

  /**
   * Geocode an address to coordinates
   */
  async geocodeAddress(address: string): Promise<GeocodeResult> {
    const { data } = await this.api.post('/maps/geocode', { address });
    return data;
  }

  /**
   * Reverse geocode coordinates to address
   */
  async reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResult> {
    const { data } = await this.api.post('/maps/reverse-geocode', {
      lat: lat.toString(),
      lng: lng.toString(),
    });
    return data;
  }
}

export const mapsService = new MapsService();




