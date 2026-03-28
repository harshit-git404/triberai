import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '../../services/api';
import { locationService } from '../../services/locationService';

const INTEREST_GROUPS = [
  { slug: 'tech', name: 'Tech', emoji: '💻', description: 'Technology, coding, startups' },
  { slug: 'music', name: 'Music', emoji: '🎵', description: 'Music lovers and musicians' },
  { slug: 'sports', name: 'Sports', emoji: '⚽', description: 'Sports and outdoor activities' },
  { slug: 'food', name: 'Food', emoji: '🍜', description: 'Foodies and culinary arts' },
  { slug: 'art', name: 'Art', emoji: '🎨', description: 'Visual arts, design, creativity' },
  { slug: 'travel', name: 'Travel', emoji: '✈️', description: 'Travelers and explorers' },
  { slug: 'gaming', name: 'Gaming', emoji: '🎮', description: 'Video games and esports' },
  { slug: 'books', name: 'Books', emoji: '📚', description: 'Reading and literature' },
  { slug: 'fitness', name: 'Fitness', emoji: '💪', description: 'Health, fitness, wellness' },
  { slug: 'film', name: 'Film', emoji: '🎬', description: 'Movies, TV, film making' },
];

interface GroupCardProps {
  group: (typeof INTEREST_GROUPS)[number];
  location: { latitude: number; longitude: number } | null;
  onPress: () => void;
}

const GroupCard: React.FC<GroupCardProps> = ({ group, location, onPress }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['ig-members', group.slug, location?.latitude, location?.longitude],
    queryFn: () =>
      location
        ? apiService.getInterestGroupMembers(group.slug, location.latitude, location.longitude)
        : null,
    enabled: !!location,
    staleTime: 60_000,
  });

  const members: any[] = data?.members ?? [];
  const limit: number = data?.limit ?? 2;
  const tier: string = data?.tier ?? 'free';
  const nearest = members[0]?.distance;

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.groupAvatar}>
        <Text style={styles.groupEmoji}>{group.emoji}</Text>
      </View>
      <View style={styles.groupInfo}>
        <View style={styles.groupTitleRow}>
          <Text style={styles.groupName} numberOfLines={1}>{group.name}</Text>
          {tier === 'premium' && (
            <View style={styles.proBadge}>
              <Text style={styles.proBadgeText}>PRO</Text>
            </View>
          )}
        </View>
        <Text style={styles.groupDesc} numberOfLines={1}>{group.description}</Text>
        {isLoading ? (
          <Text style={styles.memberMeta}>Finding nearby members…</Text>
        ) : members.length === 0 ? (
          <Text style={styles.memberMeta}>No members nearby yet</Text>
        ) : (
          <Text style={styles.memberMeta}>
            {members.length} nearby{limit ? ` (showing ${limit})` : ''}
          </Text>
        )}
      </View>
      <View style={styles.groupMeta}>
        {members.length > 0 && (
          <View style={styles.avatarStack}>
            {members.slice(0, 3).map((m: any, i: number) => (
              <Image
                key={m.id}
                source={{ uri: m.avatar || 'https://picsum.photos/200' }}
                style={[styles.avatar, { marginLeft: i > 0 ? -10 : 0, zIndex: 3 - i }]}
              />
            ))}
          </View>
        )}
        {nearest != null && (
          <Text style={styles.distanceText}>
            {nearest < 1 ? `${(nearest * 1000).toFixed(0)} m` : `${nearest.toFixed(1)} km`}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

export const InterestGroupsScreen: React.FC = ({ navigation }: any) => {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locError, setLocError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLocation = useCallback(async () => {
    try {
      const hasPerms = await locationService.requestPermissions();
      if (!hasPerms) { setLocError(true); return; }
      const loc = await locationService.getCurrentLocation();
      setLocation(loc);
    } catch {
      setLocError(true);
    }
  }, []);

  React.useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchLocation();
    setRefreshing(false);
  };

  const handleGroupPress = (group: (typeof INTEREST_GROUPS)[number]) => {
    navigation.navigate('InterestGroupFeed', {
      slug: group.slug,
      name: group.name,
      emoji: group.emoji,
      latitude: location?.latitude,
      longitude: location?.longitude,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Interest Groups</Text>
        <Text style={styles.headerSubtitle}>
          {location
            ? 'Showing closest members near you'
            : locError
            ? 'Location unavailable'
            : 'Getting your location…'}
        </Text>
      </View>

      {!location && !locError && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Finding people near you…</Text>
        </View>
      )}

      {locError && (
        <View style={styles.centered}>
          <Text style={styles.errorEmoji}>📍</Text>
          <Text style={styles.errorText}>Location access needed to show nearby members.</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchLocation}>
            <Text style={styles.retryBtnText}>Enable Location</Text>
          </TouchableOpacity>
        </View>
      )}

      {location && (
        <FlatList
          data={INTEREST_GROUPS}
          keyExtractor={(item) => item.slug}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
          renderItem={({ item }) => (
            <GroupCard
              group={item}
              location={location}
              onPress={() => handleGroupPress(item)}
            />
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },
  headerSubtitle: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  list: { paddingVertical: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  groupAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupEmoji: { fontSize: 22 },
  groupInfo: { flex: 1, marginLeft: 12 },
  groupTitleRow: { flexDirection: 'row', alignItems: 'center' },
  groupName: { fontSize: 16, fontWeight: '700', color: '#111827', flexShrink: 1 },
  groupDesc: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  memberMeta: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  proBadge: {
    backgroundColor: '#7c3aed',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  proBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  groupMeta: { alignItems: 'flex-end', marginLeft: 8 },
  avatarStack: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fff',
  },
  distanceText: { fontSize: 11, color: '#2563eb', fontWeight: '600' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { color: '#6b7280', marginTop: 12, fontSize: 14 },
  errorEmoji: { fontSize: 48, marginBottom: 12 },
  errorText: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 16 },
  retryBtn: { backgroundColor: '#2563eb', borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10 },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
