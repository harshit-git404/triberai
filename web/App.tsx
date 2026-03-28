import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Layout } from './components/Layout';
import { Navbar } from './components/Navbar';
import { LeftSidebar } from './components/LeftSidebar';
import { RightSidebarAgent } from './components/RightSidebarAgent';
import { SettingsPage } from './components/SettingsPage';
import { sendMessageToGemini } from './services/geminiService';
import { chatService } from './services/chatService';
import { ChatScreen } from './components/ChatScreen';
import { GroupFeed } from './components/GroupFeed';
import { InterestGroupsPanel } from './components/InterestGroupsPanel';
import { AIResponse, AIIntent, Message, Chat, Event, Visit, User, Group, SubscriptionTier } from './types';
import { webAuthService, AuthUser } from './services/authService';
import { apiClient } from './services/apiClient';
import { LoginScreen } from './components/auth/LoginScreen';
import { RegisterScreen } from './components/auth/RegisterScreen';
import { NotificationsPanel } from './components/NotificationsPanel';
import { ProfileCompletionScreen } from './components/ProfileCompletionScreen';

// ─── Stable module-level utility ───────────────────────────────────────────
const formatChatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    if (diffDays < 1) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays < 2) return 'Yesterday';
    return date.toLocaleDateString();
};

const haversineMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1000;
};

// ─── ChatTab extracted to module level so React never re-mounts it ──────────
interface ChatTabProps {
    onOpenChat: (id: string) => void;
    onOpenGroup: (id: string) => void;
    onNewChat: () => void;
    onNewCommunity: () => void;
    currentUser: User;
}

const ChatTab: React.FC<ChatTabProps> = React.memo(({ onOpenChat, onOpenGroup, onNewChat, onNewCommunity, currentUser }) => {
    const [chatFilter, setChatFilter] = useState<'all' | 'people' | 'communities'>('all');
    const [chats, setChats] = useState<Chat[]>([]);

    useEffect(() => {
        const unsubscribe = chatService.subscribeChats(setChats);
        return () => unsubscribe();
    }, []); // runs exactly once — no more infinite remount loop

    const filteredChats = chats.filter(chat => {
        if (chatFilter === 'all') return true;
        if (chatFilter === 'people') return chat.type === 'direct';
        if (chatFilter === 'communities') return chat.type === 'group';
        return true;
    });

    return (
        <div className="flex flex-col h-full bg-white">
            <div className="px-4 py-3 border-b bg-white sticky top-0 z-10 pt-4">
                <div className="flex items-center justify-between">
                    <div className="flex space-x-2">
                        {(['all', 'people', 'communities'] as const).map(filter => (
                            <button
                                key={filter}
                                onClick={() => setChatFilter(filter)}
                                className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${
                                    chatFilter === filter ? 'bg-black text-white' : 'bg-gray-100 text-gray-600'
                                }`}
                            >
                                {filter}
                            </button>
                        ))}
                    </div>
                    {chatFilter === 'people' && (
                        <button onClick={onNewChat} className="text-blue-600 font-bold text-sm bg-blue-50 px-3 py-1 rounded-full">+ New Chat</button>
                    )}
                    {chatFilter === 'communities' && (
                        <button onClick={onNewCommunity} className="text-blue-600 font-bold text-sm bg-blue-50 px-3 py-1 rounded-full">+ New Community</button>
                    )}
                </div>
            </div>
            {chatFilter === 'communities' ? (
                <InterestGroupsPanel currentUser={currentUser} />
            ) : (
                <div className="flex-1 overflow-y-auto">
                    {filteredChats.map(chat => (
                        <div
                            key={chat.id}
                            onClick={() => chat.type === 'group' ? onOpenGroup(chat.id) : onOpenChat(chat.id)}
                            className="flex items-center px-4 py-3 border-b hover:bg-gray-50 cursor-pointer"
                        >
                            <img src={chat.avatar} className="w-12 h-12 rounded-full mr-3 bg-gray-200 object-cover" />
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-center mb-0.5">
                                    <h3 className="font-semibold text-gray-900 truncate">{chat.name}</h3>
                                    <span className="text-xs text-gray-400 whitespace-nowrap ml-2">{formatChatTime(chat.timestamp)}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <p className="text-sm text-gray-500 truncate mr-2 flex-1">{chat.lastMessage}</p>
                                    {chat.unread > 0 && (
                                        <span className="bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center">{chat.unread}</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                    {filteredChats.length === 0 && <div className="text-center text-gray-400 mt-10">No chats found.</div>}
                </div>
            )}
        </div>
    );
});
ChatTab.displayName = 'ChatTab';
// ────────────────────────────────────────────────────────────────────────────

// --- MOCK DATA ---
// (MOCK_USER replaced by real auth; kept as fallback shape reference)
const authUserToUser = (authUser: AuthUser): User => ({
  id: authUser.id,
  name: authUser.name,
  avatar: authUser.avatar ?? 'https://picsum.photos/200',
  bio: authUser.bio,
  interests: authUser.interests ? Object.keys(authUser.interests) : [],
  interestRatings: authUser.interests ?? {},
  profession: authUser.profession,
  age: authUser.age,
  dob: authUser.dob,
  gender: authUser.gender,
  education: authUser.education,
  connectionsCount: authUser.connectionsCount ?? 0,
  photos: authUser.photos ?? [],
  });

const MOCK_LIVE_VISIT: Visit = {
  id: 'live1',
  placeName: 'Philz Coffee',
  timestamp: new Date().toISOString(),
  description: 'Market Street, San Francisco',
  category: 'Cafe',
  attendees: [
    { id: 'u3', name: 'Mike', avatar: 'https://picsum.photos/207', bio: 'Founder', interests: ['Tech'], distance: 0.1 },
    { id: 'u4', name: 'Sarah', avatar: 'https://picsum.photos/208', bio: 'Designer', interests: ['Art'], distance: 0.3 },
    { id: 'u5', name: 'Jen', avatar: 'https://picsum.photos/209', bio: 'Product', interests: ['Tech'], distance: 0.2 }
  ],
  groups: [{ id: 'g_tech', name: 'Tech Enthusiasts (SF)', avatar: 'https://picsum.photos/seed/tech/200', members: 12 }]
};

const MOCK_VISITS: Visit[] = [
  { 
    id: 'v1', 
    placeName: 'Blue Bottle Coffee', 
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(), // 4 hours ago
    endTime: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
    description: 'Morning coffee run', 
    category: 'Cafe',
    attendees: [
      { id: 'u1', name: 'John', avatar: 'https://picsum.photos/204', bio: 'Dev', interests: ['Code'], distance: 5.2 },
      { id: 'u2', name: 'Lisa', avatar: 'https://picsum.photos/205', bio: 'Artist', interests: ['Art'], distance: 12.1 }
    ],
    groups: [{ id: '1', name: 'Design Team', avatar: 'https://picsum.photos/201', members: 45 }]
  }
];

const MOCK_EVENTS: Event[] = [
  { id: '1', title: 'Saturday Cricket Match', time: '2023-10-27T10:00:00', location: 'Central Park', attendees: 12, hostId: 'user2', description: 'Friendly match', category: 'Sports', image: 'https://picsum.photos/seed/cricket/800/400', duration: '4 hours' },
  { id: '2', title: 'Tech Founders Meetup', time: '2023-10-28T18:00:00', location: 'Blue Bottle', attendees: 5, hostId: 'user3', description: 'Networking', category: 'Tech', image: 'https://picsum.photos/seed/techmeet/800/400', duration: '2 hours' },
  { id: '3', title: 'Past Event Demo', time: '2023-01-01T10:00:00', location: 'Old Place', attendees: 20, hostId: 'user2', description: 'Old event', category: 'Social', image: 'https://picsum.photos/seed/old/800/400', duration: '1 hour' },
];

const MOCK_PARTICIPANTS: User[] = [
    { id: 'p1', name: 'Alice', avatar: 'https://picsum.photos/211', bio: 'CEO', interests: ['Tech'], age: 29, profession: 'CEO', connectionsCount: 500, interestRatings: {'Tech': 5, 'Biz': 4}, distance: 2.5 },
    { id: 'p2', name: 'Bob', avatar: 'https://picsum.photos/212', bio: 'CTO', interests: ['Tech'], age: 32, profession: 'CTO', connectionsCount: 320, interestRatings: {'Tech': 5}, distance: 1.8 },
    { id: 'p3', name: 'Charlie', avatar: 'https://picsum.photos/213', bio: 'Dev', interests: ['Code'], age: 25, profession: 'Developer', connectionsCount: 150, distance: 3.0 },
    { id: 'p4', name: 'David', avatar: 'https://picsum.photos/214', bio: 'Designer', interests: ['Art'], age: 28, profession: 'Designer', connectionsCount: 200, distance: 0.5 },
    { id: 'p5', name: 'Eve', avatar: 'https://picsum.photos/215', bio: 'Manager', interests: ['Biz'], age: 35, profession: 'Manager', connectionsCount: 410, distance: 8.4 },
    { id: 'p6', name: 'Frank', avatar: 'https://picsum.photos/216', bio: 'Sales', interests: ['Biz'], age: 30, profession: 'Sales', connectionsCount: 300, distance: 12.0 },
];

// --- COMPONENTS ---

const PremiumModal: React.FC<{currentTier: SubscriptionTier, onClose: () => void, onUpgrade: (t: SubscriptionTier) => void}> = ({ currentTier, onClose, onUpgrade }) => {
    return (
        <div className="absolute inset-0 z-[120] bg-black bg-opacity-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm max-h-[90%] overflow-y-auto shadow-2xl">
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-xl font-bold">Upgrade Plan</h2>
                    <button onClick={onClose} className="text-gray-500 text-2xl">&times;</button>
                </div>
                <div className="p-4 space-y-4">
                    <div className={`border-2 rounded-xl p-4 ${currentTier === 'basic' ? 'border-blue-600 bg-blue-50' : 'border-gray-200'}`}>
                        <h3 className="text-lg font-bold">Basic (₹699/mo)</h3>
                        <p className="text-sm text-gray-600">See 10 people, Basic AI.</p>
                        {currentTier !== 'basic' && <button onClick={() => onUpgrade('basic')} className="w-full mt-2 bg-blue-600 text-white py-2 rounded-lg font-bold">Select</button>}
                    </div>
                    <div className={`border-2 rounded-xl p-4 ${currentTier === 'pro' ? 'border-purple-600 bg-purple-50' : 'border-gray-200'}`}>
                        <h3 className="text-lg font-bold">Pro (₹999/mo)</h3>
                        <p className="text-sm text-gray-600">See ALL, Unlimited AI.</p>
                        {currentTier !== 'pro' && <button onClick={() => onUpgrade('pro')} className="w-full mt-2 bg-purple-600 text-white py-2 rounded-lg font-bold">Select Pro</button>}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- APP ---

const App: React.FC = () => {
  // ── Auth ────────────────────────────────────────────────────────────────────
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => webAuthService.getUser());
  const [authScreen, setAuthScreen] = useState<'login' | 'register'>('login');
  const [isCompletingProfile, setIsCompletingProfile] = useState(false);

  const handleLogin = useCallback((user: AuthUser) => {
    setAuthUser(user);
    setIsCompletingProfile(true);
    chatService.connect(user.id);
  }, []);

  const handleLogout = useCallback(() => {
    chatService.disconnect();
    webAuthService.logout();
    setAuthUser(null);
  }, []);

  const handleProfileCompletion = useCallback((updatedUser: AuthUser) => {
    setAuthUser(updatedUser);
    setIsCompletingProfile(false);
  }, []);

  // Listen for forced logout (e.g. 401 after refresh failure)
  useEffect(() => {
    const onForceLogout = () => { chatService.disconnect(); setAuthUser(null); };
    window.addEventListener('auth:logout', onForceLogout);
    // Connect socket if already logged in on mount
    if (authUser) chatService.connect(authUser.id);
    return () => window.removeEventListener('auth:logout', onForceLogout);
  }, []);
  // ────────────────────────────────────────────────────────────────────────────

  const [events, setEvents] = useState<Event[]>([]);
  const [activeTab, setActiveTab] = useState('agent');
  const [subscriptionTier, setSubscriptionTier] = useState<SubscriptionTier>('free');
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Navigation States (Stack Order)
  const [viewingConnectionsOf, setViewingConnectionsOf] = useState<User | null>(null);
  const [viewingChildProfile, setViewingChildProfile] = useState<User | null>(null); // For deeper navigation from Connections
  const [viewingProfile, setViewingProfile] = useState<User | null>(null);
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [viewingEvent, setViewingEvent] = useState<Event | null>(null);
  const [viewingGroupDetails, setViewingGroupDetails] = useState<Chat | null>(null);
  const [viewingGroupFeedId, setViewingGroupFeedId] = useState<string | null>(null);
  const [viewingChatId, setViewingChatId] = useState<string | null>(null);
  const [viewingVisitDetails, setViewingVisitDetails] = useState<Visit | null>(null); // To see people in a visit
    const [recentVisits, setRecentVisits] = useState<Visit[]>([]);
    const [visitsLoading, setVisitsLoading] = useState(false);
    const [activeVisitId, setActiveVisitId] = useState<string | null>(null);
    const [visitGroup, setVisitGroup] = useState<{ chat: any; memberCount: number; members: any[] } | null>(null);
    const dwellRef = useRef<{ center: { latitude: number; longitude: number }; startTime: number } | null>(null);
    const lastLocationPushAt = useRef<number | null>(null);
    const isCheckingInRef = useRef(false);

  // Real connections & user discovery
  const [realConnections, setRealConnections] = useState<User[]>([]);
  const [newChatUsers, setNewChatUsers] = useState<User[]>([]);
  const [newChatSearch, setNewChatSearch] = useState('');
  const [connectStatus, setConnectStatus] = useState<Record<string, string | null>>({});
  const [connectMeta, setConnectMeta] = useState<Record<string, { connectionId: string | null; isRequester: boolean }>>({});

  // Notifications
  const [notificationCount, setNotificationCount] = useState(0);
  const [showNotificationsPanel, setShowNotificationsPanel] = useState(false);

  // Overlays
  const [showNewChatOverlay, setShowNewChatOverlay] = useState(false);
  const [showNewCommunityOverlay, setShowNewCommunityOverlay] = useState(false);

  // Search
  const [searchResults, setSearchResults] = useState<React.ReactNode>(null);
  const [allChats, setAllChats] = useState<Chat[]>([]); // Need access to chats for search

  // Creation States
  const [createTopic, setCreateTopic] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createDate, setCreateDate] = useState('');
  const [createTime, setCreateTime] = useState('');
  const [createDuration, setCreateDuration] = useState('');
  const [createLocation, setCreateLocation] = useState('');
  const [createMinRating, setCreateMinRating] = useState(0);
  const [createInvitees, setCreateInvitees] = useState<string[]>([]);
  const [showLocPicker, setShowLocPicker] = useState(false);
  const [invitePickerOpen, setInvitePickerOpen] = useState(false);
  const [newCommunityName, setNewCommunityName] = useState('');
  const [newCommunityDesc, setNewCommunityDesc] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const createEventImageRef = useRef<HTMLInputElement>(null);
  const [createEventImageFile, setCreateEventImageFile] = useState<File | null>(null);
  const [createEventImagePreview, setCreateEventImagePreview] = useState<string | null>(null);
  const [isPublishingEvent, setIsPublishingEvent] = useState(false);

  const fetchEvents = async () => {
    try {
      const data: any[] = await apiClient.get('/events');
      // Normalise to match the Event type shape (startTime->time, locationName->location, imageUrl->image)
      const normalised = data.map((e: any) => ({
        ...e,
        time: e.startTime || e.time,
        location: e.locationName || e.formattedAddress || e.location || '',
        image: e.imageUrl || e.image || null,
        duration: e.durationMinutes ? `${e.durationMinutes} min` : (e.duration || ''),
      }));
      setEvents(normalised);
    } catch (error) {
      console.error('Error fetching events:', error);
    }
  };

    const fetchRecentVisits = async () => {
        try {
            setVisitsLoading(true);
            const data: any[] = await apiClient.get('/visits/recent');
            const normalized: Visit[] = (data || []).map((v: any) => ({
                id: v.id,
                placeName: v.placeName || 'Visited Place',
                timestamp: v.checkInTime || v.createdAt || new Date().toISOString(),
                endTime: v.checkOutTime || undefined,
                description: v.formattedAddress || '',
                category: v.category || 'Visited',
                attendees: [],
                groups: [],
                latitude: v.latitude,
                longitude: v.longitude,
                placeId: v.placeId,
                formattedAddress: v.formattedAddress,
                checkInTime: v.checkInTime,
                checkOutTime: v.checkOutTime,
            }));
            setRecentVisits(normalized);
        } catch (error) {
            console.error('Error fetching recent visits:', error);
        } finally {
            setVisitsLoading(false);
        }
    };

    const loadNearbyPeople = async (visit: Visit) => {
        try {
            const people: any[] = await apiClient.get(`/visits/${visit.id}/nearby`);
            setViewingVisitDetails({
                ...visit,
                attendees: (people || []).map((p: any) => ({
                    id: p.id,
                    name: p.name,
                    avatar: p.avatar || 'https://picsum.photos/200',
                    bio: p.bio || '',
                    interests: [],
                    profession: p.profession || '',
                    distanceMeters: p.distanceMeters,
                })),
            });
        } catch (error) {
            console.error('Error loading nearby people:', error);
        }
    };

  // Auto-refresh connection status whenever a profile is opened
  useEffect(() => {
    if (viewingProfile) loadConnectionStatus(viewingProfile.id);
  }, [viewingProfile?.id]);

  useEffect(() => {
    if (viewingChildProfile) loadConnectionStatus(viewingChildProfile.id);
  }, [viewingChildProfile?.id]);

  useEffect(() => {
    if (!authUser) return; // don't fetch until logged in
    fetchEvents();
    // Load real connections
    chatService.getMyConnections().then(setRealConnections).catch(() => {});
    // Load unread notification count
    chatService.getUnreadNotificationCount().then(setNotificationCount).catch(() => {});
    // Listen for real-time notifications via socket
    const unsubNotif = chatService.onNotification(() => {
      setNotificationCount(prev => prev + 1);
    });
    // Subscribe globally to chats for search purposes
    const unsubscribe = chatService.subscribeChats(setAllChats);
    return () => { unsubscribe(); unsubNotif(); };
  }, [authUser]);

    useEffect(() => {
        if (!authUser || activeTab !== 'visits') return;
        fetchRecentVisits();
    }, [authUser, activeTab]);

    useEffect(() => {
        if (!authUser || activeTab !== 'visits') return;
        if (!navigator.geolocation) return;

        const watchId = navigator.geolocation.watchPosition(
            async (position) => {
                const now = Date.now();
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                const minIntervalMs = 30 * 1000; // push every 30 s while on visits tab
                const intervalOk = !lastLocationPushAt.current || now - lastLocationPushAt.current >= minIntervalMs;
                if (intervalOk) {
                    try {
                        await apiClient.put('/users/location', { latitude, longitude });
                        lastLocationPushAt.current = now;
                    } catch (error) {
                        console.error('Failed to push location:', error);
                    }
                }

                if (!dwellRef.current) {
                    dwellRef.current = { center: { latitude, longitude }, startTime: now };
                    return;
                }

                const distanceMeters = haversineMeters(
                    dwellRef.current.center.latitude,
                    dwellRef.current.center.longitude,
                    latitude,
                    longitude,
                );

                const dwellRadiusMeters = 50;
                const minDurationMs = 10 * 60 * 1000; // 10 minutes

                if (distanceMeters <= dwellRadiusMeters) {
                    const duration = now - dwellRef.current.startTime;
                    if (duration >= minDurationMs && !activeVisitId && !isCheckingInRef.current) {
                        isCheckingInRef.current = true;
                        try {
                            const visit: any = await apiClient.post('/visits/checkin', {
                                placeName: 'Visited Place',
                                latitude,
                                longitude,
                                category: 'visited',
                                checkInTime: new Date(dwellRef.current.startTime).toISOString(),
                                skipVerification: true,
                            });
                            setActiveVisitId(visit?.id ?? null);
                            fetchRecentVisits();
                            // Create/update location group
                            if (visit?.id) {
                                try {
                                    const group = await apiClient.post<any>(`/visits/${visit.id}/group`);
                                    setVisitGroup(group);
                                } catch (e) {
                                    console.error('Failed to create visit group:', e);
                                }
                            }
                        } catch (error) {
                            console.error('Failed to check in:', error);
                        } finally {
                            isCheckingInRef.current = false;
                        }
                    } else if (duration >= minDurationMs && activeVisitId) {
                        // Refresh group members periodically while still at location
                        try {
                            const group = await apiClient.post<any>(`/visits/${activeVisitId}/group`);
                            setVisitGroup(group);
                        } catch {}
                    }
                    return;
                }

                if (activeVisitId) {
                    try {
                        await apiClient.post(`/visits/${activeVisitId}/checkout`);
                    } catch (error) {
                        console.error('Failed to check out:', error);
                    }
                    setActiveVisitId(null);
                    setVisitGroup(null);
                    fetchRecentVisits();
                }

                dwellRef.current = { center: { latitude, longitude }, startTime: now };
            },
            (error) => {
                console.error('Geolocation error:', error);
            },
            {
                enableHighAccuracy: true,
                maximumAge: 10000,
                timeout: 15000,
            },
        );

        return () => navigator.geolocation.clearWatch(watchId);
    }, [authUser, activeTab, activeVisitId]);

  // ── Auth Gate ──────────────────────────────────────────────────────────────
  if (!authUser) {
    return authScreen === 'login'
      ? <LoginScreen onLogin={handleLogin} onNavigateRegister={() => setAuthScreen('register')} />
      : <RegisterScreen onRegister={handleLogin} onNavigateLogin={() => setAuthScreen('login')} />;
  }

  // ── Profile Completion Gate ───────────────────────────────────────────────
  if (isCompletingProfile) {
    return (
      <ProfileCompletionScreen
        user={authUser}
        onComplete={handleProfileCompletion}
      />
    );
  }

  const currentUser: User = authUserToUser(authUser);

  const handleViewProfile = (user: User) => {
      // Logic to support "Back button flow on Connections screen"
      // If we are currently viewing the connections list, we open the profile as a "child" profile
      // so when we close it, we reveal the connections list again.
      if (viewingConnectionsOf) {
          setViewingChildProfile(user);
      } else {
          setViewingProfile(user);
      }
  };

  const handleStartChat = async (user: User) => { 
      const chatId = await chatService.startDirectChat(user);
      setViewingChatId(chatId);
      
      // Clear all other overlays to focus on chat
      setViewingChildProfile(null);
      setViewingConnectionsOf(null);
      setViewingProfile(null);
      setViewingGroupDetails(null);
      setViewingGroupFeedId(null);
      setViewingEvent(null);
      setViewingVisitDetails(null);
      setShowNewChatOverlay(false);
      setActiveTab('chat');
  };

  const handleConnect = async (user: User) => {
      const current = connectStatus[user.id];
      if (current === 'pending') { alert('Connection request already sent.'); return; }
      if (current === 'accepted') { alert('You are already connected.'); return; }
      try {
          const conn = await chatService.sendConnectionRequest(user.id);
          setConnectStatus(prev => ({ ...prev, [user.id]: 'pending' }));
          setConnectMeta(prev => ({ ...prev, [user.id]: { connectionId: conn?.id ?? null, isRequester: true } }));
          alert(`Connection request sent to ${user.name}!`);
      } catch (err: any) {
          if (err.message?.includes('already exists')) {
              // Refresh from server so we get the real connectionId
              const result = await chatService.getConnectionStatus(user.id);
              setConnectStatus(prev => ({ ...prev, [user.id]: result.status }));
              setConnectMeta(prev => ({ ...prev, [user.id]: { connectionId: result.connectionId, isRequester: result.isRequester } }));
              alert('Connection request already sent.');
          } else {
              alert(err.message || 'Failed to send connection request.');
          }
      }
  };

  const handleAcceptConnection = async (userId: string, connectionId: string) => {
      try {
          await chatService.acceptConnection(connectionId);
          setConnectStatus(prev => ({ ...prev, [userId]: 'accepted' }));
          setConnectMeta(prev => ({ ...prev, [userId]: { connectionId, isRequester: false } }));
          chatService.getMyConnections().then(setRealConnections).catch(() => {});
          alert('Connection accepted!');
      } catch (err: any) {
          alert(err.message || 'Failed to accept connection.');
      }
  };

  const handleDeclineConnection = async (userId: string, connectionId: string) => {
      try {
          await chatService.declineConnection(connectionId);
          setConnectStatus(prev => ({ ...prev, [userId]: 'declined' }));
      } catch (err: any) {
          alert(err.message || 'Failed to decline connection.');
      }
  };

  const loadConnectionStatus = async (userId: string) => {
      try {
          const result = await chatService.getConnectionStatus(userId);
          setConnectStatus(prev => ({ ...prev, [userId]: result.status }));
          setConnectMeta(prev => ({ ...prev, [userId]: { connectionId: result.connectionId, isRequester: result.isRequester } }));
      } catch {
          // silently ignore
      }
  };

  const handleCreateCommunity = async () => {
      if(!newCommunityName.trim()) return;
      const id = await chatService.createGroup(newCommunityName, newCommunityDesc);
      setViewingGroupFeedId(id);
      setShowNewCommunityOverlay(false);
      setNewCommunityName('');
      setNewCommunityDesc('');
      setActiveTab('chat');
  };
  
  const handleCreateEventFromGroup = () => {
      // Do NOT clear viewingGroupDetails so back button works
      setIsCreatingEvent(true);
  };

  const handleVisitClick = (visit: Visit) => {
      setViewingVisitDetails(visit);
      loadNearbyPeople(visit);
  };

  const getVisibleAttendeesCount = () => {
      if (subscriptionTier === 'pro') return 1000;
      if (subscriptionTier === 'basic') return 10;
      return 5;
  };

  const handleSearch = async (query: string) => {
      if (!query.trim()) {
          setSearchResults(null);
          return;
      }
      const lowerQ = query.toLowerCase();
      
      const matchedEvents = MOCK_EVENTS.filter(e => e.title.toLowerCase().includes(lowerQ));
      const matchedGroups = allChats.filter(c => c.type === 'group' && c.name.toLowerCase().includes(lowerQ));

      const renderResults = (people: User[]) => {
          const filteredPeople = people.filter(p => p.id !== authUser?.id);
          setSearchResults(
              <div className="p-2 space-y-2">
                  {matchedEvents.length > 0 && (
                      <div>
                          <h4 className="text-xs font-bold text-gray-500 uppercase px-2 mb-1">Events</h4>
                          {matchedEvents.map(e => (
                              <div key={e.id} onClick={() => { setViewingEvent(e); setSearchResults(null); }} className="p-2 hover:bg-gray-50 rounded cursor-pointer flex items-center">
                                  <span className="mr-2">📅</span> <span className="text-sm text-gray-800">{e.title}</span>
                              </div>
                          ))}
                      </div>
                  )}
                  {matchedGroups.length > 0 && (
                      <div>
                          <h4 className="text-xs font-bold text-gray-500 uppercase px-2 mb-1">Communities</h4>
                          {matchedGroups.map(g => (
                              <div key={g.id} onClick={() => { setViewingGroupFeedId(g.id); setSearchResults(null); }} className="p-2 hover:bg-gray-50 rounded cursor-pointer flex items-center">
                                  <img src={g.avatar} className="w-6 h-6 rounded-full mr-2"/> <span className="text-sm text-gray-800">{g.name}</span>
                              </div>
                          ))}
                      </div>
                  )}
                  {filteredPeople.length > 0 && (
                      <div>
                           <h4 className="text-xs font-bold text-gray-500 uppercase px-2 mb-1">People</h4>
                           {filteredPeople.map(p => (
                              <div key={p.id} onClick={() => { handleViewProfile(p); setSearchResults(null); }} className="p-2 hover:bg-gray-50 rounded cursor-pointer flex items-center">
                                  <img src={p.avatar} className="w-6 h-6 rounded-full mr-2"/> <span className="text-sm text-gray-800">{p.name}</span>
                              </div>
                          ))}
                      </div>
                  )}
                  {matchedEvents.length === 0 && filteredPeople.length === 0 && matchedGroups.length === 0 && (
                      <div className="p-4 text-center text-sm text-gray-500">No results found.</div>
                  )}
              </div>
          );
      };

      // Show events & groups immediately; fetch real users async
      renderResults([]);
      try {
          const people = await chatService.searchUsers(query);
          renderResults(people);
      } catch {
          // keep showing without people
      }
  };

  const handleUploadClick = () => {
      fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !authUser) return;
      try {
          const formData = new FormData();
          formData.append('avatar', file);
          const updated: any = await apiClient.upload(`/users/${authUser.id}/avatar`, formData);
          if (updated?.avatar) {
              // Add to photos array too so the profile photo grid updates
              const existingPhotos: string[] = webAuthService.getUser()?.photos || [];
              const newPhotos = existingPhotos.includes(updated.avatar)
                  ? existingPhotos
                  : [...existingPhotos, updated.avatar];
              webAuthService.updateStoredUser({ avatar: updated.avatar, photos: newPhotos });
              setAuthUser(webAuthService.getUser());
          }
          alert('Photo uploaded successfully!');
      } catch (err: any) {
          alert(err.message || 'Failed to upload photo');
      }
      e.target.value = '';
  };

  // formatChatTime is defined at module level (above App)

  // --- SCREENS ---

  const AIAgentTab = () => {
    const [messages, setMessages] = useState<Message[]>([
      { id: '0', senderId: 'ai', text: "Hi Alex! I'm your social agent. What's on your mind today?", timestamp: new Date().toISOString(), isAi: true }
    ]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [suggestions, setSuggestions] = useState<string[]>([
      "Find events near me",
      "Who is at Philz?",
      "Create a study group",
      "Plan a dinner tonight"
    ]);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async (text: string) => {
      if (!text.trim()) return;
      const userMsg: Message = { id: Date.now().toString(), senderId: 'me', text: text, timestamp: new Date().toISOString(), isAi: false };
      setMessages(prev => [...prev, userMsg]);
      setInputText('');
      setIsLoading(true);

      try {
        const response: AIResponse = await sendMessageToGemini(text);
        const aiMsg: Message = { id: (Date.now() + 1).toString(), senderId: 'ai', text: response.message, timestamp: new Date().toISOString(), isAi: true };
        setMessages(prev => [...prev, aiMsg]);
        if (response.suggested_actions?.length) setSuggestions(response.suggested_actions);
        if (response.proposals?.length) {
          const proposalText = response.proposals.map(p => `📅 **${p.title}**\n📍 ${p.location}`).join('\n\n');
          setMessages(prev => [...prev, { id: (Date.now() + 2).toString(), senderId: 'ai', text: `Found options:\n\n${proposalText}`, timestamp: new Date().toISOString(), isAi: true }]);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };

    return (
      <div className="flex flex-col h-full bg-white">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.isAi ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm shadow-sm ${msg.isAi ? 'bg-gradient-to-br from-indigo-50 to-blue-50 text-gray-800' : 'bg-green-100 text-gray-900'}`}>
                <div className="whitespace-pre-wrap">{msg.text}</div>
              </div>
            </div>
          ))}
          {isLoading && <div className="text-gray-400 text-xs px-4">AI is thinking...</div>}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-3 border-t bg-white safe-pb">
          <div className="flex gap-2 overflow-x-auto no-scrollbar mb-3 px-1">
             {suggestions.map(s => <button key={s} onClick={() => handleSend(s)} className="whitespace-nowrap bg-blue-50 text-blue-600 text-xs font-medium px-3 py-1.5 rounded-full border border-blue-100">{s}</button>)}
          </div>
          <div className="flex items-center bg-gray-100 rounded-full px-4 py-2">
            <input type="text" className="flex-1 bg-transparent outline-none text-sm" placeholder="Type a command..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend(inputText)} />
            <button onClick={() => handleSend(inputText)} className="ml-2 text-blue-600">➤</button>
          </div>
        </div>
      </div>
    );
  };

  const VisitsTab = () => {
      const liveVisit = recentVisits.find((v) => !v.checkOutTime);
      const [isManualCheckingIn, setIsManualCheckingIn] = useState(false);
      const [checkinError, setCheckinError] = useState('');

      const handleManualCheckin = async () => {
          setIsManualCheckingIn(true);
          setCheckinError('');
          try {
              // 1. Get coordinates — try high accuracy, fall back to low accuracy, then IP
              let latitude: number | null = null;
              let longitude: number | null = null;
              const getPosition = (highAccuracy: boolean): Promise<GeolocationPosition> =>
                  new Promise((res, rej) =>
                      navigator.geolocation.getCurrentPosition(res, rej, {
                          enableHighAccuracy: highAccuracy,
                          timeout: 20000,   // 20 s — enough time for the permission dialog
                          maximumAge: 0,    // always get a fresh position
                      })
                  );
              try {
                  const pos = await getPosition(true);
                  latitude = pos.coords.latitude;
                  longitude = pos.coords.longitude;
              } catch {
                  try {
                      // Low accuracy fallback (WiFi/cell)
                      const pos = await getPosition(false);
                      latitude = pos.coords.latitude;
                      longitude = pos.coords.longitude;
                  } catch (geoErr: any) {
                      if (geoErr?.code === 1) {
                          setCheckinError('Location permission denied. Please allow location access in your browser settings.');
                          return;
                      }
                      // IP-based fallback
                      try {
                          const ipRes = await fetch('https://ip-api.com/json/?fields=lat,lon,city,regionName');
                          const ipData = await ipRes.json();
                          if (ipData.lat && ipData.lon) {
                              latitude = ipData.lat;
                              longitude = ipData.lon;
                          }
                      } catch {}
                  }
              }

              if (latitude === null || longitude === null) {
                  setCheckinError('Could not detect your location. Please allow location access and try again.');
                  return;
              }

              // 2. Reverse geocode using OpenStreetMap Nominatim
              let placeName = 'Current Location';
              if (latitude !== 0 || longitude !== 0) {
                  try {
                      const geoRes = await fetch(
                          `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`,
                          { headers: { 'Accept-Language': 'en' } }
                      );
                      const data = await geoRes.json();
                      placeName =
                          data.name ||
                          (data.address?.road && data.address?.suburb
                              ? `${data.address.road}, ${data.address.suburb}`
                              : data.address?.road || data.display_name?.split(',')[0]) ||
                          'Current Location';
                  } catch {}
              }

              // 3. Check in with the resolved place name
              const visit: any = await apiClient.post('/visits/checkin', {
                  placeName,
                  latitude,
                  longitude,
                  category: 'visited',
                  checkInTime: new Date().toISOString(),
                  skipVerification: true,
              });
              setActiveVisitId(visit?.id ?? null);
              fetchRecentVisits();
              if (visit?.id) {
                  try {
                      const group = await apiClient.post<any>(`/visits/${visit.id}/group`);
                      setVisitGroup(group);
                  } catch {}
              }
          } catch (e: any) {
              // If it's an auth error, let the logout event handle redirect
              if (e?.message?.includes('Session expired') || e?.message?.includes('log in')) return;
              console.error('Check-in error:', e);
              setCheckinError(`Check-in failed: ${e?.message || 'Unknown error'}`);
          } finally {
              setIsManualCheckingIn(false);
          }
      };

      const handleCheckout = async () => {
          if (!activeVisitId) return;
          try {
              await apiClient.post(`/visits/${activeVisitId}/checkout`);
          } catch {}
          setActiveVisitId(null);
          setVisitGroup(null);
          fetchRecentVisits();
      };

      return (
          <div className="flex flex-col h-full bg-gray-50">
              <div className="flex-1 overflow-y-auto p-4 space-y-6 pt-6">

                  {/* Location Group Card — pinned at top when group exists */}
                  {visitGroup && visitGroup.chat && (
                    <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl p-5 text-white shadow-md">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">👥</span>
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest opacity-80">Location Group</p>
                            <h3 className="font-bold text-lg leading-tight">{visitGroup.chat.name}</h3>
                          </div>
                        </div>
                        <span className="bg-white/20 text-white text-sm font-bold px-3 py-1 rounded-full">
                          {visitGroup.memberCount} {visitGroup.memberCount === 1 ? 'person' : 'people'}
                        </span>
                      </div>
                      <div className="flex -space-x-2 mb-4">
                        {visitGroup.members.slice(0, 6).map((m: any) => (
                          m.avatar
                            ? <img key={m.id} src={m.avatar} className="w-8 h-8 rounded-full border-2 border-white object-cover" alt={m.name} />
                            : <div key={m.id} className="w-8 h-8 rounded-full border-2 border-white bg-indigo-300 flex items-center justify-center text-xs font-bold text-white">
                                {m.name?.charAt(0) ?? '?'}
                              </div>
                        ))}
                        {visitGroup.memberCount > 6 && (
                          <div className="w-8 h-8 rounded-full border-2 border-white bg-white/30 flex items-center justify-center text-xs font-bold text-white">
                            +{visitGroup.memberCount - 6}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => setViewingChatId(visitGroup.chat.id)}
                        className="w-full bg-white text-indigo-600 font-bold py-2 rounded-xl text-sm hover:bg-indigo-50 transition-colors"
                      >
                        Open Group Chat →
                      </button>
                    </div>
                  )}

                  {/* Manual Check-in UI — shown when no active visit */}
                  {!liveVisit && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                      <button
                        onClick={handleManualCheckin}
                        disabled={isManualCheckingIn}
                        className="w-full p-5 flex flex-col items-center gap-2 hover:bg-gray-50 transition-colors disabled:opacity-60"
                      >
                        {isManualCheckingIn ? (
                          <>
                            <span className="text-3xl animate-pulse">📍</span>
                            <span className="text-base font-bold text-gray-800">Detecting your location...</span>
                            <span className="text-sm text-gray-400">Getting place name</span>
                          </>
                        ) : (
                          <>
                            <span className="text-3xl">📍</span>
                            <span className="text-base font-bold text-gray-800">Check In Here</span>
                            <span className="text-sm text-gray-400">Auto-detects your location & place name</span>
                          </>
                        )}
                      </button>
                      {checkinError && (
                        <p className="px-5 pb-4 text-xs text-red-500 text-center">{checkinError}</p>
                      )}
                    </div>
                  )}

                  {/* Live Location Card */}
                  {liveVisit && (
                    <div 
                        onClick={() => handleVisitClick(liveVisit)}
                        className="bg-white p-5 rounded-2xl shadow-sm border border-blue-100 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-transform"
                    >
                         <div className="absolute top-0 right-0 w-20 h-20 bg-blue-50 rounded-bl-full -mr-4 -mt-4 opacity-50"></div>
                        <div className="flex items-start justify-between relative z-10">
                            <div>
                                <div className="flex items-center space-x-2 mb-1">
                                    <span className="relative flex h-3 w-3">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                                    </span>
                                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">Live Now</span>
                                </div>
                                <h2 className="text-xl font-bold text-gray-900">{liveVisit.placeName}</h2>
                                <p className="text-sm text-gray-500">{liveVisit.description || liveVisit.formattedAddress || 'Nearby area'}</p>
                            </div>
                            <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
                                <span className="text-xs font-bold block text-center">{visitGroup?.memberCount ?? '—'}</span>
                                <span className="text-[10px] uppercase">People</span>
                            </div>
                        </div>
                        <div className="mt-4 pt-4 border-t flex justify-between items-center">
                            <div className="text-blue-600 text-sm font-medium flex items-center">
                                See nearby people <span className="ml-1">→</span>
                            </div>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleCheckout(); }}
                              className="text-xs text-red-500 font-semibold border border-red-200 rounded-lg px-3 py-1 hover:bg-red-50 transition-colors"
                            >
                              Check Out
                            </button>
                        </div>
                    </div>
                  )}

                  {/* Past Visits List */}
                  <div>
                      <h3 className="text-sm font-bold text-gray-500 mb-3 uppercase tracking-wider">Recent Visits</h3>
                      <div className="bg-white rounded-xl shadow-sm divide-y">
                          {visitsLoading && (
                            <div className="p-4 text-sm text-gray-500">Loading visits...</div>
                          )}
                          {!visitsLoading && recentVisits.length === 0 && (
                            <div className="p-4 text-sm text-gray-500">No visits in the last 24 hours.</div>
                          )}
                          {recentVisits.map(visit => (
                              <div key={visit.id} onClick={() => handleVisitClick(visit)} className="p-4 flex items-center justify-between active:bg-gray-50 transition-colors cursor-pointer">
                                  <div className="flex items-center space-x-3">
                                      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-xl">📍</div>
                                      <div>
                                          <p className="font-medium text-sm text-gray-900">{visit.placeName}</p>
                                          <p className="text-xs text-gray-500">{new Date(visit.timestamp).toLocaleTimeString()} • tap for nearby people</p>
                                      </div>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  const ChatTabPlaceholder = null; // ChatTab is now defined at module level — see top of file

  const EventsTab = () => {
      const [eventTab, setEventTab] = useState<'suggested' | 'my_upcoming' | 'my_past'>('suggested');
      
      const now = new Date();
      const upcomingEvents = events.filter(e => new Date(e.time) > now);
      const pastEvents = events.filter(e => new Date(e.time) <= now);
      
      const displayedEvents = eventTab === 'suggested' ? events : (eventTab === 'my_upcoming' ? upcomingEvents : pastEvents);

      return (
          <div className="flex flex-col h-full bg-gray-50">
               <div className="px-4 py-3 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center justify-between pt-4">
                  <div className="flex space-x-4 text-sm font-medium text-gray-500 pb-0.5 overflow-x-auto no-scrollbar flex-1 mr-2">
                      <button onClick={() => setEventTab('suggested')} className={`whitespace-nowrap ${eventTab === 'suggested' ? 'text-black border-b-2 border-black pb-2' : 'pb-2'}`}>Suggested</button>
                      <button onClick={() => setEventTab('my_upcoming')} className={`whitespace-nowrap ${eventTab === 'my_upcoming' ? 'text-black border-b-2 border-black pb-2' : 'pb-2'}`}>Upcoming</button>
                      <button onClick={() => setEventTab('my_past')} className={`whitespace-nowrap ${eventTab === 'my_past' ? 'text-black border-b-2 border-black pb-2' : 'pb-2'}`}>Past</button>
                  </div>
                  <button onClick={() => setIsCreatingEvent(true)} className="text-blue-600 text-sm font-medium hover:bg-blue-50 px-3 py-1 rounded-full transition-colors whitespace-nowrap">+ Create</button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {displayedEvents.length === 0 && (
                      <div className="text-center text-gray-400 mt-10">No events yet. Be the first to create one!</div>
                  )}
                  {displayedEvents.map(event => (
                      <div key={event.id} onClick={() => setViewingEvent(event)} className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col cursor-pointer">
                          <div className="h-32 relative">
                              <img src={event.image || `https://picsum.photos/seed/${event.id}/800/400`} className="w-full h-full object-cover" alt="cover" />
                              <div className="absolute bottom-2 left-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-bold text-blue-900">{event.category}</div>
                          </div>
                          <div className="p-4">
                              <h3 className="font-bold text-gray-900 text-lg">{event.title}</h3>
                              <p className="text-sm text-gray-500 mt-1">🕒 {new Date(event.time).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'})} {event.duration && `• ${event.duration}`}</p>
                              <p className="text-sm text-gray-500 mt-1">📍 {event.location}</p>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      )
  }

  const ProfileTab = () => {
      const [isEditing, setIsEditing] = useState(false);
      const [editName, setEditName] = useState(currentUser.name);
      const [editProfession, setEditProfession] = useState(currentUser.profession ?? '');
      const [editBio, setEditBio] = useState(currentUser.bio ?? '');
      const [editDob, setEditDob] = useState(currentUser.dob ?? '');
      const [editGender, setEditGender] = useState(currentUser.gender ?? '');
      const [editEducation, setEditEducation] = useState(currentUser.education ?? '');
      const [photos, setPhotos] = useState<string[]>(currentUser.photos || []);
      const [interests, setInterests] = useState<Record<string, number>>(currentUser.interestRatings || {});
      const [newInterest, setNewInterest] = useState('');

      // Sync photos whenever authUser.photos is updated from outside (e.g. after avatar upload)
      useEffect(() => {
          setPhotos(currentUser.photos || []);
      }, [currentUser.photos?.join(',')]);

      const handleSave = () => {
          webAuthService.updateStoredUser({
              name: editName,
              profession: editProfession,
              bio: editBio,
              dob: editDob,
              gender: editGender,
              education: editEducation,
              photos,
              avatar: photos.length > 0 ? photos[0] : currentUser.avatar,
              interests: interests as Record<string, number>,
          });
          setAuthUser(webAuthService.getUser());
          setIsEditing(false);
      };

      const shufflePhotos = () => {
          setPhotos([...photos].sort(() => 0.5 - Math.random()));
      };

      const removePhoto = (index: number) => {
          setPhotos(photos.filter((_, i) => i !== index));
      };

      const addPhoto = () => {
          fileInputRef.current?.click();
      };

      const removeInterest = (key: string) => {
          const newInterests = { ...interests };
          delete newInterests[key];
          setInterests(newInterests);
      };

      const addInterest = () => {
          if(newInterest.trim()) {
              setInterests({ ...interests, [newInterest.trim()]: 5 });
              setNewInterest('');
          }
      };

      return (
          <div className="flex flex-col h-full bg-white">
              {/* Removed Header */}
              <div className="flex-1 overflow-y-auto p-4 pt-6">
                   <div className="flex items-start justify-between mb-6">
                       <div className="flex-1 mr-2">
                           {isEditing ? <input value={editName} onChange={e=>setEditName(e.target.value)} className="text-2xl font-bold text-gray-900 border-b w-full mb-1 outline-none bg-white"/> : <h2 className="text-2xl font-bold text-gray-900">{editName}{currentUser.age ? `, ${currentUser.age}` : ''}</h2>}
                           {isEditing ? <input value={editProfession} onChange={e=>setEditProfession(e.target.value)} className="text-gray-500 font-medium border-b w-full outline-none bg-white"/> : <p className="text-gray-500 font-medium">{editProfession}</p>}
                           <div className="flex items-center mt-2 space-x-2">
                               <button onClick={() => setViewingConnectionsOf(currentUser)} className="text-sm font-bold text-blue-600 hover:underline">{realConnections.length} Connections</button>
                           </div>
                           <div className="flex items-center mt-2">
                               <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded uppercase font-bold tracking-wider mr-2">{subscriptionTier} Plan</span>
                               {subscriptionTier === 'free' && <button onClick={() => setShowPremiumModal(true)} className="text-xs bg-gradient-to-r from-purple-500 to-indigo-600 text-white px-3 py-1 rounded-full font-bold">Upgrade</button>}
                           </div>
                       </div>
                       <button onClick={() => isEditing ? handleSave() : setIsEditing(true)} className="text-blue-600 font-medium text-sm mt-2">{isEditing ? 'Save' : 'Edit'}</button>
                   </div>
                   
                   {/* Photos Section */}
                   <div className="mb-2 flex justify-between items-center">
                        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Photos</h3>
                        {isEditing && (
                            <div className="space-x-2">
                                <button onClick={shufflePhotos} className="text-xs text-blue-600 font-bold">Shuffle</button>
                                <button onClick={addPhoto} className="text-xs text-green-600 font-bold">+ Add</button>
                            </div>
                        )}
                   </div>
                   {/* Hidden file input for profile photos - triggers avatar upload */}
                   <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                   <div className="grid grid-cols-3 gap-2 mb-6">
                       {photos.map((url, i) => (
                           <div key={i} className={`relative rounded-xl overflow-hidden bg-gray-100 ${i===0 ? 'col-span-2 row-span-2 aspect-[1]' : 'aspect-[1]'}`}>
                               <img src={url} className="w-full h-full object-cover" alt="pic"/>
                               {isEditing && (
                                   <button onClick={() => removePhoto(i)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shadow-md">&times;</button>
                               )}
                           </div>
                       ))}
                       {photos.length < 6 && isEditing && (
                            <div className="aspect-[1] bg-gray-100 rounded-xl flex items-center justify-center cursor-pointer text-gray-400" onClick={addPhoto}>
                                <span className="text-2xl">+</span>
                            </div>
                       )}
                   </div>

                   {/* Interests Section */}
                   <div className="mb-6">
                       <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Interests</h3>
                       <div className="space-y-2">
                           {Object.entries(interests).map(([interest, rating]) => (
                               <div key={interest} className="flex items-center justify-between bg-gray-50 p-2 rounded-lg">
                                   <span className="text-sm font-medium">{interest}</span>
                                   <div className="flex items-center space-x-2">
                                        <div className="flex text-yellow-400 text-sm">{'★'.repeat(rating as number)}{'☆'.repeat(5-(rating as number))}</div>
                                        {isEditing && <button onClick={() => removeInterest(interest)} className="text-gray-400 hover:text-red-500 text-xs ml-2">Remove</button>}
                                   </div>
                               </div>
                           ))}
                       </div>
                       {isEditing && (
                           <div className="mt-2 flex space-x-2">
                               <input value={newInterest} onChange={e=>setNewInterest(e.target.value)} className="bg-white border rounded px-2 py-1 text-sm flex-1 outline-none text-gray-900" placeholder="Add interest..." />
                               <button onClick={addInterest} className="bg-black text-white px-3 py-1 rounded text-xs font-bold">Add</button>
                           </div>
                       )}
                   </div>

                   <div className="mb-6">
                       <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">About</h3>
                       {isEditing ? <textarea value={editBio} onChange={e=>setEditBio(e.target.value)} className="w-full border rounded-lg p-2 text-sm h-24 bg-white text-gray-900"/> : <p className="text-gray-800 leading-relaxed text-sm">{editBio || 'No bio added'}</p>}
                   </div>

                   {/* Profile Details Section */}
                   <div className="mb-6 bg-gray-50 p-4 rounded-xl space-y-4">
                       <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Details</h3>
                       
                       {/* Date of Birth */}
                       <div>
                           <label className="block text-xs font-bold text-gray-600 mb-1">Date of Birth</label>
                           {isEditing ? (
                               <input 
                                   type="date" 
                                   value={editDob} 
                                   onChange={(e) => setEditDob(e.target.value)} 
                                   className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white text-gray-900"
                               />
                           ) : (
                               <p className="text-sm text-gray-800">{editDob || 'Not specified'}</p>
                           )}
                       </div>

                       {/* Gender */}
                       <div>
                           <label className="block text-xs font-bold text-gray-600 mb-1">Gender</label>
                           {isEditing ? (
                               <select 
                                   value={editGender} 
                                   onChange={(e) => setEditGender(e.target.value)} 
                                   className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white text-gray-900"
                               >
                                   <option value="">Select gender</option>
                                   <option value="Male">Male</option>
                                   <option value="Female">Female</option>
                                   <option value="Non-binary">Non-binary</option>
                                   <option value="Prefer not to say">Prefer not to say</option>
                               </select>
                           ) : (
                               <p className="text-sm text-gray-800">{editGender || 'Not specified'}</p>
                           )}
                       </div>

                       {/* Education */}
                       <div>
                           <label className="block text-xs font-bold text-gray-600 mb-1">Education</label>
                           {isEditing ? (
                               <select 
                                   value={editEducation} 
                                   onChange={(e) => setEditEducation(e.target.value)} 
                                   className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white text-gray-900"
                               >
                                   <option value="">Select education</option>
                                   <option value="High School">High School</option>
                                   <option value="Associate Degree">Associate Degree</option>
                                   <option value="Bachelor Degree">Bachelor Degree</option>
                                   <option value="Master Degree">Master Degree</option>
                                   <option value="PhD">PhD</option>
                                   <option value="Other">Other</option>
                               </select>
                           ) : (
                               <p className="text-sm text-gray-800">{editEducation || 'Not specified'}</p>
                           )}
                       </div>
                   </div>

                   {/* Logout */}
                   <button
                     onClick={handleLogout}
                     className="w-full mt-4 mb-8 border border-red-300 text-red-500 font-semibold py-3 rounded-xl hover:bg-red-50 transition-colors"
                   >
                     Sign Out
                   </button>
              </div>
          </div>
      )
  }

  // --- RENDERING LOGIC (Priority Ordered Stack) ---

  // 1. Premium Modal (Highest)
  if (showPremiumModal) {
      return (
        <React.Fragment>
            <Layout activeTab={activeTab} onTabChange={setActiveTab} onSearch={handleSearch} searchResults={searchResults}>{/* Background */}</Layout>
            <PremiumModal currentTier={subscriptionTier} onClose={() => setShowPremiumModal(false)} onUpgrade={(tier) => { setSubscriptionTier(tier); setShowPremiumModal(false); }}/>
        </React.Fragment>
      );
  }
  // 2. New Chat / Community Overlays
  if (showNewChatOverlay || showNewCommunityOverlay) {
      // Load real users when overlay opens
      if ((showNewChatOverlay || showNewCommunityOverlay) && newChatUsers.length === 0) {
          chatService.searchUsers('').then(users => {
              setNewChatUsers(users.filter(u => u.id !== authUser?.id));
          }).catch(() => {});
      }

      const filteredNewChatUsers = newChatSearch.trim()
          ? newChatUsers.filter(u => u.name.toLowerCase().includes(newChatSearch.toLowerCase()))
          : newChatUsers;

      return (
          <div className="absolute inset-0 z-[100] bg-white flex flex-col h-full">
              <div className="px-4 py-4 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center">
                  <button onClick={() => { setShowNewChatOverlay(false); setShowNewCommunityOverlay(false); setNewChatSearch(''); }} className="text-gray-500 mr-3">← Back</button>
                  <h1 className="text-xl font-bold">{showNewChatOverlay ? 'New Chat' : 'New Community'}</h1>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                  {showNewCommunityOverlay && (
                      <div className="mb-6 space-y-4">
                          <input 
                            value={newCommunityName}
                            onChange={(e) => setNewCommunityName(e.target.value)}
                            className="w-full border p-3 rounded-lg outline-none bg-white text-gray-900" 
                            placeholder="Community Name"
                          />
                          <textarea 
                            value={newCommunityDesc}
                            onChange={(e) => setNewCommunityDesc(e.target.value)}
                            className="w-full border p-3 rounded-lg outline-none bg-white text-gray-900 h-24" 
                            placeholder="Description..."
                          />
                          <button onClick={handleCreateCommunity} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl">Create Community</button>
                      </div>
                  )}

                  <h3 className="font-bold text-gray-500 text-sm mb-2 uppercase">{showNewCommunityOverlay ? 'Add Members' : 'Find People'}</h3>
                  {/* Search bar for users */}
                  <input
                      value={newChatSearch}
                      onChange={e => setNewChatSearch(e.target.value)}
                      placeholder="Search by name..."
                      className="w-full bg-gray-100 rounded-full px-4 py-2 text-sm outline-none mb-3"
                  />
                  {filteredNewChatUsers.length === 0 && (
                      <p className="text-center text-sm text-gray-400 py-4">No users found. Try searching by name.</p>
                  )}
                  {filteredNewChatUsers.map(p => (
                      <div key={p.id} onClick={() => !showNewCommunityOverlay && handleStartChat(p)} className="flex items-center p-3 border-b border-gray-50 cursor-pointer hover:bg-gray-50">
                          <img src={p.avatar} className="w-10 h-10 rounded-full bg-gray-200 mr-3"/>
                          <div className="flex-1">
                              <h4 className="font-bold text-gray-900">{p.name}</h4>
                              <p className="text-xs text-gray-500">{p.profession ?? p.bio?.substring(0,40)}</p>
                          </div>
                          {showNewCommunityOverlay ? (
                              <button className="text-blue-600 text-sm font-bold">+ Add</button>
                          ) : (
                              <button className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full font-bold">Chat</button>
                          )}
                      </div>
                  ))}
              </div>
          </div>
      )
  }

  // 3. Child Profile (Deepest Level) - Viewing a profile FROM Connections list
  if (viewingChildProfile) {
      // Re-use logic for profile view
      const handleRateInterest = (interest: string) => {
          alert(`You rated ${viewingChildProfile.name} on ${interest}!`);
      };

      return (
          <div className="absolute inset-0 z-[90] bg-white flex flex-col h-full">
               <div className="px-4 py-4 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center"><button onClick={() => setViewingChildProfile(null)} className="text-gray-500 mr-3">← Back</button><h1 className="text-xl font-bold">Profile</h1></div>
              <div className="flex-1 overflow-y-auto p-4">
                 <div className="flex flex-col items-center mb-6">
                     <img src={viewingChildProfile.avatar} className="w-24 h-24 rounded-full bg-gray-200 mb-4 object-cover"/>
                     <h2 className="text-2xl font-bold text-gray-900">{viewingChildProfile.name}, {viewingChildProfile.age}</h2>
                     <p className="text-gray-500 font-medium">{viewingChildProfile.profession || 'Member'}</p>
                     {viewingChildProfile.distance && (
                         <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded mt-1">📍 {viewingChildProfile.distance} miles away</span>
                     )}
                     <p className="text-sm text-gray-500 font-medium mt-1">{viewingChildProfile.connectionsCount || 0} Connections</p>
                 </div>

                 {/* Profile Details Section */}
                 <div className="mb-6 bg-gray-50 p-4 rounded-xl space-y-3">
                     {viewingChildProfile.gender && (
                         <div className="flex justify-between items-center">
                             <span className="text-sm font-medium text-gray-600">Gender</span>
                             <span className="text-sm text-gray-900 font-medium">{viewingChildProfile.gender}</span>
                         </div>
                     )}
                     {viewingChildProfile.dob && (
                         <div className="flex justify-between items-center">
                             <span className="text-sm font-medium text-gray-600">Date of Birth</span>
                             <span className="text-sm text-gray-900 font-medium">{viewingChildProfile.dob}</span>
                         </div>
                     )}
                     {viewingChildProfile.education && (
                         <div className="flex justify-between items-center">
                             <span className="text-sm font-medium text-gray-600">Education</span>
                             <span className="text-sm text-gray-900 font-medium">{viewingChildProfile.education}</span>
                         </div>
                     )}
                     {viewingChildProfile.profession && (
                         <div className="flex justify-between items-center">
                             <span className="text-sm font-medium text-gray-600">Profession</span>
                             <span className="text-sm text-gray-900 font-medium">{viewingChildProfile.profession}</span>
                         </div>
                     )}
                 </div>
                 <div className="flex justify-center space-x-3 mb-8">
                     <button onClick={() => handleStartChat(viewingChildProfile)} className="bg-blue-600 text-white px-6 py-2 rounded-full font-bold shadow-md active:scale-95 transition-transform">Chat</button>
                     {(() => {
                         const status = connectStatus[viewingChildProfile.id];
                         const meta = connectMeta[viewingChildProfile.id];
                         const isPendingReceived = status === 'pending' && meta && !meta.isRequester && meta.connectionId;
                         if (isPendingReceived) {
                             return (
                                 <>
                                     <button onClick={() => handleAcceptConnection(viewingChildProfile.id, meta.connectionId!)} className="px-5 py-2 rounded-full font-bold bg-green-600 text-white active:scale-95 transition-transform">Accept</button>
                                     <button onClick={() => handleDeclineConnection(viewingChildProfile.id, meta.connectionId!)} className="px-5 py-2 rounded-full font-bold bg-gray-100 text-gray-700 border border-gray-200 active:scale-95 transition-transform">Decline</button>
                                 </>
                             );
                         }
                         return (
                             <button
                                 onClick={() => handleConnect(viewingChildProfile)}
                                 className={`px-6 py-2 rounded-full font-bold border active:scale-95 transition-transform ${
                                     status === 'accepted' ? 'bg-green-100 text-green-700 border-green-200' :
                                     status === 'pending' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                     'bg-gray-100 text-gray-900 border-gray-200'
                                 }`}
                                 onMouseEnter={() => loadConnectionStatus(viewingChildProfile.id)}
                             >
                                 {status === 'accepted' ? '✔ Connected' :
                                  status === 'pending' ? 'Pending...' : 'Connect'}
                             </button>
                         );
                     })()}
                 </div>
                  <div className="grid grid-cols-3 gap-2 mb-6">
                       {[0,1,2,3,4,5].map(i => (
                           <div key={i} className={`relative rounded-xl overflow-hidden bg-gray-100 aspect-[1]`}>
                               <img src={`https://picsum.photos/seed/${viewingChildProfile.id}${i}/200`} className="w-full h-full object-cover" alt="pic"/>
                           </div>
                       ))}
                   </div>
                 <div className="mb-6 bg-gray-50 p-4 rounded-xl">
                     <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Interests</h3>
                     <div className="space-y-3">
                         {Object.entries(viewingChildProfile.interestRatings || {}).map(([interest, rating]) => (
                             <div key={interest} className="flex justify-between items-center">
                                 <div><span className="font-medium text-gray-900">{interest}</span></div>
                                 <div className="flex items-center space-x-2">
                                     <div className="flex text-yellow-400 text-xs">{'★'.repeat(rating as number)}{'☆'.repeat(5-(rating as number))}</div>
                                     <button onClick={() => handleRateInterest(interest)} className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold active:bg-blue-200">+</button>
                                 </div>
                             </div>
                         ))}
                     </div>
                 </div>
                 {viewingChildProfile.bio && (
                     <div className="mb-6 bg-gray-50 p-4 rounded-xl">
                         <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">About</h3>
                         <p className="text-gray-800 leading-relaxed text-sm">{viewingChildProfile.bio}</p>
                     </div>
                 )}
              </div>
          </div>
      )
  }

  // 4. Visit Details (Community of people sorted by distance)
  if (viewingVisitDetails) {
      // Sort attendees by distance
            const sortedAttendees = [...viewingVisitDetails.attendees].sort((a, b) =>
                (a.distanceMeters ?? 999999) - (b.distanceMeters ?? 999999)
            );

      return (
          <div className="absolute inset-0 z-[85] bg-white flex flex-col h-full">
              <div className="px-4 py-4 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center">
                  <button onClick={() => setViewingVisitDetails(null)} className="text-gray-500 mr-3">← Back</button>
                  <div className="flex-1">
                      <h1 className="text-xl font-bold leading-none">{viewingVisitDetails.placeName}</h1>
                      <p className="text-xs text-gray-500 mt-1">Community • {sortedAttendees.length} People</p>
                  </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {sortedAttendees.map(p => (
                      <div key={p.id} onClick={() => handleViewProfile(p)} className="flex items-center p-3 bg-gray-50 rounded-xl cursor-pointer">
                          <img src={p.avatar} className="w-12 h-12 rounded-full bg-gray-200 mr-3 object-cover"/>
                          <div className="flex-1">
                              <h4 className="font-bold text-gray-900">{p.name}</h4>
                              <p className="text-xs text-gray-500">{p.profession}</p>
                          </div>
                          <div className="text-right">
                               <span className="block text-blue-600 font-bold text-sm">{Math.round(p.distanceMeters ?? 0)} m</span>
                               <span className="text-[10px] text-gray-400">away</span>
                          </div>
                      </div>
                  ))}
              </div>
              <div className="p-4 border-t bg-white safe-pb">
                   <button onClick={() => { 
                       // Logic to join main group for this visit if exists
                       if(viewingVisitDetails.groups.length > 0) {
                           setViewingGroupFeedId(viewingVisitDetails.groups[0].id);
                           setViewingVisitDetails(null); // Fix: Clear this overlay so the Feed can show.
                       } else {
                           alert("No discussion group started yet.");
                       }
                   }} className="w-full bg-black text-white font-bold py-3 rounded-xl">Join Discussion</button>
              </div>
          </div>
      );
  }

  // 5. Connections List
  if (viewingConnectionsOf) {
      return (
          <div className="absolute inset-0 z-[80] bg-white flex flex-col h-full">
              <div className="px-4 py-4 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center">
                  <button onClick={() => setViewingConnectionsOf(null)} className="text-gray-500 mr-3">← Back</button>
                  <h1 className="text-xl font-bold">Connections ({realConnections.length})</h1>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {realConnections.length === 0 && (
                      <div className="text-center text-gray-400 mt-10">
                          <p className="text-4xl mb-3">👥</p>
                          <p className="font-medium">No connections yet</p>
                          <p className="text-sm mt-1">Search for people and send connection requests!</p>
                      </div>
                  )}
                  {realConnections.map(p => (
                      <div key={p.id} onClick={() => handleViewProfile(p)} className="flex items-center cursor-pointer border-b border-gray-50 pb-2">
                          <img src={p.avatar} className="w-12 h-12 rounded-full bg-gray-200 mr-3"/>
                          <div>
                              <p className="font-bold text-gray-900">{p.name}</p>
                              <p className="text-xs text-gray-500">{p.profession ?? p.bio?.substring(0, 40)}</p>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      )
  }

  // 6. Profile (Drill down leaf) - Standard view
  if (viewingProfile) {
      const handleRateInterest = (interest: string) => {
          alert(`You rated ${viewingProfile.name} on ${interest}!`);
      };

      return (
          <div className="absolute inset-0 z-[70] bg-white flex flex-col h-full">
               <div className="px-4 py-4 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center"><button onClick={() => setViewingProfile(null)} className="text-gray-500 mr-3">← Back</button><h1 className="text-xl font-bold">Profile</h1></div>
              <div className="flex-1 overflow-y-auto p-4">
                 <div className="flex flex-col items-center mb-6">
                     <img src={viewingProfile.avatar} className="w-24 h-24 rounded-full bg-gray-200 mb-4 object-cover"/>
                     <h2 className="text-2xl font-bold text-gray-900">{viewingProfile.name}, {viewingProfile.age}</h2>
                     <p className="text-gray-500 font-medium">{viewingProfile.profession || 'Member'}</p>
                     {/* Show distance for others */}
                     {viewingProfile.id !== 'me' && viewingProfile.distance && (
                         <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded mt-1">📍 {viewingProfile.distance} miles away</span>
                     )}
                     <button onClick={() => setViewingConnectionsOf(viewingProfile)} className="text-sm text-blue-600 font-bold mt-1 hover:underline">{viewingProfile.connectionsCount || 0} Connections</button>
                 </div>
                 <div className="flex justify-center space-x-3 mb-8">
                     <button onClick={() => handleStartChat(viewingProfile)} className="bg-blue-600 text-white px-6 py-2 rounded-full font-bold shadow-md active:scale-95 transition-transform">Chat</button>
                     {(() => {
                         const status = connectStatus[viewingProfile.id];
                         const meta = connectMeta[viewingProfile.id];
                         const isPendingReceived = status === 'pending' && meta && !meta.isRequester && meta.connectionId;
                         if (isPendingReceived) {
                             return (
                                 <>
                                     <button onClick={() => handleAcceptConnection(viewingProfile.id, meta.connectionId!)} className="px-5 py-2 rounded-full font-bold bg-green-600 text-white active:scale-95 transition-transform">Accept</button>
                                     <button onClick={() => handleDeclineConnection(viewingProfile.id, meta.connectionId!)} className="px-5 py-2 rounded-full font-bold bg-gray-100 text-gray-700 border border-gray-200 active:scale-95 transition-transform">Decline</button>
                                 </>
                             );
                         }
                         return (
                             <button
                                 onClick={() => handleConnect(viewingProfile)}
                                 className={`px-6 py-2 rounded-full font-bold border active:scale-95 transition-transform ${
                                     status === 'accepted' ? 'bg-green-100 text-green-700 border-green-200' :
                                     status === 'pending' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                     'bg-gray-100 text-gray-900 border-gray-200'
                                 }`}
                                 onMouseEnter={() => loadConnectionStatus(viewingProfile.id)}
                             >
                                 {status === 'accepted' ? '✔ Connected' :
                                  status === 'pending' ? 'Pending...' : 'Connect'}
                             </button>
                         );
                     })()}
                 </div>
                  <div className="grid grid-cols-3 gap-2 mb-6">
                       {[0,1,2,3,4,5].map(i => (
                           <div key={i} className={`relative rounded-xl overflow-hidden bg-gray-100 aspect-[1]`}>
                               {/* Simulated Photos for other users */}
                               <img src={`https://picsum.photos/seed/${viewingProfile.id}${i}/200`} className="w-full h-full object-cover" alt="pic"/>
                           </div>
                       ))}
                   </div>
                 <div className="mb-6 bg-gray-50 p-4 rounded-xl">
                     <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Interests</h3>
                     <div className="space-y-3">
                         {Object.entries(viewingProfile.interestRatings || {}).map(([interest, rating]) => (
                             <div key={interest} className="flex justify-between items-center">
                                 <div><span className="font-medium text-gray-900">{interest}</span></div>
                                 <div className="flex items-center space-x-2">
                                     <div className="flex text-yellow-400 text-xs">{'★'.repeat(rating as number)}{'☆'.repeat(5-(rating as number))}</div>
                                     <button onClick={() => handleRateInterest(interest)} className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold active:bg-blue-200">+</button>
                                 </div>
                             </div>
                         ))}
                     </div>
                 </div>
                 <div className="mb-6"><h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">About</h3><p className="text-gray-800 leading-relaxed text-sm">{viewingProfile.bio || 'No bio available.'}</p></div>
              </div>
          </div>
      )
  }

  // 7. Create Event Overlay
  if (isCreatingEvent) {
      return (
          <div className="absolute inset-0 z-[65] bg-white flex flex-col h-full">
              <div className="px-4 py-4 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center">
                  <button onClick={() => setIsCreatingEvent(false)} className="text-gray-500 mr-3">← Back</button>
                  <h1 className="text-xl font-bold">Create Event</h1>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-5">
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">Event Topic</label><input value={createTopic} onChange={e=>setCreateTopic(e.target.value)} type="text" className="w-full border rounded-lg px-3 py-2 text-sm outline-none bg-white text-gray-900" placeholder="e.g. Sunday Brunch" /></div>
                  <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Cover Photo</label>
                      <input type="file" ref={createEventImageRef} className="hidden" accept="image/*" onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setCreateEventImageFile(f);
                          setCreateEventImagePreview(URL.createObjectURL(f));
                      }} />
                      <div
                          onClick={() => createEventImageRef.current?.click()}
                          className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg overflow-hidden flex items-center justify-center text-gray-400 text-sm bg-gray-50 cursor-pointer hover:bg-gray-100 relative"
                      >
                          {createEventImagePreview
                              ? <img src={createEventImagePreview} className="w-full h-full object-cover" alt="preview" />
                              : <span>Tap to upload cover photo</span>
                          }
                      </div>
                      {createEventImagePreview && (
                          <button onClick={() => { setCreateEventImageFile(null); setCreateEventImagePreview(null); }} className="mt-1 text-xs text-red-500">✕ Remove</button>
                      )}
                  </div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">Description</label><textarea value={createDesc} onChange={e=>setCreateDesc(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm outline-none h-24 bg-white text-gray-900" placeholder="What's the plan?" /></div>
                  <div className="grid grid-cols-2 gap-4">
                      <div><label className="block text-sm font-medium text-gray-700 mb-1">Date</label><input value={createDate} onChange={e=>setCreateDate(e.target.value)} type="date" className="w-full border rounded-lg px-3 py-2 text-sm bg-white text-gray-900" /></div>
                      <div><label className="block text-sm font-medium text-gray-700 mb-1">Time</label><input value={createTime} onChange={e=>setCreateTime(e.target.value)} type="time" className="w-full border rounded-lg px-3 py-2 text-sm bg-white text-gray-900" /></div>
                  </div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">Duration</label><input value={createDuration} onChange={e=>setCreateDuration(e.target.value)} type="text" className="w-full border rounded-lg px-3 py-2 text-sm bg-white text-gray-900" placeholder="e.g. 2 hours" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">Location</label><div onClick={() => setShowLocPicker(true)} className="w-full border rounded-lg px-3 py-2 text-sm flex justify-between items-center cursor-pointer bg-white"><span className={createLocation ? 'text-gray-900' : 'text-gray-400'}>{createLocation || 'Select on Map'}</span><span>📍</span></div></div>
                  
                  {/* Premium Reputation Cutoff */}
                  <div className={`p-4 rounded-xl border ${subscriptionTier === 'free' ? 'bg-gray-100 border-gray-200' : 'bg-blue-50 border-blue-200'}`}>
                      <div className="flex justify-between items-center mb-2">
                          <label className="block text-sm font-bold text-gray-700">Minimum Reputation (Rating)</label>
                          {subscriptionTier === 'free' && <span className="text-[10px] bg-gray-200 text-gray-500 px-2 py-1 rounded">PREMIUM</span>}
                      </div>
                      <input 
                        type="range" min="0" max="5" step="1" 
                        value={createMinRating} 
                        onChange={(e) => setCreateMinRating(parseInt(e.target.value))}
                        disabled={subscriptionTier === 'free'}
                        className="w-full accent-blue-600 bg-white"
                      />
                      <div className="text-center text-sm font-medium mt-1">{createMinRating > 0 ? `${createMinRating} stars & up` : 'Open to everyone'}</div>
                      {subscriptionTier === 'free' && <button onClick={() => setShowPremiumModal(true)} className="text-blue-600 text-xs mt-2 underline w-full text-center">Upgrade to use this filter</button>}
                  </div>

                   <div><label className="block text-sm font-medium text-gray-700 mb-1">Invite People</label><button onClick={() => setInvitePickerOpen(true)} className="w-full py-2 bg-gray-100 rounded-lg text-blue-600 text-sm font-medium border border-dashed border-gray-300 flex items-center justify-center">{createInvitees.length > 0 ? `${createInvitees.length} people selected` : '+ Select People'}</button></div>
              </div>
              <div className="p-4 border-t bg-white safe-pb">
                <button
                  disabled={isPublishingEvent}
                  onClick={async () => {
                    if (!createTopic.trim() || !createDate || !createTime) {
                      alert('Please fill in Event Topic, Date, and Time');
                      return;
                    }
                    setIsPublishingEvent(true);
                    try {
                      const created: any = await apiClient.post('/events', {
                        title: createTopic,
                        description: createDesc,
                        startTime: `${createDate}T${createTime}:00`,
                        locationName: createLocation || 'TBD',
                        category: 'General',
                        minRating: createMinRating,
                        durationMinutes: createDuration ? parseInt(createDuration) || undefined : undefined,
                      });
                      if (createEventImageFile && created?.id) {
                        const imgForm = new FormData();
                        imgForm.append('image', createEventImageFile);
                        await apiClient.upload(`/events/${created.id}/image`, imgForm);
                      }
                      await fetchEvents();
                      setIsCreatingEvent(false);
                      setCreateTopic(''); setCreateDesc(''); setCreateDate('');
                      setCreateTime(''); setCreateDuration(''); setCreateLocation('');
                      setCreateEventImageFile(null); setCreateEventImagePreview(null);
                      alert('Event created successfully!');
                    } catch (err: any) {
                      alert(err.message || 'Failed to create event');
                    } finally {
                      setIsPublishingEvent(false);
                    }
                  }}
                  className={`w-full bg-black text-white font-bold py-3 rounded-xl ${isPublishingEvent ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isPublishingEvent ? 'Publishing…' : 'Publish Event'}
                </button>
              </div>
              {showLocPicker && (
                  <div className="absolute inset-0 z-50 bg-gray-100 flex flex-col">
                      <div className="bg-white p-4 border-b flex items-center"><button onClick={() => setShowLocPicker(false)} className="mr-3">←</button><h3 className="font-bold">Pick Location</h3></div>
                      <div className="flex-1 relative bg-blue-100 flex items-center justify-center">
                          <div className="text-center"><div className="text-4xl">🗺️</div><p className="text-gray-500 font-medium">Map View</p></div>
                          <button onClick={() => { setCreateLocation('123 Main St, San Francisco'); setShowLocPicker(false); }} className="absolute bottom-10 bg-black text-white px-6 py-2 rounded-full font-bold shadow-lg">Select this location</button>
                      </div>
                  </div>
              )}
              {invitePickerOpen && (
                  <div className="absolute inset-0 z-50 bg-white flex flex-col">
                      <div className="bg-white p-4 border-b flex items-center">
                          <button onClick={() => setInvitePickerOpen(false)} className="mr-3">←</button>
                          <h3 className="font-bold">Invite People</h3>
                      </div>
                      <div className="flex-1 overflow-y-auto p-4">
                          {MOCK_PARTICIPANTS.map(p => {
                              const isSelected = createInvitees.includes(p.id);
                              return (
                                  <div key={p.id} onClick={() => {
                                      if (isSelected) setCreateInvitees(prev => prev.filter(id => id !== p.id));
                                      else setCreateInvitees(prev => [...prev, p.id]);
                                  }} className="flex items-center justify-between py-3 border-b border-gray-50 cursor-pointer">
                                      <div className="flex items-center">
                                          <img src={p.avatar} className="w-10 h-10 rounded-full bg-gray-200 mr-3" alt={p.name}/>
                                          <span className="font-medium text-gray-900">{p.name}</span>
                                      </div>
                                      <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${isSelected ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}>
                                          {isSelected && <span className="text-white text-xs">✓</span>}
                                      </div>
                                  </div>
                              );
                          })}
                      </div>
                      <div className="p-4 border-t bg-white safe-pb">
                          <button onClick={() => setInvitePickerOpen(false)} className="w-full bg-black text-white font-bold py-3 rounded-xl">Done ({createInvitees.length})</button>
                      </div>
                  </div>
              )}
          </div>
      )
  }

  // 8. Event Details (Drill down leaf)
  if (viewingEvent) {
      const visibleAttendees = MOCK_PARTICIPANTS.slice(0, getVisibleAttendeesCount());
      const hiddenCount = Math.max(0, MOCK_PARTICIPANTS.length - getVisibleAttendeesCount());
      return (
          <div className="absolute inset-0 z-50 bg-white flex flex-col h-full">
               <div className="px-4 py-4 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center"><button onClick={() => setViewingEvent(null)} className="text-gray-500 mr-3">← Back</button><h1 className="text-xl font-bold">Event Details</h1></div>
              <div className="flex-1 overflow-y-auto p-4">
                  <div className="h-56 w-full rounded-2xl mb-4 overflow-hidden relative"><img src={viewingEvent.image || 'https://picsum.photos/800/400'} className="w-full h-full object-cover" alt="cover"/></div>
                  <h2 className="text-2xl font-bold text-gray-900">{viewingEvent.title}</h2>
                  <div className="mt-4 space-y-2 text-gray-600 text-sm">
                      <div className="flex items-center"><span className="w-6 text-center mr-2">📍</span><span className="font-medium mr-2">{viewingEvent.location}</span><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(viewingEvent.location)}`} target="_blank" rel="noreferrer" className="text-blue-600 underline text-xs">Open in Maps</a></div>
                      <div className="flex items-center"><span className="w-6 text-center mr-2">🕒</span><span className="font-medium">{new Date(viewingEvent.time).toLocaleString()} {viewingEvent.duration && `(${viewingEvent.duration})`}</span></div>
                  </div>
                  <p className="mt-4 text-gray-800 leading-relaxed border-t pt-4">{viewingEvent.description}</p>
                  <div className="mt-6"><h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Attendees</h3>
                      <div className="space-y-3">{visibleAttendees.map(p => (<div key={p.id} onClick={() => handleViewProfile(p)} className="flex items-center cursor-pointer"><img src={p.avatar} className="w-10 h-10 rounded-full bg-gray-200 mr-3"/><span className="font-medium text-gray-900">{p.name}</span></div>))}
                         {hiddenCount > 0 && (<button onClick={() => setShowPremiumModal(true)} className="w-full py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">+ {hiddenCount} more (Upgrade to view)</button>)}
                      </div>
                  </div>
              </div>
               <div className="p-4 border-t bg-white safe-pb"><button className="w-full bg-black text-white font-bold py-3 rounded-xl">Join Event</button></div>
          </div>
      );
  }

  // 9. Community Info
  if (viewingGroupDetails) {
     const visibleParticipants = MOCK_PARTICIPANTS.slice(0, getVisibleAttendeesCount());
     const hiddenCount = Math.max(0, MOCK_PARTICIPANTS.length - getVisibleAttendeesCount());
      return (
          <div className="absolute inset-0 z-[60] bg-white flex flex-col h-full">
               <div className="px-4 py-4 bg-white border-b sticky top-0 z-10 shadow-sm flex items-center"><button onClick={() => setViewingGroupDetails(null)} className="text-gray-500 mr-3">← Back</button><h1 className="text-xl font-bold">Community Info</h1></div>
              <div className="flex-1 overflow-y-auto p-4">
                 <div className="flex flex-col items-center mb-6"><img src={viewingGroupDetails.avatar} className="w-24 h-24 rounded-full bg-gray-200 mb-4 object-cover"/><h2 className="text-2xl font-bold text-gray-900">{viewingGroupDetails.name}</h2><p className="text-gray-500 font-medium mt-1 text-center">{viewingGroupDetails.description}</p></div>
                 <div className="flex justify-center mb-8"><button onClick={handleCreateEventFromGroup} className="bg-indigo-600 text-white px-6 py-2 rounded-full font-bold shadow-md active:scale-95 transition-transform flex items-center"><span className="mr-2">📅</span> Create Event</button></div>
                 <div className="mb-6"><h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Members</h3><div className="space-y-3">{visibleParticipants.map(p => (<div key={p.id} onClick={() => handleViewProfile(p)} className="flex items-center cursor-pointer"><img src={p.avatar} className="w-10 h-10 rounded-full bg-gray-200 mr-3"/><div className="flex-1 border-b border-gray-50 py-2"><span className="font-medium text-gray-900">{p.name}</span></div></div>))}
                         {hiddenCount > 0 && (<button onClick={() => setShowPremiumModal(true)} className="w-full py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">+ {hiddenCount} more (Upgrade to view)</button>)}</div>
                 </div>
              </div>
          </div>
      )
  }

  // 10. Group Feed
  if (viewingGroupFeedId) {
      return (
        <div className="absolute inset-0 z-40 bg-white h-full">
            <GroupFeed 
                chatId={viewingGroupFeedId}
                onBack={() => setViewingGroupFeedId(null)}
                onHeaderClick={(chat) => setViewingGroupDetails(chat)}
                onViewProfile={handleViewProfile}
            />
        </div>
      );
  }

  // 11. Chat Screen
  if (viewingChatId) {
      return (
        <div className="absolute inset-0 z-40 bg-white h-full">
            <ChatScreen 
                chatId={viewingChatId} 
                onBack={() => setViewingChatId(null)} 
                onHeaderClick={(chat) => {
                    const mockUser = MOCK_PARTICIPANTS[0];
                    mockUser.name = chat.name;
                    mockUser.avatar = chat.avatar;
                    handleViewProfile(mockUser);
                }}
            />
        </div>
      );
  }

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onSearch={handleSearch}
      searchResults={searchResults}
      notificationCount={notificationCount}
      onNotificationsClick={() => setShowNotificationsPanel(true)}
      navbar={
        <Navbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onSearch={handleSearch}
          searchResults={searchResults}
          notificationCount={notificationCount}
          onNotificationsClick={() => setShowNotificationsPanel(true)}
          currentUser={currentUser}
          onViewProfile={() => setActiveTab('profile')}
          onOpenSettings={() => setShowSettings(true)}
          onOpenPremium={() => setShowPremiumModal(true)}
          onLogout={handleLogout}
        />
      }
      leftSidebar={
        <LeftSidebar
          currentUser={currentUser}
          subscriptionTier={subscriptionTier}
          connectionsCount={realConnections.length}
          onViewProfile={() => setActiveTab('profile')}
          onViewConnections={() => setViewingConnectionsOf(currentUser)}
          onOpenPremium={() => setShowPremiumModal(true)}
          onTabChange={setActiveTab}
        />
      }
      rightSidebar={
        <RightSidebarAgent
          onExpand={() => setActiveTab('agent')}
        />
      }
    >
      {activeTab === 'agent' && <AIAgentTab />}
      {activeTab === 'visits' && <VisitsTab />}
      {activeTab === 'chat' && (
          <ChatTab
                            currentUser={{
                                ...currentUser,
                                subscriptionTier:
                                    subscriptionTier === 'pro' || subscriptionTier === 'basic'
                                        ? 'premium'
                                        : 'free',
                            }}
              onOpenChat={setViewingChatId}
              onOpenGroup={setViewingGroupFeedId}
              onNewChat={() => setShowNewChatOverlay(true)}
              onNewCommunity={() => setShowNewCommunityOverlay(true)}
          />
      )}
      {activeTab === 'events' && <EventsTab />}
      {activeTab === 'profile' && <ProfileTab />}
      {/* Notifications Panel overlay */}
      {showNotificationsPanel && (
        <NotificationsPanel
          onClose={() => setShowNotificationsPanel(false)}
          onCountChange={setNotificationCount}
        />
      )}
      {/* Settings Page overlay */}
      {showSettings && (
        <SettingsPage
          currentUser={currentUser}
          subscriptionTier={subscriptionTier}
          onClose={() => setShowSettings(false)}
          onLogout={handleLogout}
          onUpgrade={(tier) => { setSubscriptionTier(tier); setShowSettings(false); }}
          onUserUpdate={() => setAuthUser(webAuthService.getUser())}
        />
      )}
    </Layout>
  );
};

export default App;
