import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { apiService } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Button } from '../../components/common/Button';

export const UserProfileScreen: React.FC = ({ route, navigation }: any) => {
  const { userId } = route.params;
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => apiService.getUser(userId),
  });

  const { data: connStatus, isLoading: statusLoading } = useQuery({
    queryKey: ['connection-status', userId],
    queryFn: () => apiService.getConnectionStatus(userId),
    enabled: !!userId && userId !== currentUser?.id,
  });

  const status = connStatus?.status ?? null;
  const connectionId = connStatus?.connectionId ?? null;
  const isRequester = connStatus?.isRequester ?? false;

  // Pending received = someone sent us a request (we are the addressee)
  const isPendingReceived = status === 'pending' && !isRequester && !!connectionId;

  const connectMutation = useMutation({
    mutationFn: () => apiService.sendConnectionRequest(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connection-status', userId] });
      Alert.alert('Request Sent', `Connection request sent to ${user?.name}!`);
    },
    onError: (err: any) => {
      if (err?.response?.status === 409) {
        queryClient.invalidateQueries({ queryKey: ['connection-status', userId] });
        Alert.alert('Already Sent', 'Connection request already exists.');
      } else {
        Alert.alert('Error', err.message || 'Failed to send request.');
      }
    },
  });

  const acceptMutation = useMutation({
    mutationFn: () => apiService.acceptConnectionRequest(connectionId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connection-status', userId] });
      Alert.alert('Connected!', `You are now connected with ${user?.name}.`);
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to accept.'),
  });

  const declineMutation = useMutation({
    mutationFn: () => apiService.declineConnectionRequest(connectionId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connection-status', userId] });
    },
    onError: (err: any) => Alert.alert('Error', err.message || 'Failed to decline.'),
  });

  const handleConnect = useCallback(() => {
    if (status === 'accepted') { Alert.alert('Already Connected', 'You are already connected.'); return; }
    if (status === 'pending' && isRequester) { Alert.alert('Pending', 'Your request is awaiting response.'); return; }
    connectMutation.mutate();
  }, [status, isRequester, connectMutation]);

  const handleStartChat = () => {
    // Navigate to chat (implementation depends on existing chat creation flow)
    Alert.alert('Chat', 'Chat feature coming soon!');
  };

  if (userLoading) return <LoadingSpinner />;

  if (!user) {
    return (
      <View style={styles.container}>
        <Text>User not found</Text>
      </View>
    );
  }

  const renderConnectButton = () => {
    if (statusLoading) {
      return <ActivityIndicator color="#2563eb" style={{ marginHorizontal: 12 }} />;
    }
    if (isPendingReceived) {
      return (
        <View style={styles.pendingActions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.acceptBtn]}
            onPress={() => acceptMutation.mutate()}
            disabled={acceptMutation.isPending}
          >
            {acceptMutation.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.acceptBtnText}>Accept</Text>}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.declineBtn]}
            onPress={() => declineMutation.mutate()}
            disabled={declineMutation.isPending}
          >
            {declineMutation.isPending
              ? <ActivityIndicator color="#374151" size="small" />
              : <Text style={styles.declineBtnText}>Decline</Text>}
          </TouchableOpacity>
        </View>
      );
    }
    const label =
      status === 'accepted' ? '✓ Connected' :
      status === 'pending' ? 'Pending…' :
      'Connect';
    const btnStyle =
      status === 'accepted' ? [styles.connectBtn, styles.connectedBtn] :
      status === 'pending' ? [styles.connectBtn, styles.pendingBtn] :
      [styles.connectBtn];
    const textStyle =
      status === 'accepted' ? [styles.connectBtnText, styles.connectedText] :
      status === 'pending' ? [styles.connectBtnText, styles.pendingText] :
      [styles.connectBtnText];
    return (
      <TouchableOpacity
        style={btnStyle}
        onPress={handleConnect}
        disabled={connectMutation.isPending || status === 'accepted' || (status === 'pending' && isRequester)}
      >
        {connectMutation.isPending
          ? <ActivityIndicator color="#fff" size="small" />
          : <Text style={textStyle}>{label}</Text>}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <View style={styles.profileSection}>
        <Image
          source={{ uri: user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'U')}` }}
          style={styles.avatar}
        />
        <Text style={styles.name}>
          {user.name}{user.age ? `, ${user.age}` : ''}
        </Text>
        <Text style={styles.profession}>{user.profession || 'Member'}</Text>
        {user.distance != null && (
          <Text style={styles.distance}>📍 {user.distance} miles away</Text>
        )}
        <Text style={styles.connections}>
          {user.connectionsCount || 0} Connections
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <Button
          title="Chat"
          onPress={handleStartChat}
          variant="primary"
          style={styles.actionButton}
        />
        {renderConnectButton()}
      </View>

      {user.bio ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.bio}>{user.bio}</Text>
        </View>
      ) : null}

      {user.interests && Object.keys(user.interests).length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interests</Text>
          <View style={styles.interestsContainer}>
            {Object.entries(user.interests).map(([interest, rating]) => (
              <View key={interest} style={styles.interestItem}>
                <Text style={styles.interestName}>{interest}</Text>
                <Text style={styles.interestRating}>
                  {'★'.repeat(rating as number)}{'☆'.repeat(5 - (rating as number))}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  backButton: { fontSize: 16, color: '#6b7280', marginRight: 16 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  profileSection: { alignItems: 'center', padding: 24 },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#e5e7eb', marginBottom: 16 },
  name: { fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 4 },
  profession: { fontSize: 16, color: '#6b7280', marginBottom: 8 },
  distance: { fontSize: 12, backgroundColor: '#f3f4f6', color: '#6b7280', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginBottom: 8 },
  connections: { fontSize: 14, fontWeight: '600', color: '#2563eb' },
  actions: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginBottom: 24, alignItems: 'center' },
  actionButton: { flex: 1 },
  connectBtn: { flex: 1, backgroundColor: '#2563eb', paddingVertical: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  connectedBtn: { backgroundColor: '#d1fae5', borderWidth: 1, borderColor: '#6ee7b7' },
  pendingBtn: { backgroundColor: '#fef3c7', borderWidth: 1, borderColor: '#fcd34d' },
  connectBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  connectedText: { color: '#065f46' },
  pendingText: { color: '#92400e' },
  pendingActions: { flex: 1, flexDirection: 'row', gap: 8 },
  actionBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  acceptBtn: { backgroundColor: '#2563eb' },
  declineBtn: { backgroundColor: '#f3f4f6', borderWidth: 1, borderColor: '#e5e7eb' },
  acceptBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  declineBtnText: { color: '#374151', fontWeight: '700', fontSize: 14 },
  section: { padding: 16, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  interestsContainer: { gap: 8 },
  interestItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f9fafb', padding: 12, borderRadius: 8 },
  interestName: { fontSize: 14, fontWeight: '500', color: '#111827' },
  interestRating: { fontSize: 12, color: '#fbbf24' },
  bio: { fontSize: 14, color: '#111827', lineHeight: 20 },
});
