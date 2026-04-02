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
  getRecentVisits,
  type RecentVisit,
} from '../../../features/visits/api/visits.api';
import { buttonStyles } from '../../../utils/buttonStyles';

export default function VisitsScreen() {
  const [visits, setVisits] = useState<RecentVisit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [checkingOutVisitId, setCheckingOutVisitId] = useState<string | null>(null);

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
