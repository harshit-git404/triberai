import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
  const [joinedEventIds, setJoinedEventIds] = useState<Set<string>>(new Set());

  const markJoined = useCallback((id: string) => {
    setJoinedEventIds((previous) => {
      const next = new Set(previous);
      next.add(id);
      return next;
    });
  }, []);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);

    try {
      const response = await getEvents();
      setEvents(response);
    } catch (error) {
      console.log('Get events error', error);
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchEvents();
    }, [fetchEvents]),
  );

  const handleJoinSuccess = useCallback((id: string) => {
    markJoined(id);
    void fetchEvents();
  }, [fetchEvents, markJoined]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Ionicons name="calendar-outline" size={22} color="#111" />
            <Text style={styles.title}>Events</Text>
          </View>

          <Pressable
            onPress={() => {
              router.push('/events/create');
            }}
            style={styles.createButton}
          >
            <View style={styles.createButtonContent}>
              <Ionicons name="add" size={18} color="white" />
              <Text style={styles.createButtonText}>Create</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.tabsRow}>
          {tabs.map((tab) => (
            <Pressable
              key={tab}
              onPress={() => {
                setActiveTab(tab);
              }}
              style={[
                styles.tabButton,
                activeTab === tab ? styles.activeTabButton : null,
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab ? styles.activeTabText : styles.inactiveTabText,
                ]}
              >
                {tab}
              </Text>
            </Pressable>
          ))}
        </View>

        {isLoading ? (
          <View style={styles.contentCard}>
            <Text style={styles.contentText}>Loading events...</Text>
          </View>
        ) : events.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons
              name="calendar-clear-outline"
              size={42}
              color="#bbb"
            />
            <Text style={styles.emptyTitle}>No suggested events</Text>
            <Text style={styles.emptySubtitle}>
              Check back later for new events!
            </Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.listContent}>
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                isJoined={joinedEventIds.has(event.id)}
                onJoinSuccess={handleJoinSuccess}
              />
            ))}
          </ScrollView>
        )}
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
    backgroundColor: 'white',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  createButton: {
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  createButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  createButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
  },
  tabButton: {
    backgroundColor: '#eee',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  activeTabButton: {
    backgroundColor: '#1d4ed8',
  },
  tabText: {
    fontSize: 14,
  },
  activeTabText: {
    color: 'white',
    fontWeight: '500',
  },
  inactiveTabText: {
    color: '#444',
  },
  contentCard: {
    marginHorizontal: 16,
    padding: 16,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 80,
    gap: 6,
    paddingHorizontal: 24,
  },
  contentText: {
    fontSize: 16,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    color: '#777',
  },
});
