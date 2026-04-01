import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { joinEvent } from '../api/join.api';

type EventCardProps = {
  event: {
    id: string;
    title: string;
    description?: string | null;
    startTime: string;
    locationName?: string;
    imageUrl?: string | null;
    attendees?: Array<{
      id?: string;
      userId?: string;
    }>;
    host?: {
      name?: string;
    };
  };
  isJoined?: boolean;
  onJoinSuccess?: (id: string) => void;
};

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

function getShortDescription(description?: string | null) {
  if (!description) {
    return 'No description';
  }

  if (description.length <= 100) {
    return description;
  }

  return `${description.slice(0, 100)}...`;
}

export function EventCard({
  event,
  isJoined = false,
  onJoinSuccess,
}: EventCardProps) {
  const [isJoining, setIsJoining] = useState(false);

  async function handleJoin() {
    try {
      setIsJoining(true);
      await joinEvent(event.id);
      onJoinSuccess?.(event.id);
    } catch (error) {
      console.log('Join event error', error);
    } finally {
      setIsJoining(false);
    }
  }

  return (
    <Pressable
      onPress={() => {
        router.push(`/events/${event.id}` as Href);
      }}
      style={styles.card}
    >
      {event.imageUrl ? (
        <Image source={{ uri: event.imageUrl }} style={styles.image} />
      ) : null}

      <View style={styles.content}>
        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.datetime}>{formatEventDateTime(event.startTime)}</Text>

        {event.attendees ? (
          <Text style={styles.metaText}>
            {event.attendees.length} attending
          </Text>
        ) : null}

        {event.locationName ? (
          <Text style={styles.metaText}>{event.locationName}</Text>
        ) : null}

        {event.host?.name ? (
          <Text style={styles.metaText}>Hosted by {event.host.name}</Text>
        ) : null}

        <Text style={styles.description}>{getShortDescription(event.description)}</Text>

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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 12,
    overflow: 'hidden',
  },
  image: {
    height: 160,
    width: '100%',
  },
  content: {
    padding: 12,
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  datetime: {
    fontSize: 14,
  },
  metaText: {
    fontSize: 13,
    color: '#666',
  },
  description: {
    fontSize: 14,
  },
  joinButton: {
    alignSelf: 'flex-end',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 6,
  },
  joinedButton: {
    backgroundColor: '#ddd',
  },
  joinButtonText: {
    fontSize: 14,
  },
});
