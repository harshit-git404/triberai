import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type EventsTab = 'Suggested' | 'Upcoming' | 'Past';

const tabs: EventsTab[] = ['Suggested', 'Upcoming', 'Past'];

const tabContent: Record<EventsTab, string> = {
  Suggested: 'Suggested events',
  Upcoming: 'Upcoming events',
  Past: 'Past events',
};

export default function EventsScreen() {
  const [activeTab, setActiveTab] = useState<EventsTab>('Suggested');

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

      <View style={styles.contentCard}>
        <Text style={styles.contentText}>{tabContent[activeTab]}</Text>
      </View>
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
  contentCard: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 16,
  },
  contentText: {
    fontSize: 16,
  },
});
