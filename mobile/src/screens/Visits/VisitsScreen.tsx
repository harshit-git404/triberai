import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  Alert,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from '../../hooks/useLocation';
import { apiService } from '../../services/api';
import { formatTime, calculateDistance } from '../../utils/helpers';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { LocationPicker } from '../../components/LocationPicker';
import { Place } from '../../services/mapsService';

export const VisitsScreen: React.FC = ({ navigation }: any) => {
  const { location } = useLocation();
  const [refreshing, setRefreshing] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const queryClient = useQueryClient();

  const { data: nearbyVisits, isLoading, refetch } = useQuery({
    queryKey: ['visits', 'nearby', location?.latitude, location?.longitude],
    queryFn: () => {
      if (!location) return [];
      return apiService.getNearbyVisits(location.latitude, location.longitude, 1);
    },
    enabled: !!location,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleVisitPress = (visit: any) => {
    navigation.navigate('VisitDetail', { visitId: visit.id });
  };

  const checkInMutation = useMutation({
    mutationFn: (visitData: any) => apiService.checkIn(visitData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visits'] });
      Alert.alert('Success', 'Checked in successfully!');
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to check in');
    },
  });

  const handleLocationSelect = (place: Place) => {
    const visitData: any = {
      placeName: place.name,
      placeId: place.placeId,
      latitude: place.location.lat,
      longitude: place.location.lng,
      formattedAddress: place.formattedAddress,
      category: place.types?.[0] || 'general',
    };

    checkInMutation.mutate(visitData);
    setShowLocationPicker(false);
  };

  const handleCheckIn = () => {
    setShowLocationPicker(true);
  };

  const renderLiveVisit = () => {
    const liveVisit = nearbyVisits?.find((v: any) => !v.checkOutTime);
    if (!liveVisit) return null;

    return (
      <TouchableOpacity
        style={styles.liveCard}
        onPress={() => handleVisitPress(liveVisit)}
        activeOpacity={0.9}
      >
        <View style={styles.liveHeader}>
          <View style={styles.liveIndicator}>
            <View style={styles.pulseDot} />
            <Text style={styles.liveText}>LIVE NOW</Text>
          </View>
          <View style={styles.peopleCount}>
            <Text style={styles.peopleCountNumber}>
              {liveVisit.attendees?.length || 0}
            </Text>
            <Text style={styles.peopleCountLabel}>People</Text>
          </View>
        </View>
        <Text style={styles.placeName}>{liveVisit.placeName}</Text>
        <Text style={styles.placeDescription}>{liveVisit.category}</Text>
        <View style={styles.liveFooter}>
          <View style={styles.avatarsContainer}>
            {liveVisit.attendees?.slice(0, 3).map((attendee: any, index: number) => (
              <Image
                key={index}
                source={{ uri: attendee.avatar || 'https://picsum.photos/200' }}
                style={[styles.avatar, { marginLeft: index > 0 ? -8 : 0 }]}
              />
            ))}
          </View>
          <Text style={styles.joinText}>Join Discussion →</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderPastVisit = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.pastCard}
      onPress={() => handleVisitPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.pastIcon}>
        <Text style={styles.iconEmoji}>📍</Text>
      </View>
      <View style={styles.pastContent}>
        <Text style={styles.pastPlaceName}>{item.placeName}</Text>
        <Text style={styles.pastTime}>
          {formatTime(item.checkInTime)} • {item.attendees?.length || 0} people
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (isLoading && !nearbyVisits) {
    return <LoadingSpinner />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.checkInButtonContainer}>
        <TouchableOpacity
          style={styles.checkInButton}
          onPress={handleCheckIn}
          disabled={checkInMutation.isPending}
        >
          <Text style={styles.checkInButtonText}>
            {checkInMutation.isPending ? 'Checking in...' : 'Check In'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={nearbyVisits?.filter((v: any) => v.checkOutTime) || []}
        renderItem={renderPastVisit}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            {renderLiveVisit()}
            {nearbyVisits?.filter((v: any) => v.checkOutTime).length > 0 && (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent Visits</Text>
              </View>
            )}
          </>
        }
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No visits found</Text>
            <Text style={styles.emptySubtext}>
              Check in at a location to see who's nearby
            </Text>
          </View>
        }
      />

      <LocationPicker
        visible={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        onSelect={handleLocationSelect}
        initialLocation={location ? { lat: location.latitude, lng: location.longitude } : undefined}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  list: {
    padding: 16,
  },
  liveCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#dbeafe',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  liveHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pulseDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#2563eb',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563eb',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  peopleCount: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
  },
  peopleCountNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563eb',
  },
  peopleCountLabel: {
    fontSize: 8,
    color: '#2563eb',
    textTransform: 'uppercase',
  },
  placeName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  placeDescription: {
    fontSize: 14,
    color: '#6b7280',
  },
  liveFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  avatarsContainer: {
    flexDirection: 'row',
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fff',
  },
  joinText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  pastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  pastIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconEmoji: {
    fontSize: 20,
  },
  pastContent: {
    flex: 1,
  },
  pastPlaceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  pastTime: {
    fontSize: 12,
    color: '#6b7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#9ca3af',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  checkInButtonContainer: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  checkInButton: {
    backgroundColor: '#667eea',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  checkInButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});




