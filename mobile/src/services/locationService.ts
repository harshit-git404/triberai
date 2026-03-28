import Geolocation from '@react-native-community/geolocation';
import { Platform, PermissionsAndroid } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, API_BASE_URL } from '../utils/constants';

export interface Location {
  latitude: number;
  longitude: number;
}

/** Haversine distance in km between two GPS points */
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

class LocationService {
  private watchId: number | null = null;
  private lastPushedLocation: Location | null = null;

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'SocialAI needs access to your location to show nearby events and people.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn('Permission request error:', err);
        return false;
      }
    }
    // iOS permissions are handled in Info.plist
    // You'll need to add NSLocationWhenInUseUsageDescription
    return true;
  }

  async getCurrentLocation(): Promise<Location> {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          reject(new Error(`Location error: ${error.message}`));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        },
      );
    });
  }

  watchPosition(
    callback: (location: Location) => void,
    errorCallback?: (error: any) => void,
  ): number {
    this.watchId = Geolocation.watchPosition(
      (position) => {
        const location: Location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        callback(location);
        this.maybePushToServer(location);
      },
      (error) => {
        if (errorCallback) {
          errorCallback(error);
        } else {
          console.error('Location watch error:', error);
        }
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 10, // Update every 10 meters
        interval: 5000, // Update every 5 seconds
      },
    );

    return this.watchId;
  }

  /**
   * Push the new location to the backend if the user has moved > 1 km
   * from the last pushed location, signalling an interest-group member refresh.
   */
  private async maybePushToServer(location: Location): Promise<void> {
    if (this.lastPushedLocation) {
      const dist = haversineKm(
        this.lastPushedLocation.latitude,
        this.lastPushedLocation.longitude,
        location.latitude,
        location.longitude,
      );
      if (dist < 1) return; // less than 1 km — skip
    }

    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      if (!token) return;
      await fetch(`${API_BASE_URL}/users/location`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          latitude: location.latitude,
          longitude: location.longitude,
        }),
      });
      this.lastPushedLocation = location;
    } catch (err) {
      // Non-critical — silently ignore network errors
      console.warn('Failed to push location to server:', err);
    }
  }

  stopWatching(): void {
    if (this.watchId !== null) {
      Geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  async checkLocationEnabled(): Promise<boolean> {
    // This is a basic check - actual implementation may vary
    try {
      await this.getCurrentLocation();
      return true;
    } catch {
      return false;
    }
  }
}

export const locationService = new LocationService();







