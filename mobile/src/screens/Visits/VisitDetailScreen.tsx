import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

/** Best-guess mapping from a visit category to an interest group slug */
const categoryToSlug = (category?: string): string => {
  if (!category) return 'food';
  const c = category.toLowerCase();
  if (c.includes('cafe') || c.includes('coffee') || c.includes('restaurant') || c.includes('food') || c.includes('bar')) return 'food';
  if (c.includes('museum') || c.includes('gallery') || c.includes('art')) return 'art';
  if (c.includes('concert') || c.includes('music')) return 'music';
  if (c.includes('sport') || c.includes('gym') || c.includes('stadium')) return 'sports';
  if (c.includes('cinema') || c.includes('film') || c.includes('theater')) return 'film';
  if (c.includes('library') || c.includes('book')) return 'books';
  if (c.includes('tech') || c.includes('cowork')) return 'tech';
  if (c.includes('fitness') || c.includes('yoga')) return 'fitness';
  return 'food';
};

const GROUP_META: Record<string, { name: string; emoji: string }> = {
  tech: { name: 'Tech', emoji: '💻' },
  music: { name: 'Music', emoji: '🎵' },
  sports: { name: 'Sports', emoji: '⚽' },
  food: { name: 'Food', emoji: '🍜' },
  art: { name: 'Art', emoji: '🎨' },
  travel: { name: 'Travel', emoji: '✈️' },
  gaming: { name: 'Gaming', emoji: '🎮' },
  books: { name: 'Books', emoji: '📚' },
  fitness: { name: 'Fitness', emoji: '💪' },
  film: { name: 'Film', emoji: '🎬' },
};

export const VisitDetailScreen: React.FC = ({ route, navigation }: any) => {
  const { visitId } = route.params;

  const { data: visit, isLoading } = useQuery({
    queryKey: ['visit', visitId],
    queryFn: () => apiService.getVisitAttendees(visitId),
  });

  const { data: attendees } = useQuery({
    queryKey: ['visit', visitId, 'attendees'],
    queryFn: () => apiService.getVisitAttendees(visitId),
  });

  if (isLoading) {
    return <LoadingSpinner />;
  }

  const sortedAttendees = attendees?.sort((a: any, b: any) => 
    (a.distance || 999) - (b.distance || 999)
  ) || [];

  const visitCategory = (visit as any)?.[0]?.user?.category ?? (visit as any)?.category ?? undefined;
  const groupSlug = categoryToSlug(visitCategory);
  const groupMeta = GROUP_META[groupSlug] ?? { name: 'Food', emoji: '🍜' };

  const handleJoinDiscussion = () => {
    navigation.navigate('InterestGroupFeed', {
      slug: groupSlug,
      name: groupMeta.name,
      emoji: groupMeta.emoji,
    });
  };

  const renderAttendee = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.attendeeCard}
      onPress={() => {
        // Navigate to user profile
      }}
      activeOpacity={0.7}
    >
      <Image
        source={{ uri: item.avatar || 'https://picsum.photos/200' }}
        style={styles.attendeeAvatar}
      />
      <View style={styles.attendeeContent}>
        <Text style={styles.attendeeName}>{item.name}</Text>
        <Text style={styles.attendeeBio}>{item.profession || item.bio}</Text>
      </View>
      <View style={styles.distanceContainer}>
        <Text style={styles.distance}>{item.distance?.toFixed(1)} mi</Text>
        <Text style={styles.distanceLabel}>away</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{visit?.placeName || 'Visit'}</Text>
          <Text style={styles.headerSubtitle}>
            Community • {sortedAttendees.length} People
          </Text>
        </View>
      </View>

      <FlatList
        data={sortedAttendees}
        renderItem={renderAttendee}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No attendees found</Text>
          </View>
        }
      />

      <View style={styles.footer}>
        <TouchableOpacity style={styles.joinButton} onPress={handleJoinDiscussion}>
          <Text style={styles.joinButtonText}>
            {groupMeta.emoji} Join {groupMeta.name} Discussion
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    fontSize: 24,
    color: '#6b7280',
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  list: {
    padding: 16,
  },
  attendeeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  attendeeAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e5e7eb',
    marginRight: 12,
  },
  attendeeContent: {
    flex: 1,
  },
  attendeeName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  attendeeBio: {
    fontSize: 12,
    color: '#6b7280',
  },
  distanceContainer: {
    alignItems: 'flex-end',
  },
  distance: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2563eb',
  },
  distanceLabel: {
    fontSize: 10,
    color: '#9ca3af',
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
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  joinButton: {
    backgroundColor: '#111827',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  joinButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});







