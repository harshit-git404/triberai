import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiService } from '../../services/api';
import { formatTime } from '../../utils/helpers';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Button } from '../../components/common/Button';

export const EventDetailScreen: React.FC = ({ route, navigation }: any) => {
  const { eventId } = route.params;

  const { data: event, isLoading } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => apiService.getEvent(eventId),
  });

  const joinMutation = useMutation({
    mutationFn: () => apiService.joinEvent(eventId),
    onSuccess: () => {
      // Refresh event data
    },
  });

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!event) {
    return (
      <View style={styles.container}>
        <Text>Event not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Image
        source={{ uri: event.image || 'https://picsum.photos/800/400' }}
        style={styles.image}
      />

      <View style={styles.content}>
        <Text style={styles.title}>{event.title}</Text>

        <View style={styles.infoSection}>
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📍</Text>
            <View style={styles.infoContent}>
              <Text style={styles.infoText}>{event.location}</Text>
              <TouchableOpacity>
                <Text style={styles.infoLink}>Open in Maps</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>🕒</Text>
            <Text style={styles.infoText}>
              {formatTime(event.time)}
              {event.duration && ` (${event.duration})`}
            </Text>
          </View>
        </View>

        <View style={styles.descriptionSection}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{event.description}</Text>
        </View>

        <View style={styles.attendeesSection}>
          <Text style={styles.sectionTitle}>
            Attendees ({event.attendees?.length || 0})
          </Text>
          {/* Render attendees list */}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title="Join Event"
          onPress={() => joinMutation.mutate()}
          loading={joinMutation.isPending}
          fullWidth
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  image: {
    width: '100%',
    height: 224,
    backgroundColor: '#e5e7eb',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  infoSection: {
    marginBottom: 24,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
    marginTop: 2,
  },
  infoContent: {
    flex: 1,
  },
  infoText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
  },
  infoLink: {
    fontSize: 12,
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  descriptionSection: {
    marginBottom: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  attendeesSection: {
    marginBottom: 24,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
});







