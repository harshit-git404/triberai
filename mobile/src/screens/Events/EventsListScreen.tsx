import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import { apiService } from '../../services/api';
import { formatTime } from '../../utils/helpers';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export const EventsListScreen: React.FC = ({ navigation }: any) => {
  const [tab, setTab] = useState<'suggested' | 'upcoming' | 'past'>('suggested');
  const [refreshing, setRefreshing] = useState(false);

  const { data: events, isLoading, refetch } = useQuery({
    queryKey: ['events', tab],
    queryFn: () => apiService.getEvents(),
  });

  // Refetch whenever this screen comes into focus so newly created events appear
  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const now = new Date();
  const filteredEvents = events?.filter((event: any) => {
    const eventTime = new Date(event.startTime);
    if (tab === 'upcoming') return eventTime > now;
    if (tab === 'past') return eventTime <= now;
    return true; // suggested shows all
  }) || [];

  const handleEventPress = (event: any) => {
    navigation.navigate('EventDetail', { eventId: event.id });
  };

  const renderEvent = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.eventCard}
      onPress={() => handleEventPress(item)}
      activeOpacity={0.9}
    >
      <Image
        source={{ uri: item.imageUrl || 'https://picsum.photos/seed/' + item.id + '/800/400' }}
        style={styles.eventImage}
      />
      <View style={styles.eventContent}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
        <Text style={styles.eventTitle}>{item.title}</Text>
        <View style={styles.eventInfo}>
          <Text style={styles.eventTime}>
            🕒 {formatTime(item.startTime)}
            {item.durationMinutes && ` • ${item.durationMinutes} min`}
          </Text>
          <Text style={styles.eventLocation}>📍 {item.locationName || item.formattedAddress}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading && !events) {
    return <LoadingSpinner />;
  }

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'suggested' && styles.tabActive]}
          onPress={() => setTab('suggested')}
        >
          <Text
            style={[styles.tabText, tab === 'suggested' && styles.tabTextActive]}
          >
            Suggested
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'upcoming' && styles.tabActive]}
          onPress={() => setTab('upcoming')}
        >
          <Text
            style={[styles.tabText, tab === 'upcoming' && styles.tabTextActive]}
          >
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'past' && styles.tabActive]}
          onPress={() => setTab('past')}
        >
          <Text
            style={[styles.tabText, tab === 'past' && styles.tabTextActive]}
          >
            Past
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => navigation.navigate('CreateEvent')}
        >
          <Text style={styles.createButtonText}>+ Create</Text>
        </TouchableOpacity>
      </View>

      {/* Events List */}
      <FlatList
        data={filteredEvents}
        renderItem={renderEvent}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No events found</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    gap: 16,
  },
  tab: {
    paddingBottom: 8,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#111827',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#111827',
    fontWeight: '600',
  },
  createButton: {
    marginLeft: 'auto',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#dbeafe',
  },
  createButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  list: {
    padding: 16,
  },
  eventCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  eventImage: {
    width: '100%',
    height: 128,
    backgroundColor: '#e5e7eb',
  },
  eventContent: {
    padding: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1e40af',
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  eventInfo: {
    gap: 4,
  },
  eventTime: {
    fontSize: 14,
    color: '#6b7280',
  },
  eventLocation: {
    fontSize: 14,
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
    color: '#9ca3af',
  },
});







