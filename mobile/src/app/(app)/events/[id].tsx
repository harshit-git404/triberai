import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getEventById,
  type EventResponse,
} from '../../../features/events/api/events.api';
import { joinEvent } from '../../../features/events/api/join.api';

function formatEventDateTime(startTime: string) {
  const date = new Date(startTime);
  const datePart = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);

  return `${datePart} • ${timePart}`;
}

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const eventId = Array.isArray(id) ? id[0] : id;

  const [event, setEvent] = useState<EventResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [isJoined, setIsJoined] = useState(false);

  useEffect(() => {
    let isActive = true;

    async function loadEvent() {
      if (!eventId) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await getEventById(eventId);

        if (isActive) {
          setEvent(response);
        }
      } catch (error) {
        console.log('Get event detail error', error);

        if (isActive) {
          setEvent(null);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadEvent();

    return () => {
      isActive = false;
    };
  }, [eventId]);

  async function handleJoin() {
    if (!event) {
      return;
    }

    try {
      setIsJoining(true);
      await joinEvent(event.id);
      setIsJoined(true);
    } catch (error) {
      console.log('Join event detail error', error);
    } finally {
      setIsJoining(false);
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.statusContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      </SafeAreaView>
    );
  }

  if (!event) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.statusContainer}>
          <Text>Event not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.contentContainer}>
        <View style={styles.header}>
          <Pressable
            onPress={() => {
              router.back();
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back-outline" size={22} color="#111" />
          </Pressable>
          <Text style={styles.headerTitle}>Events</Text>
        </View>

        {event.imageUrl ? (
          <Image source={{ uri: event.imageUrl }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="image-outline" size={40} color="#94a3b8" />
          </View>
        )}

        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.datetime}>{formatEventDateTime(event.startTime)}</Text>

        {event.attendees ? (
          <Text style={styles.attendeesText}>{event.attendees.length} attending</Text>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Location</Text>
          <Text style={styles.locationText}>
            {event.locationName || 'Location not available'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>About event</Text>
          <Text style={styles.descriptionText}>{event.description || 'No description'}</Text>
        </View>

        <Pressable
          disabled={isJoining || isJoined}
          onPress={() => {
            void handleJoin();
          }}
          style={[styles.joinButton, isJoined ? styles.joinedButton : null]}
        >
          <Text style={[styles.joinButtonText, isJoined ? styles.joinedButtonText : null]}>
            {isJoined ? 'Joined ✓' : isJoining ? 'Joining...' : 'Join'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'white',
  },
  statusContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 10,
    backgroundColor: 'white',
  },
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111',
    marginLeft: 8,
  },
  image: {
    height: 180,
    width: '100%',
    borderRadius: 14,
  },
  imagePlaceholder: {
    height: 180,
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  datetime: {
    color: '#444',
    fontSize: 15,
  },
  attendeesText: {
    color: '#666',
    fontSize: 14,
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 13,
    color: '#888',
  },
  locationText: {
    fontSize: 15,
  },
  descriptionText: {
    lineHeight: 20,
    color: '#333',
    fontSize: 15,
  },
  joinButton: {
    marginTop: 10,
    backgroundColor: '#1d4ed8',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  joinedButton: {
    backgroundColor: '#e5e7eb',
  },
  joinButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  joinedButtonText: {
    color: '#333',
  },
});
