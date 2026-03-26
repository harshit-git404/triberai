import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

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

@Injectable()
export class MapsService {
  private readonly logger = new Logger(MapsService.name);
  private readonly apiKey: string;
  private readonly axiosInstance: AxiosInstance;
  private readonly baseUrl = 'https://maps.googleapis.com/maps/api';

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GOOGLE_MAPS_API_KEY');
    if (!this.apiKey) {
      this.logger.warn('GOOGLE_MAPS_API_KEY not configured');
    }

    this.axiosInstance = axios.create({
      timeout: 10000,
    });
  }

  /**
   * Search for places using text query
   */
  async searchPlaces(
    query: string,
    location?: { lat: number; lng: number },
    radius?: number,
  ): Promise<Place[]> {
    if (!this.apiKey) {
      throw new BadRequestException('Google Maps API key not configured');
    }

    try {
      const params: any = {
        query,
        key: this.apiKey,
      };

      if (location) {
        params.location = `${location.lat},${location.lng}`;
        params.radius = radius || 5000; // Default 5km radius
      }

      const response = await this.axiosInstance.get(
        `${this.baseUrl}/place/textsearch/json`,
        { params },
      );

      if (response.data.status !== 'OK' && response.data.status !== 'ZERO_RESULTS') {
        this.logger.error(`Places API error: ${response.data.status}`);
        throw new BadRequestException(`Places API error: ${response.data.status}`);
      }

      return this.mapPlacesResponse(response.data.results || []);
    } catch (error) {
      this.logger.error('Error searching places:', error);
      throw new BadRequestException('Failed to search places');
    }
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
    if (!this.apiKey) {
      throw new BadRequestException('Google Maps API key not configured');
    }

    try {
      const params: any = {
        location: `${lat},${lng}`,
        radius,
        key: this.apiKey,
      };

      if (type) {
        params.type = type; // e.g., restaurant, cafe, bar, etc.
      }

      const response = await this.axiosInstance.get(
        `${this.baseUrl}/place/nearbysearch/json`,
        { params },
      );

      if (response.data.status !== 'OK' && response.data.status !== 'ZERO_RESULTS') {
        this.logger.error(`Nearby Search API error: ${response.data.status}`);
        throw new BadRequestException(`Nearby Search API error: ${response.data.status}`);
      }

      return this.mapPlacesResponse(response.data.results || []);
    } catch (error) {
      this.logger.error('Error finding nearby places:', error);
      throw new BadRequestException('Failed to find nearby places');
    }
  }

  /**
   * Get detailed information about a place
   */
  async getPlaceDetails(placeId: string): Promise<Place> {
    if (!this.apiKey) {
      throw new BadRequestException('Google Maps API key not configured');
    }

    try {
      const params = {
        place_id: placeId,
        fields: 'place_id,name,formatted_address,geometry,types,rating,photos,formatted_phone_number,website,opening_hours',
        key: this.apiKey,
      };

      const response = await this.axiosInstance.get(
        `${this.baseUrl}/place/details/json`,
        { params },
      );

      if (response.data.status !== 'OK') {
        this.logger.error(`Place Details API error: ${response.data.status}`);
        throw new BadRequestException(`Place Details API error: ${response.data.status}`);
      }

      return this.mapPlaceDetailsResponse(response.data.result);
    } catch (error) {
      this.logger.error('Error getting place details:', error);
      throw new BadRequestException('Failed to get place details');
    }
  }

  /**
   * Geocode an address to coordinates
   */
  async geocodeAddress(address: string): Promise<GeocodeResult | null> {
    if (!this.apiKey) {
      return null;
    }

    try {
      const params = {
        address,
        key: this.apiKey,
      };

      const response = await this.axiosInstance.get(
        `${this.baseUrl}/geocode/json`,
        { params },
      );

      if (response.data.status !== 'OK') {
        this.logger.warn(`Geocoding API error: ${response.data.status}`);
        return null;
      }

      if (response.data.results.length === 0) {
        return null;
      }

      const result = response.data.results[0];
      return {
        lat: result.geometry.location.lat,
        lng: result.geometry.location.lng,
        formattedAddress: result.formatted_address,
        placeId: result.place_id,
      };
    } catch (error) {
      this.logger.warn('Geocoding failed (non-critical):', error?.message ?? error);
      return null;
    }
  }

  /**
   * Reverse geocode coordinates to address
   */
  async reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResult | null> {
    if (!this.apiKey) {
      return null;
    }

    try {
      const params = {
        latlng: `${lat},${lng}`,
        key: this.apiKey,
      };

      const response = await this.axiosInstance.get(
        `${this.baseUrl}/geocode/json`,
        { params },
      );

      if (response.data.status !== 'OK') {
        this.logger.warn(`Reverse Geocoding API error: ${response.data.status}`);
        return null;
      }

      if (response.data.results.length === 0) {
        return null;
      }

      const result = response.data.results[0];
      return {
        formattedAddress: result.formatted_address,
        placeId: result.place_id,
        location: { lat, lng },
      };
    } catch (error) {
      this.logger.warn('Reverse geocoding failed (non-critical):', error?.message ?? error);
      return null;
    }
  }

  /**
   * Get photo URL from photo reference
   */
  getPhotoUrl(photoReference: string, maxWidth: number = 400): string {
    if (!this.apiKey) {
      return '';
    }
    return `${this.baseUrl}/place/photo?maxwidth=${maxWidth}&photoreference=${photoReference}&key=${this.apiKey}`;
  }

  /**
   * Map Places API response to Place interface
   */
  private mapPlacesResponse(results: any[]): Place[] {
    return results.map((result) => ({
      placeId: result.place_id,
      name: result.name,
      formattedAddress: result.formatted_address || result.vicinity,
      location: {
        lat: result.geometry.location.lat,
        lng: result.geometry.location.lng,
      },
      types: result.types,
      rating: result.rating,
      photos: result.photos
        ? result.photos.map((photo: any) => this.getPhotoUrl(photo.photo_reference))
        : undefined,
    }));
  }

  /**
   * Map Place Details API response to Place interface
   */
  private mapPlaceDetailsResponse(result: any): Place {
    return {
      placeId: result.place_id,
      name: result.name,
      formattedAddress: result.formatted_address,
      location: {
        lat: result.geometry.location.lat,
        lng: result.geometry.location.lng,
      },
      types: result.types,
      rating: result.rating,
      photos: result.photos
        ? result.photos.map((photo: any) => this.getPhotoUrl(photo.photo_reference))
        : undefined,
      phoneNumber: result.formatted_phone_number,
      website: result.website,
      openingHours: result.opening_hours
        ? {
            openNow: result.opening_hours.open_now,
            weekdayText: result.opening_hours.weekday_text,
          }
        : undefined,
    };
  }
}




