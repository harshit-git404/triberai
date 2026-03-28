import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiService } from '../../services/api';
import { formatTime } from '../../utils/helpers';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export const GroupFeedScreen: React.FC = ({ route, navigation }: any) => {
  const { chatId } = route.params;
  const [inputText, setInputText] = useState('');

  const { data: groupInfo } = useQuery({
    queryKey: ['group', chatId],
    queryFn: () => apiService.getChat(chatId),
  });

  const { data: posts, refetch } = useQuery({
    queryKey: ['posts', chatId],
    queryFn: () => apiService.getGroupPosts(chatId),
  });

  const createPostMutation = useMutation({
    mutationFn: (content: string) => apiService.createPost(chatId, content),
    onSuccess: () => {
      setInputText('');
      refetch();
    },
  });

  const toggleLikeMutation = useMutation({
    mutationFn: (postId: string) => apiService.toggleLikePost(chatId, postId),
    onSuccess: () => {
      refetch();
    },
  });

  const handlePost = () => {
    if (!inputText.trim()) return;
    createPostMutation.mutate(inputText);
  };

  const renderPost = ({ item }: { item: any }) => (
    <View style={styles.post}>
      <View style={styles.postHeader}>
        <Image
          source={{ uri: item.author?.avatar || 'https://picsum.photos/200' }}
          style={styles.postAvatar}
        />
        <View style={styles.postAuthor}>
          <Text style={styles.postAuthorName}>{item.author?.name}</Text>
          <Text style={styles.postTime}>{formatTime(item.timestamp)}</Text>
        </View>
      </View>
      <Text style={styles.postContent}>{item.content}</Text>
      <View style={styles.postFooter}>
        <TouchableOpacity
          style={styles.likeButton}
          onPress={() => toggleLikeMutation.mutate(item.id)}
        >
          <Text style={styles.likeIcon}>{item.isLikedByMe ? '❤️' : '🤍'}</Text>
          <Text style={styles.likeCount}>{item.likes || 0}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.headerContent}
          onPress={() => {
            // Navigate to group details
          }}
        >
          <Image
            source={{ uri: groupInfo?.avatar || 'https://picsum.photos/200' }}
            style={styles.headerAvatar}
          />
          <View style={styles.headerText}>
            <Text style={styles.headerName}>{groupInfo?.name || 'Group'}</Text>
            <Text style={styles.headerSubtitle}>Tap for group info</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Posts */}
      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.postsList}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No posts yet</Text>
            <Text style={styles.emptySubtext}>Be the first to post!</Text>
          </View>
        }
      />

      {/* Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Write a post..."
          placeholderTextColor="#9ca3af"
          multiline
        />
        <TouchableOpacity
          style={[styles.postButton, !inputText.trim() && styles.postButtonDisabled]}
          onPress={handlePost}
          disabled={!inputText.trim() || createPostMutation.isPending}
        >
          <Text style={styles.postButtonText}>Post</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
    padding: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    fontSize: 24,
    color: '#2563eb',
    marginRight: 8,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e5e7eb',
  },
  headerText: {
    marginLeft: 12,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6b7280',
  },
  postsList: {
    padding: 16,
  },
  post: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e5e7eb',
    marginRight: 12,
  },
  postAuthor: {
    flex: 1,
  },
  postAuthorName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  postTime: {
    fontSize: 12,
    color: '#9ca3af',
  },
  postContent: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
    marginBottom: 12,
  },
  postFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  likeIcon: {
    fontSize: 18,
  },
  likeCount: {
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
    fontWeight: '600',
    color: '#9ca3af',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  input: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    maxHeight: 100,
    marginRight: 8,
  },
  postButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#2563eb',
  },
  postButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  postButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});







