import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import { LoginScreen } from '../screens/Auth/LoginScreen';
import { RegisterScreen } from '../screens/Auth/RegisterScreen';
import { ChatListScreen } from '../screens/Chat/ChatListScreen';
import { ChatScreen } from '../screens/Chat/ChatScreen';
import { VisitsScreen } from '../screens/Visits/VisitsScreen';
import { AIAgentScreen } from '../screens/AIAgent/AIAgentScreen';
import { EventsListScreen } from '../screens/Events/EventsListScreen';
import { EventDetailScreen } from '../screens/Events/EventDetailScreen';
import { ProfileScreen } from '../screens/Profile/ProfileScreen';
import { UserProfileScreen } from '../screens/Profile/UserProfileScreen';
import { CreateEventScreen } from '../screens/Events/CreateEventScreen';
import { VisitDetailScreen } from '../screens/Visits/VisitDetailScreen';
import { InterestGroupsScreen } from '../screens/Visits/InterestGroupsScreen';
import { InterestGroupFeedScreen } from '../screens/Visits/InterestGroupFeedScreen';
import { GroupFeedScreen } from '../screens/Chat/GroupFeedScreen';
import { NotificationsScreen } from '../screens/Notifications/NotificationsScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const ChatStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="ChatList" component={ChatListScreen} />
    <Stack.Screen name="Chat" component={ChatScreen} />
    <Stack.Screen name="GroupFeed" component={GroupFeedScreen} />
    <Stack.Screen name="Community" component={InterestGroupsScreen} />
    <Stack.Screen name="InterestGroupFeed" component={InterestGroupFeedScreen} />
  </Stack.Navigator>
);

const EventsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="EventsList" component={EventsListScreen} />
    <Stack.Screen name="EventDetail" component={EventDetailScreen} />
    <Stack.Screen name="CreateEvent" component={CreateEventScreen} />
  </Stack.Navigator>
);

const VisitsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="VisitsList" component={VisitsScreen} />
    <Stack.Screen name="VisitDetail" component={VisitDetailScreen} />
    <Stack.Screen name="InterestGroupFeed" component={InterestGroupFeedScreen} />
  </Stack.Navigator>
);

// Bell icon with unread badge for notification navigation
const BellIcon: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { data: count = 0 } = useQuery<number>({
    queryKey: ['unread-count'],
    queryFn: () => apiService.getUnreadNotificationCount(),
    refetchInterval: 30_000, // poll every 30s
  });

  return (
    <TouchableOpacity
      onPress={() => navigation.navigate('Notifications')}
      style={{ marginRight: 16, position: 'relative' }}
    >
      <Text style={{ fontSize: 22 }}>🔔</Text>
      {count > 0 && (
        <View style={bellStyles.badge}>
          <Text style={bellStyles.badgeText}>{count > 99 ? '99+' : count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const bellStyles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    backgroundColor: '#ef4444',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
});

const ProfileStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Profile" component={ProfileScreen} />
    <Stack.Screen name="UserProfile" component={UserProfileScreen} />
    <Stack.Screen
      name="Notifications"
      component={NotificationsScreen}
      options={({ navigation }) => ({
        headerShown: true,
        headerTitle: '',
        headerLeft: () => null,
        header: () => null, // hide default header – NotificationsScreen has its own
      })}
    />
  </Stack.Navigator>
);

const MainTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#2563eb',
      tabBarInactiveTintColor: '#9ca3af',
      tabBarStyle: {
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
        paddingTop: 8,
        paddingBottom: 8,
        height: 64,
      },
      tabBarLabelStyle: {
        fontSize: 10,
        fontWeight: '600',
      },
    }}
  >
    <Tab.Screen
      name="ChatTab"
      component={ChatStack}
      options={{
        tabBarLabel: 'Chat',
        tabBarIcon: ({ color }) => <TabIcon emoji="💬" color={color} />,
      }}
    />
    <Tab.Screen
      name="VisitsTab"
      component={VisitsStack}
      options={{
        tabBarLabel: 'Visits',
        tabBarIcon: ({ color }) => <TabIcon emoji="📍" color={color} />,
      }}
    />
    <Tab.Screen
      name="AIAgentTab"
      component={AIAgentScreen}
      options={{
        tabBarLabel: 'AI Agent',
        tabBarIcon: ({ focused }) => (
          <TabIcon
            emoji="✨"
            color={focused ? '#fff' : '#1f2937'}
            highlight={focused}
          />
        ),
      }}
    />
    <Tab.Screen
      name="EventsTab"
      component={EventsStack}
      options={{
        tabBarLabel: 'Events',
        tabBarIcon: ({ color }) => <TabIcon emoji="📅" color={color} />,
      }}
    />
    <Tab.Screen
      name="ProfileTab"
      component={ProfileStack}
      options={({ navigation }) => ({
        tabBarLabel: 'Profile',
        tabBarIcon: ({ color }) => <TabIcon emoji="👤" color={color} />,
        headerShown: true,
        headerTitle: '',
        headerRight: () => <BellIcon navigation={navigation} />,
        headerStyle: { elevation: 0, shadowOpacity: 0, borderBottomWidth: 0 },
      })}
    />
  </Tab.Navigator>
);

const TabIcon = ({
  emoji,
  color,
  highlight,
}: {
  emoji: string;
  color: string;
  highlight?: boolean;
}) => {
  if (highlight) {
    return (
      <View style={styles.highlightIcon}>
        <Text style={styles.iconEmoji}>{emoji}</Text>
      </View>
    );
  }
  return <Text style={styles.iconEmoji}>{emoji}</Text>;
};

const styles = StyleSheet.create({
  highlightIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  iconEmoji: {
    fontSize: 20,
  },
});

export const AppNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return null; // Or a loading screen
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={MainTabs} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
};

