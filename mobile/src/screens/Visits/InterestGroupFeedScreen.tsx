import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

interface PostItem {
  id: string;
  author: { id: string; name: string; avatar: string; profession?: string };
  content: string;
  likesCount: number;
  isLikedByMe: boolean;
  createdAt: string;
  targetUserIds?: string[];
}

export const InterestGroupFeedScreen: React.FC = ({ route, navigation }: any) => {
  const { slug, name, emoji, latitude, longitude } = route.params as {
    slug: string;
    name: string;
    emoji: string;
    latitude?: number;
    longitude?: number;
  };

  const [postContent, setPostContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const queryClient = useQueryClient();
  const inputRef = useRef<TextInput>(null);

  const {
    data: posts = [],
    isLoading,
    refetch,
    isRefetching,
  } = useQuery<PostItem[]>({
    queryKey: ['ig-posts', slug],
    queryFn: () => apiService.getInterestGroupPosts(slug),
    refetchInterval: 30_000,
  });

  const likeMutation = useMutation({
    mutationFn: ({ postId }: { postId: string }) =>
      apiService.likeInterestGroupPost(slug, postId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ig-posts', slug] });
    },
  });

  const handlePost = async () => {
    const trimmed = postContent.trim();
    if (!trimmed) return;
    if (!latitude || !longitude) {
      Alert.alert('Location Required', 'Please enable location to post in this group.');
      return;
    }

    setIsPosting(true);
    try {
      await apiService.createInterestGroupPost(slug, trimmed, latitude, longitude);
      setPostContent('');
      inputRef.current?.blur();
      queryClient.invalidateQueries({ queryKey: ['ig-posts', slug] });
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message ?? 'Failed to post. Try again.');
    } finally {
      setIsPosting(false);
    }
  };

  const formatTime = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60_000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const renderPost = ({ item }: { item: PostItem }) => (
    <View style={styles.postCard}>
      <View style={styles.postHeader}>
        <Image
          source={{ uri: item.author?.avatar || 'https://picsum.photos/200' }}
          style={styles.authorAvatar}
        />
        <View style={styles.authorInfo}>
          <Text style={styles.authorName}>{item.author?.name}</Text>
          {item.author?.profession && (
            <Text style={styles.authorProfession}>{item.author.profession}</Text>
          )}
        </View>
        <Text style={styles.postTime}>{formatTime(item.createdAt)}</Text>
      </View>

      <Text style={styles.postContent}>{item.content}</Text>

      <View style={styles.postActions}>
        <TouchableOpacity
          style={styles.likeBtn}
          onPress={() => likeMutation.mutate({ postId: item.id })}
        >
          <Text style={[styles.likeBtnText, item.isLikedByMe && styles.likedText]}>
            {item.isLikedByMe ? '❤️' : '🤍'} {item.likesCount}
          </Text>
        </TouchableOpacity>
        {item.targetUserIds && (
          <Text style={styles.reachBadge}>
            📡 {item.targetUserIds.length} nearby
          </Text>
        )}
      </View>
    </View>
  );

  if (isLoading) return <LoadingSpinner />;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerEmoji}>{emoji}</Text>
          <View>
            <Text style={styles.headerTitle}>{name}</Text>
            <Text style={styles.headerSubtitle}>
              {latitude ? 'Posts near you' : 'Your interest group feed'}
            </Text>
          </View>
        </View>
      </View>

      {/* Tier info banner */}
      {!latitude && (
        <View style={styles.locBanner}>
          <Text style={styles.locBannerText}>
            📍 Share your location to post and see proximity posts
          </Text>
        </View>
      )}

      {/* Feed */}
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>{emoji}</Text>
            <Text style={styles.emptyTitle}>No posts yet</Text>
            <Text style={styles.emptySubtitle}>
              Be the first to post in the {name} group!
            </Text>
          </View>
        }
      />

      {/* Compose box */}
      <View style={styles.composeContainer}>
        <TextInput
          ref={inputRef}
          style={styles.composeInput}
          placeholder={`Share something with nearby ${name} enthusiasts…`}
          placeholderTextColor="#9ca3af"
          value={postContent}
          onChangeText={setPostContent}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!postContent.trim() || isPosting) && styles.sendBtnDisabled]}
          onPress={handlePost}
          disabled={!postContent.trim() || isPosting}
        >
          {isPosting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.sendBtnText}>Post</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backBtn: { marginRight: 12 },
  backBtnText: { fontSize: 24, color: '#6b7280' },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerEmoji: { fontSize: 28 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  headerSubtitle: { fontSize: 12, color: '#6b7280' },
  locBanner: {
    backgroundColor: '#fef3c7',
    padding: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#fde68a',
  },
  locBannerText: { fontSize: 12, color: '#92400e' },
  list: { padding: 12, gap: 12, paddingBottom: 90 },
  postCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  authorAvatar: { width: 36, height: 36, borderRadius: 18, marginRight: 10 },
  authorInfo: { flex: 1 },
  authorName: { fontSize: 14, fontWeight: '700', color: '#111827' },
  authorProfession: { fontSize: 11, color: '#6b7280' },
  postTime: { fontSize: 11, color: '#9ca3af' },
  postContent: { fontSize: 15, color: '#1f2937', lineHeight: 22, marginBottom: 10 },
  postActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  likeBtn: { flexDirection: 'row', alignItems: 'center' },
  likeBtnText: { fontSize: 14, color: '#6b7280' },
  likedText: { color: '#ef4444' },
  reachBadge: { fontSize: 11, color: '#6b7280', backgroundColor: '#f3f4f6', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  emptySubtitle: { fontSize: 13, color: '#6b7280', textAlign: 'center', marginTop: 6, paddingHorizontal: 30 },
  composeContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    gap: 10,
  },
  composeInput: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    maxHeight: 100,
  },
  sendBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 60,
  },
  sendBtnDisabled: { backgroundColor: '#93c5fd' },
  sendBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
