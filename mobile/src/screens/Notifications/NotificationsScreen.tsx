import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

interface NotificationItem {
  id: string;
  type: 'connection_request' | 'connection_accepted';
  data: {
    connectionId?: string;
    requesterId?: string;
    requesterName?: string;
    requesterAvatar?: string;
    accepterId?: string;
    accepterName?: string;
    accepterAvatar?: string;
  };
  isRead: boolean;
  createdAt: string;
}

interface Props {
  navigation: any;
}

export const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const queryClient = useQueryClient();

  const {
    data: notifications = [],
    isLoading,
    refetch,
    isRefetching,
  } = useQuery<NotificationItem[]>({
    queryKey: ['notifications'],
    queryFn: () => apiService.getNotifications(),
  });

  const acceptMutation = useMutation({
    mutationFn: (connectionId: string) => apiService.acceptConnectionRequest(connectionId),
    onSuccess: (_, connectionId) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-count'] });
      Alert.alert('Connected!', 'Connection request accepted.');
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to accept.'),
  });

  const declineMutation = useMutation({
    mutationFn: (connectionId: string) => apiService.declineConnectionRequest(connectionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to decline.'),
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiService.markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const renderItem = useCallback(({ item: notif }: { item: NotificationItem }) => {
    const isRequest = notif.type === 'connection_request';
    const name = isRequest ? notif.data.requesterName : notif.data.accepterName;
    const connectionId = notif.data.connectionId;
    const isActing = acceptMutation.isPending || declineMutation.isPending;

    return (
      <View style={[styles.item, !notif.isRead && styles.itemUnread]}>
        <View style={styles.itemContent}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {(name || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.textContent}>
            <Text style={styles.message}>
              <Text style={styles.name}>{name}</Text>
              {isRequest
                ? ' sent you a connection request'
                : ' accepted your connection request'}
            </Text>
            <Text style={styles.time}>{formatTime(notif.createdAt)}</Text>

            {/* Accept / Decline for pending requests */}
            {isRequest && !notif.isRead && connectionId && (
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.btn, styles.acceptBtn]}
                  onPress={() => acceptMutation.mutate(connectionId)}
                  disabled={isActing}
                >
                  {acceptMutation.isPending
                    ? <ActivityIndicator color="#fff" size="small" />
                    : <Text style={styles.acceptText}>Accept</Text>}
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.declineBtn]}
                  onPress={() => declineMutation.mutate(connectionId)}
                  disabled={isActing}
                >
                  {declineMutation.isPending
                    ? <ActivityIndicator color="#374151" size="small" />
                    : <Text style={styles.declineText}>Decline</Text>}
                </TouchableOpacity>
              </View>
            )}

            {isRequest && notif.isRead && (
              <Text style={styles.handled}>Request handled</Text>
            )}

            {!isRequest && (
              <Text style={styles.accepted}>✓ You are now connected</Text>
            )}
          </View>

          {!notif.isRead && <View style={styles.unreadDot} />}
        </View>
      </View>
    );
  }, [acceptMutation, declineMutation]);

  if (isLoading) return <LoadingSpinner />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        {notifications.some(n => !n.isRead) && (
          <TouchableOpacity onPress={() => markAllMutation.mutate()} disabled={markAllMutation.isPending}>
            <Text style={styles.markAllBtn}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {notifications.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🔔</Text>
          <Text style={styles.emptyTitle}>No notifications yet</Text>
          <Text style={styles.emptySubtitle}>Connection requests will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backBtn: { fontSize: 16, color: '#6b7280' },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  markAllBtn: { fontSize: 14, color: '#2563eb', fontWeight: '600' },
  item: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14 },
  itemUnread: { backgroundColor: '#eff6ff' },
  itemContent: { flexDirection: 'row', alignItems: 'flex-start' },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  textContent: { flex: 1 },
  message: { fontSize: 14, color: '#374151', lineHeight: 20 },
  name: { fontWeight: '700', color: '#111827' },
  time: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  acceptBtn: { backgroundColor: '#2563eb' },
  declineBtn: { backgroundColor: '#f3f4f6', borderWidth: 1, borderColor: '#e5e7eb' },
  acceptText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  declineText: { color: '#374151', fontWeight: '700', fontSize: 13 },
  handled: { fontSize: 12, color: '#9ca3af', marginTop: 4 },
  accepted: { fontSize: 12, color: '#059669', fontWeight: '600', marginTop: 4 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563eb',
    marginTop: 4,
    flexShrink: 0,
  },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#6b7280', textAlign: 'center' },
});
