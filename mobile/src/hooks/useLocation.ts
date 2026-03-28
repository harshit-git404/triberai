import { useState, useEffect, useCallback } from 'react';
import { locationService, Location } from '../services/locationService';

export const useLocation = () => {
  const [location, setLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [watching, setWatching] = useState(false);

  useEffect(() => {
    loadLocation();
    return () => {
      if (watching) {
        locationService.stopWatching();
      }
    };
  }, []);

  const loadLocation = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const hasPermission = await locationService.requestPermissions();
      if (!hasPermission) {
        setError('Location permission denied');
        return;
      }

      const currentLocation = await locationService.getCurrentLocation();
      setLocation(currentLocation);
    } catch (err: any) {
      setError(err.message || 'Failed to get location');
    } finally {
      setLoading(false);
    }
  }, []);

  const startWatching = useCallback(() => {
    if (watching) return;

    const watchId = locationService.watchPosition(
      (newLocation) => {
        setLocation(newLocation);
      },
      (err) => {
        setError(err.message || 'Location watch error');
      },
    );

    setWatching(true);
    return watchId;
  }, [watching]);

  const stopWatching = useCallback(() => {
    locationService.stopWatching();
    setWatching(false);
  }, []);

  return {
    location,
    loading,
    error,
    watching,
    refresh: loadLocation,
    startWatching,
    stopWatching,
  };
};







