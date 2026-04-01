import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  getEvents,
  type EventResponse,
} from '../../../features/events/api/events.api';

type EventsTab = 'Suggested' | 'Upcoming' | 'Past';

const tabs: EventsTab[] = ['Suggested', 'Upcoming', 'Past'];

function formatEventDate(startTime: string) {
  return new Date(startTime).toLocaleString();
}

function getShortDescription(description?: string | null) {
  if (!description) {
    return 'No description';
  }

  if (description.length <= 80) {
    return description;
  }

  return `${description.slice(0, 80)}...`;
}

export default function EventsScreen() {
  const [activeTab, setActiveTab] = useState<EventsTab>('Suggested');
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function fetchEvents() {
        setIsLoading(true);

        try {
          const response = await getEvents();

          if (isActive) {
            setEvents(response);
          }
        } catch (error) {
          console.log('Get events error', error);

          if (isActive) {
            setEvents([]);
          }
        } finally {
          if (isActive) {
            setIsLoading(false);
          }
        }
      }

      void fetchEvents();

      return () => {
        isActive = false;
      };
    }, []),
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Events</Text>

        <Pressable
          onPress={() => {
            router.push('/(app)/events/create');
          }}
          style={styles.iconButton}
        >
          <Text style={styles.iconButtonText}>+</Text>
        </Pressable>
      </View>

      <View style={styles.tabsRow}>
        {tabs.map((tab) => (
          <Pressable
            key={tab}
            onPress={() => {
              setActiveTab(tab);
            }}
            style={styles.tabButton}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab ? styles.activeTabText : null,
              ]}
            >
              {tab}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionTitle}>{activeTab} events</Text>

      <ScrollView contentContainerStyle={styles.listContent}>
        {isLoading ? (
          <View style={styles.contentCard}>
            <Text style={styles.contentText}>Loading events...</Text>
          </View>
        ) : events.length === 0 ? (
          <View style={styles.contentCard}>
            <Text style={styles.contentText}>No events yet</Text>
          </View>
        ) : (
          events.map((event) => (
            <View key={event.id} style={styles.eventCard}>
              <Text style={styles.eventTitle}>{event.title}</Text>
              <Text style={styles.eventMeta}>{event.locationName}</Text>
              <Text style={styles.eventMeta}>
                {formatEventDate(event.startTime)}
              </Text>
              <Text style={styles.eventDescription}>
                {getShortDescription(event.description)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  iconButton: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  iconButtonText: {
    fontSize: 20,
    fontWeight: '600',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
  },
  tabButton: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '400',
  },
  activeTabText: {
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  contentCard: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 16,
  },
  contentText: {
    fontSize: 16,
  },
  eventCard: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 16,
    gap: 6,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  eventMeta: {
    fontSize: 14,
  },
  eventDescription: {
    fontSize: 15,
  },
});
