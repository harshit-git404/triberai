import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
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
        <View style={styles.container}>
          <Text>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!event) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Text>Event not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {event.imageUrl ? (
          <Image source={{ uri: event.imageUrl }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder} />
        )}

        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.datetime}>{formatEventDateTime(event.startTime)}</Text>

        {event.attendees ? (
          <Text style={styles.attendeesText}>
            {event.attendees.length} attending
          </Text>
        ) : null}

        {event.locationName ? (
          <Text style={styles.location}>{event.locationName}</Text>
        ) : null}

        <Text style={styles.description}>
          {event.description || 'No description'}
        </Text>

        <Pressable
          disabled={isJoining || isJoined}
          onPress={() => {
            void handleJoin();
          }}
          style={[styles.joinButton, isJoined ? styles.joinedButton : null]}
        >
          <Text style={styles.joinButtonText}>
            {isJoined ? 'Joined ✓' : isJoining ? 'Joining...' : 'Join'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'white',
  },
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
    backgroundColor: 'white',
  },
  image: {
    height: 180,
    width: '100%',
    borderRadius: 12,
  },
  imagePlaceholder: {
    height: 180,
    backgroundColor: '#eee',
    borderRadius: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  datetime: {
    fontSize: 15,
  },
  attendeesText: {
    color: '#666',
    fontSize: 14,
  },
  location: {
    fontSize: 13,
    color: '#666',
  },
  description: {
    fontSize: 15,
  },
  joinButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
  },
  joinedButton: {
    backgroundColor: '#ddd',
  },
  joinButtonText: {
    fontSize: 14,
  },
});
