import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  checkOutVisit,
  getNearbyPeople,
  type NearbyPerson,
  getRecentVisits,
  type RecentVisit,
} from '../../../features/visits/api/visits.api';
import { buttonStyles } from '../../../utils/buttonStyles';

export default function VisitsScreen() {
  const [visits, setVisits] = useState<RecentVisit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [checkingOutVisitId, setCheckingOutVisitId] = useState<string | null>(null);
  const [expandedVisitId, setExpandedVisitId] = useState<string | null>(null);
  const [peopleByVisitId, setPeopleByVisitId] = useState<Record<string, NearbyPerson[]>>({});
  const [loadingPeopleVisitId, setLoadingPeopleVisitId] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadVisits() {
      try {
        const response = await getRecentVisits();
        if (isActive) {
          setVisits(response);
        }
      } catch (error) {
        console.log('Get recent visits error', error);
        if (isActive) {
          setVisits([]);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadVisits();

    return () => {
      isActive = false;
    };
  }, []);

  async function loadVisits() {
    try {
      const response = await getRecentVisits();
      setVisits(response);
    } catch (error) {
      console.log('Get recent visits error', error);
      setVisits([]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCheckOut(visitId: string) {
    try {
      setCheckingOutVisitId(visitId);
      await checkOutVisit(visitId);
      await loadVisits();
    } catch (error) {
      console.log('Check out visit error', error);
    } finally {
      setCheckingOutVisitId(null);
    }
  }

  async function handleSeePeople(visit: RecentVisit) {
    const targetId = visit.placeId || visit.id;

    if (expandedVisitId === visit.id) {
      setExpandedVisitId(null);
      return;
    }

    setExpandedVisitId(visit.id);

    if (peopleByVisitId[visit.id]) {
      return;
    }

    try {
      setLoadingPeopleVisitId(visit.id);
      const response = await getNearbyPeople(targetId);
      setPeopleByVisitId((previous) => ({
        ...previous,
        [visit.id]: response,
      }));
    } catch (error) {
      console.log('Get nearby people error', error);
      setPeopleByVisitId((previous) => ({
        ...previous,
        [visit.id]: [],
      }));
    } finally {
      setLoadingPeopleVisitId(null);
    }
  }

  function formatVisitDate(dateString: string) {
    const date = new Date(dateString);

    const datePart = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
    }).format(date);

    const timePart = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);

    return `${datePart} • ${timePart}`;
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Visits</Text>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
          </View>
        ) : visits.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="location-outline" size={42} color="#1d4ed8" />
            <Text style={styles.emptyTitle}>No recent visits</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.sectionTitle}>Recent Visits</Text>

            {visits.map((visit) => {
              const isActive = !visit.checkOutTime;
              const isExpanded = expandedVisitId === visit.id;
              const nearbyPeople = peopleByVisitId[visit.id] ?? [];
              const isLoadingPeople = loadingPeopleVisitId === visit.id;

              return (
                <View key={visit.id} style={styles.card}>
                  <Text style={styles.placeName}>{visit.placeName}</Text>
                  <Text style={styles.dateText}>{formatVisitDate(visit.checkInTime)}</Text>

                  <View
                    style={[
                      styles.statusBadge,
                      isActive ? styles.activeBadge : styles.checkedOutBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        isActive ? styles.activeText : styles.checkedOutText,
                      ]}
                    >
                      {isActive ? 'Active' : 'Checked out'}
                    </Text>
                  </View>

                  {isActive ? (
                    <Pressable
                      disabled={checkingOutVisitId === visit.id}
                      onPress={() => {
                        void handleCheckOut(visit.id);
                      }}
                      style={[buttonStyles.secondaryButton, styles.checkoutButton]}
                    >
                      <Text style={buttonStyles.secondaryButtonText}>
                        {checkingOutVisitId === visit.id ? 'Checking out...' : 'Check Out'}
                      </Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    onPress={() => {
                      void handleSeePeople(visit);
                    }}
                    style={[buttonStyles.secondaryButton, styles.peopleButton]}
                  >
                    <Text style={buttonStyles.secondaryButtonText}>See people here</Text>
                  </Pressable>

                  {isExpanded ? (
                    <View style={styles.peopleSection}>
                      {isLoadingPeople ? (
                        <ActivityIndicator size="small" color="#2563eb" />
                      ) : nearbyPeople.length === 0 ? (
                        <Text style={styles.noPeopleText}>No one nearby yet</Text>
                      ) : (
                        nearbyPeople.map((person) => (
                          <View key={person.id} style={styles.personRow}>
                            <Text style={styles.personName}>
                              {person.name}
                              {typeof person.distanceMeters === 'number'
                                ? ` • ${person.distanceMeters}m`
                                : ''}
                            </Text>
                            {person.bio ? (
                              <Text style={styles.personMeta}>{person.bio}</Text>
                            ) : null}
                            {person.profession ? (
                              <Text style={styles.personMeta}>{person.profession}</Text>
                            ) : null}
                          </View>
                        ))
                      )}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        )}

        {/* future:
        list of nearby users
        cards showing profile preview
        distance indicator
        */}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: 'white',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
    marginBottom: 10,
  },
  card: {
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
    elevation: 1,
  },
  placeName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  activeBadge: {
    backgroundColor: '#dcfce7',
  },
  checkedOutBadge: {
    backgroundColor: '#f1f5f9',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  activeText: {
    color: '#166534',
  },
  checkedOutText: {
    color: '#475569',
  },
  checkoutButton: {
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  peopleButton: {
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  peopleSection: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 10,
  },
  personRow: {
    gap: 4,
  },
  personName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
  },
  personMeta: {
    fontSize: 13,
    color: '#64748b',
  },
  noPeopleText: {
    fontSize: 14,
    color: '#64748b',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
});
