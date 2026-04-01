import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  getEvents,
  type EventResponse,
} from '../../../features/events/api/events.api';
import { EventCard } from '../../../features/events/components/EventCard';

type EventsTab = 'Suggested' | 'Upcoming' | 'Past';

const tabs: EventsTab[] = ['Suggested', 'Upcoming', 'Past'];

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

      {isLoading ? (
        <View style={styles.contentCard}>
          <Text style={styles.contentText}>Loading events...</Text>
        </View>
      ) : events.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.contentText}>No events yet</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </ScrollView>
      )}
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
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentText: {
    fontSize: 16,
  },
});
