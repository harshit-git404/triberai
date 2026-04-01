import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { joinEvent } from '../api/join.api';
import { buttonStyles } from '../../../utils/buttonStyles';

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

  return description;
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
          <Text style={styles.metaText}>{event.attendees.length} attending</Text>
        ) : null}

        {event.locationName ? (
          <Text style={styles.metaText}>{event.locationName}</Text>
        ) : null}

        {event.host?.name ? (
          <Text style={styles.metaText}>Hosted by {event.host.name}</Text>
        ) : null}

        <Text numberOfLines={2} style={styles.description}>
          {getShortDescription(event.description)}
        </Text>

        <Pressable
          disabled={isJoining || isJoined}
          onPress={() => {
            void handleJoin();
          }}
          style={[
            buttonStyles.primaryButton,
            styles.joinButton,
            isJoined ? buttonStyles.secondaryButton : null,
            isJoined ? styles.joinedButton : null,
          ]}
        >
          <Text
            style={[
              buttonStyles.primaryButtonText,
              styles.joinButtonText,
              isJoined ? buttonStyles.secondaryButtonText : null,
              isJoined ? styles.joinedButtonText : null,
            ]}
          >
            {isJoined ? 'Joined ✓' : isJoining ? 'Joining...' : 'Join'}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  image: {
    height: 160,
    width: '100%',
    borderRadius: 14,
    marginBottom: 12,
  },
  content: {
    gap: 0,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111',
    marginBottom: 4,
  },
  datetime: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 6,
  },
  metaText: {
    fontSize: 14,
    color: '#334155',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 10,
  },
  joinButton: {
    alignSelf: 'flex-start',
    borderRadius: 12,
  },
  joinedButton: {
    backgroundColor: '#e2e8f0',
  },
  joinButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  joinedButtonText: {
    color: '#475569',
  },
});
